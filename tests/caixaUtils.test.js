import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/supabaseServer', () => ({ supabaseServer: null }));

import {
  chaveCaixa,
  chaveOrdemCaixa,
  compararChavesCaixa,
  compararItensPorCaixa,
  lojaPelaCaixa,
  normalizarLoja,
  rankLoja,
  variantesCaixa,
} from '../src/utils/caixaUtils';
import { aplicarFiltroCaixaNaQuery } from '../src/services/catalogService';

// Query falsa que só registra as chamadas encadeadas.
function queryFalsa() {
  const chamadas = [];
  const q = {
    chamadas,
    in: (...args) => (chamadas.push(['in', ...args]), q),
    eq: (...args) => (chamadas.push(['eq', ...args]), q),
    or: (...args) => (chamadas.push(['or', ...args]), q),
  };
  return q;
}

describe('chaveCaixa', () => {
  it('normaliza caixas da Loja 1 para o número (sem zero à esquerda)', () => {
    expect(chaveCaixa('5', 'Loja 1')).toBe('5');
    expect(chaveCaixa('Caixa 5', 'Loja 1')).toBe('5');
    expect(chaveCaixa('Caixa 05', 'Loja 1')).toBe('5');
    expect(chaveCaixa('01', 'Loja 1')).toBe('1');
  });

  it('normaliza caixas da Loja 2 para "Caixa NB", inclusive número puro e zero à esquerda', () => {
    expect(chaveCaixa('Caixa 5B', 'Loja 2')).toBe('Caixa 5B');
    expect(chaveCaixa('Caixa 05B', 'Loja 2')).toBe('Caixa 5B');
    expect(chaveCaixa('5b', 'Loja 2')).toBe('Caixa 5B');
    expect(chaveCaixa('5', 'Loja 2')).toBe('Caixa 5B');
    expect(chaveCaixa('05', 'Loja 2')).toBe('Caixa 5B');
    expect(chaveCaixa('Painel 2', 'Loja 2')).toBe('Painel 2');
  });
});

describe('variantesCaixa é o inverso de chaveCaixa', () => {
  const casos = [
    ['Loja 1', '5', ['5', 'Caixa 5']],
    ['Loja 2', 'Caixa 5B', ['Caixa 5B', '5b', '5', 'Caixa 5']],
    ['Loja 2', 'Painel 2', ['Painel 2']],
  ];
  it.each(casos)('%s / %s', (loja, chave, valoresGravados) => {
    const variantes = variantesCaixa(chave, loja);
    for (const v of valoresGravados) {
      expect(chaveCaixa(v, loja)).toBe(chave);
      expect(variantes).toContain(v);
    }
  });

  it('caixa numérica da Loja 1 não inclui a caixa B da Loja 2', () => {
    expect(variantesCaixa('5', 'Loja 1')).not.toContain('Caixa 5B');
  });
});

describe('aplicarFiltroCaixaNaQuery', () => {
  it('"Caixa 5" sem loja filtra só a Loja 1 (antes misturava a Caixa 5B da Loja 2)', () => {
    const q = aplicarFiltroCaixaNaQuery(queryFalsa(), '5', '');
    expect(q.chamadas).toEqual([
      ['in', 'caixa', ['5', 'Caixa 5']],
      ['or', 'loja.is.null,loja.neq."Loja 2"'],
    ]);
  });

  it('"Caixa 5B" sem loja filtra só a Loja 2', () => {
    const q = aplicarFiltroCaixaNaQuery(queryFalsa(), 'Caixa 5B', '');
    expect(q.chamadas[0][2]).toContain('Caixa 5B');
    expect(q.chamadas[1]).toEqual(['eq', 'loja', 'Loja 2']);
  });

  it('na página da Loja 2 inclui número puro, igual à contagem', () => {
    const q = aplicarFiltroCaixaNaQuery(queryFalsa(), 'Caixa 5B', 'Loja 2');
    expect(q.chamadas).toHaveLength(1);
    expect(q.chamadas[0][2]).toEqual(expect.arrayContaining(['Caixa 5B', '5']));
  });

  it('sem caixa não altera a query', () => {
    const q = queryFalsa();
    expect(aplicarFiltroCaixaNaQuery(q, '', '').chamadas).toEqual([]);
  });

  it('lojaPelaCaixa reconhece o formato', () => {
    expect(lojaPelaCaixa('12')).toBe('Loja 1');
    expect(lojaPelaCaixa('Caixa 12B')).toBe('Loja 2');
    expect(lojaPelaCaixa('Painel 2')).toBe(null);
  });
});

