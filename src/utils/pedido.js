// Link do pedido (/pedido?itens=discos-12,cds-34): a loja e o cliente veem os
// mesmos itens, com capa, a partir da mensagem do WhatsApp.
const CATEGORIAS = ['discos', 'cds', 'dvds', 'vhs'];
export const MAX_ITENS_PEDIDO = 60;

export function montarParamPedido(itens = []) {
  return itens
    .map((item) => {
      const categoria = item?.categoria || 'discos';
      const id = Number(item?.id);
      return CATEGORIAS.includes(categoria) && Number.isInteger(id) && id > 0 ? `${categoria}-${id}` : null;
    })
    .filter(Boolean)
    .slice(0, MAX_ITENS_PEDIDO)
    .join(',');
}

export function lerParamPedido(valor) {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  if (typeof texto !== 'string') return [];
  const vistos = new Set();
  const itens = [];
  for (const parte of texto.split(',')) {
    const m = /^(discos|cds|dvds|vhs)-(\d{1,9})$/.exec(parte.trim());
    if (!m) continue;
    const chave = `${m[1]}-${m[2]}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    itens.push({ categoria: m[1], id: Number(m[2]) });
    if (itens.length >= MAX_ITENS_PEDIDO) break;
  }
  return itens;
}

// Número curto do pedido, tirado dos próprios itens (sem banco): a mesma sacola
// dá sempre o mesmo número, e a mensagem e a página mostram o mesmo.
export function numeroDoPedido(param) {
  if (!param) return '';
  let h = 0x811c9dc5;
  for (let i = 0; i < param.length; i += 1) {
    h ^= param.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return String(10000 + (h % 90000));
}

export function linkDoPedido(itens = [], origem = 'https://freelancerdiscos.com.br') {
  const param = montarParamPedido(itens);
  return param ? `${origem}/pedido?itens=${param}` : '';
}
