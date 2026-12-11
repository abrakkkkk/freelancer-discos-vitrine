// Regra única de identificação das caixas, usada tanto na contagem (página da loja)
// quanto na listagem (página da caixa e filtro do catálogo). Mantê-las juntas evita
// que uma caixa mostre N itens no card e outra quantidade ao ser aberta.
//
// Loja 1: caixas numéricas ("5" ou "Caixa 5")         -> chave "5"
// Loja 2: caixas com sufixo B ("5B", "Caixa 5B")      -> chave "Caixa 5B"
//         número puro na Loja 2 também vira "Caixa 5B"

const RE_SUFIXO_B = /^(?:caixa|c(?:x)?\.?)?\s*(\d+)\s*b$/i;
const RE_NUMERO = /^(?:caixa|c(?:x)?\.?)?\s*(\d+)$/i;
const RE_CAIXA_VAZIA = /^[-–—]+$/;
const RE_CAIXA_NUMERICA = /^(?:caixa|c(?:x)?\.?)?\s*(?:n[º°o]\.?\s*|#\s*|[-–—]\s*)?(\d+)\s*(?:[-–—]\s*)?([a-z])?$/i;

const comparadorNatural = new Intl.Collator('pt-BR', {
  sensitivity: 'base',
  numeric: true,
  ignorePunctuation: true,
});

/** Chave canônica de uma caixa como gravada no banco. */
export function chaveCaixa(raw, loja) {
  const valor = String(raw ?? '').trim();
  if (!valor) return '';
  const matchB = valor.match(RE_SUFIXO_B);
  const matchNum = valor.match(RE_NUMERO);
  if (loja === 'Loja 2') {
    if (matchB) return `Caixa ${Number.parseInt(matchB[1], 10)}B`;
    if (matchNum) return `Caixa ${Number.parseInt(matchNum[1], 10)}B`;
  } else if (loja === 'Loja 1' && matchNum) {
    return String(Number.parseInt(matchNum[1], 10));
  }
  return valor;
}

/** Loja à qual uma chave de caixa pertence pelo formato (usado quando o filtro não tem loja). */
export function lojaPelaCaixa(chave) {
  const valor = String(chave ?? '').trim();
  if (RE_SUFIXO_B.test(valor)) return 'Loja 2';
  if (RE_NUMERO.test(valor)) return 'Loja 1';
  return null;
}

/** Nome canônico da loja, usando o formato da caixa quando a coluna loja estiver vazia. */
export function normalizarLoja(loja, caixa = '') {
  const texto = String(loja ?? '').trim();
  if (texto) {
    if (/^(?:loja\s*)?1$/i.test(texto)) return 'Loja 1';
    if (/^(?:loja\s*)?2$/i.test(texto)) return 'Loja 2';
    return texto;
  }
  return lojaPelaCaixa(caixa) || 'Loja 1';
}

/** Prioridade de exibição da loja: Loja 1 primeiro (0), Loja 2 depois (1), demais (2). */
export function rankLoja(itemOrLoja, caixa = '') {
  const loja =
    itemOrLoja && typeof itemOrLoja === 'object'
      ? normalizarLoja(itemOrLoja.loja, itemOrLoja.caixa)
      : normalizarLoja(itemOrLoja, caixa);
  if (loja === 'Loja 1') return 0;
  if (loja === 'Loja 2') return 1;
  return 2;
}

/** Chave estruturada para ordenação natural por loja e caixa (vazios/nulos sempre no fim). */
export function chaveOrdemCaixa(item) {
  const raw = String(item?.caixa ?? '').trim();
  const loja = normalizarLoja(item?.loja, raw);
  const rank = rankLoja(loja);
  if (!raw || RE_CAIXA_VAZIA.test(raw)) {
    return {
      semCaixa: 1,
      rankLoja: rank,
      loja,
      tipo: 2,
      numero: Number.MAX_SAFE_INTEGER,
      sufixo: '',
      texto: '',
    };
  }
  const canonica = chaveCaixa(raw, loja);
  const match = canonica.match(RE_CAIXA_NUMERICA) || raw.match(RE_CAIXA_NUMERICA);
  if (match) {
    return {
      semCaixa: 0,
      rankLoja: rank,
      loja,
      tipo: 0,
      numero: Number.parseInt(match[1], 10),
      sufixo: (match[2] || '').toUpperCase(),
      texto: canonica,
    };
  }
  return {
    semCaixa: 0,
    rankLoja: rank,
    loja,
    tipo: 1,
    numero: Number.MAX_SAFE_INTEGER,
    sufixo: '',
    texto: canonica,
  };
}

/** Compara duas chaves geradas por chaveOrdemCaixa em ordem natural/numérica. */
export function compararChavesCaixa(a, b, direcao = 'asc') {
  // Valores vazios/nulos ficam sempre no fim, em qualquer direção.
  if (a.semCaixa !== b.semCaixa) return a.semCaixa - b.semCaixa;
  if (a.semCaixa === 1) {
    return a.rankLoja - b.rankLoja || comparadorNatural.compare(a.loja, b.loja);
  }
  const sinal = direcao === 'desc' ? -1 : 1;
  if (a.rankLoja !== b.rankLoja) return (a.rankLoja - b.rankLoja) * sinal;
  if (a.loja !== b.loja) return comparadorNatural.compare(a.loja, b.loja) * sinal;
  if (a.tipo !== b.tipo) return (a.tipo - b.tipo) * sinal;
  if (a.numero !== b.numero) return (a.numero - b.numero) * sinal;
  if (a.sufixo !== b.sufixo) return a.sufixo.localeCompare(b.sufixo) * sinal;
  return comparadorNatural.compare(a.texto, b.texto) * sinal;
}

/** Compara dois itens do catálogo por caixa (com desempate determinístico por título, artista e id). */
export function compararItensPorCaixa(itemA, itemB, direcao = 'asc') {
  return (
    compararChavesCaixa(chaveOrdemCaixa(itemA), chaveOrdemCaixa(itemB), direcao) ||
    comparadorNatural.compare(itemA?.titulo || '', itemB?.titulo || '') ||
    comparadorNatural.compare(itemA?.artista || '', itemB?.artista || '') ||
    String(itemA?.id ?? '').localeCompare(String(itemB?.id ?? ''))
  );
}

/**
 * Valores gravados no banco que correspondem a uma chave de caixa da loja informada.
 * É o inverso de chaveCaixa, para usar em `.in('caixa', ...)`.
 */
export function variantesCaixa(chave, loja) {
  const valor = String(chave ?? '').trim();
  if (!valor) return [];
  const matchB = valor.match(RE_SUFIXO_B);
  const matchNum = valor.match(RE_NUMERO);

  if (matchB) {
    const n = matchB[1];
    const variantes = [`Caixa ${n}B`, `Caixa ${n}b`, `${n}B`, `${n}b`];
    if (loja === 'Loja 2') variantes.push(n, `Caixa ${n}`);
    return variantes;
  }
  if (matchNum) {
    const n = matchNum[1];
    return [n, `Caixa ${n}`];
  }
  return [valor];
}
