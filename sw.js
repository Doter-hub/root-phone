'use strict';
// il testo arriva cifrato; se la spinta e' vuota si chiede al PC, sulla rete privata
const db = () => new Promise((ok, no) => { const r = indexedDB.open('root', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
const chiave = async () => { const d = await db(); return new Promise((ok, no) => { const q = d.transaction('k').objectStore('k').get('chiave'); q.onsuccess = () => { ok(q.result); d.close() }; q.onerror = () => { no(q.error); d.close() } }) };
// la pagina si apre anche prima che la VPN sia accesa: prima il PC, dopo un attimo la copia nel telefono. I dati (/api) non si salvano mai
const GUSCIO = ['/', '/app.js', '/manifest.json', '/icona-192.png', '/s/idle-0.svg'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open('guscio').then(c => c.addAll(GUSCIO))) });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method != 'GET' || u.origin != location.origin || !(GUSCIO.includes(u.pathname) || u.pathname.startsWith('/s/'))) return;
  const k = u.pathname, rete = fetch(e.request).then(async r => { if (r.ok) { const x = r.clone(); await (await caches.open('guscio')).put(k, x) } return r });
  e.waitUntil(rete.catch(() => { }));
  e.respondWith((async () => { const c = await caches.match(k); if (!c) return rete; if (k.startsWith('/s/')) return c; return Promise.race([rete.catch(() => c), new Promise(ok => setTimeout(ok, 1200, c))]) })());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let a = { t: 'Root ha una novità', b: 'Apri l\'app per vederla' };
  let d = null; try { d = e.data && e.data.json() } catch { } if (d && d.t) return mostra(d);
  const c = new AbortController(), to = setTimeout(() => c.abort(), 8000);
  try { const r = await fetch('/api/avviso', { headers: { 'X-Chiave': await chiave() }, cache: 'no-store', signal: c.signal }); if (r.ok) { const j = await r.json(); if (j.t) a = j } } catch { } clearTimeout(to);
  await mostra(a);
})()));
const mostra = a => self.registration.showNotification(a.t, { body: a.b, icon: '/icona-192.png', badge: '/badge.png', tag: 'root', renotify: true, lang: 'it' });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => { const w = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (w[0]) return w[0].focus(); return self.clients.openWindow('/') })()) });
