import { supabaseServer } from '@/lib/supabaseServer';
import { comCacheServidor, TAG_ESTOQUE } from '@/lib/cacheServidor';
import {
  removeAcentos,
  extractSearchTokens,
  createRelevanceScorer,
  accentInsensitivePattern,
  palavraParecida,
  toleranciaDigitacao,
  ehAnoDaBusca,
  bateAnoDoItem,
} from '@/utils/stringUtils';
import {
  chaveCaixa,
  chaveOrdemCaixa,
  compararChavesCaixa,
  compararItensPorCaixa,
  lojaPelaCaixa,
  rankLoja,
  variantesCaixa,
} from '@/utils/caixaUtils';
import { ehGeneroValido } from '@/utils/generos';

export const VALID_CATEGORIES = ['discos', 'cds', 'dvds', 'vhs'];
// Colunas que o cliente pode usar para ordenar. Qualquer outra é ignorada, para não
// ordenar por colunas internas nem causar erro 500 em .order().
const COLUNAS_ORDENAVEIS = ['caixa', 'preco', 'artista', 'titulo'];
const DIRECOES_ORDENACAO = ['asc', 'desc'];
const CATALOG_CACHE_TTL_MS = 60 * 1000;
const CATALOG_CACHE_MAX_ENTRIES = 500;
const ORDEM_CAIXA_CACHE_MAX_ENTRIES = 100;
const MAX_SEARCH_WORDS = 8;
const SUPABASE_PAGE_SIZE = 1000;
const MAX_SEARCH_ROWS = 3000;
const catalogServerCache = new Map();
const ordemCaixaCache = new Map();
const comparadorTexto = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true, ignorePunctuation: true });

function setCacheLru(map, key, value, maxEntries) {
  map.delete(key);
  map.set(key, value);
  while (map.size > maxEntries) {
    map.delete(map.keys().next().value);
  }
}

export function limparCachesCatalogo() {
  catalogServerCache.clear();
  ordemCaixaCache.clear();
  contagemGeneros.valor = null;
  contagemGeneros.expiraEm = 0;
}

export function isValidCategory(category) {
  return VALID_CATEGORIES.includes(category);
}

// Gênero só existe nos LPs (coluna discos.generos); código desconhecido é ignorado.
export function generoDoFiltro(category, filtroGenero) {
  return category === 'discos' && ehGeneroValido(filtroGenero) ? filtroGenero : '';
}

function aplicarFiltroGenero(query, genero) {
  return genero ? query.contains('generos', [genero]) : query;
}

export function aplicarFiltroCaixaNaQuery(query, filtroCaixa, filtroLoja = '') {
  if (!filtroCaixa) return query;

  // Sem loja escolhida, o formato da caixa diz a loja ("5" é da Loja 1, "Caixa 5B" da Loja 2).
  const loja = filtroLoja || lojaPelaCaixa(filtroCaixa);
  const chave = chaveCaixa(filtroCaixa, loja);
  let filtrada = query.in('caixa', variantesCaixa(chave, loja));

  if (!filtroLoja && loja === 'Loja 2') {
    filtrada = filtrada.eq('loja', 'Loja 2');
  } else if (!filtroLoja && loja === 'Loja 1') {
    // Número puro na Loja 2 é contado como caixa B, então não pertence a esta caixa.
    filtrada = filtrada.or('loja.is.null,loja.neq."Loja 2"');
  }
  return filtrada;
}

// Pedaços de 3 letras do começo, do meio e do fim: com um erro de digitação, pelo menos um
// deles continua certo. Sem curinga nas vogais, que deixaria a busca genérica demais.
function pedacosDaPalavra(palavra) {
  const limpa = String(palavra || '').replace(/[^a-z0-9]/g, '');
  if (limpa.length < 3) return limpa ? [limpa] : [];
  const meio = Math.max(0, Math.floor((limpa.length - 3) / 2));
  return [...new Set([limpa.slice(0, 3), limpa.slice(meio, meio + 3), limpa.slice(-3)])];
}

