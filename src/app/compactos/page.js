import { getCompactos } from '@/services/vitrineService';
import PaginaPrateleira, { metadadosDaPrateleira } from '@/editorial/PaginaPrateleira';

export const revalidate = 3600;

const PAGINA = {
  titulo: 'Compactos',
  caminho: '/compactos',
  descricao: 'Vinis compactos à venda na Freelancer Discos.',
};

export const metadata = metadadosDaPrateleira(PAGINA);

export default async function CompactosPage() {
  return <PaginaPrateleira {...PAGINA} itens={await getCompactos()} />;
}
