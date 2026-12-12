import { describe, expect, it } from 'vitest';
import { formatWhatsAppMessage } from '../src/utils/cartUtils';
import { lerParamPedido, linkDoPedido, montarParamPedido, numeroDoPedido } from '../src/utils/pedido';

describe('link do pedido', () => {
  it('monta e lê o parâmetro na mesma ordem, sem duplicar nem aceitar lixo', () => {
    const itens = [
      { id: 12, categoria: 'discos' },
      { id: 34, categoria: 'cds' },
      { id: 'x', categoria: 'discos' },
      { id: 5, categoria: 'livros' },
    ];
    expect(montarParamPedido(itens)).toBe('discos-12,cds-34');
    expect(lerParamPedido('discos-12,cds-34,discos-12,vhs-abc,<script>')).toEqual([
      { categoria: 'discos', id: 12 },
      { categoria: 'cds', id: 34 },
    ]);
    expect(lerParamPedido(undefined)).toEqual([]);
  });

  it('vai na mensagem do WhatsApp com o ano do disco', () => {
    const itens = [{ id: 7, categoria: 'discos', artista: 'Belchior', titulo: 'Alucinação', ano: 1976, preco: 80 }];
    const link = linkDoPedido(itens);
    expect(link).toBe('https://freelancerdiscos.com.br/pedido?itens=discos-7');
    const msg = formatWhatsAppMessage(itens, '', '', link);
    expect(msg).toContain('• Belchior - Alucinação (1976) - R$ 80,00');
    expect(msg).toContain(`Ver com fotos: ${link}`);
    expect(msg).toContain(`Pedido nº ${numeroDoPedido('discos-7')}:`);
    expect(numeroDoPedido('discos-7')).toMatch(/^\d{5}$/);
    expect(numeroDoPedido('discos-7')).not.toBe(numeroDoPedido('discos-8'));
  });
});
