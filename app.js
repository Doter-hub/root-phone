'use strict';
const $ = i => document.getElementById(i), E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
const NOMI = { thinking: 'Lavoro', done: 'Ho finito', attention: 'Ho bisogno di te', idle: 'In attesa di ordini', off: 'Claude Code è chiuso' }, FR = { idle: 24, thinking: 8, done: 32, attention: 4 };
if (location.hash.length > 8) { localStorage.chiave = decodeURIComponent(location.hash.slice(1)); history.replaceState(null, '', '/') }
let K = localStorage.chiave || '', sid = '', n = 0, S = null, off = 0, foto = null, wait = [], grp = null, busy = false, menuKey = '', gen = 0, timer, giu = 0;
$('t').value = localStorage.bozza || '';

async function api(p, body, raw) {
  const c = new AbortController(), to = setTimeout(() => c.abort(), raw ? 60000 : S ? 12000 : 3500);
  try {
    const r = await fetch(p, { method: body === undefined ? 'GET' : 'POST', headers: { 'X-Chiave': K }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body), signal: c.signal, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.status == 401) { login('Chiave sbagliata'); throw Error('Chiave sbagliata') }
    if (!r.ok) { const e = Error(j.err || 'Non riuscito'); e.srv = true; throw e }
    return j;
  } catch (e) { if (e.name == 'AbortError' || e instanceof TypeError) { const x = Error('Non raggiungo il PC'); x.net = true; throw x } throw e } finally { clearTimeout(to) }
}
function login(err) { K = ''; localStorage.removeItem('chiave'); $('app').hidden = true; $('in').hidden = false; $('kerr').textContent = err || '' }
$('in').onsubmit = async e => { e.preventDefault(); K = $('kk').value.trim(); if (!K) return; try { await api('/api/state?n=0'); localStorage.chiave = K; start() } catch (x) { if (x.net) $('kerr').textContent = 'Non raggiungo il PC: Tailscale è acceso sul telefono?' } };
let mt; function say(x) { $('msg').textContent = x; $('msg').hidden = !x; clearTimeout(mt); if (x) mt = setTimeout(() => say(''), 6000) }

