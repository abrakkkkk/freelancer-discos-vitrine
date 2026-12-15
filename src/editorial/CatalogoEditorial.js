'use client';

import { Suspense, useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import LogoLoja from '@/components/LogoLoja';
import { useSearchParams } from 'next/navigation';
import CategoryTabs, { CATEGORIES } from '@/components/CategoryTabs';
import CatalogFilters from '@/components/CatalogFilters';
import ListaEditorial, { ListaCarregando } from './ListaEditorial';
import FiltrosLaterais from './FiltrosLaterais';
import LinhaGeneros from './LinhaGeneros';
import { GENEROS, generoPorId } from '@/utils/generos';
import ProductDetailSheet from '@/components/ProductDetailSheet';
import CatalogPagination from '@/components/CatalogPagination';
import { BarraEditorial, NavDesktopEditorial } from './NavEditorial';
import { useCart } from '@/components/CartProvider';
import { ESTADO_PADRAO, lerEstadoDaUrl, montarQueryDoEstado } from '@/utils/catalogUrl';
import Botao from '@/components/Botao';
import BuscaTopo from './BuscaTopo';
import { TotalEstoqueContext } from './totalEstoque';
import { VitrineAbrirContext, VitrineSecaoContext } from './VitrineLoja';

const CLIENT_CACHE_TTL_MS = 60 * 1000;
const FETCH_TIMEOUT_MS = 10 * 1000;

const clientCatalogCache = new Map();
const clientCaixasCache = new Map();
// Último estado da sessão: ao voltar para "/" sem filtros na URL, restaura a busca anterior.
let savedViewState = { ...ESTADO_PADRAO };

function buildCatalogCacheKey({ categoria, pagina, loja, caixa, genero = '', busca, ordenacao }) {
  return `${categoria}|${pagina}|${loja}|${caixa}|${genero}|${busca}|${ordenacao}`;
}

// Contagem dos gêneros (LPs): uma consulta por sessão, a resposta já vem guardada da CDN por 1 hora.
let contagemGenerosPromessa = null;
function carregarContagemGeneros() {
  contagemGenerosPromessa ??= fetch('/api/generos')
    .then((r) => {
      if (!r.ok) throw new Error('Falha ao carregar gêneros');
      return r.json();
    })
    .then((d) => d.contagem || {})
    .catch(() => {
      contagemGenerosPromessa = null;
      return {};
    });
  return contagemGenerosPromessa;
}

/** Gêneros com discos, do maior para o menor. Sem contagem ainda, lista vazia (nada aparece). */
function generosComDiscos(contagem) {
  return GENEROS.map((g) => ({ ...g, total: contagem?.[g.id] || 0 }))
    .filter((g) => g.total > 0)
    .sort((a, b) => b.total - a.total);
}

// Contagem no nome do formato da aba ("12.861 discos").
const NOME_CONTAGEM = {
  discos: ['disco', 'discos'],
  cds: ['CD', 'CDs'],
  dvds: ['DVD', 'DVDs'],
  vhs: ['fita', 'fitas'],
};

// useSearchParams exige um Suspense: no build a página é estática e a URL só existe no navegador.
// `vitrine`: conteúdo mostrado acima do catálogo enquanto não há busca nem filtro.
// `vitrineNoMeio`: no celular, a vitrine também aparece depois da busca (abertura em cima, prateleiras no meio).
export default function CatalogoEditorialPage({ vitrine = null, vitrineNoMeio = false, className = '' }) {
  return (
    <Suspense fallback={<CatalogoCarregando vitrine={vitrine} className={className} />}>
      <Catalogo vitrine={vitrine} vitrineNoMeio={vitrineNoMeio} className={className} />
    </Suspense>
  );
}

function OutrosFormatos({ formatos, onEscolher }) {
  if (!formatos.length) return null;
  return (
    <div className="outrosFormatos">
      <span>Também tem em</span>
      {formatos.map((f) => (
        <button key={f.id} type="button" className="filterChip tabularNums" onClick={() => onEscolher(f.id)}>
          <span>
            {f.label} ({f.total.toLocaleString('pt-BR')})
          </span>
        </button>
      ))}
    </div>
  );
}

function SemResultados({
  busca,
  formato,
  temFiltros,
  outrosFormatos,
  onLimparBusca,
  onLimparFiltros,
  onEscolherFormato,
}) {
  const titulo = busca
    ? `Nada encontrado para “${busca}” em ${formato}`
    : temFiltros
      ? `Nenhum item em ${formato} com estes filtros`
      : `Nenhum item em ${formato} no momento`;
  const dica = outrosFormatos.length
    ? 'Essa busca tem resultados em outro formato.'
    : busca && temFiltros
      ? 'Confira a grafia ou tire os filtros.'
      : busca
        ? 'Confira a grafia ou busque só pelo nome do artista.'
        : temFiltros
          ? 'Tire os filtros para ver mais itens.'
          : 'Veja os outros formatos nas abas acima.';

  return (
    <div className="semResultados">
      <p className="semResultadosTitulo">{titulo}</p>
      <p className="semResultadosDica">{dica}</p>

      <OutrosFormatos formatos={outrosFormatos} onEscolher={onEscolherFormato} />

      {(busca || temFiltros) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginTop: '16px' }}>
          {busca && (
            <Botao onClick={onLimparBusca}>Limpar busca</Botao>
          )}
          {temFiltros && (
            <Botao onClick={onLimparFiltros}>Limpar filtros</Botao>
          )}
        </div>
      )}
    </div>
  );
}

