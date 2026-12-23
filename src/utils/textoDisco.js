// Textos da página de um disco para o Google: título com formato e ano, e um parágrafo
// que descreve o disco com o que a loja sabe dele. Página com texto próprio tem mais chance
// de sair de "Detectada, mas não indexada" no Search Console.
import { formatCaixa } from '@/utils/stringUtils';
import { generosDoItem } from '@/utils/generos';
import { condicoesDoItem } from '@/utils/condicoes';

const FORMATO_CURTO = { discos: 'LP', cds: 'CD', dvds: 'DVD', vhs: 'VHS' };
const FORMATO_LONGO = { discos: 'Disco de vinil', cds: 'CD', dvds: 'DVD', vhs: 'Fita VHS' };

export function nomeDoDisco(item) {
  return item.artista ? `${item.artista} · ${item.titulo}` : item.titulo;
}

export function anoDoDisco(item) {
  const ano = item.ano && String(item.ano) !== 'null' ? String(item.ano).trim() : '';
  return /^\d{4}$/.test(ano) ? ano : '';
}

/** "Artista · Álbum (LP, 1978)". */
export function tituloDoDisco(item, categoria) {
  const extras = [FORMATO_CURTO[categoria], anoDoDisco(item)].filter(Boolean).join(', ');
  return extras ? `${nomeDoDisco(item)} (${extras})` : nomeDoDisco(item);
}

/** Parágrafo que descreve o disco, mostrado na página e usado na descrição dos buscadores. */
export function textoDoDisco(item, categoria) {
  const formato = FORMATO_LONGO[categoria] || 'Disco';
  const ano = anoDoDisco(item);
  const generos = generosDoItem(item).map((g) => g.nome);
  const condicoes = condicoesDoItem(item, categoria);
  const rotuloCaixa = formatCaixa(item.caixa, item.loja);

  const frases = [
    `${formato} ${item.artista ? `de ${item.artista}, ` : ''}“${item.titulo}”${ano ? `, de ${ano}` : ''}.`,
  ];
  if (generos.length) frases.push(`${generos.length > 1 ? 'Gêneros' : 'Gênero'}: ${generos.join(', ')}.`);
  if (condicoes.length) frases.push(`Estado: ${condicoes.join(', ')}.`);
  const onde = rotuloCaixa && rotuloCaixa !== '—' && item.loja ? `na ${rotuloCaixa} da ${item.loja}` : null;
  frases.push(`Está ${onde ? `${onde}, ` : ''}na Freelancer Discos, no Centro de Fortaleza. Monte a sacola e peça pelo WhatsApp.`);
  return frases.join(' ');
}
