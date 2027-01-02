/* Keeps the app and its bill reader on the phone. Change SHELL when the app's files change. */
const SHELL = 'household-bills-app-44', READER = 'household-bills-reader-1';
const FILES = ['./', 'manifest.webmanifest', 'icons/180.png', 'icons/192.png', 'ocr/parse.js?v=20', 'ocr/worker.js', 'lib/font-400.woff2', 'lib/font-500.woff2', 'lib/font-700.woff2', 'lib/title.woff2', 'lib/xlsx.full.min.js'];
const BIG = /\/ocr\/(ort|det|rec|chars)/;
addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^household-bills-/.test(k) && k !== SHELL && k !== READER).map(k => caches.delete(k)))).then(() => clients.claim())));
// one download each, even when the page and the reader ask at the same time
const going = new Map();
const big = async path => {
  const c = await caches.open(READER), hit = await c.match(path); if (hit) return hit;
  if (!going.has(path)) going.set(path, fetch(path).then(async r => { if (r.ok) await c.put(path, r.clone()); return r; }).finally(() => setTimeout(() => going.delete(path), 0)));
  return (await going.get(path)).clone();
};
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  if (/\/sw\.js$/.test(u.pathname)) return; // the app asks the server which version is newest
  if (BIG.test(u.pathname)) { e.respondWith(big(u.pathname)); return; }
  if (e.request.mode === 'navigate' && u.href.split(/[?#]/)[0] !== registration.scope) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request;
  // no-cache: ask the server even if the browser kept a copy from the last 10 minutes
  const fresh = (page ? fetch(registration.scope, { cache: 'no-cache' }) : fetch(e.request)).then(async r => { if (r.ok) (await caches.open(SHELL)).put(key, r.clone()); return r; });
  // the app's page: newest version when online, saved copy when offline or slow; everything else: saved copy first
  e.waitUntil(fresh.catch(() => {}));
  if (page) e.respondWith(Promise.race([fresh, new Promise((_, j) => setTimeout(j, 3000))]).catch(async () => await caches.match(key) || fresh));
  else e.respondWith(caches.match(key).then(r => r || fresh));
});
