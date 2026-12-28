import { supabaseServer } from '@/lib/supabaseServer';
import {
  chaveCaixa,
  chaveOrdemCaixa,
  compararChavesCaixa,
  normalizarLoja,
} from '@/utils/caixaUtils';

const TOTAL_PADRAO_CAIXAS_LOJA_1 = 55;
const TOTAL_PADRAO_CAIXAS_LOJA_2 = 20;
const SUPABASE_PAGE_SIZE = 1000;
const CACHE_TTL_MS = 60 * 1000;
const CAIXAS_CACHE_MAX_ENTRIES = 50;

const caixasCache = new Map();

export function limparCacheCaixas() {
  caixasCache.clear();
}

function setCaixasCacheLru(key, value) {
  caixasCache.delete(key);
  caixasCache.set(key, value);
  while (caixasCache.size > CAIXAS_CACHE_MAX_ENTRIES) {
    caixasCache.delete(caixasCache.keys().next().value);
  }
}

async function fetchAllRowsFromTable(tabela, loja) {
  let firstQuery = supabaseServer
    .from(tabela)
    .select('caixa, loja', { count: 'exact' })
    .eq('deletado', false)
    .eq('ativo', true)
    .not('caixa', 'is', null)
    .order('id', { ascending: true })
    .range(0, SUPABASE_PAGE_SIZE - 1);

  if (loja) {
    firstQuery = firstQuery.eq('loja', loja);
  }

  const { data: firstBatch, count, error } = await firstQuery;
  // Erro do banco não pode virar "0 itens": propaga para a página mostrar o erro.
  if (error) throw new Error(`Erro ao contar caixas em ${tabela}: ${error.message}`);
  if (!Array.isArray(firstBatch) || firstBatch.length === 0) {
    return [];
  }

  const totalRows = count || firstBatch.length;
  if (totalRows <= SUPABASE_PAGE_SIZE) {
    return firstBatch;
  }

  const remainingPromises = [];
  for (let offset = SUPABASE_PAGE_SIZE; offset < totalRows; offset += SUPABASE_PAGE_SIZE) {
    let pageQuery = supabaseServer
      .from(tabela)
      .select('caixa, loja')
      .eq('deletado', false)
      .eq('ativo', true)
      .not('caixa', 'is', null)
      .order('id', { ascending: true })
      .range(offset, offset + SUPABASE_PAGE_SIZE - 1);

    if (loja) {
      pageQuery = pageQuery.eq('loja', loja);
    }
    remainingPromises.push(pageQuery);
  }

  const remainingResults = await Promise.all(remainingPromises);
  let allRows = firstBatch;
  for (const res of remainingResults) {
    if (res.error) throw new Error(`Erro ao contar caixas em ${tabela}: ${res.error.message}`);
    if (Array.isArray(res.data)) allRows = allRows.concat(res.data);
  }
  return allRows;
}

export const caixaService = {
  getDefaultCaixas(loja = '') {
    const lista = [];

    if (!loja || loja === 'Loja 1') {
      for (let i = 1; i <= TOTAL_PADRAO_CAIXAS_LOJA_1; i++) {
        lista.push({
          caixa: String(i),
          loja: 'Loja 1',
          label: `Caixa ${i}`,
          total: 0,
        });
      }
    }

    if (!loja || loja === 'Loja 2') {
      for (let i = 1; i <= TOTAL_PADRAO_CAIXAS_LOJA_2; i++) {
        lista.push({
          caixa: `Caixa ${i}B`,
          loja: 'Loja 2',
          label: `Caixa ${i}B`,
          total: 0,
        });
      }
    }

    return lista;
  },

  async getCaixasComContagem(loja = 'Loja 1') {
    if (!supabaseServer) {
      return this.getDefaultCaixas(loja);
    }

    const cacheKey = loja || '__ALL__';
    const now = Date.now();
    const cached = caixasCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }

    const mapaCaixas = new Map();

    if (!loja || loja === 'Loja 1') {
      for (let i = 1; i <= TOTAL_PADRAO_CAIXAS_LOJA_1; i++) {
        const idCaixa = String(i);
        mapaCaixas.set(`Loja 1|${idCaixa}`, {
          caixa: idCaixa,
          loja: 'Loja 1',
          label: `Caixa ${i}`,
          total: 0,
        });
      }
    }

    if (!loja || loja === 'Loja 2') {
      for (let i = 1; i <= TOTAL_PADRAO_CAIXAS_LOJA_2; i++) {
        const idCaixa = `Caixa ${i}B`;
        mapaCaixas.set(`Loja 2|${idCaixa}`, {
          caixa: idCaixa,
          loja: 'Loja 2',
          label: idCaixa,
          total: 0,
        });
      }
    }

    // Caminho principal: 1 RPC agrupada no Postgres em vez de varrer 12 mil+ linhas paginadas.
    // Sem try/catch: se a consulta falhar, nada é cacheado e o erro chega à página.
    let registros;
    if (typeof supabaseServer.rpc === 'function') {
      const { data, error } = await supabaseServer.rpc('contar_caixas_ativas', {
        p_loja: loja || null,
      });
      if (error) throw new Error(`Erro ao contar caixas: ${error.message}`);
      registros = Array.isArray(data) ? data : [];
    } else {
      const tabelas = ['discos', 'cds', 'dvds', 'vhs'];
      const resultadosTabelas = await Promise.all(
        tabelas.map((tabela) => fetchAllRowsFromTable(tabela, loja))
      );
      registros = resultadosTabelas.flat().map((item) => ({ ...item, total: 1 }));
    }

    for (const item of registros) {
      const raw = String(item.caixa || '').trim();
      const quantidade = Number(item.total) || 0;
      if (!raw || quantidade <= 0) continue;

      const itemLoja = normalizarLoja(item.loja || loja, raw);
      const chave = chaveCaixa(raw, itemLoja);
      const chaveMapa = `${itemLoja}|${chave}`;

      if (mapaCaixas.has(chaveMapa)) {
        mapaCaixas.get(chaveMapa).total += quantidade;
      } else {
        const label = /^\d+$/.test(chave) ? `Caixa ${chave}` : chave;
        mapaCaixas.set(chaveMapa, {
          caixa: chave,
          loja: itemLoja,
          label,
          total: quantidade,
        });
      }
    }

    const resultado = Array.from(mapaCaixas.values()).sort((a, b) =>
      compararChavesCaixa(chaveOrdemCaixa(a), chaveOrdemCaixa(b))
    );

    setCaixasCacheLru(cacheKey, { data: resultado, expiresAt: Date.now() + CACHE_TTL_MS });
    return resultado;
  },
};
