import { describe, expect, it } from 'vitest';
import { EXIBIR_SELO_NOVO } from '@/utils/chegaramAgora';
import { condicoesDoItem, seloDoItem } from '@/utils/condicoes';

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

  it('respeita EXIBIR_SELO_NOVO para discos das caixas 49, 50 e 51 da Loja 1', () => {
    const esperado = EXIBIR_SELO_NOVO ? 'Novo' : null;
    expect(seloDoItem({ loja: 'Loja 1', caixa: '49' }, 'discos')).toBe(esperado);
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50' }, 'discos')).toBe(esperado);
    expect(seloDoItem({ loja: 'Loja 1', caixa: '51' }, 'discos')).toBe(esperado);
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50', observacao: 'Importado' }, 'discos')).toBe(
      EXIBIR_SELO_NOVO ? 'Novo' : 'Importado',
    );
  });

  it('condição física vence o selo Novo; Loja 2 e outros formatos não recebem Novo', () => {
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50', condicoes: ['capa_avariada'] }, 'discos')).toBe('Capa Avariada');
    expect(seloDoItem({ loja: 'Loja 2', caixa: '50' }, 'discos')).toBe(null);
    expect(seloDoItem({ loja: 'Loja 1', caixa: '50' }, 'cds')).toBe(null);
  });

  it('todos os discos da Caixa 52 da Loja 1 recebem Capa Pirata em seloDoItem e condicoesDoItem', () => {
    expect(seloDoItem({ loja: 'Loja 1', caixa: '52' }, 'discos')).toBe('Capa Pirata');
    expect(seloDoItem({ loja: 'Loja 1', caixa: 'Caixa 52', observacao: 'Importado' }, 'discos')).toBe('Capa Pirata');
    expect(seloDoItem({ caixa: '52' }, 'discos')).toBe('Capa Pirata');
    expect(condicoesDoItem({ loja: 'Loja 1', caixa: '52', condicoes: null }, 'discos')).toEqual(['Capa Pirata']);
    expect(condicoesDoItem({ loja: 'Loja 1', caixa: '52', condicoes: ['midia_arranhada'] }, 'discos')).toEqual([
      'Capa Pirata',
      'Mídia Arranhada',
    ]);
    expect(condicoesDoItem({ loja: 'Loja 1', caixa: '52', condicoes: ['capa_pirata'] }, 'discos')).toEqual([
      'Capa Pirata',
    ]);
  });

  it('Loja 2 (52B) e outros formatos não recebem Capa Pirata automaticamente pela Caixa 52', () => {
    expect(seloDoItem({ loja: 'Loja 2', caixa: '52' }, 'discos')).toBe(null);
    expect(seloDoItem({ loja: 'Loja 2', caixa: '52B' }, 'discos')).toBe(null);
    expect(seloDoItem({ loja: 'Loja 1', caixa: '52' }, 'cds')).toBe(null);
    expect(condicoesDoItem({ loja: 'Loja 1', caixa: '52' }, 'cds')).toEqual([]);
  });
});
