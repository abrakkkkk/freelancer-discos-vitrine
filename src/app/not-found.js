import Link from 'next/link';
import LogoLoja from '@/components/LogoLoja';
import Botao from '@/components/Botao';
import { BarraEditorial, NavDesktopEditorial } from '@/editorial/NavEditorial';

export const metadata = {
  title: 'Página não encontrada',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="pageContainer">
      <header className="storeHeader">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Link href="/" className="headerLogoLink" aria-label="Ir para a página inicial">
            <LogoLoja alt="Freelancer Discos" />
          </Link>
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">Página não encontrada</h1>
            <p className="headerSubtitle">O endereço não existe ou mudou de lugar.</p>
          </div>
        </div>
        <NavDesktopEditorial />
      </header>

      <main id="conteudo" style={{ padding: '24px 0' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', marginBottom: '16px' }}>
          Você pode voltar ao catálogo completo ou explorar o estoque por gêneros e caixas.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Botao href="/" variante="primario">
            Ver o catálogo
          </Botao>
          <Botao href="/generos">Procurar por gênero</Botao>
          <Botao href="/lojas">Ver as caixas</Botao>
        </div>
      </main>

      <BarraEditorial />
    </div>
  );
}
