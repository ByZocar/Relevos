import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const base = process.argv[2];
if (!base) throw new Error('Indica la ruta al sitio compilado.');
const hash = createHash('sha256');
const archivos = [];
for (const archivo of (await readdir(base, { recursive: true })).sort()) {
  if (!/\.(html|css|js|webmanifest|png|webp|woff2)$/.test(archivo) || archivo === 'sw.js') continue;
  hash.update(archivo).update(await readFile(join(base, archivo)));
  archivos.push('./' + relative(base, join(base, archivo)).replaceAll('\\', '/'));
}

await writeFile(join(base, 'sw.js'), `
const prefijo = 'onda-viva:' + self.registration.scope + ':';
const version = prefijo + ${JSON.stringify(hash.digest('hex').slice(0, 12))};
const archivos = ${JSON.stringify(archivos)};
const urls = new Set(archivos.map(ruta => new URL(ruta, self.registration.scope).href));
const raiz = new URL(self.registration.scope).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(archivos)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(claves =>
    Promise.all(claves.filter(clave => clave.startsWith(prefijo) && clave !== version)
      .map(clave => caches.delete(clave)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const destino = new URL(request.url);
  if (request.mode === 'navigate' && destino.origin === self.location.origin &&
    (destino.pathname === raiz || destino.pathname === raiz + 'index.html')) {
    event.respondWith(
      // Cada versión mantiene juntos su HTML y sus recursos hasta cerrar sus pestañas.
      caches.open(version).then(cache => cache.match('./index.html')).then(copia => copia || fetch(request))
    );
  } else if (urls.has(request.url)) {
    event.respondWith(caches.open(version).then(cache => cache.match(request)).then(copia => copia || fetch(request)));
  }
});
`);
