import {cp, readdir, readFile, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
await cp('public', 'dist', {recursive:true})
const assets = (await readdir('dist', {recursive:true, withFileTypes:true}))
  .filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => './' + entry.parentPath.slice(4).replace(/^\//, '') + (entry.parentPath === 'dist' ? '' : '/') + entry.name)
  .sort()
const hash = createHash('sha256')
for (const asset of assets) hash.update(asset).update(await readFile('dist/' + asset))
await writeFile('dist/sw.js', `
const cacheName = 'little-toolbox-' + ${JSON.stringify(hash.digest('hex').slice(0, 16))};
const assets = ${JSON.stringify(assets)};
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets))));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('little-toolbox-') && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message', event => { if (event.data === 'apply-update') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(event.request.mode === 'navigate' ? './index.html' : event.request);
    return cached || fetch(event.request);
  })());
});
`)
