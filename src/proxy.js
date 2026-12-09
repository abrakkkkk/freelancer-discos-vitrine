import { NextResponse } from 'next/server';
import { chaveCaixa } from '@/utils/caixaUtils';
import { nomeLojaPorSlug, hrefDaCaixa } from '@/utils/lojas';

// Uma caixa tem um endereço só. "/lojas/loja-1/Caixa%2005" vira "/lojas/loja-1/5" com 308,
// para o Google não ver a mesma caixa em vários endereços (Search Console: "Cópia").
export function proxy(request) {
  const { pathname, search } = request.nextUrl;

  // Filtros na home (/?genero=, /?busca=, etc.) carregam no navegador e geravam "Soft 404" no Search Console.
  // A home limpa (/) segue indexável; variações com query ficam noindex, follow.
  if (pathname === '/') {
    const resposta = NextResponse.next();
    if (search) resposta.headers.set('X-Robots-Tag', 'noindex, follow');
    return resposta;
  }

  const [, , lojaSlug, segmento] = pathname.split('/');
  const nomeLoja = nomeLojaPorSlug(lojaSlug);
  if (!nomeLoja || !segmento) return NextResponse.next();

  let caixa;
  try {
    caixa = decodeURIComponent(segmento);
  } catch {
    return NextResponse.next();
  }

  const chave = chaveCaixa(caixa, nomeLoja);
  if (!chave || chave === caixa) return NextResponse.next();

  const destino = request.nextUrl.clone();
  destino.pathname = hrefDaCaixa(nomeLoja, chave);
  return NextResponse.redirect(destino, 308);
}

export const config = {
  matcher: ['/', '/lojas/:loja/:caixa'],
};
