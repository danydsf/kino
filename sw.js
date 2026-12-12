const C = 'kino-v3';
const A = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'assets/logo-dark.png', 'assets/logo-light.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(A)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // Solo peticiones GET de la propia web (ignora POST, extensiones, otros dominios)
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;

  e.respondWith(
    // Con conexión: siempre pide la versión más reciente (no la copia de 10 min de GitHub Pages)
    fetch(req, { cache: 'no-cache' })
      .then(r => {
        // Solo guarda respuestas correctas (no errores 404)
        if (r.ok) {
          const cl = r.clone();
          caches.open(C).then(c => c.put(req, cl));
        }
        return r;
      })
      // Sin conexión: usa la copia guardada; si abre con parámetros, cae a la página principal
      .catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then(m => m || (req.mode === 'navigate' ? caches.match('./') : undefined))
      )
  );
});
