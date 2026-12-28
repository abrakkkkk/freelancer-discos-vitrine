import 'server-only';
import { supabaseServer } from '@/lib/supabaseServer';
import { comCacheServidor, TAG_ESTOQUE } from '@/lib/cacheServidor';
import {
  CORTE_NOVOS,
  detectarLotesDeRecadastro,
  ehItemDeRecadastro,
  ordenarChegaramAgora,
} from '@/utils/chegaramAgora';

const COLUNAS = 'id, artista, titulo, preco, loja, caixa, ano, capa_url, observacao, condicoes';
const COLUNAS_CHEGARAM = `${COLUNAS}, criado_em`;
const POR_PRATELEIRA = 6;
const SUPABASE_PAGE_SIZE = 1000;
const TAMANHO_LOTE_VITRINE = 200;
const CACHE_TTL_MS = 5 * 60 * 1000;
let cache = null;

export function limparCacheVitrine() {
  cache = null;
}

const ativosComCapa = (colunas = COLUNAS) =>
  supabaseServer
    .from('discos')
    .select(colunas)
    .eq('ativo', true)
    .eq('deletado', false)
    .not('capa_url', 'is', null);

// "Em destaque": discos das caixas 49, 50 e 51 escolhidos por fama e vendas (Last.fm, Spotify,
// Deezer e certificações, levantados em 2026-11-13). Os primeiros de cada fila são a escolha
// principal; se um sair do estoque, entra o próximo da mesma fila.
const DESTAQUES = {
  internacionais: [
    31526, // Red Hot Chili Peppers, Californication
    31897, // Billie Eilish, When We All Fall Asleep, Where Do We Go?
    31896, // Michael Jackson, Number Ones
    32946, // David Bowie, The Rise And Fall Of Ziggy Stardust...
    31534, // Lauryn Hill, The Miseducation Of Lauryn Hill
  ],
  brasileiros: [
    20927, // Djonga, Heresia
    20909, // Rita Lee, Santa Rita De Sampa
    21937, // Alceu Valença, Molhado De Suor
    20894, // Caetano Veloso, Meu Coco
    24668, // Djavan, Malásia
  ],
};

// Alterna internacional e brasileiro, só com os que ainda estão no estoque.
async function emDestaque() {
  const ids = [...DESTAQUES.internacionais, ...DESTAQUES.brasileiros];
  const { data, error } = await ativosComCapa().in('id', ids);
  if (error) throw error;
  const emEstoque = new Map(data.map((d) => [d.id, d]));
  const filas = [DESTAQUES.internacionais, DESTAQUES.brasileiros].map((lista) =>
    lista.map((id) => emEstoque.get(id)).filter(Boolean),
  );
  const resultado = [];
  for (let i = 0; resultado.length < POR_PRATELEIRA && filas.some((f) => f.length); i++) {
    const fila = filas[i % 2].length ? filas[i % 2] : filas[(i + 1) % 2];
    resultado.push(fila.shift());
  }
  return resultado;
}

// Capas da abertura: capa de destaque mais nítida por cima e quatro capas das caixas 50 e 51 nos cantos.
// Se algum sair do estoque, entra o próximo da lista.
const HERO = {
  destaque: [31018, 28158, 31016], // Marvin Gaye (What's Going On), Chico Science, Kraftwerk
  capas: [28158, 31016, 22708, 30209, 25127, 30220, 31020], // Chico Science, Kraftwerk, Ana Frango Elétrico, Grace Jones, Marina Sena, Tom Zé, Green Day
};

async function capasDoHero() {
  const { data, error } = await ativosComCapa().in('id', [...HERO.destaque, ...HERO.capas]);
  if (error) throw error;
  const emEstoque = new Map(data.map((d) => [d.id, d]));
  const destaque = HERO.destaque.map((id) => emEstoque.get(id)).find(Boolean) || null;
  const capas = HERO.capas.map((id) => emEstoque.get(id)).filter((d) => d && d.id !== destaque?.id).slice(0, 4);
  return { destaque, capas };
}

// Candidatos a mais por prateleira, para sobrar depois de tirar repetidos.
const CANDIDATOS = 40;

