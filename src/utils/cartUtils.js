import { formatCaixa } from './stringUtils';
import { linkDoPedido, montarParamPedido, numeroDoPedido } from './pedido';

// WhatsApp da loja, o mesmo da página Contato e do rodapé (LOJA.whatsapp).
export const WHATSAPP_PHONE = '5585988817621';

export function getCartItemKey(item) {
  if (!item) return '';
  const categoria = item.categoria || 'discos';
  return `${categoria}:${item.id}`;
}

export function formatPrice(valor) {
  return Number(valor || 0)
    .toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
    .replace(/\u00a0/g, ' ');
}

export function formatWhatsAppMessage(itens = [], nome = '', bairro = '', linkPedido = '') {
  const linhasItens = itens.map((item) => {
    const rotuloCaixa = formatCaixa(item.caixa, item.loja);
    const localizacao = [item.loja, rotuloCaixa !== '—' ? rotuloCaixa : null]
      .filter(Boolean)
      .join(' · ');

    const precoFmt = formatPrice(item.preco);
    const artistaPrefix = item.artista ? `${item.artista} - ` : '';
    const localStr = localizacao ? ` (${localizacao})` : '';
    const ano = String(item.ano ?? '').trim();
    const anoStr = /^\d{4}$/.test(ano) ? ` (${ano})` : '';

    return `• ${artistaPrefix}${item.titulo}${anoStr}${localStr} - ${precoFmt}`;
  });

  const total = itens.reduce((acc, item) => acc + (Number(item.preco) || 0), 0);
  const totalFmt = formatPrice(total);

  const partes = [
    linkPedido
      ? `Olá, Freelancer Discos! Pedido nº ${numeroDoPedido(montarParamPedido(itens))}:`
      : 'Olá, Freelancer Discos! Tenho interesse nestes itens:',
    '',
    ...linhasItens,
    '',
    `Total: ${totalFmt}`,
  ];

  if (nome && nome.trim()) {
    partes.push(`Nome: ${nome.trim()}`);
  }

  if (bairro && bairro.trim()) {
    partes.push(`Bairro: ${bairro.trim()}`);
  }

  if (linkPedido) {
    partes.push('', `Ver com fotos: ${linkPedido}`);
  }

  return partes.join('\n');
}

export function generateWhatsAppUrl(itens = [], nome = '', bairro = '') {
  // No navegador, o link aponta para o próprio site aberto (produção ou teste).
  const origem = typeof window !== 'undefined' ? window.location.origin : undefined;
  const mensagem = formatWhatsAppMessage(itens, nome, bairro, linkDoPedido(itens, origem));
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(mensagem)}`;
}
