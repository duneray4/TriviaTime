// TriviaTime themed backgrounds.
// window.TT_THEMES = [{id, label, swatch}]; window.TT_setTheme(id, {save}) applies one (save:false = don't remember it,
// e.g. when a live host's pick is shown on a player's phone); window.TT_restoreTheme() goes back to the player's own pick.
(function(){
  const KEY = 'tt_theme';
  const get = () => { try { return localStorage.getItem(KEY) || 'show'; } catch (e) { return 'show'; } };
  const put = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const svg = (vb, body, par = 'xMidYMid slice', cls = '') => `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="${par}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

  /* ---- movie night: velvet curtains, gold valance, screen glow, seat rows ---- */
  const fold = (x, w, h) => { let p = ''; for (let i = 0; i < 6; i++) { const fx = x + i * w / 6; p += `<path d="M${fx} 0h${w/6}v${h}q-${w/12} 14-${w/6} 0z" fill="url(#cv${i % 2})"/>`; } return p; };
  const movie = `
    <div class="tt-glow" style="background:radial-gradient(60% 45% at 50% 30%,#fff3d433,transparent 70%)"></div>
    ${svg('0 0 240 1000', `<defs><linearGradient id="cv0" x1="0" x2="1"><stop offset="0" stop-color="#5e0f1c"/><stop offset=".5" stop-color="#b3213a"/><stop offset="1" stop-color="#5e0f1c"/></linearGradient><linearGradient id="cv1" x1="0" x2="1"><stop offset="0" stop-color="#4a0a16"/><stop offset=".5" stop-color="#9a1a31"/><stop offset="1" stop-color="#4a0a16"/></linearGradient></defs>${fold(0, 240, 1000)}<path d="M240 0v1000" stroke="#2a050c" stroke-width="6"/>`, 'none', 'tt-l')}
    ${svg('0 0 240 1000', `<defs><linearGradient id="cw0" x1="0" x2="1"><stop offset="0" stop-color="#5e0f1c"/><stop offset=".5" stop-color="#b3213a"/><stop offset="1" stop-color="#5e0f1c"/></linearGradient><linearGradient id="cw1" x1="0" x2="1"><stop offset="0" stop-color="#4a0a16"/><stop offset=".5" stop-color="#9a1a31"/><stop offset="1" stop-color="#4a0a16"/></linearGradient></defs>${fold(0, 240, 1000).replace(/#cv/g, '#cw')}<path d="M0 0v1000" stroke="#2a050c" stroke-width="6"/>`, 'none', 'tt-r')}
    ${svg('0 0 1200 90', `<path d="M0 0h1200v52q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0q-50 30-100 0z" fill="#8a1528"/><path d="M0 46q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0q50 30 100 0" fill="none" stroke="#e8b04a" stroke-width="6"/><rect width="1200" height="12" fill="#e8b04a"/>`, 'none', 'tt-top')}
    ${svg('0 0 1200 220', (() => { let s = '<rect y="150" width="1200" height="70" fill="#12060a"/>'; for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const x = i * 78 + (r ? 39 : 0) - 20, y = 60 + r * 70; s += `<rect x="${x}" y="${y}" width="64" height="${110 - r * 20}" rx="22" fill="${r ? '#1d0a10' : '#2a0e16'}"/><rect x="${x + 6}" y="${y + 6}" width="52" height="16" rx="8" fill="#ffffff0d"/>`; } return s; })(), 'xMidYMax slice', 'tt-bot')}`;

  /* ---- trivia bar: string lights, brick wall, chalkboard sign, bar counter ---- */
  const bulbsLine = (() => { let s = '<path d="M0 30Q300 110 600 40T1200 40" fill="none" stroke="#2b1a10" stroke-width="3"/>'; const cols = ['#ffd27a', '#ff8a5b', '#ffe9b0', '#ffb347']; for (let i = 0; i <= 24; i++) { const t = i / 24, x = t * 1200; const y = t < .5 ? 30 + (1 - Math.pow((t - .25) / .25, 2)) * 45 + 10 * (t * 2) : 40 + (1 - Math.pow((t - .75) / .25, 2)) * 35; s += `<circle class="tt-tw" style="animation-delay:${(i % 4) * .5}s" cx="${x}" cy="${y + 12}" r="9" fill="${cols[i % 4]}"/><circle cx="${x}" cy="${y + 12}" r="20" fill="${cols[i % 4]}22"/>`; } return s; })();
  const bar = `
    <div class="tt-glow" style="background:repeating-linear-gradient(0deg,#0000 0 38px,#00000033 38px 41px),repeating-linear-gradient(90deg,#0000 0 86px,#00000026 86px 89px),radial-gradient(70% 50% at 50% 25%,#7a3b22,#3a1a10 75%)"></div>
    ${svg('0 0 1200 140', bulbsLine, 'xMidYMin slice', 'tt-top')}
    ${svg('0 0 1200 260', `<rect y="80" width="1200" height="180" fill="#3b1f12"/><rect y="70" width="1200" height="26" rx="6" fill="#7a4524"/><rect y="70" width="1200" height="6" fill="#a8683a"/>${(() => { let s = ''; for (let i = 0; i < 14; i++) s += `<rect x="${i * 90}" y="96" width="2" height="164" fill="#00000040"/>`; const items = [[90, 'pint'], [240, 'bottle'], [300, 'bottle'], [470, 'glass'], [720, 'pint'], [860, 'bottle'], [1010, 'glass'], [1100, 'pint']]; for (const [x, k] of items) { if (k === 'pint') s += `<path d="M${x} 20h34l-4 52h-26z" fill="#ffb84d"/><path d="M${x} 20h34v-10q-17-8-34 0z" fill="#fff4dc"/><path d="M${x + 4} 26h6v40h-4z" fill="#fff6"/>`; else if (k === 'bottle') s += `<path d="M${x} 72v-40q0-10 8-14v-16h8v16q8 4 8 14v40z" fill="#2f6b4a"/><rect x="${x + 2}" y="40" width="20" height="16" fill="#f1e2c6"/>`; else s += `<path d="M${x} 24h30l-15 24z" fill="#ffffff30" stroke="#ffffff66"/><path d="M${x + 15} 48v20M${x + 5} 70h20" stroke="#ffffff66" stroke-width="3"/>`; } return s; })()}`, 'xMidYMax slice', 'tt-bot')}`;

  /* ---- space: stars, nebula, ringed planet, moon ---- */
  const space = `
    <div class="tt-glow" style="background:radial-gradient(45% 35% at 15% 20%,#5b2a8a55,transparent 70%),radial-gradient(40% 35% at 90% 60%,#1d5e8a55,transparent 70%),linear-gradient(#080622,#120b3a)"></div>
    ${svg('0 0 1200 900', (() => { seed = 11; let s = ''; for (let i = 0; i < 160; i++) { const x = rnd() * 1200, y = rnd() * 900, r = rnd() * 1.8 + .5; s += `<circle ${i % 5 === 0 ? `class="tt-tw" style="animation-delay:${(rnd() * 3).toFixed(2)}s"` : ''} cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(.5 + rnd() * .5).toFixed(2)}"/>`; } return s; })(), 'xMidYMid slice', 'tt-full')}
    ${svg('0 0 300 300', `<defs><linearGradient id="pl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9e6b"/><stop offset="1" stop-color="#c0396b"/></linearGradient></defs><ellipse cx="160" cy="170" rx="150" ry="34" fill="none" stroke="#ffd59e" stroke-width="10" opacity=".5" transform="rotate(-18 160 170)"/><circle cx="160" cy="170" r="90" fill="url(#pl)"/><path d="M90 140q70-20 140 10M80 185q80-15 160 8" stroke="#ffffff30" stroke-width="12" fill="none"/><path d="M160 80a90 90 0 0 1 0 180a110 90 0 0 0 0-180z" fill="#00000033"/><path d="M15 214a150 34 -18 0 0 290 -88" fill="none" stroke="#ffd59e" stroke-width="10" opacity=".85"/>`, 'xMidYMid meet', 'tt-planet')}
    ${svg('0 0 100 100', `<circle cx="50" cy="50" r="40" fill="#d9dcf0"/><circle cx="36" cy="40" r="8" fill="#b8bcd8"/><circle cx="60" cy="62" r="11" fill="#b8bcd8"/><circle cx="64" cy="32" r="5" fill="#b8bcd8"/><path d="M50 10a40 40 0 0 1 0 80a48 40 0 0 0 0-80z" fill="#0003"/>`, 'xMidYMid meet', 'tt-moon')}`;

  /* ---- ocean: light rays, bubbles, fish, seaweed, sand ---- */
  const ocean = `
    <div class="tt-glow" style="background:linear-gradient(#0b6c9a,#053a63 55%,#03213d)"></div>
    ${svg('0 0 1200 900', `<g fill="#bdf1ff" opacity=".09"><path d="M220 0h90l-200 900h-120z"/><path d="M560 0h60l40 900h-160z"/><path d="M900 0h110l140 900h-200z"/></g>`, 'xMidYMin slice', 'tt-full')}
    ${svg('0 0 1200 900', (() => { seed = 5; let s = ''; for (let i = 0; i < 18; i++) { const x = rnd() * 1200, r = 3 + rnd() * 7; s += `<circle class="tt-bub" style="animation-delay:-${(rnd() * 9).toFixed(1)}s;animation-duration:${(7 + rnd() * 6).toFixed(1)}s" cx="${x.toFixed(0)}" cy="920" r="${r.toFixed(1)}" fill="none" stroke="#d8f6ff" stroke-width="1.6" opacity=".6"/>`; } const fish = (x, y, sc, c, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -sc : sc} ${sc})"><path d="M0 0q30-22 60 0q-30 22-60 0z" fill="${c}"/><path d="M58 0l18-14v28z" fill="${c}"/><circle cx="14" cy="-3" r="3" fill="#03213d"/></g>`; s += fish(120, 260, 1, '#ff8a5b', false) + fish(160, 300, .7, '#ffc83d', false) + fish(1050, 420, 1.1, '#ff6fb5', true) + fish(1000, 470, .7, '#ff8a5b', true); return s; })(), 'xMidYMid slice', 'tt-full')}
    ${svg('0 0 1200 240', `<path d="M0 190q150-40 300-10t300 0 300-10 300 10v60H0z" fill="#d9b77a"/><path d="M0 210q200-25 400 0t400 0 400 0v30H0z" fill="#c49b5c"/>${[[60, 150], [110, 110], [980, 160], [1040, 120], [1120, 90], [300, 80], [880, 70]].map(([x, h], i) => `<path class="tt-sway" style="animation-delay:-${i * .7}s;transform-origin:${x}px 200px" d="M${x} 200q-18-${h / 3} 0-${h * 2 / 3}t0-${h / 3}q14 ${h / 3} 4 ${h * 2 / 3}t4 ${h / 3}z" fill="${i % 2 ? '#2f9a5a' : '#3dbb6e'}"/>`).join('')}<circle cx="520" cy="205" r="14" fill="#ff8a5b"/><path d="M700 200q20-30 40 0z" fill="#ffd1dc"/>`, 'xMidYMax slice', 'tt-bot')}`;

  /* ---- game show (the original look) ---- */
  const show = `<div class="tt-glow" style="background:radial-gradient(60% 45% at 20% 0%,#1a6e82 0,transparent 70%),radial-gradient(50% 40% at 85% 10%,#145a6b 0,transparent 70%)"></div>`;

  const THEMES = [
    {id: 'show', label: 'Game show', bg: '#0a3542', frame: '#ff5a4e', frameSh: '#b8382f', swatch: 'linear-gradient(135deg,#1a6e82,#0a3542)', html: show},
    {id: 'movie', label: 'Movie night', bg: '#1a080d', frame: '#e8b04a', frameSh: '#9c6c1a', swatch: 'linear-gradient(90deg,#9a1a31 0 30%,#1a080d 30% 70%,#9a1a31 70%)', html: movie},
    {id: 'bar', label: 'Trivia bar', bg: '#3a1a10', frame: '#2f6b4a', frameSh: '#1c4430', swatch: 'radial-gradient(circle at 50% 30%,#ffd27a 0 12%,#7a3b22 13%,#3a1a10)', html: bar},
    {id: 'space', label: 'Space', bg: '#0b0828', frame: '#7d5cff', frameSh: '#4b33b0', swatch: 'radial-gradient(circle at 70% 70%,#ff9e6b 0 22%,#120b3a 23%)', html: space},
    {id: 'ocean', label: 'Ocean', bg: '#053a63', frame: '#ff8a5b', frameSh: '#c0532a', swatch: 'linear-gradient(#0b6c9a,#03213d 75%,#d9b77a 76%)', html: ocean}
  ];

  const css = `
#tt-bg{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:var(--bg)}
#tt-bg>*{position:absolute}
#tt-bg .tt-glow,#tt-bg .tt-full{inset:0;width:100%;height:100%}
#tt-bg .tt-top{top:0;left:0;width:100%;height:clamp(50px,9vw,110px)}
#tt-bg .tt-bot{bottom:0;left:0;width:100%;height:clamp(110px,22vw,240px)}
#tt-bg .tt-l{top:0;left:0;width:clamp(28px,11vw,170px);height:100%}
#tt-bg .tt-r{top:0;right:0;width:clamp(28px,11vw,170px);height:100%}
#tt-bg .tt-planet{right:-6vw;bottom:4vh;width:clamp(170px,34vw,420px);height:auto;aspect-ratio:1}
#tt-bg .tt-moon{left:4vw;top:6vh;width:clamp(44px,8vw,96px);height:auto;aspect-ratio:1}
#tt-bg .tt-tw{animation:ttTw 2.4s ease-in-out infinite}
#tt-bg .tt-bub{animation:ttBub 9s linear infinite}
#tt-bg .tt-sway{animation:ttSway 4s ease-in-out infinite alternate}
@keyframes ttTw{50%{opacity:.25}}
@keyframes ttBub{to{transform:translateY(-960px)}}
@keyframes ttSway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
body.tt-live #app{visibility:hidden}
body.tt-live .ttmp{background:transparent!important}
@media(prefers-reduced-motion:reduce){#tt-bg *{animation:none!important}}`;

  let current = null;
  function apply(id, opts = {}){
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    if (opts.save !== false) put(t.id);
    if (current === t.id) return t.id;
    current = t.id;
    let el = document.getElementById('tt-bg');
    if (!el) { el = document.createElement('div'); el.id = 'tt-bg'; document.body.prepend(el); }
    el.innerHTML = t.html;
    const r = document.documentElement.style;
    r.setProperty('--bg', t.bg); r.setProperty('--tt-bg', t.bg); r.setProperty('--frame', t.frame); r.setProperty('--frameSh', t.frameSh);
    document.body.dataset.theme = t.id;
    window.dispatchEvent(new CustomEvent('tt-theme', {detail: t.id}));
    return t.id;
  }
  function boot(){
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    apply(get(), {save: false});
    // While the live-play screen is open, show the backdrop behind it instead of the home screen.
    const sync = () => document.body.classList.toggle('tt-live', !!document.querySelector('body > .ttmp'));
    new MutationObserver(sync).observe(document.body, {childList: true});
  }
  window.TT_THEMES = THEMES.map(({id, label, swatch}) => ({id, label, swatch}));
  window.TT_setTheme = apply;
  window.TT_getTheme = () => current || get();
  window.TT_restoreTheme = () => apply(get(), {save: false});
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
