// Wspólne konto i zapis gier w chmurze (Firebase) dla całej strony.
// Gra udostępnia window.KONTO_GRA = {id, get, set, isEmpty, summary}; strona bez gry pokazuje tylko przycisk logowania.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyC2f1SPEJRSyPIoyTdkHLnugFsLRHSW8Qc",
  authDomain: "gry-dla-julii.firebaseapp.com",
  projectId: "gry-dla-julii",
  storageBucket: "gry-dla-julii.firebasestorage.app",
  messagingSenderId: "565764032239",
  appId: "1:565764032239:web:6ec19187eb48560c7bfd1a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const G = window.KONTO_GRA || null;
const MAX = 900000; // Firestore przyjmuje dokument do 1 MiB

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
let DEV = ls.get('konto_dev');
if (!DEV) { DEV = Math.random().toString(36).slice(2, 10); ls.set('konto_dev', DEV); }

/* ---------- wygląd ---------- */
const css = document.createElement('style');
css.textContent = `
#konto{position:absolute;top:calc(8px + env(safe-area-inset-top,0px));right:8px;z-index:50;font:700 13px/1 Nunito,system-ui,sans-serif}
#konto>button{display:flex;align-items:center;gap:6px;border:0;border-radius:20px;padding:8px 12px;background:rgba(30,24,18,.82);color:#fff;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25);font:inherit;max-width:60vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#konto>button:focus-visible{outline:3px solid #ffcc4d;outline-offset:2px}
#konto.inline{position:relative;top:auto;right:auto}
#konto.inline>button{padding:6px 10px;font-size:12px;background:#26190a;box-shadow:0 2px 0 #0002}
#konto .menu{position:absolute;right:0;top:calc(100% + 6px);width:min(290px,86vw);background:#fffaf1;color:#2b2118;border-radius:14px;padding:12px;box-shadow:0 8px 24px rgba(0,0,0,.3);font-weight:600;line-height:1.4;display:none}
#konto .menu.show{display:block}
#konto .menu p{margin:0 0 10px;font-size:13px}
#konto .menu button{border:0;border-radius:10px;padding:9px 12px;font:800 13px Nunito,system-ui,sans-serif;cursor:pointer;background:#e6d6b8;color:#2b2118}
#konto .menu button.pri{background:#4285f4;color:#fff}
#kontoModal{position:fixed;inset:0;background:rgba(20,14,8,.6);z-index:60;display:flex;align-items:center;justify-content:center;padding:16px}
#kontoModal>div{background:#fffaf1;color:#2b2118;border-radius:18px;padding:18px;max-width:400px;width:100%;font:600 15px/1.45 Nunito,system-ui,sans-serif}
#kontoModal h2{font:700 20px/1.2 Nunito,system-ui,sans-serif;margin:0 0 8px}
#kontoModal .opt{display:block;width:100%;text-align:left;border:2px solid #e6d6b8;background:#fff;border-radius:12px;padding:10px 12px;margin:8px 0;cursor:pointer;font:600 14px/1.35 Nunito,system-ui,sans-serif;color:#2b2118}
#kontoModal .opt b{display:block;font-size:15px}
#kontoToast{position:fixed;left:50%;top:calc(52px + env(safe-area-inset-top,0px));transform:translateX(-50%);background:#2b2118;color:#fff;padding:9px 14px;border-radius:12px;font:700 13px Nunito,system-ui,sans-serif;z-index:55;opacity:0;transition:opacity .25s;pointer-events:none;max-width:90vw;text-align:center}
#kontoToast.show{opacity:1}`;
document.head.appendChild(css);
const box = document.createElement('div');
box.id = 'konto';
box.innerHTML = '<button type="button" id="kontoBtn">☁️ Zaloguj</button><div class="menu" id="kontoMenu"></div>';
const slot = document.getElementById('kontoSlot');
if (slot) { box.classList.add('inline'); slot.appendChild(box); } else document.body.appendChild(box);
const toastEl = document.createElement('div');
toastEl.id = 'kontoToast';
document.body.appendChild(toastEl);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tt;
function toast(m) { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('show'), 2600); }

let user = null, state = 'out', errText = '';
const LABEL = { out: '☁️ Zaloguj', sync: '☁️ Zapisuję…', ok: '☁️ Zapisano', big: '⚠️ Za duży zapis', err: '⚠️ Błąd zapisu', in: '☁️ Zalogowano' };
function setState(s, e) { state = s; if (e) errText = e; $('kontoBtn').textContent = LABEL[s] || LABEL.in; renderMenu(); }
function renderMenu() {
  const m = $('kontoMenu');
  if (!user) {
    m.innerHTML = `<p>Zaloguj się kontem Google, a gry będą się same zapisywać i wczytywać na każdym urządzeniu, na którym się zalogujesz.</p><button class="pri" data-k="login">Zaloguj przez Google</button>`;
  } else {
    const st = state === 'big' ? 'Za dużo danych do zapisania w chmurze (np. bardzo dużo zdjęć). Gra zapisuje się tylko na tym urządzeniu.'
      : state === 'err' ? 'Nie udało się zapisać w chmurze: ' + esc(errText) + '. Gra zapisuje się na tym urządzeniu i spróbuje ponownie.'
      : G ? 'Ta gra zapisuje się sama w chmurze.' : 'Gry na tej stronie zapisują się same w chmurze.';
    m.innerHTML = `<p>Zalogowano jako <b>${esc(user.email || user.displayName || 'gracz')}</b>.</p><p>${st}</p><button data-k="logout">Wyloguj</button>`;
  }
}
$('kontoBtn').addEventListener('click', e => {
  e.stopPropagation();
  if (!user) return login();
  $('kontoMenu').classList.toggle('show');
});
$('kontoMenu').addEventListener('click', e => {
  e.stopPropagation();
  const k = e.target.closest('button')?.dataset.k;
  if (k === 'login') login();
  if (k === 'logout') { flush(); signOut(auth); $('kontoMenu').classList.remove('show'); toast('Wylogowano. Gra zapisuje się teraz tylko na tym urządzeniu.'); }
});
document.addEventListener('click', () => $('kontoMenu').classList.remove('show'));

