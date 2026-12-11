import { describe, it, expect } from 'vitest';
import {
  EXIBIR_SELO_NOVO,
  LIMITE_RECADASTRO,
  chaveLoteRecadastro,
  detectarLotesDeRecadastro,
  ehDiscoNovo,
  ehItemDeRecadastro,
  ordenarChegaramAgora,
} from '@/utils/chegaramAgora';

function gerarLote(quantidade, { loja = 'Loja 1', caixa = '33', dia = '2026-12-11' } = {}) {
  return Array.from({ length: quantidade }, (_, i) => ({
    id: i + 1,
    loja,
    caixa,
    criado_em: `${dia}T14:${String(i % 60).padStart(2, '0')}:00`,
  }));
}

describe('chegaramAgora — detecção de recadastro de caixote', () => {
  it('bloqueia lote com 40 ou mais discos no mesmo dia na mesma loja e caixa', () => {
    const lote = gerarLote(LIMITE_RECADASTRO, { loja: 'Loja 1', caixa: '33', dia: '2026-12-11' });
    const lotes = detectarLotesDeRecadastro(lote);

    expect(lotes.has('Loja 1|33|2026-12-11')).toBe(true);
    expect(ehItemDeRecadastro(lote[0], lotes)).toBe(true);
  });

  it('permite entradas normais abaixo de 40 discos na mesma caixa no dia', () => {
    const lote = gerarLote(LIMITE_RECADASTRO - 1, { loja: 'Loja 1', caixa: '9', dia: '2026-12-11' });
    const lotes = detectarLotesDeRecadastro(lote);

    expect(lotes.size).toBe(0);
    expect(ehItemDeRecadastro(lote[0], lotes)).toBe(false);
  });

  it('normaliza variações de caixa da Loja 2 (Caixa 20B, 20B, 20) no mesmo lote', () => {
    const misto = [
      ...gerarLote(15, { loja: 'Loja 2', caixa: 'Caixa 20B', dia: '2026-12-11' }),
      ...gerarLote(15, { loja: 'Loja 2', caixa: '20B', dia: '2026-12-11' }),
      ...gerarLote(10, { loja: 'Loja 2', caixa: '20', dia: '2026-12-11' }),
    ];
    const lotes = detectarLotesDeRecadastro(misto);

    expect(lotes.has('Loja 2|Caixa 20B|2026-12-11')).toBe(true);
    expect(ehItemDeRecadastro({ loja: 'Loja 2', caixa: '20B', criado_em: '2026-12-11T15:00:00' }, lotes)).toBe(true);
  });

  it('nunca bloqueia as caixas de novidades 49, 50 e 51 da Loja 1', () => {
    const itens = [
      ...gerarLote(60, { loja: 'Loja 1', caixa: '49', dia: '2026-12-11' }),
      ...gerarLote(60, { loja: 'Loja 1', caixa: '50', dia: '2026-12-11' }),
      ...gerarLote(60, { loja: 'Loja 1', caixa: '51', dia: '2026-12-11' }),
    ];
    const lotes = detectarLotesDeRecadastro(itens);

    expect(lotes.size).toBe(0);
    expect(ehItemDeRecadastro(itens[0], lotes)).toBe(false);
  });

  it('permite discos novos no dia seguinte na mesma caixa que foi recadastrada', () => {
    const recadastro = gerarLote(120, { loja: 'Loja 1', caixa: '32', dia: '2026-12-11' });
    const novoDiaSeguinte = { loja: 'Loja 1', caixa: '32', criado_em: '2026-12-12T10:00:00' };
    const lotes = detectarLotesDeRecadastro([...recadastro, novoDiaSeguinte]);

    expect(ehItemDeRecadastro(recadastro[0], lotes)).toBe(true);
    expect(ehItemDeRecadastro(novoDiaSeguinte, lotes)).toBe(false);
  });

  it('não agrupa discos sem caixa em um lote falso', () => {
    const semCaixa = gerarLote(50, { loja: 'Loja 1', caixa: '', dia: '2026-12-11' });
    expect(chaveLoteRecadastro(semCaixa[0])).toBeNull();
    expect(detectarLotesDeRecadastro(semCaixa).size).toBe(0);
  });

  it('libera a caixa Novidades da Loja 1 do bloqueio de recadastro', () => {
    const novidades = gerarLote(60, { loja: 'Loja 1', caixa: 'Novidades', dia: '2026-12-11' });
    const lotes = detectarLotesDeRecadastro(novidades);

    expect(lotes.size).toBe(0);
    expect(ehItemDeRecadastro(novidades[0], lotes)).toBe(false);
  });

  it('respeita EXIBIR_SELO_NOVO nos nacionais da caixa Novidades e exclui o lote de metal', () => {
    expect(ehDiscoNovo({ id: 33550, loja: 'Loja 1', caixa: 'Novidades' }, 'discos')).toBe(EXIBIR_SELO_NOVO);
    expect(ehDiscoNovo({ id: 33560, loja: 'Loja 1', caixa: 'Novidades' }, 'discos')).toBe(false);
  });

  it('coloca os nacionais cadastrados antes na frente do lote de metal em Chegaram agora', () => {
    const ordenados = ordenarChegaramAgora([
      { id: 33600, artista: 'Silencer' },
      { id: 33556, artista: 'Behemoth' },
      { id: 33555, artista: 'Chico Science' },
      { id: 33541, artista: 'Milton Nascimento' },
    ]);

    expect(ordenados.map((d) => d.id)).toEqual([33555, 33541, 33600, 33556]);
  });
});
