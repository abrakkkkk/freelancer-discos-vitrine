import PaginaGenero, { metadadosDoGenero } from '@/editorial/PaginaGenero';

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const { genero } = await params;
  return metadadosDoGenero(genero, 1);
}

export default async function GeneroPage({ params }) {
  const { genero } = await params;
  return <PaginaGenero generoId={genero} pagina={1} />;
}