// PostgREST corta respostas únicas em 1000 linhas (max_rows); quando a busca passa disso,
// buscamos as fatias restantes em paralelo até o teto de segurança.
async function buscarLinhasComTeto(construirQuery, limite = MAX_SEARCH_ROWS) {
  const tamanhoPagina = Math.min(SUPABASE_PAGE_SIZE, limite);
  const primeira = await construirQuery(0, tamanhoPagina - 1);
  if (primeira.error) return { data: null, count: 0, error: primeira.error };

  let linhas = primeira.data || [];
  const total = Math.min(primeira.count || linhas.length, limite);
  if (linhas.length < tamanhoPagina || total <= linhas.length) {
    return { data: linhas, count: primeira.count || linhas.length, error: null };
  }

  const restantes = [];
  for (let inicio = tamanhoPagina; inicio < total; inicio += SUPABASE_PAGE_SIZE) {
    const fim = Math.min(inicio + SUPABASE_PAGE_SIZE, total) - 1;
    restantes.push(construirQuery(inicio, fim));
  }
  for (const res of await Promise.all(restantes)) {
    if (res.error) return { data: null, count: 0, error: res.error };
    if (Array.isArray(res.data)) linhas = linhas.concat(res.data);
  }
  return { data: linhas, count: primeira.count || linhas.length, error: null };
}

async function buscarComErroDeDigitacao(category, {
  effectiveWords,
  isVideo,
  colunas,
  filtroLoja,
  filtroCaixa,
  filtroGenero,
  ordenarColuna,
  ordenarDirecao,
}) {
  // O ano não aceita erro de digitação: entra como condição exata logo abaixo.
  const palavrasLongas = effectiveWords.filter((p) => toleranciaDigitacao(p) > 0 && !ehAnoDaBusca(p));
  const anosNaBusca = effectiveWords.filter(ehAnoDaBusca);
  const campos = isVideo ? ['titulo'] : ['titulo', 'artista'];
  const gruposCondicoes = palavrasLongas
    .map((palavra) =>
      pedacosDaPalavra(palavra).flatMap((pedaco) =>
        campos.map((campo) => `${campo}.ilike.%${pedaco}%`)
      )
    )
    .filter((condicoes) => condicoes.length > 0);

  if (gruposCondicoes.length === 0 && anosNaBusca.length === 0) {
    return [];
  }

  const construirQuery = (inicio, fim) => {
    let query = supabaseServer
      .from(category)
      .select(colunas, { count: 'exact' })
      .eq('deletado', false)
      .eq('ativo', true);
    // Cada palavra precisa bater por algum pedaço (E entre palavras, OU entre pedaços).
    gruposCondicoes.forEach((condicoes) => {
      query = query.or(condicoes.join(','));
    });
    anosNaBusca.forEach((ano) => {
      query = query.or([...campos.map((campo) => `${campo}.ilike.%${ano}%`), `ano.ilike.%${ano}%`].join(','));
    });
    if (filtroLoja) query = query.eq('loja', filtroLoja);
    query = aplicarFiltroCaixaNaQuery(query, filtroCaixa, filtroLoja);
    query = aplicarFiltroGenero(query, filtroGenero);
    if (ordenarColuna && ordenarColuna !== 'caixa' && ordenarDirecao) {
      const colunaReal = isVideo && ordenarColuna === 'artista' ? 'titulo' : ordenarColuna;
      query = query.order(colunaReal, { ascending: ordenarDirecao === 'asc', nullsFirst: false });
    }
    return query.order('id', { ascending: true }).range(inicio, fim);
  };

  const { data, error } = await buscarLinhasComTeto(construirQuery, MAX_SEARCH_ROWS);
  if (error) {
    // A segunda tentativa é um extra: se falhar, fica o "nada encontrado" da busca exata.
    console.error('Erro na busca com erro de digitação:', error);
    return [];
  }

  return (data || []).filter((item) => {
    const texto = removeAcentos(`${isVideo ? '' : item.artista || ''} ${item.titulo || ''}`);
    return effectiveWords.every((palavra) => bateAnoDoItem(palavra, item) || palavraParecida(palavra, texto));
  });
}

