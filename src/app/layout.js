import { Figtree, Barlow_Condensed } from 'next/font/google';
import './globals.css';
import '@/editorial/editorial.css';
import { CartProvider } from '@/components/CartProvider';
import { Analytics } from '@vercel/analytics/next';
import { compartilhamento, DESCRICAO_PADRAO } from '@/utils/seo';
import FaixaServico from '@/editorial/FaixaServico';
import PularParaCatalogo from '@/editorial/PularParaCatalogo';
import RodapeLoja from '@/editorial/RodapeLoja';
import RegistroSw from '@/components/RegistroSw';

const figtree = Figtree({
  subsets: ['latin'],
  variable: '--font-figtree',
  display: 'swap',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-editorial',
  display: 'swap',
});

export const metadata = {
  // Base dos endereços absolutos (canonical, Open Graph). Cada página declara o próprio canonical.
  metadataBase: new URL('https://freelancerdiscos.com.br'),
  title: {
    default: 'Freelancer Discos — Discos de vinil, CDs e DVDs',
    // Páginas internas: "Caixa 5 · Loja 1 · Freelancer Discos"
    template: '%s · Freelancer Discos',
  },
  description: DESCRICAO_PADRAO,
  ...compartilhamento({ titulo: 'Freelancer Discos — Discos de vinil, CDs e DVDs' }),
  appleWebApp: {
    title: 'Freelancer',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  // Necessário para env(safe-area-inset-*) funcionar no iPhone (home indicator).
  viewportFit: 'cover',
  themeColor: '#8b1e1e',
};

const SCRIPT_TEMA = `(function(){try{var s=localStorage.getItem('freelancer-tema');var t=(s==='light'||s==='dark')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={`${figtree.variable} ${barlowCondensed.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <CartProvider>
          <PularParaCatalogo />
          <FaixaServico />
          <div className="edPagina">{children}</div>
          <RodapeLoja />
        </CartProvider>
        <Analytics />
        <RegistroSw />
      </body>
    </html>
  );
}