async function login() {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) {
    const c = e && e.code || '';
    if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
    if (c === 'auth/popup-blocked') return toast('Przeglądarka zablokowała okno logowania. Zezwól na wyskakujące okna i spróbuj ponownie.');
    if (c === 'auth/unauthorized-domain') return toast('Ta strona nie jest dodana w Firebase (Authorized domains).');
    toast('Logowanie nie powiodło się. Otwórz stronę w Safari lub Chrome (nie w Messengerze) i spróbuj ponownie.');
  }
}

function choose(cloud, local) {
  return new Promise(res => {
    const m = document.createElement('div');
    m.id = 'kontoModal';
    m.innerHTML = `<div><h2>Który zapis zachować?</h2><p>Na Twoim koncie jest już zapis tej gry, a na tym urządzeniu jest inny.</p>
      <button class="opt" data-c="cloud"><b>☁️ Zapis z konta</b>${esc(cloud)}</button>
      <button class="opt" data-c="local"><b>📱 Zapis z tego urządzenia</b>${esc(local)}</button>
      <p style="font-size:13px;opacity:.75;margin:6px 0 0">Drugi zapis zostanie zastąpiony.</p></div>`;
    m.addEventListener('click', e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c) { m.remove(); res(c); } });
    document.body.appendChild(m);
  });
}

/* ---------- synchronizacja ---------- */
const enabled = !!(G && G.id && typeof G.get === 'function' && typeof G.set === 'function');
const UPD = enabled ? 'konto_upd_' + G.id : '', SYN = enabled ? 'konto_sync_' + G.id : '';
const localUpd = () => +ls.get(UPD) || 0;
const cur = () => { try { return JSON.stringify(G.get()); } catch (e) { return null; } };
let lastJson = enabled ? cur() : null, ready = false, unsub = null, timer = null, busy = false;
const ref = () => doc(db, 'gracze', user.uid, 'gry', G.id);
const summary = d => { try { return G.summary ? G.summary(d) : ''; } catch (e) { return ''; } };

function apply(r) {
  let d; try { d = JSON.parse(r.data); } catch (e) { return false; }
  try { G.set(d); } catch (e) { return false; }
  lastJson = cur(); ls.set(UPD, String(r.updated || Date.now()));
  return true;
}
async function upload() {
  if (!user || !ready && !busy) return;
  const j = cur(); if (j == null) return;
  if (j.length > MAX) { setState('big'); return; }
  setState('sync');
  try {
    await setDoc(ref(), { data: j, updated: localUpd() || Date.now(), dev: DEV });
    if (state === 'sync') setState('ok');
  } catch (e) { setState('err', e && e.code || 'brak połączenia'); }
}
function schedule() { clearTimeout(timer); timer = setTimeout(upload, 2000); }
function flush() { if (timer) { clearTimeout(timer); timer = null; upload(); } }

async function firstSync() {
  busy = true; setState('sync');
  try {
    const snap = await getDoc(ref());
    const j = cur();
    if (!snap.exists()) { await upload(); }
    else {
      const r = snap.data();
      if (ls.get(SYN) === user.uid) {
        if ((r.updated || 0) > localUpd()) apply(r); else if (r.data !== j) await upload();
      } else if (r.data === j) {
      } else {
        let d = null; try { d = JSON.parse(r.data); } catch (e) {}
        const localEmpty = G.isEmpty ? G.isEmpty(G.get()) : false;
        if (localEmpty || !d) { if (d) apply(r); else await upload(); }
        else if ((await choose(summary(d), summary(G.get()))) === 'cloud') apply(r);
        else { ls.set(UPD, String(Date.now())); await upload(); }
      }
    }
    ls.set(SYN, user.uid);
    lastJson = cur();
    if (state === 'sync') setState('ok');
  } catch (e) { setState('err', e && e.code || 'brak połączenia'); }
  busy = false; ready = true;
}

onAuthStateChanged(auth, async u => {
  user = u; ready = false;
  if (unsub) { unsub(); unsub = null; }
  if (!u) { setState('out'); return; }
  setState(enabled ? 'sync' : 'in');
  if (!enabled) return;
  await firstSync();
  if (user !== u) return;
  unsub = onSnapshot(ref(), snap => {
    if (!snap.exists() || snap.metadata.hasPendingWrites) return;
    const r = snap.data();
    if (r.dev === DEV || (r.updated || 0) <= localUpd() || r.data === cur()) return;
    if (apply(r)) toast('Wczytano zmiany z innego urządzenia ☁️');
  }, () => {});
});

if (enabled) {
  // Wykrywa zmiany w grze (także bez logowania), żeby wiedzieć, który zapis jest nowszy.
  setInterval(() => {
    const j = cur();
    if (j == null || j === lastJson) return;
    lastJson = j; ls.set(UPD, String(Date.now()));
    if (user && ready) schedule();
  }, 2000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
}
window.Konto = { login, logout: () => signOut(auth), get user() { return user; } };
