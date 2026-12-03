// Woody Spider-Man · guarda la app en el móvil para que abra sin conexión
const CACHE = 'woody-spider-31a620ed09';
const ARCHIVOS = ["./", "index.html", "app.js", "style.css", "fisico.css", "movil.css", "spider.css", "catalogo.json", "manifest.webmanifest", "icono-192.png", "icono-512.png", "icono-apple.png", "precios.json", "marcas.json"];
// se baja todo de la red, sin pasar por la caché del navegador (si no, podía guardar una versión vieja)
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
// al activarse una versión nueva se borra la anterior y la app abierta se recarga sola
self.addEventListener('activate', e => { e.waitUntil((async () => {
  const viejas = (await caches.keys()).filter(k => k !== CACHE);
  await Promise.all(viejas.map(k => caches.delete(k)));
  await self.clients.claim();
  if (viejas.length) for (const c of await self.clients.matchAll({type: 'window'})) c.navigate(c.url).catch(() => {});
})()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;  // las portadas van por la caché normal del navegador
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});