// Uma prateleira com no máximo um disco por artista e sem discos já mostrados acima
// (capas do hero e prateleiras anteriores).
function semRepetir(itens, usados) {
  const artistas = new Set();
  const resultado = [];
  for (const d of itens) {
    if (resultado.length >= POR_PRATELEIRA) break;
    const artista = String(d.artista || '').trim().toLowerCase();
    if (usados.has(d.id) || (artista && artistas.has(artista))) continue;
    if (artista) artistas.add(artista);
    resultado.push(d);
  }
  resultado.forEach((d) => usados.add(d.id));
  return resultado;
}

// Antes de CORTE_NOVOS: caixas 50 e 51 da Loja 1, mais caixa 49 com prensagem de 2018 em diante.
// A partir de CORTE_NOVOS: qualquer disco novo cadastrado (Loja 1 ou 2), filtrando lotes de
// recadastro de caixote inteiro (>= 40 discos/dia na mesma loja + caixa, exceto 49, 50 e 51).
const CORTE_49 = '2026-11-16T14:45:00';
const prensagemRecente = (d) => Number(d.ano) >= 2018;
const daCaixa49Valido = (d) => String(d.caixa) !== '49' || prensagemRecente(d);
const consultaChegaramLegado = () =>
  ativosComCapa()
    .eq('loja', 'Loja 1')
    .lt('criado_em', CORTE_NOVOS)
    .or(`caixa.in.(50,51),and(caixa.eq.49,criado_em.gte.${CORTE_49})`)
    .order('criado_em', { ascending: false });
const consultaImportados = () =>
  ativosComCapa().ilike('observacao', '%importado%').order('criado_em', { ascending: false });
const consultaCompactos = () =>
  ativosComCapa().ilike('caixa', 'compactos').order('criado_em', { ascending: false });
const consultaTodosCompactos = () =>
  supabaseServer
    .from('discos')
    .select(COLUNAS)
    .eq('ativo', true)
    .eq('deletado', false)
    .ilike('caixa', 'compactos')
    .order('criado_em', { ascending: false });

// Conta todos os discos ativos desde CORTE_NOVOS (com ou sem capa) para detectar recadastros em lote.
async function buscarLotesDeRecadastro() {
  const linhas = [];
  for (let inicio = 0; ; inicio += SUPABASE_PAGE_SIZE) {
    const { data, error } = await supabaseServer
      .from('discos')
      .select('loja, caixa, criado_em')
      .eq('ativo', true)
      .eq('deletado', false)
      .gte('criado_em', CORTE_NOVOS)
      .order('id', { ascending: true })
      .range(inicio, inicio + SUPABASE_PAGE_SIZE - 1);
    if (error) throw new Error(`Erro ao verificar lotes de recadastro: ${error.message}`);
    if (Array.isArray(data)) linhas.push(...data);
    if (!data || data.length < SUPABASE_PAGE_SIZE) break;
  }
  return detectarLotesDeRecadastro(linhas);
}

// Busca discos novos com capa a partir de CORTE_NOVOS, pulando lotes de recadastro.
async function buscarNovosDesdeCorte(lotesDeRecadastro, limite = Infinity) {
  const tamanhoPagina = Number.isFinite(limite) ? TAMANHO_LOTE_VITRINE : SUPABASE_PAGE_SIZE;
  // Busca janela mínima maior que o limite para que a priorização não seja cortada antes da ordenação.
  const metaColeta = Number.isFinite(limite) ? Math.max(limite, TAMANHO_LOTE_VITRINE) : Infinity;
  const validos = [];
  for (let inicio = 0; ; inicio += tamanhoPagina) {
    const { data, error } = await ativosComCapa(COLUNAS_CHEGARAM)
      .gte('criado_em', CORTE_NOVOS)
      .order('criado_em', { ascending: false })
      .order('id', { ascending: false })
      .range(inicio, inicio + tamanhoPagina - 1);
    if (error) throw new Error(`Erro ao buscar discos novos: ${error.message}`);
    for (const d of data || []) {
      if (!ehItemDeRecadastro(d, lotesDeRecadastro)) validos.push(d);
      if (validos.length >= metaColeta) break;
    }
    if (validos.length >= metaColeta || !data || data.length < tamanhoPagina) break;
  }
  const ordenados = ordenarChegaramAgora(validos);
  return Number.isFinite(limite) ? ordenados.slice(0, limite) : ordenados;
}

