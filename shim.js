/* خزانة (Khizana) — GitHub Pages runtime: Firebase (Auth + Firestore) + Web Speech.
   Provides window.claude.use(name) with the same interface the app uses on claude.ai. */
(function () {
  const CFG = window.QURUSH_FIREBASE;
  const ready = !!(CFG && CFG.apiKey && !/YOUR_/.test(CFG.apiKey) && window.firebase);
  const VER = (document.currentScript && (document.currentScript.src.split('v=')[1] || '')) || '';
  const DBG = /[?&]debug\b/.test(location.search);
  function diag(msg) {
    try { console.warn('khizana:', msg); } catch (e) {}
    if (!DBG) return;
    let d = document.getElementById('qdiag');
    if (!d) { d = document.createElement('div'); d.id = 'qdiag'; d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#300;color:#fff;font:12px/1.5 monospace;direction:ltr;padding:8px 10px;border-radius:10px;white-space:pre-wrap'; (document.body || document.documentElement).appendChild(d); }
    d.textContent = 'qurush ' + VER + ' — ' + msg;
  }
  if (!ready) {
    const why = !window.firebase ? 'firebase SDK not loaded' : 'firebase-config missing';
    window.claude = { use: async () => null }; window.QFB = null;
    document.addEventListener('DOMContentLoaded', () => diag(why)); return;
  }

  firebase.initializeApp(CFG);
  const auth = firebase.auth();
  // Speed: on iOS the SDK loads a Google sign-in iframe on every launch before it reports the user.
  // Only needed when signing in, so skip it when this device already has a session.
  let KM = null; try { KM = JSON.parse(localStorage.getItem('khz-mem') || 'null'); } catch (e) {}
  const RES = auth._delegate && auth._delegate._popupRedirectResolver;
  let hadS = false; try { hadS = !!localStorage.getItem('qurush-session'); } catch (e) {}
  if (RES && hadS) { try { Object.defineProperty(RES, '_shouldInitProactively', { value: false, configurable: true }); } catch (e) {} }
  const fs = firebase.firestore();
  if (window.QURUSH_EMU) { auth.useEmulator('http://localhost:9099'); fs.useEmulator('localhost', 8080); }
  try { fs.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) {}
  const HH = fs.doc('cfg/household');

  /* ---------- login / gate screens ---------- */
  const css = `
  #qgate{position:fixed;inset:0;bottom:calc(0px - var(--vgap,0px));z-index:50;background:#111111;color:#f6f4f1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:28px;gap:10px;font-family:"Almarai",Tahoma,sans-serif}
  #qgate img{width:96px;height:96px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.3);margin-bottom:8px}
  #qgate h1{margin:0;font-size:28px}#qgate p{margin:0 0 18px;opacity:.85;max-width:320px;line-height:1.7;font-size:15px}
  #qgate button{display:flex;align-items:center;gap:10px;border:0;border-radius:99px;background:#fff;color:#1f1f1f;font:inherit;font-weight:700;font-size:16px;padding:13px 24px;cursor:pointer}
  #qgate button.alt{background:none;color:#f1fbfa;border:1.5px solid rgba(255,255,255,.4);font-weight:400;font-size:14px;padding:9px 18px;margin-top:6px}
  #qgate .em{direction:ltr;background:rgba(255,255,255,.12);border-radius:10px;padding:4px 10px;font-size:14px}
  #qgate[hidden]{display:none}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const gate = document.createElement('div'); gate.id = 'qgate'; gate.hidden = true;
  const G_ICON = '<svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z"/></svg>';
  function showGate(html) { if (window.hideSplash) window.hideSplash(); gate.innerHTML = html; gate.hidden = false; if (!gate.isConnected) document.body.appendChild(gate); }
  function hideGate() { gate.hidden = true; }
  function loginScreen() {
    try { if (RES) { delete RES._shouldInitProactively; RES._initialize(auth._delegate).catch(() => {}); } } catch (e) {}
    showGate(`<img src="qurush.png" alt=""><h1>خِزَانَة</h1><p>مصروف البيت في مكان واحد. ادخل بحساب Google علشان تبدأ.</p><button id="qIn">${G_ICON} الدخول بحساب Google</button>`);
    document.getElementById('qIn').onclick = async () => {
      const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      await persistP;
      try { await auth.signInWithPopup(p); } catch (e) { if (/popup|cancel/i.test(e.code || '')) { try { try { sessionStorage.setItem('khz-redir', '1'); } catch (_) {} await auth.signInWithRedirect(p); } catch (_) {} } }
    };
  }
  function blockedScreen(email) {
    showGate(`<img src="qurush.png" alt=""><h1>مستني الإذن</h1><p>الحساب ده لسه مش مضاف في البيت. ابعت الإيميل ده لصاحب البيت علشان يضيفك من «أفراد المنزل»:</p><span class="em">${email}</span><button id="qRe" style="margin-top:16px">جرّب تاني</button><button id="qOut" class="alt">الدخول بحساب تاني</button>`);
    document.getElementById('qRe').onclick = () => location.reload();
    document.getElementById('qOut').onclick = () => QFB.signOut() || auth.signOut().then(() => location.reload());
  }

  /* ---------- wait for an authorised member ---------- */
  let resolveSession; const session = new Promise(r => (resolveSession = r));
  let started = false, authFired = false, stage = 'auth init';
  setTimeout(() => { if (!started) diag(authFired ? 'stuck at: ' + stage : 'auth state never fired (' + (navigator.onLine ? 'online' : 'offline') + ')'); }, 9000);
  // watchdog: if sign-in hangs (slow network / iOS), reload once, then offer a friendly retry
  setTimeout(() => {
    if (started || (authFired && !gate.hidden)) return;
    let n = 0; try { n = +sessionStorage.getItem('khz-retry') || 0; sessionStorage.setItem('khz-retry', n + 1); } catch (e) {}
    if (n < 1 && navigator.onLine) { location.reload(); return; }
    showGate(`<img src="qurush.png" alt=""><h1>خِزَانَة</h1><p>${navigator.onLine ? 'الاتصال بطيء شوية. جرّب تاني.' : 'مفيش إنترنت دلوقتي. اتأكد من الاتصال وجرّب تاني.'}</p><button id="qRe">جرّب تاني</button>`);
    document.getElementById('qRe').onclick = () => location.reload();
  }, 15000);
  window.addEventListener('error', e => { if (!started) diag('error: ' + e.message); });
  const persistP = auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(e => diag('persistence: ' + (e.code || e.message)));
  const MODE = (navigator.standalone || matchMedia('(display-mode: standalone)').matches) ? 'app' : 'browser';
  // only resolve a redirect sign-in when one was actually started (avoids a slow auth iframe on every launch)
  let redir = false; try { redir = sessionStorage.getItem('khz-redir') === '1'; sessionStorage.removeItem('khz-redir'); } catch (e) {}
  if (redir) auth.getRedirectResult().catch(e => { if (e && e.code) diag('redirect: ' + e.code); });
  auth.onAuthStateChanged(async (u) => {
    authFired = true;
    if (!u) {
      if (!started) {
        loginScreen();
        let had = null; try { had = JSON.parse(localStorage.getItem('qurush-session') || 'null'); } catch (e) {}
        if (had) diag('session lost: last login ' + new Date(had.t).toLocaleString('en-GB') + ' (' + had.m + '), now ' + MODE);
      } else location.reload();
      return;
    }
    try { localStorage.setItem('qurush-session', JSON.stringify({ t: Date.now(), m: MODE })); } catch (e) {}
    if (started) return;
    const email = (u.email || '').toLowerCase();
    const go = (isOwner) => { if (started) return; started = true; try { sessionStorage.removeItem('khz-retry'); } catch (e) {} hideGate(); const dd = document.getElementById('qdiag'); if (dd) dd.remove(); resolveSession({ u, isOwner, email }); };
    // known member on this device: open right away, verify in the background
    if (KM && KM.uid === u.uid) go(!!KM.owner);
    let isOwner = false; stage = 'reading household';
    try {
      const d = await HH.get();
      if (!d.exists) {
        await HH.set({ owner: u.uid, allow: [email], house: 'بيتنا', cur: 'OMR', startDay: 1 });
        isOwner = true;
      } else isOwner = d.data().owner === u.uid;
    } catch (e) {
      if (e && e.code === 'unavailable' && KM && KM.uid === u.uid) return; // offline: keep cached access
      if (e && e.code && e.code !== 'permission-denied') diag('household: ' + e.code + ' ' + (e.message || '').slice(0, 120));
      try { localStorage.removeItem('khz-mem'); } catch (_) {}
      if (started) { location.reload(); return; }
      blockedScreen(email); return; // permission denied = not invited
    }
    try { localStorage.setItem('khz-mem', JSON.stringify({ uid: u.uid, owner: isOwner })); } catch (e) {}
    if (started && KM && !!KM.owner !== isOwner) { location.reload(); return; }
    go(isOwner);
    stage = 'member doc';
    (async () => { try {
      const m = fs.doc('members/' + u.uid), md = await m.get();
      if (!md.exists) await m.set({ name: (u.displayName || '').split(' ')[0] || 'فرد', email });
      else if (!md.data().email) await m.set({ email }, { merge: true });
    } catch (e) {} })();
  });

  /* ---------- user API ---------- */
  const userApi = {
    id: async () => (await session).u.uid,
    isOwner: async () => (await session).isOwner,
    me: async () => { const { u } = await session; return { name: u.displayName || '', email: u.email || '' }; },
    profiles: async (ids) => {
      const out = {};
      await Promise.all(ids.map(async id => { try { const d = await fs.doc('members/' + id).get(); if (d.exists) out[id] = { name: d.data().name || '' }; } catch (e) {} }));
      return out;
    },
  };

  /* ---------- dictation (Web Speech API) ---------- */
  function makeDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    let rec = null, on = false; const cb = { f: () => {}, p: () => {}, s: () => {} };
    const api = {
      onFinal: f => (cb.f = f), onPartial: f => (cb.p = f), onState: f => (cb.s = f),
      active: () => on,
      start: (o) => new Promise((res, rej) => {
        rec = new SR(); rec.lang = (o && o.language) === 'ar' ? 'ar-OM' : (navigator.language || 'ar');
        rec.interimResults = true; rec.continuous = true;
        rec.onresult = e => { let fin = '', part = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t + ' '; else part += t; } if (fin) cb.f({ text: fin }); cb.p({ text: part }); };
        rec.onerror = ev => { const c = ev.error === 'not-allowed' ? 'not_granted' : 'unavailable'; if (!on) rej(Object.assign(new Error(ev.error), { code: c })); };
        rec.onstart = () => { on = true; cb.s({ state: 'listening' }); res(); };
        rec.onend = () => { on = false; cb.s({ state: 'idle' }); };
        try { rec.start(); } catch (e) { rej(Object.assign(e, { code: 'unavailable' })); }
      }),
      stop: async () => { if (rec) rec.stop(); },
    };
    return api;
  }

  /* ---------- household invites (owner) ---------- */
  window.QFB = {
    url: location.origin + location.pathname,
    emails: async () => { const d = await HH.get(); return (d.exists && d.data().allow) || []; },
    watch: (fn) => session.then(() => HH.onSnapshot(d => fn((d.exists && d.data().allow) || [], d.exists && d.data().owner), () => {})),
    add: async (email) => { email = String(email || '').trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('bad'); await HH.update({ allow: firebase.firestore.FieldValue.arrayUnion(email) }); },
    remove: async (email) => { await HH.update({ allow: firebase.firestore.FieldValue.arrayRemove(email) }); },
    signOut: () => { try { localStorage.removeItem('qurush-session'); localStorage.removeItem('khz-mem'); } catch (e) {} return auth.signOut().then(() => location.reload()); },
  };

  window.claude = {
    use: async (name) => {
      if (name === 'db') { await session; return fs; }
      if (name === 'user') { await session; return userApi; }
      if (name === 'dictation') return makeDictation();
      if (name === 'sample') { await session; return window.QAI || null; } // Gemini via Firebase AI Logic
      return null;
    },
  };
})();
