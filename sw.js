// Planner sem internet: páginas buscam a versão nova primeiro; o resto usa a cópia guardada.
const V = 'planner-v19', FOTOS = 'planner-fotos';
const SHELL = ['/', '/nuvem.js', '/mente.js', '/lib/supabase.js', '/manifest.webmanifest', '/icon-180.png', '/biblia/pv.json', '/biblia/_titulos.json', '/biblia/_estudo-pv.json', '/devocional/01.json'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V && x !== FOTOS).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  if (u.hostname.endsWith('supabase.co')) {
    if (!u.pathname.includes('/storage/v1/object/sign/planner/')) return;
    const k = u.origin + u.pathname;
    e.respondWith(caches.open(FOTOS).then(async (c) => (await c.match(k)) || fetch(r.url, { mode: 'cors', credentials: 'omit' }).then((x) => { if (x.ok) c.put(k, x.clone()); return x; }))); return;
  }
  const same = u.origin === location.origin; if (same && u.pathname.startsWith('/api/')) return;
  if (!same && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  const net = () => fetch(r).then((x) => { if (x.ok || x.type === 'opaque') { const y = x.clone(); caches.open(V).then((c) => c.put(r.mode === 'navigate' ? '/' : r, y)); } return x; });
  if (same && !/^\/(biblia|icon|lib)/.test(u.pathname)) e.respondWith(Promise.race([net(), new Promise((_, j) => setTimeout(j, 4000))]).catch(() => caches.match(r.mode === 'navigate' ? '/' : r).then((m) => m || net())));
  else e.respondWith(caches.match(r).then((m) => m || net()));
});