// Lista completa de uma prateleira, para a página dela. Erro do banco vai para error.js.
async function listaCompleta(consulta) {
  if (!supabaseServer) return [];
  const { data, error } = await consulta();
  if (error) throw new Error(`Erro ao buscar a lista: ${error.message}`);
  return (data || []).map((d) => ({ ...d, categoria: 'discos' }));
}

// Na página, depois dos que chegaram, os discos antigos da caixa 49 com prensagem recente.
const consultaCaixa49Antiga = () =>
  ativosComCapa().eq('loja', 'Loja 1').eq('caixa', '49').lt('criado_em', CORTE_49).order('criado_em', { ascending: false });

async function buscarChegaramAgoraSemCache() {
  if (!supabaseServer) return [];
  const lotesRecadastro = await buscarLotesDeRecadastro();
  const [novos, legado, caixa49] = await Promise.all([
    buscarNovosDesdeCorte(lotesRecadastro),
    listaCompleta(consultaChegaramLegado),
    listaCompleta(consultaCaixa49Antiga),
  ]);
  const vistos = new Set();
  const resultado = [];
  for (const item of [
    ...novos.map((d) => ({ ...d, categoria: 'discos' })),
    ...legado.filter(daCaixa49Valido),
    ...caixa49.filter(prensagemRecente),
  ]) {
    if (vistos.has(item.id)) continue;
    vistos.add(item.id);
    resultado.push(item);
  }
  return resultado;
}

const getChegaramAgoraCacheado = comCacheServidor(
  buscarChegaramAgoraSemCache,
  ['vitrine-chegaram-agora-v1'],
  { tags: [TAG_ESTOQUE], revalidate: 3600 }
);

export async function getChegaramAgora() {
  if (!supabaseServer) return [];
  return getChegaramAgoraCacheado();
}
export const getImportados = () => listaCompleta(consultaImportados);
export const getCompactos = () => listaCompleta(consultaTodosCompactos);

async function candidatosChegaram() {
  const lotesRecadastro = await buscarLotesDeRecadastro();
  const novos = await buscarNovosDesdeCorte(lotesRecadastro, CANDIDATOS);
  if (novos.length >= CANDIDATOS) return novos;
  const { data, error } = await consultaChegaramLegado().limit(CANDIDATOS);
  if (error) return novos;
  const vistos = new Set(novos.map((d) => d.id));
  const legado = (data || []).filter((d) => !vistos.has(d.id) && daCaixa49Valido(d));
  return [...novos, ...legado];
}

/** Prateleiras da página inicial: só discos com capa. Se uma falhar, ela vem vazia. */
export async function getVitrine() {
  if (cache && cache.expiresAt > Date.now()) return cache.data;
  if (!supabaseServer) return { chegaram: [], destaques: [], importados: [], compactos: [], total: 0, hero: { destaque: null, capas: [] } };

  const [chegaram, destaques, importados, compactos, total, hero] = await Promise.all([
    candidatosChegaram().catch(() => []),
    emDestaque().catch(() => []),
    consultaImportados().limit(CANDIDATOS).then(({ data, error }) => (error ? [] : data)),
    consultaCompactos().limit(CANDIDATOS).then(({ data, error }) => (error ? [] : data)),
    supabaseServer.from('discos').select('id', { count: 'exact', head: true })
      .eq('ativo', true).eq('deletado', false)
      .then(({ count, error }) => (error ? 0 : count || 0)),
    capasDoHero().catch(() => ({ destaque: null, capas: [] })),
  ]);

  // Contagem que falhou volta 0: usa a última boa e não guarda o resultado no cache.
  const totalBom = total || cache?.data.total || 0;
  // A pilha do hero e "Em destaque" são escolhidas à mão (podem repetir disco entre si);
  // "Chegaram agora", "Importados" e "Compactos" não repetem nenhum deles.
  const usados = new Set([hero.destaque?.id, ...hero.capas.map((d) => d.id), ...destaques.map((d) => d.id)].filter(Boolean));
  const data = {
    chegaram: semRepetir(chegaram, usados),
    destaques,
    importados: semRepetir(importados, usados),
    compactos: semRepetir(compactos, usados),
    total: totalBom,
    hero,
  };
  if (total) cache = { data, expiresAt: Date.now() + CACHE_TTL_MS };
  return data;
}
