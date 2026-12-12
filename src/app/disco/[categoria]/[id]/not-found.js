import Link from 'next/link';
import LogoLoja from '@/components/LogoLoja';
import { getChegaramAgora } from '@/services/vitrineService';
import Botao from '@/components/Botao';
import CaixaEditorialClient from '@/editorial/CaixaEditorialClient';
import { BarraEditorial, NavDesktopEditorial } from '@/editorial/NavEditorial';

// Disco vendido ou fora do estoque: continua 404 para o Google, mas o cliente
// (e o robô) encontram para onde seguir em vez de uma página vazia.
export default async function DiscoNaoEncontrado() {
  let chegaram = [];
  try {
    chegaram = (await getChegaramAgora()).slice(0, 24);
  } catch {
    chegaram = [];
  }

  return (
    <div className="pageContainer">
      <header className="storeHeader">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Link href="/" className="headerLogoLink" aria-label="Ir para a página inicial">
            <LogoLoja alt="Freelancer Discos" />
          </Link>
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">Este disco já foi vendido</h1>
            <p className="headerSubtitle">Ou saiu do estoque da vitrine.</p>
          </div>
        </div>
        <NavDesktopEditorial />
      </header>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '16px 0 24px' }}>
        <Botao href="/" variante="primario">
          Ver o catálogo
        </Botao>
        <Botao href="/generos">Procurar por gênero</Botao>
        <Botao href="/lojas">Ver as caixas</Botao>
      </div>

      {chegaram.length > 0 ? (
        <section aria-label="Chegaram agora">
          <h2 className="edCaixaNum" style={{ marginBottom: '12px' }}>
            Chegaram agora
          </h2>
          <CaixaEditorialClient itens={chegaram} porLetra={false} mostrarCaixa ondeBusca="nesta lista" />
        </section>
      ) : (
        <BarraEditorial />
      )}
    </div>
  );
}