function CatalogoCarregando({ vitrine = null, className = '' }) {
  return (
    <div className={`pageContainer ${className}`.trim()}>
      <header className="storeHeader">
        <Link href="/" className="headerBrandLink" aria-label="Freelancer Discos — Página inicial">
          <LogoLoja />
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">Freelancer Discos</h1>
            <p className="headerSubtitle">Vitrine do estoque</p>
          </div>
        </Link>
        <NavDesktopEditorial />
      </header>
      <main id="conteudo">
        {vitrine && <div className="vitrineTopo">{vitrine}</div>}
        <ListaCarregando />
      </main>
      <BarraEditorial />
    </div>
  );
}

function Catalogo({ vitrine = null, vitrineNoMeio = false, className = '' }) {
  const searchParams = useSearchParams();
  // Filtros da URL têm prioridade (link compartilhado, F5); sem eles, volta ao último estado.
  const [estadoInicial] = useState(() => lerEstadoDaUrl(searchParams) || savedViewState);

  const [categoria, setCategoria] = useState(estadoInicial.categoria);
  const [busca, setBusca] = useState(estadoInicial.busca);
  const [debouncedBusca, setDebouncedBusca] = useState(() => estadoInicial.busca.trim());
  const [loja, setLoja] = useState(estadoInicial.loja);
  const [caixa, setCaixa] = useState(estadoInicial.caixa);
  const [genero, setGenero] = useState(estadoInicial.genero || '');
  const [contagemGeneros, setContagemGeneros] = useState(null);
  const [caixas, setCaixas] = useState(() => clientCaixasCache.get(estadoInicial.loja) || []);
  const [ordenacao, setOrdenacao] = useState(estadoInicial.ordenacao);
  const [pagina, setPagina] = useState(estadoInicial.pagina);

  const initialCacheEntry = clientCatalogCache.get(
    buildCatalogCacheKey({
      categoria: estadoInicial.categoria,
      pagina: estadoInicial.pagina,
      loja: estadoInicial.loja,
      caixa: estadoInicial.caixa,
      genero: estadoInicial.genero || '',
      busca: estadoInicial.busca,
      ordenacao: estadoInicial.ordenacao,
    })
  );
  const hasValidInitialCache =
    Boolean(initialCacheEntry) && initialCacheEntry.expiresAt > Date.now();

  const [itens, setItens] = useState(() =>
    hasValidInitialCache ? initialCacheEntry.itens : []
  );
  const [total, setTotal] = useState(() =>
    hasValidInitialCache ? initialCacheEntry.total : 0
  );
  const [totalPaginas, setTotalPaginas] = useState(() =>
    hasValidInitialCache ? initialCacheEntry.totalPaginas : 1
  );
  const [loading, setLoading] = useState(() => !hasValidInitialCache);
  const [erro, setErro] = useState(null);
  const [ehCelular, setEhCelular] = useState(false);

  const [detailItem, setDetailItem] = useState(null);
  const { estaNaSacola, adicionar: adicionarNaSacola } = useCart();

  useEffect(() => {
    if (!vitrineNoMeio || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const atualizar = () => setEhCelular(mq.matches);
    atualizar();
    mq.addEventListener?.('change', atualizar);
    return () => mq.removeEventListener?.('change', atualizar);
  }, [vitrineNoMeio]);

  // Guarda o estado na sessão e o espelha na URL.
  // replaceState: trocar filtro não cria uma entrada nova no "voltar" do navegador.
  useEffect(() => {
    savedViewState = {
      categoria,
      busca: debouncedBusca,
      loja,
      caixa,
      genero,
      ordenacao,
      pagina,
    };
    const query = montarQueryDoEstado(savedViewState);
    const atual = window.location.search.replace(/^\?/, '');
    if (query !== atual) {
      const url = query ? `?${query}` : window.location.pathname;
      window.history.replaceState(window.history.state, '', url);
    }
  }, [categoria, debouncedBusca, loja, caixa, genero, ordenacao, pagina]);

  // A página volta para 1 só quando a busca efetiva muda (após o debounce),
  // para não disparar uma consulta extra com o termo antigo.
  const ultimaBuscaRef = useRef(estadoInicial.busca.trim());
  useEffect(() => {
    const normalizada = busca.trim();
    const aplicar = () => {
      if (normalizada === ultimaBuscaRef.current) return;
      ultimaBuscaRef.current = normalizada;
      setDebouncedBusca(normalizada);
      setPagina(1);
    };
    if (!normalizada) {
      aplicar();
      return;
    }
    const timer = setTimeout(aplicar, 280);
    return () => clearTimeout(timer);
  }, [busca]);

  const handleAddToCart = (item) => {
    adicionarNaSacola({ ...item, categoria: item.categoria || categoria });
  };

  const caixasAbortRef = useRef(null);
  useEffect(() => () => caixasAbortRef.current?.abort(), []);

  const loadCaixas = useCallback(
    async (forceRefresh = false) => {
      const cachedCaixas = clientCaixasCache.get(loja);
      if (!forceRefresh && cachedCaixas) {
        setCaixas(cachedCaixas);
        return;
      }

      caixasAbortRef.current?.abort();
      const controller = new AbortController();
      caixasAbortRef.current = controller;
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

      try {
        const res = await fetch(`/api/caixas?loja=${encodeURIComponent(loja)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          if (!controller.signal.aborted && data.caixas) {
            clientCaixasCache.set(loja, data.caixas);
            setCaixas(data.caixas);
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error('Erro ao buscar caixas:', err);
        }
      } finally {
        clearTimeout(timer);
        if (caixasAbortRef.current === controller) {
          caixasAbortRef.current = null;
        }
      }
    },
    [loja]
  );

  useEffect(() => {
    loadCaixas(false);
  }, [loadCaixas]);

  // Consulta em andamento: uma nova consulta cancela a anterior, para que uma resposta
  // atrasada (ex.: termo de busca antigo) não sobrescreva o resultado mais recente.
  const consultaRef = useRef(null);
  useEffect(() => () => consultaRef.current?.abort(), []);

  const loadCatalogo = useCallback(
    async (forceRefresh = false) => {
      consultaRef.current?.abort();
      consultaRef.current = null;

      const cacheKey = buildCatalogCacheKey({
        categoria,
        pagina,
        loja,
        caixa,
        genero,
        busca: debouncedBusca,
        ordenacao,
      });

      if (!forceRefresh) {
        const cached = clientCatalogCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
          setItens(cached.itens);
          setTotal(cached.total);
          setTotalPaginas(cached.totalPaginas);
          setLoading(false);
          setErro(null);
          return;
        }
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setLoading(false);
        setErro('Você está sem conexão. Assim que a internet voltar, o catálogo recarrega.');
        return;
      }

      setLoading(true);
      setErro(null);

      let ordenarColuna = null;
      let ordenarDirecao = null;

      if (ordenacao === 'caixa_asc') {
        ordenarColuna = 'caixa';
        ordenarDirecao = 'asc';
      } else if (ordenacao === 'preco_asc') {
        ordenarColuna = 'preco';
        ordenarDirecao = 'asc';
      } else if (ordenacao === 'preco_desc') {
        ordenarColuna = 'preco';
        ordenarDirecao = 'desc';
      } else if (ordenacao === 'artista_asc') {
        ordenarColuna = 'artista';
        ordenarDirecao = 'asc';
      } else if (ordenacao === 'titulo_asc') {
        ordenarColuna = 'titulo';
        ordenarDirecao = 'asc';
      }

      const controller = new AbortController();
      consultaRef.current = controller;
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, FETCH_TIMEOUT_MS);

      try {
        const params = new URLSearchParams({
          categoria,
          pagina: String(pagina),
          loja,
          caixa,
          busca: debouncedBusca,
        });
        if (genero) params.set('genero', genero);

        if (ordenarColuna) params.set('ordenarColuna', ordenarColuna);
        if (ordenarDirecao) params.set('ordenarDirecao', ordenarDirecao);

        const res = await fetch(`/api/catalogo?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Falha ao consultar produtos');

        const data = await res.json();
        if (controller.signal.aborted) return;
        const nextItens = data.itens || [];
        const nextTotal = data.total || 0;
        const nextTotalPaginas = data.totalPaginas || 1;

        clientCatalogCache.set(cacheKey, {
          itens: nextItens,
          total: nextTotal,
          totalPaginas: nextTotalPaginas,
          expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
        });

        setItens(nextItens);
        setTotal(nextTotal);
        setTotalPaginas(nextTotalPaginas);
      } catch (err) {
        // Cancelada por uma consulta mais nova: quem assume o estado é a nova.
        if (controller.signal.aborted && !timedOut) return;
        console.error(err);
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setErro('Você está sem conexão. Assim que a internet voltar, o catálogo recarrega.');
        } else if (timedOut) {
          setErro('A conexão demorou demais. Tente de novo.');
        } else {
          setErro('Catálogo indisponível no momento. Tente de novo.');
        }
      } finally {
        clearTimeout(timer);
        if (consultaRef.current === controller) {
          consultaRef.current = null;
          setLoading(false);
        }
      }
    },
    [categoria, pagina, loja, caixa, genero, debouncedBusca, ordenacao]
  );

  useEffect(() => {
    loadCatalogo(false);
  }, [loadCatalogo]);

  const erroRef = useRef(erro);
  erroRef.current = erro;

  const tentarDeNovo = useCallback(() => {
    loadCatalogo(true);
    if (!clientCaixasCache.has(loja)) {
      loadCaixas(true);
    }
  }, [loadCatalogo, loadCaixas, loja]);

  useEffect(() => {
    const aoVoltarOnline = () => {
      if (erroRef.current) loadCatalogo(true);
      if (!clientCaixasCache.has(loja)) loadCaixas(true);
    };
    window.addEventListener('online', aoVoltarOnline);
    return () => window.removeEventListener('online', aoVoltarOnline);
  }, [loadCatalogo, loadCaixas, loja]);

  // Com busca, conta quantos resultados a mesma busca tem nos outros formatos: a busca só
  // olha a aba aberta, e quem procura "caetano" em Discos não sabe que há CDs dele.
  const [outrosFormatos, setOutrosFormatos] = useState([]);
  useEffect(() => {
    setOutrosFormatos([]);
    if (!debouncedBusca) return;

    const controller = new AbortController();
    const outras = CATEGORIES.filter((c) => c.id !== categoria);
    Promise.all(
      outras.map(async (c) => {
        const params = new URLSearchParams({ categoria: c.id, pagina: '1', loja, busca: debouncedBusca, contar: '1' });
        const res = await fetch(`/api/catalogo?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) return null;
        const data = await res.json();
        return data.total > 0 ? { id: c.id, label: c.label, total: data.total } : null;
      })
    )
      .then((lista) => {
        if (!controller.signal.aborted) setOutrosFormatos(lista.filter(Boolean));
      })
      // Contagem é um extra: se falhar, a busca principal segue normal.
      .catch(() => {});
    return () => controller.abort();
  }, [debouncedBusca, categoria, loja]);

  const handleTabChange = (novaCategoria) => {
    setCategoria(novaCategoria);
    setPagina(1);
    setCaixa('');
    // Gênero só existe nos LPs.
    if (novaCategoria !== 'discos') setGenero('');
    // DVDs e VHS não têm artista: mantém a mesma conversão da URL.
    if ((novaCategoria === 'dvds' || novaCategoria === 'vhs') && ordenacao === 'artista_asc') {
      setOrdenacao('titulo_asc');
    }
  };

  useEffect(() => {
    let ativo = true;
    carregarContagemGeneros().then((c) => ativo && setContagemGeneros(c));
    return () => {
      ativo = false;
    };
  }, []);
  const generosDisponiveis = categoria === 'discos' ? generosComDiscos(contagemGeneros) : [];

  const handleGeneroChange = (novoGenero) => {
    setGenero(novoGenero);
    setPagina(1);
  };

  // Gênero tocado no detalhe aberto: fecha o detalhe e só depois filtra, porque fechar faz um
  // "voltar" no histórico, que desfaria a URL nova. Leva a página até o começo da lista.
  const escolherGeneroDoDetalhe = (novoGenero) => {
    let feito = false;
    const aplicar = () => {
      if (feito) return;
      feito = true;
      handleGeneroChange(novoGenero);
      const alvo = [...document.querySelectorAll('#todo-o-estoque, .edBuscaCatalogo')].find((e) => e.offsetParent);
      alvo?.scrollIntoView({ block: 'start' });
    };
    window.addEventListener('popstate', () => setTimeout(aplicar, 0), { once: true });
    setTimeout(aplicar, 400);
    setDetailItem(null);
  };

  // Celular: a vitrine some ou volta acima da busca enquanto o cliente digita. Guardamos onde o
  // campo estava para mantê-lo parado na tela (ver o efeito logo abaixo de semFiltro).
  const buscaRef = useRef(null);
  const buscaTopoAntes = useRef(null);

  const handleBuscaChange = (novaBusca) => {
    if (buscaRef.current) buscaTopoAntes.current = buscaRef.current.getBoundingClientRect().top;
    setBusca(novaBusca);
  };

  // Ao tocar na busca com a vitrine aberta, a página rola até o campo. Assim, quando a vitrine
  // acima some, dá para compensar a rolagem e o campo não pula.
  // Só o campo de texto: o botão Filtros fica no mesmo bloco, e rolar a página no meio do
  // toque nele cancelava o clique (era preciso tocar duas vezes).
  const aoFocarBusca = (e) => {
    if (e.target.tagName !== 'INPUT') return;
    const el = buscaRef.current;
    if (!vitrineNoMeio || !el || !window.matchMedia('(max-width: 1023px)').matches) return;
    const topo = el.getBoundingClientRect().top;
    if (topo > 12) window.scrollBy({ top: topo - 12, behavior: 'instant' });
  };

  const handleLojaChange = (novaLoja) => {
    setLoja(novaLoja);
    setPagina(1);
  };

  const handleCaixaChange = (novaCaixa) => {
    setCaixa(novaCaixa);
    setPagina(1);
  };

  const handleOrdenacaoChange = (novaOrdenacao) => {
    setOrdenacao(novaOrdenacao);
    setPagina(1);
  };

  const semFiltro = categoria === 'discos' && !debouncedBusca && !loja && !caixa && !genero && ordenacao === 'padrao' && pagina === 1;

  const irParaInicio = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setDetailItem(null);
    setCategoria('discos');
    ultimaBuscaRef.current = '';
    setBusca('');
    setDebouncedBusca('');
    setLoja('');
    setCaixa('');
    setGenero('');
    setOrdenacao('padrao');
    setPagina(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useLayoutEffect(() => {
    const antes = buscaTopoAntes.current;
    const el = buscaRef.current;
    buscaTopoAntes.current = null;
    if (antes == null || !el || !vitrineNoMeio) return;
    const deslocou = el.getBoundingClientRect().top - antes;
    if (Math.abs(deslocou) > 1) window.scrollBy({ top: deslocou, behavior: 'instant' });
  }, [semFiltro, vitrineNoMeio]);

  const abrirDaVitrine = useCallback((item) => {
    setDetailItem({ ...item, categoria: item.categoria || 'discos' });
  }, []);

  return (
    <TotalEstoqueContext.Provider value={semFiltro && !loading && !erro && total ? total : null}>
    <VitrineAbrirContext.Provider value={abrirDaVitrine}>
    <div className={`pageContainer ${className}`.trim()}>
      <header className="storeHeader">
        <Link href="/" onClick={irParaInicio} className="headerBrandLink" aria-label="Freelancer Discos — Página inicial">
          <LogoLoja />
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">Freelancer Discos</h1>
            <p className="headerSubtitle">Vitrine do estoque</p>
          </div>
        </Link>

        {vitrine && (
          <BuscaTopo
            busca={busca}
            onBuscaChange={handleBuscaChange}
            placeholder="Artista ou álbum"
            rotulo={`Buscar em ${(NOME_CONTAGEM[categoria] || NOME_CONTAGEM.discos)[1]}`}
          />
        )}

        <NavDesktopEditorial />
      </header>

      <main id="conteudo">
      {vitrine && semFiltro && (
        <div className="vitrineTopo">
          <VitrineSecaoContext.Provider value={ehCelular && vitrineNoMeio ? 'abertura' : 'tudo'}>
            {vitrine}
          </VitrineSecaoContext.Provider>
        </div>
      )}

      {vitrine && (
        <div id="todo-o-estoque" className="edCaixaCab edEstoqueCab" data-todo-o-estoque>
          <h2 className="edCaixaNum">
            {debouncedBusca ? `Busca: “${debouncedBusca}”` : genero ? generoPorId(genero)?.nome : 'Todo o estoque'}
          </h2>
          <p className="edEstoqueContagem tabularNums" aria-live="polite">
            {loading ? 'Carregando…' : erro ? null : (
              <>
                <strong>{total.toLocaleString('pt-BR')}</strong>{' '}
                {(NOME_CONTAGEM[categoria] || NOME_CONTAGEM.discos)[total === 1 ? 0 : 1]}
              </>
            )}
          </p>
          <div className="edEstoqueAbas">
            <CategoryTabs activeTab={categoria} onTabChange={handleTabChange} />
          </div>
        </div>
      )}

      {/* No celular estes dois contêineres usam display: contents e não afetam
          a disposição. */}
      <div className="edCatalogo">
      <FiltrosLaterais
        loja={loja}
        onLoja={(nova) => {
          handleLojaChange(nova);
          handleCaixaChange('');
        }}
        caixa={caixa}
        onCaixa={handleCaixaChange}
        caixas={caixas}
        ordenacao={ordenacao}
        onOrdenacao={handleOrdenacaoChange}
        temBusca={Boolean(busca.trim())}
        tipo={categoria}
        generos={generosDisponiveis}
        genero={genero}
        onGenero={handleGeneroChange}
      />
      <div className="edCatalogoPrincipal">

      <div className="edAbasCatalogo" style={{ marginBottom: '12px' }}>
        <CategoryTabs activeTab={categoria} onTabChange={handleTabChange} />
      </div>

      <div className="edBuscaCatalogo" ref={buscaRef} onFocus={aoFocarBusca} style={{ marginBottom: '14px' }}>
        <CatalogFilters
          busca={busca}
          onBuscaChange={handleBuscaChange}
          loja={loja}
          onLojaChange={handleLojaChange}
          caixa={caixa}
          onCaixaChange={handleCaixaChange}
          caixas={caixas}
          ordenacao={ordenacao}
          onOrdenacaoChange={handleOrdenacaoChange}
          tipo={categoria}
        />
      </div>

      <LinhaGeneros generos={generosDisponiveis} genero={genero} onGenero={handleGeneroChange} />

      {vitrine && vitrineNoMeio && semFiltro && ehCelular && (
        <div className="vitrineMeio">
          <VitrineSecaoContext.Provider value="prateleiras">
            {vitrine}
          </VitrineSecaoContext.Provider>
          <div className="edCaixaCab" data-todo-o-estoque>
            <h2 className="edCaixaNum">Todo o estoque</h2>
          </div>
        </div>
      )}

      <p
        className="tabularNums edContagem"
        aria-live="polite"
        style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '10px', padding: '0 2px' }}
      >
        {loading ? (
          'Carregando…'
        ) : erro ? null : (
          <>
            <strong style={{ color: 'var(--text-strong)', fontWeight: 500 }}>
              {total.toLocaleString('pt-BR')}
            </strong>{' '}
            {(NOME_CONTAGEM[categoria] || NOME_CONTAGEM.discos)[total === 1 ? 0 : 1]}
          </>
        )}
      </p>

      {!loading && !erro && itens.length > 0 && (
        <OutrosFormatos formatos={outrosFormatos} onEscolher={handleTabChange} />
      )}

      {erro && (
        <div
          style={{
            padding: '16px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            color: 'var(--text-strong)',
            textAlign: 'center',
            marginBottom: '16px',
          }}
        >
          <p style={{ marginBottom: '8px', fontSize: '14px' }}>{erro}</p>
          <button
            type="button"
            onClick={tentarDeNovo}
            style={{
              minHeight: '44px',
              padding: '0 18px',
              backgroundColor: 'var(--accent)',
              border: 'none',
              borderRadius: '8px',
              color: 'var(--on-accent)',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Tentar de novo
          </button>
        </div>
      )}

      {/* Com erro, só o aviso acima, sem "Nenhum item encontrado". */}
      {erro && !loading ? null : loading ? (
        <ListaCarregando />
      ) : itens.length === 0 ? (
        <SemResultados
          busca={debouncedBusca}
          formato={CATEGORIES.find((c) => c.id === categoria)?.label || 'Discos'}
          temFiltros={Boolean(loja || caixa || genero)}
          outrosFormatos={outrosFormatos}
          onLimparBusca={() => handleBuscaChange('')}
          onLimparFiltros={() => {
            handleLojaChange('');
            handleCaixaChange('');
            handleGeneroChange('');
          }}
          onEscolherFormato={handleTabChange}
        />
      ) : (
        <ListaEditorial
          itens={itens}
          categoria={categoria}
          // Só sem busca na ordem por caixa os discos são agrupados; com busca ou outra ordem, a caixa vai em cada linha.
          agruparPorCaixa={!debouncedBusca && (ordenacao === 'padrao' || ordenacao === 'caixa_asc') && categoria === 'discos'}
          estaNaSacola={(item) => estaNaSacola({ ...item, categoria })}
          onAdicionar={handleAddToCart}
          onAbrir={(i) => setDetailItem({ ...i, categoria })}
        />
      )}

      {!loading && !erro && (
        <CatalogPagination
          pagina={pagina}
          totalPaginas={totalPaginas}
          onPageChange={(p) => setPagina(p)}
        />
      )}
      </div>
      </div>
      </main>

      <ProductDetailSheet
        item={detailItem}
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        isInCart={
          detailItem
            ? estaNaSacola({ ...detailItem, categoria: detailItem.categoria || categoria })
            : false
        }
        onAddToCart={handleAddToCart}
        tipo={detailItem?.categoria || categoria}
        onGenero={escolherGeneroDoDetalhe}
      />

      <BarraEditorial />
    </div>
    </VitrineAbrirContext.Provider>
    </TotalEstoqueContext.Provider>
  );
}
