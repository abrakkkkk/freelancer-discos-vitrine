import { describe, it, expect, vi, beforeEach } from 'vitest';

// Estado configurável do Supabase simulado para testar ordenação, filtros, busca e paginação.
const ordenacoes = [];
const selects = [];
const filtros = [];
let linhasPorTabela = { discos: [], cds: [], dvds: [], vhs: [] };
let erroSimulado = null;

function criarQuery(tabela) {
  const estado = {
    tabela,
    colunas: '*',
    eqs: [],
    ins: [],
    contains: [],
    notNulls: [],
    range: null,
  };

  const q = {
    select: (cols) => {
      estado.colunas = cols;
      selects.push({ tabela, cols });
      return q;
    },
    eq: (col, val) => {
      estado.eqs.push([col, val]);
      filtros.push(['eq', col, val]);
      return q;
    },
    in: (col, vals) => {
      estado.ins.push([col, vals]);
      filtros.push(['in', col, vals]);
      return q;
    },
    not: (col, op, val) => {
      if (op === 'is' && val === null) estado.notNulls.push(col);
      return q;
    },
    contains: (col, val) => {
      estado.contains.push([col, val]);
      filtros.push(['contains', col, val]);
      return q;
    },
    or: (expr) => {
      filtros.push(['or', expr]);
      return q;
    },
    ilike: (col, val) => {
      filtros.push(['ilike', col, val]);
      return q;
    },
    filter: (col, op, val) => {
      filtros.push(['filter', col, op, val]);
      return q;
    },
    limit: () => q,
    range: (inicio, fim) => {
      estado.range = [inicio, fim];
      return q;
    },
    order: (coluna) => {
      ordenacoes.push(coluna);
      return q;
    },
    then: (resolve) => {
      if (erroSimulado) {
        return resolve({ data: null, count: 0, error: erroSimulado });
      }
      // Garante que nunca pedimos coluna `artista` em tabelas de vídeo (dvds/vhs).
      if ((tabela === 'dvds' || tabela === 'vhs') && /\bartista\b/.test(estado.colunas)) {
        return resolve({
          data: null,
          count: 0,
          error: { message: `column ${tabela}.artista does not exist` },
        });
      }

      let rows = [...(linhasPorTabela[tabela] || [])];
      for (const [col, val] of estado.eqs) {
        if (col === 'deletado' || col === 'ativo') continue;
        rows = rows.filter((r) => r[col] === val);
      }
      for (const [col, vals] of estado.ins) {
        rows = rows.filter((r) => vals.includes(r[col]));
      }
      for (const [col, vals] of estado.contains) {
        rows = rows.filter((r) => Array.isArray(r[col]) && vals.every((v) => r[col].includes(v)));
      }
      for (const col of estado.notNulls) {
        rows = rows.filter((r) => r[col] !== null && r[col] !== undefined);
      }

      const count = rows.length;
      if (estado.range) {
        const [inicio, fim] = estado.range;
        rows = rows.slice(inicio, fim + 1);
      }
      return resolve({ data: rows, count, error: null });
    },
  };
  return q;
}

const supabaseFalso = {
  from: (tabela) => criarQuery(tabela),
};

vi.mock('@/lib/supabaseServer', () => ({
  get supabaseServer() {
    return supabaseFalso;
  },
}));

const { catalogService, limparCachesCatalogo } = await import('../src/services/catalogService');
const { caixaService, limparCacheCaixas } = await import('../src/services/caixaService');

