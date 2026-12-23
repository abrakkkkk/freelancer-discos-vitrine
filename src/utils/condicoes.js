// Condição física marcada no estoque (coluna condicoes, lista de códigos). Mesma lista e ordem do
// seletor do estoque (freelancer-discos, src/components/CondicaoSelector.js).
import { chaveCaixa, normalizarLoja } from '@/utils/caixaUtils';
import { ehDiscoNovo } from '@/utils/chegaramAgora';

export const CONDICOES = [
  { id: 'capa_pirata', nome: 'Capa Pirata' },
  { id: 'capa_avariada', nome: 'Capa Avariada' },
  { id: 'midia_arranhada', nome: 'Mídia Arranhada' },
  { id: 'midia_avariada', nome: 'Mídia Avariada' },
  { id: 'midia_incompleta', nome: 'Mídia Incompleta' },
  { id: 'disco_empenado', nome: 'Disco Empenado' },
];

// Caixas dedicadas a discos com capa pirata na Loja 1 recebem o selo e a condição em toda a vitrine.
export const CAIXAS_CAPA_PIRATA_LOJA_1 = new Set(['52']);

const ehImportado = (item) => Boolean(item?.observacao && /importado/i.test(item.observacao));

export function ehCaixaCapaPirata(item, categoria = item?.categoria) {
  if (categoria && categoria !== 'discos') return false;
  const rawCaixa = String(item?.caixa ?? '').trim();
  if (!rawCaixa) return false;
  const loja = normalizarLoja(item?.loja, rawCaixa);
  if (loja !== 'Loja 1') return false;
  return CAIXAS_CAPA_PIRATA_LOJA_1.has(chaveCaixa(rawCaixa, loja));
}

function condicoesMarcadas(item, categoria = item?.categoria) {
  const marcadas = Array.isArray(item?.condicoes) ? [...item.condicoes] : [];
  if (ehCaixaCapaPirata(item, categoria) && !marcadas.includes('capa_pirata')) {
    marcadas.push('capa_pirata');
  }
  return marcadas;
}

/**
 * O único selo do item na lista: a primeira condição marcada (na ordem do estoque), senão
 * "Novo" (discos das caixas 49, 50 e 51 da Loja 1), senão "Importado".
 * Um selo só por disco, para a capa não ficar carregada.
 */
export function seloDoItem(item, categoria = item?.categoria) {
  const marcadas = condicoesMarcadas(item, categoria);
  const condicao = CONDICOES.find((c) => marcadas.includes(c.id));
  if (condicao) return condicao.nome;
  if (ehDiscoNovo(item, categoria)) return 'Novo';
  return ehImportado(item) ? 'Importado' : null;
}

/** Todas as condições marcadas, por nome, na ordem do estoque (para a ficha do disco). */
export function condicoesDoItem(item, categoria = item?.categoria) {
  const marcadas = condicoesMarcadas(item, categoria);
  return CONDICOES.filter((c) => marcadas.includes(c.id)).map((c) => c.nome);
}
