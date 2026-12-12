const STATIC_CACHE = 'freelancer-static-v1';

const PRECACHE_URLS = [
  '/offline',
  '/icons/icon-192.png',
  '/logo.png',
  '/logo-claro.png',
  '/fundo-discos.svg',
];

const OFFLINE_API_RESPONSE = () =>
  new Response(JSON.stringify({ error: 'Sem conexão com a internet.' }), {
    status: 503,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

const OFFLINE_HTML_FALLBACK = () =>
  new Response(
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sem conexão · Freelancer Discos</title></head><body style="background:#09090b;color:#f5f5f4;font-family:system-ui,sans-serif;padding:24px;text-align:center"><h1>Você está sem conexão</h1><p>Verifique o sinal e tente recarregar a página.</p><button onclick="location.reload()" style="padding:12px 20px;background:#8b1e1e;color:#fff;border:0;border-radius:8px;font-size:15px;cursor:pointer">Tentar reconectar</button></body></html>',
    {
      status: 503,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );

function isCacheFirstPath(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/icons/') ||
    /^\/logo[^/]*\.png$/.test(pathname) ||
    pathname === '/fundo-discos.svg' ||
    pathname === '/api/cover' ||
    pathname.startsWith('/api/cover/') ||
    pathname === '/api/faixas' ||
    pathname.startsWith('/api/faixas/')
  );
}

function isLiveApiPath(pathname) {
  return (
    pathname === '/api/catalogo' ||
    pathname.startsWith('/api/catalogo/') ||
    pathname === '/api/caixas' ||
    pathname.startsWith('/api/caixas/') ||
    pathname === '/api/generos' ||
    pathname.startsWith('/api/generos/')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== STATIC_CACHE).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // NetworkOnly para requisições não-GET (inclui POST /api/sacola/validar).
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const { pathname } = url;

  // Validação de sacola nunca usa cache.
  if (pathname === '/api/sacola/validar' || pathname.startsWith('/api/sacola/validar/')) {
    return;
  }

  // APIs de estoque em tempo real: NetworkFirst sem servir estoque vencido.
  if (isLiveApiPath(pathname)) {
    event.respondWith(fetch(request).catch(OFFLINE_API_RESPONSE));
    return;
  }

  // Assets estáticos, capas e faixas: CacheFirst.
  if (isCacheFirstPath(pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((response) => {
            const cc = response.headers.get('Cache-Control') || '';
            if (response.ok && !cc.includes('no-store')) {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          });
        })
      )
    );
    return;
  }

  // Navegação: NetworkFirst com fallback para /offline em cache.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match('/offline').then((cached) => cached || OFFLINE_HTML_FALLBACK())
      )
    );
  }
});
