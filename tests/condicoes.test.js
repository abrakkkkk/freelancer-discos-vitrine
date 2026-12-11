import { describe, expect, it } from 'vitest';
import { seloDoItem } from '@/utils/condicoes';

describe('seloDoItem: um selo só por disco', () => {
  it('condição marcada vira o selo', () => {
    expect(seloDoItem({ condicoes: ['capa_pirata'] })).toBe('Capa Pirata');
    expect(seloDoItem({ condicoes: ['disco_empenado'] })).toBe('Disco Empenado');
  });

  it('com várias condições, vale a primeira na ordem do estoque', () => {
    expect(seloDoItem({ condicoes: ['midia_avariada', 'capa_avariada'] })).toBe('Capa Avariada');
  });

  it('a condição vence o importado', () => {
    expect(seloDoItem({ condicoes: ['capa_pirata'], observacao: 'Importado' })).toBe('Capa Pirata');
  });

  it('sem condição, importado; sem nada, nenhum selo', () => {
    expect(seloDoItem({ condicoes: null, observacao: '[EMI] Importado' })).toBe('Importado');
    expect(seloDoItem({ condicoes: ['codigo_antigo'] })).toBe(null);
    expect(seloDoItem({})).toBe(null);
  });

  it('discos das caixas 49, 50 e 51 da Loja 1 recebem o selo Novo', () => {
    expect(seloDoItem({ loja: 'Loja 1', caixa: '49' }, 'discos')).toBe('Novo');
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50' }, 'discos')).toBe('Novo');
    expect(seloDoItem({ loja: 'Loja 1', caixa: '51' }, 'discos')).toBe('Novo');
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50', observacao: 'Importado' }, 'discos')).toBe('Novo');
  });

  it('condição física vence o selo Novo; Loja 2 e outros formatos não recebem Novo', () => {
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50', condicoes: ['capa_avariada'] }, 'discos')).toBe('Capa Avariada');
    expect(seloDoItem({ loja: 'Loja 2', caixa: '50' }, 'discos')).toBe(null);
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50' }, 'cds')).toBe(null);
  });
});