describe('ordenação do catálogo', () => {
  beforeEach(() => {
    ordenacoes.length = 0;
    selects.length = 0;
    filtros.length = 0;
    erroSimulado = null;
    linhasPorTabela = { discos: [], cds: [], dvds: [], vhs: [] };
    limparCachesCatalogo();
  });

  it('aceita colunas permitidas com desempate determinístico por id', async () => {
    await catalogService.fetchItems('discos', { pagina: 7, ordenarColuna: 'preco', ordenarDirecao: 'desc' });
    expect(ordenacoes).toEqual(['preco', 'id']);
  });

  it('ignora coluna fora da lista e usa a ordenação padrão', async () => {
    await catalogService.fetchItems('discos', { pagina: 8, ordenarColuna: 'deletado', ordenarDirecao: 'asc' });
    expect(ordenacoes).not.toContain('deletado');
    expect(ordenacoes).toEqual(['id']);
  });

  it('ignora direção inválida', async () => {
    await catalogService.fetchItems('discos', { pagina: 9, ordenarColuna: 'preco', ordenarDirecao: 'x' });
    expect(ordenacoes).not.toContain('preco');
  });

  it('ordena "Por Caixa" em ordem numérica natural sem passar caixa ao SQL (inclusive em CDs e DVDs)', async () => {
    linhasPorTabela.cds = [
      { id: 1, loja: 'Loja 1', caixa: null, artista: 'Caetano', titulo: 'Sem caixa', preco: 30 },
      { id: 2, loja: 'Loja 1', caixa: '10', artista: 'Caetano', titulo: 'C10', preco: 30 },
      { id: 3, loja: 'Loja 2', caixa: 'Caixa 10B', artista: 'Caetano', titulo: 'L2 10B', preco: 30 },
      { id: 4, loja: 'Loja 1', caixa: 'Painel 2', artista: 'Caetano', titulo: 'Painel 2', preco: 30 },
      { id: 5, loja: 'Loja 1', caixa: '2', artista: 'Caetano', titulo: 'C2', preco: 30 },
      { id: 6, loja: 'Loja 2', caixa: '2B', artista: 'Caetano', titulo: 'L2 2B', preco: 30 },
      { id: 7, loja: 'Loja 1', caixa: '1', artista: 'Caetano', titulo: 'C1', preco: 30 },
    ];
    linhasPorTabela.dvds = [
      { id: 10, loja: 'Loja 1', caixa: '10', titulo: 'Filme 10', preco: 20 },
      { id: 11, loja: 'Loja 1', caixa: '2', titulo: 'Filme 2', preco: 20 },
      { id: 12, loja: 'Loja 1', caixa: '', titulo: 'Filme sem caixa', preco: 20 },
    ];

    const resCds = await catalogService.fetchItems('cds', {
      ordenarColuna: 'caixa',
      ordenarDirecao: 'asc',
    });
    expect(ordenacoes).not.toContain('caixa');
    expect(resCds.data.map((i) => i.titulo)).toEqual([
      'C1',
      'C2',
      'C10',
      'Painel 2',
      'L2 2B',
      'L2 10B',
      'Sem caixa',
    ]);

    const resDvds = await catalogService.fetchItems('dvds', {
      ordenarColuna: 'caixa',
      ordenarDirecao: 'asc',
    });
    expect(resDvds.data.map((i) => i.titulo)).toEqual(['Filme 2', 'Filme 10', 'Filme sem caixa']);
  });

  it('na busca de artista em ordem padrão, traz Loja 1 primeiro e depois Loja 2 com relevância dentro de cada loja', async () => {
    linhasPorTabela.discos = [
      // Mesmo com pontuação exata de artista na Loja 2, Loja 1 deve vir primeiro.
      { id: 1, loja: 'Loja 2', caixa: 'Caixa 1B', artista: 'Caetano Veloso', titulo: 'Transa', preco: 120 },
      { id: 2, loja: 'Loja 2', caixa: 'Caixa 5B', artista: 'Vários', titulo: 'Tributo a Caetano Veloso', preco: 40 },
      { id: 3, loja: 'Loja 1', caixa: '12', artista: 'Vários', titulo: 'Canções de Caetano Veloso', preco: 50 },
      { id: 4, loja: 'Loja 1', caixa: '3', artista: 'Caetano Veloso', titulo: 'Tropicália', preco: 90 },
      { id: 5, loja: 'Loja 1', caixa: '2', artista: 'Caetano Veloso', titulo: 'Alegria Alegria', preco: 80 },
      { id: 6, loja: null, caixa: 'Caixa 2B', artista: 'Caetano Veloso', titulo: 'Araçá Azul', preco: 110 },
    ];

    const res = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      pagina: 1,
      itensPorPagina: 10,
    });

    expect(res.count).toBe(6);
    expect(res.data.map((i) => [i.loja || 'Loja 2(inferida)', i.titulo])).toEqual([
      ['Loja 1', 'Alegria Alegria'],
      ['Loja 1', 'Tropicália'],
      ['Loja 1', 'Canções de Caetano Veloso'],
      ['Loja 2(inferida)', 'Araçá Azul'],
      ['Loja 2', 'Transa'],
      ['Loja 2', 'Tributo a Caetano Veloso'],
    ]);
  });

  it('ao pesquisar artista e selecionar "Por Caixa", ordena naturalmente por caixa e pagina sem erros', async () => {
    linhasPorTabela.discos = [
      { id: 1, loja: 'Loja 1', caixa: null, artista: 'Caetano Veloso', titulo: 'Sem caixa', preco: 60 },
      { id: 2, loja: 'Loja 2', caixa: 'Caixa 10B', artista: 'Caetano Veloso', titulo: 'L2 10B', preco: 70 },
      { id: 3, loja: 'Loja 1', caixa: '10', artista: 'Caetano Veloso', titulo: 'L1 10', preco: 80 },
      { id: 4, loja: 'Loja 1', caixa: '2', artista: 'Caetano Veloso', titulo: 'L1 2', preco: 90 },
      { id: 5, loja: 'Loja 2', caixa: 'Caixa 2B', artista: 'Caetano Veloso', titulo: 'L2 2B', preco: 50 },
      { id: 6, loja: 'Loja 1', caixa: 'Painel 2', artista: 'Caetano Veloso', titulo: 'L1 Painel 2', preco: 100 },
    ];

    const pag1 = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      ordenarColuna: 'caixa',
      ordenarDirecao: 'asc',
      pagina: 1,
      itensPorPagina: 3,
    });
    const pag2 = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      ordenarColuna: 'caixa',
      ordenarDirecao: 'asc',
      pagina: 2,
      itensPorPagina: 3,
    });

    expect(ordenacoes).not.toContain('caixa');
    expect(pag1.count).toBe(6);
    expect([...pag1.data, ...pag2.data].map((i) => i.titulo)).toEqual([
      'L1 2',
      'L1 10',
      'L1 Painel 2',
      'L2 2B',
      'L2 10B',
      'Sem caixa',
    ]);
  });

  it('ao pesquisar artista com todas as outras ordenações e filtros (preço, artista, título, loja, caixa, gênero), funciona sem erros', async () => {
    linhasPorTabela.discos = [
      { id: 1, loja: 'Loja 2', caixa: 'Caixa 2B', artista: 'Caetano Veloso', titulo: 'Zebra', preco: 120, generos: ['mpb'] },
      { id: 2, loja: 'Loja 1', caixa: '5', artista: 'Caetano Veloso', titulo: 'Água', preco: 45, generos: ['mpb'] },
      { id: 3, loja: 'Loja 1', caixa: '5', artista: 'Caetano Veloso', titulo: 'Bicho', preco: null, generos: ['mpb'] },
      { id: 4, loja: 'Loja 1', caixa: '10', artista: 'Caetano Veloso', titulo: 'Cinema', preco: 80, generos: ['rock'] },
    ];

    const menorPreco = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      ordenarColuna: 'preco',
      ordenarDirecao: 'asc',
    });
    expect(menorPreco.data.map((i) => i.titulo)).toEqual(['Água', 'Cinema', 'Zebra', 'Bicho']);

    const maiorPreco = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      ordenarColuna: 'preco',
      ordenarDirecao: 'desc',
    });
    expect(maiorPreco.data.map((i) => i.titulo)).toEqual(['Zebra', 'Cinema', 'Água', 'Bicho']);

    const porTitulo = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      ordenarColuna: 'titulo',
      ordenarDirecao: 'asc',
    });
    expect(porTitulo.data.map((i) => i.titulo)).toEqual(['Água', 'Bicho', 'Cinema', 'Zebra']);

    const comFiltrosCombinados = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      filtroLoja: 'Loja 1',
      filtroCaixa: '5',
      filtroGenero: 'mpb',
      ordenarColuna: 'caixa',
      ordenarDirecao: 'asc',
    });
    expect(comFiltrosCombinados.data.map((i) => i.titulo)).toEqual(['Água', 'Bicho']);
  });

  it('em DVDs/VHS com busca e ordenarColuna="artista", faz fallback para título sem consultar coluna inexistente', async () => {
    linhasPorTabela.dvds = [
      { id: 1, loja: 'Loja 2', caixa: 'Caixa 1B', titulo: 'Beatles Yellow Submarine', preco: 40 },
      { id: 2, loja: 'Loja 1', caixa: '2', titulo: 'Beatles Anthology', preco: 60 },
    ];

    const res = await catalogService.fetchItems('dvds', {
      busca: 'Beatles',
      ordenarColuna: 'artista',
      ordenarDirecao: 'asc',
    });
    expect(res.data.map((i) => i.titulo)).toEqual(['Beatles Anthology', 'Beatles Yellow Submarine']);
  });

  it('busca com erro de digitação respeita ordenação "Por Caixa" e prioridade Loja 1 -> Loja 2', async () => {
    linhasPorTabela.discos = [
      { id: 1, loja: 'Loja 2', caixa: 'Caixa 1B', artista: 'The Beatles', titulo: 'Help', preco: 90 },
      { id: 2, loja: 'Loja 1', caixa: '10', artista: 'The Beatles', titulo: 'Abbey Road', preco: 120 },
      { id: 3, loja: 'Loja 1', caixa: '2', artista: 'The Beatles', titulo: 'Revolver', preco: 110 },
    ];

    const padrao = await catalogService.fetchItems('discos', { busca: 'beatls' });
    expect(padrao.data.map((i) => i.loja)).toEqual(['Loja 1', 'Loja 1', 'Loja 2']);

    const porCaixa = await catalogService.fetchItems('discos', {
      busca: 'beatls',
      ordenarColuna: 'caixa',
      ordenarDirecao: 'asc',
    });
    expect(porCaixa.data.map((i) => i.titulo)).toEqual(['Revolver', 'Abbey Road', 'Help']);
  });

  it('busca só com pontuação retorna vazio e busca só com espaços usa catálogo normal', async () => {
    linhasPorTabela.discos = [
      { id: 1, loja: 'Loja 1', caixa: '2', artista: 'Tim Maia', titulo: 'Racional', preco: 100 },
    ];

    const pontuacao = await catalogService.fetchItems('discos', { busca: '!!!' });
    expect(pontuacao).toEqual({ data: [], count: 0 });

    const espacos = await catalogService.fetchItems('discos', { busca: '   ' });
    expect(espacos.count).toBe(1);
  });

  it('busca acima de 1000 itens pagina fatias do PostgREST sem truncar silenciosamente em 1000', async () => {
    linhasPorTabela.discos = Array.from({ length: 1205 }, (_, idx) => ({
      id: idx + 1,
      loja: idx === 1204 ? 'Loja 1' : 'Loja 2',
      caixa: idx === 1204 ? '1' : 'Caixa 2B',
      artista: 'Caetano Veloso',
      titulo: `Disco ${idx + 1}`,
      preco: 50,
    }));

    const res = await catalogService.fetchItems('discos', {
      busca: 'Caetano Veloso',
      ordenarColuna: 'caixa',
      ordenarDirecao: 'asc',
      pagina: 1,
      itensPorPagina: 5,
    });

    expect(res.count).toBe(1205);
    expect(res.data[0].id).toBe(1205);
  });

  it('caixaService ordena caixas numeradas antes das nomeadas e mantém Loja 1 antes de Loja 2', async () => {
    linhasPorTabela.discos = [
      { id: 1, loja: 'Loja 1', caixa: 'Vitrine' },
      { id: 2, loja: 'Loja 1', caixa: 'Painel 10' },
      { id: 3, loja: 'Loja 1', caixa: 'Painel 2' },
      { id: 4, loja: 'Loja 2', caixa: 'Painel 2' },
    ];

    const caixas = await caixaService.getCaixasComContagem('');
    const idxL1C1 = caixas.findIndex((c) => c.loja === 'Loja 1' && c.caixa === '1');
    const idxL1C2 = caixas.findIndex((c) => c.loja === 'Loja 1' && c.caixa === '2');
    const idxL1C10 = caixas.findIndex((c) => c.loja === 'Loja 1' && c.caixa === '10');
    const idxL1Painel2 = caixas.findIndex((c) => c.loja === 'Loja 1' && c.caixa === 'Painel 2');
    const idxL1Painel10 = caixas.findIndex((c) => c.loja === 'Loja 1' && c.caixa === 'Painel 10');
    const idxL1Vitrine = caixas.findIndex((c) => c.loja === 'Loja 1' && c.caixa === 'Vitrine');
    const idxL2C1B = caixas.findIndex((c) => c.loja === 'Loja 2' && c.caixa === 'Caixa 1B');
    const idxL2Painel2 = caixas.findIndex((c) => c.loja === 'Loja 2' && c.caixa === 'Painel 2');

    expect(idxL1C1).toBeLessThan(idxL1C2);
    expect(idxL1C2).toBeLessThan(idxL1C10);
    expect(idxL1C10).toBeLessThan(idxL1Painel2);
    expect(idxL1Painel2).toBeLessThan(idxL1Painel10);
    expect(idxL1Painel10).toBeLessThan(idxL1Vitrine);
    expect(idxL1Vitrine).toBeLessThan(idxL2C1B);
    expect(idxL2C1B).toBeLessThan(idxL2Painel2);
  });

  it('caixaService usa RPC contar_caixas_ativas quando disponível e soma variantes da mesma caixa', async () => {
    limparCacheCaixas();
    const rpcSpy = vi.fn().mockResolvedValue({
      data: [
        { caixa: '5', loja: 'Loja 1', total: 120 },
        { caixa: 'Caixa 05', loja: 'Loja 1', total: 15 },
        { caixa: 'Caixa 2B', loja: 'Loja 2', total: 40 },
      ],
      error: null,
    });
    supabaseFalso.rpc = rpcSpy;

    try {
      const caixas = await caixaService.getCaixasComContagem('');
      expect(rpcSpy).toHaveBeenCalledWith('contar_caixas_ativas', { p_loja: null });
      expect(caixas.find((c) => c.loja === 'Loja 1' && c.caixa === '5')?.total).toBe(135);
      expect(caixas.find((c) => c.loja === 'Loja 2' && c.caixa === 'Caixa 2B')?.total).toBe(40);
    } finally {
      delete supabaseFalso.rpc;
      limparCacheCaixas();
    }
  });
});
