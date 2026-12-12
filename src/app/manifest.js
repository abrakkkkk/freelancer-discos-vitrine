export default function manifest() {
  return {
    id: '/',
    name: 'Freelancer Discos',
    short_name: 'Freelancer',
    description: 'Catálogo de discos de vinil, CDs, DVDs e fitas VHS da Freelancer Discos',
    lang: 'pt-BR',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#8b1e1e',
    categories: ['music', 'shopping'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      // Com margem maior: o Android recorta este ícone em círculo ou outros formatos.
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      {
        name: 'Caixas e Lojas',
        short_name: 'Lojas',
        description: 'Ver caixas de discos nas Lojas 1 e 2',
        url: '/lojas',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Contato',
        short_name: 'Contato',
        description: 'Endereços, horários e WhatsApp das lojas',
        url: '/contato',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