function precoNumerico(item) {
  if (item?.preco === null || item?.preco === undefined || item?.preco === '') return null;
  const valor = Number(item.preco);
  return Number.isFinite(valor) ? valor : null;
}

/**
 * Ordena resultados de busca em memória:
 * - Padrão (sem ordenarColuna): Loja 1 primeiro e depois Loja 2; dentro de cada loja, relevância.
 * - Por caixa: ordem natural/numérica (vazios/nulos no fim).
 * - Preço/Artista/Título: ordem pedida com valores vazios/nulos no fim e desempate determinístico.
 */
export function ordenarResultadosBusca(
  itens,
  { tokensBusca = null, isVideo = false, ordenarColuna = null, ordenarDirecao = null } = {}
) {
  const lista = [...itens];

  if (!ordenarColuna) {
    const pontuar = createRelevanceScorer(tokensBusca || {}, isVideo);
    const pontuacoes = new Map(lista.map((item) => [item, pontuar(item)]));
    lista.sort(
      (a, b) =>
        rankLoja(a) - rankLoja(b) ||
        pontuacoes.get(b) - pontuacoes.get(a) ||
        (isVideo ? 0 : comparadorTexto.compare(a.artista || '', b.artista || '')) ||
        comparadorTexto.compare(a.titulo || '', b.titulo || '') ||
        compararItensPorCaixa(a, b, 'asc') ||
        String(a.id ?? '').localeCompare(String(b.id ?? ''))
    );
    return lista;
  }

  const direcao = ordenarDirecao === 'desc' ? 'desc' : 'asc';
  const sinal = direcao === 'desc' ? -1 : 1;

  if (ordenarColuna === 'caixa') {
    lista.sort((a, b) => compararItensPorCaixa(a, b, direcao));
    return lista;
  }

  if (ordenarColuna === 'preco') {
    lista.sort((a, b) => {
      const pA = precoNumerico(a);
      const pB = precoNumerico(b);
      if (pA === null && pB === null) {
        return (
          rankLoja(a) - rankLoja(b) ||
          (isVideo ? 0 : comparadorTexto.compare(a.artista || '', b.artista || '')) ||
          comparadorTexto.compare(a.titulo || '', b.titulo || '') ||
          compararItensPorCaixa(a, b, 'asc') ||
          String(a.id ?? '').localeCompare(String(b.id ?? ''))
        );
      }
      if (pA === null) return 1;
      if (pB === null) return -1;
      return (
        (pA - pB) * sinal ||
        rankLoja(a) - rankLoja(b) ||
        (isVideo ? 0 : comparadorTexto.compare(a.artista || '', b.artista || '')) ||
        comparadorTexto.compare(a.titulo || '', b.titulo || '') ||
        compararItensPorCaixa(a, b, 'asc') ||
        String(a.id ?? '').localeCompare(String(b.id ?? ''))
      );
    });
    return lista;
  }

  const colunaReal = isVideo && ordenarColuna === 'artista' ? 'titulo' : ordenarColuna;
  const secundaria = colunaReal === 'artista' ? 'titulo' : isVideo ? null : 'artista';

  lista.sort((a, b) => {
    const vA = String(a?.[colunaReal] ?? '').trim();
    const vB = String(b?.[colunaReal] ?? '').trim();
    if (!vA && !vB) {
      return (
        rankLoja(a) - rankLoja(b) ||
        (secundaria ? comparadorTexto.compare(a?.[secundaria] || '', b?.[secundaria] || '') : 0) ||
        compararItensPorCaixa(a, b, 'asc') ||
        String(a.id ?? '').localeCompare(String(b.id ?? ''))
      );
    }
    if (!vA) return 1;
    if (!vB) return -1;
    return (
      comparadorTexto.compare(vA, vB) * sinal ||
      rankLoja(a) - rankLoja(b) ||
      (secundaria ? comparadorTexto.compare(a?.[secundaria] || '', b?.[secundaria] || '') : 0) ||
      compararItensPorCaixa(a, b, 'asc') ||
      String(a.id ?? '').localeCompare(String(b.id ?? ''))
    );
  });
  return lista;
}

