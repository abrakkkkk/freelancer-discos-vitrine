const SITE = 'https://freelancerdiscos.com.br';

// Crawlers de treino de IA e ferramentas de SEO que varrem milhares de páginas de disco sem trazer visitas.
const BOTS_BLOQUEADOS = [
  'ClaudeBot',
  'GPTBot',
  'meta-externalagent',
  'meta-webindexer',
  'Bytespider',
  'CCBot',
  'Google-Extended',
  'Amazonbot',
  'Applebot-Extended',
  'SemrushBot',
  'AhrefsBot',
  'SEOkicks',
  'SERankingBacklinksBot',
  'DotBot',
  'MJ12bot',
  'BLEXBot',
  'DataForSeoBot',
];

export default function robots() {
  return {
    rules: [
      {
        userAgent: BOTS_BLOQUEADOS,
        disallow: '/',
      },
      {
        userAgent: '*',
        allow: '/',
        // Rotas internas (validação da sacola etc.) não são páginas.
        disallow: '/api/',
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
