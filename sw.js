/* Service worker: la aplicación funciona sin conexión. Sube VERSION al publicar cambios. */
const VERSION = 'mp-v1.1.2';
const SHELL = ['./', './styles.css', './app.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './brand/logo-violon.png'];

function cabecerasLimpias(headers) {
  const h = new Headers(headers);
  for (const nombre of ['content-encoding', 'content-length', 'transfer-encoding']) h.delete(nombre);
  return h;
}

/* Safari rechaza navegaciones si la respuesta del SW tiene redirected=true
   (p. ej. tras el 308 de Cloudflare Pages de /index.html a /). */
function sinRedireccion(res) {
  if (!res || !res.redirected) return res;
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: cabecerasLimpias(res.headers)
  });
}

async function buscar(peticion, opciones) {
  const hit = await caches.match(peticion, opciones);
  return hit ? sinRedireccion(hit) : undefined;
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(SHELL.map(async url => {
      const res = await fetch(url, { cache: 'reload', redirect: 'follow' });
      const segura = sinRedireccion(res);
      if (!segura || !segura.ok) throw new Error('No se pudo precachear ' + url);
      await cache.put(url, segura);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  /* El propio script del SW no debe servirse desde la caché: así Safari recibe la versión nueva. */
  if (url.pathname === '/sw.js' || url.pathname.endsWith('/sw.js')) return;

  const esNavegacion = req.mode === 'navigate' ||
    (req.destination === 'document' && (req.headers.get('accept') || '').includes('text/html'));

  if (esNavegacion) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const segura = sinRedireccion(res);
        if (segura && segura.ok) {
          const cache = await caches.open(VERSION);
          await cache.put('./', segura.clone());
        }
        return segura;
      } catch {
        return (await buscar('./', { ignoreSearch: true })) ||
          (await buscar(req, { ignoreSearch: true })) ||
          Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const hit = await buscar(req, { ignoreSearch: true });
    const red = fetch(req).then(async res => {
      const segura = sinRedireccion(res);
      if (segura && segura.ok) {
        const cache = await caches.open(VERSION);
        await cache.put(req, segura.clone());
      }
      return segura;
    }).catch(() => hit);
    return hit || red;
  })());
});
