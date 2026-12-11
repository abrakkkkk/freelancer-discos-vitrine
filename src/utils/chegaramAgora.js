import { chaveCaixa, normalizarLoja } from '@/utils/caixaUtils';

// A partir desta data, qualquer disco novo cadastrado (Loja 1 ou Loja 2) entra em "Chegaram agora",
// exceto lotes de recadastro de caixote inteiro (>= 40 discos no mesmo dia na mesma loja + caixa).
export const CORTE_NOVOS = '2026-12-11T00:00:00';
export const LIMITE_RECADASTRO = 40;

// Caixas dedicadas a discos novos na Loja 1 ficam livres do bloqueio de lote e recebem o selo "Novo".
export const CAIXAS_NOVIDADES_LOJA_1 = new Set(['49', '50', '51']);

// Flag temporária para desligar o selo "Novo" na interface (basta voltar para true para reativar).
export const EXIBIR_SELO_NOVO = false;

// Lote de discos de metal cadastrados em 2026-12-11 na caixa "Novidades" (IDs 33556–33600):
// não recebem o selo "Novo" e ficam depois dos nacionais cadastrados antes no mesmo dia.
export const LOTE_METAL_NOVIDADES_MIN_ID = 33556;
export const LOTE_METAL_NOVIDADES_MAX_ID = 33600;

export function ehLoteMetalNovidades(item) {
  const id = Number(item?.id);
  return Number.isFinite(id) && id >= LOTE_METAL_NOVIDADES_MIN_ID && id <= LOTE_METAL_NOVIDADES_MAX_ID;
}

function ehCaixaNovidadesLoja1(loja, caixaNormalizada) {
  if (loja !== 'Loja 1' || !caixaNormalizada) return false;
  return CAIXAS_NOVIDADES_LOJA_1.has(caixaNormalizada) || caixaNormalizada.toLowerCase() === 'novidades';
}

/** Discos das caixas 49, 50, 51 e Novidades da Loja 1 são discos novos (exceto o lote de metal). */
export function ehDiscoNovo(item, categoria = item?.categoria) {
  if (!EXIBIR_SELO_NOVO) return false;
  if (categoria && categoria !== 'discos') return false;
  if (ehLoteMetalNovidades(item)) return false;
  const rawCaixa = String(item?.caixa ?? '').trim();
  if (!rawCaixa) return false;
  const loja = normalizarLoja(item?.loja, rawCaixa);
  return ehCaixaNovidadesLoja1(loja, chaveCaixa(rawCaixa, loja));
}

/**
 * Ordena os itens recentes de "Chegaram agora" mantendo os discos nacionais/gerais
 * em evidência antes do lote de metal cadastrado em 2026-12-11.
 */
export function ordenarChegaramAgora(itens) {
  const prioritarios = [];
  const secundarios = [];
  for (const item of itens || []) {
    if (ehLoteMetalNovidades(item)) secundarios.push(item);
    else prioritarios.push(item);
  }
  return [...prioritarios, ...secundarios];
}

/**
 * Chave "loja|caixa|YYYY-MM-DD" usada para detectar recadastro de caixote inteiro.
 * Retorna null sem data/caixa ou quando é uma das caixas de novidades da Loja 1 (49, 50, 51, Novidades).
 */
export function chaveLoteRecadastro(item) {
  const dia = String(item?.criado_em || '').slice(0, 10);
  const rawCaixa = String(item?.caixa ?? '').trim();
  if (!dia || !rawCaixa) return null;

  const loja = normalizarLoja(item?.loja, rawCaixa);
  const caixa = chaveCaixa(rawCaixa, loja);
  if (!caixa) return null;
  if (ehCaixaNovidadesLoja1(loja, caixa)) return null;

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