function construirPosicoes(ids, grupos) {
  const posicoes = new Map();
  let offset = 0;
  for (const totalGrupo of grupos) {
    for (let i = 0; i < totalGrupo; i++) {
      posicoes.set(ids[offset + i], { posicao: i + 1, total: totalGrupo });
    }
    offset += totalGrupo;
  }
  return posicoes;
}

async function buscarOrdemCaixaCompacta(
  category,
  filtroLoja,
  filtroGenero = '',
  filtroCaixa = '',
  direcao = 'asc'
) {
  const isVideo = category === 'dvds' || category === 'vhs';
  const colunasOrdem = isVideo ? 'id, loja, caixa, titulo' : 'id, loja, caixa, titulo, artista';

  const consulta = (inicio) => {
    let q = supabaseServer
      .from(category)
      .select(colunasOrdem, { count: 'exact' })
      .eq('deletado', false)
      .eq('ativo', true)
      .order('id')
      .range(inicio, inicio + SUPABASE_PAGE_SIZE - 1);
    if (filtroLoja) q = q.eq('loja', filtroLoja);
    q = aplicarFiltroCaixaNaQuery(q, filtroCaixa, filtroLoja);
    return aplicarFiltroGenero(q, filtroGenero);
  };

  const primeira = await consulta(0);
  if (primeira.error) throw primeira.error;
  let linhas = primeira.data || [];
  const total = primeira.count || linhas.length;
  const restantes = [];
  for (let inicio = SUPABASE_PAGE_SIZE; inicio < total; inicio += SUPABASE_PAGE_SIZE) {
    restantes.push(consulta(inicio));
  }
  for (const res of await Promise.all(restantes)) {
    if (res.error) throw res.error;
    linhas = linhas.concat(res.data || []);
  }

  const comChave = linhas.map((item) => ({ item, chave: chaveOrdemCaixa(item) }));
  comChave.sort(
    (a, b) =>
      compararChavesCaixa(a.chave, b.chave, direcao) ||
      comparadorTexto.compare(a.item.titulo || '', b.item.titulo || '') ||
      (isVideo ? 0 : comparadorTexto.compare(a.item.artista || '', b.item.artista || '')) ||
      String(a.item.id).localeCompare(String(b.item.id))
  );

  // Guarda só ids e tamanho de cada caixa (JSON compacto ~76 KB) para caber no Data Cache compartilhado.
  const ids = comChave.map(({ item }) => item.id);
  const grupos = [];
  let inicioGrupo = 0;
  for (let i = 1; i <= comChave.length; i++) {
    const atual = comChave[i];
    const anterior = comChave[i - 1];
    const mudou =
      !atual ||
      atual.chave.semCaixa !== anterior.chave.semCaixa ||
      atual.chave.rankLoja !== anterior.chave.rankLoja ||
      atual.chave.loja !== anterior.chave.loja ||
      atual.chave.texto !== anterior.chave.texto;
    if (!mudou) continue;
    grupos.push(i - inicioGrupo);
    inicioGrupo = i;
  }

  return { ids, grupos };
}

const buscarOrdemCaixaCacheada = comCacheServidor(
  buscarOrdemCaixaCompacta,
  ['ordem-caixa-v1'],
  { tags: [TAG_ESTOQUE], revalidate: 3600 }
);