// testo di Claude: poco markdown, costruito a nodi (mai innerHTML)
function inl(p, s) {
  const re = /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:[^)\s]+)\)/g; let a = 0, m;
  while (m = re.exec(s)) { p.append(s.slice(a, m.index)); a = re.lastIndex; if (m[1]) p.append(E('code', '', m[1])); else if (m[2]) { const b = E('strong'); inl(b, m[2]); p.append(b) } else { const l = E('a', '', m[3]); l.href = m[4]; l.target = '_blank'; l.rel = 'noopener noreferrer'; p.append(l) } }
  p.append(s.slice(a)); return p;
}
function md(box, s) {
  const L = s.split('\n'); let i = 0;
  while (i < L.length) {
    const l = L[i]; let m;
    if (/^\s*```/.test(l)) { const b = []; while (++i < L.length && !/^\s*```/.test(L[i])) b.push(L[i]); i++; const p = E('pre'); p.append(E('code', '', b.join('\n'))); box.append(p) }
    else if (/^\s*\|/.test(l)) { const t = E('table'); let h = true; for (; i < L.length && /^\s*\|/.test(L[i]); i++) { if (/^[\s|:-]+$/.test(L[i])) { h = false; continue } const r = E('tr'); L[i].trim().replace(/^\||\|$/g, '').split('|').forEach(c => r.append(inl(E(h ? 'th' : 'td'), c.trim()))); t.append(r) } const w = E('div', 'tb'); w.append(t); box.append(w) }
    else if (m = l.match(/^#{1,6}\s+(.*)/)) { box.append(inl(E('h4'), m[1])); i++ }
    else if (m = l.match(/^\s*([-*]|\d+\.)\s+/)) { const o = /\d/.test(m[1]), u = E(o ? 'ol' : 'ul'); if (o) u.start = parseInt(m[1]); for (; i < L.length && (m = L[i].match(/^\s*([-*]|\d+\.)\s+(.*)/)) && /\d/.test(m[1]) == o; i++) u.append(inl(E('li'), m[2])); box.append(u) }
    else if (!l.trim()) i++;
    else { const b = []; while (i < L.length && L[i].trim() && !/^\s*(```|\||#{1,6}\s|[-*]\s|\d+\.\s)/.test(L[i])) b.push(L[i++]); if (!b.length) b.push(L[i++]); box.append(inl(E('p'), b.join('\n'))) }
  }
}
function add(i) {
  const f = $('f');
  if (i.k == 'user') { const k = wait.findIndex(w => w.x == i.x); if (k >= 0) { wait[k].e.remove(); wait.splice(k, 1) } const u = E('div', 'u', i.x); u.prepend(E('small', '', 'tu ' + i.t)); f.append(u); grp = null }
  else if (i.k == 'reply') { const r = E('div', 'r'); r.append(E('small', '', 'claude ' + i.t)); md(r, i.x); f.append(r); grp = null }
  else if (i.k == 'sep') { f.append(E('div', 'sep', i.x)); grp = null }
  else {
    if (!grp) { grp = E('details', 'g'); grp.s = E('summary'); grp.b = E('div', 'in'); grp.c = 0; grp.append(grp.s, grp.b); f.append(grp) }
    grp.c++; grp.s.textContent = (grp.c > 1 ? grp.c + ' passi, ultimo: ' : '') + i.x;
    const d = E('details', i.k == 'edit' ? 'edit' : ''); d.append(E('summary', '', i.t + '  ' + i.x)); if (i.d) d.append(E('pre', '', i.d)); if (i.c) d.append(E('pre', '', i.c)); grp.b.append(d);
  }
}
const bottom = () => { const f = $('f'); return f.scrollHeight - f.scrollTop - f.clientHeight < 90 }, down = () => { $('f').scrollTop = 1e9 };
$('f').onscroll = () => { $('giu').hidden = bottom() }; $('giu').onclick = down;

function menu(m) {
  const k = m ? JSON.stringify([m.ask, m.opts]) : ''; if (k == menuKey) return; menuKey = k; const q = $('q'); q.replaceChildren(); q.hidden = !m; $('ft').hidden = !!m; if (!m) return;
  q.append(E('div', '', m.ask || 'Claude ti chiede di scegliere')); let nota = false;
  const tap = i => async e => { if (busy) return; busy = true; q.querySelectorAll('button').forEach(b => b.disabled = true); try { await api('/api/pick', { sid, i, opts: m.opts }) } catch (x) { say(x.message) } busy = false; menuKey = '-'; poll(true) };
  m.opts.forEach((o, i) => { if (/type something|^(\d+\.\s*)?other$/i.test(o)) { nota = true; return } const b = E('button', '', o); b.onclick = tap(i); q.append(b) });
  const b = E('button', 'no', nota ? 'Annulla e rispondi a parole tue' : 'Annulla'); b.onclick = tap(-1); q.append(b);
}
function draw() {
  if (!S) return; const w = S.state == 'thinking' && !S.menu, st = S.menu ? 'attention' : S.state; let s = NOMI[st] || st;
  if (w && S.since) { const d = Math.max(0, Math.floor(Date.now() / 1000 + off - S.since)); s += ' da ' + (d < 60 ? d + ' s' : d < 3600 ? Math.floor(d / 60) + ' min' : Math.floor(d / 3600) + ' h ' + Math.floor(d % 3600 / 60) + ' min') }
  if ($('st').textContent != s) $('st').textContent = s; $('sub').textContent = S.state == 'off' ? '' : [S.cwd, S.ctx ? Math.round(S.ctx / 1000) + 'k contesto' : ''].filter(Boolean).join('  ·  '); $('stop').hidden = !w; $('bar').className = w ? 'on' : '';
}
let fr = 0; setInterval(() => { if (document.hidden || !S) return; draw(); const st = S.menu ? 'attention' : S.state == 'off' ? 'idle' : S.state; fr = (fr + 1) % (FR[st] || 1); $('m').src = `/s/${st}-${S.state == 'off' ? 0 : fr}.svg` }, 250);

async function poll(now) {
  const g = ++gen; clearTimeout(timer);
  try {
    const r = await api(`/api/state?n=${n}&sid=${encodeURIComponent(sid)}`); if (g != gen) return; const b = bottom(), first = r.full;
    giu = 0; apri(false); off = r.now - Date.now() / 1000; if (r.full) { $('f').replaceChildren(); grp = null; wait = []; }
    sid = r.sid; n = r.n; S = r; if (inApp) nuova(); r.items.forEach(add); if (r.state != 'thinking' && wait.length) { wait = wait.filter(w => Date.now() - w.t < 8000 || (w.e.remove(), false)) } wait.forEach(w => $('f').append(w.e));
    menu(r.menu); $('go').disabled = busy || !r.ready; if (r.state == 'off') { if (!$('la')) { const d = E('div'); d.id = 'la'; r.launch.forEach((l, i) => { const x = E('button', 'big', 'Avvia: ' + l); x.onclick = async () => { x.disabled = true; try { await api('/api/launch', { i }) } catch (e) { say(e.message) } x.disabled = false; poll() }; d.append(x) }); $('f').append(d) } } else $('la')?.remove();
    draw(); if (first || (b && r.items.length)) down(); $('giu').hidden = bottom();
  } catch (e) { if (g != gen || !K) return; if (e.net) { S = null; apri(true); giu = giu || Date.now(); const pre = Date.now() - giu < 15000; $('st').textContent = pre ? 'Mi collego' : 'Non raggiungo il PC'; $('sub').textContent = pre ? 'aspetto la VPN' : 'È acceso? Tailscale è attivo?'; $('bar').className = ''; $('stop').hidden = true } else say(e.message) }
  if (g == gen && K && !document.hidden) timer = setTimeout(poll, S ? (S.state == 'thinking' || S.menu ? 1500 : 3000) : giu && Date.now() - giu < 15000 ? 700 : 3000);
}
document.onvisibilitychange = () => { if (!document.hidden && K) { giu = 0; poll() } else clearTimeout(timer) };

const grow = () => { const t = $('t'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; localStorage.bozza = t.value }; $('t').oninput = grow;
function setFoto(b) { foto = b; const i = $('ph').querySelector('img'); if (i.src) URL.revokeObjectURL(i.src); if (b) i.src = URL.createObjectURL(b); else i.removeAttribute('src'); $('ph').hidden = !b }
$('cam').onclick = () => $('file').click(); $('ph').querySelector('button').onclick = () => setFoto(null);
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const b = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = E('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); c.toBlob(x => x ? setFoto(x) : say('Non riesco a leggere questa foto'), 'image/jpeg', .9) } catch { say('Non riesco a leggere questa foto') } };
$('go').onclick = async () => {
  let x = $('t').value.trim(); if ((!x && !foto) || busy) return; busy = true; $('go').disabled = true; const s = sid;
  try {
    if (foto) { const r = await api('/api/photo', foto, true); x = (x || 'Guarda questa foto') + ' ' + r.path; $('t').value = x; setFoto(null) }
    await api('/api/send', { sid: s, text: x }); const e = E('div', 'u wait', x); e.prepend(E('small', '', 'inviato')); wait.push({ x: x.split(/\s+/).join(' '), e, t: Date.now() }); $('f').append(e); grp = null; $('t').value = ''; grow(); down(); say('');
  } catch (e) { say(e.net ? 'Non so se è arrivato: controlla prima di rimandarlo' : e.message) }
  busy = false; poll();
};
$('stop').onclick = async () => { $('stop').disabled = true; try { await api('/api/stop', { sid }) } catch (e) { say(e.message) } $('stop').disabled = false; poll() };

// avvisi: il permesso si chiede solo toccando la campanella
const okPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; let sw;
const salva = () => new Promise((ok, no) => { const r = indexedDB.open('root', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('k', 'readwrite'); t.objectStore('k').put(K, 'chiave'); t.oncomplete = () => { r.result.close(); ok() }; t.onerror = () => no(t.error) } });
const bell = on => $('avv').setAttribute('aria-pressed', on);
async function iscrivi() {
  await salva(); await navigator.serviceWorker.ready; const { k } = await api('/api/avvisi'), b = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); let s = await sw.pushManager.getSubscription();
  if (s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) != String(b)) { await s.unsubscribe(); s = null }
  s = s || await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b }); await api('/api/avvisi', { url: s.endpoint, on: true, p: s.toJSON().keys.p256dh, a: s.toJSON().keys.auth });
}
// l'app Android (UA RootApp) accende la VPN da sola; in Chrome si offre di installarla e le si passa la chiave
const inApp = navigator.userAgent.includes('RootApp/'), android = /Android/.test(navigator.userAgent), lega = () => `intent://apri/${encodeURIComponent(K)}#Intent;scheme=rootapp;package=it.doterhub.root;end`;
const versione = +(navigator.userAgent.match(/RootApp\/(\d+)/) || [])[1];
function nuova() {
  if (inApp) { const v = S?.apk || 0; $('nuova').hidden = !(v > versione) || localStorage.nuova == 'v' + v; $('nuova').querySelector('p').textContent = 'C\'è una versione nuova dell\'app.'; $('nuova').querySelector('a').textContent = 'Scarica e installa'; $('lega').hidden = true; return }
  $('nuova').hidden = !android || localStorage.nuova == '0'; $('lega').href = lega() }
$('lega').onclick = () => { localStorage.app = '1' }; $('nuova').querySelector('button').onclick = () => { localStorage.nuova = inApp ? 'v' + S?.apk : '0'; nuova() };
function apri(si) { if (!si || inApp || localStorage.app != '1') return $('apri')?.remove(); if (!$('apri')) { const a = E('a', '', 'Apri l\'app Root'); a.id = 'apri'; a.href = lega(); $('f').append(a); down() } }
async function avvisi() {
  nuova(); if (inApp && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { }); if (inApp || !okPush) return; $('avv').hidden = false;
  try { sw = await navigator.serviceWorker.register('/sw.js'); if (localStorage.avvisi == '1' && Notification.permission == 'granted') { await iscrivi(); bell(true) } } catch (e) { say('Avvisi: ' + e.message) }
}
$('avv').onclick = async () => {
  $('avv').disabled = true;
  try {
    if (localStorage.avvisi == '1' && $('avv').getAttribute('aria-pressed') == 'true') { const s = await sw.pushManager.getSubscription(); if (s) { await api('/api/avvisi', { url: s.endpoint, on: false }); await s.unsubscribe() } localStorage.avvisi = '0'; bell(false) }
    else if (await Notification.requestPermission() != 'granted') say('Il telefono blocca gli avvisi: accendili nelle impostazioni di Chrome per questa app');
    else { await iscrivi(); localStorage.avvisi = '1'; bell(true) }
  } catch (e) { say(e.name == 'AbortError' ? 'Il browser non riesce a registrarsi per gli avvisi. In Brave vanno accesi i servizi push di Google' : e.message) }
  $('avv').disabled = false;
};
function start() { $('in').hidden = true; $('app').hidden = false; grow(); poll(); avvisi() }
K ? start() : login();
