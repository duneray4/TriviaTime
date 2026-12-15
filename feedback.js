/* TriviaTime secret feedback (website only).
 * A faint magnifying glass sits in the bottom corner. Tapping it shows a riddle; the right answer opens an anonymous feedback form.
 * Stored in Firebase at feedback/{push id} = {t: text, r: stars 0-5, d: 'YYYY-MM-DD'}. No name, avatar, room or device id is saved.
 * Nobody can read feedback from the site (database rules); the owner reads it in the Firebase console. */
(function () {
  'use strict';
  const cfg = window.TT_FIREBASE;
  if (!cfg) return;
  const RIDDLES = [ // [riddle, accepted answers, hint]
    ['The more of me you take, the more you leave behind. What am I?', ['footsteps', 'steps', 'footprints', 'foot steps', 'foot prints'], 'Think about walking on a sandy beach.'],
    ['What has keys but can’t open a single lock?', ['piano', 'keyboard', 'a piano', 'a keyboard'], 'It makes music, or you type on it.'],
    ['What gets wetter the more it dries?', ['towel', 'a towel'], 'You grab one after a shower.'],
    ['What has hands but can’t clap?', ['clock', 'watch', 'a clock', 'a watch'], 'Tick tock.'],
    ['What has to be broken before you can use it?', ['egg', 'an egg', 'eggs'], 'Breakfast, sunny side up.'],
    ['I’m tall when I’m young and short when I’m old. What am I?', ['candle', 'a candle'], 'Birthday cakes have them.'],
    ['What has a neck but no head?', ['bottle', 'a bottle'], 'You might find a message in one.'],
    ['What can you catch but not throw?', ['cold', 'a cold', 'the flu', 'flu'], 'Achoo!'],
    ['What has one eye but can’t see?', ['needle', 'a needle'], 'Used for sewing.'],
    ['What goes up but never comes down?', ['age', 'your age', 'my age'], 'It goes up by one on your birthday.']
  ];
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim().replace(/^(a|an|the|my|your) /, '');

  let dbP = null;
  function loadScript(src) { return new Promise((res, rej) => { const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(e); }); }
  function db() {
    if (dbP) return dbP;
    dbP = (async () => {
      const V = cfg.sdkBase || 'https://www.gstatic.com/firebasejs/10.14.1/';
      if (!window.firebase?.app) await loadScript(V + 'firebase-app-compat.js');
      if (!window.firebase?.database) await loadScript(V + 'firebase-database-compat.js');
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg), d = app.database();
      if (cfg.emulator && !d._ttEmu) { try { d.useEmulator(cfg.emulator[0], cfg.emulator[1]); } catch { } d._ttEmu = 1; }
      return d;
    })().catch(e => { dbP = null; throw e; });
    return dbP;
  }

  const css = `.ttfb-k{position:fixed;left:8px;bottom:8px;z-index:50;width:34px;height:34px;border:0;border-radius:50%;background:transparent;font-size:18px;opacity:.28;cursor:pointer;padding:0;line-height:34px}
.ttfb-k:hover,.ttfb-k:focus{opacity:.7}
body.tt-live .ttfb-k{display:none}
.ttfb{position:fixed;inset:0;z-index:10001;background:#1b1740;color:#fff;display:flex;align-items:center;justify-content:center;padding:20px;font:16px/1.5 system-ui,sans-serif}
.ttfb main{width:min(440px,100%);display:flex;flex-direction:column;gap:12px}
.ttfb h2{margin:0;font-size:24px}.ttfb p{margin:0}.ttfb .m{opacity:.7;font-size:14px}
.ttfb input,.ttfb textarea{font:inherit;padding:12px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;width:100%;box-sizing:border-box}
.ttfb textarea{min-height:140px;resize:vertical}
.ttfb button{font:inherit;font-weight:700;min-height:48px;border-radius:12px;border:0;padding:10px 16px;cursor:pointer;background:#ffcf33;color:#1b1740}
.ttfb button.g{background:rgba(255,255,255,.12);color:#fff}
.ttfb .row{display:flex;gap:10px;flex-wrap:wrap}.ttfb .row>*{flex:1}
.ttfb .stars{display:flex;gap:6px}.ttfb .stars button{flex:none;width:48px;background:rgba(255,255,255,.1);font-size:22px;padding:0}.ttfb .stars button.on{background:#ffcf33}
.ttfb .hint{align-self:center;min-height:40px;font-size:14px}.ttfb .hintp{text-align:center;color:#ffcf33}
.ttfb .shake{animation:ttfbS .35s}@keyframes ttfbS{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`;

  function mountKey() {
    if (document.querySelector('.ttfb-k')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const k = document.createElement('button'); k.type = 'button'; k.className = 'ttfb-k'; k.textContent = '\u{1F50D}'; k.setAttribute('aria-label', 'A secret');
    k.onclick = openRiddle; document.body.appendChild(k);
  }
  function shell(html) {
    document.querySelector('.ttfb')?.remove();
    const w = document.createElement('div'); w.className = 'ttfb'; w.setAttribute('role', 'dialog'); w.innerHTML = `<main>${html}</main>`;
    ['click', 'submit', 'keydown'].forEach(ev => w.addEventListener(ev, e => e.stopPropagation()));
    document.body.appendChild(w); return w;
  }
  function openRiddle() {
    if (sessionStorage.getItem('ttfb_ok')) return openForm();
    const [RIDDLE, ANSWERS, HINT] = RIDDLES[Math.random() * RIDDLES.length | 0];
    const w = shell(`<h2>\u{1F50D} You found something…</h2><p>Only those who solve this riddle may pass:</p><p><b>${RIDDLE}</b></p>
<form><input name="a" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Your answer" required></form>
<div class="row"><button type="button" class="g" data-fbx>Never mind</button><button type="button" data-fbgo>Answer</button></div>
<button type="button" class="g hint" data-fbhint aria-label="Show a hint">\u{1F50D} Need a clue?</button><p class="m" data-fbmsg></p>`);
    const inp = w.querySelector('input'), msg = w.querySelector('[data-fbmsg]');
    const go = () => {
      if (ANSWERS.includes(norm(inp.value)) || ANSWERS.map(norm).includes(norm(inp.value))) { try { sessionStorage.setItem('ttfb_ok', '1'); } catch { } openForm(); return; }
      inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
      msg.textContent = 'Not quite. Try again.';
    };
    w.querySelector('form').onsubmit = e => { e.preventDefault(); go(); };
    w.querySelector('[data-fbgo]').onclick = go;
    w.querySelector('[data-fbhint]').onclick = e => { e.currentTarget.outerHTML = `<p class="hintp">\u{1F50D} Clue: ${HINT}</p>`; };
    w.querySelector('[data-fbx]').onclick = () => w.remove();
    inp.focus();
  }
  function openForm() {
    let stars = 0;
    const w = shell(`<h2>\u{1F92B} The secret suggestion box</h2><p>Tell us what you think of TriviaTime: what you love, what bugs you, what to add.</p>
<p class="m">This is anonymous. No name, avatar or game info is sent with it.</p>
<div class="stars" aria-label="Rating">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-fbs="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">☆</button>`).join('')}</div>
<textarea maxlength="1000" placeholder="Your thoughts…"></textarea>
<div class="row"><button type="button" class="g" data-fbx>Close</button><button type="button" data-fbsend>Send secretly</button></div><p class="m" data-fbmsg></p>`);
    const ta = w.querySelector('textarea'), msg = w.querySelector('[data-fbmsg]'), send = w.querySelector('[data-fbsend]');
    w.querySelectorAll('[data-fbs]').forEach(b => b.onclick = () => { stars = +b.dataset.fbs; w.querySelectorAll('[data-fbs]').forEach(x => { const on = +x.dataset.fbs <= stars; x.classList.toggle('on', on); x.textContent = on ? '★' : '☆'; }); });
    w.querySelector('[data-fbx]').onclick = () => w.remove();
    send.onclick = async () => {
      const t = ta.value.trim().slice(0, 1000);
      if (!t && !stars) { msg.textContent = 'Write something or pick some stars first.'; return; }
      const last = +(localStorage.getItem('ttfb_last') || 0);
      if (Date.now() - last < 60000) { msg.textContent = 'Thanks! Give it a minute before sending more.'; return; }
      send.disabled = true; msg.textContent = 'Sending…';
      try {
        const d = await db(), now = new Date();
        await d.ref('feedback').push({ t: t || '(stars only)', r: stars, d: now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') });
        try { localStorage.setItem('ttfb_last', String(Date.now())); } catch { }
        w.querySelector('main').innerHTML = `<h2>\u{1F92B} Sent!</h2><p>Your secret is safe. Thanks for helping make TriviaTime better.</p><button type="button" data-fbx>Close</button>`;
        w.querySelector('[data-fbx]').onclick = () => w.remove();
      } catch (e) { send.disabled = false; msg.textContent = 'Couldn’t send right now. Try again in a bit.'; console.warn('[TT] feedback', e); }
    };
    ta.focus();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', mountKey); else mountKey();
})();
