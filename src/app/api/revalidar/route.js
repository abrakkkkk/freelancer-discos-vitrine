import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { after } from 'next/server';
import { TAG_ESTOQUE } from '@/lib/cacheServidor';
import { isValidCategory, limparCachesCatalogo } from '@/services/catalogService';
import { limparCacheCaixas } from '@/services/caixaService';
import { limparCacheVitrine } from '@/services/vitrineService';
import { limparCacheDestaques } from '@/services/destaquesService';
import { preencherCapasDosItens } from '@/services/capasService';
import { preencherFaixasDosDiscos } from '@/services/faixasService';

const MAX_IDS = 500;

// A busca das faixas roda depois da resposta; dá tempo para alguns discos no Discogs.
export const maxDuration = 60;

function chaveValida(recebida) {
  const esperada = process.env.REVALIDATE_SECRET;
  if (!esperada || !recebida) return false;
  const a = Buffer.from(recebida);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request) {
  if (!chaveValida(request.headers.get('x-revalidate-secret'))) {
    return Response.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const corpo = await request.json().catch(() => null);
  const categoria = corpo?.categoria;
  if (!isValidCategory(categoria)) {
    return Response.json({ error: 'Categoria inválida.' }, { status: 400 });
  }

  const ids = [...new Set((Array.isArray(corpo.ids) ? corpo.ids : [])
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0))].slice(0, MAX_IDS);

  limparCachesCatalogo();
  limparCacheCaixas();
  limparCacheVitrine();
  limparCacheDestaques();
  revalidateTag(TAG_ESTOQUE, { expire: 0 });

  ids.forEach((id) => revalidatePath(`/disco/${categoria}/${id}`));
  revalidatePath('/lojas', 'layout');
  if (categoria === 'discos') revalidatePath('/generos', 'layout');
  // Home e prateleiras só se refazem sozinhas a cada hora: o aviso do estoque as atualiza já.
  revalidatePath('/');
  revalidatePath('/chegaram-agora');
  revalidatePath('/importados');
  revalidatePath('/compactos');

  // Item cadastrado ou editado no estoque já ganha capa e, se for disco, faixas e gêneros,
  // sem atrasar o estoque. A capa vem antes: assim a vitrine não precisa procurá-la a cada visita.
  // `soPaginas`: aviso do script de gêneros, que só quer as páginas refeitas, sem buscar nada.
  if (!corpo.soPaginas) after(async () => {
    await preencherCapasDosItens(categoria, ids);
    if (categoria === 'discos') await preencherFaixasDosDiscos(ids);
  });

  return Response.json({ revalidados: ids.length });
}
