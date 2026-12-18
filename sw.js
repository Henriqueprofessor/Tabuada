importScripts('./versao.js');

const CACHE_VERSION = 'copa-v' + APP_VERSION;
const CACHE_ESTATICOS = [
  './',
  './index.html',
  './versao.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './copa/estilos-base.css',
  './copa/estilos-telas.css',
  './copa/progresso.js',
  './copa/competitivo.js',
  './copa/painel-home.js',
  './copa/corrida.js',
  './maratona/maratona.css',
  './maratona/maratona.js',
  './maratona/maratona-integracao.js',
  './maratona/maratona-coach.js',
  'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.0/dist/confetti.browser.min.js',
  'https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.5/firebase-database-compat.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return Promise.allSettled(
        CACHE_ESTATICOS.map((url) => cache.add(url).catch((e) => {
          console.warn('[SW] Falha ao pré-cachear:', url, e && e.message);
        }))
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((chaves) => {
      return Promise.all(
        chaves.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Ignora requisições do Firebase para não conflitar com dados dinâmicos
  if (url.hostname.endsWith('firebaseio.com') || url.hostname.endsWith('firebase.com')) {
    return;
  }

  // Estratégia Network-First para versao.js (sempre verifica a versão mais nova na rede)
  if (url.pathname.endsWith('/versao.js') || url.pathname === '/versao.js') {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-cache' }))
        .then((resp) => {
          if (resp && resp.status === 200) {
            const copia = resp.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copia)).catch(() => {});
          }
          return resp;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          return new Response('var APP_VERSION = "' + APP_VERSION + '";', {
            status: 200,
            headers: { 'Content-Type': 'application/javascript; charset=utf-8' }
          });
        })
    );
    return;
  }

  // Estratégia Network-First para navegação (HTML)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.status === 200) {
            const copia = resp.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copia)).catch(() => {});
          }
          return resp;
        })
        .catch(async () => {
          const cached = await caches.match('./index.html') || await caches.match('./');
          if (cached) return cached;
          return new Response('<h1>Você está offline</h1>', { status: 503, headers: { 'Content-Type': 'text/html' } });
        })
    );
    return;
  }

  // Estratégia Cache-First para recursos estáticos (CSS, JS, Imagens)
  event.respondWith(
    caches.match(req).then((cacheado) => {
      if (cacheado) return cacheado;
      return fetch(req).then((resp) => {
        if (resp && resp.status === 200) {
          const copia = resp.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copia)).catch(() => {});
        }
        return resp;
      }).catch(() => new Response('', { status: 404 }));
    })
  );
});
