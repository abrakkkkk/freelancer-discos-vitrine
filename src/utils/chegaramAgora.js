import { chaveCaixa, normalizarLoja } from '@/utils/caixaUtils';

// A partir desta data, qualquer disco novo cadastrado (Loja 1 ou Loja 2) entra em "Chegaram agora",
// exceto lotes de recadastro de caixote inteiro (>= 40 discos no mesmo dia na mesma loja + caixa).
export const CORTE_NOVOS = '2026-12-11T00:00:00';
export const LIMITE_RECADASTRO = 40;

// Caixas dedicadas a discos novos na Loja 1 ficam livres do bloqueio de lote e recebem o selo "Novo".
export const CAIXAS_NOVIDADES_LOJA_1 = new Set(['49', '50', '51']);

/** Discos das caixas 49, 50 e 51 da Loja 1 são discos novos. */
export function ehDiscoNovo(item, categoria = item?.categoria) {
  if (categoria && categoria !== 'discos') return false;
  const rawCaixa = String(item?.caixa ?? '').trim();
  if (!rawCaixa) return false;
  const loja = normalizarLoja(item?.loja, rawCaixa);
  return loja === 'Loja 1' && CAIXAS_NOVIDADES_LOJA_1.has(chaveCaixa(rawCaixa, loja));
}

/**
 * Chave "loja|caixa|YYYY-MM-DD" usada para detectar recadastro de caixote inteiro.
 * Retorna null sem data/caixa ou quando é uma das caixas de novidades da Loja 1 (49, 50, 51).
 */
export function chaveLoteRecadastro(item) {
  const dia = String(item?.criado_em || '').slice(0, 10);
  const rawCaixa = String(item?.caixa ?? '').trim();
  if (!dia || !rawCaixa) return null;

  const loja = normalizarLoja(item?.loja, rawCaixa);
  const caixa = chaveCaixa(rawCaixa, loja);
  if (!caixa) return null;
  if (loja === 'Loja 1' && CAIXAS_NOVIDADES_LOJA_1.has(caixa)) return null;

  return `${loja}|${caixa}|${dia}`;
}

/**
 * Identifica lotes de recadastro (>= limite discos ativos no mesmo dia e na mesma loja + caixa).
 */
export function detectarLotesDeRecadastro(itens, limite = LIMITE_RECADASTRO) {
  const contagens = new Map();
  for (const item of itens || []) {
    const chave = chaveLoteRecadastro(item);
    if (!chave) continue;
    contagens.set(chave, (contagens.get(chave) || 0) + 1);
  }
  const lotes = new Set();
  for (const [chave, total] of contagens) {
    if (total >= limite) lotes.add(chave);
  }
  return lotes;
}

export function ehItemDeRecadastro(item, lotesDeRecadastro) {
  if (!lotesDeRecadastro || lotesDeRecadastro.size === 0) return false;
  const chave = chaveLoteRecadastro(item);
  return chave ? lotesDeRecadastro.has(chave) : false;
}
