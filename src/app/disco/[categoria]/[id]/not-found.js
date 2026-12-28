import Link from 'next/link';
import LogoLoja from '@/components/LogoLoja';
import Botao from '@/components/Botao';
import { BarraEditorial, NavDesktopEditorial } from '@/editorial/NavEditorial';

// Disco vendido ou fora do estoque: mantém 404 sem consultar o banco,
// porque o App Router pré-renderiza not-found.js em toda visita a /disco/[categoria]/[id].
export default function DiscoNaoEncontrado() {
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
        <Botao href="/chegaram-agora">Chegaram agora</Botao>
        <Botao href="/generos">Procurar por gênero</Botao>
        <Botao href="/lojas">Ver as caixas</Botao>
      </div>

      <BarraEditorial />
    </div>
  );
}
