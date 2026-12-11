import fs from 'fs';
import path from 'path';
import { supabaseServer } from '@/lib/supabaseServer';
import { isValidCategory } from '@/services/catalogService';
import { findCover, getDiscogsRestante } from '@/services/coverService';
import { normalizeText } from '@/utils/coverMatch';

// Capa confirmada (artista, título, volume e ano) é gravada em capa_url para não ser
// buscada de novo. Para gravar, a rota lê os dados do item no banco pelo id: o que vem na
// URL nunca decide o que é gravado. Sem id, só busca e não grava.

// "v2" separa este cache, só com capas conferidas, do covers_cache.json antigo, sem conferência.
const CACHE_FILE = path.resolve(process.cwd(), '.cache/covers_cache_v2.json');
const CACHE_MAX_ENTRIES = 5000;
const NEGATIVE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_PARAM_LENGTH = 200;
const PODE_GRAVAR_DISCO = process.env.NODE_ENV !== 'production' && !process.env.VERCEL;

const cache = new Map();
const emAndamento = new Map();

try {
  if (PODE_GRAVAR_DISCO && fs.existsSync(CACHE_FILE)) {
    const salvo = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
    for (const [k, v] of Object.entries(salvo)) cache.set(k, v);
  }
} catch (err) {
  console.warn('Cache de capas ignorado:', err.message);
}

function lerCache(key) {
  const entrada = cache.get(key);
  if (!entrada) return undefined;
  if (!entrada.cover && Date.now() - (entrada.em || 0) > NEGATIVE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return entrada;
}

function gravarCache(key, entrada) {
  cache.delete(key);
  cache.set(key, entrada);
  while (cache.size > CACHE_MAX_ENTRIES) {
    cache.delete(cache.keys().next().value);
  }
  if (entrada.cover) agendarGravacaoEmDisco();
}

let timerDisco = null;
function agendarGravacaoEmDisco() {
  if (!PODE_GRAVAR_DISCO) return;
  clearTimeout(timerDisco);
  timerDisco = setTimeout(async () => {
    try {
      const positivos = Object.fromEntries([...cache].filter(([, v]) => v.cover));
      await fs.promises.mkdir(path.dirname(CACHE_FILE), { recursive: true });
      await fs.promises.writeFile(CACHE_FILE, JSON.stringify(positivos, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Falha ao salvar cache de capas:', err.message);
    }
  }, 2000);
}

const SEM_CAPA = { cover: null, thumb: null };
const CAPA_CACHE = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400';
// Capa não achada: a CDN guarda pelo mesmo prazo do cache negativo (6 h), em vez de cada
// visita chamar a função e o Discogs de novo.
const SEM_CAPA_CACHE = 'public, max-age=600, s-maxage=21600';
const FALHA_CACHE = 'public, max-age=60, s-maxage=600';

async function lerItem(categoria, id) {
  if (!supabaseServer || !/^[1-9]\d{0,14}$/.test(id)) return null;
  const { data, error } = await supabaseServer
    .from(categoria)
    .select('artista, titulo, ano, capa_url')
    .eq('id', Number(id))
    .eq('deletado', false)
    .eq('ativo', true)
    .maybeSingle();
  if (error) {
    console.error('Erro ao ler item da capa:', error.message);
    return null;
  }
  return data;
}

// Só preenche capa vazia: nunca substitui uma capa já gravada.
async function gravarCapa(categoria, id, capa) {
  const { error } = await supabaseServer
    .from(categoria)
    .update({ capa_url: capa })
    .eq('id', Number(id))
    .is('capa_url', null);
  if (error) console.error('Erro ao gravar capa:', error.message);
}

function param(searchParams, nome) {
  return (searchParams.get(nome) || '').trim().slice(0, MAX_PARAM_LENGTH);
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const categoria = param(searchParams, 'categoria') || 'discos';
  const id = param(searchParams, 'id');
  let artista = param(searchParams, 'artista');
  let titulo = param(searchParams, 'titulo');
  const anoBruto = param(searchParams, 'ano');
  let ano = /^\d{4}$/.test(anoBruto) ? anoBruto : '';

  if (!isValidCategory(categoria) || categoria === 'dvds' || categoria === 'vhs') {
    return Response.json(SEM_CAPA);
  }

  // Exige item existente no banco para evitar abuso da cota do Discogs/iTunes com textos arbitrários.
  const item = id ? await lerItem(categoria, id) : null;
  if (!item) {
    return Response.json(SEM_CAPA, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  if (item.capa_url) {
    return Response.json(
      { cover: item.capa_url, thumb: item.capa_url },
      { headers: { 'Cache-Control': CAPA_CACHE } }
    );
  }
  artista = String(item.artista || '').trim();
  titulo = String(item.titulo || '').trim();
  const anoItem = String(item.ano ?? '').trim();
  ano = /^\d{4}$/.test(anoItem) ? anoItem : '';
  if (!titulo) return Response.json(SEM_CAPA);

  const key = ['v2', categoria, normalizeText(artista), normalizeText(titulo), ano].join('|');

  const emCache = lerCache(key);
  if (emCache) {
    if (emCache.cover) await gravarCapa(categoria, id, emCache.cover);
    return Response.json(emCache.cover ? emCache : SEM_CAPA, {
      headers: {
        'Cache-Control': emCache.cover ? CAPA_CACHE : SEM_CAPA_CACHE,
        'X-Cache': 'HIT',
      },
    });
  }

  if (!emAndamento.has(key)) {
    const busca = findCover({ artista, titulo, ano }, categoria)
      .then((encontrada) => {
        const entrada = encontrada ? { ...encontrada, em: Date.now() } : { cover: null, em: Date.now() };
        gravarCache(key, entrada);
        return entrada;
      })
      .catch((err) => {
        console.error('Erro ao buscar capa:', err);
        return null;
      })
      .finally(() => emAndamento.delete(key));
    emAndamento.set(key, busca);
  }

  const entrada = await emAndamento.get(key);
  const restante = process.env.NODE_ENV !== 'production' ? getDiscogsRestante() : null;
  const headerRestante = restante === null ? {} : { 'X-Discogs-Restante': String(restante) };

  // Busca que falhou (limite do Discogs, fora do ar): a CDN segura 10 min para cada visita
  // não tentar de novo. Status 200 porque a CDN não guarda 503; a vitrine trata igual.
  if (!entrada) {
    return Response.json(SEM_CAPA, { headers: { 'Cache-Control': FALHA_CACHE, ...headerRestante } });
  }

  if (entrada.cover) await gravarCapa(categoria, id, entrada.cover);

  if (!entrada.cover) {
    return Response.json(SEM_CAPA, {
      headers: { 'Cache-Control': SEM_CAPA_CACHE, 'X-Cache': 'MISS', ...headerRestante },
    });
  }

  return Response.json(entrada, {
    headers: {
      'Cache-Control': CAPA_CACHE,
      'X-Cache': 'MISS',
      ...headerRestante,
    },
  });
}