// Ordem por caixa: loja, número da caixa (como número: 1, 2 … 10, não 1, 10, 2) e título,
// a mesma ordem do caixote físico. Guardada no Data Cache compartilhado (1h / tag estoque) e em memória (60s).
async function idsEmOrdemPorCaixa(
  category,
  filtroLoja,
  filtroGenero = '',
  filtroCaixa = '',
  direcao = 'asc'
) {
  const cacheKey = `${category}|${filtroLoja || '__ALL__'}|${filtroCaixa}|${filtroGenero}|${direcao}`;
  const cached = ordemCaixaCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.resultado;

  const { ids, grupos } = await buscarOrdemCaixaCacheada(
    category,
    filtroLoja,
    filtroGenero,
    filtroCaixa,
    direcao
  );
  const resultado = { ids, posicoes: construirPosicoes(ids, grupos) };
  setCacheLru(ordemCaixaCache, cacheKey, { resultado, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS }, ORDEM_CAIXA_CACHE_MAX_ENTRIES);
  return resultado;
}

export const catalogService = {
  async fetchItems(category = 'discos', {
    pagina = 1,
    itensPorPagina = 50,
    filtroLoja = '',
    filtroCaixa = '',
    filtroGenero = '',
    busca = '',
    ordenarColuna = null,
    ordenarDirecao = null,
    // Só o total da busca (aviso dos outros formatos): colunas mínimas, sem aproximação nem ordem.
    soContar = false,
  } = {}) {
    if (!isValidCategory(category)) {
      throw new Error(`Categoria inválida: ${category}`);
    }

    if (!COLUNAS_ORDENAVEIS.includes(ordenarColuna) || !DIRECOES_ORDENACAO.includes(ordenarDirecao)) {
      ordenarColuna = null;
      ordenarDirecao = null;
    }

    if (!supabaseServer) {
      return { data: [], count: 0 };
    }

    busca = String(busca || '').trim();
    filtroLoja = String(filtroLoja || '').trim();
    filtroCaixa = String(filtroCaixa || '').trim();
    filtroGenero = generoDoFiltro(category, filtroGenero);
    const cacheKey = `${category}|${pagina}|${itensPorPagina}|${filtroLoja}|${filtroCaixa}|${filtroGenero}|${busca}|${ordenarColuna || ''}|${ordenarDirecao || ''}|${soContar ? 'contar' : ''}`;
    const cached = catalogServerCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.result;
    }

    const isVideo = category === 'dvds' || category === 'vhs';
    let colunas = 'id, titulo, preco, loja, caixa, ano, capa_url, observacao, condicoes';
    if (!isVideo) {
      colunas += ', artista';
    }
    // Os gêneros vão junto para o detalhe que abre por cima do catálogo.
    if (category === 'discos') colunas += ', generos';
    const contarBusca = soContar && Boolean(busca);
    if (contarBusca) colunas = isVideo ? 'id, titulo, ano' : 'id, titulo, artista, caixa, ano';

    // Ordenação natural por caixa sem busca: discos no padrão ou qualquer formato com "Por caixa".
    const usarOrdemCaixaSemBusca =
      !busca &&
      (ordenarColuna === 'caixa' || (category === 'discos' && !filtroCaixa && !ordenarColuna));
    if (usarOrdemCaixaSemBusca) {
      const direcaoCaixa = ordenarColuna === 'caixa' ? ordenarDirecao : 'asc';
      const { ids, posicoes } = await idsEmOrdemPorCaixa(
        category,
        filtroLoja,
        filtroGenero,
        filtroCaixa,
        direcaoCaixa
      );
      const idsPagina = ids.slice((pagina - 1) * itensPorPagina, pagina * itensPorPagina);
      let itensPagina = [];
      if (idsPagina.length > 0) {
        const { data, error } = await supabaseServer
          .from(category)
          .select(colunas)
          .in('id', idsPagina);
        if (error) {
          console.error('Erro na consulta do catálogo:', error);
          throw error;
        }
        const porId = new Map((data || []).map((item) => [item.id, item]));
        itensPagina = idsPagina
          .filter((id) => porId.has(id))
          .map((id) => ({
            ...porId.get(id),
            posicaoNaCaixa: posicoes.get(id)?.posicao,
            totalNaCaixa: posicoes.get(id)?.total,
          }));
      }
      const resultado = { data: itensPagina, count: ids.length };
      setCacheLru(catalogServerCache, cacheKey, {
        result: resultado,
        expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
      }, CATALOG_CACHE_MAX_ENTRIES);
      return resultado;
    }

    if (busca) {
      const tokensBrutos = extractSearchTokens(busca);
      const effectiveWords = tokensBrutos.effectiveWords.slice(0, MAX_SEARCH_WORDS);
      const tokensBusca = { ...tokensBrutos, effectiveWords };

      if (effectiveWords.length === 0) {
        const vazio = { data: [], count: 0 };
        setCacheLru(catalogServerCache, cacheKey, {
          result: vazio,
          expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
        }, CATALOG_CACHE_MAX_ENTRIES);
        return vazio;
      }

      const construirQueryBusca = (inicio, fim) => {
        let query = supabaseServer
          .from(category)
          .select(colunas, { count: 'exact' })
          .eq('deletado', false)
          .eq('ativo', true);

        if (filtroLoja) {
          query = query.eq('loja', filtroLoja);
        }

        query = aplicarFiltroCaixaNaQuery(query, filtroCaixa, filtroLoja);
        query = aplicarFiltroGenero(query, filtroGenero);

        if (!contarBusca && ordenarColuna && ordenarColuna !== 'caixa' && ordenarDirecao) {
          const crescente = ordenarDirecao === 'asc';
          const colunaReal = isVideo && ordenarColuna === 'artista' ? 'titulo' : ordenarColuna;
          query = query.order(colunaReal, { ascending: crescente, nullsFirst: false });
        }
        query = query.order('id', { ascending: true });

        effectiveWords.forEach((palavra) => {
          const padrao = accentInsensitivePattern(palavra);
          // Um ano na busca ("roberto carlos 1980") também procura no ano de lançamento.
          const noAno = ehAnoDaBusca(palavra) ? `,ano.imatch."${palavra}"` : '';
          if (isVideo) {
            query = noAno ? query.or(`titulo.imatch."${padrao}"${noAno}`) : query.filter('titulo', 'imatch', padrao);
          } else {
            query = query.or(`titulo.imatch."${padrao}",artista.imatch."${padrao}",caixa.imatch."${padrao}"${noAno}`);
          }
        });
        return query.range(inicio, fim);
      };

      const { data: dadosBrutos, error } = await buscarLinhasComTeto(construirQueryBusca, MAX_SEARCH_ROWS);
      if (error) {
        console.error('Erro na consulta do catálogo:', error);
        throw error;
      }

      const filtrarExato = (lista) => lista.filter((item) => {
        const tituloSemAcento = removeAcentos(item.titulo || '');
        const artistaSemAcento = removeAcentos(item.artista || '');
        const caixaSemAcento = removeAcentos(item.caixa || '');
        const caixaSemEspaco = caixaSemAcento.replace(/\s+/g, '');

        return effectiveWords.every((palavra) => {
          const palavraSemEspaco = palavra.replace(/\s+/g, '');
          if (bateAnoDoItem(palavra, item)) return true;
          if (isVideo) {
            return tituloSemAcento.includes(palavra);
          }
          return (
            tituloSemAcento.includes(palavra) ||
            artistaSemAcento.includes(palavra) ||
            caixaSemAcento.includes(palavra) ||
            (palavraSemEspaco && caixaSemEspaco.includes(palavraSemEspaco))
          );
        });
      });

      let itensFiltrados = filtrarExato(dadosBrutos || []);

      // Nada exato: tenta de novo aceitando erro de digitação ("beatls" acha "beatles").
      if (!contarBusca && itensFiltrados.length === 0 && effectiveWords.some((p) => toleranciaDigitacao(p) > 0)) {
        itensFiltrados = await buscarComErroDeDigitacao(category, {
          effectiveWords,
          isVideo,
          colunas,
          filtroLoja,
          filtroCaixa,
          filtroGenero,
          ordenarColuna,
          ordenarDirecao,
        });
      }

      if (contarBusca) {
        const contagem = { data: [], count: itensFiltrados.length };
        setCacheLru(catalogServerCache, cacheKey, { result: contagem, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS }, CATALOG_CACHE_MAX_ENTRIES);
        return contagem;
      }

      const ordenados = ordenarResultadosBusca(itensFiltrados, {
        tokensBusca,
        isVideo,
        ordenarColuna,
        ordenarDirecao,
      });

      const inicio = (pagina - 1) * itensPorPagina;
      const paginados = ordenados.slice(inicio, inicio + itensPorPagina);
      const searchResult = { data: paginados, count: ordenados.length };
      setCacheLru(catalogServerCache, cacheKey, {
        result: searchResult,
        expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
      }, CATALOG_CACHE_MAX_ENTRIES);
      return searchResult;
    }

    let query = supabaseServer
      .from(category)
      .select(colunas, { count: 'exact' })
      .eq('deletado', false)
      .eq('ativo', true);

    if (filtroLoja) {
      query = query.eq('loja', filtroLoja);
    }

    query = aplicarFiltroCaixaNaQuery(query, filtroCaixa, filtroLoja);
    query = aplicarFiltroGenero(query, filtroGenero);

    if (ordenarColuna && ordenarDirecao) {
      const crescente = ordenarDirecao === 'asc';
      // DVD/VHS não têm artista: ordena por título.
      const colunaReal = (isVideo && ordenarColuna === 'artista') ? 'titulo' : ordenarColuna;
      query = query.order(colunaReal, { ascending: crescente, nullsFirst: false }).order('id', { ascending: true });
    } else {
      // Discos numa caixa só (filtro de caixa): título, como no caixote e na página da caixa.
      if (category === 'discos') {
        query = query.order('titulo').order('id', { ascending: true });
      } else {
        if (!isVideo) query = query.order('artista');
        query = query.order('titulo').order('id', { ascending: true });
      }
    }

    query = query.range((pagina - 1) * itensPorPagina, pagina * itensPorPagina - 1);

    const { data: dadosBrutos, count, error } = await query;
    if (error) {
      console.error('Erro na consulta do catálogo:', error);
      throw error;
    }

    const finalResult = { data: dadosBrutos || [], count: count || 0 };
    setCacheLru(catalogServerCache, cacheKey, {
      result: finalResult,
      expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
    }, CATALOG_CACHE_MAX_ENTRIES);
    return finalResult;
  },
};

// Quantos LPs ativos há em cada gênero (linha de gêneros, filtros e página /generos).
// Uma contagem por gênero, guardada por 10 minutos: não roda a cada acesso.
const contagemGeneros = { valor: null, expiraEm: 0 };
const CONTAGEM_TTL_MS = 10 * 60 * 1000;

export async function contarDiscosPorGenero(ids) {
  if (!supabaseServer) return {};
  if (contagemGeneros.valor && contagemGeneros.expiraEm > Date.now()) return contagemGeneros.valor;
  const resultados = await Promise.all(
    ids.map(async (id) => {
      const { count, error } = await supabaseServer
        .from('discos')
        .select('id', { count: 'exact', head: true })
        .eq('deletado', false)
        .eq('ativo', true)
        .contains('generos', [id]);
      if (error) throw error;
      return [id, count || 0];
    })
  );
  contagemGeneros.valor = Object.fromEntries(resultados);
  contagemGeneros.expiraEm = Date.now() + CONTAGEM_TTL_MS;
  return contagemGeneros.valor;
}
