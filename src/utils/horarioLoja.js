// Horário de funcionamento da Freelancer Discos (Fortaleza - CE, UTC-3 sem horário de verão).
// Fonte única usada pela faixa do topo, sacola e testes.

export const FUSO_LOJA = 'America/Fortaleza';

export const HORARIO_CURTO = 'Ter a sáb, 9h–17h';
export const HORARIO_DIAS_FECHADOS = 'Dom e seg fechada';

const DIAS_FECHADOS = new Set(['Sun', 'Mon']);

/** Retorna o dia da semana curto em inglês ('Sun', 'Mon', ...) no fuso de Fortaleza. */
export function diaDaSemanaFortaleza(agora = new Date()) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO_LOJA,
    weekday: 'short',
  }).format(agora);
}

/** True nos dias em que a loja não abre (domingo e segunda). */
export function estaFechadaHoje(agora = new Date()) {
  return DIAS_FECHADOS.has(diaDaSemanaFortaleza(agora));
}

/**
 * Dados do aviso exibido na sacola apenas nos dias em que a loja está fechada.
 * Retorna null de terça a sábado.
 */
export function avisoLojaFechada(agora = new Date()) {
  const dia = diaDaSemanaFortaleza(agora);
  if (dia === 'Sun') {
    return {
      selo: 'Fechada hoje',
      detalhe: 'Domingo · Respondemos terça, 9h–17h.',
    };
  }
  if (dia === 'Mon') {
    return {
      selo: 'Fechada hoje',
      detalhe: 'Segunda · Respondemos terça, 9h–17h.',
    };
  }
  return null;
}
