import { notFound, redirect } from 'next/navigation';
import PaginaGenero, { metadadosDoGenero } from '@/editorial/PaginaGenero';
import { ehGeneroValido } from '@/utils/generos';

// O estoque avisa (/api/revalidar) quando há mudança; 6h é a rede de segurança.
export const revalidate = 21600;

export function generateStaticParams() {
  return [];
}

function parsePagina(valor) {
  if (!/^\d+$/.test(String(valor || ''))) return null;
  const n = Number(valor);
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

export async function generateMetadata({ params }) {
  const { genero, pagina } = await params;
  const num = parsePagina(pagina);
  if (!num || num === 1) return {};
  return metadadosDoGenero(genero, num);
}

export default async function GeneroPaginadoPage({ params }) {
  const { genero, pagina } = await params;
  const num = parsePagina(pagina);
  if (!num || !ehGeneroValido(genero)) notFound();
  if (num === 1) redirect(`/generos/${genero}`);
  return <PaginaGenero generoId={genero} pagina={num} />;
}