describe('ordenação natural de caixas e prioridade de lojas', () => {
  it('normaliza loja e infere pelo formato da caixa quando vazia', () => {
    expect(normalizarLoja('Loja 1', '5')).toBe('Loja 1');
    expect(normalizarLoja('loja 2', '5')).toBe('Loja 2');
    expect(normalizarLoja('', 'Caixa 5B')).toBe('Loja 2');
    expect(normalizarLoja(null, '5')).toBe('Loja 1');
    expect(rankLoja({ loja: 'Loja 1', caixa: '10' })).toBe(0);
    expect(rankLoja({ loja: 'Loja 2', caixa: 'Caixa 1B' })).toBe(1);
    expect(rankLoja({ loja: null, caixa: 'Caixa 3B' })).toBe(1);
    expect(rankLoja({ loja: 'Loja 3', caixa: '1' })).toBe(2);
  });

  it('ordena caixas numericamente (1, 2, 10), separa nomeadas depois e deixa vazias/nulas no fim', () => {
    const itens = [
      { id: 1, loja: 'Loja 1', caixa: null, titulo: 'Sem caixa L1' },
      { id: 2, loja: 'Loja 2', caixa: 'Caixa 10B', titulo: 'L2 10B' },
      { id: 3, loja: 'Loja 1', caixa: 'Painel 10', titulo: 'Painel 10' },
      { id: 4, loja: 'Loja 1', caixa: '10', titulo: 'L1 10' },
      { id: 5, loja: 'Loja 2', caixa: '', titulo: 'Sem caixa L2' },
      { id: 6, loja: 'Loja 1', caixa: 'Vitrine', titulo: 'Vitrine' },
      { id: 7, loja: 'Loja 1', caixa: 'Caixa 2', titulo: 'L1 2' },
      { id: 8, loja: 'Loja 1', caixa: 'Painel 2', titulo: 'Painel 2' },
      { id: 9, loja: 'Loja 2', caixa: '2', titulo: 'L2 2B numero puro' },
      { id: 10, loja: 'Loja 1', caixa: '01', titulo: 'L1 01' },
      { id: 11, loja: null, caixa: 'Caixa 1B', titulo: 'L2 1B loja nula' },
      { id: 12, loja: 'Loja 1', caixa: 'Cx. 9', titulo: 'L1 9' },
      { id: 13, loja: 'Loja 2', caixa: 'Painel 2', titulo: 'L2 Painel 2' },
    ];

    const ordenados = [...itens].sort((a, b) => compararItensPorCaixa(a, b, 'asc'));
    expect(ordenados.map((i) => i.titulo)).toEqual([
      'L1 01',
      'L1 2',
      'L1 9',
      'L1 10',
      'Painel 2',
      'Painel 10',
      'Vitrine',
      'L2 1B loja nula',
      'L2 2B numero puro',
      'L2 10B',
      'L2 Painel 2',
      'Sem caixa L1',
      'Sem caixa L2',
    ]);
  });

  it('mantém caixas vazias/nulas/placeholders no fim e trata prefixos como "Caixa -", "nº" e "10-B"', () => {
    const itens = [
      { id: 1, loja: 'Loja 1', caixa: null, titulo: 'Nula' },
      { id: 2, loja: 'Loja 1', caixa: 'Caixa nº 2', titulo: 'C2' },
      { id: 3, loja: 'Loja 1', caixa: 'Caixa - 10', titulo: 'C10' },
      { id: 4, loja: 'Loja 1', caixa: '   ', titulo: 'Espacos' },
      { id: 5, loja: 'Loja 1', caixa: '—', titulo: 'Traco' },
      { id: 6, loja: 'Loja 2', caixa: '10-B', titulo: 'L2 10B' },
      { id: 7, loja: 'Loja 2', caixa: '2-B', titulo: 'L2 2B' },
    ];

    const asc = [...itens].sort((a, b) => compararItensPorCaixa(a, b, 'asc'));
    expect(asc.map((i) => i.titulo)).toEqual(['C2', 'C10', 'L2 2B', 'L2 10B', 'Espacos', 'Nula', 'Traco']);

    const desc = [...itens].sort((a, b) => compararItensPorCaixa(a, b, 'desc'));
    expect(desc.map((i) => i.titulo)).toEqual(['L2 10B', 'L2 2B', 'C10', 'C2', 'Espacos', 'Nula', 'Traco']);
  });

  it('agrupa variantes equivalentes da mesma caixa com a mesma chave numérica', () => {
    const a = chaveOrdemCaixa({ loja: 'Loja 1', caixa: '5' });
    const b = chaveOrdemCaixa({ loja: 'Loja 1', caixa: 'Caixa 5' });
    expect(compararChavesCaixa(a, b)).toBe(0);

    const c = chaveOrdemCaixa({ loja: 'Loja 2', caixa: '5' });
    const d = chaveOrdemCaixa({ loja: 'Loja 2', caixa: '5b' });
    const e = chaveOrdemCaixa({ loja: 'Loja 2', caixa: 'Caixa 5B' });
    expect(compararChavesCaixa(c, d)).toBe(0);
    expect(compararChavesCaixa(d, e)).toBe(0);
  });
});
