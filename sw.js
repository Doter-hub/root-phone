'use strict';
// la spinta che arriva e' vuota: il testo si chiede al PC, sulla rete privata
const db = () => new Promise((ok, no) => { const r = indexedDB.open('root', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
const chiave = async () => { const d = await db(); return new Promise((ok, no) => { const q = d.transaction('k').objectStore('k').get('chiave'); q.onsuccess = () => { ok(q.result); d.close() }; q.onerror = () => { no(q.error); d.close() } }) };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let a = { t: 'Root ha una novità', b: 'Apri l\'app per vederla' };
  const c = new AbortController(), to = setTimeout(() => c.abort(), 8000);
  try { const r = await fetch('/api/avviso', { headers: { 'X-Chiave': await chiave() }, cache: 'no-store', signal: c.signal }); if (r.ok) { const j = await r.json(); if (j.t) a = j } } catch { } clearTimeout(to);
  await self.registration.showNotification(a.t, { body: a.b, icon: '/icona-192.png', badge: '/badge.png', tag: 'root', renotify: true, lang: 'it' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => { const w = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (w[0]) return w[0].focus(); return self.clients.openWindow('/') })()) });
