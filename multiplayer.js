/* TriviaTime live multiplayer layer (multiplayer.js)
 * Self-contained: renders its own full-screen overlay, syncs players through the
 * artifact "room" capability (named room per room code), no server, no paid service.
 *
 * Integration (index.html):
 *   <script src="questions.js"></script>        // window.TT_Q = {Category:{e:[],m:[],h:[]}}, item [q, correct, w1, w2, w3]
 *   <script src="multiplayer.js"></script>
 *   button.onclick = () => TTMP.open();          // opens Host / Join
 *   Optional: TTMP.onClose = () => {...};        // called when the player goes back Home
 *   Optional: window.TT_SFX = name => {...};     // names: join, tick, pick, right, wrong, reveal, board, win
 *   Page capability declaration needed: {room: {}}
 *
 * Protocol (all in presence, so it is re-sent to newcomers and survives dropped messages):
 *   host  presence {r:"h", s:STATE}                    STATE is absolute game state (see snap())
 *   player presence {r:"p", id, n, a:{k:"rd.qi", c:index}}
 *   Host is authoritative: it scores answers by when IT sees them; players only send picks.
 */
(() => {
  'use strict';
  const VER = 1, QPR = 5, MAXP = window.TT_FIREBASE && location.hash !== '#mock' ? 25 : 16, REVEAL_MS = 5000, BOARD_AUTO = 0;
  const DIFF = { e: 'Easy', m: 'Medium', h: 'Hard', x: 'Mixed' }, DIFF_OPT = { ...DIFF, x: 'Mixed (easy, medium and hard)' };
  const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('ttmp.' + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('ttmp.' + k, JSON.stringify(v)); } catch { } },
    del(k) { try { localStorage.removeItem('ttmp.' + k); } catch { } }
  };
  /* ---------- Party Pass: free rooms hold 8; a riddle unlocks 10; a Ko-fi pass code adds $1 per extra player (up to 5 more) for 24 hours ---------- */
  const FREE_CAP = 8, RIDDLE_CAP = 10, PASS_MAX = 5, PASS_MS = 24 * 3600e3;
  const KOFI = () => window.KOFI_URL || (typeof KOFI_URL !== 'undefined' ? KOFI_URL : '') || 'https://ko-fi.com/triviatime';
  const PASS_HASHES = () => Array.isArray(window.TT_PASS_HASHES) ? window.TT_PASS_HASHES : ['1ed883918102ed5670e24187e909c4f3b26a2ed9f928559d1a0d06635ac6b474'];
  const PARTY_RIDDLES = [
    ['What has a head and a tail but no body?', ['coin', 'penny', 'quarter', 'dime', 'nickel'], 'Check your pocket. Heads or tails?'],
    ['What has lots of teeth but never bites?', ['comb', 'zipper', 'saw'], 'You might use it on your hair.'],
    ['What runs but never walks, and has a mouth but never talks?', ['river', 'stream', 'creek'], 'It flows to the sea.'],
    ['What has a thumb and four fingers but isn’t alive?', ['glove', 'gloves', 'mitten'], 'You wear it in winter.'],
    ['What can travel around the world while staying in one corner?', ['stamp', 'postage stamp'], 'Look at an envelope.'],
    ['What has words but never speaks?', ['book', 'books'], 'You might find it on a shelf.'],
    ['What has four legs but can’t walk?', ['table', 'chair', 'desk', 'bed'], 'You might eat dinner at it.'],
    ['What gets bigger the more you take away from it?', ['hole', 'ditch', 'pit'], 'Grab a shovel.'],
    ['What belongs to you, but other people use it more than you do?', ['name', 'your name', 'my name'], 'Everyone in this room knows yours.'],
    ['What has a ring but no finger?', ['phone', 'telephone', 'bell', 'doorbell', 'cell phone'], 'Hello? Who’s calling?']
  ];
  const HOST_HASHES = () => Array.isArray(window.TT_HOST_HASHES) ? window.TT_HOST_HASHES : ['f5a07719fac5818eac734c6780065793736172e0878db04cf1d92cce5af8c633'];
  const BIG_EXTRA = 15; // host code: 10 + 15 = 25 (website only; MAXP caps it)
  const passInfo = () => { const p = store.get('pass'); return p && Date.now() - p.at < PASS_MS ? { n: Math.max(1, Math.min(p.big ? BIG_EXTRA : PASS_MAX, p.n | 0)), big: !!p.big, until: p.at + PASS_MS } : null; };
  const roomCap = () => { const p = passInfo(); return Math.min(MAXP, p ? RIDDLE_CAP + p.n : H?.rid ? RIDDLE_CAP : FREE_CAP); };
  const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  async function checkPass(code) { // 'big' = the owner's host code, 'pass' = a Ko-fi Party Pass code, false = neither
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normCode(code))); const h = Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''); return HOST_HASHES().includes(h) ? 'big' : PASS_HASHES().includes(h) ? 'pass' : false; } catch { return false; }
  }
  const rid = n => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join('');
  const myId = location.hash === '#mock' ? rid(10) : store.get('pid') || (() => { const i = rid(10); store.set('pid', i); return i; })();
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- questions ---------- */
  const FALLBACK = { 'General Knowledge': { e: [['How many days are in a leap year?', '366', '365', '364', '360'], ['What colour do you get mixing blue and yellow?', 'Green', 'Purple', 'Orange', 'Brown'], ['How many sides does a hexagon have?', '6', '5', '7', '8']], m: [['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'], ['Which planet is known as the Red Planet?', 'Mars', 'Venus', 'Jupiter', 'Mercury']], h: [['What is the chemical symbol for tungsten?', 'W', 'Tu', 'Tg', 'Tn'], ['In what year did the Berlin Wall fall?', '1989', '1987', '1991', '1985']] } };
  let merged = null;
  const bank = () => {
    if (merged) return merged;
    const srcs = [window.TT_Q, window.TT_Q_EXTRA].filter(b => b && typeof b === 'object');
    if (!srcs.length) return FALLBACK;
    merged = {};
    for (const b of srcs) for (const c in b) { merged[c] = merged[c] || { e: [], m: [], h: [] }; for (const d of ['e', 'm', 'h']) merged[c][d] = merged[c][d].concat(b[c][d] || []); }
    return merged;
  };
  const cats = () => Object.keys(bank());
  /* picture and sound rounds (same sources as solo): TT_PIC items [picture, correct, w1, w2, w3, alts?, flagCode?], TT_TUNE_ITEMS [id, title, w1, w2, w3] */
  let picMerged = null;
  const picBank = () => {
    if (picMerged) return picMerged;
    const P = {}, canFlag = c => !!(c && typeof window.TT_drawFlag === 'function' && window.TT_drawFlag(c));
    const src = window.TT_PIC && typeof window.TT_PIC === 'object' ? window.TT_PIC : {};
    for (const c in src) for (const d of ['e', 'm', 'h']) for (const it of (src[c]?.[d] || [])) {
      if (!Array.isArray(it) || it.length < 5) continue;
      const code = it[6], photo = /^[a-z0-9][a-z0-9\/._-]*\.(jpe?g|png|webp|gif)$/i.test(String(it[0])) && !String(it[0]).includes('..'), k = code || c === 'Flags' ? 'flag' : photo ? 'img' : 'emoji';
      if (k === 'flag' && !canFlag(code)) continue;
      ((P[c] = P[c] || { e: [], m: [], h: [] })[d]).push({ it: it.slice(0, 5).map(String), alts: Array.isArray(it[5]) ? it[5].map(String) : [], p: { k, v: String(k === 'flag' ? code : it[0]).slice(0, k === 'img' ? 160 : 40) } });
    }
    if (window.TT_TUNE_ITEMS && typeof window.TT_playTune === 'function') {
      const T = { e: [], m: [], h: [] };
      for (const d of ['e', 'm', 'h']) for (const it of (window.TT_TUNE_ITEMS[d] || [])) if (Array.isArray(it) && it.length >= 5) T[d].push({ it: ['', ...it.slice(1, 5).map(String)], alts: [], p: { k: 'tune', v: String(it[0]).slice(0, 40) } });
      if (T.e.length + T.m.length + T.h.length) P['Name That Tune'] = T;
    }
    if (Object.keys(P).length) picMerged = P;
    return P;
  };
  const picCats = () => Object.keys(picBank());
  const picLead = c => ({ Flags: "Which country's flag is this?", 'Name That Tune': 'Which tune is this?', ...(window.TT_PIC_LEAD && typeof window.TT_PIC_LEAD === 'object' ? window.TT_PIC_LEAD : {}) })[c] || 'What is this?';
  const catLabel = v => String(v).startsWith('pic:') ? String(v).slice(4) : v;
  const customs = () => { try { const c = typeof window.TT_CUSTOM === 'function' ? window.TT_CUSTOM() : []; return Array.isArray(c) ? c.filter(r => r && Array.isArray(r.qs) && r.qs.length) : []; } catch { return []; } };
  function pool(cat, d) {
    if (String(cat).startsWith('custom:')) {
      const r = customs()[+cat.slice(7)];
      const txt = r?.type === 'text';
      return (r?.qs || []).filter(it => Array.isArray(it) && it.length >= (txt ? 2 : 5) && String(it[0] || '').trim() && String(it[1] || '').trim()).map((it, i) => ({ c: String(r.name || 'Custom').slice(0, 30), d: 'm', it, txt, key: cat + '|' + i }));
    }
    if (String(cat).startsWith('pic:')) {
      const c = cat.slice(4), P = picBank()[c], ds = d === 'x' ? ['e', 'm', 'h'] : [d], out = [];
      for (const dd of ds) (P?.[dd] || []).forEach((x, i) => out.push({ c, d: dd, it: [picLead(c), ...x.it.slice(1)], alts: x.alts, p: x.p, key: cat + '|' + dd + '|' + i }));
      return out;
    }
    const B = bank(), cs = cat === 'Random' ? Object.keys(B) : [cat], ds = d === 'x' ? ['e', 'm', 'h'] : [d];
    const out = [];
    for (const c of cs) for (const dd of ds) (B[c]?.[dd] || []).forEach((it, i) => out.push({ c, d: dd, it, key: c + '|' + dd + '|' + i }));
    return out;
  }
  // "Type the answer" mode for the regular bank: skip questions that only make sense with choices shown
  const typeableItem = it => { const [q, a] = it.map(String); return a.length <= 24 && a.trim().split(/\s+/).length <= 3 && !/(of the above|none of|both|neither)/i.test(a) && !/(which of (these|the following)|which one of|following is|^true or false|is it true)/i.test(q); };
  const typeable = x => x.txt || (x.p ? String(x.it[1]).length <= 40 : typeableItem(x.it));
  // a bank question as a typed question: also accept the last word of a 2-3 word answer (e.g. "Munch" for "Edvard Munch")
  const typedForm = it => { const t = String(it[0]).slice(0, 200), ans = String(it[1]).slice(0, 200), w = ans.replace(/[!?.]+$/, '').trim().split(/\s+/), last = w[w.length - 1]; return { t, ans, alts: w.length > 1 && last.length >= 4 && !/\d/.test(last) && !/^(the|and)$/i.test(last) ? [last] : [] }; };
  function pickQuestions(cfg, used) {
    const ok = x => !used.has(x.key) && (cfg.mode !== 'text' || typeable(x));
    let p = pool(cfg.cat, cfg.diff).filter(ok);
    if (String(cfg.cat).startsWith('custom:')) { const all = pool(cfg.cat, 'm'); if (p.length < QPR && all.length >= QPR) { all.forEach(x => used.delete(x.key)); p = all; } }
    if (p.length < QPR) p = p.concat(pool(cfg.cat, 'x').filter(x => ok(x) && !p.some(y => y.key === x.key)));
    if (p.length < QPR) p = p.concat(pool('Random', cfg.diff).filter(ok));
    if (p.length < QPR) { used.clear(); p = pool('Random', 'x').filter(x => cfg.mode !== 'text' || typeable(x)); }
    let pick = shuffle(p).slice(0, QPR);
    if (cfg.diff === 'x') { // Mixed: spread the round across easy, medium and hard (like solo), each scored at its own level
      const by = { e: [], m: [], h: [] }, rest = []; shuffle(p).forEach(x => (by[x.d] || rest).push(x));
      const out = []; for (let k = 0; out.length < QPR && k < QPR * 3; k++) { const x = by['emh'[k % 3]].shift(); if (x) out.push(x); }
      for (const x of [...by.e, ...by.m, ...by.h, ...rest]) { if (out.length >= QPR) break; out.push(x); }
      pick = shuffle(out);
    }
    return pick.map(x => {
      used.add(x.key);
      const q = mkQ(x, cfg);
      if (x.p) { q.p = x.p; if (q.ty === 't') q.alts = [...(q.alts || []), ...(x.alts || [])].slice(0, 8); }
      return q;
    });
  }
  function mkQ(x, cfg) {
      if (!x.txt && cfg.mode === 'text') return { ...typedForm(x.it), ty: 't', c: x.c, d: x.d };
      if (x.txt) { const [t, ans, ...alts] = x.it.map(v => String(v).slice(0, 200)); return { t, ty: 't', ans, alts: alts.filter(Boolean).slice(0, 5), c: x.c, d: x.d }; }
      const [t, right, ...wrong] = x.it, o = shuffle([right, ...wrong.slice(0, 3)]);
      return { t, o, k: o.indexOf(right), c: x.c, d: x.d };
  }

  /* ---------- lobby mini games: rules (host checks every move; players use the same code to show legal moves) ---------- */
  const MG = (() => {
    const rc = i => [i >> 3, i & 7], on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8, ix = (r, c) => r * 8 + c;
    const ttt = {
      name: 'Tic tac toe', marks: ['X', 'O'],
      init: () => ({ b: '.........' }),
      win(b) { for (const [a, x, y] of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]) if (b[a] !== '.' && b[a] === b[x] && b[a] === b[y]) return [a, x, y]; return null; },
      move(st, m) {
        const i = +m; if (!(i >= 0 && i < 9) || st.b[i] !== '.') return null;
        const b = st.b.slice(0, i) + 'XO'[st.t] + st.b.slice(i + 1), wl = ttt.win(b);
        return { b, lm: [i], w: wl ? st.t : b.includes('.') ? null : 'd', wl };
      }
    };
    const c4 = {
      name: 'Connect Four', marks: ['Red', 'Yellow'],
      init: () => ({ b: '.'.repeat(42) }),
      win(b, i) {
        const ch = b[i], r = Math.floor(i / 7), c = i % 7;
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const line = [i];
          for (const s of [1, -1]) { let rr = r + dr * s, cc = c + dc * s; while (rr >= 0 && rr < 6 && cc >= 0 && cc < 7 && b[rr * 7 + cc] === ch) { line.push(rr * 7 + cc); rr += dr * s; cc += dc * s; } }
          if (line.length >= 4) return line;
        }
        return null;
      },
      move(st, m) {
        const c = +m % 7; if (!(c >= 0 && c < 7)) return null;
        let r = 5; while (r >= 0 && st.b[r * 7 + c] !== '.') r--;
        if (r < 0) return null;
        const i = r * 7 + c, b = st.b.slice(0, i) + 'RY'[st.t] + st.b.slice(i + 1), wl = c4.win(b, i);
        return { b, lm: [i], w: wl ? st.t : b.includes('.') ? null : 'd', wl };
      }
    };
    // checkers: player 0 = red 'r' (bottom, moves up), player 1 = black 'k' (top, moves down); kings are upper case
    const ck = {
      name: 'Checkers', marks: ['Red', 'Black'],
      init() { let b = ''; for (let i = 0; i < 64; i++) { const [r, c] = rc(i); b += (r + c) % 2 ? (r < 3 ? 'k' : r > 4 ? 'r' : '.') : '.'; } return { b, j: -1 }; },
      own: (ch, t) => ch !== '.' && (t === 0 ? ch.toLowerCase() === 'r' : ch.toLowerCase() === 'k'),
      steps(b, i, t, jumpsOnly) {
        const ch = b[i], [r, c] = rc(i), king = ch === ch.toUpperCase(), out = [];
        const dirs = king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : t === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
        for (const [dr, dc] of dirs) {
          const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
          if (!jumpsOnly && on(r1, c1) && b[ix(r1, c1)] === '.') out.push([i, ix(r1, c1)]);
          if (on(r2, c2) && b[ix(r2, c2)] === '.' && b[ix(r1, c1)] !== '.' && !ck.own(b[ix(r1, c1)], t)) out.push([i, ix(r2, c2), ix(r1, c1)]);
        }
        return out;
      },
      legal(st, t) {
        if (st.j >= 0) return ck.steps(st.b, st.j, t, true);
        const out = []; for (let i = 0; i < 64; i++) if (ck.own(st.b[i], t)) out.push(...ck.steps(st.b, i, t, false));
        return out;
      },
      move(st, m) {
        if (!Array.isArray(m)) return null;
        const mv = ck.legal(st, st.t).find(x => x[0] === +m[0] && x[1] === +m[1]); if (!mv) return null;
        const a = st.b.split(''), [f, to, cap] = mv; let p = a[f]; a[f] = '.';
        if (cap != null) a[cap] = '.';
        const [tr] = rc(to), promo = p === p.toLowerCase() && ((st.t === 0 && tr === 0) || (st.t === 1 && tr === 7));
        if (promo) p = p.toUpperCase();
        a[to] = p; const b = a.join('');
        if (cap != null && !promo && ck.steps(b, to, st.t, true).length) return { b, j: to, lm: [f, to], same: 1 };
        const nt = 1 - st.t, left = ck.legal({ b, j: -1 }, nt).length;
        return { b, j: -1, lm: [f, to], w: left ? null : st.t };
      }
    };
    // chess: player 0 = white (upper case, bottom), player 1 = black. Castling and promotion to a queen; no en passant.
    const ch = {
      name: 'Chess', marks: ['White', 'Black'],
      init: () => ({ b: 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR', cr: 'KQkq' }),
      white: x => x !== '.' && x === x.toUpperCase(),
      own: (x, t) => x !== '.' && (t === 0) === (x === x.toUpperCase()),
      attacks(b, i) { // squares the piece at i attacks (pawns: diagonals only)
        const x = b[i], p = x.toLowerCase(), w = ch.white(x), [r, c] = rc(i), out = [];
        const ray = (dr, dc, many) => { let rr = r + dr, cc = c + dc; while (on(rr, cc)) { out.push(ix(rr, cc)); if (!many || b[ix(rr, cc)] !== '.') break; rr += dr; cc += dc; } };
        if (p === 'p') { const d = w ? -1 : 1; for (const dc of [-1, 1]) if (on(r + d, c + dc)) out.push(ix(r + d, c + dc)); }
        else if (p === 'n') for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { if (on(r + dr, c + dc)) out.push(ix(r + dr, c + dc)); }
        else if (p === 'k') for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) { if ((dr || dc) && on(r + dr, c + dc)) out.push(ix(r + dr, c + dc)); }
        else { const D = p === 'r' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : p === 'b' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; for (const [dr, dc] of D) ray(dr, dc, true); }
        return out;
      },
      attacked(b, sq, byT) { for (let i = 0; i < 64; i++) if (ch.own(b[i], byT) && ch.attacks(b, i).includes(sq)) return true; return false; },
      pseudo(b, cr, i, t) {
        const x = b[i], p = x.toLowerCase(), [r, c] = rc(i), out = [];
        if (p === 'p') {
          const d = t === 0 ? -1 : 1, start = t === 0 ? 6 : 1;
          if (on(r + d, c) && b[ix(r + d, c)] === '.') { out.push(ix(r + d, c)); if (r === start && b[ix(r + 2 * d, c)] === '.') out.push(ix(r + 2 * d, c)); }
          for (const dc of [-1, 1]) if (on(r + d, c + dc)) { const y = b[ix(r + d, c + dc)]; if (y !== '.' && !ch.own(y, t)) out.push(ix(r + d, c + dc)); }
          return out;
        }
        for (const to of ch.attacks(b, i)) if (!ch.own(b[to], t)) out.push(to);
        if (p === 'k') {
          const home = t === 0 ? 60 : 4, [K, Q] = t === 0 ? ['K', 'Q'] : ['k', 'q'], R = t === 0 ? 'R' : 'r';
          if (i === home && !ch.attacked(b, home, 1 - t)) {
            if (cr.includes(K) && b[home + 1] === '.' && b[home + 2] === '.' && b[home + 3] === R && !ch.attacked(b, home + 1, 1 - t) && !ch.attacked(b, home + 2, 1 - t)) out.push(home + 2);
            if (cr.includes(Q) && b[home - 1] === '.' && b[home - 2] === '.' && b[home - 3] === '.' && b[home - 4] === R && !ch.attacked(b, home - 1, 1 - t) && !ch.attacked(b, home - 2, 1 - t)) out.push(home - 2);
          }
        }
        return out;
      },
      apply(b, cr, f, to) {
        const a = b.split(''), x = a[f], p = x.toLowerCase();
        a[to] = x; a[f] = '.';
        if (p === 'p' && (to < 8 || to >= 56)) a[to] = ch.white(x) ? 'Q' : 'q';
        if (p === 'k' && Math.abs(to - f) === 2) { if (to > f) { a[f + 1] = a[f + 3]; a[f + 3] = '.'; } else { a[f - 1] = a[f - 4]; a[f - 4] = '.'; } }
        let r = cr;
        if (x === 'K') r = r.replace(/[KQ]/g, ''); if (x === 'k') r = r.replace(/[kq]/g, '');
        for (const [sq, k] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (f === sq || to === sq) r = r.replace(k, '');
        return { b: a.join(''), cr: r };
      },
      king: (b, t) => b.indexOf(t === 0 ? 'K' : 'k'),
      legal(st, t) {
        const out = [];
        for (let i = 0; i < 64; i++) if (ch.own(st.b[i], t)) for (const to of ch.pseudo(st.b, st.cr, i, t)) { const n = ch.apply(st.b, st.cr, i, to); if (!ch.attacked(n.b, ch.king(n.b, t), 1 - t)) out.push([i, to]); }
        return out;
      },
      move(st, m) {
        if (!Array.isArray(m)) return null;
        const f = +m[0], to = +m[1];
        if (!ch.legal(st, st.t).some(x => x[0] === f && x[1] === to)) return null;
        const n = ch.apply(st.b, st.cr, f, to), nt = 1 - st.t, check = ch.attacked(n.b, ch.king(n.b, nt), st.t);
        const any = ch.legal({ b: n.b, cr: n.cr }, nt).length;
        return { b: n.b, cr: n.cr, lm: [f, to], w: any ? null : check ? st.t : 'd', chk: check && any ? 1 : 0 };
      }
    };
    return { ttt, c4, ck, ch };
  })();
  /* ---------- more lobby mini games (Daniel 2026-12-15): each one works against a friend or the computer ---------- */
  const MG2 = (() => {
    const rnd = n => Math.random() * n | 0, pickR = a => a[rnd(a.length)];
    const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const setAt = (s, i, ch) => s.slice(0, i) + ch + s.slice(i + 1);
    const winBy = sc => sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : 'd';
    const nmx = (st, i) => esc(st.nm?.[i] || ['Player 1', 'Player 2'][i]);
    const score = (st, sc, pre) => `<p class="center mgsc">${pre || ''}<b class="t0">${nmx(st, 0)} ${sc[0]}</b> · <b class="t1">${nmx(st, 1)} ${sc[1]}</b></p>`;
    const go = (ok, m) => ok ? `data-a="mgm" data-m="${m}"` : 'disabled';

    /* Dots and Boxes: 4x4 boxes. Edges 0-19 are horizontal (row*4+col), 20-39 vertical (20+row*5+col). Finishing a box means you go again. */
    const dbEdges = (r, c) => [r * 4 + c, (r + 1) * 4 + c, 20 + r * 5 + c, 20 + r * 5 + c + 1];
    const dbBoxes = e => { const o = []; if (e < 20) { const r = e / 4 | 0, c = e % 4; if (r > 0) o.push([r - 1, c]); if (r < 4) o.push([r, c]); } else { const k = e - 20, r = k / 5 | 0, c = k % 5; if (c > 0) o.push([r, c - 1]); if (c < 4) o.push([r, c]); } return o; };
    const dbSides = (e, r, c) => dbEdges(r, c).filter(x => e[x] !== '.').length;
    const dbScore = o => [0, 1].map(k => [...o].filter(x => x === String(k)).length);
    const db = {
      name: 'Dots and Boxes', marks: ['Red', 'Blue'],
      init: () => ({ e: '.'.repeat(40), o: '.'.repeat(16) }),
      move(st, m) {
        const i = +m; if (!(i >= 0 && i < 40) || st.e[i] !== '.') return null;
        const e = setAt(st.e, i, '1'); let o = st.o, got = 0;
        for (const [r, c] of dbBoxes(i)) if (dbSides(e, r, c) === 4 && o[r * 4 + c] === '.') { o = setAt(o, r * 4 + c, String(st.t)); got++; }
        return { e, o, lm: [i], same: got > 0, w: o.includes('.') ? null : winBy(dbScore(o)) };
      },
      cpu(st, seat, lv) {
        const free = []; for (let i = 0; i < 40; i++) if (st.e[i] === '.') free.push(i);
        const takes = (e, i) => dbBoxes(i).filter(([r, c]) => dbSides(e, r, c) === 3).length;
        const gives = (e, i) => dbBoxes(i).filter(([r, c]) => dbSides(e, r, c) === 2).length;
        const comp = free.filter(i => takes(st.e, i)), safe = free.filter(i => !takes(st.e, i) && !gives(st.e, i));
        if (lv === 'e') return comp.length && Math.random() < .5 ? pickR(comp) : pickR(free);
        if (comp.length) return pickR(comp);
        if (safe.length) return pickR(safe);
        if (lv === 'm') return pickR(free);
        let best = [], bv = 99; // hard: give away the shortest chain
        for (const i of free) {
          let e = setAt(st.e, i, '1'), n = 0, more = true;
          while (more) { more = false; for (let j = 0; j < 40; j++) if (e[j] === '.' && takes(e, j)) { n += takes(e, j); e = setAt(e, j, '1'); more = true; } }
          if (n < bv) { bv = n; best = [i]; } else if (n === bv) best.push(i);
        }
        return pickR(best);
      },
      view(st, seat, myTurn) {
        const lm = st.lm || [], cells = [];
        const edge = (i, d) => `<button type="button" class="ed ${d}${st.e[i] !== '.' ? ' on' : ''}${lm.includes(i) ? ' last' : ''}" ${go(myTurn && st.e[i] === '.', i)}></button>`;
        for (let R = 0; R < 9; R++) for (let C = 0; C < 9; C++) {
          if (R % 2 === 0 && C % 2 === 0) cells.push('<i class="dot"></i>');
          else if (R % 2 === 0) cells.push(edge(R / 2 * 4 + (C - 1) / 2, 'h'));
          else if (C % 2 === 0) cells.push(edge(20 + (R - 1) / 2 * 5 + C / 2, 'v'));
          else { const k = st.o[(R - 1) / 2 * 4 + (C - 1) / 2]; cells.push(`<i class="box${k === '0' ? ' p0' : k === '1' ? ' p1' : ''}"></i>`); }
        }
        return `${score(st, dbScore(st.o))}<div class="dbg">${cells.join('')}</div><p class="center muted">Draw a line. Close a box to claim it and go again.</p>`;
      }
    };

    /* Mancala (Kalah): pits 0-5 + store 6 are player 1's, pits 7-12 + store 13 are player 2's */
    const sum = a => a.reduce((x, y) => x + y, 0);
    const man = {
      name: 'Mancala', marks: ['Player 1', 'Player 2'],
      init: () => ({ a: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0] }),
      moves: st => [0, 1, 2, 3, 4, 5].filter(k => st.a[st.t * 7 + k] > 0),
      eval: (st, me) => (st.a[me * 7 + 6] - st.a[(1 - me) * 7 + 6]) * 10 + sum(st.a.slice(me * 7, me * 7 + 6)) - sum(st.a.slice((1 - me) * 7, (1 - me) * 7 + 6)),
      move(st, m) {
        const k = +m, t = st.t, a = st.a.slice(), start = t * 7 + k;
        if (!(k >= 0 && k < 6) || !a[start]) return null;
        let n = a[start], i = start; a[start] = 0;
        const skip = t === 0 ? 13 : 6, store = t * 7 + 6;
        while (n) { i = (i + 1) % 14; if (i === skip) continue; a[i]++; n--; }
        const lm = [i];
        if (i !== store && i >= t * 7 && i < t * 7 + 6 && a[i] === 1 && a[12 - i] > 0) { a[store] += a[i] + a[12 - i]; a[i] = 0; a[12 - i] = 0; lm.push(12 - i); }
        let w = null;
        if (a.slice(0, 6).every(x => !x) || a.slice(7, 13).every(x => !x)) { for (const s of [0, 1]) for (let j = s * 7; j < s * 7 + 6; j++) { a[s * 7 + 6] += a[j]; a[j] = 0; } w = winBy([a[6], a[13]]); }
        return { a, lm, same: i === store && w == null, w };
      },
      view(st, seat, myTurn) {
        const me = seat === 1 ? 1 : 0, op = 1 - me, a = st.a, lm = st.lm || [];
        const pit = (i, mine) => `<button type="button" class="pit${lm.includes(i) ? ' last' : ''}" ${go(mine && myTurn && a[i] > 0, i - me * 7)}>${a[i]}</button>`;
        const top = [5, 4, 3, 2, 1, 0].map(k => pit(op * 7 + k, false)).join(''), bot = [0, 1, 2, 3, 4, 5].map(k => pit(me * 7 + k, true)).join('');
        return `${score(st, [a[6], a[13]])}<p class="center muted">${seat >= 0 ? 'Top: ' + nmx(st, op) : nmx(st, op)}</p><div class="manb"><div class="store">${a[op * 7 + 6]}</div><div class="pits">${top}${bot}</div><div class="store">${a[me * 7 + 6]}</div></div><p class="center muted">${seat >= 0 ? 'Your pits are the bottom row and your store is on the right. Land in your store to go again; land in an empty pit of yours to capture.' : 'Bottom: ' + nmx(st, me)}</p>`;
      }
    };

    /* Sink the Fleet: 6x6 waters, ships of 3, 2 and 2 placed at random */
    const SHIPS = [3, 2, 2];
    function bsPlace() {
      for (;;) {
        let g = '.'.repeat(36), ok = true;
        SHIPS.forEach((L, si) => {
          if (!ok) return;
          for (let n = 0; n < 80; n++) {
            const hz = Math.random() < .5, r = rnd(hz ? 6 : 7 - L), c = rnd(hz ? 7 - L : 6), cells = Array.from({ length: L }, (_, k) => hz ? r * 6 + c + k : (r + k) * 6 + c);
            if (cells.every(x => g[x] === '.')) { for (const x of cells) g = setAt(g, x, String(si + 1)); return; }
          }
          ok = false;
        });
        if (ok) return g;
      }
    }
    const bsSunk = (s, h, id) => [...s].every((x, i) => x !== id || h[i] === 'x');
    const bsNb = i => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dr, dc]) => [(i / 6 | 0) + dr, i % 6 + dc]).filter(([r, c]) => r >= 0 && r < 6 && c >= 0 && c < 6).map(([r, c]) => r * 6 + c);
    const bs = {
      name: 'Sink the Fleet', marks: ['Fleet 1', 'Fleet 2'],
      init: () => ({ s: [bsPlace(), bsPlace()], h: ['.'.repeat(36), '.'.repeat(36)], lk: -1, hit: 0 }),
      move(st, m) {
        const i = +m, k = 1 - st.t; if (!(i >= 0 && i < 36) || st.h[k][i] !== '.') return null;
        const hit = st.s[k][i] !== '.', h = st.h.slice(); h[k] = setAt(h[k], i, hit ? 'x' : 'o');
        const all = [...st.s[k]].every((x, j) => x === '.' || h[k][j] === 'x');
        return { h, lm: [i], lk: k, hit: hit ? bsSunk(st.s[k], h[k], st.s[k][i]) ? 2 : 1 : 0, w: all ? st.t : null };
      },
      cpu(st, seat, lv) {
        const k = 1 - seat, h = st.h[k], s = st.s[k], free = [...Array(36).keys()].filter(i => h[i] === '.');
        if (lv === 'e') return pickR(free);
        const open = [...Array(36).keys()].filter(i => h[i] === 'x' && !bsSunk(s, h, s[i])); // hits on ships that are still afloat (sunk ships are shown to everyone)
        if (open.length) {
          const near = [...new Set(open.flatMap(bsNb))].filter(i => h[i] === '.');
          if (lv === 'h') { const line = near.filter(c => bsNb(c).some(a => open.includes(a) && open.includes(2 * a - c) && bsNb(a).includes(2 * a - c))); if (line.length) return pickR(line); }
          if (near.length) return pickR(near);
        }
        const par = lv === 'h' ? free.filter(i => ((i / 6 | 0) + i % 6) % 2 === 0) : [];
        return pickR(par.length ? par : free);
      },
      view(st, seat, myTurn) {
        const done = st.w != null;
        const grid = (k, ships, click) => `<div class="bsg">${[...st.h[k]].map((x, i) => {
          const ship = st.s[k][i] !== '.', sunk = ship && x === 'x' && bsSunk(st.s[k], st.h[k], st.s[k][i]);
          const cls = x === 'x' ? sunk ? ' sunk' : ' hit' : x === 'o' ? ' miss' : (ships || done) && ship ? ' ship' : '';
          return `<button type="button" class="bc${cls}${st.lk === k && (st.lm || []).includes(i) ? ' last' : ''}" ${go(click && x === '.', i)}>${x === 'x' ? '\u{1F4A5}' : x === 'o' ? '•' : ''}</button>`;
        }).join('')}</div>`;
        const shot = st.lk >= 0 && st.lm ? `<p class="center">${nmx(st, 1 - st.lk)} ${st.hit === 2 ? 'sank a ship! \u{1F6A2}' : st.hit ? 'hit!' : 'missed.'}</p>` : '';
        if (seat < 0) return `${shot}<p class="center muted">${nmx(st, 0)}’s fleet</p>${grid(0, false, false)}<p class="center muted">${nmx(st, 1)}’s fleet</p>${grid(1, false, false)}`;
        return `${shot}<p class="center muted">Their waters${myTurn ? ': tap a square to fire' : ''}</p>${grid(1 - seat, false, myTurn)}<p class="center muted">Your fleet (ships of 3, 2 and 2)</p>${grid(seat, true, false)}`;
      }
    };

    /* Memory Match: 8 pairs. A match scores and you go again; a miss stays face up until the next flip. */
    const MM_SET = ['\u{1F436}', '\u{1F431}', '\u{1F98A}', '\u{1F438}', '\u{1F435}', '\u{1F981}', '\u{1F43C}', '\u{1F419}', '\u{1F355}', '\u{1F369}', '\u{1F680}', '⚽', '\u{1F3B8}', '\u{1F308}', '\u{1F349}', '\u{1F3B2}'];
    const mmOpen = st => st.o ? String(st.o).split(',').map(Number) : [];
    const mmScore = f => [0, 1].map(k => [...f].filter(z => z === String(k)).length / 2);
    const mm = {
      name: 'Memory Match', marks: ['Player 1', 'Player 2'],
      init: () => { const e = shuf(MM_SET).slice(0, 8); return { c: shuf([...e, ...e]), f: '.'.repeat(16), o: '', sn: '0'.repeat(16) }; },
      move(st, m) {
        const i = +m; if (!(i >= 0 && i < 16) || st.f[i] !== '.') return null;
        let open = mmOpen(st); if (open.length === 2) open = [];
        if (open.includes(i)) return null;
        open.push(i); const sn = setAt(st.sn, i, '1');
        if (open.length === 1) return { o: String(i), sn, lm: [i], same: true };
        const [x, y] = open;
        if (st.c[x] === st.c[y]) { const f = setAt(setAt(st.f, x, String(st.t)), y, String(st.t)); return { f, o: '', sn, lm: [x, y], same: true, w: f.includes('.') ? null : winBy(mmScore(f)) }; }
        return { o: open.join(','), sn, lm: [i] };
      },
      cpuDelay: () => 750 + Math.random() * 400,
      cpu(st, seat, lv) {
        const mem = { e: .15, m: .55, h: 1 }[lv] ?? .55, open = mmOpen(st), cur = open.length === 1 ? open[0] : -1;
        const idx = f => [...Array(16).keys()].filter(i => st.f[i] === '.' && i !== cur && f(i));
        const known = idx(i => st.sn[i] === '1' && Math.random() < mem), unseen = idx(i => st.sn[i] === '0'), any = idx(() => true);
        if (cur >= 0) { const j = known.find(k => st.c[k] === st.c[cur]); return j != null ? j : pickR(unseen.length ? unseen : any); }
        for (const a of known) if (known.some(k => k !== a && st.c[k] === st.c[a])) return a;
        return pickR(unseen.length ? unseen : any);
      },
      view(st, seat, myTurn) {
        const open = mmOpen(st), fresh = open.length === 2 ? [] : open;
        return `${score(st, mmScore(st.f), 'Pairs: ')}<div class="mmg">${st.c.map((e, i) => { const up = st.f[i] !== '.' || open.includes(i); return `<button type="button" class="mmc${up ? ' up' : ''}${st.f[i] === '0' ? ' p0' : st.f[i] === '1' ? ' p1' : ''}" ${go(myTurn && st.f[i] === '.' && !fresh.includes(i), i)}>${up ? e : '?'}</button>`; }).join('')}</div>`;
      }
    };

    /* Rock Paper Scissors, best of 3 (both pick at the same time) */
    const RPS_E = { r: '✊', p: '✋', s: '✌️' }, RPS_N = { r: 'Rock', p: 'Paper', s: 'Scissors' }, BEATS = { r: 's', p: 'r', s: 'p' };
    const rps = {
      name: 'Rock Paper Scissors', marks: ['Player 1', 'Player 2'], simul: true,
      init: () => ({ ch: ['', ''], sc: [0, 0], ls: '', hi: ['', ''] }),
      wants: (st, seat) => !st.ch[seat],
      cpuDelay: () => 700 + Math.random() * 900,
      move(st, m, seat) {
        if (!BEATS[m] || st.ch[seat]) return null;
        const ch = st.ch.slice(); ch[seat] = m;
        if (!ch[0] || !ch[1]) return { ch };
        const r = ch[0] === ch[1] ? 'd' : BEATS[ch[0]] === ch[1] ? 0 : 1, sc = st.sc.slice(); if (r !== 'd') sc[r]++;
        const hi = [0, 1].map(k => ((st.hi?.[k] || '') + ch[k]).slice(-12));
        return { ch: ['', ''], sc, ls: ch[0] + ch[1] + r, hi, w: sc[0] >= 2 ? 0 : sc[1] >= 2 ? 1 : null };
      },
      cpu(st, seat, lv) {
        const keys = ['r', 'p', 's'], op = st.hi?.[1 - seat] || '';
        if (lv === 'h' && op.length >= 2 && Math.random() < .6) { const cnt = k => [...op].filter(x => x === k).length, fav = keys.slice().sort((a, b) => cnt(b) - cnt(a))[0]; return keys.find(k => BEATS[k] === fav); }
        return pickR(keys);
      },
      status: (st, seat) => seat < 0 ? 'Both players pick at the same time.' : st.ch[seat] ? 'Locked in!' : 'Pick one!',
      view(st, seat) {
        const ls = st.ls ? `<p class="center big">${RPS_E[st.ls[0]]} vs ${RPS_E[st.ls[1]]}</p><p class="center">${st.ls[2] === 'd' ? 'Tie! Go again.' : nmx(st, +st.ls[2]) + ' takes the round.'}</p>` : '';
        const mine = seat >= 0 && st.w == null ? st.ch[seat] ? `<p class="center muted">You picked ${RPS_N[st.ch[seat]]}. Waiting for ${nmx(st, 1 - seat)}…</p>` : `<div class="pu rpsb">${['r', 'p', 's'].map(k => `<button type="button" data-a="mgm" data-m="${k}">${RPS_E[k]} ${RPS_N[k]}</button>`).join('')}</div>` : '';
        return `${score(st, st.sc, 'Best of 3: ')}${ls}${mine}`;
      }
    };

    /* Higher or Lower: take turns guessing the next card. First to 5. */
    const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['♠', '♥', '♦', '♣'];
    const cardHTML = (v, s, big) => `<span class="pcard${s === 1 || s === 2 ? ' red' : ''}${big ? ' big' : ''}">${RANKS[v]}${SUITS[s]}</span>`;
    const hl = {
      name: 'Higher or Lower', marks: ['Player 1', 'Player 2'],
      init: () => ({ cv: 1 + rnd(13), cs: rnd(4), sc: [0, 0], ls: '' }),
      move(st, m) {
        if (m !== 'h' && m !== 'l') return null;
        const v = 1 + rnd(13), s = rnd(4), ok = v === st.cv ? 'p' : (m === 'h') === (v > st.cv) ? 'y' : 'n', sc = st.sc.slice(); if (ok === 'y') sc[st.t]++;
        return { cv: v, cs: s, sc, ls: [st.t, m, st.cv, st.cs, ok].join(','), w: sc[st.t] >= 5 ? st.t : null };
      },
      cpuDelay: () => 900 + Math.random() * 500,
      cpu(st, seat, lv) { const best = st.cv < 7 ? 'h' : st.cv > 7 ? 'l' : pickR(['h', 'l']); return lv === 'e' || (lv === 'm' && Math.random() < .25) ? pickR(['h', 'l']) : best; },
      view(st, seat, myTurn) {
        let ls = '';
        if (st.ls) { const [t, m, pv, ps, ok] = String(st.ls).split(','); ls = `<p class="center">${nmx(st, +t)} said ${m === 'h' ? 'higher' : 'lower'} than ${cardHTML(+pv, +ps)}: ${ok === 'y' ? '✅ right!' : ok === 'p' ? 'same value, no point' : '❌ wrong'}</p>`; }
        return `${score(st, st.sc, 'First to 5: ')}<p class="center">${cardHTML(st.cv, st.cs, true)}</p>${ls}${myTurn ? '<div class="pu"><button type="button" data-a="mgm" data-m="h">⬆️ Higher</button><button type="button" data-a="mgm" data-m="l">⬇️ Lower</button></div>' : ''}`;
      }
    };

    /* Hangman with trivia answers: take turns picking letters */
    const HM_FALLBACK = [['Planets', 'JUPITER'], ['Animals', 'GIRAFFE'], ['Countries', 'PORTUGAL'], ['Food', 'SPAGHETTI'], ['Music', 'GUITAR'], ['Sports', 'BASKETBALL'], ['Science', 'GRAVITY'], ['Geography', 'SAHARA'], ['Movies', 'TITANIC'], ['History', 'PYRAMIDS'], ['Animals', 'PENGUIN'], ['Space', 'ASTRONAUT'], ['Food', 'AVOCADO'], ['Geography', 'EVEREST'], ['Music', 'TRUMPET'], ['Sports', 'MARATHON'], ['Nature', 'VOLCANO'], ['Countries', 'ICELAND'], ['Movies', 'JAWS'], ['Science', 'OXYGEN']];
    let hmPool = null;
    function hmWords() {
      if (hmPool) return hmPool;
      const out = [];
      try { const B = bank(); for (const c in B) for (const d of ['e', 'm', 'h']) for (const it of (B[c]?.[d] || [])) { const a = String(it?.[1] || '').trim(); if (/^[A-Za-z][A-Za-z ]{3,13}$/.test(a) && a.split(' ').length <= 2 && !/^(true|false|none|both|neither|yes|no)\b/i.test(a)) out.push([c, a.toUpperCase()]); } } catch { }
      hmPool = out.length >= 20 ? out : HM_FALLBACK; return hmPool;
    }
    const FREQ = 'ETAOINSRHLDCUMFPGWYBVKXJQZ';
    const hm = {
      name: 'Hangman', marks: ['Player 1', 'Player 2'],
      init: () => { const [cat, wd] = pickR(hmWords()); return { wd, cat, gl: '', x: 0, sc: [0, 0] }; },
      move(st, m) {
        const L = String(m || '').toUpperCase(); if (!/^[A-Z]$/.test(L) || st.gl.includes(L)) return null;
        const gl = st.gl + L, hits = [...st.wd].filter(ch => ch === L).length, sc = st.sc.slice();
        if (hits) { sc[st.t] += hits; const done = [...st.wd].every(ch => ch === ' ' || gl.includes(ch)); if (done) sc[st.t] += 3; return { gl, sc, same: !done, w: done ? winBy(sc) : null }; }
        const x = st.x + 1; return { gl, x, w: x >= 6 ? winBy(sc) : null };
      },
      cpuDelay: () => 900 + Math.random() * 600,
      cpu(st, seat, lv) {
        const left = [...FREQ].filter(c => !st.gl.includes(c));
        if (lv === 'e' || (lv === 'm' && Math.random() < .3)) return pickR(left);
        if (lv === 'h') {
          const W = st.wd, fits = w => w.length === W.length && [...w].every((ch, i) => W[i] === ' ' ? ch === ' ' : ch !== ' ' && (st.gl.includes(W[i]) ? ch === W[i] : !st.gl.includes(ch)));
          const cands = hmWords().map(x => x[1]).filter(fits);
          if (cands.length) { const cnt = {}; for (const w of cands) for (const ch of new Set(w)) if (ch !== ' ' && !st.gl.includes(ch)) cnt[ch] = (cnt[ch] || 0) + 1; const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; if (best) return best; }
        }
        return left[0];
      },
      view(st, seat, myTurn) {
        const shown = [...st.wd].map(ch => ch === ' ' ? '<i class="sp"></i>' : `<b>${st.gl.includes(ch) || st.w != null ? ch : ' '}</b>`).join('');
        const keys = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(L => { const used = st.gl.includes(L); return `<button type="button" class="key${used ? st.wd.includes(L) ? ' good' : ' bad' : ''}" ${go(myTurn && !used, L)}>${L}</button>`; }).join('');
        return `${score(st, st.sc)}<p class="center muted">Category: ${esc(st.cat)} · Misses: ${st.x} of 6 ${'\u{1F480}'.repeat(st.x)}</p><div class="hmw">${shown}</div><div class="keys">${keys}</div><p class="center muted">A right letter scores 1 point each time it appears, and you go again. Finishing the word scores 3 more.</p>`;
      }
    };

    /* Word Scramble race: first to unscramble 3 words wins */
    const WS_WORDS = ['PLANET', 'GUITAR', 'CASTLE', 'PIRATE', 'JUNGLE', 'ROCKET', 'WINTER', 'SUMMER', 'PUZZLE', 'DRAGON', 'BUTTER', 'CANDLE', 'FOREST', 'GARDEN', 'HAMMER', 'ISLAND', 'JACKET', 'KITTEN', 'LADDER', 'MARKET', 'NAPKIN', 'ORANGE', 'PEPPER', 'RABBIT', 'SILVER', 'TICKET', 'TURTLE', 'VIOLIN', 'WALRUS', 'YELLOW', 'ANCHOR', 'BANANA', 'BREEZE', 'CACTUS', 'COOKIE', 'DONKEY', 'FLOWER', 'GOBLIN', 'HELMET', 'JIGSAW', 'KETTLE', 'LEMON', 'MAGNET', 'NOODLE', 'OYSTER', 'PENCIL', 'RIDDLE', 'SADDLE', 'TOMATO', 'UMPIRE', 'VELVET', 'WIZARD', 'ZIPPER', 'TROPHY', 'BASKET', 'CHERRY', 'DINNER', 'FAMILY', 'PARROT', 'POCKET', 'SPIDER', 'STREAM', 'TRAVEL', 'UNICORN', 'VOLCANO', 'PICNIC', 'MUFFIN', 'PILLOW', 'SHADOW', 'SPRING', 'SUNDAE', 'TEACUP', 'THRONE', 'WALLET', 'MONKEY', 'BUCKET', 'PRINCE', 'CIRCUS', 'TIGER', 'PIZZA'];
    const wsMix = w => { for (let k = 0; k < 20; k++) { const s = shuf([...w]).join(''); if (s !== w) return s; } return w; };
    const wsNew = old => { const wd = pickR(WS_WORDS.filter(x => x !== old)); return { wd, sh: wsMix(wd) }; };
    const ws = {
      name: 'Word Scramble', marks: ['Player 1', 'Player 2'], simul: true,
      init: () => ({ ...wsNew(''), sc: [0, 0], ls: '' }),
      wants: () => true,
      cpuDelay: lv => (lv === 'h' ? 4000 : lv === 'm' ? 8000 : 13000) + Math.random() * 5000,
      move(st, m, seat) {
        if (m === '?skip') return { ...wsNew(st.wd), ls: 's,' + st.wd };
        if (String(m || '').toUpperCase().replace(/[^A-Z]/g, '') !== st.wd) return null;
        const sc = st.sc.slice(); sc[seat]++;
        return { ...wsNew(st.wd), sc, ls: seat + ',' + st.wd, w: sc[seat] >= 3 ? seat : null };
      },
      cpu: st => st.wd,
      status: () => 'Race! Type the word.',
      view(st, seat) {
        let ls = ''; if (st.ls) { const [who, w] = String(st.ls).split(','); ls = `<p class="center muted">${who === 's' ? `Skipped. It was ${esc(w)}.` : `${nmx(st, +who)} got it: ${esc(w)}`}</p>`; }
        return `${score(st, st.sc, 'First to 3: ')}<div class="wsw">${[...st.sh].map(c => `<b>${c}</b>`).join('')}</div>${ls}${seat >= 0 && st.w == null ? '<form data-f="mgws" class="two" style="gap:8px;align-items:end"><label>Unscramble it<input name="w" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" data-mgin="1"></label><button>Go</button></form><p class="center"><button type="button" class="ghost" data-a="mgm" data-m="?skip">Skip this word</button></p>' : ''}`;
      }
    };

    /* Reaction Duel: tap first when the pad turns green; tap early and your opponent scores. First to 3. */
    const rd = {
      name: 'Reaction Duel', marks: ['Player 1', 'Player 2'], simul: true,
      init: () => ({ go: 0, due: 0, cool: 0, sc: [0, 0], ls: '' }),
      wants: st => st.go === 1,
      cpuDelay: lv => lv === 'h' ? 270 + Math.random() * 110 : lv === 'm' ? 400 + Math.random() * 200 : 620 + Math.random() * 350,
      tick(st, now) { // runs on the host only
        if (st.go === 1) return false;
        if (!st.due) { st.due = now + 2200 + Math.random() * 3000; return true; }
        if (now >= st.due) { st.go = 1; st.due = 0; return true; }
        return st.due - now;
      },
      move(st, m, seat) {
        if (m !== 'tap' || Date.now() < (st.cool || 0)) return null;
        const early = st.go !== 1, win = early ? 1 - seat : seat, sc = st.sc.slice(); sc[win]++;
        return { sc, go: 0, due: Date.now() + 2500 + Math.random() * 3000, cool: Date.now() + 1200, ls: [win, early ? 'e' : 'f', seat].join(','), w: sc[win] >= 3 ? win : null };
      },
      cpu: () => 'tap',
      status: st => st.go === 1 ? 'GO GO GO!' : 'Get ready…',
      view(st, seat) {
        let ls = ''; if (st.ls) { const [w, how, who] = String(st.ls).split(','); ls = `<p class="center">${how === 'e' ? `${nmx(st, +who)} tapped too early! Point to ${nmx(st, +w)}.` : `${nmx(st, +w)} was faster! ⚡`}</p>`; }
        const pad = seat >= 0 && st.w == null ? `<button type="button" class="rdpad${st.go === 1 ? ' go' : ''}" data-a="mgm" data-m="tap">${st.go === 1 ? 'TAP!' : 'Wait for green…'}</button>` : `<div class="rdpad${st.go === 1 ? ' go' : ''}">${st.go === 1 ? 'GO!' : 'Waiting…'}</div>`;
        return `${score(st, st.sc, 'First to 3: ')}${pad}${ls}<p class="center muted">When the pad turns green, tap it first. Tap too early and your opponent gets the point.</p>`;
      }
    };
    return { db, man, bs, mm, rps, hl, hm, ws, rd };
  })();
  Object.assign(MG, MG2);
  const MG_KEYS = ['ttt', 'c4', 'ck', 'ch', 'db', 'man', 'bs', 'mm', 'rps', 'hl', 'hm', 'ws', 'rd'];
  const SPK_KEYS = MG_KEYS; // every 2-player mini game can be a Speakeasy tournament
  /* ---------- lobby mini games: computer player (runs in the browser; Easy = mostly random, Medium = short look-ahead, Hard = deeper search) ---------- */
  const MGAI = (() => {
    const pick = a => a[Math.random() * a.length | 0];
    const next = (g, st, m) => { const r = MG[g].move(st, m); if (!r) return null; const n = { ...st, ...r }; delete n.same; n.t = r.same ? st.t : 1 - st.t; if (r.w === undefined) n.w = null; return n; };
    const moves = (g, st) => MG[g].moves ? MG[g].moves(st) : g === 'ttt' ? [...st.b].map((x, i) => x === '.' ? i : -1).filter(i => i >= 0)
      : g === 'c4' ? [3, 2, 4, 1, 5, 0, 6].filter(c => st.b[c] === '.')
      : MG[g].legal(st, st.t).map(m => [m[0], m[1]]);
    const PV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    function evalFor(g, st, me) { // score from player me's point of view
      if (st.w != null) return st.w === 'd' ? 0 : st.w === me ? 100000 : -100000;
      if (MG[g].eval) return MG[g].eval(st, me);
      let s = 0;
      if (g === 'ch') for (let i = 0; i < 64; i++) { const x = st.b[i]; if (x === '.') continue; const p = x.toLowerCase(), r = i >> 3, c = i & 7, own = MG.ch.own(x, me); let v = PV[p]; if (p === 'p' || p === 'n') v += 12 - 3 * (Math.abs(3.5 - r) + Math.abs(3.5 - c)); if (p === 'p') v += (MG.ch.white(x) ? 6 - r : r - 1) * 4; s += own ? v : -v; }
      else if (g === 'ck') for (let i = 0; i < 64; i++) { const x = st.b[i]; if (x === '.') continue; const own = MG.ck.own(x, me), king = x === x.toUpperCase(), r = i >> 3; let v = king ? 170 : 100 + (x.toLowerCase() === 'r' ? 7 - r : r) * 3; s += own ? v : -v; }
      else if (g === 'c4') {
        const mine = 'RY'[me], theirs = 'RY'[1 - me];
        for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const cells = []; for (let k = 0; k < 4; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= 6 || cc < 0 || cc >= 7) break; cells.push(st.b[rr * 7 + cc]); }
          if (cells.length < 4) continue;
          const a = cells.filter(x => x === mine).length, b = cells.filter(x => x === theirs).length;
          if (a && !b) s += [0, 1, 6, 40][a]; else if (b && !a) s -= [0, 1, 7, 50][b];
        }
        for (let r = 0; r < 6; r++) { if (st.b[r * 7 + 3] === mine) s += 4; else if (st.b[r * 7 + 3] === theirs) s -= 4; }
      }
      return s;
    }
    function search(g, st, depth, a, b, me, deadline) {
      if (st.w != null || depth === 0 || Date.now() > deadline) return evalFor(g, st, me) * (st.w != null ? 1 + depth : 1);
      const ms = moves(g, st); if (!ms.length) return evalFor(g, st, me);
      const maxing = st.t === me;
      let best = maxing ? -Infinity : Infinity;
      for (const m of ms) {
        const n = next(g, st, m); if (!n) continue;
        const v = search(g, n, n.t === st.t ? depth : depth - 1, a, b, me, deadline);
        if (maxing) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
        if (b <= a) break;
      }
      return best;
    }
    const DEPTH = { ttt: [0, 2, 9], c4: [0, 2, 6], ck: [0, 2, 6], ch: [0, 1, 3], man: [0, 2, 7] };
    function move(g, st, lv) {
      const ms = moves(g, st); if (!ms.length) return null;
      const L = lv === 'h' ? 2 : lv === 'm' ? 1 : 0, me = st.t;
      if (L === 0) { // easy: grabs a win or a capture now and then, otherwise random
        if (Math.random() < .5) for (const m of ms) { const n = next(g, st, m); if (n && n.w === me) return m; }
        if ((g === 'ch' || g === 'ck') && Math.random() < .4) { const cap = ms.filter(m => g === 'ck' ? Math.abs(m[0] - m[1]) > 9 : st.b[m[1]] !== '.'); if (cap.length) return pick(cap); }
        return pick(ms);
      }
      const deadline = Date.now() + (L === 2 ? 1000 : 300), depth = DEPTH[g][L];
      let best = [], bv = -Infinity;
      for (const m of ms) {
        const n = next(g, st, m); if (!n) continue;
        let v = search(g, n, n.t === st.t ? depth : depth - 1, -Infinity, Infinity, me, deadline);
        if (L === 1) v += Math.random() * (g === 'ch' ? 40 : 6); // medium: a bit of randomness
        if (v > bv + 0.001) { bv = v; best = [m]; } else if (Math.abs(v - bv) <= 0.001) best.push(m);
      }
      return best.length ? pick(best) : pick(ms);
    }
    return { move };
  })();

  /* ---------- typed answers (fill in the blank): forgiving match ---------- */
  const norm = v => String(v ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/^\s*(the|a|an)\s+/, '').replace(/\s+/g, ' ').trim();
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[b.length];
  }
  function matchAnswer(typed, answer, alts = []) {
    const t = norm(typed); if (!t) return false;
    for (const a of [answer, ...(alts || [])].map(norm).filter(Boolean)) {
      if (t === a || t.replace(/ /g, '') === a.replace(/ /g, '')) return true;
      if (/\d/.test(a)) continue; // numbers must match exactly
      const allow = a.length >= 8 ? 2 : a.length >= 4 ? 1 : 0;
      if (allow && lev(t, a) <= allow) return true;
    }
    return false;
  }

  /* ---------- avatars (shared with solo: window.TT_AVATARS = [{id,label,svg}], localStorage tt_avatar = id, tt_name) ---------- */
  const avatars = () => (Array.isArray(window.TT_AVATARS) ? window.TT_AVATARS.filter(a => a && a.id != null) : []);
  const lsRaw = k => { try { const v = localStorage.getItem(k); if (v == null) return null; try { const j = JSON.parse(v); return typeof j === 'string' || typeof j === 'number' ? String(j) : v; } catch { return v; } } catch { return null; } };
  const lsPut = (k, v) => { try { const old = localStorage.getItem(k); localStorage.setItem(k, old && old.startsWith('"') ? JSON.stringify(v) : String(v)); } catch { } };
  const AV_COL = ['#e84a5f', '#2a7de1', '#e8a317', '#22a06b', '#9b5de5', '#f15bb5', '#00bbf9', '#fb5607'];
  function avatarHTML(id, n, size = 32, pid) {
    if (String(id) === 'custom') { const img = (pid && AVIMG[pid]) || ((!pid || pid === myId) ? localImg() : null); if (okImg(img)) return `<span class="av" style="width:${size}px;height:${size}px"><img src="${img}" alt=""></span>`; }
    const a = avatars().find(x => String(x.id) === String(id) && String(x.id) !== 'custom');
    if (a && typeof a.svg === 'string') return `<span class="av" style="width:${size}px;height:${size}px">${a.svg}</span>`; // svg is the page's own artwork, not player input
    const h = [...String(n || '?')].reduce((t, c) => t + c.charCodeAt(0), 0);
    return `<span class="av av0" style="width:${size}px;height:${size}px;background:${AV_COL[h % AV_COL.length]};font-size:${size * .5}px">${esc((String(n || '?').trim()[0] || '?').toUpperCase())}</span>`;
  }
  const myTitle = () => { try { const b = typeof window.TT_BADGES === 'function' ? window.TT_BADGES() : []; const l = Array.isArray(b) && b.length ? b[b.length - 1]?.label : ''; return l ? String(l).slice(0, 24) : null; } catch { return null; } };
  const myCatch = () => { const c = String(lsRaw('tt_catch') || '').trim().slice(0, 40); return c || null; };
  const myAv = () => { const v = lsRaw('tt_avatar'); if (v === 'custom' && okImg(localImg())) return 'custom'; const L = avatars().filter(a => String(a.id) !== 'custom'); return v != null && L.some(a => String(a.id) === v) ? v : (L[0] ? String(L[0].id) : ''); };
  /* custom avatars: tt_avatar = 'custom' + tt_avatar_img (data URL). In live rooms they travel apart from the game state. */
  const AVIMG = {};
  const okImg = u => typeof u === 'string' && u.length < 12000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
  const localImg = () => { try { const u = localStorage.getItem('tt_avatar_img'); return okImg(u) ? u : null; } catch { return null; } };
  function shrinkImg(u, px = 64, q = .6) {
    return new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); res(c.toDataURL('image/jpeg', q)); }; im.onerror = () => res(null); im.src = u; });
  }
  let avRoom = null;
  async function avJoin(code) {
    await avLeave();
    const img = me.v === 'custom' ? localImg() : null, small = img ? await shrinkImg(img) : null;
    if (small) AVIMG[myId] = small;
    try {
      if (room?._fb) {
        if (mode !== 'player') { if (small) await room.hostAvatar(me.n, small); } // host() sets mode after this runs
        else if (small) await presence({ img: small });
        avRoom = { leave: async () => { } };
      } else if (roomNs?.join) {
        const r = await roomNs.join('tt-' + code.toLowerCase() + '-av');
        const off = r.onPeers(ch => { let any = false; for (const p of ch.peers) { const pr = p.presence || {}; if (typeof pr.id === 'string' && okImg(pr.img) && AVIMG[pr.id] !== pr.img) { AVIMG[pr.id.slice(0, 24)] = pr.img; any = true; } } if (any && view) render(view.raw, view.recv, true); });
        if (small) await r.presence({ id: myId, img: small });
        avRoom = { leave: async () => { off(); await r.leave(); } };
      }
    } catch (e) { console.warn('[TTMP] avatar', e); }
  }
  async function avLeave() { const r = avRoom; avRoom = null; try { await r?.leave(); } catch { } }

  /* emoji reactions + confetti (presence rx: {e, t, n}) */
  const RX = ['👏', '😂', '😮', '🔥', '🎉', '❤️', '🤯', '👎'];
  const SND = [['horn', '📯', 'Air horn'], ['drum', '🥁', 'Drum roll'], ['sad', '🎺', 'Sad trombone'], ['ding', '🔔', 'Ding'], ['boo', '👻', 'Boo']];
  const sndOk = e => typeof e === 'string' && e.startsWith('s:') && SND.some(x => x[0] === e.slice(2));
  function playSnd(k) {
    if (store.get('mute')) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime, out = actx.createGain(); out.gain.value = .22; out.connect(actx.destination);
      const tone = (type, f0, f1, at, d, vol = 1) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0 + at); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + at + d); g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + .02); g.gain.setValueAtTime(vol, t0 + at + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); o.connect(g).connect(out); o.start(t0 + at); o.stop(t0 + at + d + .05); };
      const noise = (at, d, vol) => { const n = actx.createBuffer(1, Math.ceil(actx.sampleRate * d), actx.sampleRate), ch = n.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length); const src = actx.createBufferSource(), g = actx.createGain(); src.buffer = n; g.gain.value = vol; src.connect(g).connect(out); src.start(t0 + at); };
      if (k === 'horn') for (const [at, d] of [[0, .18], [.22, .18], [.44, .5]]) { tone('sawtooth', 466, 466, at, d); tone('sawtooth', 233, 233, at, d, .6); }
      else if (k === 'drum') { for (let i = 0; i < 18; i++) noise(i * .06, .05, .5 + i / 30); noise(1.15, .9, 1.2); tone('triangle', 90, 60, 1.15, .4); }
      else if (k === 'sad') { [[392, 0, .35], [370, .38, .35], [349, .76, .35]].forEach(([f, at, d]) => tone('sawtooth', f, f, at, d, .7)); tone('sawtooth', 330, 300, 1.14, 1, .7); }
      else if (k === 'ding') { tone('sine', 1320, 1320, 0, 1.2); tone('sine', 2640, 2640, 0, .5, .3); }
      else if (k === 'boo') { tone('sine', 180, 110, 0, 1.1); tone('triangle', 186, 112, 0, 1.1, .5); }
    } catch { }
  }
  const rxSeen = new Map(); let rxLast = 0;
  function sendReaction(e) {
    const snd = sndOk(e);
    if ((!RX.includes(e) && !snd) || Date.now() - rxLast < (snd ? 1500 : 600) || !room) return;
    rxLast = Date.now();
    if (snd) { const x = SND.find(x => x[0] === e.slice(2)); playSnd(x[0]); presence({ rx: { e, t: Date.now(), n: String(me.n || (mode === 'host' ? 'Host' : 'Player')).slice(0, 16) } }); floatEmoji(x[1], 'You', myId); return; }
    const rx = { e, t: Date.now(), n: String(me.n || (mode === 'host' ? 'Host' : 'Player')).slice(0, 16) };
    presence({ rx }); floatEmoji(e, 'You', myId);
  }
  /* waiting-room chat: everyone keeps their last few messages in their own presence (cm), so no new database paths are needed */
  const CHAT = new Map(); let chatSeen = 0;
  const QUICK = ['Ready when you are!', 'One sec!', 'Let\u2019s go!', 'Who else is coming?'];
  function chatAdd(from, c, mine) {
    if (!c || typeof c.x !== 'string' || !c.x.trim()) return false;
    const t = Number(c.t) || 0, k = from + ':' + t; if (CHAT.has(k)) return false;
    CHAT.set(k, { t, x: c.x.slice(0, 120), n: String(c.n || '').slice(0, 16) || 'Player', from, mine });
    if (CHAT.size > 60) [...CHAT.entries()].sort((a, b) => a[1].t - b[1].t).slice(0, CHAT.size - 60).forEach(([k]) => CHAT.delete(k));
    return true;
  }
  function chatSend(x) {
    x = String(x || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!x || !room || !mode || me.tv || !view || view.ph !== 'lobby') return false;
    const now = Date.now(); if (now - (me.chatT || 0) < 1000) return false; me.chatT = now;
    const c = { t: now, x, n: String(me.n || (mode === 'host' ? 'Host' : 'Player')).slice(0, 16) };
    me.cm = [...(me.cm || []), c].slice(-4); presence({ cm: me.cm });
    chatAdd(mode === 'host' ? 'host' : myId, c, true); chatRender(); return true;
  }
  function chatOnPeers(peers) {
    let nw = false;
    for (const p of peers) {
      if (p.sameTab) continue;
      const pr = p.presence || {}, from = pr.r === 'h' ? 'host' : pr.id;
      if (typeof from !== 'string' || !Array.isArray(pr.cm)) continue;
      for (const c of pr.cm.slice(-4)) if (chatAdd(from, c, false)) nw = true;
    }
    if (nw) chatRender();
  }
  function chatRender() {
    const l = ui && $('#tt-chatl', ui); if (!l) return;
    const mu = (mode === 'host' ? H?.mu : view?.mu) || [];
    const ms = [...CHAT.values()].filter(c => c.from === 'host' || !mu.includes(c.from)).sort((a, b) => a.t - b.t).slice(-30);
    const h = ms.length ? ms.map(c => `<div class="cmsg${c.mine ? ' me' : ''}"><b>${esc(c.mine ? 'You' : c.n + (c.from === 'host' ? ' (host)' : ''))}</b> ${esc(c.x)}</div>`).join('') : '<p class="muted center">No messages yet. Say hi!</p>';
    if (l.dataset.h !== h) { const end = !l.dataset.h || l.scrollHeight - l.scrollTop - l.clientHeight < 40; l.innerHTML = h; l.dataset.h = h; if (end) l.scrollTop = l.scrollHeight; }
    const last = ms.reduce((m, c) => Math.max(m, c.mine ? 0 : c.t), 0);
    if (last > chatSeen) { if (chatSeen) sfx('pick'); chatSeen = last; }
  }
  function chatCardHTML() {
    return `<div class="card chat"><h3>\u{1F4AC} Waiting-room chat</h3><div id="tt-chatl" class="chatl"></div>${me.tv ? '' : `<div class="quick">${QUICK.map(q => `<button type="button" class="ghost" data-a="qchat" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div><form data-f="chat" class="chatf"><input name="x" maxlength="120" autocomplete="off" placeholder="Type a message\u2026" value="${esc(me.chatDraft || '')}"><button>Send</button></form>`}</div>`;
  }
  function lobbyRc(s) {
    if (mode !== 'player' || !s.rc || me.rcSeen === s.rc) return;
    const first = me.rcSeen == null; me.rcSeen = s.rc; if (first && Date.now() - s.rc > 15000) return; // joined long after the check: don't nudge
    if (me.rdK !== s.lb && !me.tv) { floatEmoji('\u{1F514}', 'Ready check! Tap Ready', null); sfx('board'); ui?.querySelector('.readybtn')?.classList.add('nudge'); setTimeout(() => ui?.querySelector('.readybtn')?.classList.remove('nudge'), 2500); }
  }
  function readyHTML(s) { // everyone who plays (the host too, and even alone) gets a big Ready button; the host also sees who's ready
    if (me.tv) return '';
    const pl = (s.pl || []).filter(p => p.on), mine = pl.find(p => p.id === myId);
    const on = mode === 'host' ? !!H?.pl?.[myId]?.rd : me.rdK === s.lb, r = pl.filter(p => p.rd).length;
    const btn = mode === 'player' || mine ? `<button type="button" class="readybtn${on ? ' on' : ''}" data-a="ready">${on ? '\u2714\uFE0F I\u2019m ready! <small>(tap to undo)</small>' : '\u2714\uFE0F Ready up'}</button>` : '';
    const all = pl.length > 0 && r === pl.length, k = s.lb + ':' + pl.length;
    if (mode === 'host') { if (all && pl.length > 1 && me.allRd !== k) { me.allRd = k; sfx('board'); } else if (!all) me.allRd = null; }
    const wait = pl.filter(p => !p.rd).map(p => p.id === myId ? 'you' : p.n);
    const bar = !pl.length ? '' : `<div class="readybar${all ? ' all' : ''}"><span>${all ? (mode === 'host' ? `\u{1F389} Everyone\u2019s ready! Scroll down and tap <b>Start game</b>.</span><button type="button" class="gostart" data-a="gostart">\u2B07\uFE0F Take me to Start game</button><span>` : '\u{1F389} Everyone\u2019s ready! Waiting for the host to start.') : `\u2705 ${r} of ${pl.length} ready`}</span>${mode === 'host' && !all && pl.some(p => p.id !== myId && !p.rd) ? `<button type="button" class="ghost" data-a="rcheck">\u{1F514} Ready check</button>` : ''}${!all && r ? `<small class="muted">Waiting on ${esc(wait.slice(0, 6).join(', '))}</small>` : ''}</div>`;
    return btn + bar;
  }
  function fxOnPeers(peers) {
    for (const p of peers) {
      if (p.sameTab) continue;
      const rx = p.presence?.rx, key = p.peer, t = Number(rx?.t) || 0;
      if (!rxSeen.has(key)) { rxSeen.set(key, t); continue; } // first sight: remember, don't replay an old reaction
      if (!rx || (!RX.includes(rx.e) && !sndOk(rx.e))) continue;
      if (rxSeen.get(key) === t) continue;
      rxSeen.set(key, t);
      const from = p.presence?.r === 'h' ? 'host' : p.presence?.id;
      if (from !== 'host' && (mode === 'host' ? (H?.mu || []) : (view?.mu || [])).includes(from)) continue; // the host muted this player
      if (sndOk(rx.e)) { const x = SND.find(x => x[0] === rx.e.slice(2)); playSnd(x[0]); floatEmoji(x[1], String(rx.n || '').slice(0, 16), p.presence?.id); }
      else floatEmoji(rx.e, String(rx.n || '').slice(0, 16), p.presence?.id);
    }
  }
  function fxLayer() { let l = document.getElementById('ttfx'); if (!l) { l = document.createElement('div'); l.id = 'ttfx'; document.body.appendChild(l); } return l; }
  function floatEmoji(e, n, pid) {
    if (!ui) return;
    const tile = pid && ui.querySelector(`[data-v="${window.CSS.escape(pid)}"]`), r = tile?.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'ttfl';
    el.style.left = (r ? r.left + r.width / 2 - 20 : 20 + Math.random() * (innerWidth - 80)) + 'px';
    el.style.top = (r ? r.top + r.height / 2 : innerHeight - 120) + 'px';
    const em = document.createElement('b'); em.textContent = e; const lb = document.createElement('small'); lb.textContent = n;
    el.append(em, lb); fxLayer().appendChild(el); setTimeout(() => el.remove(), 2600);
    if (e === '🎉') confetti(60);
  }
  function confetti(n = 120) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const L = fxLayer(), cols = ['#ffcf33', '#e84a5f', '#2a7de1', '#22a06b', '#9b5de5', '#f15bb5'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i'); c.className = 'ttcf';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDuration = 1.8 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * .5 + 's';
      c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); c.style.transform = `rotate(${Math.random() * 360}deg)`;
      L.appendChild(c); setTimeout(() => c.remove(), 4200);
    }
  }

  /* avatar editor: draw, or take a photo where a camera is allowed. TTMP.editAvatar(onDone) */
  function editAvatar(onDone) {
    ensureCSS();
    const wrap = document.createElement('div'); wrap.className = 'ttmp ttav-ed'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-label', 'Make your avatar');
    const cols = ['#000000', '#ffffff', '#e84a5f', '#ff9f1c', '#ffcf33', '#22a06b', '#2a7de1', '#9b5de5', '#f15bb5', '#8d5524', '#f1c27d'];
    const camOk = !!(navigator.mediaDevices?.getUserMedia) && !(window.claude?.use && !window.TT_FIREBASE);
    wrap.innerHTML = `<main><h2>Make your avatar</h2><div class="avwrap"><canvas width="240" height="240"></canvas><video playsinline muted hidden></video></div>
<div class="pal">${cols.map((c, i) => `<button type="button" class="sw${i === 0 ? ' on' : ''}" data-col="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div>
<div class="pu"><button type="button" class="ghost" data-sz="4">Thin</button><button type="button" class="ghost" data-sz="10">Medium</button><button type="button" class="ghost" data-sz="22">Thick</button><button type="button" class="ghost" data-fill>Fill background</button><button type="button" class="ghost" data-clear>Clear</button></div>
<div class="pu"><button type="button" class="ghost" data-up>Upload a photo</button>${camOk ? '<button type="button" class="ghost" data-cam>Use camera</button>' : ''}<input type="file" accept="image/*" hidden data-file></div>
<div class="pu"><button type="button" class="ghost" data-cancel>Cancel</button><button type="button" data-save>Save avatar</button></div><p class="muted center" data-msg></p></main>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('canvas'), cx = cv.getContext('2d'), vid = wrap.querySelector('video'), msg = wrap.querySelector('[data-msg]');
    let col = '#000000', sz = 10, down = false, last = null, stream = null;
    cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 240, 240);
    const old = localImg(); if (old) { const im = new Image(); im.onload = () => cx.drawImage(im, 0, 0, 240, 240); im.src = old; }
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 240 / r.width, (e.clientY - r.top) * 240 / r.height]; };
    cv.addEventListener('pointerdown', e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); dot(last); });
    cv.addEventListener('pointermove', e => { if (!down) return; const p = pos(e); cx.strokeStyle = col; cx.lineWidth = sz; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(...last); cx.lineTo(...p); cx.stroke(); last = p; });
    cv.addEventListener('pointerup', () => { down = false; });
    const dot = p => { cx.fillStyle = col; cx.beginPath(); cx.arc(p[0], p[1], sz / 2, 0, 7); cx.fill(); };
    const fileIn = wrap.querySelector('[data-file]');
    fileIn.addEventListener('change', () => {
      const f = fileIn.files?.[0]; fileIn.value = ''; if (!f) return;
      if (!/^image\//.test(f.type)) { msg.textContent = 'That file isn\u2019t a picture. Try a photo (JPG or PNG).'; return; }
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const w = im.naturalWidth, h = im.naturalHeight, m = Math.min(w, h); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 240, 240); cx.drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, 240, 240); URL.revokeObjectURL(url); stopCam(); msg.textContent = 'Photo added. You can draw on top of it too.'; };
      im.onerror = () => { URL.revokeObjectURL(url); msg.textContent = 'Couldn\u2019t open that picture. Try another one.'; };
      im.src = url;
    });
    const stopCam = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; vid.hidden = true; cv.hidden = false; };
    const close = v => { stopCam(); wrap.remove(); if (typeof onDone === 'function') onDone(v); };
    wrap.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.col) { col = b.dataset.col; wrap.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === b)); }
      else if (b.dataset.sz) sz = +b.dataset.sz;
      else if (b.hasAttribute('data-fill')) { cx.fillStyle = col; cx.fillRect(0, 0, 240, 240); }
      else if (b.hasAttribute('data-clear')) { cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 240, 240); }
      else if (b.hasAttribute('data-up')) fileIn.click();
      else if (b.hasAttribute('data-cam')) {
        if (!stream) {
          try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } } }); vid.srcObject = stream; vid.hidden = false; cv.hidden = true; await vid.play(); b.textContent = 'Take photo'; }
          catch { msg.textContent = 'The camera isn\u2019t available here, so draw one instead.'; }
        } else {
          const w = vid.videoWidth, h = vid.videoHeight, m = Math.min(w, h);
          cx.save(); cx.translate(240, 0); cx.scale(-1, 1); cx.drawImage(vid, (w - m) / 2, (h - m) / 2, m, m, 0, 0, 240, 240); cx.restore();
          stopCam(); b.textContent = 'Retake photo'; msg.textContent = 'You can draw on top of your photo too.';
        }
      }
      else if (b.hasAttribute('data-cancel')) close(null);
      else if (b.hasAttribute('data-save')) {
        const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d').drawImage(cv, 0, 0, 96, 96);
        const u = c.toDataURL('image/jpeg', .8);
        try { localStorage.setItem('tt_avatar_img', u); } catch { }
        lsPut('tt_avatar', 'custom'); me.v = 'custom';
        close(u);
      }
    });
  }


  /* ---------- tie breaker: closest number wins ---------- */
  const TB_SECS = 30;
  const TB_BANK = [
    ['How many bones are in the adult human body?', 206], ['How many keys are on a standard piano?', 88],
    ['In what year did the Titanic sink?', 1912], ['How many countries are members of the United Nations?', 193],
    ['How tall is Mount Everest, in feet?', 29032], ['In what year did people first land on the Moon?', 1969],
    ['How many minutes are in one week?', 10080], ['How many days does Mars take to orbit the Sun (in Earth days)?', 687],
    ['How many episodes of Friends were made?', 236], ['In what year was Google founded?', 1998],
    ['How many elements are on the periodic table?', 118], ['How many seconds are in one day?', 86400],
    ['In what year was the US Declaration of Independence signed?', 1776], ['In what year did the first iPhone go on sale?', 2007],
    ['How tall is the Statue of Liberty from the ground to the tip of the torch, in feet?', 305], ['How many tiles are in a standard English Scrabble set?', 100],
    ['How many dots are there in total on a pair of standard dice?', 42], ['At what temperature does water boil at sea level, in degrees Fahrenheit?', 212],
    ['On average, how many miles is the Moon from Earth?', 238855], ['How many time zones does Russia have?', 11],
    ['How many teeth does an adult with a full set have?', 32], ['How many squares are on a chessboard (just the 64 small ones count)?', 64],
    ['In what year did the Berlin Wall fall?', 1989], ['How many cards are in a standard deck, without jokers?', 52],
    ['How many hearts does an octopus have?', 3], ['How many legs does a lobster have?', 10],
    ['How fast does light travel, in kilometres per second (to the nearest thousand)?', 300000], ['How many years did the Hundred Years’ War actually last?', 116]
  ];
  const tbBank = () => (Array.isArray(window.TT_TIEBREAK) && window.TT_TIEBREAK.length ? window.TT_TIEBREAK : TB_BANK);

  /* ---------- sound ---------- */
  let actx;
  function sfx(name) {
    if (typeof window.TT_SFX === 'function') { try { window.TT_SFX(name); } catch { } return; }
    if (store.get('mute')) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const seq = { join: [[660, .08], [880, .1]], tick: [[1200, .03]], pick: [[520, .06]], right: [[660, .09], [880, .09], [1320, .16]], wrong: [[220, .22]], reveal: [[440, .08]], board: [[523, .1], [659, .1], [784, .18]], win: [[523, .12], [659, .12], [784, .12], [1047, .35]] }[name];
      if (!seq) return;
      let t = actx.currentTime;
      for (const [f, d] of seq) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = name === 'wrong' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + .02); t += d;
      }
    } catch { }
  }

  /* ---------- room transport ---------- */
  let roomNs = null, roomP = null;
  function getRoomNs() {
    if (roomP) return roomP;
    if (window.TT_FIREBASE && location.hash !== '#mock') roomP = firebaseRoom(window.TT_FIREBASE).catch(e => { console.warn('[TTMP] firebase', e); return null; });
    else if (location.hash === '#mock' || !window.claude?.use) roomP = Promise.resolve(location.hash === '#mock' ? mockRoom() : null);
    else roomP = Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 20000))]).catch(() => null);
    return roomP.then(r => (roomNs = r));
  }
  /* Firebase Realtime Database transport (used when the page is hosted outside Claude and window.TT_FIREBASE holds the web config).
   * Same calls as a named room. Paths: rooms/CODE/host = {s, at} (host), rooms/CODE/players/PID = {r, id, n, a} (each player). */
  function loadScript(src) { return new Promise((res, rej) => { const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(e); }); }
  async function firebaseRoom(cfg) {
    const V = cfg.sdkBase || 'https://www.gstatic.com/firebasejs/10.14.1/';
    if (!window.firebase?.database) { await loadScript(V + 'firebase-app-compat.js'); await loadScript(V + 'firebase-database-compat.js'); }
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg), fdb = app.database();
    if (cfg.emulator) fdb.useEmulator(cfg.emulator[0], cfg.emulator[1]);
    let conn = false; const connFns = new Set();
    fdb.ref('.info/connected').on('value', v => { conn = !!v.val(); connFns.forEach(f => f(conn)); });
    return {
      _db: fdb,
      async join(name) {
        const code = name.replace(/^tt-/, '').toUpperCase(), base = fdb.ref('rooms/' + code);
        let mine = {}, myRef = null, hostRaw = null, playersRaw = {}, list = Object.freeze([]);
        const cache = new Map(), fns = new Set(), offs = [];
        const mk = (peer, pr, isMe) => {
          const j = JSON.stringify(pr), c = cache.get(peer);
          if (c && c.j === j && c.p.isMe === isMe) return c.p;
          const p = Object.freeze({ peer, by: null, isMe, sameTab: isMe, kind: 'viewer', guest: false, presence: Object.freeze(pr), updatedAt: Date.now() });
          cache.set(peer, { j, p }); return p;
        };
        const rebuild = () => {
          const out = [];
          if (hostRaw && hostRaw.s) { const st = { ...hostRaw.s, pl: hostRaw.s.pl || [] }; out.push(mk('host', { r: 'h', s: st, rx: hostRaw.rx || null, cm: hostRaw.cm || null }, mine.r === 'h')); }
          let avChanged = false;
          for (const pid in playersRaw) { const v = playersRaw[pid] || {}; if (okImg(v.img)) { if (AVIMG[pid] !== v.img) avChanged = true; AVIMG[pid] = v.img; } else if (pid !== myId && AVIMG[pid]) { delete AVIMG[pid]; avChanged = true; } if (v.ho) continue; out.push(mk('p-' + pid, { r: 'p', id: pid, n: v.n, v: v.v || '', a: v.a || null, pu: v.pu || null, bz: v.bz || null, wg: v.wg || null, rx: v.rx || null, tp: v.tp || null, ti: v.ti || null, cp: v.cp || null, mg: v.mg || null, cm: v.cm || null, rd: v.rd || null }, mine.r === 'p' && pid === myId)); }
          list = Object.freeze(out);
          fns.forEach(f => { try { f({ peers: list, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } });
          if (avChanged) setTimeout(() => { if (view) render(view.raw, view.recv, true); });
        };
        const hv = base.child('host').on('value', v => { hostRaw = v.val(); rebuild(); });
        const pv = base.child('players').on('value', v => { playersRaw = v.val() || {}; rebuild(); });
        offs.push(() => base.child('host').off('value', hv), () => base.child('players').off('value', pv));
        let lastVal = null, dropped = false; // a phone that locks or loses signal gets its record removed by the server; put it back on reconnect so the score and seat carry on
        const reconn = c => { if (!c) { dropped = true; return; } if (dropped && myRef && lastVal) { dropped = false; myRef.onDisconnect().remove(); myRef.set(lastVal).catch(e => console.warn('[TTMP] rejoin', e)); } };
        connFns.add(reconn); offs.push(() => connFns.delete(reconn));
        return {
          name, _fb: base,
          async presence(patch) {
            mine = { ...mine }; for (const k in patch) patch[k] === null ? delete mine[k] : mine[k] = patch[k];
            if (mine.r === 'h') {
              if (!myRef) { myRef = base.child('host'); myRef.onDisconnect().remove(); }
              await myRef.set(lastVal = { s: JSON.parse(JSON.stringify(mine.s)), at: firebase.database.ServerValue.TIMESTAMP, rx: mine.rx || null, cm: mine.cm || null });
            } else if (mine.r === 'p') {
              if (!myRef) { myRef = base.child('players/' + myId); myRef.onDisconnect().remove(); }
              await myRef.set(lastVal = { img: okImg(mine.img) ? mine.img : null, n: String(mine.n || 'Player').slice(0, 16), v: String(mine.v || '').slice(0, 24), a: mine.a || null, pu: mine.pu || null, bz: mine.bz || null, wg: mine.wg || null, rx: mine.rx || null, tp: mine.tp || null, ti: mine.ti || null, cp: mine.cp || null, mg: mine.mg || null, cm: mine.cm || null, rd: mine.rd || null });
            }
          },
          async hostAvatar(n, img) { const r = base.child('players/' + myId); if (!img) return r.remove(); r.onDisconnect().remove(); return r.set({ n: String(n || 'Host').slice(0, 16), img, ho: 1 }); },
          peers: () => list,
          onPeers(f) { fns.add(f); setTimeout(() => f({ peers: list, joined: list, left: [], updated: [] })); return () => fns.delete(f); },
          connected: () => conn,
          onConnection(f) { connFns.add(f); setTimeout(() => f(conn)); return () => connFns.delete(f); },
          async leave() { offs.forEach(o => o()); fns.clear(); if (mine.r === 'h') base.child('players/' + myId).remove().catch(() => { }); if (myRef) { try { myRef.onDisconnect().cancel(); await myRef.remove(); } catch { } } myRef = null; }
        };
      }
    };
  }

  /* local-only test double (BroadcastChannel between tabs), used only with #mock */
  function mockRoom() {
    const peer = rid(8);
    return {
      async join(name) {
        const bc = new BroadcastChannel('ttmock-' + name), peers = new Map(), fns = new Set();
        let mine = {};
        const fire = () => { const ps = Object.freeze([...peers.values()]); fns.forEach(f => f({ peers: ps, joined: [], left: [], updated: [] })); };
        const put = (p, pr) => peers.set(p, Object.freeze({ peer: p, by: null, isMe: p === peer, sameTab: p === peer, kind: 'viewer', guest: false, presence: Object.freeze(pr), updatedAt: Date.now() }));
        bc.onmessage = e => { const m = e.data; if (m.t === 'p') { put(m.peer, m.pr); fire(); } else if (m.t === 'hello') { bc.postMessage({ t: 'p', peer, pr: mine }); } else if (m.t === 'bye') { peers.delete(m.peer); fire(); } };
        put(peer, mine); bc.postMessage({ t: 'hello' });
        addEventListener('beforeunload', () => bc.postMessage({ t: 'bye', peer }));
        return {
          name, async presence(patch) { mine = { ...mine }; for (const k in patch) patch[k] === null ? delete mine[k] : mine[k] = JSON.parse(JSON.stringify(patch[k])); if (JSON.stringify(mine).length > 4096) throw { code: 'invalid_argument' }; put(peer, mine); bc.postMessage({ t: 'p', peer, pr: mine }); setTimeout(fire); },
          peers: () => Object.freeze([...peers.values()]),
          onPeers(f) { fns.add(f); setTimeout(fire); return () => fns.delete(f); },
          connected: () => true, onConnection(f) { setTimeout(() => f(true)); return () => { }; },
          async leave() { bc.postMessage({ t: 'bye', peer }); bc.close(); }
        };
      }
    };
  }

  /* ---------- state ---------- */
  let ui, room = null, offPeers = null, mode = null; // mode: 'host' | 'player'
  let H = null;   // host-only authoritative state
  let view = null; // last state seen (host or player)
  let me = { n: lsRaw('tt_name') || store.get('name') || '', a: null, v: '', pu: null };
  let lastLc = 0, tapT = null;
  let hostPeerSeen = 0, tickT = null, lastPhaseKey = '', revealT = null;

  const presence = p => room?.presence(p).catch(e => console.warn('[TTMP] presence', e?.code || e));

  /* ---- host logic ---- */
  function newHost(code, cfg, playing) {
    H = { v: VER, code, ph: 'lobby', cfg, rd: 0, qi: 0, qs: [], used: new Set(), pl: {}, ans: {}, dl: 0, left: 0, paused: false, playing, seq: 0, started: Date.now() };
    H.pu = {}; H.mu = []; H.kk = []; H.taps = {}; H.lb = 1; H.sx = {};
    if (playing) H.pl[myId] = { n: me.n || 'Host', v: me.v, sc: 0, last: null, on: true, used: '', ti: myTitle(), cp: myCatch() };
  }
  const curKey = () => H.rd + '.' + H.qi;
  function snap() {
    const q = H.qs[H.qi], st = { v: VER, code: H.code, ph: H.ph, cfg: H.cfg, rd: H.rd, qi: H.qi, n: QPR, paused: H.paused, seq: ++H.seq };
    if (q && (H.ph === 'q' || H.ph === 'rev')) { st.q = q.ty === 't' ? { t: q.t, ty: 't', c: q.c, d: q.d } : { t: q.t, o: q.o, c: q.c, d: q.d }; if (q.p) st.q.p = q.p; if (H.ph === 'rev') { if (q.ty === 't') st.q.ans = q.ans; else st.q.k = q.k; } }
    st.left = H.ph === 'q' || H.ph === 'tb' || H.ph === 'wg' ? Math.max(0, H.paused ? H.left : H.dl - Date.now()) : 0;
    if (H.ph === 'tb') st.tot = TB_SECS * 1000;
    if (H.ph === 'wg') { st.tot = WAGER_MS; st.wg = { d: Object.keys(H.wg || {}), c: H.qs[QPR - 1]?.c || '' }; }
    if (st.q && H.wgQ) st.q.wg = 1;
    if (H.ph === 'q' && bzOn()) st.q.bz = { cur: H.bz.cur, cl: H.bz.cur ? Math.max(0, H.bz.dl - Date.now()) : 0, lk: Object.keys(H.ans[curKey()] || {}) };
    if (H.ph === 'q' && H.cfg.rtype === 'buzzer' && st.q) st.q.bzr = 1;
    if ((H.ph === 'q' || H.ph === 'rev') && st.q && hotOn()) st.q.hs = H.seat;
    if (H.tb && (H.ph === 'tb' || H.ph === 'tbrev' || H.ph === 'final')) {
      st.tb = { t: H.tb.t, ids: H.tb.ids, gd: Object.keys(H.tb.g) };
      if (H.ph !== 'tb') { st.tb.k = H.tb.k; st.tb.g = H.tb.g; st.tb.w = H.tb.w || []; }
    }
    const A = H.ans[curKey()] || {};
    if (H.cfg.teams) assignTeams();
    if (H.mu?.length) st.mu = H.mu.slice(0, MAXP);
    if (H.kk?.length) st.kk = H.kk.slice(-6);
    st.cap = roomCap(); if (Object.values(H.pl).filter(q => q.on).length > 15) st.stage = 1; if (H.wt && Object.keys(H.wt).length) st.wt = Object.entries(H.wt).slice(0, 8);
    if (H.ph === 'spk' && H.tn) {
      const cur = H.tn.rounds[H.tn.rounds.length - 1] || [];
      st.tn = { g: H.tn.g, ch: H.tn.ch ? mgName(H.tn.ch) : '', chid: H.tn.ch || '', r: H.tn.rounds.length,
        rs: H.tn.rounds.map(ms => ms.map(m => [m.nm[0], m.nm[1], m.w === 0 || m.w === 1 ? m.w : -1, m.bye ? 1 : 0])),
        m: cur.map(m => m.bye ? { bye: 1, p: m.p, nm: m.nm } : (({ rs, lft, ...o }) => ({ ...o, dr: m.dr || 0, ff: m.ff || 0 }))(m)) };
    }
    if (H.ph === 'lobby' && H.mg) { const mg = {}; for (const g of MG_KEYS) if (H.mg[g] && (H.mg[g].p[0] || H.mg[g].p[1])) mg[g] = H.mg[g]; if (H.mg.bj?.p?.length) mg.bj = bjPublic(H.mg.bj); if (H.mg.cr?.p?.length) mg.cr = H.mg.cr; if (H.mg.rl?.p?.length) mg.rl = H.mg.rl; if (Object.keys(mg).length) st.mg = mg; }
    if (H.casino && H.ph === 'lobby') { casSync(); const C = H.casino, ids = [...new Set([...Object.keys(C.bank), ...Object.keys(H.pl).filter(id => H.pl[id].on)])]; st.cas = { on: C.on ? 1 : 0, r: ids.map(id => [id, String(H.pl[id]?.n || 'Player').slice(0, 16), C.bank[id] || 0, C.bi[id] || 0]) }; }
    if (H.ph === 'lobby') { st.lb = H.lb; if (H.rc) st.rc = H.rc; const tp = Object.entries(H.taps || {}).filter(([id, c]) => c > 0 && H.pl[id]).sort((a, b) => b[1] - a[1]).slice(0, 5); if (tp.length) st.tp = tp.map(([id, c]) => [String(H.pl[id].n).slice(0, 16), c]); }
    if (H.ph === 'q' && H.lc) st.lc = H.lc;
    if (H.ph === 'final') { st.aw = awards(); const w = Object.entries(H.pl).sort((a, b) => b[1].sc - a[1].sc || (H.tb?.w?.includes(b[0]) ? 1 : 0) - (H.tb?.w?.includes(a[0]) ? 1 : 0))[0]; if (w && w[1].cp && w[1].sc > 0 && !H.cfg.teams) st.cp = [String(w[1].n).slice(0, 16), w[1].cp]; }
    st.pl = Object.entries(H.pl).sort((a, b) => b[1].sc - a[1].sc || (H.tb?.w?.includes(b[0]) ? 1 : 0) - (H.tb?.w?.includes(a[0]) ? 1 : 0)).slice(0, MAXP).map(([id, p]) => ({ id, n: p.n.slice(0, 16), v: p.v || '', sc: p.sc, ...((H.ph === 'rev' || H.ph === 'q') && H.wgQ && H.wg?.[id] != null ? { w: H.wg[id] } : {}), on: p.on ? 1 : 0, an: A[id] ? 1 : 0, ...(H.cfg.pu ? { u: p.used || '', ...((H.ph === 'q' || H.ph === 'rev') && H.pu[curKey()]?.[id] ? { pw: H.pu[curKey()][id] } : {}) } : {}), ...(H.ph === 'rev' && A[id] ? { ok: A[id].ok ? 1 : 0, pt: A[id].pt, c: A[id].c } : {}), ...(H.cfg.teams ? { t: H.tm[id] } : {}), ...(p.ti && (H.ph === 'lobby' || H.ph === 'board' || H.ph === 'final') ? { ti: p.ti } : {}), ...(H.ph === 'lobby' && p.rd && p.on ? { rd: 1 } : {}) }));
    return st;
  }
  function assignTeams() { // newcomers join the smaller team; the host can tap names in the lobby to switch
    H.tm = H.tm || {};
    for (const id in H.pl) if (H.tm[id] !== 0 && H.tm[id] !== 1) { const n1 = Object.keys(H.pl).filter(i => H.tm[i] === 1).length, n0 = Object.keys(H.pl).filter(i => H.tm[i] === 0).length; H.tm[id] = n1 < n0 ? 1 : 0; }
  }
  const TEAMS = ['Red team', 'Blue team'];
  function teamTotals(pl) { return [0, 1].map(t => ({ t, n: TEAMS[t], sc: pl.filter(p => p.t === t).reduce((a, p) => a + p.sc, 0), m: pl.filter(p => p.t === t) })); }
  function awards() {
    const E = Object.entries(H.sx || {}).filter(([id]) => H.pl[id]), nm = id => String(H.pl[id].n).slice(0, 16), out = [];
    const top = (f, ok) => { const r = E.filter(([, x]) => ok(x)).sort((a, b) => f(b[1]) - f(a[1])); return r.length ? r[0] : null; };
    let r = top(x => x.c, x => x.c > 0); if (r) out.push(['Most correct', nm(r[0]), `${r[1].c} of ${r[1].a}`]);
    r = top(x => x.best, x => x.best >= 2); if (r) out.push(['Longest streak', nm(r[0]), `${r[1].best} in a row`]);
    r = top(x => -x.fast, x => x.fast > 0); if (r) out.push(['Fastest correct answer', nm(r[0]), `${(r[1].fast / 1000).toFixed(1)} seconds`]);
    r = top(x => x.a ? x.c / x.a : 0, x => x.a >= 3); if (r && r[1].a) out.push(['Best accuracy', nm(r[0]), `${Math.round(100 * r[1].c / r[1].a)}%`]);
    return out;
  }
  /* lobby mini games, host side (the same code runs the solo "vs computer" screen on its own store). Empty seats are '' (Firebase drops nulls inside arrays).
   * A computer player sits as 'cpu:e' / 'cpu:m' / 'cpu:h'. */
  const mgFresh = g => ({ ...MG[g].init(), t: 0, w: null, n: 0, lm: null, wl: null, chk: 0, rs: [0, 0], lft: 0 });
  const isCpu = id => typeof id === 'string' && id.startsWith('cpu:');
  const CPU_LV = { e: 'Easy', m: 'Medium', h: 'Hard' };
  const cpuName = id => 'Computer' + (id.length > 6 ? ' ' + id.slice(6) : '') + ' (' + (CPU_LV[id[4]] || 'Easy') + ')';
  function mgSeatOf(S, g) { return S[g] = S[g] || { p: ['', ''], nm: ['', ''], ...mgFresh(g) }; }
  const mgName = id => isCpu(id) ? cpuName(id) : id === myId ? String(me.n || (mgSolo ? 'You' : 'Host')).slice(0, 16) : String(H?.pl?.[id]?.n || 'Player').slice(0, 16);
  function mgApply(S, id, a) {
    if (a?.g === 'bj') return bjApply(S, id, a);
    if (a?.g === 'cr') return crApply(S, id, a);
    if (a?.g === 'rl') return rlApply(S, id, a);
    if (!a || !MG_KEYS.includes(a.g)) return false;
    const g = a.g, st = mgSeatOf(S, g), seat = st.p.indexOf(id), other = seat >= 0 ? 1 - seat : -1;
    if (a.a === 'sit') { // one game at a time: sitting here leaves any other game
      if (seat >= 0) return false;
      const free = st.p.indexOf(''); if (free < 0) return false;
      for (const o of [...MG_KEYS, 'bj', 'cr', 'rl']) if (o !== g && S[o]?.p.includes(id)) mgLeave(S, o, id);
      if (st.w != null || (!st.p[0] && !st.p[1])) Object.assign(st, mgFresh(g)); // a finished or empty game starts fresh; otherwise the newcomer carries on
      st.p[free] = id; st.nm[free] = mgName(id); st.rs = [0, 0];
      return true;
    }
    if (a.a === 'cpu') { // play the computer in the empty seat
      if (seat < 0 || st.p[other]) return false;
      const lv = CPU_LV[a.lv] ? a.lv : 'm', cid = 'cpu:' + lv;
      if (st.w != null || st.lft || st.n) Object.assign(st, mgFresh(g));
      st.p[other] = cid; st.nm[other] = cpuName(cid); st.rs = [0, 0];
      return true;
    }
    if (a.a === 'up') { if (seat < 0) return false; mgLeave(S, g, id); return true; }
    if (a.a === 're' || a.a === 'rs') { // reset mid-game or rematch at the end: both players have to tap it (the computer always agrees)
      if (seat < 0 || !st.p[0] || !st.p[1] || (a.a === 're') !== (st.w != null)) return false;
      st.rs = st.rs || [0, 0]; st.rs[seat] = st.rs[seat] ? 0 : 1;
      if (isCpu(st.p[other])) st.rs[other] = st.rs[seat];
      if (st.rs[0] && st.rs[1]) { if (a.a === 're') { st.p.reverse(); st.nm.reverse(); } Object.assign(st, mgFresh(g)); }
      return true;
    }
    if (a.a === 'mv') {
      if (st.w != null || !st.p[0] || !st.p[1] || (MG[g].simul ? seat < 0 : st.p[st.t] !== id)) return false;
      const r = MG[g].move(st, a.m, seat); if (!r) return false;
      const same = r.same; delete r.same;
      Object.assign(st, { wl: null, chk: 0 }, r); if (r.w === undefined) st.w = null; if (!same) st.t = 1 - st.t; st.n++;
      return true;
    }
    return false;
  }
  function mgLeave(S, g, id) { // the seat frees up and the board stays, so someone else can take over; an empty game (or one left to the computer) resets
    if (g === 'bj') { const j = S.bj?.p.indexOf(id); if (j >= 0) bjLeave(S.bj, j); return; }
    if (g === 'cr') { const j = S.cr?.p.indexOf(id); if (j >= 0) crLeave(S.cr, j); return; }
    if (g === 'rl') { const j = S.rl?.p.indexOf(id); if (j >= 0) rlLeave(S.rl, j); return; }
    const st = S[g], i = st.p.indexOf(id); if (i < 0) return;
    st.p[i] = ''; st.nm[i] = ''; st.rs = [0, 0];
    if (isCpu(st.p[1 - i])) { st.p[1 - i] = ''; st.nm[1 - i] = ''; }
    if ((!st.p[0] && !st.p[1]) || st.w != null) Object.assign(st, mgFresh(g)); else st.lft = st.n + 1;
  }
  function mgFree(id) { let ch = false; for (const g in (H?.mg || {})) if (H.mg[g].p.includes(id)) { mgLeave(H.mg, g, id); ch = true; } return ch; }
  /* ---- Blackjack table (play chips only, no real money). Everyone starts with 100 chips. One player is the house (the computer when you're alone);
   *      the shoe grows with the table (2 decks, 4 from 7 seats, 6 from 13), and the deal passes on (when the shoe runs out, or every 1/2/3 hands).
   *      Against the computer you can play several hands at once (seats 'ID#2', 'ID#3'... share your chips); in a room everyone gets one hand. ---- */
  const BJ_MAX = 30, BJ_START = 100, BJ_BETS = [1, 5, 10, 25, 50, 100], BJ_MAXBET = 500, BJ_MAXBUY = 1000, BJ_ARR = ['p', 'nm', 'c', 'bt', 'hd', 'sv', 'rs', 'dc'], BJ_MAXES = [10, 25, 50, 100, 250, 500];
  const q4 = v => Math.round(+v * 4) / 4; // chip amounts are kept in quarters (50 cent chips pay 3 to 2 = 75 cents), which add up exactly
  const fmtC = v => { const x = Math.round((+v || 0) * 100) / 100; return x % 1 ? x.toFixed(2) : String(x); };
  const chipOK = (v, half) => BJ_BETS.includes(v) || (half && v === 0.5); // the 50 cent chip is for the Speakeasy casino night
  const maxOK = (v, half) => v === q4(v) && v >= (half ? 0.5 : 1) && v <= BJ_MAXBET;
  const BJ_LOSS_DOUBLE_OVER_MAX = true; // Daniel (2026-12-26): after a loss you may double the next bet even past the table's max bet
  const bjOpt = st => ({ pay: st?.o?.pay === '11' ? '11' : '32', rot: [1, 2, 3].includes(st?.o?.rot) ? st.o.rot : 0, hands: [1, 2, 3, 4, 5].includes(st?.o?.hands) ? st.o.hands : 3, max: maxOK(st?.o?.max, true) ? st.o.max : 500 });
  const bjLimit = (st, j) => { const m = bjOpt(st).max, d = st.dc?.[j] || 0; return d ? (BJ_LOSS_DOUBLE_OVER_MAX ? Math.max(m, d) : Math.min(m, Math.max(d, m))) : m; }; // dc = 'you lost, so you may bet up to double' (twice the first lost bet of the run) // pays 3 to 2 or 1 to 1; deal passes after 1/2/3 hands or (0) when the shoe runs out; hands vs the computer
  const bjFresh = o => ({ p: [], nm: [], c: [], bt: [], hd: [], sv: [], rs: [], dc: [], hs: 0, ph: 'bet', t: -1, left: 0, n: 0, msg: '', sh: 0, dh: 0, dk: 2, o: o || { pay: '32', rot: 0, hands: 3, max: 500 }, rq: [] });
  const bjSub = x => typeof x === 'string' && x.includes('#');
  const bjOwn = (st, j) => bjSub(st.p[j]) ? st.p.indexOf(st.p[j].split('#')[0]) : j; // the seat whose chips a hand uses
  const bjSplitSeat = x => typeof x === 'string' && x.includes('#s');
  const bjCardV = c => c[0] === 'A' ? 11 : 'TJQK'.includes(c[0]) ? 10 : +c[0];
  const bjCanSplit = (st, j) => st.hd[j]?.length === 4 && bjCardV(st.hd[j].slice(0, 2)) === bjCardV(st.hd[j].slice(2, 4)) && st.c[bjOwn(st, j)] >= st.bt[j] && st.p.filter(bjSplitSeat).filter(x => x.startsWith(st.p[bjOwn(st, j)] + '#')).length < 3; // a pair (any two 10-value cards count), up to 3 splits
  function bjDropSplits(st) { for (let j = st.p.length - 1; j >= 0; j--) if (bjSplitSeat(st.p[j])) { st.c[bjOwn(st, j)] += st.bt[j]; bjRemove(st, j); } }
  const bjHum = st => st.p.filter(x => !isCpu(x) && !bjSub(x)).length;
  const bjNextHouse = st => { let j = st.hs; do { j = (j + 1) % st.p.length; } while ((isCpu(st.p[j]) || bjSub(st.p[j])) && j !== st.hs); return j; };
  function bjPass(st, why) { // the deal moves to the next player at the table
    const j = bjNextHouse(st); if (j === st.hs) return '';
    if (st.bt[j]) { st.c[j] += st.bt[j]; st.bt[j] = 0; }
    st.hs = j; st.dh = 0; st.dc = st.p.map(() => 0); return `${why}${st.nm[j]} is the dealer now. `;
  }
  const bjVal = h => { let v = 0, a = 0; for (let i = 0; i < (h || '').length; i += 2) { const r = h[i]; v += r === 'A' ? 11 : 'TJQK'.includes(r) ? 10 : +r; if (r === 'A') a++; } while (v > 21 && a) { v -= 10; a--; } return v; };
  const bjDecks = st => { const n = st.p.length; return n <= 6 ? 2 : n <= 12 ? 4 : 6; };
  const bjShoe = d => shuffle([...'A23456789TJQK'].flatMap(r => [...'shdc'].flatMap(s => Array(d || 2).fill(r + s)))).join('');
  const bjDraw = st => { if (!st._shoe || st._shoe.length < 2) st._shoe = bjShoe(st.dk); const c = st._shoe.slice(0, 2); st._shoe = st._shoe.slice(2); st.left = st._shoe.length / 2; return c; };
  const bjPublic = st => { const o = { ...st }; delete o._shoe; return o; };
  function bjRemove(st, i) { for (const k of BJ_ARR) st[k].splice(i, 1); if (st.hs > i) st.hs--; if (st.t > i) st.t--; }
  function bjInsert(st, at, id, nm, c) { const v = { p: id, nm, c, bt: 0, hd: '', sv: '', rs: '', dc: 0 }; for (const k of BJ_ARR) st[k].splice(at, 0, v[k]); if (st.hs >= at) st.hs++; if (st.t >= at) st.t++; }
  function bjSyncHands(st) { // between hands: one person vs the computer plays opt.hands hands; otherwise one hand each
    const one = bjHum(st) === 1 && isCpu(st.p[st.hs]), want = one ? bjOpt(st).hands : 1;
    for (let j = st.p.length - 1; j >= 0; j--) if (bjSub(st.p[j])) { const [o, k] = st.p[j].split('#'); if (+k > want || !one) { const oi = st.p.indexOf(o); if (oi >= 0) st.c[oi] += st.bt[j]; bjRemove(st, j); } }
    if (!one) return;
    const oi = st.p.findIndex(x => !isCpu(x) && !bjSub(x)), id = st.p[oi];
    for (let k = 2; k <= want; k++) if (!st.p.includes(id + '#' + k)) { let at = oi + 1; while (at < st.p.length && bjSub(st.p[at]) && +st.p[at].split('#')[1] < k) at++; bjInsert(st, at, id + '#' + k, st.nm[oi], 0); }
  }
  function bjFixHouse(st) { // alone: the computer is the house; 2 or more people: a person is, and the computer leaves the table
    const hum = bjHum(st), ci = st.p.findIndex(isCpu);
    if (hum === 1 && ci < 0) { st.p.push('cpu:h'); st.nm.push('Computer'); st.c.push(0); st.bt.push(0); st.hd.push(''); st.sv.push(''); st.rs.push(''); st.dc.push(0); st.hs = st.p.length - 1; }
    else if (hum !== 1 && ci >= 0) { const wasHouse = st.hs === ci; bjRemove(st, ci); if (wasHouse) st.hs = Math.max(0, st.p.findIndex(x => !bjSub(x))); }
    if (st.hs >= st.p.length || bjSub(st.p[st.hs])) st.hs = Math.max(0, st.p.findIndex(x => !bjSub(x)));
    if (st.bt[st.hs]) { st.c[st.hs] += st.bt[st.hs]; st.bt[st.hs] = 0; } // the house never bets
    bjSyncHands(st);
  }
  const bjClear = st => { st.hd = st.p.map(() => ''); st.sv = st.p.map(() => ''); st.rs = st.p.map(() => ''); st.t = -1; };
  function bjLeave(st, i) { // a player leaving takes their extra hands with them
    const id = st.p[i];
    for (let j = st.p.length - 1; j >= 0; j--) if (bjSub(st.p[j]) && st.p[j].split('#')[0] === id) bjLeave1(st, j, id);
    bjLeave1(st, st.p.indexOf(id), id);
  }
  function bjLeave1(st, i, owner) {
    if (i < 0) return;
    const wasHouse = i === st.hs, live = st.ph === 'play', cur = st.t === i;
    if (live && wasHouse) { st.p.forEach((_, j) => { st.c[bjOwn(st, j)] += st.bt[j]; st.bt[j] = 0; }); bjClear(st); st.ph = 'bet'; st.msg = 'The house left, so that hand was called off and everyone got their bet back.'; }
    else if (st.bt[i]) { if (live) st.c[st.hs] += st.bt[i]; } // walking away mid-hand loses the bet to the house
    if (!bjSub(st.p[i])) st.rq = (st.rq || []).filter(r => r[0] !== owner);
    bjRemove(st, i);
    if (!st.p.some(x => !isCpu(x))) { Object.assign(st, bjFresh(st.o)); return; }
    if (wasHouse) { st.hs = i % st.p.length; st.dh = 0; }
    if (st.ph !== 'play') { if (st.ph === 'done') { bjClear(st); st.ph = 'bet'; } if (!st.p.some(x => bjSub(x) && x.split('#')[0] === owner)) bjFixHouse(st); }
    else if (cur) bjAdvance(st);
  }
  function bjAdvance(st) {
    const j = st.sv.findIndex((v, k) => v === 'pl' && k !== st.hs);
    if (j >= 0) { st.t = j; return; }
    st.t = -1;
    if (st.sv.some((v, k) => k !== st.hs && v === 'st')) while (bjVal(st.hd[st.hs]) < 17) st.hd[st.hs] += bjDraw(st); // the house only draws if someone is still standing
    bjSettle(st);
  }
  function bjSettle(st) {
    const hh = st.hd[st.hs], hv = bjVal(hh), hbj = hv === 21 && hh.length === 4;
    let net = 0;
    for (let j = 0; j < st.p.length; j++) {
      if (j === st.hs || !st.bt[j]) { st.rs[j] = ''; continue; }
      const b = st.bt[j], pv = bjVal(st.hd[j]), pbj = st.sv[j] === 'bj';
      const pay = st.sv[j] === 'bu' ? 0 : pbj && !hbj ? b + (bjOpt(st).pay === '11' ? b : Math.floor(b * 1.5 * 4) / 4) : hbj && !pbj ? 0 : pbj && hbj ? b : hv > 21 || pv > hv ? 2 * b : pv === hv ? b : 0;
      st.c[bjOwn(st, j)] += pay; net += b - pay; st.rs[j] = pay > b ? '+' + q4(pay - b) : pay === b ? 'push' : '-' + b; st.bt[j] = 0;
      st.dc[j] = pay < b ? (st.dc[j] || 2 * b) : 0; // lose: next bet may go up to double the first lost bet (no doubling again); win or push resets
    }
    if (!isCpu(st.p[st.hs])) st.c[st.hs] += net;
    st.rs[st.hs] = net > 0 ? '+' + q4(net) : net < 0 ? '-' + q4(-net) : '';
    st.ph = 'done'; st.t = -1; st.sn = (st.sn || 0) + 1; st.n++;
  }
  // Rebet: remember each hand's opening bet when the cards go out, and put the same bets back down on a tap
  function bjRemember(st) {
    const lb = st.lb = st.lb || {}, own = new Set();
    st.p.forEach((p, j) => { if (st.bt[j] > 0 && j !== st.hs && !isCpu(p)) own.add(bjOwn(st, j)); });
    st.p.forEach((p, j) => { if (own.has(bjOwn(st, j)) && !/#s/.test(p)) { if (st.bt[j] > 0) lb[p] = st.bt[j]; else delete lb[p]; } });
  }
  function bjRebet(st, i) {
    let ok = false;
    st.p.forEach((p, j) => { if (bjOwn(st, j) !== i || j === st.hs || !st.lb?.[p]) return; const need = Math.min(st.lb[p], bjLimit(st, j)) - st.bt[j]; if (need > 0 && need <= st.c[i]) { st.c[i] -= need; st.bt[j] += need; ok = true; } });
    return ok;
  }
  function bjDeal(st) {
    let rot = '';
    if (!st._shoe || st._shoe.length / 2 < st.p.length * 6) {
      if (st._shoe && !bjOpt(st).rot && bjHum(st) >= 2) rot = bjPass(st, 'The shoe ran out! '); // the deck passes on and the next player deals
      st.dk = bjDecks(st); st._shoe = bjShoe(st.dk); st.left = st.dk * 52; st.sh = (st.sh || 0) + 1;
      if (rot) { st.msg = rot + 'New shoe, place your bets.'; st.n++; return; }
      if (st.sh > 1) rot = 'New shoe! ';
    }
    bjDropSplits(st); bjClear(st);
    const order = st.p.map((_, j) => j).filter(j => j !== st.hs && st.bt[j] > 0);
    for (let r = 0; r < 2; r++) { for (const j of order) st.hd[j] += bjDraw(st); st.hd[st.hs] += bjDraw(st); }
    for (const j of order) st.sv[j] = bjVal(st.hd[j]) === 21 ? 'bj' : 'pl';
    st.msg = rot; st.ph = 'play'; st.n++; st.dh = (st.dh || 0) + 1; st.hn = (st.hn || 0) + 1;
    if (bjVal(st.hd[st.hs]) === 21) { st.msg = rot + 'The house has blackjack!'; bjSettle(st); return; }
    bjAdvance(st);
  }
  function bjApply(S, id, a) {
    S.bj = S.bj || bjFresh(); const st = S.bj; if (bjSub(id)) return false;
    for (const k of BJ_ARR) if (!Array.isArray(st[k]) || st[k].length !== st.p.length) st[k] = st.p.map((_, j) => st[k]?.[j] ?? (k === 'c' || k === 'bt' || k === 'dc' ? 0 : '')); // older tables
    const i = st.p.indexOf(id);
    if (a.a === 'sit') {
      if (i >= 0 || bjHum(st) >= BJ_MAX) return false;
      for (const o of [...MG_KEYS, 'cr', 'rl']) if (S[o]?.p.includes(id)) mgLeave(S, o, id);
      st.p.push(id); st.nm.push(mgName(id)); st.c.push(casChips(id, BJ_START)); st.bt.push(0); st.hd.push(''); st.sv.push(''); st.rs.push(''); st.dc.push(0);
      if (st.ph !== 'play') { if (st.ph === 'done') { bjClear(st); st.ph = 'bet'; } bjFixHouse(st); }
      st.n++; return true;
    }
    if (a.a === 'bj' && id === myId && (a.x === 'ok' || a.x === 'deny')) {
      const r = (st.rq || []).find(r => r[0] === a.o); if (!r) return false;
      st.rq = st.rq.filter(q => q !== r); const j = st.p.indexOf(r[0]);
      if (a.x === 'ok' && j >= 0) { st.c[j] += r[1]; casBought(r[0], r[1]); st.msg = `${st.nm[j]} bought in for ${fmtC(r[1])} more chips.`; } else if (j >= 0) st.msg = `The host said no to ${st.nm[j]}\u2019s buy-in.`;
      st.n++; return true;
    }
    if (a.a === 'bj' && id === myId && a.x === 'opt' && st.ph !== 'play') {
      const o = bjOpt(st);
      if (a.o === 'pay' && (a.v === 32 || a.v === 11)) o.pay = String(a.v);
      else if (a.o === 'rot' && [0, 1, 2, 3].includes(a.v)) { o.rot = a.v; st.dh = 0; }
      else if (a.o === 'hands' && [1, 2, 3, 4, 5].includes(a.v)) o.hands = a.v;
      else if (a.o === 'max' && maxOK(a.v, casOn())) o.max = a.v;
      else return false;
      st.o = o; if (st.ph === 'done') { bjClear(st); st.ph = 'bet'; } bjSyncHands(st); st.n++; return true;
    }
    if (i < 0 || isCpu(id)) return false;
    if (a.a === 'up') { bjLeave(st, i); st.n++; return true; }
    if (a.a !== 'bj') return false;
    const x = a.x, h = Number.isInteger(a.h) && a.h >= 0 && a.h < st.p.length && bjOwn(st, a.h) === i ? a.h : i; // which of my hands a bet goes on
    let ok = false;
    const boss = id === myId; // the room host (or you, playing alone) runs the table settings and approves buy-ins
    st.rq = st.rq || [];
    if (x === 'buy') { const v = q4(a.v); if (v >= (casOn() ? 0.5 : 1) && v <= BJ_MAXBUY) { if (boss) { st.c[i] += v; casBought(id, v); st.msg = `${st.nm[i]} bought in for ${fmtC(v)} more chips.`; } else { st.rq = [...st.rq.filter(r => r[0] !== id), [id, v]].slice(-BJ_MAX); } ok = true; } }
    else if (x === 'nobuy') { const L = st.rq.length; st.rq = st.rq.filter(r => r[0] !== id); ok = st.rq.length !== L; }
    else if (x === 'bet') { const v = q4(a.v); if (st.ph === 'bet' && h !== st.hs && chipOK(v, casOn()) && v <= st.c[i] && st.bt[h] + v <= bjLimit(st, h)) { st.c[i] -= v; st.bt[h] += v; ok = true; } }
    else if (x === 'clear') { if (st.ph === 'bet' && st.bt[h]) { st.c[i] += st.bt[h]; st.bt[h] = 0; ok = true; } }
    else if (x === 'copy') { if (st.ph === 'bet' && st.bt[h]) { for (let j = 0; j < st.p.length; j++) if (j !== h && bjOwn(st, j) === i && j !== st.hs) { const need = Math.min(st.bt[h], bjLimit(st, j)) - st.bt[j]; if (need > 0 && need <= st.c[i]) { st.c[i] -= need; st.bt[j] += need; ok = true; } } } }
    else if (x === 'deal') { if (st.ph === 'bet' && st.bt.some((b, j) => b > 0 && j !== st.hs)) { bjRemember(st); bjDeal(st); ok = true; } }
    else if (x === 'rebet') { if (st.ph === 'bet') ok = bjRebet(st, i); }
    else if ((x === 'next' || x === 'nextre') && st.ph === 'done') { if (st.ph === 'done') { bjDropSplits(st); bjClear(st); st.ph = 'bet'; st.msg = ''; const R = bjOpt(st).rot; if (R && (st.dh || 0) >= R && bjHum(st) >= 2) st.msg = bjPass(st, '') + 'Place your bets.'; bjFixHouse(st); ok = true; if (x === 'nextre') bjRebet(st, i); } }
    else if (st.ph === 'play' && st.t >= 0 && bjOwn(st, st.t) === i) {
      const j = st.t;
      if (x === 'hit') { st.hd[j] += bjDraw(st); const v = bjVal(st.hd[j]); if (v >= 21) { st.sv[j] = v > 21 ? 'bu' : 'st'; bjAdvance(st); } ok = true; }
      else if (x === 'stand') { st.sv[j] = 'st'; bjAdvance(st); ok = true; }
      else if (x === 'split' && bjCanSplit(st, j)) { // the pair becomes two hands with the same bet; each gets a new card (split aces get one card each and stand)
        const own = st.p[bjOwn(st, j)], nid = own + '#s' + (st.n % 997 + 1), aces = st.hd[j][0] === 'A';
        bjInsert(st, j + 1, nid, st.nm[bjOwn(st, j)], 0);
        st.c[i] -= st.bt[j]; st.bt[j + 1] = st.bt[j]; st.hd[j + 1] = st.hd[j].slice(2, 4); st.hd[j] = st.hd[j].slice(0, 2); st.rs[j + 1] = ''; st.dc[j + 1] = 0;
        st.hd[j] += bjDraw(st); st.hd[j + 1] += bjDraw(st);
        for (const k of [j, j + 1]) st.sv[k] = aces || bjVal(st.hd[k]) === 21 ? 'st' : 'pl';
        st.msg = `${st.nm[bjOwn(st, j)]} split ${aces ? 'aces' : 'the pair'}.`;
        if (st.sv[j] === 'pl') st.t = j; else bjAdvance(st);
        ok = true;
      }
      else if (x === 'double' && st.hd[j].length === 4 && st.c[i] >= st.bt[j]) { st.c[i] -= st.bt[j]; st.bt[j] *= 2; st.hd[j] += bjDraw(st); st.sv[j] = bjVal(st.hd[j]) > 21 ? 'bu' : 'st'; bjAdvance(st); ok = true; }
    }
    if (ok) st.n++;
    return ok;
  }
  /* ---- Craps table, Vegas style (play chips only). Everyone bets on the same roll; the shooter passes on a seven-out. The house is the computer
   *      unless the room host makes someone the house (it never changes by itself).
   *      Bets: Pass / Don't Pass with odds, Come / Don't Come with odds, Place 4-10, Field, Big 6/8, hardways and the center one-roll bets. ---- */
  const CR_PLACE = { 4: [9, 5], 5: [7, 5], 6: [7, 6], 8: [7, 6], 9: [7, 5], 10: [9, 5] }; // place bets pay 9 to 5 (4, 10), 7 to 5 (5, 9), 7 to 6 (6, 8)
  const CR_TRUE = { 4: [2, 1], 5: [3, 2], 6: [6, 5], 8: [6, 5], 9: [3, 2], 10: [2, 1] }; // odds behind Pass / Come pay true odds
  const CR_LAY = { 4: [1, 2], 5: [2, 3], 6: [5, 6], 8: [5, 6], 9: [2, 3], 10: [1, 2] };  // lay odds behind Don't Pass / Don't Come
  const CR_MULT = { 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3 }; // 3-4-5x odds; lay odds up to 6x the flat bet
  const CR_HARD = { 4: 7, 6: 9, 8: 9, 10: 7 };
  const CR_ONE = { a7: 4, ac: 7, x2: 30, x3: 15, x11: 15, x12: 30 }; // one-roll center bets, pays N to 1
  const CR_NUMS = [4, 5, 6, 8, 9, 10];
  const CR_AREAS = ['pa', 'dp', 'po', 'do', 'co', 'dc', 'fi', 'b6', 'b8', 'a7', 'ac', 'x2', 'x3', 'x11', 'x12', 'ce', 'hn', 'h4', 'h6', 'h8', 'h10',
    ...CR_NUMS.flatMap(n => ['p' + n, 'c' + n, 'o' + n, 'd' + n, 'l' + n])];
  const CR_MAXES = [10, 25, 50, 100, 250, 500], CR_ARR = ['p', 'nm', 'c', 'b', 'r'];
  const crOpt = st => ({ max: maxOK(st?.o?.max, true) ? st.o.max : 100 });
  const crFresh = o => ({ p: [], nm: [], c: [], b: [], r: [], hid: '', sh: '', pt: 0, d: [0, 0], rn: 0, hist: [], msg: '', o: o || { max: 100 }, rq: [], n: 0 });
  const crBets = () => ({}); // only the spots with chips on them are kept, so the room state stays small
  const crClean = x => { const o = {}; for (const k in x || {}) if (CR_AREAS.includes(k) && x[k] > 0) o[k] = x[k]; return o; };
  const crPay = (v, u, d) => Math.floor(v * u / d * 4) / 4;
  const crNum = k => +k.slice(1);
  // where you may put chips: line bets on the come-out roll; Come, Don't Come and Place once there's a point; odds only behind your own flat bet
  function crCanBet(st, k, b) {
    b = b || {}; const c = k[0], n = crNum(k);
    if (k === 'pa' || k === 'dp') return !st.pt;
    if (k === 'co' || k === 'dc') return !!st.pt;
    if (k === 'po') return !!st.pt && b.pa > 0;
    if (k === 'do') return !!st.pt && b.dp > 0;
    if (CR_NUMS.includes(n) && k.length <= 3) { if (c === 'p') return !!st.pt; if (c === 'o') return b['c' + n] > 0; if (c === 'l') return b['d' + n] > 0; if (c === 'c' || c === 'd') return false; }
    return true;
  }
  // the most you can put on a spot: odds go by 3-4-5x (lay 6x) of your flat bet, everything else by the table max
  function crCap(st, k, b) {
    const O = crOpt(st);
    if (k === 'po') return (b.pa || 0) * CR_MULT[st.pt];
    if (k === 'do') return (b.dp || 0) * 6;
    const n = crNum(k);
    if (k[0] === 'o' && CR_MULT[n]) return (b['c' + n] || 0) * CR_MULT[n];
    if (k[0] === 'l' && CR_MULT[n]) return (b['d' + n] || 0) * 6;
    return O.max;
  }
  // a Pass / Don't Pass bet with a point on, or a Come bet that has moved to a number, can't come back down
  const crCanTake = (st, k) => k === 'pa' || k === 'dp' ? !st.pt : !(k[0] === 'c' && CR_NUMS.includes(crNum(k)) && k !== 'ce' && k !== 'co');
  function crNextShooter(st, from) {
    const ids = st.p.filter(x => x !== st.hid); if (!ids.length) return '';
    const k = ids.indexOf(from); return ids[(k + 1) % ids.length] || ids[0];
  }
  function crFix(st) { // keep the shooter and house valid after people come and go
    if (st.hid && !st.p.includes(st.hid)) { st.hid = ''; st.msg = 'The house left. The computer is the house until the host picks someone.'; }
    if (!st.sh || !st.p.includes(st.sh) || st.sh === st.hid) st.sh = crNextShooter(st, st.sh);
  }
  function crLeave(st, i) {
    const id = st.p[i], b = st.b[i] || crBets(); let keep = 0;
    for (const k of CR_AREAS) if (b[k]) { if (crCanTake(st, k)) st.c[i] += b[k]; else keep += b[k]; } // a line bet with the point on is lost to the house
    if (keep && st.hid && st.hid !== id) st.c[st.p.indexOf(st.hid)] += keep;
    st.rq = (st.rq || []).filter(r => r[0] !== id);
    for (const k of CR_ARR) st[k].splice(i, 1);
    if (!st.p.length) { Object.assign(st, crFresh(st.o)); return; }
    if (st.sh === id) st.sh = '';
    crFix(st);
  }
  function crRoll(st, force) {
    const d = force || [1 + (Math.random() * 6 | 0), 1 + (Math.random() * 6 | 0)], t = d[0] + d[1], hard = d[0] === d[1], pt = st.pt, H0 = st.p.indexOf(st.hid);
    let house = 0, msg = '';
    st.p.forEach((id, j) => {
      const b = st.b[j] = crClean(st.b[j]); let net = 0;
      const win = x => { st.c[j] += x; net += x; house -= x; }; // pays x and the stake stays where it is
      const lose = k => { if (!b[k]) return; net -= b[k]; house += b[k]; delete b[k]; };
      const back = k => { if (!b[k]) return; st.c[j] += b[k]; delete b[k]; };
      const one = (k, x) => { if (!b[k]) return; if (x > 0) { win(x); back(k); } else lose(k); }; // a one-roll bet: paid and returned, or lost
      // one-roll bets
      if (b.fi) one('fi', [3, 4, 9, 10, 11].includes(t) ? b.fi : t === 2 || t === 12 ? 2 * b.fi : 0);
      for (const k in CR_ONE) if (b[k]) { const hit = k === 'a7' ? t === 7 : k === 'ac' ? [2, 3, 12].includes(t) : t === crNum(k); one(k, hit ? b[k] * CR_ONE[k] : 0); }
      if (b.ce) { const h = b.ce / 2; one('ce', [2, 3, 12].includes(t) ? crPay(h, 7, 1) - h : t === 11 ? crPay(h, 15, 1) - h : 0); } // half on craps, half on eleven
      if (b.hn) { const q = b.hn / 4; one('hn', t === 2 || t === 12 ? crPay(q, 30, 1) - 3 * q : t === 3 || t === 11 ? crPay(q, 15, 1) - 3 * q : 0); } // a quarter on each of 2, 3, 11, 12
      // Big 6 / Big 8 always work and stay up after a win
      for (const n of [6, 8]) { const k = 'b' + n; if (b[k]) { if (t === n) win(b[k]); else if (t === 7) lose(k); } }
      // hardways and place bets are off on the come-out roll
      if (pt) {
        for (const n in CR_HARD) { const k = 'h' + n; if (b[k]) { if (t === +n && hard) win(b[k] * CR_HARD[n]); else if (t === 7 || t === +n) lose(k); } }
        for (const n in CR_PLACE) { const k = 'p' + n, [u, v] = CR_PLACE[n]; if (b[k]) { if (t === +n) win(crPay(b[k], u, v)); else if (t === 7) lose(k); } }
      }
      // Come bets sitting on a number (their odds are off on the come-out roll)
      for (const n of CR_NUMS) {
        const c = 'c' + n, o = 'o' + n, dn = 'd' + n, l = 'l' + n;
        if (b[c] || b[o]) {
          if (t === n) { if (b[c]) { win(b[c]); back(c); } if (b[o]) { if (pt) win(crPay(b[o], ...CR_TRUE[n])); back(o); } }
          else if (t === 7) { lose(c); if (pt) lose(o); else back(o); }
        }
        if (b[dn] || b[l]) {
          if (t === 7) { if (b[dn]) { win(b[dn]); back(dn); } if (b[l]) { win(crPay(b[l], ...CR_LAY[n])); back(l); } }
          else if (t === n) { lose(dn); lose(l); }
        }
      }
      // new Come / Don't Come bets: settled like a come-out roll, or they move to the number
      if (b.co) { if (t === 7 || t === 11) one('co', b.co); else if ([2, 3, 12].includes(t)) lose('co'); else { b['c' + t] = (b['c' + t] || 0) + b.co; delete b.co; } }
      if (b.dc) { if (t === 2 || t === 3) one('dc', b.dc); else if (t === 7 || t === 11) lose('dc'); else if (t !== 12) { b['d' + t] = (b['d' + t] || 0) + b.dc; delete b.dc; } }
      // Pass / Don't Pass and their odds
      if (!pt) {
        if (b.pa) { if (t === 7 || t === 11) one('pa', b.pa); else if ([2, 3, 12].includes(t)) lose('pa'); }
        if (b.dp) { if (t === 2 || t === 3) one('dp', b.dp); else if (t === 12) back('dp'); else if (t === 7 || t === 11) lose('dp'); }
      } else if (t === pt) {
        one('pa', b.pa || 0); if (b.po) { win(crPay(b.po, ...CR_TRUE[pt])); back('po'); }
        lose('dp'); lose('do');
      } else if (t === 7) {
        lose('pa'); lose('po');
        if (b.dp) one('dp', b.dp); if (b.do) { win(crPay(b.do, ...CR_LAY[pt])); back('do'); }
      }
      st.r[j] = net;
    });
    if (H0 >= 0) { st.c[H0] += house; st.r[H0] = house; }
    const hw = hard && CR_HARD[t] ? ` Hard ${t}!` : '';
    if (!pt) { if (t === 7 || t === 11) msg = `${t}! Pass Line wins.`; else if ([2, 3, 12].includes(t)) msg = `${t}, craps! Don\u2019t Pass wins${t === 12 ? ' (12 is a push for Don\u2019t Pass)' : ''}.`; else { st.pt = t; msg = `The point is ${t}. Roll a ${t} again before a 7!`; } }
    else if (t === pt) { st.pt = 0; msg = `${t}! The shooter hit the point. Pass Line wins.${hw}`; }
    else if (t === 7) { st.pt = 0; const nx = crNextShooter(st, st.sh); msg = `Seven out! Don\u2019t Pass wins.${nx && nx !== st.sh ? ` The dice go to ${st.nm[st.p.indexOf(nx)]}.` : ''}`; st.sh = nx; }
    else msg = `${t}. The point is still ${pt}.${hw}`;
    st.d = d; st.rn++; st.hist = [t, ...(st.hist || [])].slice(0, 12); st.msg = msg;
  }
  function crRebet(st, i) { // put last roll's bets back where they're allowed right now
    const L = st.lb?.[st.p[i]]; if (!L) return false; let ok = false; const b = st.b[i];
    for (const k of CR_AREAS) if (L[k] && crCanBet(st, k, b)) { const need = Math.min(L[k], crCap(st, k, b)) - (b[k] || 0); if (need > 0 && need <= st.c[i]) { st.c[i] -= need; b[k] = (b[k] || 0) + need; ok = true; } }
    return ok;
  }
  function crOrphans(st, i) { // odds can't stay up once the flat bet in front of them comes down (a Don't Pass / Don't Come bet)
    const b = st.b[i], pairs = [['dp', 'do'], ['pa', 'po'], ...CR_NUMS.flatMap(n => [['d' + n, 'l' + n], ['c' + n, 'o' + n]])];
    for (const [f, o] of pairs) if (b[o] && !b[f]) { st.c[i] += b[o]; delete b[o]; }
  }
  function crApply(S, id, a) {
    S.cr = S.cr || crFresh(); const st = S.cr, i = st.p.indexOf(id);
    for (const k of CR_ARR) if (!Array.isArray(st[k]) || st[k].length !== st.p.length) st[k] = st.p.map((_, j) => st[k]?.[j] ?? (k === 'c' || k === 'r' ? 0 : k === 'b' ? crBets() : ''));
    st.b = st.b.map(crClean);
    st.rq = st.rq || [];
    if (a.a === 'sit') {
      if (i >= 0 || st.p.length >= BJ_MAX || isCpu(id)) return false;
      for (const o of [...MG_KEYS, 'bj', 'cr', 'rl']) if (S[o]?.p.includes(id)) mgLeave(S, o, id);
      st.p.push(id); st.nm.push(mgName(id)); st.c.push(casChips(id, BJ_START)); st.b.push(crBets()); st.r.push(0);
      crFix(st); st.n++; return true;
    }
    if (a.a !== 'cr') { if (a.a === 'up' && i >= 0) { crLeave(st, i); st.n++; return true; } return false; }
    const x = a.x, boss = id === myId; // the room host (or you, alone) picks the house, sets the limit and approves buy-ins
    if (boss && (x === 'ok' || x === 'deny')) {
      const r = st.rq.find(r => r[0] === a.o); if (!r) return false;
      st.rq = st.rq.filter(q => q !== r); const j = st.p.indexOf(r[0]);
      if (x === 'ok' && j >= 0) { st.c[j] += r[1]; casBought(r[0], r[1]); st.msg = `${st.nm[j]} bought in for ${fmtC(r[1])} more chips.`; } else if (j >= 0) st.msg = `The host said no to ${st.nm[j]}\u2019s buy-in.`;
      st.n++; return true;
    }
    if (boss && x === 'opt' && (!a.o || a.o === 'max')) { if (!maxOK(a.v, casOn())) return false; st.o = { ...crOpt(st), max: a.v }; st.n++; return true; }
    if (boss && x === 'house') { // only between rolls with no point, so nobody's bet changes hands mid-way
      if (st.pt) return false;
      const nh = a.o === 'cpu' ? '' : a.o; if (nh && !st.p.includes(nh)) return false;
      const j = st.p.indexOf(nh); if (j >= 0) for (const k of CR_AREAS) if (st.b[j][k]) { st.c[j] += st.b[j][k]; delete st.b[j][k]; }
      st.hid = nh; crFix(st); st.msg = nh ? `${st.nm[j]} is the house now.` : 'The computer is the house.'; st.n++; return true;
    }
    if (i < 0) return false;
    let ok = false;
    if (x === 'buy') { const v = q4(a.v); if (v >= (casOn() ? 0.5 : 1) && v <= BJ_MAXBUY) { if (boss) { st.c[i] += v; casBought(id, v); st.msg = `${st.nm[i]} bought in for ${fmtC(v)} more chips.`; } else st.rq = [...st.rq.filter(r => r[0] !== id), [id, v]].slice(-BJ_MAX); ok = true; } }
    else if (x === 'nobuy') { const L = st.rq.length; st.rq = st.rq.filter(r => r[0] !== id); ok = st.rq.length !== L; }
    else if (x === 'bet') { const k = a.o, v = q4(a.v); if (id !== st.hid && CR_AREAS.includes(k) && chipOK(v, casOn()) && crCanBet(st, k, st.b[i]) && v <= st.c[i] && (st.b[i][k] || 0) + v <= crCap(st, k, st.b[i])) { st.c[i] -= v; st.b[i][k] = (st.b[i][k] || 0) + v; ok = true; } }
    else if (x === 'take') { const k = a.o; if (CR_AREAS.includes(k) && st.b[i][k] && crCanTake(st, k)) { st.c[i] += st.b[i][k]; delete st.b[i][k]; crOrphans(st, i); ok = true; } }
    else if (x === 'clr') { for (const k of CR_AREAS) if (st.b[i][k] && crCanTake(st, k)) { st.c[i] += st.b[i][k]; delete st.b[i][k]; ok = true; } crOrphans(st, i); }
    else if (x === 'roll') { if (id === st.sh || boss) { st.lb = {}; st.p.forEach((p, j) => { const o = {}; for (const k in st.b[j]) if (!/^[cd]\d/.test(k)) o[k] = st.b[j][k]; if (Object.keys(o).length) st.lb[p] = o; }); crRoll(st); ok = true; } }
    else if (x === 'rebet') { if (id !== st.hid) ok = crRebet(st, i); } // the room host can roll for a shooter who wandered off
    if (ok) st.n++;
    return ok;
  }
  /* ---- Roulette (play chips only). American wheel (0 and 00) by default, or European (single 0), picked by the room host.
   *      Everyone bets on the same spin; anyone at the table can spin. The house is always the computer.
   *      Bets: straight up, splits, streets, corners, six lines, the top line / first four, columns, dozens and the even-money bets. ---- */
  const RL_US = ['0', '28', '9', '26', '30', '11', '7', '20', '32', '17', '5', '22', '34', '15', '3', '24', '36', '13', '1', '00', '27', '10', '25', '29', '12', '8', '19', '31', '18', '6', '21', '33', '16', '4', '23', '35', '14', '2'];
  const RL_EU = ['0', '32', '15', '19', '4', '21', '2', '25', '17', '34', '6', '27', '13', '36', '11', '30', '8', '23', '10', '5', '24', '16', '33', '1', '20', '14', '31', '9', '22', '18', '29', '7', '28', '12', '35', '3', '26'];
  const RL_RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].map(String));
  const RL_SPIN = 7600, RL_LAND = 6000; // the whole spin, and when the ball drops into its pocket
  const RL_ARR = ['p', 'nm', 'c', 'b', 'r'];
  const rlCol = n => n === '0' || n === '00' ? 'g' : RL_RED.has(n) ? 'r' : 'k';
  const rlOpt = st => ({ max: maxOK(st?.o?.max, true) ? st.o.max : 100, w: st?.o?.w === 'eu' ? 'eu' : 'us' });
  const rlWheel = st => rlOpt(st).w === 'eu' ? RL_EU : RL_US;
  const rlFresh = o => ({ p: [], nm: [], c: [], b: [], r: [], ph: 'bet', res: '', rn: 0, hist: [], msg: '', o: o || { max: 100, w: 'us' }, rq: [], n: 0, t0: 0, lb: {}, sp: '' });
  function rlNums(k, w) { // the numbers a bet covers
    let m;
    if ((m = k.match(/^n(00|\d{1,2})$/))) return [m[1]];
    if ((m = k.match(/^s(00|\d{1,2})_(00|\d{1,2})$/))) return [m[1], m[2]];
    const a = +k.slice(1), r = (x, y) => Array.from({ length: y - x + 1 }, (_, i) => String(x + i));
    if (k === 'tl') return w === 'eu' ? ['0', '1', '2', '3'] : ['0', '00', '1', '2', '3'];
    if (k[0] === 't') return r(a, a + 2);
    if (k[0] === 'q') return [a, a + 1, a + 3, a + 4].map(String);
    if (k[0] === 'l') return r(a, a + 5);
    if (k[0] === 'c') return r(1, 36).filter(n => +n % 3 === a % 3);
    if (k[0] === 'd') return r(12 * a - 11, 12 * a);
    return { lo: r(1, 18), hi: r(19, 36), ev: r(1, 36).filter(n => +n % 2 === 0), od: r(1, 36).filter(n => +n % 2), rd: [...RL_RED], bk: r(1, 36).filter(n => !RL_RED.has(n)) }[k] || [];
  }
  const rlPay = (k, w) => k === 'tl' ? (w === 'eu' ? 8 : 6) : 36 / rlNums(k, w).length - 1; // 35, 17, 11, 8, 5, 2 or 1 to 1
  const RL_KEYS = {};
  function rlKeys(w) { // every spot you can bet on, for this wheel
    if (RL_KEYS[w]) return RL_KEYS[w];
    const K = ['0', ...(w === 'eu' ? [] : ['00'])].map(z => 'n' + z);
    for (let n = 1; n <= 36; n++) {
      K.push('n' + n);
      if (n <= 33) K.push(`s${n}_${n + 3}`);
      if (n % 3) { K.push(`s${n}_${n + 1}`); if (n <= 32) K.push('q' + n); }
      if (n % 3 === 1) { K.push('t' + n); if (n <= 31) K.push('l' + n); }
    }
    K.push(...(w === 'eu' ? ['s0_1', 's0_2', 's0_3'] : ['s0_1', 's0_2', 's00_2', 's00_3', 's0_00']), 'tl', 'c1', 'c2', 'c3', 'd1', 'd2', 'd3', 'lo', 'hi', 'ev', 'od', 'rd', 'bk');
    return RL_KEYS[w] = new Set(K);
  }
  const rlClean = (x, w) => { const o = {}; for (const k in x || {}) if (rlKeys(w).has(k) && x[k] > 0) o[k] = x[k]; return o; };
  function rlLeave(st, i) {
    const id = st.p[i];
    if (st.ph === 'spin') rlSettleOne(st, i); else for (const k in st.b[i] || {}) st.c[i] += st.b[i][k];
    st.rq = (st.rq || []).filter(r => r[0] !== id);
    for (const k of RL_ARR) st[k].splice(i, 1);
    if (!st.p.length) Object.assign(st, rlFresh(st.o));
  }
  function rlSettleOne(st, j) {
    const w = rlOpt(st).w, b = st.b[j] || {}; let net = 0;
    for (const k in b) { if (rlNums(k, w).includes(st.res)) { const x = b[k] * rlPay(k, w); st.c[j] += x + b[k]; net += x; } else net -= b[k]; }
    st.b[j] = {}; st.r[j] = net; return net;
  }
  function rlSettle(st) {
    if (st.ph !== 'spin') return;
    st.p.forEach((_, j) => rlSettleOne(st, j));
    const n = st.res, c = rlCol(n);
    st.hist = [n, ...(st.hist || [])].slice(0, 14);
    st.msg = `${n} ${c === 'g' ? 'green' : c === 'r' ? 'red' : 'black'}${n !== '0' && n !== '00' ? ` \u00B7 ${+n % 2 ? 'odd' : 'even'} \u00B7 ${+n <= 18 ? '1 to 18' : '19 to 36'}` : ''}`;
    st.ph = 'bet';
  }
  function rlApply(S, id, a) {
    S.rl = S.rl || rlFresh(); const st = S.rl, i = st.p.indexOf(id), w = rlOpt(st).w;
    for (const k of RL_ARR) if (!Array.isArray(st[k]) || st[k].length !== st.p.length) st[k] = st.p.map((_, j) => st[k]?.[j] ?? (k === 'c' || k === 'r' ? 0 : k === 'b' ? {} : ''));
    st.b = st.b.map(x => rlClean(x, w)); st.rq = st.rq || []; st.lb = st.lb || {};
    if (st.ph === 'spin' && Date.now() - st.t0 > RL_SPIN + 4000) rlSettle(st); // the spinner's timer got lost (closed tab): finish the spin
    if (a.a === 'sit') {
      if (i >= 0 || st.p.length >= BJ_MAX || isCpu(id)) return false;
      for (const o of [...MG_KEYS, 'bj', 'cr']) if (S[o]?.p.includes(id)) mgLeave(S, o, id);
      st.p.push(id); st.nm.push(mgName(id)); st.c.push(casChips(id, BJ_START)); st.b.push({}); st.r.push(0);
      st.n++; return true;
    }
    if (a.a !== 'rl') { if (a.a === 'up' && i >= 0) { rlLeave(st, i); st.n++; return true; } return false; }
    const x = a.x, boss = id === myId;
    if (boss && x === 'settle') { if (st.ph !== 'spin' || a.k !== st.rn) return false; rlSettle(st); st.n++; return true; }
    if (boss && (x === 'ok' || x === 'deny')) {
      const r = st.rq.find(r => r[0] === a.o); if (!r) return false;
      st.rq = st.rq.filter(q => q !== r); const j = st.p.indexOf(r[0]);
      if (x === 'ok' && j >= 0) { st.c[j] += r[1]; casBought(r[0], r[1]); st.msg = `${st.nm[j]} bought in for ${fmtC(r[1])} more chips.`; } else if (j >= 0) st.msg = `The host said no to ${st.nm[j]}\u2019s buy-in.`;
      st.n++; return true;
    }
    if (boss && x === 'opt' && st.ph === 'bet') {
      if (a.o === 'max' && maxOK(a.v, casOn())) st.o = { ...rlOpt(st), max: a.v };
      else if (a.o === 'w' && (a.v === 1 || a.v === 2) && !st.b.some(b => Object.keys(b).length)) { st.o = { ...rlOpt(st), w: a.v === 2 ? 'eu' : 'us' }; st.lb = {}; st.msg = a.v === 2 ? 'European wheel: a single 0.' : 'American wheel: 0 and 00.'; }
      else return false;
      st.n++; return true;
    }
    if (i < 0) return false;
    let ok = false;
    const b = st.b[i], max = rlOpt(st).max;
    if (x === 'buy') { const v = q4(a.v); if (v >= (casOn() ? 0.5 : 1) && v <= BJ_MAXBUY) { if (boss) { st.c[i] += v; casBought(id, v); st.msg = `${st.nm[i]} bought in for ${fmtC(v)} more chips.`; } else st.rq = [...st.rq.filter(r => r[0] !== id), [id, v]].slice(-BJ_MAX); ok = true; } }
    else if (x === 'nobuy') { const L = st.rq.length; st.rq = st.rq.filter(r => r[0] !== id); ok = st.rq.length !== L; }
    else if (st.ph !== 'bet') return false; // no more bets while the ball is rolling
    else if (x === 'bet') { const k = a.o, v = q4(a.v); if (rlKeys(w).has(k) && chipOK(v, casOn()) && v <= st.c[i] && (b[k] || 0) + v <= max) { st.c[i] -= v; b[k] = (b[k] || 0) + v; ok = true; } }
    else if (x === 'take') { const k = a.o; if (b[k]) { st.c[i] += b[k]; delete b[k]; ok = true; } }
    else if (x === 'clr') { for (const k in b) { st.c[i] += b[k]; delete b[k]; ok = true; } }
    else if (x === 'rebet') { const L = st.lb[id] || {}; for (const k in L) { if (!rlKeys(w).has(k)) continue; const need = Math.min(L[k], max) - (b[k] || 0); if (need > 0 && need <= st.c[i]) { st.c[i] -= need; b[k] = (b[k] || 0) + need; ok = true; } } }
    else if (x === 'spin') {
      const W = rlWheel(st); st.lb = {}; st.p.forEach((p, j) => { if (Object.keys(st.b[j]).length) st.lb[p] = { ...st.b[j] }; });
      st.res = W[Math.random() * W.length | 0]; st.ph = 'spin'; st.t0 = Date.now(); st.rn++; st.sp = id; st.r = st.p.map(() => 0);
      st.msg = `${st.nm[i]} spun the wheel. No more bets!`;
      const k = st.rn; setTimeout(() => mgSend({ g: 'rl', a: 'rl', x: 'settle', k }), RL_SPIN); // runs on the host (or your own device when playing alone)
      ok = true;
    }
    if (ok) st.n++;
    return ok;
  }
  /* ---- Casino night (a Speakeasy chip tournament): everyone starts at 0, the host hands out play chips, and blackjack + craps share each person's stack ---- */
  const casOn = () => !!(H && H.casino?.on && mode === 'host' && !mgSolo);
  const casChips = (id, dflt) => casOn() ? (H.casino.bank[id] || 0) : dflt;
  function casBought(id, v) { if (casOn()) H.casino.bi[id] = (H.casino.bi[id] || 0) + v; }
  function casSync() { // the stack at whichever table you sit at is your tournament stack
    if (!casOn() || !H.mg) return;
    const B = H.casino.bank, bj = H.mg.bj, cr = H.mg.cr, rl = H.mg.rl;
    if (rl) rl.p.forEach((id, j) => { B[id] = rl.c[j]; });
    if (bj) bj.p.forEach((id, j) => { if (!isCpu(id) && !bjSub(id)) B[id] = bj.c[j]; });
    if (cr) cr.p.forEach((id, j) => { B[id] = cr.c[j]; });
  }
  function casGive(id, v) { // host adds (or takes away, with a minus) chips for one player, wherever they're sitting
    if (!casOn() || !Number.isFinite(v) || !v) return false;
    casSync();
    const B = H.casino.bank, cur = B[id] || 0, nv = Math.max(0, q4(cur + v)), d = q4(nv - cur); if (!d) return false;
    B[id] = nv; H.casino.bi[id] = (H.casino.bi[id] || 0) + d;
    const bj = H.mg?.bj, cr = H.mg?.cr, j1 = bj ? bj.p.indexOf(id) : -1, j2 = cr ? cr.p.indexOf(id) : -1;
    if (j1 >= 0) { bj.c[j1] = nv; bj.n++; } if (j2 >= 0) { cr.c[j2] = nv; cr.n++; }
    const rl = H.mg?.rl, j3 = rl ? rl.p.indexOf(id) : -1; if (j3 >= 0) { rl.c[j3] = nv; rl.n++; }
    return true;
  }
  function casStart() {
    if (!H || mode !== 'host' || H.ph !== 'lobby') return;
    H.casino = { on: true, bank: {}, bi: {}, t: Date.now() };
    H.mg = H.mg || {}; // everyone at the tables starts the tournament at 0
    if (H.mg.bj) { H.mg.bj.c = H.mg.bj.c.map(() => 0); H.mg.bj.bt = H.mg.bj.bt.map(() => 0); H.mg.bj.rq = []; H.mg.bj.n++; }
    if (H.mg.cr) { H.mg.cr.c = H.mg.cr.c.map(() => 0); H.mg.cr.b = H.mg.cr.b.map(() => crBets()); H.mg.cr.rq = []; H.mg.cr.n++; }
    if (H.mg.rl) { const R = H.mg.rl; if (R.ph === 'spin') rlSettle(R); R.c = R.c.map(() => 0); R.b = R.b.map(() => ({})); R.rq = []; R.lb = {}; R.n++; }
    broadcast();
  }
  function casEnd() { if (!H?.casino?.on) return; casSync(); H.casino.on = false; H.casino.end = Date.now(); broadcast(); }
  function hostMg(id, a) { if (!H || H.ph !== 'lobby') return false; H.mg = H.mg || {}; return mgApply(H.mg, id, a); }
  /* ---- the Speakeasy: a knockout tournament of one mini game (host runs the bracket; every match plays at the same time) ---- */
  function hostSpkOpen(g, nc, lv) {
    if (!H || mode !== 'host' || H.ph !== 'lobby' || !SPK_KEYS.includes(g)) return;
    nc = Math.max(0, Math.min(7, nc | 0)); lv = CPU_LV[lv] ? lv : 'm'; H.spkCpu = [nc, lv];
    const ids = shuffle([...Object.keys(H.pl).filter(id => H.pl[id].on), ...Array.from({ length: nc }, (_, k) => `cpu:${lv}:${k + 1}`)]);
    if (ids.length < 2) { showErr('A tournament needs at least 2 players. Pick some computer players in the Speakeasy box, or wait for friends to join.'); ui?.querySelector('.err')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    H.mg = {}; H.tn = { g, rounds: [], ch: '' };
    spkRound(ids); H.ph = 'spk'; broadcast();
  }
  function spkRound(ids) {
    const g = H.tn.g, ms = [];
    if (ids.length % 2) { // the bye goes to someone who hasn't had one yet
      H.tn.byes = H.tn.byes || [];
      const k = ids.findLastIndex ? ids.findLastIndex(id => !H.tn.byes.includes(id)) : -1, bi = k >= 0 ? k : ids.length - 1;
      ids = [...ids.slice(0, bi), ...ids.slice(bi + 1), ids[bi]]; H.tn.byes.push(ids[ids.length - 1]);
    }
    for (let i = 0; i < ids.length; i += 2) {
      const a = ids[i], b = ids[i + 1];
      ms.push(b ? { p: [a, b], nm: [mgName(a), mgName(b)], ...mgFresh(g), dr: 0 } : { p: [a, ''], nm: [mgName(a), ''], bye: 1, w: 0 });
    }
    H.tn.rounds.push(ms);
  }
  function spkAfter(ms) { // when every match of the round is decided, the winners move on
    if (!H?.tn || H.tn.rounds[H.tn.rounds.length - 1] !== ms || H.tn.ch) return;
    if (ms.some(m => m.w !== 0 && m.w !== 1)) return;
    const wn = ms.map(m => m.p[m.w]);
    if (wn.length === 1) H.tn.ch = wn[0]; else spkRound(wn);
    broadcast();
  }
  function spkDecided(ms, M) {
    if (M.w == null || spkDec.get(M) === (M.dr || 0)) return; spkDec.set(M, M.dr || 0); // once per decision
    if (M.w === 'd' && (M.dr || 0) >= 2 && M.p.some(isCpu)) M.w = Math.random() < .5 ? 0 : 1; // a computer can draw forever (Hard tic tac toe), so the third draw is a coin toss
    if (M.w === 'd') setTimeout(() => { if (H?.tn && M.w === 'd') { M.p.reverse(); M.nm.reverse(); Object.assign(M, mgFresh(H.tn.g)); M.dr = (M.dr || 0) + 1; broadcast(); } }, 3000); // a draw is replayed with sides swapped
    else if (M.w === 0 || M.w === 1) setTimeout(() => spkAfter(ms), 3000);
  }
  function hostSpkMove(id, mi, m) {
    const ms = H?.tn?.rounds[H.tn.rounds.length - 1], M = ms?.[mi];
    if (H?.ph !== 'spk' || !M || M.bye || H.tn.ch) return false;
    if (!mgApply({ [H.tn.g]: M }, id, { g: H.tn.g, a: 'mv', m })) return false;
    spkDecided(ms, M); return true;
  }
  function spkForfeit(id) { // a player who drops out loses their current match
    const ms = H?.tn?.rounds[H.tn.rounds.length - 1]; if (!ms || H.tn.ch) return false;
    const M = ms.find(m => !m.bye && m.p.includes(id) && m.w !== 0 && m.w !== 1); if (!M) return false;
    M.w = 1 - M.p.indexOf(id); M.ff = 1; spkDecided(ms, M); return true;
  }
  const cpuTimers = new WeakMap(), spkWrap = new WeakMap(), spkDec = new WeakMap();
  function mgCpuTick(S, after) { // computer players move after a short "thinking" pause; timed games (Reaction Duel) tick here too
    if (!S) return;
    const T = cpuTimers.get(S) || {}; cpuTimers.set(S, T);
    for (const g of MG_KEYS) {
      const st = S[g], G = MG[g]; if (!st || st.w != null || !st.p[0] || !st.p[1]) continue;
      if (G.tick && !T['t' + g]) { const r = G.tick(st, Date.now()); if (r === true) { T['t' + g] = setTimeout(() => { T['t' + g] = null; after(); }, 0); } else if (typeof r === 'number') T['t' + g] = setTimeout(() => { T['t' + g] = null; mgCpuTick(S, after); }, Math.max(30, r)); }
      for (const seat of [0, 1]) {
        const cid = st.p[seat], tk = g + seat; if (!isCpu(cid) || T[tk]) continue;
        if (!(G.simul ? G.wants(st, seat) : st.t === seat)) continue;
        const key = st.n + ':' + (st.go || 0), lv = cid[4];
        T[tk] = setTimeout(() => {
          T[tk] = null;
          const cur = S[g]; if (!cur || cur.w != null || cur.p[seat] !== cid) return;
          if (cur.n + ':' + (cur.go || 0) !== key) { mgCpuTick(S, after); return; }
          const m = G.cpu ? G.cpu(cur, seat, lv) : MGAI.move(g, cur, lv);
          if (m != null && mgApply(S, cid, { g, a: 'mv', m })) after(); else mgCpuTick(S, after);
        }, G.cpuDelay ? G.cpuDelay(lv) : 450 + Math.random() * 350);
      }
    }
  }
  function hostKick(id) {
    if (!H || mode !== 'host' || id === myId || !H.pl[id]) return;
    H.kk = [...(H.kk || []), id].slice(-20); mgFree(id); if (H.ph === 'spk') spkForfeit(id); delete H.pl[id]; delete H.taps?.[id]; if (H.tm) delete H.tm[id];
    broadcast();
  }
  function hostMute(id) {
    if (!H || mode !== 'host' || id === myId || !H.pl[id]) return;
    H.mu = (H.mu || []).includes(id) ? H.mu.filter(x => x !== id) : [...(H.mu || []), id];
    broadcast();
  }
  function hostLastCall() {
    if (!H || H.ph !== 'q' || H.paused) return;
    const left = H.dl - Date.now(); if (left <= 6000) return;
    H.dl = Date.now() + 5000; H.lc = (H.lc || 0) + 1;
    if (bzOn() && H.bz?.cur && H.bz.dl > H.dl - 500) H.bz.dl = H.dl - 500;
    broadcast();
  }
  function submitSeason() {
    const list = Object.values(H.pl);
    if (typeof window.TT_SEASON?.submit === 'function' && !String(H.cfg.cat).startsWith('custom:')) for (const p of list) { try { window.TT_SEASON.submit({ name: p.n, avatar: p.v || '', score: p.sc, mode: 'live' }); } catch (e) { console.warn('[TTMP] season', e); } }
    if (room?._fb && H.cfg.season) fbSeasonAdd(room._fb, H.cfg.season, list, H.tb?.w);
  }
  function broadcast() {
    if (!H) return;
    if (H.ph === 'final' && !H.subm) { H.subm = 1; submitSeason(); }
    const s = snap();
    store.set('host', { at: Date.now(), H: { ...H, used: [...H.used] } });
    let p = { r: 'h', s };
    if (JSON.stringify(p).length > 3900) { s.pl = s.pl.slice(0, 8); }
    presence(p);
    render(s);
    if (H.ph === 'lobby' && H.mg) mgCpuTick(H.mg, broadcast);
    if (H.ph === 'spk' && H.tn && !H.tn.ch) { const ms = H.tn.rounds[H.tn.rounds.length - 1] || [], g = H.tn.g; for (const M of ms) if (!M.bye && M.w == null && (MG[g].tick || M.p.some(isCpu))) { let W = spkWrap.get(M); if (!W) { W = { [g]: M }; spkWrap.set(M, W); } mgCpuTick(W, () => { spkDecided(ms, M); broadcast(); }); } }
  }
  function hostStartRound() {
    if (H.ph === 'lobby') H.mg = {}; // mini games end when the trivia starts
    H.rd++; H.qi = 0; H.qs = pickQuestions(H.cfg, H.used); hostAsk();
  }
  const RTYPES = [['classic', 'Classic (everyone answers)'], ['buzzer', 'Buzzer (first to buzz answers)'], ['hot', 'Hot seat (one player per question, double points)']];
  const rtypeOk = k => true;
  const BUZZ_MS = 7000, WAGER_MS = 25000;
  const isWagerQ = () => H.cfg.wager && H.rd >= H.cfg.rounds && H.qi === QPR - 1;
  const bzOn = () => H.cfg.rtype === 'buzzer' && !H.wgQ;
  const hotOn = () => H.cfg.rtype === 'hot' && !H.wgQ && !!H.seat;
  function pickSeat() { // takes turns through the players who are here, in join order
    const live = Object.keys(H.pl).filter(id => H.pl[id].on);
    if (!live.length) return null;
    const n = H.seatN || 0; H.seatN = n + 1;
    return live[n % live.length];
  }
  const baseOf = q => ({ e: 100, m: 200, h: 300 }[q?.d] || 200);
  function hostAsk() {
    if (isWagerQ() && !H.wgDone) { H.ph = 'wg'; H.wg = {}; H.paused = false; H.dl = Date.now() + WAGER_MS; broadcast(); armTick(); return; }
    H.wgQ = isWagerQ() && H.wgDone;
    H.ph = 'q'; H.paused = false; H.dl = Date.now() + H.cfg.secs * 1000; H.ans[curKey()] = {}; H.qStart = Date.now(); H.lc = 0;
    H.bz = { cur: null, dl: 0, queue: [] };
    H.seat = H.cfg.rtype === 'hot' && !H.wgQ ? pickSeat() : null;
    broadcast(); armTick();
  }
  const wagerMax = id => Math.max(H.pl[id]?.sc || 0, 500);
  function hostRecordWager(id, v) {
    if (!H || H.ph !== 'wg' || !H.pl[id] || H.wg[id] != null) return false;
    v = Math.round(Number(v)); if (!Number.isFinite(v)) return false;
    H.wg[id] = Math.max(0, Math.min(wagerMax(id), v));
    const live = Object.entries(H.pl).filter(([, p]) => p.on);
    if (live.every(([i]) => H.wg[i] != null)) setTimeout(hostWagerDone, 600);
    return true;
  }
  function hostWagerDone() { if (!H || H.ph !== 'wg') return; clearInterval(tickT); H.wgDone = 1; hostAsk(); }
  function hostBuzz(id) {
    if (!H || H.ph !== 'q' || H.paused || !bzOn() || !H.pl[id] || H.ans[curKey()]?.[id] || H.bz.queue.includes(id)) return false;
    H.bz.queue.push(id);
    if (!H.bz.cur) hostNextBuzzer();
    return true;
  }
  function hostNextBuzzer() {
    const A = H.ans[curKey()] || {};
    H.bz.cur = H.bz.queue.find(id => !A[id] && H.pl[id]?.on) || null;
    if (H.bz.cur) { H.bz.dl = Date.now() + BUZZ_MS; if (H.dl < H.bz.dl + 500) H.dl = H.bz.dl + 500; sfx('join'); }
  }
  function hostBuzzTimeout() {
    const id = H.bz.cur, A = H.ans[curKey()], pen = Math.round(baseOf(H.qs[H.qi]) / 2);
    if (!id || A[id]) return;
    A[id] = { c: -1, ok: false, pt: -pen }; H.pl[id].sc -= pen;
    H.bz.cur = null; hostAfterBuzzWrong();
  }
  function hostAfterBuzzWrong() {
    const A = H.ans[curKey()] || {}, live = Object.entries(H.pl).filter(([, p]) => p.on);
    if (live.length && live.every(([i]) => A[i])) { setTimeout(hostReveal, 600); return; }
    hostNextBuzzer();
  }
  function hostReveal() {
    if (H.ph !== 'q') return;
    H.ph = 'rev'; clearInterval(tickT);
    const A = H.ans[curKey()] || {};
    for (const id in H.pl) H.pl[id].last = A[id] ? { ok: A[id].ok, pt: A[id].pt } : { ok: false, pt: 0 };
    H.sx = H.sx || {};
    for (const id in H.pl) { // end-of-game stats (only questions this player could answer count)
      const hot = H.cfg.rtype === 'hot' && H.seat && !H.wgQ, bz = H.cfg.rtype === 'buzzer' && !H.wgQ;
      if ((hot && H.seat !== id) || (bz && !A[id]) || !H.pl[id].on && !A[id]) continue;
      const x = H.sx[id] = H.sx[id] || { c: 0, a: 0, cur: 0, best: 0, fast: 0 };
      x.a++;
      if (A[id]?.ok) { x.c++; x.cur++; x.best = Math.max(x.best, x.cur); if (A[id].ms > 0 && (!x.fast || A[id].ms < x.fast)) x.fast = A[id].ms; } else x.cur = 0;
    }
    broadcast();
    clearTimeout(revealT);
    revealT = setTimeout(() => { if (H && H.ph === 'rev' && !H.paused) hostAfterReveal(); }, REVEAL_MS);
  }
  function hostAfterReveal() {
    H.wgQ = false;
    if (H.qi < QPR - 1) { H.qi++; hostAsk(); }
    else if (H.rd >= H.cfg.rounds) hostTieOrFinal();
    else { H.ph = 'board'; broadcast(); }
  }
  function hostTieOrFinal() {
    const live = Object.entries(H.pl).filter(([, p]) => p.on), best = Math.max(...live.map(([, p]) => p.sc), 0);
    let tied = live.filter(([, p]) => p.sc === best).map(([id]) => id);
    if (H.cfg.teams) { // teams tie: everyone here guesses, the closest player wins it for their team
      assignTeams();
      const tot = [0, 1].map(t => Object.entries(H.pl).filter(([id]) => H.tm[id] === t).reduce((a, [, p]) => a + p.sc, 0));
      const both = [0, 1].every(t => live.some(([id]) => H.tm[id] === t));
      tied = tot[0] === tot[1] && both ? live.map(([id]) => id) : [];
    }
    if (tied.length < 2 || best === 0 && !live.length) { H.ph = 'final'; return broadcast(); }
    const [t, k] = tbBank()[Math.random() * tbBank().length | 0];
    H.tb = { t, k, ids: tied, g: {} }; H.ph = 'tb'; H.dl = Date.now() + TB_SECS * 1000;
    broadcast(); armTick();
  }
  function hostTbReveal() {
    if (H.ph !== 'tb') return;
    clearInterval(tickT);
    const ds = H.tb.ids.filter(id => H.tb.g[id] != null).map(id => Math.abs(H.tb.g[id] - H.tb.k));
    const bestD = ds.length ? Math.min(...ds) : null;
    H.tb.w = H.tb.ids.filter(id => H.tb.g[id] != null && Math.abs(H.tb.g[id] - H.tb.k) === bestD);
    H.ph = 'tbrev'; broadcast();
    clearTimeout(revealT); revealT = setTimeout(() => { if (H && H.ph === 'tbrev') { H.ph = 'final'; broadcast(); } }, 7000);
  }
  function hostToLobby() {
    if (!H) return;
    clearInterval(tickT); clearTimeout(revealT);
    for (const id in H.pl) { H.pl[id].sc = 0; H.pl[id].last = null; H.pl[id].used = ''; }
    H.rd = 0; H.qi = 0; H.ph = 'lobby'; H.ans = {}; H.tb = null; H.subm = 0; H.pu = {}; H.paused = false; H.wgDone = 0; H.wgQ = false; H.wg = {}; H.seat = null; H.seatN = 0; H.tn = null; H.sx = {}; H.taps = {}; H.lb = (H.lb || 1) + 1; H.lc = 0; H.rc = 0; Object.values(H.pl).forEach(p => { p.rd = 0; });
    broadcast();
  }
  function hostAdvance() { // host "Skip / Next" button
    if (!H) return;
    if (H.ph === 'lobby' || H.ph === 'board') hostStartRound();
    else if (H.ph === 'q') hostReveal();
    else if (H.ph === 'rev') { clearTimeout(revealT); hostAfterReveal(); }
    else if (H.ph === 'tb') hostTbReveal();
    else if (H.ph === 'tbrev') { clearTimeout(revealT); H.ph = 'final'; broadcast(); }
  }
  function hostPause() {
    if (!H || !(H.ph === 'q' || H.ph === 'rev')) return;
    if (!H.paused) { H.paused = true; H.left = Math.max(0, H.dl - Date.now()); clearTimeout(revealT); }
    else { H.paused = false; if (H.ph === 'q') H.dl = Date.now() + H.left; else revealT = setTimeout(() => H && H.ph === 'rev' && hostAfterReveal(), 1500); }
    broadcast();
  }
  function hostPowerUp(id, k, f) {
    const P = H?.pl[id];
    if (!H || !H.cfg.pu || H.ph !== 'q' || H.paused || k !== curKey() || !P || (P.used || '').includes(f) || H.ans[k]?.[id] || (hotOn() && H.seat !== id)) return false;
    P.used = (P.used || '') + f;
    const st = (H.pu[k] = H.pu[k] || {})[id] = H.pu[k]?.[id] || {};
    if (f === 'd') st.d = 1;
    if (f === 'f' && H.qs[H.qi]?.ty === 't') { P.used = P.used.replace('f', ''); return false; }
    if (f === 'f') { const q = H.qs[H.qi]; st.ff = shuffle([0, 1, 2, 3].filter(i => i !== q.k)).slice(0, 2); }
    return true;
  }
  function hostRecord(id, k, c) {
    if (H && H.ph === 'tb' && k === 'tb') {
      const g = Number(c);
      if (!H.tb.ids.includes(id) || H.tb.g[id] != null || !Number.isFinite(g)) return false;
      H.tb.g[id] = g;
      if (H.tb.ids.filter(i => H.pl[i]?.on).every(i => H.tb.g[i] != null)) setTimeout(hostTbReveal, 600);
      return true;
    }
    if (!H || H.ph !== 'q' || H.paused || k !== curKey() || !H.pl[id]) return false;
    if (bzOn() && H.bz?.cur !== id) return false;
    if (hotOn() && H.seat !== id) return false;
    const q = H.qs[H.qi], A = H.ans[k];
    if (A[id] || (q.ty === 't' ? !(typeof c === 'string' && c.trim()) : !(c >= 0 && c < 4))) return false;
    if (q.ty === 't') c = c.trim().slice(0, 60);
    const frac = Math.max(0, Math.min(1, (H.dl - Date.now()) / (H.cfg.secs * 1000)));
    const base = { e: 100, m: 200, h: 300 }[q.d] || 200, ok = q.ty === 't' ? matchAnswer(c, q.ans, q.alts) : c === q.k, pt = ok ? Math.round(base * (H.cfg.speed || (H.cfg.blur && q.p?.k === 'img') ? 1 + 0.5 * frac : 1)) : 0; // same rule as solo: 100/200/300, + up to 50% for speed only if the host turned it on
    const dbl = H.cfg.pu && H.pu[k]?.[id]?.d;
    let pts = ok && dbl ? pt * 2 : pt;
    if (H.wgQ) pts = ok ? (H.wg?.[id] || 0) : -(H.wg?.[id] || 0);
    else if (bzOn()) pts = ok ? base * (dbl ? 2 : 1) : -Math.round(base / 2);
    else if (hotOn()) pts *= 2;
    A[id] = { c, ok, pt: pts, ms: Date.now() - (H.qStart || Date.now()) }; H.pl[id].sc += pts;
    if (hotOn()) { setTimeout(hostReveal, 600); return true; }
    if (bzOn()) { H.bz.cur = null; if (ok) setTimeout(hostReveal, 600); else hostAfterBuzzWrong(); return true; }
    const live = Object.entries(H.pl).filter(([, p]) => p.on);
    if (live.length && live.every(([i]) => A[i])) setTimeout(hostReveal, 600);
    return true;
  }
  function armTick() {
    clearInterval(tickT);
    tickT = setInterval(() => {
      if (!H || (H.ph !== 'q' && H.ph !== 'tb' && H.ph !== 'wg')) return clearInterval(tickT);
      if (H.paused) return;
      if (H.ph === 'q' && bzOn() && H.bz?.cur && Date.now() >= H.bz.dl) { hostBuzzTimeout(); if (H.ph === 'q') broadcast(); return; }
      if (Date.now() >= H.dl) (H.ph === 'tb' ? hostTbReveal : H.ph === 'wg' ? hostWagerDone : hostReveal)(); else broadcast();
    }, 1000);
  }
  function hostOnPeers(peers) {
    if (!H) return;
    H.taps = H.taps || {}; H.lb = H.lb || 1;
    let changed = false;
    const seen = new Set();
    for (const p of peers) {
      const pr = p.presence || {};
      if (pr.r === 'h' && !p.sameTab && pr.s?.code === H.code && pr.s.seq > 0) { /* another host on this code */ }
      if (pr.r !== 'p' || typeof pr.id !== 'string' || p.sameTab) continue;
      const id = pr.id.slice(0, 24), n = String(pr.n || 'Player').slice(0, 16).trim() || 'Player';
      if ((H.kk || []).includes(id)) continue; // removed by the host
      seen.add(id);
      const v = String(pr.v || '').slice(0, 24);
      if (!H.pl[id]) {
        if (Object.values(H.pl).filter(q => q.on).length >= roomCap()) { if ((H.wt = H.wt || {})[id] !== n) { H.wt[id] = n; changed = true; sfx('join'); } continue; }
        if (H.wt?.[id]) delete H.wt[id];
        H.pl[id] = { n, v, sc: 0, last: null, on: true, used: '' }; changed = true; sfx('join'); }
      else if (!H.pl[id].on || H.pl[id].n !== n || H.pl[id].v !== v) { H.pl[id].on = true; H.pl[id].n = n; H.pl[id].v = v; changed = true; }
      { const ti = typeof pr.ti === 'string' ? pr.ti.slice(0, 24) : null, cp = typeof pr.cp === 'string' ? pr.cp.trim().slice(0, 40) || null : null, P = H.pl[id]; if (P && (P.ti !== ti || P.cp !== cp)) { P.ti = ti; P.cp = cp; changed = true; } }
      { const rd = H.ph === 'lobby' && pr.rd === H.lb ? 1 : 0, P = H.pl[id]; if (P && (P.rd || 0) !== rd) { P.rd = rd; changed = true; } }
      if (H.ph === 'lobby' && pr.tp && pr.tp.k === H.lb) { const c = Math.max(0, Math.min(9999, Number(pr.tp.c) | 0)); if ((H.taps[id] || 0) !== c) { H.taps[id] = c; changed = true; } }
      if (pr.mg && typeof pr.mg.k === 'string' && (H.mgK = H.mgK || {})[id] !== pr.mg.k) { H.mgK[id] = pr.mg.k; if (pr.mg.tm != null ? hostSpkMove(id, pr.mg.tm | 0, pr.mg.m) : hostMg(id, pr.mg)) changed = true; }
      if (pr.bz && pr.bz.k === curKey() && hostBuzz(id)) changed = true;
      if (pr.wg && H.ph === 'wg' && pr.wg.k === 'wg' + H.rd && hostRecordWager(id, pr.wg.v)) changed = true;
      const pu = pr.pu;
      if (pu && typeof pu.k === 'string') for (const f of ['f', 'd']) if (pu[f] && hostPowerUp(id, pu.k, f)) changed = true;
      const a = pr.a;
      if (a && typeof a.k === 'string' && hostRecord(id, a.k, a.k === 'tb' ? Number(a.c) : typeof a.c === 'string' ? a.c : a.c | 0)) changed = true;
    }
    for (const id in H.wt || {}) if (!seen.has(id) || H.pl[id]) { delete H.wt[id]; changed = true; }
    for (const id in H.pl) if (id !== myId && H.pl[id].on && !seen.has(id)) { H.pl[id].on = false; mgFree(id); if (H.ph === 'spk') spkForfeit(id); changed = true; }
    if (changed) broadcast();
  }

  /* ---- player side ---- */
  function playerOnPeers(peers) {
    const hp = peers.filter(p => p.presence?.r === 'h' && p.presence.s?.v === VER).sort((a, b) => (b.presence.s.seq || 0) - (a.presence.s.seq || 0))[0];
    if (hp) { hostPeerSeen = 0; const s = hp.presence.s; if (!view || s !== view.raw) render(s, Date.now()); }
    else if (view && view.ph !== 'ended' && view.ph !== 'gone') {
      hostPeerSeen = hostPeerSeen || Date.now();
      if (Date.now() - hostPeerSeen > 4000) render({ ...view.raw, ph: 'gone' });
      else setTimeout(() => mode === 'player' && room && playerOnPeers(room.peers()), 4200);
    }
  }

  /* ---------- connect ---------- */
  async function enterRoom(code) {
    const ns = await getRoomNs();
    if (!ns) throw new Error('noroom');
    if (room) { try { offPeers?.(); await room.leave(); } catch { } }
    room = await ns.join('tt-' + code.toLowerCase());
    rxSeen.clear();
    offPeers = room.onPeers(ch => { (mode === 'host' ? hostOnPeers : playerOnPeers)(ch.peers); fxOnPeers(ch.peers); chatOnPeers(ch.peers); }, e => showErr('Lost the connection (' + esc(e.code) + ').'));
    setTimeout(() => room && avJoin(code), 300);
    videoBar();
    return room;
  }
  async function leaveRoom() {
    CHAT.clear(); chatSeen = 0; me.cm = null; me.rdK = null; me.rcSeen = null; me.allRd = null;
    clearInterval(tickT); clearTimeout(revealT);
    await videoStop(); await avLeave();
    try { offPeers?.(); } catch { }
    try { await room?.leave(); } catch { }
    room = null; offPeers = null; H = null; view = null; mode = null; me.a = null; lastPhaseKey = ''; me.tv = false; ui?.classList.remove('tv');
    if (shownTheme && typeof window.TT_restoreTheme === 'function') { try { window.TT_restoreTheme(); } catch { } } shownTheme = null;
  }

  async function host(cfg, playing) {
    screen('wait', 'Opening a room…');
    try {
      let code;
      for (let tries = 0; tries < 4; tries++) {
        code = Array.from({ length: 4 }, () => ALPH[Math.random() * ALPH.length | 0]).join('');
        await enterRoom(code);
        await new Promise(r => setTimeout(r, 1200));
        if (!room.peers().some(p => !p.sameTab && p.presence?.r === 'h')) break;
      }
      mode = 'host'; newHost(code, cfg, playing); broadcast();
    } catch (e) { noRoom(e); }
  }
  async function resumeHost(saved) {
    screen('wait', 'Reopening room ' + esc(saved.H.code) + '…');
    try {
      await enterRoom(saved.H.code);
      mode = 'host'; H = { pu: {}, ...saved.H, used: new Set(saved.H.used), paused: saved.H.ph === 'q' || saved.H.paused };
      if (H.ph === 'q') H.left = Math.max(5000, H.left || H.dl - saved.at);
      if (H.ph === 'rev') H.paused = true;
      broadcast(); if (H.ph === 'q') armTick();
    } catch (e) { noRoom(e); }
  }
  async function join(code, name) {
    code = code.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (code.length !== 4) return showErr('Room codes are 4 letters.');
    me.n = name; store.set('name', name);
    screen('wait', 'Looking for room ' + esc(code) + '…');
    try {
      mode = 'player'; view = null; hostPeerSeen = 0;
      await enterRoom(code);
      presence({ r: 'p', id: myId, n: name, v: me.v, a: null, pu: null, ti: myTitle(), cp: myCatch() });
      store.set('last', { code, at: Date.now() });
      setTimeout(() => { if (mode === 'player' && !view) { leaveRoom(); screen('menu'); showErr('No game found with code ' + esc(code) + '. Check the code with your host.'); } }, 9000);
    } catch (e) { noRoom(e); }
  }
  async function tvJoin(code) { // watch-only: big questions, answers and scores; never counts as a player
    code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (code.length !== 4) return showErr('Type the 4-letter room code first, then tap Show on a TV.');
    screen('wait', 'Connecting the TV to room ' + esc(code) + '\u2026');
    try {
      mode = 'player'; me.tv = true; ui.classList.add('tv'); view = null; hostPeerSeen = 0;
      await enterRoom(code);
      presence({ r: 'v', id: myId });
      setTimeout(() => { if (me.tv && !view) { leaveRoom(); screen('menu'); showErr('No game found with code ' + esc(code) + '.'); } }, 9000);
    } catch (e) { noRoom(e); }
  }
  function noRoom() {
    mode = null;
    screen('menu');
    showErr('Live play could not connect. Everyone needs to be signed in to Claude and invited to this page by its owner.');
  }

  /* ---------- season leaderboard for the website version (Firebase): seasons/GROUP/YYYY-MM/PLAYER ---------- */
  const slug = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  const month = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  function fbSeasonAdd(base, group, list, tbw) {
    const g = slug(group); if (!g) return;
    const best = Math.max(0, ...list.map(p => p.sc)), ref = base.root.child('seasons/' + g + '/' + month()), cref = base.root.child('crews/' + g + '/m');
    for (const [id, p] of Object.entries(H.pl)) {
      const k = slug(p.n) || 'player', win = p.sc === best && best > 0 && (!tbw?.length || tbw.includes(id)) ? 1 : 0;
      ref.child(k).transaction(c => ({ n: p.n, v: p.v || '', pts: (c?.pts || 0) + p.sc, g: (c?.g || 0) + 1, w: (c?.w || 0) + win })).catch(e => console.warn('[TTMP] season', e));
      cref.child(k).transaction(c => ({ n: p.n, v: p.v || '', g: (c?.g || 0) + 1, w: (c?.w || 0) + win, last: Date.now() })).catch(e => console.warn('[TTMP] crew', e));
    }
    delete regCache[g];
  }
  async function fbSeasonShow(group) {
    const el = ui && $('#tt-season', ui), g = slug(group); if (!el || !g || !room?._fb) return;
    try {
      const v = (await room._fb.root.child('seasons/' + g + '/' + month()).get()).val() || {};
      const rows = Object.values(v).sort((a, b) => b.w - a.w || b.pts - a.pts).slice(0, 15);
      if (!rows.length) return;
      el.innerHTML = `<div class="card"><h3>${esc(group)} season, ${new Date().toLocaleString(undefined, { month: 'long', year: 'numeric' })}</h3><div class="board">${rows.map((r, i) => `<div class="row"><b>${i + 1}</b><span class="who">${avatarHTML(r.v, r.n, 26)} ${esc(r.n)}</span><b>${r.w} win${r.w === 1 ? '' : 's'} <span class="muted">· ${Number(r.pts).toLocaleString()} pts · ${r.g} game${r.g === 1 ? '' : 's'}</span></b></div>`).join('')}</div></div>`;
    } catch (e) { console.warn('[TTMP] season read', e); }
  }

  /* ---------- My boards (website): crews this device has played in, crew regulars, daily + monthly boards ---------- */
  const myCrews = () => (store.get('crews') || []).filter(c => c && slug(c.n));
  function rememberCrew(n) {
    n = String(n || '').trim().slice(0, 30); if (!slug(n)) return;
    const l = myCrews().filter(c => slug(c.n) !== slug(n)); l.unshift({ n, at: Date.now() }); store.set('crews', l.slice(0, 12));
  }
  const forgetCrew = n => store.set('crews', myCrews().filter(c => slug(c.n) !== slug(n)));
  const regCache = {};
  async function fbDb() { const ns = await getRoomNs(); return ns?._db || null; }
  async function crewRegulars(n) {
    const g = slug(n); if (!g) return [];
    const c = regCache[g]; if (c && Date.now() - c.at < 60e3) return c.l;
    const d = await fbDb(); if (!d) return [];
    try { const l = Object.values((await d.ref('crews/' + g + '/m').get()).val() || {}).filter(r => r && r.n).sort((a, b) => (b.g || 0) - (a.g || 0) || (b.last || 0) - (a.last || 0)).slice(0, 40); regCache[g] = { at: Date.now(), l }; return l; }
    catch (e) { console.warn('[TTMP] crew read', e); return []; }
  }
  const crewList = () => `<datalist id="tt-crewlist">${myCrews().map(c => `<option value="${esc(c.n)}">`).join('')}</datalist>`;
  function regHTML(s) { // lobby: the crew's regulars, with a tick for who is here now
    const g = slug(s.cfg.season); if (!g || !window.TT_FIREBASE) return '';
    const c = regCache[g];
    if (!c || Date.now() - c.at > 60e3) crewRegulars(s.cfg.season).then(() => { const el = ui && $('#tt-reg', ui); if (el && view?.ph === 'lobby' && slug(view.cfg.season) === g) el.innerHTML = regHTML(view); });
    if (!c) return `<p class="muted">Looking up the ${esc(s.cfg.season)} regulars…</p>`;
    if (!c.l.length) return `<p class="muted">New crew! Everyone who finishes a game with this name joins the ${esc(s.cfg.season)} board, and it remembers them next time.</p>`;
    const here = new Set(s.pl.filter(p => p.on).map(p => slug(p.n)));
    return `<p class="muted">${esc(s.cfg.season)} regulars (✓ = here now)</p><div class="chips">${c.l.map(r => `<span class="chip${here.has(slug(r.n)) ? ' done' : ''}">${avatarHTML(r.v, r.n, 22)} ${esc(r.n)}${here.has(slug(r.n)) ? ' ✓' : ''}</span>`).join('')}</div>`;
  }
  const untilTxt = t => new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  function partyHTML(s) { // host only, in the lobby: room size, riddle unlock, Party Pass
    if (mode !== 'host' || !H || !s) return '';
    const on = (s.pl || []).filter(p => p.on).length, cap = s.cap || roomCap(), wt = s.wt || [], pi = passInfo();
    const waiting = wt.length ? `<p><b>${wt.map(w => esc(w[1])).join(', ')}</b> ${wt.length === 1 ? 'is' : 'are'} waiting to get in. The room is full at ${cap}.</p>` : '';
    if (!wt.length && on < cap - 1 && !pi) return '';
    const msg = me.prMsg ? `<p class="mgwarn">${esc(me.prMsg)}</p>` : '';
    let body = '';
    if (cap < RIDDLE_CAP) {
      if (H.prq == null) H.prq = Math.random() * PARTY_RIDDLES.length | 0;
      const r = PARTY_RIDDLES[H.prq];
      body = `<p class="muted">Free rooms hold ${FREE_CAP} people. Solve this riddle to unlock 2 more spots, free.</p><p class="big">“${esc(r[0])}”</p>
<form data-f="prid" class="two" style="gap:10px;align-items:end"><label>Your answer<input name="ans" maxlength="40" autocomplete="off" required></label><button>Unlock</button></form>
<p><button type="button" class="ghost" data-a="prhint">\u{1F50D} Need a clue?</button></p>${me.prHint === H.prq ? `<p class="muted">Clue: ${esc(r[2])}</p>` : ''}${msg}<details style="margin-top:8px"><summary class="muted">Have a pass or host code?</summary><form data-f="ppass" class="two" style="gap:10px;align-items:end;margin-top:6px"><label>Code<input name="code" maxlength="30" autocomplete="off" autocapitalize="characters" required></label><input type="hidden" name="n" value="1"><button>Use code</button></form></details>`;
    } else if (cap < RIDDLE_CAP + PASS_MAX) {
      const pick = Math.max(1, Math.min(PASS_MAX, (pi?.n || 0) + Math.max(1, wt.length)));
      body = `${pi ? `<p>✅ Party Pass on: the room holds ${cap} until ${untilTxt(pi.until)}. Paid for more? Enter the code again with the new total.</p>` : `<p class="muted">The room holds ${cap}. For more people, get a <b>Party Pass</b>: $1 per extra player, up to 5 more ($5 total). It lasts 24 hours on this device.</p>`}
<ol class="muted" style="margin:6px 0 10px 18px;padding:0"><li>Tap the button below and buy 1 coffee ($1) for each extra player.</li><li>Your Ko-fi thank-you message shows the pass code.</li><li>Type the code here and pick how many extra players you paid for.</li></ol>
<p><a class="btn" href="${esc(KOFI())}" target="_blank" rel="noopener">☕ Get a Party Pass on Ko-fi</a></p>
<form data-f="ppass" class="two" style="gap:10px;align-items:end"><label>Pass code<input name="code" maxlength="30" autocomplete="off" autocapitalize="characters" required></label><label>Extra players<select name="n">${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${n === pick ? ' selected' : ''}>${n} ($${n})</option>`).join('')}</select></label><button>Use pass</button></form>${msg}`;
    } else if (pi?.big) body = `<p>\u2705 Big room on: up to ${cap} people until ${untilTxt(pi.until)}.${cap > 15 ? ' With more than 15 people, video chat switches to <b>host only</b>: everyone sees and hears the host, and the others watch.' : ''}</p>${msg}`;
    else body = `<p>\u2705 Party Pass on: the room holds the max of ${cap} until ${untilTxt(pi.until)}.</p>${MAXP > cap ? `<form data-f="ppass" class="two" style="gap:10px;align-items:end"><label>Have a host code?<input name="code" maxlength="30" autocomplete="off" autocapitalize="characters" required></label><input type="hidden" name="n" value="5"><button>Use code</button></form>` : ''}${msg}`;
    return `<div class="card party"><h3>\u{1F389} Room size: ${on} of ${cap}</h3>${waiting}${body}</div>`;
  }
  function partyRefresh() { const pa = ui && $('#tt-party', ui); if (pa && view) { const h = partyHTML(view); pa.innerHTML = h; pa.dataset.h = h; } }
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const bdRow = (i, v, n, big, small) => `<div class="row"><b>${i + 1}</b><span class="who">${avatarHTML(v, n, 26)} <span>${esc(n)}${small ? `<br><small class="muted">${small}</small>` : ''}</span></span><b>${big}</b></div>`;
  const monthName = () => new Date().toLocaleString(undefined, { month: 'long', year: 'numeric' });
  function boardsTabs(k) {
    const tabs = [['daily', 'Today’s daily'], ['month', 'Everyone this month'], ...myCrews().map(c => ['crew:' + c.n, c.n])];
    return tabs.map(([key, label]) => `<button type="button" class="chip${key === k ? ' done' : ''}" data-a="bd" data-k="${esc(key)}">${esc(label)}</button>`).join('');
  }
  async function boardsShow(k) {
    if (!ui) return; const el = $('#tt-bd', ui), tb = $('#tt-bdtabs', ui); if (!el) return;
    if (tb) tb.innerHTML = boardsTabs(k);
    el.dataset.k = k; el.innerHTML = '<p class="muted">Loading…</p>';
    const done = html => { if (ui && el.isConnected && el.dataset.k === k) el.innerHTML = html; };
    try {
      if (k === 'daily') {
        const rows = await window.TT_DAILY_BOARD?.list?.(todayKey());
        if (!rows) return done('<p class="muted">The daily board is not available right now.</p>');
        const best = {}; for (const r of rows) { const x = slug(r.name) || 'player'; if (!best[x] || r.score > best[x].score) best[x] = r; }
        const l = Object.values(best).sort((a, b) => b.score - a.score).slice(0, 50);
        return done(`<h3>Daily challenge, today</h3><p class="muted">Everyone gets the same 5 questions each day.</p>${l.length ? `<div class="board">${l.map((r, i) => bdRow(i, r.avatar, r.name, r.score.toLocaleString(), `${r.right || 0} of 5 right`)).join('')}</div>` : '<p>Nobody has played today yet.</p>'}`);
      }
      if (k === 'month') {
        const rows = await window.TT_SEASON?.list?.();
        if (!rows) return done('<p class="muted">The monthly board is not available right now.</p>');
        const by = {}; for (const r of rows) { const x = slug(r.name) || 'player', p = by[x] ??= { n: r.name, v: r.avatar, pts: 0, g: 0, best: 0 }; p.pts += r.score; p.g++; p.best = Math.max(p.best, r.score); p.v = r.avatar || p.v; }
        const l = Object.values(by).sort((a, b) => b.pts - a.pts).slice(0, 50);
        return done(`<h3>Everyone, ${monthName()}</h3><p class="muted">Every finished game on the site this month, solo and live. Points add up; a new season starts each month.</p>${l.length ? `<div class="board">${l.map((p, i) => bdRow(i, p.v, p.n, p.pts.toLocaleString(), `${p.g} game${p.g === 1 ? '' : 's'} · best ${p.best.toLocaleString()}`)).join('')}</div>` : '<p>No games yet this month.</p>'}`);
      }
      if (k.startsWith('crew:')) {
        const n = k.slice(5), g = slug(n), d = await fbDb();
        if (!d) return done('<p class="muted">Crew boards are not available right now.</p>');
        delete regCache[g];
        const [mv, regs] = await Promise.all([d.ref('seasons/' + g + '/' + month()).get().then(x => x.val() || {}), crewRegulars(n)]);
        const rows = Object.values(mv).filter(r => r && r.n).sort((a, b) => (b.w || 0) - (a.w || 0) || (b.pts || 0) - (a.pts || 0));
        return done(`<h3>${esc(n)}, ${monthName()}</h3>${rows.length ? `<div class="board">${rows.map((r, i) => bdRow(i, r.v, r.n, `${r.w || 0} win${r.w === 1 ? '' : 's'}`, `${Number(r.pts || 0).toLocaleString()} pts · ${r.g || 0} game${r.g === 1 ? '' : 's'}`)).join('')}</div>` : '<p>No games for this crew yet this month.</p>'}
${regs.length ? `<h3 style="margin-top:14px">Regulars</h3><p class="muted">Everyone who has played with this crew, most games first.</p><div class="chips">${regs.map(r => `<span class="chip">${avatarHTML(r.v, r.n, 22)} ${esc(r.n)} <small class="muted">${r.g || 0}</small></span>`).join('')}</div>` : ''}
<p style="margin-top:14px"><button type="button" class="ghost" data-a="crewdel" data-n="${esc(n)}">Remove from my boards</button></p>`);
      }
    } catch (e) { console.warn('[TTMP] boards', e); done('<p class="muted">Couldn’t load this board. Check your connection and try again.</p>'); }
  }

  /* ---------- solo daily board + season board on the website (Firebase). Inside Claude, index.html's own versions stay. ---------- */
  function fbBoards() {
    if (!window.TT_FIREBASE || location.hash === '#mock') return;
    const db = async () => { const ns = await getRoomNs(); return ns?._db || null; };
    const entry = (e, extra) => ({ n: String(e?.name || 'Player').slice(0, 16) || 'Player', v: String(e?.avatar || '').slice(0, 12), s: Math.max(0, Math.min(100000, Math.round(+e?.score) || 0)), at: Date.now(), ...extra });
    const rows = v => Object.values(v || {}).filter(r => r && typeof r === 'object').map(r => ({ name: String(r.n || 'Player'), avatar: String(r.v || ''), score: +r.s || 0, right: +r.r || 0, mode: r.m || 'solo', at: r.at || 0 }));
    const read = async path => { const d = await db(); if (!d) return null; try { return rows((await d.ref(path).get()).val()); } catch (e) { console.warn('[TTMP] board read', e); return null; } };
    const write = async (path, val) => { const d = await db(); if (!d) return false; try { await d.ref(path).push(val); return true; } catch (e) { console.warn('[TTMP] board save', e); return false; } };
    const okDate = t => /^\d{4}-\d{2}-\d{2}$/.test(String(t));
    window.TT_DAILY_BOARD = {
      async submit(date, e) { return okDate(date) ? write('daily/' + date, entry(e, { r: Math.max(0, Math.min(5, Math.round(+e?.right) || 0)) })) : false; },
      async list(date) { return okDate(date) ? read('daily/' + date) : null; }
    };
    const old = window.TT_SEASON || {};
    window.TT_SEASON = {
      season: old.season || month(), name: old.name,
      async submit(e) { return write('soloseason/' + month(), entry(e, { m: e?.mode === 'live' ? 'live' : 'solo' })); },
      async list() { return read('soloseason/' + month()); }
    };
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', fbBoards); else fbBoards();

  /* ---------- video chat (website/Firebase version only: WebRTC mesh, Firebase for signalling) ---------- */
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  let iceP = null;
  function iceServers() { // optional TURN relay (window.TT_TURN = {url}) for players on strict/mobile networks; STUN-only otherwise
    if (iceP) return iceP;
    const t = window.TT_TURN;
    iceP = !t?.url ? Promise.resolve(ICE) : fetch(t.url).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(list => Array.isArray(list) && list.length ? ICE.concat(list) : ICE).catch(e => { console.warn('[TTMP] TURN', e); iceP = null; return ICE; });
    return iceP;
  }
  const VID = { on: false, early: new Map(), stream: null, sess: null, pcs: new Map(), base: null, offs: [], mic: true, cam: true };
  const canVideo = () => !!(room && room._fb && navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection);
  async function videoStart() {
    if (VID.on || !canVideo()) return;
    VID.base = room._fb; VID.sess = rid(8); VID.on = true; VID.mic = true; VID.cam = true; VID.early = new Map();
    VID.stage = !!view?.stage; VID.host = mode === 'host';
    VID.ice = await iceServers();
    if (VID.stage && !VID.host) { VID.stream = null; VID.mic = false; VID.cam = false; showErr('Big room: video is host only. You can see and hear the host.'); }
    else try { VID.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15 }, facingMode: 'user' } }); }
    catch (e) {
      try { VID.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); VID.cam = false; }
      catch { VID.stream = null; VID.mic = false; VID.cam = false; showErr('No camera or microphone allowed, so you can watch and listen only.'); }
    }
    if (!VID.on) { VID.stream?.getTracks().forEach(t => t.stop()); return; }
    if (!(VID.stage && !VID.host)) tile('me', me.n || 'You', VID.stream, true);
    const mineRef = VID.base.child('cams/' + myId);
    mineRef.onDisconnect().remove();
    await mineRef.set({ n: String(me.n || (mode === 'host' ? 'Host' : 'Player')).slice(0, 16), s: VID.sess, at: firebase.database.ServerValue.TIMESTAMP, ...(VID.host ? { h: 1 } : {}) });
    const camsRef = VID.base.child('cams'), sigRef = VID.base.child('sig/' + myId);
    const onCams = camsRef.on('value', v => {
      const all = v.val() || {};
      for (const pid in all) {
        if (pid === myId) continue;
        const c = all[pid], cur = VID.pcs.get(pid);
        if (VID.stage && !VID.host && !c.h) { if (cur) closePeer(pid); continue; } // big room: viewers only connect to the host
        if (cur && cur.s !== c.s) { closePeer(pid); }
        if (!VID.pcs.has(pid)) openPeer(pid, c.s, String(c.n || 'Player').slice(0, 16), myId < pid);
      }
      for (const pid of [...VID.pcs.keys()]) if (!all[pid]) closePeer(pid);
    });
    const onSig = sigRef.on('child_added', async v => {
      const m = v.val(); v.ref.remove().catch(() => { });
      if (!m || m.ts !== VID.sess) return;
      const P = VID.pcs.get(m.f);
      if (!P || P.s !== m.fs) { const q = VID.early.get(m.f) || []; q.push(m); VID.early.set(m.f, q.slice(-60)); return; }
      handleSig(P, m);
    });
    VID.offs = [() => camsRef.off('value', onCams), () => sigRef.off('child_added', onSig)];
    videoBar();
  }
  async function handleSig(P, m) {
      try {
        const d = JSON.parse(m.d);
        if (m.t === 'offer') { await P.pc.setRemoteDescription(d); await P.pc.setLocalDescription(await P.pc.createAnswer()); send(m.f, P, 'answer', P.pc.localDescription); flushIce(P); }
        else if (m.t === 'answer') { await P.pc.setRemoteDescription(d); flushIce(P); }
        else if (m.t === 'ice') { if (P.pc.remoteDescription) await P.pc.addIceCandidate(d); else P.q.push(d); }
      } catch (e) { console.warn('[TTMP] video signal', e); }
  }
  function send(to, P, t, d) { VID.base.child('sig/' + to).push({ f: myId, fs: VID.sess, ts: P.s, t, d: JSON.stringify(d) }).catch(e => console.warn('[TTMP] signal', e)); }
  function flushIce(P) { const q = P.q.splice(0); q.forEach(c => P.pc.addIceCandidate(c).catch(() => { })); }
  function openPeer(pid, s, n, initiator) {
    const pc = new RTCPeerConnection({ iceServers: VID.ice || ICE }), P = { pc, s, n, q: [], chain: Promise.resolve() };
    VID.pcs.set(pid, P);
    const replay = () => { const early = (VID.early.get(pid) || []).filter(m => m.fs === s); VID.early.delete(pid); early.forEach(m => { P.chain = P.chain.then(() => handleSig(P, m)); }); };
    VID.stream?.getTracks().forEach(t => pc.addTrack(t, VID.stream));
    if (!VID.stream || !VID.cam) pc.addTransceiver('video', { direction: 'recvonly' });
    if (!VID.stream) pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.onicecandidate = e => e.candidate && send(pid, P, 'ice', e.candidate);
    pc.ontrack = e => { if (!(VID.stage && VID.host)) tile(pid, n, e.streams[0] || new MediaStream([e.track]), false); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' && VID.stage && VID.host && !P.capped) { P.capped = 1; pc.getSenders().forEach(sn => { if (sn.track?.kind === 'video') { try { const pr = sn.getParameters(); if (pr.encodings?.length) { pr.encodings[0].maxBitrate = 180000; sn.setParameters(pr).catch(() => { }); } } catch { } } }); } // big room: keep the host's upload small

      const t = ui && ui.querySelector(`[data-v="${window.CSS.escape(pid)}"]`); if (!t) return;
      const st = pc.connectionState; t.classList.toggle('bad', st === 'failed');
      const em = t.querySelector('em'); if (em) em.textContent = st === 'connected' ? '' : st === 'failed' ? 'Couldn\u2019t connect' : 'Connecting\u2026';
      if (st === 'failed' && !P.retried && initiator) { P.retried = 1; (async () => { try { await pc.setLocalDescription(await pc.createOffer({ iceRestart: true })); send(pid, P, 'offer', pc.localDescription); } catch { } })(); }
    };
    if (!(VID.stage && VID.host)) tile(pid, n, null, false);
    replay();
    if (initiator) (async () => { try { await pc.setLocalDescription(await pc.createOffer()); send(pid, P, 'offer', pc.localDescription); } catch (e) { console.warn('[TTMP] offer', e); } })();
  }
  function closePeer(pid) { const P = VID.pcs.get(pid); if (!P) return; try { P.pc.close(); } catch { } VID.pcs.delete(pid); ui?.querySelector(`[data-v="${window.CSS.escape(pid)}"]`)?.remove(); }
  async function videoStop() {
    if (!VID.on) return;
    VID.on = false; VID.offs.forEach(o => { try { o(); } catch { } }); VID.offs = [];
    for (const pid of [...VID.pcs.keys()]) closePeer(pid);
    VID.stream?.getTracks().forEach(t => t.stop()); VID.stream = null;
    try { const r = VID.base.child('cams/' + myId); r.onDisconnect().cancel(); await r.remove(); } catch { }
    const box = ui && $('#tt-vids', ui); if (box) box.innerHTML = '';
    videoBar();
  }
  function tile(id, n, stream, self) {
    const box = ui && $('#tt-vids', ui); if (!box) return;
    let t = box.querySelector(`[data-v="${window.CSS.escape(id)}"]`);
    if (!t) {
      t = document.createElement('div'); t.className = 'vt'; t.dataset.v = id;
      const v = document.createElement('video'); v.autoplay = true; v.playsInline = true; v.muted = !!self; if (self) v.style.transform = 'scaleX(-1)';
      const l = document.createElement('span'); l.textContent = self ? n + ' (you)' : n;
      const em = document.createElement('em'); em.textContent = self ? '' : 'Connecting\u2026';
      t.append(v, l, em); self ? box.prepend(t) : box.append(t);
    }
    if (stream) {
      const v = t.querySelector('video');
      if (v.srcObject !== stream) {
        v.srcObject = stream;
        v.play().catch(() => { // phone browsers can block sound until a tap: play muted and offer a tap to unmute
          v.muted = true; v.play().catch(() => { });
          if (!t.querySelector('button')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'unm'; b.textContent = 'Tap for sound'; b.onclick = () => { v.muted = false; v.play().catch(() => { }); b.remove(); }; t.append(b); }
        });
      }
    }
  }
  function videoBar() {
    const vb = ui && $('#tt-vb', ui); if (!vb) return;
    if (!canVideo() && !VID.on) { vb.innerHTML = ''; return; }
    vb.innerHTML = VID.on
      ? `${VID.stream?.getAudioTracks().length ? `<button class="ghost" data-a="vmic">${VID.mic ? 'Mute mic' : 'Unmute mic'}</button>` : ''}${VID.stream?.getVideoTracks().length ? `<button class="ghost" data-a="vcam">${VID.cam ? 'Camera off' : 'Camera on'}</button>` : ''}<button class="ghost" data-a="voff">Leave video</button>`
      : `<button class="ghost" data-a="von">Video chat</button>`;
  }

  /* ---------- UI ---------- */
  const CSS = `
.ttmp{position:fixed;inset:0;z-index:9999;overflow:auto;background:var(--tt-bg,#141033);color:var(--tt-ink,#fff);font:16px/1.5 var(--tt-font,system-ui,sans-serif);display:flex;flex-direction:column;-webkit-tap-highlight-color:transparent}
.ttmp *{box-sizing:border-box;min-width:0}
.ttmp .bar{display:flex;align-items:center;gap:8px;padding:12px 16px;flex-wrap:wrap}
.ttmp .bar b{font-size:18px}.ttmp .bar button{min-height:40px;padding:6px 12px;font-size:14px}@media(max-width:420px){.ttmp .bar b{display:none}}.ttmp .sp{flex:1}
.ttmp main{flex:1;width:100%;max-width:760px;margin:0 auto;padding:12px 16px 32px;display:flex;flex-direction:column;gap:16px}
.ttmp h2{font-size:clamp(26px,6vw,40px);line-height:1.1;margin:8px 0 0}
.ttmp h3{margin:0;font-size:20px}
.ttmp p{margin:0}
.ttmp .muted{opacity:.75}
.ttmp button,.ttmp input,.ttmp select{font:inherit;font-size:16px;border-radius:14px;min-height:48px}
.ttmp button{cursor:pointer;border:0;padding:10px 18px;background:var(--tt-accent,#ffcf33);color:#1b1440;font-weight:700;transition:transform .12s}
.ttmp a.btn{display:inline-flex;align-items:center;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--tt-accent,#ffcf33);color:#1b1440;font-weight:700;text-decoration:none}.ttmp .party{border:2px solid rgba(255,207,51,.5)}
.ttmp button:active{transform:scale(.97)}
.ttmp button.ghost{background:rgba(255,255,255,.12);color:inherit}
.ttmp button:disabled{opacity:.45;cursor:default}
.ttmp button:focus-visible,.ttmp input:focus-visible,.ttmp select:focus-visible{outline:3px solid var(--tt-accent,#ffcf33);outline-offset:2px}
.ttmp input,.ttmp select{width:100%;padding:10px 14px;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:inherit}
.ttmp select option{color:#000}
.ttmp label{display:grid;gap:6px;font-weight:600}
.ttmp .card{background:rgba(12,10,32,.62);backdrop-filter:blur(4px);border-radius:20px;padding:18px;display:grid;gap:14px}
.ttmp .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}
.ttmp .code{font-size:clamp(56px,18vw,110px);font-weight:900;letter-spacing:.12em;line-height:1;color:var(--tt-accent,#ffcf33);text-align:center}
.ttmp .code-in{text-transform:uppercase;letter-spacing:.3em;font-size:28px;text-align:center;font-weight:800}
.ttmp .chips{display:flex;flex-wrap:wrap;gap:8px}
.ttmp .chip{padding:6px 12px;border-radius:999px;background:rgba(12,10,32,.6);animation:ttpop .35s}
.ttmp .chip.off{opacity:.4}.ttmp .chip.done{background:#2fbf71;color:#08210f}
.ttmp .q{font-size:clamp(22px,5vw,32px);font-weight:800;line-height:1.2}
.ttmp .opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}
.ttmp .opt{text-align:left;min-height:64px;padding:14px 18px;font-size:18px;color:#fff;animation:ttup .35s backwards}
.ttmp .opt:nth-child(1){background:#e84a5f}.ttmp .opt:nth-child(2){background:#2a7de1;animation-delay:.05s}.ttmp .opt:nth-child(3){background:#e8a317;animation-delay:.1s}.ttmp .opt:nth-child(4){background:#22a06b;animation-delay:.15s}
.ttmp .opt.picked{outline:4px solid #fff;outline-offset:2px}
.ttmp .opts.locked:not(.rev) .opt:not(.picked){opacity:.45}.ttmp .rev .opt.right{opacity:1}
.ttmp .opt.right{outline:4px solid #fff;animation:ttpulse .6s 2,ttflash .9s}.ttmp .opt.wrongp{animation:ttshake .45s}
@keyframes ttflash{0%{box-shadow:0 0 0 0 rgba(140,233,154,.9)}100%{box-shadow:0 0 0 22px rgba(140,233,154,0)}}@keyframes ttshake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}
.ttmp .q{animation:ttqin .45s ease-out}@keyframes ttqin{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
.ttmp #tt-bar.hurry{animation:tthurry .5s infinite alternate}@keyframes tthurry{from{opacity:1}to{opacity:.45}}
.ttintro{position:fixed;inset:0;z-index:10050;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(circle,rgba(20,16,51,.85),rgba(20,16,51,0) 70%);animation:ttintro 1.5s ease-in-out forwards}.ttintro b{font-size:clamp(44px,13vw,110px);font-weight:900;color:var(--tt-accent,#ffcf33);text-shadow:0 4px 0 #1b1440,0 0 30px rgba(255,207,51,.6)}.ttintro small{font-size:22px;color:#fff;font-weight:700}
@keyframes ttintro{0%{opacity:0;transform:scale(.6)}20%{opacity:1;transform:scale(1.05)}35%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(1.1)}}
.ttmp .rejoin{text-align:center;border:2px solid var(--tt-accent,#ffcf33)}
.ttmp.tv main{max-width:min(1400px,96vw)}.ttmp.tv{font-size:22px}.ttmp.tv .q{font-size:clamp(30px,4.2vw,64px);line-height:1.2}.ttmp.tv .opt{font-size:clamp(22px,2.6vw,40px);min-height:90px}.ttmp.tv .opts{grid-template-columns:1fr 1fr}.ttmp.tv .code{font-size:clamp(80px,14vw,200px)}.ttmp.tv .big{font-size:clamp(28px,3vw,48px)}
.ttmp.tv .taprace,.ttmp.tv #tt-mg,.ttmp.tv #tt-rx,.ttmp.tv #tt-vb,.ttmp.tv .tapbtn,.ttmp.tv #tt-vids{display:none!important}.ttmp.tv .pic.emoji{font-size:clamp(80px,12vw,180px)}.ttmp.tv .pic.photo img{max-height:50vh;max-width:min(900px,94%)}.ttmp .opt.wrongp{opacity:.35;text-decoration:line-through}.ttmp .rev .opt:not(.right):not(.wrongp){opacity:.35}
.ttmp .timer{height:10px;border-radius:9px;background:rgba(255,255,255,.15);overflow:hidden}
.ttmp .timer i{display:block;height:100%;background:var(--tt-accent,#ffcf33);border-radius:9px}
.ttmp .meta{display:flex;gap:10px;flex-wrap:wrap;font-size:14px;opacity:.85}
.ttmp .board{display:grid;gap:8px}
.ttmp .row{display:grid;grid-template-columns:36px 1fr auto;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:rgba(12,10,32,.62);animation:ttup .4s backwards}
.ttmp .row.me{background:rgba(255,207,51,.22)}
.ttmp .row .gain{font-size:13px;color:#7dffb0;margin-left:6px}
.ttmp .row b{font-variant-numeric:tabular-nums}
.ttmp .podium{display:flex;align-items:flex-end;justify-content:center;gap:10px;min-height:200px}
.ttmp .podium div{flex:1;max-width:160px;text-align:center;border-radius:14px 14px 0 0;padding:10px 6px;background:rgba(255,255,255,.14);animation:ttgrow .8s backwards;transform-origin:bottom;overflow-wrap:anywhere}
.ttmp .podium .p1{background:var(--tt-accent,#ffcf33);color:#1b1440;height:180px}.ttmp .podium .p2{height:130px;animation-delay:.6s}.ttmp .podium .p3{height:95px;animation-delay:0s}.ttmp .podium .p1{animation-delay:1.2s;animation-duration:1s}
.ttmp>*{flex-shrink:0}.ttmp #tt-vids{display:flex;gap:8px;overflow-x:auto;padding:0 16px}.ttmp #tt-vids:empty{display:none}.ttmp .vt{position:relative;flex:none;width:136px;aspect-ratio:4/3;border-radius:12px;overflow:hidden;background:#000}.ttmp .vt video{width:100%;height:100%;object-fit:cover}.ttmp .vt span{position:absolute;left:6px;bottom:4px;font-size:13px;background:rgba(0,0,0,.55);padding:0 6px;border-radius:6px;max-width:90%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.ttmp .vt.bad{outline:2px solid #e84a5f}.ttmp .vt em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-size:12px;text-align:center;pointer-events:none}.ttmp .vt em:empty{display:none}.ttmp .vt .unm{position:absolute;top:4px;left:4px;right:4px;min-height:30px;font-size:12px;padding:2px 6px}#tt-vb{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:0 16px}#tt-vb:empty{display:none}.ttmp #tt-vb button{min-height:38px;padding:4px 12px;font-size:14px}@media(max-width:500px){.ttmp .vt{width:104px}}
.ttmp .av{display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;vertical-align:middle;flex:none;color:#fff;font-weight:800}.ttmp .av svg{width:100%;height:100%;display:block}
.ttmp .chip{display:inline-flex;align-items:center;gap:6px}.ttmp .who{display:flex;align-items:center;gap:8px}
.ttmp .avp{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}.ttmp .avp legend{font-weight:600;margin-bottom:6px;padding:0}.ttmp .avp label{display:block;cursor:pointer}.ttmp .avp input{position:absolute;opacity:0;width:1px;height:1px}.ttmp .avp .av{border:3px solid transparent}.ttmp .avp input:checked+.av{border-color:var(--tt-accent,#ffcf33)}.ttmp .avp input:focus-visible+.av{outline:3px solid #fff}
.ttmp .team{padding:8px 10px;border-radius:12px;margin:6px 0}.ttmp .team.t0,.ttmp .row.team.t0{background:rgba(232,74,95,.22)}.ttmp .team.t1,.ttmp .row.team.t1{background:rgba(74,144,232,.25)}.ttmp button.chip{cursor:pointer;font:inherit;color:inherit}
.ttmp .ttl{font-size:11px;padding:1px 6px;border-radius:8px;background:rgba(255,200,60,.22);margin-left:4px}.ttmp .taprace{margin-top:10px;font-size:14px}.ttmp .taprace ol{margin:4px 0 0 18px;padding:0}.ttmp .chatl{max-height:220px;min-height:60px;overflow-y:auto;background:rgba(0,0,0,.28);border-radius:12px;padding:8px 10px;text-align:left;font-size:15px;line-height:1.35}.ttmp .cmsg{margin:3px 0;overflow-wrap:anywhere}.ttmp .cmsg b{color:#ffd166;margin-right:4px}.ttmp .cmsg.me b{color:#7bdff2}.ttmp .quick{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.ttmp .quick button{width:auto;min-height:34px;padding:4px 10px;font-size:14px;margin:0}.ttmp .chatf{display:flex;gap:8px;align-items:center;margin:0}.ttmp .chatf input{flex:1;margin:0}.ttmp .chatf button{width:auto;margin:0;padding:0 16px}.ttmp .readybtn{display:block;width:100%;min-height:64px;font-size:22px;font-weight:900;margin:8px 0;background:#2f9e44!important;color:#fff!important;touch-action:manipulation}.ttmp .readybtn.on{background:#1b5e2b!important;box-shadow:inset 0 0 0 3px #8ce99a}.ttmp .readybtn small{font-weight:500;font-size:13px;opacity:.85}.ttmp .readybtn.nudge{animation:tthurry .3s 6 alternate}.ttmp .readybar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;margin:8px 0;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.08);font-weight:700;text-align:center}.ttmp .readybar.all{background:#1f7a4d}.ttmp .readybar .gostart{background:#ffd43b!important;color:#111!important;font-weight:800}.ttmp button.flash{animation:ttflash .4s 6 alternate}@keyframes ttflash{from{box-shadow:0 0 0 0 #8ce99a}to{box-shadow:0 0 0 8px #8ce99a;transform:scale(1.04)}}.ttmp .readybar button{width:auto;margin:0;min-height:36px;padding:4px 12px}.ttmp .readybar small{flex-basis:100%;font-weight:500}.ttmp .chip.ready{position:relative;box-shadow:0 0 0 3px #2f9e44;background:rgba(47,158,68,.25)}.ttmp .chip .rdy{position:absolute;top:-8px;left:-6px;width:22px;height:22px;border-radius:50%;background:#2f9e44;color:#fff;font:900 14px/22px system-ui,sans-serif;text-align:center;font-style:normal;box-shadow:0 1px 4px rgba(0,0,0,.5);z-index:1}.ttmp .tapbtn{display:block;width:100%;min-height:56px;font-size:22px;font-weight:900;margin:8px 0;touch-action:manipulation}.ttmp .manage{margin-top:10px}.ttmp .manage summary{cursor:pointer;font-weight:700}.ttmp .mrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.08)}.ttmp .mrow>span:first-child{flex:1}.ttmp .catch{text-align:center}.ttmp .rxsep{width:10px}
.ttmp .mgts{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.ttmp .mgt{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px;min-height:84px;background:rgba(255,255,255,.08);color:inherit;border-radius:14px;font:inherit}.ttmp .mgt.on{outline:3px solid var(--tt-accent,#ffcf33)}.ttmp .mgt .mgic{font-size:22px;white-space:nowrap;line-height:1.2}.ttmp .rxbar[hidden]{display:none}.ttmp .mgt small{opacity:.8;font-size:12px;line-height:1.25;text-align:center}
.ttmp .mgp{margin-top:12px}.ttmp .mgh{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;font-size:14px}.ttmp .mgs{font-weight:700;margin:6px 0}.ttmp .mgs.go{color:var(--tt-accent,#ffcf33)}
.ttmp .mgb{display:grid;gap:3px;margin:0 auto 10px;width:min(100%,360px);touch-action:manipulation}.ttmp .mgb.ttt{grid-template-columns:repeat(3,1fr);width:min(100%,240px)}.ttmp .mgb.c4{grid-template-columns:repeat(7,1fr);background:#1f4fd1;padding:6px;border-radius:12px}.ttmp .mgb.ck,.ttmp .mgb.ch{grid-template-columns:repeat(8,1fr);gap:0;border:4px solid #6b4423;border-radius:6px;overflow:hidden}
.ttmp .mc{aspect-ratio:1;min-height:0;padding:0;border-radius:0;border:0;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.1);color:inherit;font:inherit;box-shadow:none}.ttmp .mgb.ttt .mc{border-radius:10px;font-size:40px;font-weight:900}.ttmp .mx{color:#ff6b6b}.ttmp .mo{color:#4dabf7}
.ttmp .mgb.c4 .mc{border-radius:50%;background:#0b2a80}.ttmp .disc{display:block;width:84%;height:84%;border-radius:50%;font-style:normal;display:flex;align-items:center;justify-content:center;color:#ffd43b;font-size:14px}.ttmp .disc.red{background:#e03131;box-shadow:inset 0 -3px 0 rgba(0,0,0,.3)}.ttmp .disc.yel{background:#fcc419;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}.ttmp .disc.blk{background:#212529;border:2px solid #868e96;box-sizing:border-box}
.ttmp .mgb.ck .mc,.ttmp .mgb.ch .mc{background:#f0d9b5}.ttmp .mgb.ck .mc.dk,.ttmp .mgb.ch .mc.dk{background:#b58863}.ttmp .mgb.ch .mc b{font-size:clamp(22px,8vw,36px);line-height:1}.ttmp .pw{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 2px #000}.ttmp .pb{color:#111;text-shadow:0 0 1px #fff}
.ttmp .mgsc{margin:4px 0 8px}.ttmp .mgsc .t0{color:#ff8787}.ttmp .mgsc .t1{color:#74c0fc}
.ttmp .dbg{display:grid;grid-template-columns:repeat(4,14px 1fr) 14px;grid-template-rows:repeat(4,14px 1fr) 14px;width:min(100%,320px);aspect-ratio:1;margin:0 auto 10px;background:#1b1740;padding:8px;border-radius:14px}.ttmp .dbg .dot{display:block;background:#fff;border-radius:50%;margin:2px}.ttmp .dbg .box{display:block;margin:2px;border-radius:4px}.ttmp .dbg .box.p0{background:rgba(224,49,49,.6)}.ttmp .dbg .box.p1{background:rgba(51,154,240,.6)}
.ttmp .dbg .ed{min-height:0;padding:0;margin:3px;border-radius:6px;background:rgba(255,255,255,.12);opacity:1;box-shadow:none}.ttmp .dbg .ed[data-a]{background:rgba(255,255,255,.22)}.ttmp .dbg .ed.on{background:#ffd43b}.ttmp .dbg .ed.last{background:#fff}
.ttmp .manb{display:flex;gap:6px;width:min(100%,400px);margin:0 auto 8px;background:#8b5a2b;padding:8px;border-radius:18px}.ttmp .manb .store{flex:0 0 40px;border-radius:20px;background:#5c3a1a;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px}.ttmp .manb .pits{flex:1;display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.ttmp .pit{min-height:0;aspect-ratio:1;padding:0;border-radius:50%;background:#5c3a1a;color:#fff;font-size:17px;font-weight:800;opacity:1;box-shadow:none}.ttmp .pit[data-a]{box-shadow:0 0 0 3px #ffd43b}.ttmp .pit.last{background:#a0692f}
.ttmp .bsg{display:grid;grid-template-columns:repeat(6,1fr);gap:3px;width:min(100%,270px);margin:0 auto 8px;background:#0b4f8a;padding:5px;border-radius:10px}.ttmp .bc{min-height:0;aspect-ratio:1;padding:0;border-radius:5px;background:#1971c2;color:#fff;font-size:15px;opacity:1;box-shadow:none}.ttmp .bc.ship{background:#868e96}.ttmp .bc.hit{background:#f08c00}.ttmp .bc.sunk{background:#c92a2a}.ttmp .bc.miss{background:#1864ab;color:#a5d8ff}.ttmp .bc.last{outline:3px solid #ffd43b}
.ttmp .mmg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:min(100%,320px);margin:0 auto 10px}.ttmp .mmc{min-height:0;aspect-ratio:1;padding:0;border-radius:12px;background:#5f3dc4;color:#fff;font-size:30px;opacity:1;box-shadow:none}.ttmp .mmc.up{background:#f8f9fa;color:#111}.ttmp .mmc.p0{box-shadow:inset 0 0 0 4px #ff8787}.ttmp .mmc.p1{box-shadow:inset 0 0 0 4px #74c0fc}
.ttmp .rpsb button{font-size:18px}.ttmp .pcard{display:inline-block;min-width:34px;padding:4px 6px;margin:2px;border-radius:7px;background:#fff;color:#111;font-weight:800;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.35)}.ttmp .pcard.red{color:#d6336c}.ttmp .pcard.big{font-size:44px;min-width:96px;padding:16px 10px}.ttmp .pcard.back{background:#364fc7;color:#fff}
.ttmp .hmw{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:10px 0;font-size:26px;font-weight:900}.ttmp .hmw b{min-width:22px;min-height:36px;text-align:center;border-bottom:3px solid currentColor}.ttmp .hmw .sp{width:14px}
.ttmp .keys{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;width:min(100%,380px);margin:0 auto 8px;background:#1b1740;padding:6px;border-radius:12px}.ttmp .key{min-height:40px;padding:0;border-radius:8px;background:rgba(255,255,255,.12);color:#fff;font-weight:800;box-shadow:none}.ttmp .key[data-a]{background:rgba(255,255,255,.28)}.ttmp .key.good{background:#2f9e44;opacity:1}.ttmp .key.bad{background:#862e2e}
.ttmp .wsw{display:flex;justify-content:center;gap:5px;margin:8px 0;flex-wrap:wrap}.ttmp .wsw b{width:38px;height:46px;display:flex;align-items:center;justify-content:center;background:#ffd43b;color:#1b1440;border-radius:8px;font-size:24px}
.ttmp .rdpad{display:flex;width:100%;min-height:170px;align-items:center;justify-content:center;border-radius:20px;background:#c92a2a;color:#fff;font-size:28px;font-weight:900;margin:6px 0}.ttmp .rdpad.go{background:#2f9e44}
.ttmp .crtable{margin:6px 0 10px;padding:12px 10px;border-radius:22px;background:radial-gradient(ellipse at 50% 20%,#1f9a58,#0b5d32 75%);border:10px solid #6b4423;box-shadow:inset 0 0 0 2px #d4af37,0 8px 22px rgba(0,0,0,.5);color:#fff}
.ttmp .crtop{display:flex;align-items:center;justify-content:center;gap:16px}.ttmp .crdice{display:flex;align-items:center;gap:6px}.ttmp .crdice span{font-size:52px;line-height:1;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.6)}.ttmp .crdice b{font-size:26px;background:rgba(0,0,0,.45);border-radius:12px;padding:2px 10px}.ttmp .crdice.roll span{animation:crroll .7s ease-out}@keyframes crroll{0%{transform:translateY(-30px) rotate(-200deg);opacity:.2}70%{transform:translateY(4px) rotate(20deg)}100%{transform:none;opacity:1}}
.ttmp .crpt{font:700 16px Georgia,serif;color:#f5d76e}.ttmp .crnums{display:flex;justify-content:center;gap:4px;margin:10px 0}.ttmp .crnum{position:relative;min-width:40px;padding:6px 0;border:2px solid rgba(255,255,255,.6);border-radius:6px;text-align:center;font:800 18px Georgia,serif}.ttmp .crnum.on{background:#fff;color:#111}.ttmp .crnum i{position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:#fff;color:#111;border:2px solid #111;border-radius:50%;font:900 9px/22px system-ui;width:24px;height:24px;font-style:normal}
.ttmp .crgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ttmp .crarea{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:86px;margin:0!important;padding:6px!important;width:auto!important;background:rgba(0,0,0,.18)!important;border:2px solid rgba(255,255,255,.7)!important;border-radius:10px!important;color:#fff!important;box-shadow:none!important}.ttmp .crarea.big{border-color:#ffd43b!important}.ttmp .crarea.wide{grid-column:1/-1;min-height:64px}.ttmp .crarea b{font:800 17px Georgia,serif;text-transform:uppercase;letter-spacing:1px}.ttmp .crarea small{font-size:12px;opacity:.85}.ttmp .crarea:disabled{opacity:1;cursor:default}.ttmp .crarea.off{opacity:.45!important}.ttmp .crarea em{position:absolute;top:4px;right:6px;font-size:11px;font-style:normal;opacity:.8}.ttmp .crb{position:relative;display:block;height:40px;width:40px;margin-top:4px}.ttmp .crb .bjstack{bottom:6px}.ttmp .crb .bjamt{bottom:-6px}
.ttmp .crhist{margin-top:8px;text-align:center;font-size:13px}.ttmp .crhist span{display:inline-block;min-width:22px;margin:0 2px;padding:1px 4px;border-radius:6px;background:rgba(0,0,0,.35)}.ttmp .crhist span.s7{background:#c92a2a}
.ttmp .bjchipb.pick{outline:3px solid #ffd43b!important;outline-offset:2px}.ttmp .crroll{font-size:22px;min-height:60px;background:#e8590c!important;color:#fff!important}
.ttmp .crpeople{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;margin:8px 0}.ttmp .crp{padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.07);display:flex;flex-direction:column;font-size:14px}.ttmp .crp.me{background:rgba(255,255,255,.14)}.ttmp .crp.sh{outline:2px solid #e8590c}.ttmp .crp span{color:#f5d76e}.ttmp .crp em{font-style:normal;font-weight:800}.ttmp .crp em.good{color:#8ce99a}.ttmp .crp em.bad{color:#ffa8a8}
.ttmp .crhow{margin:8px 0;font-size:14px;text-align:left}.ttmp .crhow summary{cursor:pointer;font-weight:700;text-align:center}
.ttmp .cas{border:2px solid #d4af37}.ttmp .casrow{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.1)}.ttmp .casrow.me{background:rgba(255,255,255,.06)}.ttmp .casrow span{color:#f5d76e;font-weight:800;text-align:right}.ttmp .casrow small{grid-column:1/-1}.ttmp .casgive{grid-column:1/-1;display:flex;gap:6px;margin:4px 0 0}.ttmp .casgive input{flex:1;margin:0;min-height:38px}.ttmp .casgive button{width:auto;margin:0;min-height:38px;padding:0 14px}
.ttmp .crtable{background:radial-gradient(ellipse at 50% 0%,#1f9a58,#0b5d32 80%)!important}
.ttmp .crpuck{display:inline-block;width:30px;height:30px;border-radius:50%;background:#fff;color:#111;border:3px solid #111;font:900 10px/24px system-ui,sans-serif;text-align:center;vertical-align:middle;box-shadow:0 2px 4px rgba(0,0,0,.5)}.ttmp .crpuck.off{background:#111;color:#fff;border-color:#fff}
.ttmp .crbox{display:grid;grid-template-columns:repeat(6,1fr);gap:0;margin:10px 0 6px;border:2px solid #fff}.ttmp .crbox .crarea{min-height:92px;border:0!important;border-right:2px solid #fff!important;border-radius:0!important;padding:4px 2px!important}.ttmp .crbox .crarea:last-child{border-right:0!important}.ttmp .crbox .crarea b{font:900 clamp(14px,4.6vw,22px) Georgia,serif;letter-spacing:0;text-transform:none}.ttmp .crbox .crarea small{font-size:10px}.ttmp .crbox .crpuck{position:absolute;top:2px;right:2px;width:24px;height:24px;font-size:8px;line-height:18px}.ttmp .crbox .crarea.pton{background:rgba(255,255,255,.12)!important}
.ttmp .crarea.dpbar{width:100%!important;min-height:54px;margin:6px 0 0!important;background:rgba(0,0,0,.35)!important;border-radius:6px!important}.ttmp .crarea.dpbar b{font-size:15px}.ttmp .dice12{font-size:18px;margin-right:4px}
.ttmp .crarea.field{width:100%!important;min-height:84px;margin:6px 0 0!important;border-color:#ffd43b!important}.ttmp .crarea.field b{font-size:24px;color:#ffd43b;letter-spacing:4px}.ttmp .fnums{display:block;font:700 15px Georgia,serif;color:#fff}.ttmp .fnums i{display:inline-block;width:24px;height:24px;line-height:20px;border:2px solid #ffd43b;border-radius:50%;font-style:normal;color:#ffd43b}.ttmp .fdbl{display:block;font-size:11px;color:#ffd43b}
.ttmp .crarea.a7{width:60%!important;margin:8px auto 0!important;min-height:60px;background:rgba(201,42,42,.85)!important;border-color:#fff!important}.ttmp .crarea.a7 b{font-size:16px}
.ttmp .crarea.pass{width:100%!important;min-height:66px;margin:8px 0 0!important;border:3px solid #fff!important;border-radius:6px 6px 40px 40px!important}.ttmp .crarea.pass b{font-size:24px;letter-spacing:6px}
.ttmp .crarea .crb{position:absolute;right:6px;bottom:6px;margin:0}.ttmp .crbox .crarea .crb{position:relative;right:auto;bottom:auto;margin:2px auto 0}.ttmp .crtable.vegas{padding:10px 8px;border-radius:26px}.ttmp .crlay{display:flex;flex-direction:column;gap:8px}.ttmp .crmain{display:flex;flex-direction:column;gap:6px;min-width:0}@media (min-width:700px){.ttmp .crlay{display:grid;grid-template-columns:minmax(0,1fr) 220px;align-items:start}}.ttmp .vegas .crbox{margin:4px 0 0}.ttmp .crcol{position:relative;display:flex;flex-direction:column;border-right:2px solid #fff;min-width:0}.ttmp .crcol:last-child{border-right:0}.ttmp .crcol.pton{background:rgba(255,255,255,.12)}.ttmp .crcol>.crpuck{position:absolute;top:22px;right:2px;width:22px;height:22px;font-size:8px;line-height:16px;z-index:1}.ttmp .crbox .crcol .crarea{border:0!important;border-radius:0!important;min-height:80px}.ttmp .crdcz,.ttmp .crcoz{min-height:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:2px 1px;font-size:10px;position:relative}.ttmp .crdcz{border-bottom:1px dashed rgba(255,255,255,.55);background:rgba(0,0,0,.18)}.ttmp .crcoz{border-top:1px dashed rgba(255,255,255,.55)}.ttmp .crmine{display:block;background:#f5d76e;color:#111;border-radius:8px;padding:0 4px;font-weight:700;white-space:nowrap}.ttmp .crdot{position:absolute;top:3px;left:3px;width:7px;height:7px;border-radius:50%;background:#74c0fc}.ttmp .crspot{min-height:30px!important;padding:2px 6px!important;margin:2px 0!important;font-size:12px!important;border-radius:14px!important;background:#ffd43b!important;color:#111!important;border:2px solid #fff!important;width:auto!important;box-shadow:0 2px 0 rgba(0,0,0,.35)!important}.ttmp .crspot small{font-size:10px;opacity:.75}.ttmp .crspot:disabled{opacity:.6}.ttmp .crbox .crspot{padding:1px 4px!important;font-size:10px!important;min-height:24px!important;max-width:100%}.ttmp .crbox .crspot small{display:none}.ttmp .crrow{display:flex;gap:6px}.ttmp .crrow .crarea{flex:1;min-height:64px;width:auto!important;margin:0!important}.ttmp .crarea.dcbar{flex:0 0 32%!important;background:rgba(0,0,0,.35)!important;border-radius:6px!important}.ttmp .crarea.dcbar b{font-size:12px}.ttmp .crarea.comeb{border:3px solid #fff!important;border-radius:6px!important}.ttmp .crarea.comeb b{font-size:30px;letter-spacing:8px;color:#ff6b6b;text-shadow:0 1px 0 #fff}.ttmp .vegas .crarea.field{margin:0!important}.ttmp .crrow.big{align-items:stretch}.ttmp .crarea.bign{flex:0 0 18%!important;border-radius:6px!important;background:rgba(201,42,42,.35)!important}.ttmp .crarea.bign b{font-size:13px}.ttmp .crdpz{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px}.ttmp .vegas .crarea.dpbar{margin:0!important}.ttmp .vegas .crarea.pass{margin:0!important}.ttmp .crmain>.crspot{align-self:center}.ttmp .crprops{border:3px solid #ffd43b;border-radius:10px;padding:6px;background:rgba(0,0,0,.22);display:flex;flex-direction:column;gap:5px}.ttmp .crph{text-align:center;font:800 13px Georgia,serif;color:#ffd43b;letter-spacing:2px;text-transform:uppercase}.ttmp .crg2{display:grid;grid-template-columns:1fr 1fr;gap:5px}.ttmp .crg4{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}@media (min-width:700px){.ttmp .crg4{grid-template-columns:1fr 1fr}}.ttmp .crarea.pr{min-height:58px;width:auto!important;margin:0!important;padding:4px 2px!important;border-radius:8px!important}.ttmp .crarea.pr b{font-size:12px;letter-spacing:0}.ttmp .crarea.pr small{font-size:10px}.ttmp .crarea.pr .crb{position:relative;right:auto;bottom:auto;width:30px;height:30px;margin:1px auto 0}.ttmp .crarea.pr .crb:empty{display:none}.ttmp .crarea.pr.s7{background:rgba(201,42,42,.85)!important}.ttmp .crdd{display:block;font-size:20px;line-height:1.1}.ttmp .crdpz>.crarea{width:100%!important}.ttmp .mgdock .crctl{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 8px}.ttmp .mgdock .crctl>p{flex-basis:100%}.ttmp .mgdock .crctl .pu{margin:0}.ttmp .mgdock .crctl .bjtray{margin:0}.ttmp .mgdock .crctl .pu button{min-height:44px;margin:0}.ttmp .mgdock .crroll{min-height:48px!important;font-size:18px!important}@media (max-width:520px){.ttmp .mgdock .crctl .bjtray .bjchip{width:40px;height:40px}}.ttmp .crstack{position:relative;display:inline-flex;align-items:center;gap:4px;padding:4px 12px;border-radius:999px;background:rgba(0,0,0,.45);border:2px solid #d4af37;font-size:15px}.ttmp .crstack b{color:#f5d76e;font-size:18px}.ttmp .crstack.pop{animation:crpop .5s ease-out}@keyframes crpop{40%{transform:scale(1.25);box-shadow:0 0 18px #ffd43b}}.ttmp .crplus{position:absolute;left:50%;top:-6px;transform:translateX(-50%);font-weight:900;color:#8ce99a;font-size:20px;text-shadow:0 2px 4px #000;animation:crplus 1.4s ease-out forwards;pointer-events:none;white-space:nowrap}@keyframes crplus{to{transform:translate(-50%,-46px);opacity:0}}.ttmp .crfly{position:fixed;z-index:10001;pointer-events:none;width:28px;height:28px}.ttmp .crfly .bjchip{width:28px;height:28px}.ttmp .rebet{background:#2f9e44!important;color:#fff!important}.ttmp .crplus.minus{color:#ff8787}.ttmp .crstack.lose{animation:crlose .5s ease-out}@keyframes crlose{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}50%{box-shadow:0 0 14px #fa5252}}.ttmp .d3wrap{position:fixed;left:0;right:0;top:22%;z-index:10000;display:flex;justify-content:center;pointer-events:auto;animation:d3in .2s ease-out}.ttmp .d3wrap.out{opacity:0;transition:opacity .35s}@keyframes d3in{from{opacity:0}}.ttmp .d3felt{position:relative;width:min(92vw,520px);height:150px;border-radius:20px;background:radial-gradient(ellipse at 50% 40%,#22a862,#0b5d32 80%);border:8px solid #6b4423;box-shadow:inset 0 0 0 2px #d4af37,0 12px 40px rgba(0,0,0,.65);overflow:hidden;perspective:600px}.ttmp .d3die{position:absolute;left:0;top:30px;width:64px;height:64px;transform-style:preserve-3d}.ttmp .d3cube{position:relative;width:64px;height:64px;transform-style:preserve-3d}.ttmp .d3f{position:absolute;inset:0;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:8px;gap:2px;border-radius:12px;background:radial-gradient(circle at 30% 25%,#ff6b6b,#c92a2a 60%,#8a1414);box-shadow:inset 0 0 6px rgba(0,0,0,.45);backface-visibility:hidden}.ttmp .d3f i{border-radius:50%;margin:2px}.ttmp .d3f i.on{background:#fff;box-shadow:inset 0 2px 2px rgba(0,0,0,.35)}.ttmp .d3f1{transform:translateZ(32px)}.ttmp .d3f6{transform:rotateY(180deg) translateZ(32px)}.ttmp .d3f2{transform:rotateY(90deg) translateZ(32px)}.ttmp .d3f5{transform:rotateY(-90deg) translateZ(32px)}.ttmp .d3f3{transform:rotateX(90deg) translateZ(32px)}.ttmp .d3f4{transform:rotateX(-90deg) translateZ(32px)}.ttmp .d3tot{position:absolute;right:12px;top:8px;font:900 30px/1 Georgia,serif;color:#ffd43b;text-shadow:0 2px 6px #000;opacity:0;transform:scale(.4);transition:all .25s ease-out}.ttmp .d3tot.on{opacity:1;transform:scale(1)}.ttmp .rltable{margin:6px 0 10px;padding:12px 10px 14px;border-radius:24px;background:radial-gradient(ellipse at 50% 0%,#1f9a58,#0b5d32 80%);border:10px solid #6b4423;box-shadow:inset 0 0 0 2px #d4af37,0 8px 22px rgba(0,0,0,.5);color:#fff}.ttmp .rltop{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;margin-bottom:12px}.ttmp .rlwheel{position:relative;width:min(86vw,330px,46vh);min-width:240px;aspect-ratio:1;filter:drop-shadow(0 10px 14px rgba(0,0,0,.55))}.ttmp .rlsvg{display:block;width:100%;height:100%}.ttmp .rlnum text{fill:#fff;font:800 9.5px system-ui,sans-serif;text-anchor:middle;dominant-baseline:central}.ttmp .rlres{position:absolute;right:-4px;bottom:-4px;width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid #d4af37;box-shadow:0 4px 10px rgba(0,0,0,.6);animation:rlpop .45s ease-out}.ttmp .rlres b{font:900 24px Georgia,serif;color:#fff}.ttmp .rlres.r{background:#c92a2a}.ttmp .rlres.k{background:#111}.ttmp .rlres.g{background:#2b8a3e}@keyframes rlpop{0%{transform:scale(.2);opacity:0}70%{transform:scale(1.15)}}.ttmp .rlhist{display:flex;flex-direction:column;align-items:center;gap:4px;max-width:330px}.ttmp .rlhist small{font:700 12px Georgia,serif;color:#f5d76e;letter-spacing:1px;text-transform:uppercase}.ttmp .rlhist>div{display:flex;flex-wrap:wrap;justify-content:center;gap:3px}.ttmp .rlhn{min-width:26px;padding:2px 4px;border-radius:6px;text-align:center;font:800 13px system-ui,sans-serif;border:1px solid rgba(255,255,255,.4)}.ttmp .rlhn.r{background:#c92a2a}.ttmp .rlhn.k{background:#111}.ttmp .rlhn.g{background:#2b8a3e}.ttmp .rlhn.last{outline:2px solid #ffd43b;transform:scale(1.12)}.ttmp .rlboard{display:grid;grid-template-columns:42px minmax(0,1fr) 46px;grid-template-areas:"z n c" ". d ." ". o .";border:2px solid #fff;border-radius:6px 6px 6px 6px;background:rgba(0,0,0,.08);max-width:720px;margin:0 auto;user-select:none}.ttmp .rlzeros{grid-area:z;display:flex;flex-direction:column;position:relative}.ttmp .rlzeros .rlc{flex:1}.ttmp .rlnums{grid-area:n;display:grid;grid-template-columns:repeat(12,1fr);grid-template-rows:repeat(3,46px);position:relative}.ttmp .rlnums .rlc{grid-column:var(--hc);grid-row:var(--hr)}.ttmp .rlcols{grid-area:c;display:flex;flex-direction:column}.ttmp .rlcols .rlc{flex:1;font-size:10px}.ttmp .rldoz{grid-area:d;display:flex}.ttmp .rlout{grid-area:o;display:flex}.ttmp .rldoz .rlc,.ttmp .rlout .rlc{flex:1;min-height:40px!important}.ttmp .rlc{position:relative;display:flex;align-items:center;justify-content:center;margin:0!important;padding:0!important;min-height:0!important;width:auto!important;border:1px solid rgba(255,255,255,.85)!important;border-radius:0!important;background:transparent!important;color:#fff!important;box-shadow:none!important;font:800 13px Georgia,serif;letter-spacing:.5px;text-transform:uppercase;transition:background .15s}.ttmp .rlc b{font:900 17px Georgia,serif}.ttmp .rlc.r{background:linear-gradient(#d63a3a,#a51f1f)!important}.ttmp .rlc.k{background:linear-gradient(#2a2a2a,#0d0d0d)!important}.ttmp .rlc.g{background:linear-gradient(#37b24d,#1e7b34)!important}.ttmp .rlc.z b{font-size:20px}.ttmp .rlc:disabled{opacity:1;cursor:default}.ttmp .rlc:not(:disabled):active{filter:brightness(1.3)}.ttmp .rlc.win{box-shadow:inset 0 0 0 3px #ffd43b,0 0 16px #ffd43b!important;z-index:1;animation:rlwin 1.2s ease-in-out 3}@keyframes rlwin{50%{filter:brightness(1.5)}}.ttmp .rldia{display:inline-block;width:22px;height:22px;transform:rotate(45deg);border:2px solid #fff}.ttmp .rldia.r{background:#c92a2a}.ttmp .rldia.k{background:#111}.ttmp .rlh{position:absolute;left:calc(var(--hx) * 1%);top:calc(var(--hy) * 1%);width:22px!important;height:22px!important;margin:-11px 0 0 -11px!important;padding:0!important;min-height:0!important;border-radius:50%!important;background:transparent!important;border:0!important;box-shadow:none!important;z-index:2}.ttmp .rlh::after{content:'';position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:rgba(255,255,255,.28)}.ttmp .rlh.has{z-index:3}.ttmp .rlh.has::after{display:none}.ttmp .rlh:disabled{cursor:default}.ttmp .rlbet{position:absolute;left:50%;top:50%;width:26px!important;height:26px!important;border-width:3px!important;transform:translate(-50%,-50%);pointer-events:none;z-index:2;box-shadow:0 0 0 1px var(--c),0 2px 4px rgba(0,0,0,.7)!important}.ttmp .rlbet span{width:auto!important;min-width:16px;height:16px!important;padding:0 2px;border-radius:8px!important;font:900 9px/1 system-ui,sans-serif!important;border-width:1px!important}.ttmp .rlc .rlbet{left:auto;right:-2px;top:auto;bottom:-4px;transform:none}.ttmp .rlo{position:absolute;left:3px;top:3px;width:7px;height:7px;border-radius:50%;background:#74c0fc;box-shadow:0 0 0 1px #fff}.ttmp .rlctl{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 8px}.ttmp .rlctl .pu,.ttmp .rlctl .bjtray{margin:0}.ttmp .rlctl .crstack small{font-size:12px;opacity:.8}.ttmp .rlspin{min-height:52px!important;font-size:19px!important;background:linear-gradient(#ffd43b,#f08c00)!important;color:#1a1200!important;border:2px solid #fff3b0!important}.ttmp .mgdock .rlctl .bjchip{width:42px;height:42px}@media (max-width:620px){.ttmp .rlboard{grid-template-columns:36px 40px minmax(0,1fr);grid-template-areas:". . z" "o d n" ". . c";max-width:360px}.ttmp .rlzeros{flex-direction:row-reverse;height:44px}.ttmp .rlnums{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(12,38px)}.ttmp .rlnums .rlc{grid-column:var(--vc);grid-row:var(--vr)}.ttmp .rlh{left:calc(var(--vx) * 1%);top:calc(var(--vy) * 1%)}.ttmp .rlcols{flex-direction:row-reverse;height:40px}.ttmp .rldoz,.ttmp .rlout{flex-direction:column}.ttmp .rldoz .rlc,.ttmp .rlout .rlc{min-height:0!important;writing-mode:vertical-rl;transform:rotate(180deg);font-size:12px}.ttmp .rlout .rlc .rldia{width:16px;height:16px}.ttmp .rldoz .rlc .rlbet,.ttmp .rlout .rlc .rlbet{transform:rotate(180deg)}}.ttmp .invite h3{margin-bottom:4px}.ttmp .invite .pu{margin:8px 0 4px}.ttmp .invmsg{color:#8ce99a;font-weight:700;margin:4px 0}.ttmp .invqr{width:min(64vw,240px);margin:6px auto;padding:10px;background:#fff;border-radius:14px;aspect-ratio:1}.ttmp .invqr svg{display:block;width:100%;height:100%}.ttmp .invqr.tv{width:min(36vh,320px)}.ttmp .invlink{margin:4px 0 0;text-align:center;font-size:13px;word-break:break-all}.ttmp .invlink a{color:inherit;opacity:.75;-webkit-user-select:all;user-select:all}.ttmp .invited{margin:0 0 8px;padding:8px 10px;border-radius:10px;background:rgba(140,233,154,.18);font-weight:700}.ttmp .crnote{margin:0;font-size:11px;opacity:.8;text-align:center}
.ttmp .mgdock{max-width:760px;margin:0 auto;padding:6px 12px 8px;background:rgba(16,12,44,.97);border-top:2px solid #d4af37;box-shadow:0 -6px 18px rgba(0,0,0,.45)}.ttmp .mgdock[hidden]{display:none}.ttmp .mgdock p{margin:2px 0;font-size:14px}.ttmp .mgdock .pu{margin:4px 0}.ttmp .mgdock .bjtray{margin:2px 0;gap:6px}.ttmp .mgdock .bjtray .bjchip{width:44px;height:44px}.ttmp .mgdock .bjdeal,.ttmp .mgdock .crroll{min-height:50px;font-size:19px}.ttmp .mgdock .bjact button{min-height:48px}.ttmp .mgdock .mgs{margin:2px 0}
.ttmp .bjtable{position:relative;margin:6px 0 10px;padding:14px 10px 16px;border-radius:24px 24px 50% 50%/24px 24px 70px 70px;background:radial-gradient(ellipse at 50% 30%,#1f9a58 0%,#0f6b3a 55%,#09482a 100%);border:10px solid #6b4423;box-shadow:inset 0 0 0 2px #d4af37,inset 0 0 40px rgba(0,0,0,.45),0 8px 22px rgba(0,0,0,.5);color:#fff}
.ttmp .bjdealer{text-align:center;padding-bottom:6px}.ttmp .bjlbl{font-weight:800;font-size:14px;letter-spacing:.3px;margin-bottom:4px}.ttmp .bjlbl small{font-weight:500;opacity:.85}
.ttmp .bjarc{text-align:center;color:#f5d76e;font:800 14px/1.2 Georgia,serif;letter-spacing:2px;text-transform:uppercase;margin:6px 0 0;text-shadow:0 1px 2px rgba(0,0,0,.6)}.ttmp .bjarc2{text-align:center;color:rgba(255,255,255,.8);font:italic 12px Georgia,serif;margin:2px 0 10px}
.ttmp .bjseats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.ttmp .bjseat{text-align:center;padding:8px 6px;border-radius:16px;background:rgba(0,0,0,.18);border:2px solid rgba(245,215,110,.35)}.ttmp .bjseat.me{background:rgba(255,255,255,.1)}.ttmp .bjseat.cur{border-color:#ffd43b;box-shadow:0 0 14px rgba(255,212,59,.7)}
.ttmp .bjcards{display:flex;justify-content:center;min-height:70px;align-items:center;padding-left:18px}.ttmp .bjcards.empty{padding-left:0;opacity:.7}
.ttmp .bjc{position:relative;display:inline-block;width:46px;height:66px;margin-left:-18px;border-radius:6px;background:#fff;color:#111;box-shadow:0 2px 6px rgba(0,0,0,.45);font-family:Georgia,serif;flex:none}.ttmp .bjc.red{color:#c92a2a}
.ttmp .bjc i{position:absolute;top:3px;left:4px;font-style:normal;font-weight:700;font-size:13px;line-height:1}.ttmp .bjc b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:26px;padding-top:8px}
.ttmp .bjc.back{background:repeating-linear-gradient(45deg,#b02a37 0 5px,#8a1c28 5px 10px);border:3px solid #fff}.ttmp .bjc.deal{animation:bjdeal .35s ease-out backwards}@keyframes bjdeal{from{transform:translate(0,-60px) rotate(-12deg);opacity:0}to{transform:none;opacity:1}}
.ttmp .bjinfo{min-height:24px;margin-top:2px}.ttmp .bjtot{display:inline-block;min-width:26px;padding:1px 7px;border-radius:12px;background:rgba(0,0,0,.55);font-size:15px}
.ttmp .bjtag{display:inline-block;margin-left:4px;padding:1px 7px;border-radius:10px;background:rgba(0,0,0,.4);font-size:13px}.ttmp .bjtag.good{color:#8ce99a}.ttmp .bjtag.bad{color:#ffa8a8}
.ttmp .bjspot{position:relative;width:58px;height:58px;margin:6px auto 4px;border-radius:50%;border:2px solid rgba(245,215,110,.6);display:flex;align-items:flex-end;justify-content:center}.ttmp .bjstack{position:absolute;left:50%;bottom:12px;width:34px;height:34px;transform:translateX(-50%)}.ttmp .bjstack .bjchip{position:absolute;left:0}.ttmp .bjamt{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);background:#111;color:#ffd43b;font-size:12px;padding:0 6px;border-radius:8px;white-space:nowrap}
.ttmp .bjname{font-weight:800;font-size:14px}.ttmp .bjbank{font-size:13px;color:#f5d76e}
.ttmp .bjchip{display:inline-flex;align-items:center;justify-content:center;width:52px;height:52px;border-radius:50%;background:var(--c);border:5px dashed rgba(255,255,255,.9);box-shadow:0 0 0 2px var(--c),0 3px 6px rgba(0,0,0,.5);box-sizing:border-box}.ttmp .bjchip span{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:var(--c);border:2px solid rgba(255,255,255,.6);font:900 13px/1 system-ui,sans-serif;color:#fff}
.ttmp .bjchip.sm{width:34px;height:34px;border-width:3px;box-shadow:0 0 0 1px var(--c),0 1px 2px rgba(0,0,0,.6)}.ttmp .bjchip.sm span{width:16px;height:16px;border-width:1px}
.ttmp .bjchip.v1{--c:#e9ecef}.ttmp .bjchip.v1 span{color:#222}.ttmp .bjchip.v1{border-color:#4dabf7}.ttmp .bjchip.v5{--c:#c92a2a}.ttmp .bjchip.v05{--c:#ae3ec9}.ttmp .bjchip.v05 span{font-size:11px}.ttmp .bjchip.v10{--c:#1971c2}.ttmp .bjchip.v50{--c:#e8590c}.ttmp .bjchip.v25{--c:#2b8a3e}.ttmp .bjchip.v100{--c:#212529}.ttmp .bjchip.v100{border-color:#ffd43b}
.ttmp .bjtray{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:6px 0}.ttmp .bjchipb{width:auto!important;min-height:0!important;padding:0!important;margin:0!important;background:none!important;border:0!important;box-shadow:none!important;border-radius:50%!important;transition:transform .1s}.ttmp .bjchipb:active{transform:scale(.9)}.ttmp .bjchipb:disabled{opacity:.35}
.ttmp .bjdeal{font-size:20px;min-height:54px}.ttmp .bjact button{min-width:90px}.ttmp .bjmsg{background:rgba(0,0,0,.3);border-radius:10px;padding:6px}
.ttmp .bjbuy,.ttmp .bjopts{margin:8px 0;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.07);text-align:center}.ttmp .bjbuy summary,.ttmp .bjopts summary{cursor:pointer;font-weight:700}.ttmp div.bjbuy{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}.ttmp .bjopts p{margin:8px 0 2px;font-weight:600}.ttmp .bjopts button.on{outline:3px solid #ffd43b}
.ttmp .bjtray{gap:8px}.ttmp .bjdbl{color:#ffd43b;font-weight:700}.ttmp .bjtray .bjchip{width:48px;height:48px}.ttmp .bjbuy.col{display:block}.ttmp .bjbuyamt{margin:4px 0;font-size:18px}.ttmp .bjtoggle{display:block;width:100%;margin:8px 0}.ttmp .bjseat.sel{border-color:#7bdff2;box-shadow:0 0 12px rgba(123,223,242,.7)}.ttmp .bjseat[data-x=hsel]{cursor:pointer}.ttmp .bjhands button{width:auto;min-height:38px;padding:4px 12px}.ttmp .bjhands button.on{outline:3px solid #7bdff2}.ttmp .bjapprove{margin:6px 0;padding:8px 10px;border-radius:12px;background:#5f3dc4;color:#fff}.ttmp .bjapprove .mrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px}.ttmp .bjapprove button{width:auto;min-height:38px;margin:0;padding:4px 14px}
.ttmp .mgwarn{color:#ffa94d;font-weight:700}.ttmp .mc.last{box-shadow:inset 0 0 0 3px rgba(255,212,59,.75)}.ttmp .mc.sel{box-shadow:inset 0 0 0 4px #37b24d}.ttmp .mc.tgt{background-image:radial-gradient(circle,rgba(55,178,77,.85) 22%,transparent 24%)}.ttmp .mc.win{box-shadow:inset 0 0 0 4px #ffd43b}
html body .ttmp.spk{background:radial-gradient(ellipse at 50% 0,#3a2614 0,#1a100a 55%,#0d0805 100%)!important;color:#f3e6c8}.ttmp.spk .card,.ttmp.spk .spkm{background:rgba(20,12,6,.72);border:1px solid rgba(212,168,75,.45);border-radius:14px}.ttmp.spk .spkm{padding:12px;margin:10px 0}
.ttmp .spkh{text-align:center;margin:6px 0 10px;border-top:2px solid #d4a84b;border-bottom:2px solid #d4a84b;padding:8px 0;background:repeating-linear-gradient(90deg,transparent 0 18px,rgba(212,168,75,.08) 18px 20px)}.ttmp .spkh small{letter-spacing:.3em;text-transform:uppercase;color:#d4a84b}.ttmp .spkh h2{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:clamp(30px,9vw,46px);margin:0;color:#f5d48a;text-shadow:0 0 18px rgba(245,212,138,.35)}.ttmp .spkh p{margin:0;color:#d4a84b}
.ttmp .spkt{font-family:Georgia,serif;color:#d4a84b;margin:14px 0 6px}.ttmp .spkls{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}.ttmp .spkl{display:flex;flex-direction:column;padding:8px;background:rgba(212,168,75,.1);color:inherit;border:1px solid rgba(212,168,75,.35);border-radius:10px;font:inherit;font-size:14px}.ttmp .spkl.on{outline:2px solid #d4a84b}.ttmp .spkl small{opacity:.75}
.ttmp .spkbr{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}.ttmp .spkbr .col{display:flex;flex-direction:column;justify-content:space-around;gap:8px;min-width:120px}.ttmp .spkbr h4{margin:0;font-size:12px;letter-spacing:.15em;text-transform:uppercase;color:#d4a84b}.ttmp .bm{display:flex;flex-direction:column;border:1px solid rgba(212,168,75,.4);border-radius:8px;overflow:hidden;font-size:14px}.ttmp .bm span{padding:4px 8px}.ttmp .bm span+span{border-top:1px solid rgba(212,168,75,.25)}.ttmp .bm .w{color:#f5d48a;font-weight:800;background:rgba(212,168,75,.15)}.ttmp .bm .l{opacity:.45;text-decoration:line-through}
.ttmp .spkch{text-align:center;padding:16px 0}.ttmp .spkch .tro{font-size:72px;animation:ttpop .6s}.ttmp .spkch h2{font-family:Georgia,serif;font-size:clamp(32px,10vw,52px);color:#f5d48a;margin:0}.ttmp.spk .hostbar button:not(.ghost),.ttmp .spkopen button[data-a=spk]{background:#d4a84b;color:#1a100a}.ttmp .spkopen{border:1px solid rgba(212,168,75,.5)}
.ttmp .pic{text-align:center;margin:10px 0}.ttmp .pic.photo img{transition:filter .25s linear;display:block;margin:0 auto;max-width:min(460px,94%);max-height:42vh;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.45);object-fit:contain;background:#0c0a20}.ttmp .pic.emoji{font-size:clamp(52px,16vw,104px);line-height:1.15;letter-spacing:.05em}.ttmp .pic.emoji .em{display:block}.ttmp .pic.emoji .yr{display:inline-block;margin-top:6px;font:700 clamp(20px,5.5vw,28px)/1.1 var(--tt-font,system-ui,sans-serif);letter-spacing:.06em;background:#14262c;color:#ffd43b;border-radius:999px;padding:3px 14px 4px}.ttmp .pic.flag svg{display:block;width:min(340px,86%);height:auto;margin:0 auto;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.ttmp .pu{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.ttmp .pu:empty{display:none}
.ttmp .opt.gone{visibility:hidden}
.ttmp .whoans{gap:10px}.ttmp .wa{display:grid;gap:6px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.05)}.ttmp .wa.ok{background:rgba(47,191,113,.25)}
.ttmp .themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.ttmp .th{min-height:64px;border-radius:12px;background-size:cover!important;position:relative;padding:0;border:3px solid transparent}.ttmp .th.on{border-color:var(--tt-accent,#ffcf33)}.ttmp .th span{position:absolute;left:4px;right:4px;bottom:4px;font-size:12px;background:rgba(0,0,0,.6);color:#fff;border-radius:6px;padding:1px 4px}
.ttmp .q,.ttmp .big,.ttmp .meta,.ttmp h2,.ttmp main>p{text-shadow:0 1px 3px rgba(0,0,0,.6)}
.ttmp .tog{display:flex;align-items:center;gap:10px;font-weight:500}.ttmp .tog input{width:24px;min-height:24px;flex:none}
.ttmp .buzz{display:block;margin:4px auto;width:min(280px,80%);aspect-ratio:1;border-radius:50%;font-size:40px;font-weight:900;background:#e84a5f;color:#fff;box-shadow:0 10px 0 #9e2235,0 0 40px rgba(232,74,95,.5);animation:ttpulse 1.2s infinite}.ttmp .buzz:active{transform:translateY(6px);box-shadow:0 4px 0 #9e2235}
.ttmp .buzzme{color:var(--tt-accent,#ffcf33)}.ttmp .row .gain.neg{color:#ff8a9a}
.ttmp .av img{width:100%;height:100%;object-fit:cover;display:block}
.ttmp .avedit{min-height:40px;align-self:center;font-size:14px;padding:6px 12px}
.ttmp .btm{position:sticky;bottom:0;z-index:2}.ttmp .btm .hostbar{position:static}.ttmp .rxbar{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;padding:6px 10px;background:rgba(12,10,32,.55)}.ttmp .rxbar button{min-height:40px;min-width:44px;padding:4px 8px;font-size:20px;border-radius:12px}
#ttfx{position:fixed;inset:0;pointer-events:none;z-index:10001;overflow:hidden}
.ttfl{position:fixed;display:grid;justify-items:center;animation:ttrise 2.6s ease-out forwards}.ttfl b{font-size:40px;line-height:1}.ttfl small{font:600 12px system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.55);border-radius:6px;padding:0 6px;margin-top:2px}
@keyframes ttrise{0%{opacity:0;transform:translateY(10px) scale(.6)}15%{opacity:1;transform:translateY(0) scale(1.1)}100%{opacity:0;transform:translateY(-220px) scale(1)}}
.ttcf{position:fixed;top:-12px;width:9px;height:14px;border-radius:2px;animation:ttfall 2.5s linear forwards}
@keyframes ttfall{to{top:105vh;margin-left:var(--dx);rotate:540deg}}
html body .ttmp.ttav-ed{z-index:10000;background:#1b1740!important;background-image:none!important;color:#fff}.ttav-ed main{align-items:center}.ttav-ed .avwrap{width:min(300px,80vw);aspect-ratio:1;border-radius:50%;overflow:hidden;background:#fff;touch-action:none}.ttav-ed canvas,.ttav-ed video{width:100%;height:100%;display:block;object-fit:cover}.ttav-ed video{transform:scaleX(-1)}
.ttav-ed .pal{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.ttav-ed .sw{width:40px;height:40px;min-height:40px;padding:0;border-radius:50%;border:3px solid rgba(255,255,255,.4)}.ttav-ed .sw.on{border-color:var(--tt-accent,#ffcf33);transform:scale(1.1)}
@media (prefers-reduced-motion:reduce){.ttfl,.ttcf{animation:none!important;display:none}}
.ttmp .hostbar{position:sticky;bottom:0;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:rgba(0,0,0,.35);backdrop-filter:blur(6px)}
.ttmp .err{background:#e84a5f;color:#fff;padding:12px 16px;border-radius:14px}
.ttmp .big{font-size:clamp(20px,5vw,28px);font-weight:800;text-align:center}
.ttmp .center{text-align:center}
.ttmp .spin{width:44px;height:44px;border-radius:50%;border:5px solid rgba(255,255,255,.2);border-top-color:var(--tt-accent,#ffcf33);animation:ttspin 1s linear infinite;margin:24px auto}
@keyframes ttspin{to{transform:rotate(360deg)}}
@keyframes ttup{from{opacity:0;transform:translateY(14px)}}
@keyframes ttpop{from{opacity:0;transform:scale(.6)}}
@keyframes ttpulse{50%{transform:scale(1.04)}}
@keyframes ttgrow{from{transform:scaleY(0)}}
@media (prefers-reduced-motion:reduce){.ttmp *{animation:none!important;transition:none!important}}`;

  function ensureCSS() { if (document.getElementById('ttmp-css')) return; const st = document.createElement('style'); st.id = 'ttmp-css'; st.textContent = CSS; document.head.appendChild(st); }
  function mount() {
    if (ui) return;
    ensureCSS();
    ui = document.createElement('div'); ui.className = 'ttmp'; ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-label', 'TriviaTime live game');
    ui.innerHTML = `<div class="bar"><b>TriviaTime Live</b><span class="sp"></span><span id="tt-who" class="muted"></span><button class="ghost" id="tt-mute" aria-label="Sound on or off"></button><button class="ghost" id="tt-home">Home</button></div><div id="tt-vids"></div><div id="tt-vb"></div><main id="tt-main" aria-live="polite"></main><div class="btm"><div id="tt-dock" class="mgdock" hidden></div><div id="tt-hb"></div><div id="tt-rx" class="rxbar" hidden>${RX.map(e => `<button type="button" class="ghost" data-rx="${e}" aria-label="React ${e}">${e}</button>`).join('')}<span class="rxsep"></span>${SND.map(([k, e, l]) => `<button type="button" class="ghost snd" data-rx="s:${k}" aria-label="${l}" title="${l}">${e}</button>`).join('')}</div></div>`;
    document.body.appendChild(ui);
    $('#tt-home', ui).onclick = goHome;
    const mb = $('#tt-mute', ui), sm = () => mb.textContent = store.get('mute') ? 'Sound off' : 'Sound on';
    sm(); mb.onclick = () => { store.set('mute', !store.get('mute')); sm(); };
    ui.addEventListener('click', onClick);
    ui.addEventListener('submit', onSubmit);
    ui.addEventListener('input', e => { if (e.target?.closest?.('form[data-f=chat]')) me.chatDraft = e.target.value; });
    ui.addEventListener('change', e => {
      const k = e.target?.dataset?.cfg; if (!k || !H || H.ph !== 'lobby' || mode !== 'host') return;
      const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value, cfg = { ...H.cfg };
      if (k === 'cat') { const cr = v.startsWith('custom:') ? customs()[+v.slice(7)] : null; cfg.cat = v; cfg.catName = cr ? String(cr.name || 'Custom round').slice(0, 30) : catLabel(v); }
      else if (k === 'speed' || k === 'pu' || k === 'wager' || k === 'teams' || k === 'blur') { cfg[k] = !!v; store.set(k, !!v); }
      else if (k === 'season') { cfg.season = String(v).trim().slice(0, 30); store.set('season', cfg.season); }
      else cfg[k] = k === 'diff' || k === 'mode' || k === 'rtype' ? v : +v;
      if (k === 'rtype') store.set('rtype', v);
      if (k === 'mode') store.set('mode', v);
      H.cfg = cfg; broadcast();
    });
  }
  async function goHome() {
    if (mode && !ui.dataset.sure2) { // leaving a room always asks first
      ui.dataset.sure2 = 1;
      showErr(mode === 'host' ? 'Press <b>Leave room</b> again to close the room for everyone' + (VID.on ? ' and end video' : '') + '. To keep everyone here and start another game, use <b>End game</b> or <b>New game</b> instead.' : 'Press <b>Leave room</b> again to leave this game' + (VID.on ? ' and video' : '') + '.');
      setTimeout(() => ui && delete ui.dataset.sure2, 5000); return;
    }
    delete ui.dataset.sure2;
    if (mode === 'host' && H) { H.ph = 'ended'; broadcast(); store.del('host'); await new Promise(r => setTimeout(r, 400)); }
    await leaveRoom();
    ui.remove(); ui = null; document.getElementById('ttmp-css')?.remove();
    if (typeof TTMP.onClose === 'function') TTMP.onClose();
  }
  function showErr(msg) {
    const m = ui && $('#tt-main', ui); if (!m) return;
    m.querySelector('.err')?.remove();
    const d = document.createElement('div'); d.className = 'err'; d.setAttribute('role', 'alert'); d.innerHTML = msg; m.prepend(d);
    setTimeout(() => d.remove(), 7000);
  }
  function hostBar(s) {
    const hb = $('#tt-hb', ui); if (!hb) return;
    if (mode !== 'host' || !s || s.ph === 'lobby' || s.ph === 'ended') { hb.innerHTML = ''; return; }
    const can = s.ph === 'q' || s.ph === 'rev';
    if (s.ph === 'spk') { const html = `<div class="hostbar">${s.tn?.ch ? '<button class="ghost" data-a="spkagain">Another tournament</button>' : ''}<button data-a="spkend">Back to trivia</button></div>`; if (hb.innerHTML !== html) hb.innerHTML = html; return; }
    const next = { q: 'Reveal now', rev: 'Next question', board: 'Start next round', tb: 'Reveal now', tbrev: 'Final results', final: '' }[s.ph] || '';
    const html = `<div class="hostbar">${can ? `<button class="ghost" data-a="pause">${s.paused ? 'Resume' : 'Pause'}</button>` : ''}${s.ph === 'q' && !s.paused && s.left > 6000 ? '<button class="ghost" data-a="lastcall">Last call (5s)</button>' : ''}${s.ph !== 'final' ? `<button class="ghost" data-a="endgame">End game</button>` : ''}${next ? `<button data-a="adv">${next}</button>` : ''}${s.ph === 'final' ? `<button data-a="again">New game (pick settings)</button>` : ''}</div>`;
    if (hb.innerHTML !== html) hb.innerHTML = html;
  }

  function screen(name, arg) {
    mgSolo = name === 'games';
    if (name === 'games') { const m = $('#tt-main', ui); hostBar(null); $('#tt-who', ui).textContent = ''; $('#tt-home', ui).textContent = 'Home'; $('#tt-rx', ui).hidden = true; delete m.dataset.cj; me.mgOpen = null; m.innerHTML = `<h2>Mini games</h2><div class="card" id="tt-mg"></div>`; mgRender(mgView()); return; }
    const m = $('#tt-main', ui); hostBar(null); $('#tt-who', ui).textContent = ''; $('#tt-home', ui).textContent = 'Home'; $('#tt-rx', ui).hidden = true; delete m.dataset.cj;
    if (name === 'boards') {
      m.innerHTML = `<h2>Scoreboards</h2><p class="muted">Today’s daily, the big monthly board, and the crews you play with. Crews are added here automatically when you finish a game with a season name.</p>
<div class="chips" id="tt-bdtabs"></div><div class="card" id="tt-bd"></div>
<form class="card" data-f="crewadd"><h3>Follow a crew</h3><p class="muted">Type a crew’s season name exactly as your friends use it.</p><div class="two" style="gap:10px;align-items:end"><label>Crew name<input name="crew" maxlength="30" required placeholder="e.g. Friday night crew"></label><button>Add</button></div></form>`;
      boardsShow(arg || 'daily'); return;
    }
    if (name === 'wait') { m.innerHTML = `<div class="spin"></div><p class="big">${arg}</p>`; return; }
    if (name === 'menu') {
      const saved = store.get('host'), resumable = saved && Date.now() - saved.at < 3 * 3600e3 && saved.H.ph !== 'ended' && saved.H.ph !== 'final';
      const last = store.get('last'), canRejoin = last && Date.now() - last.at < 3 * 3600e3 && !resumable && (me.n || store.get('name'));
      m.innerHTML = `${canRejoin ? `<div class="card rejoin"><p>You were just in room <b>${esc(last.code)}</b>.</p><button type="button" data-a="rejoin">Rejoin room ${esc(last.code)}</button></div>` : ''}<h2>Play live with friends</h2><p class="muted">One person hosts and gets a 4-letter room code. Everyone else types it in and plays at the same time on their own phone.</p>
<div class="two">
<form class="card" data-f="join"><h3>Join a game</h3>
<label>Room code<input name="code" class="code-in" maxlength="4" autocomplete="off" autocapitalize="characters" inputmode="text" required value="${esc(last && Date.now() - last.at < 3 * 3600e3 ? last.code : '')}"></label>
<label>Your name<input name="name" maxlength="16" required value="${esc(me.n)}" autocomplete="nickname"></label>
<fieldset class="avp"><legend>Avatar</legend>${localImg() ? `<label title="My drawing or photo"><input type="radio" name="av" value="custom"${myAv() === 'custom' ? ' checked' : ''}>${avatarHTML('custom', '', 40)}</label>` : ''}${avatars().filter(a => String(a.id) !== 'custom').map(a => `<label title="${esc(a.label || '')}"><input type="radio" name="av" value="${esc(a.id)}"${String(a.id) === myAv() ? ' checked' : ''}>${avatarHTML(a.id, '', 40)}</label>`).join('')}<button type="button" class="ghost avedit" data-a="avedit">${localImg() ? 'Redraw' : 'Draw or photo'}</button></fieldset>
<label>Winning catchphrase (optional)<input name="cp" maxlength="40" value="${esc(myCatch() || '')}" placeholder="e.g. Too easy!"></label>
<button>Join</button><button type="button" class="ghost" data-a="tvjoin">\u{1F4FA} Show this room on a TV instead</button></form>
<form class="card" data-f="host"><h3>Host a game</h3>
<label>Your name<input name="name" maxlength="16" value="${esc(me.n)}" autocomplete="nickname"></label>
<fieldset class="avp"><legend>Avatar</legend>${localImg() ? `<label title="My drawing or photo"><input type="radio" name="av" value="custom"${myAv() === 'custom' ? ' checked' : ''}>${avatarHTML('custom', '', 40)}</label>` : ''}${avatars().filter(a => String(a.id) !== 'custom').map(a => `<label title="${esc(a.label || '')}"><input type="radio" name="av" value="${esc(a.id)}"${String(a.id) === myAv() ? ' checked' : ''}>${avatarHTML(a.id, '', 40)}</label>`).join('')}<button type="button" class="ghost avedit" data-a="avedit">${localImg() ? 'Redraw' : 'Draw or photo'}</button></fieldset>
<label>Category<select name="cat"><option>Random</option>${customs().length ? `<optgroup label="Custom rounds">${customs().map((r, i) => `<option value="custom:${i}">${esc(String(r.name || 'Custom round ' + (i + 1)).slice(0, 30))} (${r.type === 'text' ? 'type the answer, ' : ''}${r.qs.length} questions)</option>`).join('')}</optgroup><optgroup label="Categories">` : ''}${cats().map(c => `<option>${esc(c)}</option>`).join('')}${customs().length ? '</optgroup>' : ''}${picCats().length ? `<optgroup label="Picture and sound rounds">${picCats().map(c => `<option value="pic:${esc(c)}">${esc(c)}</option>`).join('')}</optgroup>` : ''}</select></label>
<div class="two" style="gap:10px"><label>Difficulty<select name="diff"><option value="e">Easy</option><option value="m" selected>Medium</option><option value="h">Hard</option><option value="x">Mixed (easy, medium and hard)</option></select></label>
<label>Rounds<select name="rounds">${[1, 2, 3, 4, 5, 6, 8, 10].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
<label>Answer style<select name="mode"><option value="mc">Multiple choice</option><option value="text"${store.get('mode') === 'text' ? ' selected' : ''}>Type the answer (fill in the blank)</option></select></label>
<label>Seconds per question<select name="secs">${[10, 15, 20, 30].map(n => `<option${n === 20 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
<label style="display:flex;align-items:center;gap:10px;font-weight:500"><input type="checkbox" name="play" checked style="width:24px;min-height:24px"> I'm playing too</label>
<label style="display:flex;align-items:center;gap:10px;font-weight:500"><input type="checkbox" name="speed"${store.get('speed') ? ' checked' : ''} style="width:24px;min-height:24px"> Speed bonus (faster correct answers score up to 50% more)</label>
${window.TT_FIREBASE ? `<label>Season name, to track wins all month (optional)<input name="season" maxlength="30" list="tt-crewlist" autocomplete="off" value="${esc(store.get('season') || '')}" placeholder="e.g. Friday night crew">${crewList()}</label>` : ''}
<label style="display:flex;align-items:center;gap:10px;font-weight:500"><input type="checkbox" name="blur"${store.get('blur') ? ' checked' : ''} style="width:24px;min-height:24px"> Blur reveal (photo rounds start blurry and sharpen; faster answers score more)</label>
<label style="display:flex;align-items:center;gap:10px;font-weight:500"><input type="checkbox" name="pu"${store.get('pu') ? ' checked' : ''} style="width:24px;min-height:24px"> Power-ups (everyone gets one 50/50 and one Double points per game)</label>
<label>Winning catchphrase (optional)<input name="cp" maxlength="40" value="${esc(myCatch() || '')}" placeholder="e.g. Too easy!"></label>
<button>Create room</button>
${resumable ? `<button type="button" class="ghost" data-a="resume">Resume room ${esc(saved.H.code)}</button>` : ''}</form></div>`;
      return;
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    const f = e.target, d = Object.fromEntries(new FormData(f));
    if (f.dataset.f === 'casgive') { if (casGive(f.dataset.id, +d.v)) { broadcast(); sfx('pick'); } f.reset(); return; }
    if (f.dataset.f === 'chat') { if (chatSend(d.x)) { me.chatDraft = ''; f.reset(); } f.querySelector('input')?.focus(); return; }
    if (f.dataset.f === 'prid' && H) {
      const r = PARTY_RIDDLES[H.prq ?? 0], strip = x => String(x).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/^(an?|the|your|my) /, '').replace(/s$/, '');
      if (r && r[1].some(x => strip(x) === strip(d.ans || ''))) { H.rid = 1; me.prMsg = ''; sfx('win'); confetti(80); broadcast(); if (room?.peers) hostOnPeers(room.peers()); partyRefresh(); }
      else { me.prMsg = 'Not quite. Try again!'; partyRefresh(); }
      return;
    }
    if (f.dataset.f === 'ppass' && H) {
      const n = Math.max(1, Math.min(PASS_MAX, +d.n || 1));
      checkPass(d.code).then(ok => {
        if (ok === 'big') { store.set('pass', { at: Date.now(), n: BIG_EXTRA, big: 1 }); me.prMsg = MAXP > RIDDLE_CAP + PASS_MAX ? '' : 'Host code accepted. Big rooms (up to 25) only work on the website.'; sfx('win'); confetti(100); if (H) { broadcast(); if (room?.peers) hostOnPeers(room.peers()); } }
        else if (ok) { store.set('pass', { at: Date.now(), n }); me.prMsg = ''; sfx('win'); confetti(100); if (H) { broadcast(); if (room?.peers) hostOnPeers(room.peers()); } }
        else me.prMsg = 'That code didn’t work. Check your Ko-fi thank-you message.';
        partyRefresh();
      });
      return;
    }
    if (f.dataset.f === 'spkws') {
      const v = String(d.w || '').toUpperCase().replace(/[^A-Z]/g, ''), ms = view?.tn?.m || [], mi = ms.findIndex(m => (m.p || []).includes(myId)), M = ms[mi];
      const inp = f.querySelector('input'); if (inp) inp.value = '';
      if (M && !M.bye && M.w == null && v) { if (v === M.wd) spkSend(mi, v); else { me.spkMiss = Date.now(); floatEmoji('\u274C', 'Not quite!', null); } }
      return;
    }
    if (f.dataset.f === 'mgws') {
      const v = String(d.w || '').toUpperCase().replace(/[^A-Z]/g, ''), st = mgView()?.mg?.ws; if (!st || !v) return;
      const inp = f.querySelector('input'); if (inp) inp.value = '';
      if (v === st.wd) { me.mgWarn = null; mgSend({ g: 'ws', a: 'mv', m: v }); sfx('pick'); } else { me.mgWarn = 'Not quite, keep trying!'; mgRender(mgView()); }
      return;
    }
    if (f.dataset.f === 'crewadd') { const n = String(d.crew || '').trim().slice(0, 30); if (slug(n)) { rememberCrew(n); boardsShow('crew:' + n); f.reset(); } return; }
    if (f.dataset.f === 'wg') {
      if (!view || view.ph !== 'wg') return;
      const v = Math.round(Number(d.v)); if (!Number.isFinite(v) || v < 0) return;
      me.wgk = 'wg' + view.rd; me.wgv = v; sfx('pick');
      if (mode === 'host') { if (H.playing && hostRecordWager(myId, v)) broadcast(); } else presence({ wg: { k: me.wgk, v } });
      render(view.raw, view.recv);
      return;
    }
    if (f.dataset.f === 'ta') {
      const t = String(d.t || '').trim().slice(0, 60);
      if (!t || !view || view.ph !== 'q' || view.paused) return;
      const k = view.rd + '.' + view.qi; if (me.a && me.a.k === k) return;
      me.a = { k, c: t }; sfx('pick');
      if (mode === 'host') { if (H.playing && hostRecord(myId, k, t)) broadcast(); } else presence({ a: { k, c: t } });
      render(view.raw, view.recv);
      return;
    }
    if (f.dataset.f === 'tb') {
      const g = Number(d.g);
      if (!Number.isFinite(g) || !view || view.ph !== 'tb' || (me.a && me.a.k === 'tb')) return;
      me.a = { k: 'tb', c: g }; sfx('pick');
      if (mode === 'host') { if (hostRecord(myId, 'tb', g)) broadcast(); } else presence({ a: { k: 'tb', c: g } });
      render(view.raw, view.recv);
      return;
    }
    if (d.av != null) { me.v = String(d.av); lsPut('tt_avatar', me.v); } else me.v = myAv();
    if (d.name) lsPut('tt_name', String(d.name).trim().slice(0, 16));
    if (d.cp != null) { try { localStorage.setItem('tt_catch', String(d.cp).trim().slice(0, 40)); } catch { } }
    if (f.dataset.f === 'join') join(String(d.code), String(d.name).trim().slice(0, 16) || 'Player');
    if (f.dataset.f === 'host') {
      me.n = String(d.name || '').trim().slice(0, 16) || 'Host'; store.set('name', me.n);
      store.set('speed', !!d.speed);
      store.set('pu', !!d.pu); store.set('blur', !!d.blur); store.set('mode', d.mode === 'text' ? 'text' : 'mc'); if (d.season != null) store.set('season', String(d.season).trim().slice(0, 30));
      const cat = String(d.cat), cr = cat.startsWith('custom:') ? customs()[+cat.slice(7)] : null;
      host({ cat, catName: cr ? String(cr.name || 'Custom round').slice(0, 30) : catLabel(cat), diff: String(d.diff), rounds: +d.rounds || 3, secs: +d.secs || 20, theme: typeof window.TT_getTheme === 'function' ? String(window.TT_getTheme() || '') : '', rtype: store.get('rtype') || 'classic', wager: !!store.get('wager'), teams: !!store.get('teams'), speed: !!d.speed, pu: !!d.pu, blur: !!d.blur, mode: d.mode === 'text' ? 'text' : 'mc', season: String(d.season || '').trim().slice(0, 30) }, !!d.play);
    }
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !ui || !ui.contains(b)) return;
    // unlock audio on first gesture
    if (!actx && !store.get('mute') && typeof window.TT_SFX !== 'function') { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { } }
    const a = b.dataset.a;
    if (a === 'prhint') { if (H) me.prHint = H.prq; partyRefresh(); return; }
    if (a === 'bd') { boardsShow(b.dataset.k); return; }
    if (a === 'crewdel') { forgetCrew(b.dataset.n); boardsShow('daily'); return; }
    if (a === 'resume') { const s = store.get('host'); if (s) resumeHost(s); }
    else if (a === 'start') { if (H && Object.values(H.pl).filter(p => p.on).length) hostStartRound(); else showErr('Wait for at least one player to join.'); }
    else if (a === 'adv') hostAdvance();
    else if (a === 'theme') { if (H && mode === 'host') { H.cfg = { ...H.cfg, theme: String(b.dataset.id).slice(0, 24) }; broadcast(); } }
    else if (a === 'pu') { if (H && H.ph === 'lobby') { H.cfg = { ...H.cfg, pu: !H.cfg.pu }; store.set('pu', H.cfg.pu); broadcast(); } }
    else if (a === 'pf' || a === 'pd') usePower(a === 'pf' ? 'f' : 'd');
    else if (a === 'von') videoStart();
    else if (a === 'voff') videoStop();
    else if (a === 'vmic') { VID.mic = !VID.mic; VID.stream?.getAudioTracks().forEach(t => t.enabled = VID.mic); videoBar(); }
    else if (a === 'vcam') { VID.cam = !VID.cam; VID.stream?.getVideoTracks().forEach(t => t.enabled = VID.cam); videoBar(); }
    else if (a === 'speed') { if (H && H.ph === 'lobby') { H.cfg = { ...H.cfg, speed: !H.cfg.speed }; store.set('speed', H.cfg.speed); broadcast(); } }
    else if (a === 'pause') hostPause();
    else if (a === 'again') hostToLobby();
    else if (a === 'avedit') { editAvatar(u => { if (u && ui && !mode) screen('menu'); }); }
    else if (b.dataset.rx) sendReaction(b.dataset.rx);
    else if (a === 'tune') playTune(view?.q?.p);
    else if (a === 'tap') tapRace();
    else if (a === 'qchat') chatSend(b.dataset.q);
    else if (a === 'gostart') { const st = ui.querySelector('button[data-a=start]'); if (st) { st.scrollIntoView({ block: 'center', behavior: 'smooth' }); st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash'); setTimeout(() => st.classList.remove('flash'), 2600); } }
    else if (a === 'ready') { if (mode === 'host' && H?.ph === 'lobby' && H.pl[myId]) { H.pl[myId].rd = H.pl[myId].rd ? 0 : 1; sfx('pick'); broadcast(); } else if (mode === 'player' && view?.ph === 'lobby') { me.rdK = me.rdK === view.lb ? null : view.lb; presence({ rd: me.rdK }); sfx('pick'); const ry = $('#tt-ready', ui); if (ry) { const h = readyHTML(view); ry.innerHTML = h; ry.dataset.h = h; } } }
    else if (a === 'invshare' && view?.code) { const code = view.code; navigator.share?.({ title: 'TriviaTime', text: `Join my TriviaTime game! Room code ${code}`, url: invLink(code) }).catch(() => {}); }
    else if (a === 'invcopy' && view?.code) invCopy(b.dataset.v === 'code' ? view.code : invLink(view.code));
    else if (a === 'invqr') { me.invQ = !me.invQ; if (view) render(view); }
    else if (a === 'rcheck') { if (H && mode === 'host' && H.ph === 'lobby') { H.rc = Date.now(); broadcast(); b.disabled = true; b.textContent = '\u{1F514} Sent!'; } }
    else if (a && a.startsWith('mg')) mgClick(a, b);
    else if (a === 'casino') { casStart(); me.mgOpen = null; setTimeout(() => ui?.querySelector('#tt-cas')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80); }
    else if (a === 'casend') casEnd();
    else if (a === 'casclear') { if (H) { H.casino = null; broadcast(); } }
    else if (a === 'spk') { const sel = ui.querySelector('[data-spkg]'), nc = ui.querySelector('[data-spkn]'), lv = ui.querySelector('[data-spkl]'); store.set('spkcpu', [nc ? +nc.value : 0, lv ? lv.value : 'm']); hostSpkOpen(sel ? sel.value : 'c4', nc ? +nc.value : 0, lv ? lv.value : 'm'); }
    else if (a === 'spkagain') { if (H?.tn) { const g = H.tn.g, c = H.spkCpu || [0, 'm']; H.ph = 'lobby'; H.tn = null; hostSpkOpen(g, c[0], c[1]); } }
    else if (a === 'spkend') hostToLobby();
    else if (a && a.startsWith('spk')) spkClick(a, b);
    else if (a === 'lastcall') hostLastCall();
    else if (a === 'mute') hostMute(b.dataset.id);
    else if (a === 'kick') { if (b.dataset.sure) hostKick(b.dataset.id); else { b.dataset.sure = 1; b.textContent = 'Tap again to remove'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Remove'; } }, 4000); } }
    else if (a === 'swap') { const id = b.dataset.id; if (H && mode === 'host' && H.ph === 'lobby' && H.cfg.teams && H.pl[id]) { assignTeams(); H.tm[id] = 1 - H.tm[id]; broadcast(); } }
    else if (a === 'buzz') {
      if (!view || view.ph !== 'q' || !view.q?.bz || view.paused) return;
      const k = view.rd + '.' + view.qi; sfx('pick'); b.disabled = true;
      if (mode === 'host') { if (H.playing && hostBuzz(myId)) broadcast(); } else presence({ bz: { k, t: Date.now() } });
    }
    else if (a === 'wgall' || a === 'wghalf' || a === 'wgzero') { const inp = ui.querySelector('form[data-f=wg] input[name=v]'); if (inp) inp.value = a === 'wgzero' ? 0 : a === 'wgall' ? inp.max : Math.round(inp.max / 2); }
    else if (a === 'endgame') { if (!ui.dataset.sure) { ui.dataset.sure = 1; b.textContent = 'Tap again to end'; setTimeout(() => { if (ui) delete ui.dataset.sure; }, 4000); } else { delete ui.dataset.sure; hostToLobby(); } }
    else if (a === 'rejoin') { const l = store.get('last'); if (l?.code) join(l.code, me.n || store.get('name') || 'Player'); }
    else if (a === 'tvjoin') { const f = ui.querySelector('form[data-f=join]'), code = f?.querySelector('input[name=code]')?.value || ''; tvJoin(code); }
    else if (a === 'menuboth') { ui.querySelectorAll('form[data-f=host], form[data-f=join]').forEach(f => f.hidden = false); b.remove(); }
    else if (a === 'menu') { leaveRoom().then(() => screen('menu')); }
    else if (b.dataset.c != null) pick(+b.dataset.c);
  }
  function pick(c) {
    if (me.tv) return;
    if (!view || view.ph !== 'q' || view.paused || me.a) return;
    const k = view.rd + '.' + view.qi;
    me.a = { k, c }; sfx('pick');
    if (mode === 'host') { if (H.playing && hostRecord(myId, k, c)) broadcast(); }
    else presence({ a: { k, c } });
    $$('.opt').forEach(o => o.classList.toggle('picked', +o.dataset.c === c));
    $('.opts', ui)?.classList.add('locked');
    const st = $('#tt-st', ui); if (st) st.textContent = 'Answer locked in. Waiting for the others…';
  }
  const $$ = s => [...ui.querySelectorAll(s)];

  function board(pl, withGain) {
    const tt = view?.cfg?.teams && pl.some(p => p.t === 0 || p.t === 1) ? teamTotals(pl).sort((a, b) => b.sc - a.sc) : null;
    return `${tt ? `<div class="board teams">${tt.map(t => `<div class="row team t${t.t}"><b></b><span class="who">${t.n} <span class="muted">(${t.m.map(p => esc(p.n)).join(', ') || 'nobody'})</span></span><b>${t.sc.toLocaleString()}</b></div>`).join('')}</div>` : ''}<div class="board">${pl.map((p, i) => `<div class="row${p.id === myId ? ' me' : ''}" style="animation-delay:${i * .06}s"><b>${i + 1}</b><span class="who">${avatarHTML(p.v, p.n, 30, p.id)} ${esc(p.n)}${p.ti ? ` <small class="ttl">${esc(p.ti)}</small>` : ''}${p.on ? '' : ' <span class="muted">(away)</span>'}${p.id === myId ? ' <span class="muted">(you)</span>' : ''}</span><b>${p.sc.toLocaleString()}${withGain && p.pt ? `<span class="gain${p.pt < 0 ? ' neg' : ''}">${p.pt > 0 ? '+' : ''}${p.pt}</span>` : ''}</b></div>`).join('')}</div>`;
  }

  /* render: the only function that draws a game state (host and players alike) */
  let shownTheme = null;
  function applyRoomTheme(id) {
    if (!id || id === shownTheme || typeof window.TT_setTheme !== 'function') return;
    if (Array.isArray(window.TT_THEMES) && !window.TT_THEMES.some(t => t.id === id)) return;
    shownTheme = id; try { window.TT_setTheme(id, { save: false }); } catch (e) { console.warn('[TTMP] theme', e); }
  }
  function render(s, recv, force) {
    if (!ui) return;
    if (force) { const m0 = $('#tt-main', ui); if (m0) delete m0.dataset.cj; }
    if (s.cfg?.theme) applyRoomTheme(s.cfg.theme);
    s = { ...s, raw: s, recv: recv || Date.now() }; view = s;
    const m = $('#tt-main', ui), key = s.ph + s.rd + '.' + s.qi;
    const newPhase = key !== lastPhaseKey; lastPhaseKey = key;
    const meP = s.pl?.find(p => p.id === myId);
    $('#tt-who', ui).textContent = (mode === 'host' ? 'Hosting · ' : '') + 'Room ' + s.code;
    $('#tt-home', ui).textContent = mode ? 'Leave room' : 'Home';
    $('#tt-rx', ui).hidden = !mode;
    hostBar(s);
    if (mode === 'player' && Array.isArray(s.kk) && s.kk.includes(myId)) {
      offPeers?.(); room?.leave().catch(() => { }); room = null; mode = null; videoStop();
      m.innerHTML = `<p class="big">The host removed you from this room.</p><button class="ghost" data-a="menu">Back to Play with friends</button>`; return;
    }
    if (mode === 'player' && Array.isArray(s.wt) && s.wt.some(w => w[0] === myId) && !(s.pl || []).some(p => p.id === myId)) {
      const h = `<p class="center muted">Room ${esc(s.code)}</p><h2 class="center">The room is full</h2><p class="center">This room holds ${s.cap || FREE_CAP} people right now. Hang tight: the host can unlock more spots, and you’ll be let in automatically.</p><div class="spin"></div>`;
      if (m.dataset.h !== h) { m.innerHTML = h; m.dataset.h = h; } return;
    }
    if (s.ph === 'q' && s.lc && s.lc !== lastLc) { lastLc = s.lc; floatEmoji('\u23F0', 'Last call! 5 seconds', null); sfx('tick'); }
    if (VID.on && !!s.stage !== !!VID.stage && !VID.switching) { VID.switching = 1; videoStop().then(() => videoStart()).finally(() => { VID.switching = 0; }); }
    if (newPhase && s.ph === 'q' && s.qi === 0) showIntro(s.cfg.rounds > 1 ? `Round ${s.rd}` : 'Let\u2019s play!', s.cfg.catName || '');
    if (newPhase && s.ph === 'q') { me.a = null; if (mode === 'player') presence({ a: null }); if (s.q?.p?.k === 'tune') setTimeout(() => view && view.ph === 'q' && playTune(view.q?.p), 400); }
    if (newPhase && s.ph !== 'q') { try { window.TT_stopTune?.(); } catch { } }
    if (s.ph !== 'lobby' && (me.cm || me.rdK)) { me.cm = null; me.rdK = null; if (mode) presence({ cm: null, ...(mode === 'player' ? { rd: null } : {}) }); }
    const sub = `<div class="meta"><span>Round ${s.rd} of ${s.cfg.rounds}</span><span>Question ${s.qi + 1} of ${s.n}</span>${s.q ? `<span>${esc(s.q.c)} · ${DIFF[s.q.d] || ''}</span>` : ''}</div>`;

    ui.classList.toggle('spk', s.ph === 'spk');
    if (s.ph !== 'lobby') { const dk = $('#tt-dock', ui); if (dk && !dk.hidden) { dk.innerHTML = ''; dk.dataset.h = ''; dk.hidden = true; } }
    if (s.ph === 'spk' && s.tn) {
      if (newPhase) { me.spkWatch = null; sfx('board'); }
      const h = spkHTML(s); if (m.dataset.h !== h) { m.innerHTML = h; m.dataset.h = h; }
      if (s.tn.ch && me.spkChSeen !== s.tn.chid + s.tn.r) { me.spkChSeen = s.tn.chid + s.tn.r; confetti(140); sfx('win'); }
      return;
    }
    delete m.dataset.h;
    if (s.ph === 'lobby') {
      const others = (s.pl || []), cj = JSON.stringify(s.cfg);
      const tl = p => (p.ti ? ` <small class="ttl">${esc(p.ti)}</small>` : '') + '';
      const chip = p => mode === 'host' && s.cfg.teams ? `<button type="button" class="chip${p.on ? '' : ' off'}${p.rd ? ' ready' : ''}" data-a="swap" data-id="${esc(p.id)}">${p.rd ? '<i class="rdy" title="Ready">\u2714</i>' : ''}${avatarHTML(p.v, p.n, 28, p.id)} ${esc(p.n)}${p.id === myId ? ' (you)' : ''}${tl(p)}</button>` : `<span class="chip${p.on ? '' : ' off'}${p.rd ? ' ready' : ''}">${p.rd ? '<i class="rdy" title="Ready">\u2714</i>' : ''}${avatarHTML(p.v, p.n, 28, p.id)} ${esc(p.n)}${p.id === myId ? ' (you)' : ''}${tl(p)}</span>`;
      const tapHTML = `<div class="taprace"><b>Waiting-room tap race</b> <span class="muted">Tap as fast as you can!</span>${s.tp ? `<ol>${s.tp.map(([n, c]) => `<li>${esc(n)} <b>${Number(c) | 0}</b></li>`).join('')}</ol>` : ''}</div>`;
      const manage = mode === 'host' && others.some(p => p.id !== myId) ? `<details class="manage"><summary>Manage players</summary>${others.filter(p => p.id !== myId).map(p => `<div class="mrow"><span>${esc(p.n)}</span><button type="button" class="ghost" data-a="mute" data-id="${esc(p.id)}">${(s.mu || []).includes(p.id) ? 'Unmute sounds' : 'Mute sounds'}</button><button type="button" class="ghost" data-a="kick" data-id="${esc(p.id)}">Remove</button></div>`).join('')}</details>` : '';
      const playersHTML = `<h3>Players (${others.length})</h3>${s.cfg.teams && others.length ? `${[0, 1].map(t => `<div class="team t${t}"><b>${TEAMS[t]}</b><div class="chips">${others.filter(p => p.t === t).map(chip).join('') || '<span class="muted">nobody yet</span>'}</div></div>`).join('')}${mode === 'host' ? '<p class="muted center">Tap a name to move them to the other team.</p>' : ''}` : `<div class="chips">${others.map(chip).join('') || '<span class="muted">Nobody yet…</span>'}</div>`}${tapHTML}${manage}`;
      if (!newPhase && m.dataset.cj === cj && m.querySelector('#tt-players')) { const pe = $('#tt-players', m), open = pe.querySelector('details.manage')?.open; if (pe.dataset.h !== playersHTML) { pe.innerHTML = playersHTML; pe.dataset.h = playersHTML; if (open) pe.querySelector('details.manage')?.setAttribute('open', ''); } const pa = $('#tt-party', m), ph = partyHTML(s); if (pa && pa.dataset.h !== ph) { pa.innerHTML = ph; pa.dataset.h = ph; } const ry = $('#tt-ready', m), rh = readyHTML(s); if (ry && ry.dataset.h !== rh) { ry.innerHTML = rh; ry.dataset.h = rh; } const iv = $('#tt-inv', m), ih = inviteHTML(s); if (iv && iv.dataset.h !== ih) { iv.innerHTML = ih; iv.dataset.h = ih; } const ca = $('#tt-cas', m), chh = casHTML(s); if (ca && ca.dataset.h !== chh && !ca.contains(document.activeElement)) { ca.innerHTML = chh; ca.dataset.h = chh; } lobbyRc(s); chatRender(); mgRender(s); return; }
      m.dataset.cj = cj; me.wgk = null; me.wgv = null;
      if (newPhase || me.tapK !== s.lb) { me.tapK = s.lb; me.tap = 0; }
      const chk = (k, label) => `<label class="tog"><input type="checkbox" data-cfg="${k}"${s.cfg[k] ? ' checked' : ''}> ${label}</label>`;
      const summary = `${esc(s.cfg.catName || s.cfg.cat)} · ${String(s.cfg.cat).startsWith('custom:') ? 'Custom' : DIFF[s.cfg.diff]} · ${s.cfg.rounds} round${s.cfg.rounds > 1 ? 's' : ''} of ${s.n} questions · ${s.cfg.mode === 'text' ? 'Type the answer' : 'Multiple choice'} · ${s.cfg.secs}s each · Speed bonus ${s.cfg.speed ? 'on' : 'off'} · Power-ups ${s.cfg.pu ? 'on' : 'off'}${s.cfg.rtype && s.cfg.rtype !== 'classic' ? ' · ' + esc((RTYPES.find(r => r[0] === s.cfg.rtype) || [, ''])[1].replace(/ \(.*/, '')) + ' round' : ''}${s.cfg.wager ? ' · Wager final' : ''}${s.cfg.teams ? ' · Teams' : ''}`;
      const settings = mode !== 'host' ? '' : `
<div class="card"><h3>Game settings</h3><div class="two" style="gap:10px">
<label>Category<select data-cfg="cat"><option${s.cfg.cat === 'Random' ? ' selected' : ''}>Random</option>${customs().map((r, i) => `<option value="custom:${i}"${s.cfg.cat === 'custom:' + i ? ' selected' : ''}>${esc(String(r.name || 'Custom round ' + (i + 1)).slice(0, 30))} (custom${r.type === 'text' ? ', typed' : ''})</option>`).join('')}${cats().map(c => `<option${s.cfg.cat === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}${picCats().length ? `<optgroup label="Picture and sound rounds">${picCats().map(c => `<option value="pic:${esc(c)}"${s.cfg.cat === 'pic:' + c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>` : ''}</select></label>
<label>Difficulty<select data-cfg="diff">${Object.entries(DIFF_OPT).map(([k, v]) => `<option value="${k}"${s.cfg.diff === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
<label>Rounds<select data-cfg="rounds">${[1, 2, 3, 4, 5, 6, 8, 10].map(n => `<option${n === s.cfg.rounds ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
<label>Round type<select data-cfg="rtype">${RTYPES.filter(([k]) => rtypeOk(k)).map(([k, v]) => `<option value="${k}"${(s.cfg.rtype || 'classic') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
<label>Answer style<select data-cfg="mode"><option value="mc">Multiple choice</option><option value="text"${s.cfg.mode === 'text' ? ' selected' : ''}>Type the answer</option></select></label>
<label>Seconds per question<select data-cfg="secs">${[10, 15, 20, 30, 45].map(n => `<option${n === s.cfg.secs ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
${window.TT_FIREBASE ? `<label>Season name (optional)<input data-cfg="season" maxlength="30" list="tt-crewlist" autocomplete="off" value="${esc(s.cfg.season || '')}" placeholder="e.g. Friday night crew">${crewList()}</label>` : ''}</div>${window.TT_FIREBASE && s.cfg.season ? `<div id="tt-reg">${regHTML(s)}</div>` : ''}
${chk('teams', 'Team mode: two teams, points shared')}${chk('wager', 'Wager final: bet points on the last question')}${chk('speed', 'Speed bonus (faster correct answers score up to 50% more)')}${chk('pu', 'Power-ups (one 50/50 and one Double points each)')}${chk('blur', 'Blur reveal: photos start blurry and sharpen; faster answers score more')}</div>
${Array.isArray(window.TT_THEMES) && window.TT_THEMES.length && typeof window.TT_setTheme === 'function' ? `<div class="card"><h3>Background for everyone</h3><div class="themes">${window.TT_THEMES.map(t => `<button type="button" class="th${t.id === s.cfg.theme ? ' on' : ''}" data-a="theme" data-id="${esc(t.id)}"><span>${esc(t.label || t.id)}</span></button>`).join('')}</div></div>` : ''}
<button data-a="start" style="min-height:60px;font-size:20px">Start game</button>
<div class="card spkopen"><h3>\u{1F3B7} The Speakeasy</h3><p class="muted">Fancy a break from trivia? Turn the room into a knockout tournament. Everyone gets paired up, all the matches play at the same time and winners move on until there\u2019s a champion.</p><div class="two" style="gap:10px;align-items:end"><label>Game<select data-spkg>${SPK_KEYS.map(k => `<option value="${k}"${k === 'c4' ? ' selected' : ''}>${MG[k].name}</option>`).join('')}</select></label><label>Computer players<select data-spkn>${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}"${n === ((store.get('spkcpu') || [])[0] ?? 0) ? ' selected' : ''}>${n ? n : 'None'}</option>`).join('')}</select></label><label>Computer skill<select data-spkl>${Object.entries(CPU_LV).map(([k, v]) => `<option value="${k}"${k === ((store.get('spkcpu') || [])[1] || 'm') ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div><p class="muted">Playing alone, or have an odd number? Add computer players to fill the bracket.</p><button type="button" data-a="spk">Open the Speakeasy</button><hr style="border:0;border-top:1px solid rgba(255,255,255,.15);margin:14px 0"><h3>\u{1F3B0} Casino night</h3><p class="muted">A chip tournament instead of a bracket: everyone starts at 0, you give each player their chips, and they play Blackjack, Craps and Roulette with one stack. Most chips at the end wins.</p><button type="button" data-a="casino"${s.cas?.on ? ' disabled' : ''}>${s.cas?.on ? 'Casino night is on' : 'Start casino night'}</button></div>`;
      const chatFocus = document.activeElement?.closest?.('form[data-f=chat]') ? 1 : 0;
      m.innerHTML = `<p class="center muted">Room code</p><div class="code">${esc(s.code)}</div>
<p class="center">${me.tv ? `Join on your phone: go to <b>${esc(location.host || 'TriviaTime')}</b>, tap <b>Join</b> and type this code${invCanLink() ? ', or scan the QR code' : ''}.` : mode === 'host' ? 'Friends open TriviaTime, tap <b>Join</b>, and type this code.' : 'You\'re in! Waiting for the host to start.'}</p>
<div id="tt-inv">${inviteHTML(s)}</div>
<div class="card" id="tt-players">${playersHTML}</div>
<div id="tt-ready">${readyHTML(s)}</div>
<div id="tt-cas">${casHTML(s)}</div>
${mode === 'host' ? `<div id="tt-party">${partyHTML(s)}</div>` : ''}
${chatCardHTML()}
${(mode === 'host' && !H?.playing) || me.tv ? '' : `<button type="button" class="tapbtn" data-a="tap">TAP! <span id="tt-tapn">${me.tap || 0}</span></button>`}
<div class="card" id="tt-mg"></div>
<p class="center muted">${summary}</p>${settings}`;
      m.querySelectorAll('.th').forEach(b => { const t = window.TT_THEMES.find(x => x.id === b.dataset.id); if (t?.swatch) b.style.background = t.swatch; });
      chatRender(); lobbyRc(s); if (chatFocus) { const ci = m.querySelector('form[data-f=chat] input'); if (ci) { ci.focus(); try { ci.setSelectionRange(ci.value.length, ci.value.length); } catch { } } }
      mgRender(s);
      if (newPhase) sfx('join');
      return;
    }
    if ((s.ph === 'q' || s.ph === 'rev') && s.q?.ty === 't') {
      const rev = s.ph === 'rev', k = s.rd + '.' + s.qi, mine = me.a && me.a.k === k ? me.a.c : null, playingMe = mode !== 'host' || H?.playing, pw = meP?.pw || {};
      if (newPhase || !m.querySelector('#tt-ta')) {
        m.innerHTML = `${sub}<div class="timer"><i id="tt-bar"></i></div><div class="q">${esc(s.q.t)}</div>${picHTML(s.q.p)}<div id="tt-ta"></div><div id="tt-pu" class="pu"></div><p id="tt-st" class="center"></p><div id="tt-x"></div>`;
      }
      const box = $('#tt-ta', m), st = $('#tt-st', m), x = $('#tt-x', m), puBox = $('#tt-pu', m);
      if (!m.querySelector('#tt-bz')) box.insertAdjacentHTML('beforebegin', '<div id="tt-bz"></div>');
      { const bzh = rev ? '' : buzzPanel(s, playingMe, mine != null), el = $('#tt-bz', m); if (el.dataset.h !== bzh) { el.innerHTML = bzh; el.dataset.h = bzh; } }
      const bzBlock = !rev && ((s.q.bz && s.q.bz.cur !== myId) || (s.q.hs && s.q.hs !== myId));
      if (!rev && bzBlock && mine == null) { box.innerHTML = ''; }
      else if (!rev) {
        if (playingMe && mine == null && !s.paused) { if (!box.querySelector('form')) box.innerHTML = `<form class="card" data-f="ta"><label>Your answer<input name="t" maxlength="60" required autocomplete="off" autocapitalize="off" spellcheck="false"></label><button>Lock in</button></form>`; }
        else if (mine != null) box.innerHTML = `<p class="big">You answered: ${esc(mine)}</p>`;
        else if (s.paused) box.innerHTML = '';
        if (s.cfg.pu && playingMe && !(s.q.hs && s.q.hs !== myId)) { const used = meP?.u || '', h = `<button class="ghost" data-a="pd"${used.includes('d') || mine != null ? ' disabled' : ''}>Double points${pw.d ? ' (on!)' : used.includes('d') ? ' (used)' : ''}</button>`; if (puBox.innerHTML !== h) puBox.innerHTML = h; } else puBox.innerHTML = '';
        st.textContent = s.paused ? 'Paused by the host' : mine != null ? 'Answer locked in. Waiting for the others…' : playingMe ? 'Type your answer. Small typos are OK.' : '';
        const answered = s.pl.filter(p => p.an).length, total = s.pl.filter(p => p.on).length;
        x.innerHTML = `<div class="chips" style="justify-content:center">${s.pl.filter(p => p.on).map(p => `<span class="chip${p.an ? ' done' : ''}">${avatarHTML(p.v, p.n, 22, p.id)} ${esc(p.n)}</span>`).join('')}</div><p class="center muted">${answered} of ${total} answered</p>`;
        startCountdown(s);
      } else {
        puBox.innerHTML = '';
        box.innerHTML = `<p class="center muted">Answer</p><div class="code" style="font-size:clamp(30px,9vw,56px);letter-spacing:.02em">${esc(s.q.ans)}</div>`;
        const r = meP && playingMe && !(s.q.hs && s.q.hs !== myId) ? (meP.ok ? `Correct! +${meP.pt}` : mine == null ? 'Too slow!' : 'Not quite.') : s.q.hs && s.q.hs !== myId ? hotResult(s) : '';
        st.innerHTML = `<span class="big">${esc(r)}</span>`;
        if (newPhase) sfx(meP?.ok ? 'right' : playingMe ? 'wrong' : 'reveal');
        const last = s.qi >= s.n - 1;
        x.innerHTML = `<div class="card whoans"><h3>Who answered what</h3>${s.pl.filter(p => p.an || p.on).map(p => `<div class="wa${p.ok ? ' ok' : ''}"><div class="who">${avatarHTML(p.v, p.n, 24, p.id)} <b>${esc(p.n)}</b><span class="sp"></span>${p.an ? `${p.ok ? '✓' : '✗'} ${esc(p.c)}${p.pw?.d ? ' ×2' : ''}` : '<span class="muted">no answer</span>'}</div></div>`).join('')}</div>
<p class="center muted" id="tt-next"></p>${board(s.pl, true)}`;
        setBar(0, s);
        nextCountdown(s, last ? (s.rd >= s.cfg.rounds ? 'Final results' : 'Leaderboard') : 'Next question');
      }
      return;
    }
    if (s.ph === 'q' || s.ph === 'rev') {
      const rev = s.ph === 'rev', myC = me.a && me.a.k === s.rd + '.' + s.qi ? me.a.c : null;
      const answered = (s.pl || []).filter(p => p.an).length, total = (s.pl || []).filter(p => p.on).length;
      if (newPhase || !m.querySelector('.opts')) {
        m.innerHTML = `${sub}<div class="timer"><i id="tt-bar"></i></div><div class="q">${esc(s.q.t)}</div>${picHTML(s.q.p)}
<div class="opts${rev ? ' rev' : ''}${myC != null ? ' locked' : ''}">${s.q.o.map((o, i) => `<button class="opt" data-c="${i}">${esc(o)}</button>`).join('')}</div>
<div id="tt-pu" class="pu"></div><p id="tt-st" class="center"></p><div id="tt-x"></div>`;
        m.querySelector('.opts').insertAdjacentHTML('beforebegin', '<div id="tt-bz"></div>');
      }
      const playingMe = mode !== 'host' || H?.playing, pw = meP?.pw || {};
      const bzBlock = !rev && ((s.q.bz && s.q.bz.cur !== myId) || (s.q.hs && s.q.hs !== myId));
      { const bzh = rev ? '' : buzzPanel(s, playingMe, myC != null), el = $('#tt-bz', m); if (el && el.dataset.h !== bzh) { el.innerHTML = bzh; el.dataset.h = bzh; } }
      const puBox = $('#tt-pu', m);
      if (s.cfg.pu && playingMe && !me.tv && !rev && !(s.q.hs && s.q.hs !== myId)) {
        const used = meP?.u || '', locked = myC != null || s.paused;
        const h = `<button class="ghost" data-a="pf"${used.includes('f') || locked ? ' disabled' : ''}>50/50${used.includes('f') ? ' (used)' : ''}</button><button class="ghost" data-a="pd"${used.includes('d') || locked ? ' disabled' : ''}>Double points${pw.d ? ' (on!)' : used.includes('d') ? ' (used)' : ''}</button>`;
        if (puBox.innerHTML !== h) puBox.innerHTML = h;
      } else puBox.innerHTML = rev || !pw.d ? '' : '<p class="center">Double points is on for this question</p>';
      const opts = $('.opts', m);
      opts.classList.toggle('rev', rev);
      $$('.opt').forEach(o => { const i = +o.dataset.c; o.classList.toggle('picked', i === myC); o.classList.toggle('right', rev && i === s.q.k); o.classList.toggle('wrongp', rev && i === myC && i !== s.q.k); o.classList.toggle('gone', !rev && !!pw.ff?.includes(i)); o.disabled = bzBlock || (!rev && !!pw.ff?.includes(i)) || rev || myC != null || s.paused || (mode === 'host' && !H?.playing); });
      const st = $('#tt-st', m), x = $('#tt-x', m);
      if (rev) {
        const r = s.q.hs && s.q.hs !== myId ? hotResult(s) : meP && (mode !== 'host' || H?.playing) ? (meP.ok ? `Correct! +${meP.pt}` : myC == null ? 'Too slow!' : 'Not quite.') : '';
        st.innerHTML = `<span class="big">${esc(r)}</span>`;
        if (newPhase) sfx(meP?.ok ? 'right' : myC == null && !(mode === 'host' && !H?.playing) ? 'wrong' : meP ? 'wrong' : 'reveal');
        const by = s.q.o.map((o, i) => ({ o, i, who: s.pl.filter(p => p.c === i && p.an) }));
        const none = s.pl.filter(p => p.on && !p.an);
        const last = s.qi >= s.n - 1;
        x.innerHTML = `<div class="card whoans"><h3>Who answered what</h3>${by.map(r => `<div class="wa${r.i === s.q.k ? ' ok' : ''}"><b>${r.i === s.q.k ? '✓ ' : ''}${esc(r.o)}</b><div class="chips">${r.who.map(p => `<span class="chip">${avatarHTML(p.v, p.n, 22, p.id)} ${esc(p.n)}${p.pw?.d ? ' ×2' : ''}</span>`).join('') || '<span class="muted">nobody</span>'}</div></div>`).join('')}${none.length ? `<div class="wa"><b>No answer</b><div class="chips">${none.map(p => `<span class="chip">${avatarHTML(p.v, p.n, 22, p.id)} ${esc(p.n)}</span>`).join('')}</div></div>` : ''}</div>
<p class="center muted" id="tt-next"></p>${board(s.pl, true)}`;
        nextCountdown(s, last ? (s.rd >= s.cfg.rounds ? 'Final results' : 'Leaderboard') : 'Next question');
        setBar(0, s);
      } else {
        st.textContent = s.paused ? 'Paused by the host' : myC != null ? 'Answer locked in. Waiting for the others…' : me.tv ? 'Answer on your phones!' : (mode === 'host' && !H?.playing) || bzBlock ? '' : 'Pick an answer!';
        x.innerHTML = `<div class="chips" style="justify-content:center">${(s.pl || []).filter(p => p.on).map(p => `<span class="chip${p.an ? ' done' : ''}">${avatarHTML(p.v, p.n, 22, p.id)} ${esc(p.n)}</span>`).join('')}</div><p class="center muted">${answered} of ${total} answered</p>`;
        startCountdown(s);
      }
      return;
    }
    if (s.ph === 'wg') {
      const playingMe = mode !== 'host' || H?.playing, my = s.pl.find(p => p.id === myId), mx = Math.max(my?.sc || 0, 500), done = s.wg.d.includes(myId) || (me.wgk === 'wg' + s.rd);
      if (newPhase || !m.querySelector('#tt-wg')) {
        m.innerHTML = `<h2 class="center">Final wager!</h2><div class="timer"><i id="tt-bar"></i></div><p class="center">The last question is from <b>${esc(s.wg.c)}</b>. Bet some of your points: win them if you're right, lose them if you're wrong.</p><div id="tt-wg"></div><p id="tt-st" class="center muted"></p><div id="tt-x"></div>`;
        if (newPhase) { sfx('board'); me.wgk = null; }
      }
      const box = $('#tt-wg', m);
      if (playingMe && !done) { if (!box.querySelector('form')) box.innerHTML = `<form class="card" data-f="wg"><label>Your bet (0 to ${mx.toLocaleString()})<input name="v" type="number" inputmode="numeric" min="0" max="${mx}" step="1" required value="${Math.round(mx / 2)}"></label><div class="pu"><button type="button" class="ghost" data-a="wgall">All in</button><button type="button" class="ghost" data-a="wghalf">Half</button><button type="button" class="ghost" data-a="wgzero">Nothing</button></div><button>Lock in my bet</button></form>`; }
      else if (done) box.innerHTML = `<p class="big">Bet locked in${me.wgv != null ? ': ' + Number(me.wgv).toLocaleString() : ''}</p>`;
      $('#tt-st', m).textContent = `${s.wg.d.length} of ${s.pl.filter(p => p.on).length} have bet`;
      $('#tt-x', m).innerHTML = board(s.pl);
      startCountdown(s);
      return;
    }
    if (s.ph === 'tb' || s.ph === 'tbrev') {
      const tb = { ids: [], gd: [], g: {}, w: [], ...s.tb }, nm = id => s.pl.find(p => p.id === id)?.n || 'Player', inIt = tb.ids.includes(myId) && (mode !== 'host' || H?.playing);
      const names = tb.ids.map(nm).map(esc).join(' vs ');
      if (s.ph === 'tb') {
        const mine = me.a && me.a.k === 'tb';
        if (newPhase || !m.querySelector('#tt-tb')) {
          m.innerHTML = `<h2 class="center">Tie breaker!</h2><p class="center">${names}</p><div class="timer"><i id="tt-bar"></i></div>
<div class="q">${esc(tb.t)}</div><p class="center muted">Closest number wins. Going over is fine.</p>
<div id="tt-tb"></div><p id="tt-st" class="center"></p>`;
          if (newPhase) { sfx('board'); me.a = null; }
        }
        const box = $('#tt-tb', m);
        if (inIt && !(me.a && me.a.k === 'tb') && !box.querySelector('form')) box.innerHTML = `<form class="card" data-f="tb"><label>Your guess<input name="g" type="number" inputmode="decimal" step="any" required autocomplete="off"></label><button>Lock in my guess</button></form>`;
        if (me.a && me.a.k === 'tb') box.innerHTML = `<p class="big">You guessed ${esc(Number(me.a.c).toLocaleString())}</p>`;
        $('#tt-st', m).textContent = (inIt ? '' : 'Only the tied players guess. ') + `${tb.gd.length} of ${tb.ids.length} guessed`;
        startCountdown(s);
      } else {
        const rows = tb.ids.map(id => ({ id, g: tb.g?.[id] })).sort((a, b) => (a.g == null) - (b.g == null) || Math.abs(a.g - tb.k) - Math.abs(b.g - tb.k));
        m.innerHTML = `<h2 class="center">${tb.w.length === 1 ? esc(nm(tb.w[0])) + ' wins the tie breaker!' : tb.w.length ? 'Still tied! Shared win.' : 'Nobody guessed!'}</h2>
<div class="q center">${esc(tb.t)}</div><div class="code" style="font-size:clamp(44px,14vw,80px)">${esc(Number(tb.k).toLocaleString())}</div>
<div class="board">${rows.map((r, i) => `<div class="row${r.id === myId ? ' me' : ''}" style="animation-delay:${i * .15}s"><b>${tb.w.includes(r.id) ? '★' : ''}</b><span>${esc(nm(r.id))}</span><b>${r.g == null ? 'no guess' : esc(Number(r.g).toLocaleString()) + ` <span class="muted">(off by ${esc(Math.abs(r.g - tb.k).toLocaleString())})</span>`}</b></div>`).join('')}</div>`;
        if (newPhase) sfx(tb.w.includes(myId) ? 'win' : 'reveal');
      }
      return;
    }
    if (s.ph === 'board' || s.ph === 'final') {
      if (!newPhase && m.querySelector('.board')) { /* refresh names/online only */ }
      const fin = s.ph === 'final', top = s.pl.slice(0, 3);
      m.innerHTML = fin
        ? `<h2 class="center">${s.cfg.teams && s.pl.some(p => p.t === 0 || p.t === 1) ? teamHeadline(s) : top[0] ? esc(top[0].n) + ' wins!' : 'Game over'}</h2>${s.tb?.w?.length === 1 ? '<p class="center muted">Won on the tie breaker</p>' : s.tb?.w?.length > 1 ? '<p class="center muted">Shared win after a tied tie breaker</p>' : ''}
<div class="podium">${[top[1], top[0], top[2]].map((p, i) => p ? `<div class="p${[2, 1, 3][i]}"><b>${[2, 1, 3][i]}</b><br>${esc(p.n)}<br>${p.sc.toLocaleString()}</div>` : '<div style="visibility:hidden"></div>').join('')}</div>${board(s.pl)}
${s.cp ? `<div class="card catch"><p class="muted">${esc(s.cp[0])} says:</p><p class="big">\u201C${esc(s.cp[1])}\u201D</p></div>` : ''}${Array.isArray(s.aw) && s.aw.length ? `<div class="card"><h3>Game stats</h3>${s.aw.map(a => `<div class="mrow"><span>${esc(a[0])}</span><b>${esc(a[1])}</b><span class="muted">${esc(a[2])}</span></div>`).join('')}</div>` : ''}<div id="tt-season"></div>${mode === 'host' ? '' : '<p class="center muted">Thanks for playing! The host can start another game in this room.</p>'}`
        : `<h2>Round ${s.rd} leaderboard</h2><p class="muted">${s.cfg.rounds - s.rd} round${s.cfg.rounds - s.rd === 1 ? '' : 's'} to go.</p>${board(s.pl)}${mode === 'host' ? '' : '<p class="center muted">Waiting for the host to start the next round…</p>'}`;
      if (newPhase) { sfx(fin ? 'win' : 'board'); if (fin) setTimeout(() => confetti(160), 1500); }
      if (fin && s.cfg.season) { rememberCrew(s.cfg.season); setTimeout(() => fbSeasonShow(s.cfg.season), 1500); }
      return;
    }
    if (s.ph === 'ended' || s.ph === 'gone') {
      m.innerHTML = `<p class="big">${s.ph === 'ended' ? 'The host ended the game.' : 'The host has left. Waiting for them to come back…'}</p>${s.pl ? board(s.pl) : ''}<button class="ghost" data-a="menu">Back to Play with friends</button>`;
      if (s.ph === 'ended') { offPeers?.(); room?.leave().catch(() => { }); room = null; mode = null; }
    }
  }
  /* lobby mini games, player side */
  const MG_ICON = { rl: '\u{1F3A1}', cr: '\u{1F3B2}', ttt: '\u274C\u2B55', c4: '\u{1F534}\u{1F7E1}', ck: '\u26AB\u{1F534}', ch: '\u265E', db: '\u{1F532}', man: '\u{1F95C}', bs: '\u{1F6A2}', mm: '\u{1F3B4}', rps: '\u270A\u270B', hl: '\u2195\uFE0F', hm: '\u{1F524}', ws: '\u{1F500}', rd: '\u26A1', bj: '\u2660\uFE0F\u2665\uFE0F' };
  const CH_GLYPH = { k: '\u265A', q: '\u265B', r: '\u265C', b: '\u265D', n: '\u265E', p: '\u265F' };
  let mgSolo = false; const LOC = {}; // solo "vs computer" games live only on this device
  const mgView = () => mgSolo ? { ph: 'lobby', mg: LOC } : view;
  const soloRefresh = () => { mgRender(mgView()); mgCpuTick(LOC, soloRefresh); };
  function mgSend(a) {
    if (mgSolo) { if (mgApply(LOC, myId, a)) soloRefresh(); }
    else if (mode === 'host') { if (hostMg(myId, a)) broadcast(); }
    else presence({ mg: { k: rid(6), ...a } });
  }
  function mgCellHTML(g, st, i, sel, targets) {
    const x = st.b[i], last = (st.lm || []).includes(i), win = (st.wl || []).includes(i), tgt = targets.includes(i);
    let inner = '';
    if (g === 'ttt') inner = x === '.' ? '' : `<b class="${x === 'X' ? 'mx' : 'mo'}">${x}</b>`;
    else if (g === 'c4') inner = x === '.' ? '' : `<i class="disc ${x === 'R' ? 'red' : 'yel'}"></i>`;
    else if (g === 'ck') inner = x === '.' ? '' : `<i class="disc ${x.toLowerCase() === 'r' ? 'red' : 'blk'}">${x === x.toUpperCase() ? '\u2605' : ''}</i>`;
    else inner = x === '.' ? '' : `<b class="${x === x.toUpperCase() ? 'pw' : 'pb'}">${CH_GLYPH[x.toLowerCase()]}</b>`;
    const dark = (g === 'ck' || g === 'ch') && ((i >> 3) + (i & 7)) % 2 ? ' dk' : '';
    return `<button type="button" class="mc${dark}${last ? ' last' : ''}${win ? ' win' : ''}${sel === i ? ' sel' : ''}${tgt ? ' tgt' : ''}" data-a="mgc" data-i="${i}">${inner}</button>`;
  }
  function mgHTML(s) {
    const G = s.mg || {}, nmOf = (st, i) => esc(st?.nm?.[i] || '');
    const tiles = MG_KEYS.map(g => {
      const st = G[g], p = st?.p || ['', ''], mine = p.indexOf(myId), n = p.filter(Boolean).length;
      const status = !n ? 'Tap to play' : n === 1 ? (mine >= 0 ? 'Waiting for someone\u2026' : `${nmOf(st, p[0] ? 0 : 1)} is waiting. Tap to join!`) : `${nmOf(st, 0)} vs ${nmOf(st, 1)}${st.w != null ? ' (done)' : ''}`;
      return `<button type="button" class="mgt${me.mgOpen === g ? ' on' : ''}" data-a="mgopen" data-g="${g}"><span class="mgic">${MG_ICON[g]}</span><b>${MG[g].name}</b><small>${status}</small></button>`;
    }).filter(() => !s.cas?.on).join('') + (() => { const n = (G.cr?.p || []).length; return `<button type="button" class="mgt${me.mgOpen === 'cr' ? ' on' : ''}" data-a="mgopen" data-g="cr"><span class="mgic">${MG_ICON.cr}</span><b>Craps</b><small>${G.cr?.p?.includes(myId) ? 'You\u2019re at the table' : n ? n + ' at the table. Tap to join!' : 'Tap to play'}</small></button>`; })() + (() => { const n = (G.rl?.p || []).length; return `<button type="button" class="mgt${me.mgOpen === 'rl' ? ' on' : ''}" data-a="mgopen" data-g="rl"><span class="mgic">${MG_ICON.rl}</span><b>Roulette</b><small>${G.rl?.p?.includes(myId) ? 'You\u2019re at the table' : n ? n + ' at the table. Tap to join!' : 'Tap to play'}</small></button>`; })() + (() => { const n = (G.bj?.p || []).filter(x => !isCpu(x)).length; return `<button type="button" class="mgt${me.mgOpen === 'bj' ? ' on' : ''}" data-a="mgopen" data-g="bj"><span class="mgic">${MG_ICON.bj}</span><b>Blackjack</b><small>${G.bj?.p?.includes(myId) ? 'You\u2019re at the table' : n ? n + ' at the table. Tap to sit!' : 'Tap to sit'}</small></button>`; })();
    let panel = '';
    const g = me.mgOpen;
    const bjRq = mode === 'host' && !mgSolo && g !== 'bj' ? (G.bj?.rq || []).filter(r => G.bj.p.includes(r[0])) : [];
    const crRq = mode === 'host' && !mgSolo && g !== 'cr' ? (G.cr?.rq || []).filter(r => G.cr.p.includes(r[0])) : [];
    const rlRq = mode === 'host' && !mgSolo && g !== 'rl' ? (G.rl?.rq || []).filter(r => G.rl.p.includes(r[0])) : [];
    if (rlRq.length) panel += `<div class="bjapprove"><b>\u{1F3A1} Roulette buy-in requests</b>${rlRq.map(([id, v]) => `<div class="mrow"><span>${esc(G.rl.nm[G.rl.p.indexOf(id)])} wants <b>${fmtC(v)}</b> chips</span><button type="button" data-a="mgrl" data-x="ok" data-o="${esc(id)}">Approve</button><button type="button" class="ghost" data-a="mgrl" data-x="deny" data-o="${esc(id)}">No</button></div>`).join('')}</div>`;
    if (crRq.length) panel += `<div class="bjapprove"><b>\u{1F3B2} Craps buy-in requests</b>${crRq.map(([id, v]) => `<div class="mrow"><span>${esc(G.cr.nm[G.cr.p.indexOf(id)])} wants <b>${fmtC(v)}</b> chips</span><button type="button" data-a="mgcr" data-x="ok" data-o="${esc(id)}">Approve</button><button type="button" class="ghost" data-a="mgcr" data-x="deny" data-o="${esc(id)}">No</button></div>`).join('')}</div>`;
    if (bjRq.length) panel += `<div class="bjapprove"><b>\u{1F0CF} Blackjack buy-in requests</b>${bjRq.map(([id, v]) => `<div class="mrow"><span>${esc(G.bj.nm[G.bj.p.indexOf(id)])} wants <b>${fmtC(v)}</b> chips</span><button type="button" data-a="mgbj" data-x="ok" data-o="${esc(id)}">Approve</button><button type="button" class="ghost" data-a="mgbj" data-x="deny" data-o="${esc(id)}">No</button></div>`).join('')}</div>`;
    if (g === 'bj') panel += bjHTML(G.bj);
    else if (g === 'cr') panel += crHTML(G.cr);
    else if (g === 'rl') panel += rlHTML(G.rl);
    else if (g && MG[g]) {
      const st = G[g] || { p: ['', ''], nm: ['', ''], ...MG[g].init(), t: 0, n: 0 }, seat = st.p.indexOf(myId), full = st.p[0] && st.p[1];
      if (me.mgN !== g + st.n) { me.mgN = g + st.n; me.mgSel = null; }
      const myTurn = full && st.w == null && (MG[g].simul ? seat >= 0 : seat === st.t);
      let sel = me.mgSel, targets = [];
      if (myTurn && g === 'ck' && st.j >= 0) sel = st.j;
      if (myTurn && sel != null && (g === 'ck' || g === 'ch')) targets = MG[g].legal(st, st.t).filter(m => m[0] === sel).map(m => m[1]);
      const marks = MG[g].marks, who = i => st.p[i] ? `${nmOf(st, i)}${st.p[i] === myId ? ' (you)' : ''}` : '<span class="muted">empty seat</span>';
      const elsewhere = [...MG_KEYS, 'bj', 'cr', 'rl'].find(o => o !== g && G[o]?.p?.includes(myId)), rs = st.rs || [0, 0], other = seat >= 0 ? 1 - seat : -1;
      const status = !full ? (seat >= 0 ? (st.lft && st.n > 0 && st.w == null ? 'Your opponent left. Waiting for someone to take their seat and carry on.' : 'Waiting for an opponent.') : st.n > 0 && st.w == null ? 'A player left. Take the seat to carry on their game!' : 'A seat is free.')
        : st.w === 'd' ? 'It\u2019s a draw!' : st.w != null ? (st.p[st.w] === myId ? 'You win! \u{1F389}' : `${nmOf(st, st.w)} wins!`)
        : MG[g].status ? MG[g].status(st, seat) : myTurn ? `Your turn${st.chk ? ' (you\u2019re in check!)' : ''}${g === 'ck' && st.j >= 0 ? '. Keep jumping!' : ''}` : `${nmOf(st, st.t)}\u2019s turn${st.chk ? ' (in check)' : ''}`;
      const size = g === 'ttt' ? 9 : g === 'c4' ? 42 : 64, flip = (g === 'ck' || g === 'ch') && seat === 1;
      const order = Array.from({ length: size }, (_, i) => flip ? size - 1 - i : i);
      panel += `<div class="mgp"><div class="mgh"><b>${MG[g].name}</b><span class="muted">${marks[0]}: ${who(0)} \u00B7 ${marks[1]}: ${who(1)}</span></div>
<p class="center mgs${myTurn ? ' go' : ''}">${status}</p>
${seat >= 0 && !full && !mgSolo ? `<div class="mgcpu"><p class="center" style="margin:4px 0"><b>\u{1F916} Play the computer now:</b></p><div class="pu">${Object.entries(CPU_LV).map(([k, v]) => `<button type="button" data-a="mgcpu" data-lv="${k}">${v}</button>`).join('')}</div><p class="center muted" style="margin:4px 0 8px">Or wait here for a friend to tap this game.</p></div>` : ''}
${MG[g].view ? MG[g].view({ ...st, nm: st.nm || ['', ''] }, seat, myTurn) : `<div class="mgb ${g}">${order.map(i => mgCellHTML(g, st, i, sel, targets)).join('')}</div>`}
<div class="pu">${seat < 0 && st.p.includes('') ? `<button type="button" data-a="mgsit">${elsewhere ? 'Switch to this game' : 'Take the seat'}</button>` : ''}${seat >= 0 && full && st.w != null ? `<button type="button" data-a="mgre">${mgSolo ? 'Play again' : rs[seat] ? 'Waiting for ' + nmOf(st, other) + '\u2026 (tap to cancel)' : rs[other] ? nmOf(st, other) + ' wants a rematch! Tap to play again' : 'Rematch'}</button>` : ''}${seat >= 0 && full && st.w == null && st.n > 0 ? `<button type="button" class="ghost" data-a="mgrs">${rs[seat] ? 'Reset asked. Waiting for ' + nmOf(st, other) + ' (tap to cancel)' : rs[other] ? nmOf(st, other) + ' wants to reset. Tap to agree' : 'Reset board'}</button>` : ''}${seat >= 0 && !mgSolo ? '<button type="button" class="ghost" data-a="mgup">Leave this game</button>' : ''}${mgSolo && seat >= 0 && st.w == null && st.n > 0 ? '<button type="button" class="ghost" data-a="mgrs">Start over</button>' : ''}<button type="button" class="ghost" data-a="mgclose">Close</button></div>
${me.mgWarn ? `<p class="center mgwarn">${esc(me.mgWarn)}</p>` : ''}
${seat < 0 && full ? '<p class="center muted">You\u2019re watching.</p>' : ''}</div>`;
      if (st.w != null && me.mgW !== g + st.n) { me.mgW = g + st.n; sfx(st.w !== 'd' && st.p[st.w] === myId ? 'win' : 'reveal'); }
    }
    if (mgSolo) { const lv = me.cpuLv || store.get('cpulv') || 'm'; return `<p class="muted">Pick how good the computer is, then tap a game.</p><div class="pu lvl">${Object.entries(CPU_LV).map(([k, v]) => `<button type="button" class="${k === lv ? '' : 'ghost'}" data-a="mglv" data-lv="${k}">${v}</button>`).join('')}</div><div class="mgts">${tiles}</div>${panel}`; }
    return s.cas?.on ? `<h3>\u{1F3B0} Casino tables</h3><p class="muted">Casino night is on: Blackjack, Craps and Roulette all use your tournament chips. Tap a table to sit down.</p><div class="mgts">${tiles}</div>${panel}`
      : `<h3>Mini games while you wait</h3><p class="muted">Tap a game to play a friend in the room or the computer. If two people are already playing, you can watch.</p><div class="mgts">${tiles}</div>${panel}`;
  }
  /* the Speakeasy, player side */
  function spkBoardHTML(g, M, seat, sel, playable) {
    if (MG[g].view) { const h = MG[g].view({ ...M, nm: M.nm || ['', ''] }, playable ? seat : -1, playable && M.w == null && (MG[g].simul || seat === M.t)); return playable ? h.replace(/data-a="mgm"/g, 'data-a="spkm"').replace('data-f="mgws"', 'data-f="spkws"') : h.replace(/data-a="mgm"[^>]*/g, 'disabled').replace(/<form data-f="mgws"[\s\S]*?<\/form>/, ''); }
    const myTurn = playable && M.w == null && seat === M.t;
    let targets = [], s2 = sel;
    if (myTurn && g === 'ck' && M.j >= 0) s2 = M.j;
    if (myTurn && s2 != null && (g === 'ck' || g === 'ch')) targets = MG[g].legal(M, M.t).filter(m => m[0] === s2).map(m => m[1]);
    const size = g === 'ttt' ? 9 : g === 'c4' ? 42 : 64, flip = (g === 'ck' || g === 'ch') && seat === 1;
    return `<div class="mgb ${g}">${Array.from({ length: size }, (_, i) => flip ? size - 1 - i : i).map(i => mgCellHTML(g, M, i, s2, targets).replace('data-a="mgc"', playable ? 'data-a="spkc"' : 'data-a="spkx"')).join('')}</div>`;
  }
  function spkHTML(s) {
    const T = s.tn, g = T.g, ms = T.m || [], marks = MG[g].marks;
    const mine = ms.findIndex(m => (m.p || []).includes(myId)), M = ms[mine];
    const wi = me.spkWatch != null && ms[me.spkWatch] && !ms[me.spkWatch].bye ? me.spkWatch : -1;
    let main = '';
    if (T.ch) main = `<div class="spkch"><div class="tro">\u{1F3C6}</div><h2>${esc(T.ch)}</h2><p>is the champion of the Speakeasy!</p></div>`;
    else if (M && M.bye) main = `<p class="center big">You have a bye this round. Sit back and enjoy a drink \u{1F378}</p>`;
    else if (M) {
      const seat = M.p.indexOf(myId), nm = i => esc(M.nm[i] || ''), myTurn = M.w == null && (MG[g].simul || seat === M.t);
      if (me.spkN !== T.r + ':' + mine + ':' + M.n) { me.spkN = T.r + ':' + mine + ':' + M.n; me.spkSel = null; }
      const st = M.w === 'd' ? 'Draw! Replaying with sides swapped\u2026' : M.w === 0 || M.w === 1 ? (M.p[M.w] === myId ? `You win${M.ff ? ' (your opponent left)' : ''}! On to the next round \u{1F389}` : `${nm(M.w)} wins. You\u2019re out, but stick around and watch!`) : MG[g].status ? MG[g].status(M, seat) : myTurn ? `Your move${M.chk ? ' (check!)' : ''}${g === 'ck' && M.j >= 0 ? '. Keep jumping!' : ''}` : `${nm(M.t)} is thinking\u2026`;
      main = `<div class="spkm"><div class="mgh"><b>Your match</b><span>${marks[0]}: ${nm(0)} \u00B7 ${marks[1]}: ${nm(1)}</span>${M.dr ? `<small class="muted">Replay #${M.dr + 1} after a draw</small>` : ''}</div><p class="center mgs${myTurn ? ' go' : ''}">${st}</p>${spkBoardHTML(g, M, seat, me.spkSel, true)}</div>`;
    } else main = `<p class="center">You\u2019re watching. Tap a match below to follow it.</p>`;
    let watch = '';
    if (wi >= 0 && wi !== mine) { const W = ms[wi]; watch = `<div class="spkm"><div class="mgh"><b>Watching</b><span>${esc(W.nm[0])} vs ${esc(W.nm[1])}</span></div>${spkBoardHTML(g, W, 0, null, false)}<div class="pu"><button type="button" class="ghost" data-a="spkw" data-i="-1">Stop watching</button></div></div>`; }
    const live = ms.map((m, i) => m.bye || i === mine ? '' : `<button type="button" class="spkl${i === wi ? ' on' : ''}" data-a="spkw" data-i="${i}">${esc(m.nm[0])} vs ${esc(m.nm[1])}<small>${m.w === 0 || m.w === 1 ? esc(m.nm[m.w]) + ' won' : m.w === 'd' ? 'draw, replaying' : esc(m.nm[m.t]) + '\u2019s move'}</small></button>`).join('');
    const rname = (k, n) => n - k === 1 ? 'Final' : n - k === 2 ? 'Semifinals' : 'Round ' + (k + 1);
    const totalRounds = Math.max(T.rs.length, Math.ceil(Math.log2(Math.max(2, (T.rs[0] || []).reduce((a, m) => a + (m[3] ? 1 : 2), 0)))));
    const bracket = `<div class="spkbr">${T.rs.map((ms2, k) => `<div class="col"><h4>${rname(k, totalRounds)}</h4>${ms2.map(m => `<div class="bm">${m[3] ? `<span class="w">${esc(m[0])}</span><span class="muted">bye</span>` : `<span class="${m[2] === 0 ? 'w' : m[2] === 1 ? 'l' : ''}">${esc(m[0])}</span><span class="${m[2] === 1 ? 'w' : m[2] === 0 ? 'l' : ''}">${esc(m[1])}</span>`}</div>`).join('')}</div>`).join('')}${T.ch ? `<div class="col"><h4>Champion</h4><div class="bm"><span class="w">\u{1F3C6} ${esc(T.ch)}</span></div></div>` : ''}</div>`;
    return `<div class="spkh"><small>Welcome to</small><h2>The Speakeasy</h2><p>${MG[g].name} tournament${T.ch ? '' : ` \u00B7 ${rname(T.r - 1, totalRounds)}`}</p></div>${main}${watch}${live ? `<h3 class="spkt">Other tables</h3><div class="spkls">${live}</div>` : ''}<h3 class="spkt">The bracket</h3>${bracket}${mode === 'host' ? '' : '<p class="center muted">The host can take everyone back to trivia at any time.</p>'}`;
  }
  function spkSend(mi, m) { sfx('pick'); if (mode === 'host') { if (hostSpkMove(myId, mi, m)) broadcast(); } else presence({ mg: { k: rid(6), g: view?.tn?.g, a: 'mv', m, tm: mi } }); }
  function spkClick(a, b) {
    const s = view; if (!s || s.ph !== 'spk' || !s.tn) return;
    if (a === 'spkw') { me.spkWatch = +b.dataset.i >= 0 ? +b.dataset.i : null; render(s.raw, s.recv, true); return; }
    if (a !== 'spkc' && a !== 'spkm') return;
    const g = s.tn.g, ms = s.tn.m || [], mi = ms.findIndex(m => (m.p || []).includes(myId)), M = ms[mi];
    if (!M || M.bye || M.w != null || (!MG[g].simul && M.p.indexOf(myId) !== M.t) || s.tn.ch) return;
    const i = +b.dataset.i, send = m => spkSend(mi, m);
    if (a === 'spkm') { send(b.dataset.m); render(s.raw, s.recv, true); return; }
    if (g === 'ttt' || g === 'c4') send(i);
    else {
      const L = MG[g].legal(M, M.t), from = g === 'ck' && M.j >= 0 ? M.j : me.spkSel;
      if (from != null && L.some(m => m[0] === from && m[1] === i)) { me.spkSel = null; send([from, i]); }
      else me.spkSel = L.some(m => m[0] === i) ? i : null;
    }
    render(s.raw, s.recv, true);
  }
  function maxBuilder(act) { // tap chips to build a new max bet (any amount up to 500), then Set
    const m = q4(me.maxAmt || 0);
    return `<small class="muted">Tap chips to build a new max, then tap Set.</small><div class="bjtray">${vChips().map(v => `<button type="button" class="bjchipb" data-a="${act}" data-x="mchip" data-v="${v}"${m + v > BJ_MAXBET ? ' disabled' : ''}>${bjChip(v)}</button>`).join('')}</div><div class="pu"><button type="button" data-a="${act}" data-x="opt" data-o="max" data-v="${m}"${m >= (vChips()[0] === 0.5 ? 0.5 : 1) ? '' : ' disabled'}>Set max to ${fmtC(m)}</button><button type="button" class="ghost" data-a="${act}" data-x="mclr"${m ? '' : ' disabled'}>Clear</button></div>`;
  }
  /* Craps, player side */
  const CR_DIE = ['', '\u2680', '\u2681', '\u2682', '\u2683', '\u2684', '\u2685'], crSeen = new Map();
  // Real-looking dice: two 3D cubes tumble across a felt strip over the screen and land on the numbers rolled, so everyone sees the roll wherever they've scrolled
  const D3_PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const D3_SHOW = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }; // cube rotation (x, y) that turns face N to the front
  const d3Face = n => `<div class="d3f d3f${n}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<i${D3_PIPS[n].includes(k) ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const CR_ROLL_MS = 1500; // how long the dice tumble
  function crDiceFx(d, msg) {
    if (!ui || !d?.[0]) return;
    $('.d3wrap', ui)?.remove();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const w = document.createElement('div'); w.className = 'd3wrap'; w.setAttribute('aria-hidden', 'true');
    w.innerHTML = `<div class="d3felt">${d.map((n, k) => `<div class="d3die d3die${k}"><div class="d3cube">${[1, 2, 3, 4, 5, 6].map(d3Face).join('')}</div></div>`).join('')}<div class="d3tot">${d[0] + d[1]}</div></div>`;
    w.addEventListener('click', () => w.remove());
    ui.appendChild(w);
    const felt = $('.d3felt', w), W = felt.clientWidth, ms = calm ? 1 : CR_ROLL_MS;
    d.forEach((n, k) => {
      const die = $('.d3die' + k, w), cube = $('.d3cube', die), [fx, fy] = D3_SHOW[n];
      const endX = W / 2 - 32 + (k ? 52 : -60), wob = (Math.random() * 30 - 15) | 0;
      const sx = 1080 + 360 * (Math.random() * 2 | 0), sy = 720 + 360 * (Math.random() * 2 | 0), spin = k ? -1 : 1;
      die.animate([
        { transform: `translate(-90px,${-20 + k * 30}px) rotate(0deg)` },
        { transform: `translate(${endX * .45}px,${k ? 34 : 6}px) rotate(${spin * 200}deg)`, offset: .35 },
        { transform: `translate(${endX * .75}px,${k ? 6 : 30}px) rotate(${spin * 300}deg)`, offset: .6 },
        { transform: `translate(${endX * .93}px,${k ? 22 : 14}px) rotate(${spin * 340 + wob}deg)`, offset: .82 },
        { transform: `translate(${endX}px,18px) rotate(${360 * spin + wob}deg)` }
      ], { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      cube.animate([{ transform: 'rotateX(0deg) rotateY(0deg) rotateZ(0deg)' }, { transform: `rotateX(${fx + sx}deg) rotateY(${fy + sy}deg) rotateZ(0deg)` }], { duration: ms, easing: 'cubic-bezier(.15,.6,.25,1)', fill: 'both' });
    });
    setTimeout(() => { $('.d3tot', w)?.classList.add('on'); sfx('pick'); }, ms);
    setTimeout(() => { w.classList.add('out'); setTimeout(() => w.remove(), 400); }, ms + 1300);
  }
  function chipFx(amt, fromSel) {
    const st = $('#tt-mystack', ui), tb = $(fromSel, ui); if (!st || !tb || !amt) return;
    const win = amt > 0, A = (win ? tb : st).getBoundingClientRect(), Z = (win ? st : tb).getBoundingClientRect(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const v = Math.abs(amt), n = calm ? 0 : Math.min(8, 3 + Math.floor(Math.log2(1 + v)));
    const vals = [100, 50, 25, 10, 5, 1].filter(c => c <= Math.max(1, v));
    if (!win) { st.classList.remove('pop', 'lose'); void st.offsetWidth; st.classList.add('lose'); }
    for (let k = 0; k < n; k++) {
      const c = document.createElement('div'); c.className = 'crfly'; c.innerHTML = bjChip(vals[k % vals.length], true);
      const x0 = A.left + A.width / 2 - 14 + (Math.random() * 40 - 20), y0 = A.top + A.height / 2 - 14; c.style.left = x0 + 'px'; c.style.top = y0 + 'px'; ui.appendChild(c);
      const dx = Z.left + Z.width / 2 - 14 - x0 + (win ? 0 : Math.random() * 60 - 30), dy = Z.top + Z.height / 2 - 14 - y0;
      const an = c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx / 2}px,${dy / 2 - 60}px) scale(1.15)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(${win ? .8 : .5})`, opacity: win ? .9 : 0 }], { duration: 700, delay: k * 80, easing: 'ease-in', fill: 'both' });
      an.onfinish = () => c.remove();
    }
    setTimeout(() => {
      const s = $('#tt-mystack', ui); if (!s) return;
      if (win) { s.classList.remove('pop', 'lose'); void s.offsetWidth; s.classList.add('pop'); }
      const f = document.createElement('span'); f.className = 'crplus' + (win ? '' : ' minus'); f.textContent = (win ? '+' : '\u2212') + fmtC(v); s.appendChild(f); setTimeout(() => f.remove(), 1400);
      if (win) sfx('win');
    }, calm ? 0 : win ? 700 + n * 80 : 150);
  }
  function crHTML(st) {
    st = st || crFresh();
    const O = crOpt(st), i = st.p.indexOf(myId), house = i >= 0 && st.hid === myId, boss = mgSolo || mode === 'host', b = i >= 0 ? st.b[i] || crBets() : crBets();
    const chip = me.crChip && vChips().includes(me.crChip) ? me.crChip : 5, take = !!me.crTake;
    if (!crSeen.has(st.rn)) { crSeen.set(st.rn, Date.now()); const j = st.p.indexOf(myId), first = crSeen.size === 1; if (st.rn && !first) setTimeout(() => crDiceFx(st.d), 0); if (st.rn && !first && j >= 0 && st.hid !== myId && st.r[j]) setTimeout(() => chipFx(st.r[j], '.d3felt') || 0, CR_ROLL_MS + 300); } const fresh = st.rn && Date.now() - crSeen.get(st.rn) < 900 ? ' roll' : '';
    const tot = k => st.b.reduce((s, x) => s + (x?.[k] || 0), 0);
    const can = k => i >= 0 && !house && (take ? b[k] && crCanTake(st, k) : crCanBet(st, k, b) && chip <= st.c[i] && (b[k] || 0) + chip <= crCap(st, k, b));
    const others = k => { const o = tot(k) - (b[k] || 0); return o > 0 ? `<em>others ${fmtC(o)}</em>` : ''; };
    const area = (k, label, sub, cls) => { const off = !crCanBet(st, k, b) && !b[k];
      return `<button type="button" class="crarea ${k}${cls ? ' ' + cls : ''}${off ? ' off' : ''}" data-a="mgcr" data-x="${take ? 'take' : 'bet'}" data-o="${k}"${can(k) ? '' : ' disabled'}><b>${label}</b><small>${sub}</small><span class="crb">${b[k] ? bjStack(b[k]) : ''}</span>${others(k)}</button>`; };
    // a small spot that only shows when it can be used: odds behind a flat bet, or chips that moved to a number
    const spot = (k, label, show) => show || b[k] ? `<button type="button" class="crspot ${k[0]}" data-a="mgcr" data-x="${take ? 'take' : 'bet'}" data-o="${k}"${can(k) ? '' : ' disabled'}>${label}${b[k] ? ` <b>${fmtC(b[k])}</b>` : ''}${!take && crCanBet(st, k, b) ? ` <small>max ${fmtC(crCap(st, k, b))}</small>` : ''}</button>` : '';
    const mine = (k, label) => b[k] ? `<span class="crmine">${label} <b>${fmtC(b[k])}</b></span>` : '';
    const puck = [4, 5, 6, 8, 9, 10].map(n => `<span class="crnum${st.pt === n ? ' on' : ''}">${n}${st.pt === n ? '<i>ON</i>' : ''}</span>`).join('');
    const dice = st.rn ? `<div class="crdice${fresh}"><span>${CR_DIE[st.d[0]]}</span><span>${CR_DIE[st.d[1]]}</span><b>${st.d[0] + st.d[1]}</b></div>` : '<div class="crdice"><span>\u2680</span><span>\u2685</span></div>';
    const shName = st.sh ? st.nm[st.p.indexOf(st.sh)] : '';
    const hj = st.p.indexOf(st.hid), houseName = st.hid ? `${esc(st.nm[hj])}${house ? ' (you)' : ''} <small>\u00B7 ${fmtC(st.c[hj])} chips</small>` : 'Computer';
    const people = st.p.map((id, j) => `<div class="crp${id === st.sh ? ' sh' : ''}${id === st.hid ? ' hs' : ''}${id === myId ? ' me' : ''}"><b>${id === st.sh ? '\u{1F3B2} ' : id === st.hid ? '\u{1F3A9} ' : ''}${esc(st.nm[j])}${id === myId && !mgSolo ? ' (you)' : ''}</b><span>${fmtC(st.c[j])} chips</span>${st.rn && st.r[j] ? `<em class="${st.r[j] > 0 ? 'good' : 'bad'}">${st.r[j] > 0 ? '+' : ''}${fmtC(st.r[j])}</em>` : ''}</div>`).join('');
    let ctl = '';
    if (i < 0) ctl = '<div class="pu"><button type="button" data-a="mgcr" data-x="sit">Sit at the table</button></div>';
    else {
      const L = st.lb?.[myId], reb = !take && L && CR_AREAS.some(k => L[k] && crCanBet(st, k, b) && (b[k] || 0) < Math.min(L[k], crCap(st, k, b))), any = CR_AREAS.some(k => b[k] && crCanTake(st, k));
      if (!house) ctl += `<p class="center">${take ? '\u270B Tap the bet you want to remove.' : `Pick a chip, then tap a bet on the table <small class="muted">(max ${fmtC(O.max)} per bet)</small>`}</p><div class="crstack" id="tt-mystack">\u{1FA99} <b>${fmtC(st.c[i])}</b> chips</div><div class="bjtray">${vChips().map(v => `<button type="button" class="bjchipb${v === chip && !take ? ' pick' : ''}" data-a="mgcr" data-x="chip" data-v="${v}"${v > st.c[i] ? ' disabled' : ''} aria-label="Use ${v} chips">${bjChip(v)}</button>`).join('')}</div><div class="pu">${reb ? '<button type="button" class="rebet" data-a="mgcr" data-x="rebet">\u21BA Rebet</button>' : ''}<button type="button" class="${take ? 'on' : 'ghost'}" data-a="mgcr" data-x="takemode"${any || take ? '' : ' disabled'}>${take ? 'Done removing' : '\u270B Remove a bet'}</button></div>`;
      else ctl += '<p class="center">You\u2019re the house: you collect the losing bets and pay the winners.</p>';
      ctl += st.sh === myId ? `<div class="pu"><button type="button" class="crroll" data-a="mgcr" data-x="roll">\u{1F3B2} Roll the dice</button></div>` : `<p class="center muted">${shName ? `${esc(shName)} is the shooter.` : ''}${boss && st.sh && st.sh !== myId ? '' : ''}</p>${boss && st.sh && st.sh !== myId && !mgSolo ? '<div class="pu"><button type="button" class="ghost" data-a="mgcr" data-x="roll">Roll for them</button></div>' : ''}`;
    }
    const rq = st.rq || [], myRq = rq.find(r => r[0] === myId), amt = Math.min(BJ_MAXBUY, me.crBuyAmt || 0), broke = i >= 0 && !house && st.c[i] <= 0 && !CR_AREAS.some(k => b[k]);
    const buy = i < 0 || house ? '' : myRq ? `<div class="bjbuy"><span>\u23F3 Waiting for the host to OK <b>${fmtC(myRq[1])}</b> more chips\u2026</span><button type="button" class="ghost" data-a="mgcr" data-x="nobuy">Cancel</button></div>`
      : !(me.crBuy || broke) ? `<button type="button" class="ghost bjtoggle" data-a="mgcr" data-x="buyopen">\u2795 Buy in for more chips</button>`
      : `<div class="bjbuy col"><b>${broke ? '\u{1F4B8} Out of chips! Buy in' : '\u2795 Buy in for more chips'}</b><small class="muted">Tap chips to add them up.</small><div class="bjtray">${vChips().map(v => `<button type="button" class="bjchipb" data-a="mgcr" data-x="bchip" data-v="${v}"${amt + v > BJ_MAXBUY ? ' disabled' : ''}>${bjChip(v)}</button>`).join('')}</div><p class="bjbuyamt">Buy-in: <b>${fmtC(amt)}</b> chips</p><div class="pu"><button type="button" data-a="mgcr" data-x="buy" data-v="${amt}"${amt ? '' : ' disabled'}>${boss ? `Buy ${amt ? fmtC(amt) : ''} chips` : `Ask the host for ${amt ? fmtC(amt) : ''} chips`}</button><button type="button" class="ghost" data-a="mgcr" data-x="bclr"${amt ? '' : ' disabled'}>Clear</button>${broke ? '' : '<button type="button" class="ghost" data-a="mgcr" data-x="buyopen">Close</button>'}</div></div>`;
    const approve = boss && !mgSolo && rq.length ? `<div class="bjapprove"><b>Buy-in requests</b>${rq.map(([id, v]) => { const j = st.p.indexOf(id); return j < 0 ? '' : `<div class="mrow"><span>${esc(st.nm[j])} wants <b>${fmtC(v)}</b> chips</span><button type="button" data-a="mgcr" data-x="ok" data-o="${esc(id)}">Approve</button><button type="button" class="ghost" data-a="mgcr" data-x="deny" data-o="${esc(id)}">No</button></div>`; }).join('')}</div>` : '';
    const opts = !boss ? '' : !me.crSet ? `<button type="button" class="ghost bjtoggle" data-a="mgcr" data-x="setopen">\u2699\uFE0F Table settings</button>` : `<div class="bjopts"><b>\u2699\uFE0F Table settings</b><p>Who is the house?</p><div class="pu">${[['cpu', 'Computer'], ...st.p.map((id, j) => [id, st.nm[j] + (id === myId ? ' (me)' : '')])].map(([id, n]) => `<button type="button" class="${(id === 'cpu' ? !st.hid : st.hid === id) ? 'on' : 'ghost'}" data-a="mgcr" data-x="house" data-o="${esc(id)}"${st.pt ? ' disabled' : ''}>${esc(n)}</button>`).join('')}</div><small class="muted">${st.pt ? 'You can change the house after this point is decided.' : 'The house only changes when you pick someone.'}</small><p>Max bet per spot: <b>${fmtC(O.max)}</b></p>${maxBuilder('mgcr')}<div class="pu"><button type="button" class="ghost" data-a="mgcr" data-x="setopen">Close settings</button></div></div>`;
    return `<div class="mgp bjwrap crwrap"><div class="mgh"><b>\u{1F3B2} Craps</b><span class="muted">House: ${houseName}</span></div>
${approve}${st.msg ? `<p class="center bjmsg"><b>${esc(st.msg)}</b></p>` : ''}
<div class="crtable vegas"><div class="crtop">${dice}<div class="crpt">${st.pt ? `<span class="crpuck">ON</span> Point is <b>${st.pt}</b>` : '<span class="crpuck off">OFF</span> Come-out roll'}</div></div>
${st.hist?.length ? `<div class="crhist">Last rolls: ${st.hist.map(t => `<span${t === 7 ? ' class="s7"' : ''}>${t}</span>`).join('')}</div>` : ''}
<div class="crlay"><div class="crmain">
<div class="crbox">${CR_NUMS.map(n => `<div class="crcol${st.pt === n ? ' pton' : ''}">${st.pt === n ? '<span class="crpuck">ON</span>' : ''}<div class="crdcz">${mine('d' + n, 'DC')}${spot('l' + n, 'Lay', !!b['d' + n])}${tot('d' + n) - (b['d' + n] || 0) > 0 ? '<i class="crdot"></i>' : ''}</div>${area('p' + n, n === 6 ? 'SIX' : n === 9 ? 'NINE' : String(n), 'Place ' + CR_PLACE[n].join(' to '), 'num')}<div class="crcoz">${mine('c' + n, 'Come')}${spot('o' + n, 'Odds', !!b['c' + n])}${tot('c' + n) - (b['c' + n] || 0) > 0 ? '<i class="crdot"></i>' : ''}</div></div>`).join('')}</div>
<div class="crrow come">${area('dc', 'Don\u2019t Come Bar', '<span class="dice12">\u2685\u2685</span> 12 push', 'dcbar')}${area('co', 'Come', 'like a new Pass Line bet \u00B7 1 to 1', 'comeb')}</div>
${area('fi', 'Field', '<span class="fnums"><i>2</i> 3 \u00B7 4 \u00B7 9 \u00B7 10 \u00B7 11 <i>12</i></span><span class="fdbl">2 and 12 pay double</span>', 'field')}
<div class="crrow big">${area('b6', 'Big 6', '1 to 1', 'bign')}${area('b8', 'Big 8', '1 to 1', 'bign')}<div class="crdpz">${area('dp', 'Don\u2019t Pass Bar', '<span class="dice12">\u2685\u2685</span> 12 is a push', 'dpbar')}${spot('do', 'Lay odds', st.pt && b.dp > 0)}</div></div>
${area('pa', 'Pass Line', 'pays 1 to 1', 'pass')}${spot('po', 'Pass Line odds', st.pt && b.pa > 0)}
</div><div class="crprops"><div class="crph">Center bets</div>
${area('a7', 'Seven', '4 to 1', 'pr s7')}
<div class="crg2">${area('h6', 'Hard 6', '<span class="crdd">\u2682\u2682</span> 9 to 1', 'pr')}${area('h10', 'Hard 10', '<span class="crdd">\u2684\u2684</span> 7 to 1', 'pr')}${area('h8', 'Hard 8', '<span class="crdd">\u2683\u2683</span> 9 to 1', 'pr')}${area('h4', 'Hard 4', '<span class="crdd">\u2681\u2681</span> 7 to 1', 'pr')}</div>
<div class="crg4">${area('x3', 'Three', '<span class="crdd">\u2680\u2681</span> 15 to 1', 'pr')}${area('x2', 'Aces', '<span class="crdd">\u2680\u2680</span> 30 to 1', 'pr')}${area('x12', 'Twelve', '<span class="crdd">\u2685\u2685</span> 30 to 1', 'pr')}${area('x11', 'Yo 11', '<span class="crdd">\u2684\u2685</span> 15 to 1', 'pr')}</div>
${area('ac', 'Any Craps', '2, 3 or 12 \u00B7 7 to 1', 'pr s7')}
<div class="crg2">${area('ce', 'C & E', 'craps 3 to 1 \u00B7 11 pays 7 to 1', 'pr')}${area('hn', 'Horn', '2, 3, 11, 12 \u00B7 split 4 ways', 'pr')}</div>
<p class="crnote">Hardways stay up until a 7 or the easy way, and are off on the come-out roll. The rest are one roll.</p></div></div></div>
<!--dock--><div class="crctl">${ctl}</div><!--/dock--><div class="crpeople">${people}</div>${buy}${opts}
<div class="pu">${i >= 0 ? '<button type="button" class="ghost" data-a="mgcr" data-x="up">Leave the table</button>' : ''}<button type="button" class="ghost" data-a="mgclose">Close</button></div>
<details class="crhow"><summary>How to play</summary><p><b>Come-out roll:</b> 7 or 11 wins on the Pass Line, 2, 3 or 12 is craps (Don\u2019t Pass wins on 2 or 3; 12 is a push). Any other number becomes the point.</p><p><b>Point:</b> roll the point again and Pass wins; roll a 7 first (seven out) and Don\u2019t Pass wins, and the dice move to the next shooter.</p><p><b>Odds:</b> once there's a point, tap <b>Pass Line odds</b> (or <b>Lay odds</b> on Don\u2019t Pass) to back your bet. Odds pay true odds: 2 to 1 on 4 and 10, 3 to 2 on 5 and 9, 6 to 5 on 6 and 8 (lay odds pay the other way round). You can take 3x odds on 4 and 10, 4x on 5 and 9, and 5x on 6 and 8; lay up to 6x.</p><p><b>Come / Don\u2019t Come:</b> work like Pass and Don\u2019t Pass, but you make them after the point is set. The next roll moves your chips to that number, where you can add odds. Come odds are off on the come-out roll.</p><p><b>Place</b> bets win every time their number rolls, until a 7. <b>Big 6 / Big 8</b> pay even money. <b>Field</b> and the <b>center bets</b> are settled on the very next roll, except the hardways.</p></details>
<p class="center muted" style="font-size:13px">Play chips only, no real money.</p></div>`;
  }
  function crClick(a, b, s) {
    const st = s.mg?.cr, seated = st?.p?.includes(myId);
    const playing = MG_KEYS.find(o => s.mg?.[o]?.p?.includes(myId)), pst = playing && s.mg[playing], live = pst && pst.p[0] && pst.p[1] && pst.w == null;
    if (a === 'mgclose') me.mgOpen = null;
    else if (a === 'mgopen') { me.mgOpen = 'cr'; if (!seated && (mgSolo || !live) && !(s.mg?.bj?.ph === 'play' && s.mg.bj.p.includes(myId))) mgSend({ g: 'cr', a: 'sit' }); sfx('pick'); }
    else if (a === 'mgcr') {
      const x = b.dataset.x;
      if (x === 'sit') mgSend({ g: 'cr', a: 'sit' });
      else if (x === 'up') { if (!(st?.pt && CR_AREAS.some(k => st.b[st.p.indexOf(myId)]?.[k] && !crCanTake(st, k))) || mgWarnTwice('upcr', 'Leave now? Your Pass/Don\u2019t Pass bet stays with the house. Tap again to leave.')) mgSend({ g: 'cr', a: 'up' }); }
      else if (x === 'chip') { me.crChip = +b.dataset.v; me.crTake = false; sfx('pick'); }
      else if (x === 'takemode') me.crTake = !me.crTake;
      else if (x === 'bchip') { me.crBuyAmt = Math.min(BJ_MAXBUY, q4((me.crBuyAmt || 0) + (+b.dataset.v || 0))); sfx('pick'); }
      else if (x === 'bclr') me.crBuyAmt = 0;
      else if (x === 'buyopen') { me.crBuy = !me.crBuy; me.crBuyAmt = 0; }
      else if (x === 'setopen') { me.crSet = !me.crSet; me.maxAmt = 0; }
      else if (x === 'mchip') { me.maxAmt = Math.min(BJ_MAXBET, q4((me.maxAmt || 0) + (+b.dataset.v || 0))); sfx('pick'); }
      else if (x === 'mclr') me.maxAmt = 0;
      else { if (x === 'buy') { me.crBuy = false; me.crBuyAmt = 0; } if (x === 'opt') me.maxAmt = 0; mgSend({ g: 'cr', a: 'cr', x, v: x === 'bet' ? (me.crChip && vChips().includes(me.crChip) ? me.crChip : 5) : +b.dataset.v || 0, ...(b.dataset.o ? { o: b.dataset.o } : {}) }); sfx(x === 'roll' ? 'board' : 'pick'); }
    }
    mgRender(mgView());
    if (a === 'mgopen') mgScroll();
  }
  /* Roulette, player side: the wheel is drawn once per wheel type; a small animator turns it and moves the ball from the time the spin was first seen here */
  const RL_SVG = {}, rlSeen = new Map(), RL_R = { track: 133, pocket: 101, rim: 150 };
  let rlCur = null, rlRaf = 0, rlLast = { rn: -1, landed: false, ticks: 0 };
  function rlWheelSVG(w) {
    if (RL_SVG[w]) return RL_SVG[w];
    const W = w === 'eu' ? RL_EU : RL_US, N = W.length, h = 180 / N, P = (r, a) => { const t = (a - 90) * Math.PI / 180; return [(r * Math.cos(t)).toFixed(2), (r * Math.sin(t)).toFixed(2)]; };
    const wedge = (r1, r2, a1, a2) => { const [x1, y1] = P(r2, a1), [x2, y2] = P(r2, a2), [x3, y3] = P(r1, a2), [x4, y4] = P(r1, a1); return `M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z`; };
    const fill = { r: 'url(#rlR)', k: 'url(#rlK)', g: 'url(#rlG)' };
    let pockets = '', nums = '', frets = '';
    W.forEach((n, k) => {
      const a = k * 360 / N;
      pockets += `<path d="${wedge(92, 122, a - h, a + h)}" fill="${fill[rlCol(n)]}"/>`;
      pockets += `<path d="${wedge(92, 104, a - h, a + h)}" fill="rgba(0,0,0,.28)"/>`; // the pocket floor is a little darker
      const [tx, ty] = P(113, a); nums += `<text x="${tx}" y="${ty}" transform="rotate(${a} ${tx} ${ty})">${n}</text>`;
      const [fx1, fy1] = P(92, a - h), [fx2, fy2] = P(122, a - h); frets += `<line x1="${fx1}" y1="${fy1}" x2="${fx2}" y2="${fy2}"/>`;
    });
    const arms = [0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><rect x="-3.2" y="-46" width="6.4" height="36" rx="3" fill="url(#rlGold)"/><circle cx="0" cy="-47" r="5.5" fill="url(#rlGold)"/></g>`).join('');
    const defl = Array.from({ length: 8 }, (_, k) => { const a = k * 45 + 22.5, [x, y] = P(RL_R.track - 8, a); return `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 -7L4 0L0 7L-4 0Z" fill="url(#rlGold)" stroke="#5c4410" stroke-width=".6"/>`; }).join('');
    return RL_SVG[w] = `<svg class="rlsvg" id="tt-rlw" viewBox="-160 -160 320 320" aria-hidden="true"><defs>
<radialGradient id="rlWood" cx="50%" cy="40%" r="60%"><stop offset="70%" stop-color="#7a4a22"/><stop offset="92%" stop-color="#4a2a10"/><stop offset="100%" stop-color="#2b1606"/></radialGradient>
<radialGradient id="rlTrack" cx="50%" cy="50%" r="50%"><stop offset="78%" stop-color="#2a1a0c"/><stop offset="88%" stop-color="#8a5a2e"/><stop offset="96%" stop-color="#3a2210"/></radialGradient>
<radialGradient id="rlCone" cx="45%" cy="38%" r="65%"><stop offset="0%" stop-color="#d9a35c"/><stop offset="55%" stop-color="#9c6428"/><stop offset="100%" stop-color="#5a3310"/></radialGradient>
<linearGradient id="rlGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff3b0"/><stop offset="45%" stop-color="#d4af37"/><stop offset="100%" stop-color="#7a5a12"/></linearGradient>
<linearGradient id="rlR" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e03131"/><stop offset="100%" stop-color="#9b1010"/></linearGradient>
<linearGradient id="rlK" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2b2b2b"/><stop offset="100%" stop-color="#050505"/></linearGradient>
<linearGradient id="rlG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2f9e44"/><stop offset="100%" stop-color="#0b5d1e"/></linearGradient>
<radialGradient id="rlBall" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff"/><stop offset="60%" stop-color="#e8e8e8"/><stop offset="100%" stop-color="#8a8a8a"/></radialGradient>
<radialGradient id="rlShine" cx="50%" cy="20%" r="70%"><stop offset="0%" stop-color="rgba(255,255,255,.22)"/><stop offset="60%" stop-color="rgba(255,255,255,0)"/></radialGradient>
</defs>
<circle r="${RL_R.rim + 8}" fill="url(#rlWood)"/><circle r="${RL_R.rim}" fill="url(#rlTrack)"/>
<circle r="${RL_R.rim}" fill="none" stroke="#d4af37" stroke-width="1.5" opacity=".7"/><circle r="124" fill="#1a0f05"/>
${defl}
<g id="tt-rlrot"><g class="rlpk">${pockets}</g><g class="rlfret" stroke="url(#rlGold)" stroke-width="1.4">${frets}</g>
<circle r="122" fill="none" stroke="url(#rlGold)" stroke-width="1.6"/><circle r="104" fill="none" stroke="url(#rlGold)" stroke-width="1"/>
<g class="rlnum">${nums}</g>
<circle r="92" fill="url(#rlCone)" stroke="url(#rlGold)" stroke-width="2"/><circle r="70" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="8"/>
${arms}<circle r="13" fill="url(#rlGold)" stroke="#5c4410" stroke-width="1"/><circle r="5" fill="#fff3b0"/></g>
<circle r="${RL_R.rim}" fill="url(#rlShine)" pointer-events="none"/>
<circle id="tt-rlshadow" r="6" fill="rgba(0,0,0,.45)"/><circle id="tt-rlball" r="6" fill="url(#rlBall)"/>
</svg>`;
  }
  const rlRest = rn => (rn * 137.508) % 360; // where the wheel stops after spin rn
  const ease = t => 1 - Math.pow(1 - t, 3);
  function rlPose(st, now) { // the wheel's angle and the ball's angle and radius at this moment
    const W = rlWheel(st), N = W.length, idx = Math.max(0, W.indexOf(st.res || '0')), pa = idx * 360 / N;
    const seen = rlSeen.get(st.rn), t = seen == null ? Infinity : now - seen;
    const A0 = rlRest(st.rn - 1), A1 = rlRest(st.rn), span = ((A1 - A0) % 360 + 360) % 360 + 720;
    if (!st.rn || t >= RL_SPIN) return { w: A1, b: A1 + pa, r: RL_R.pocket, moving: false, landed: true };
    const wa = A0 + span * ease(Math.min(1, t / RL_SPIN));
    if (t >= RL_LAND) return { w: wa, b: wa + pa, r: RL_R.pocket, moving: true, landed: true };
    const wl = A0 + span * ease(RL_LAND / RL_SPIN), land = wl + pa, s = t / RL_LAND;
    const b = land + 360 * 7 * (1 - ease(s)) + 360 * 2 * (1 - s); // the ball runs the other way round and slows down
    let r = RL_R.track;
    if (s > .6) { const q = (s - .6) / .4; r = RL_R.track - (RL_R.track - RL_R.pocket) * Math.min(1, q * 1.25) + 9 * Math.abs(Math.sin(q * Math.PI * 4.5)) * (1 - q) ** 1.5; } // drops off the track, hits the frets and bounces before it settles
    return { w: wa, b, r, moving: true, landed: false, hop: s > .6 };
  }
  function rlDraw() {
    const st = rlCur, rot = $('#tt-rlrot', ui), ball = $('#tt-rlball', ui), sh = $('#tt-rlshadow', ui);
    if (!st || !rot || !ball) { rlRaf = 0; return false; }
    const p = rlPose(st, Date.now()), t = (p.b - 90) * Math.PI / 180;
    rot.setAttribute('transform', `rotate(${p.w.toFixed(2)})`);
    const x = (p.r * Math.cos(t)).toFixed(2), y = (p.r * Math.sin(t)).toFixed(2);
    ball.setAttribute('cx', x); ball.setAttribute('cy', y); sh.setAttribute('cx', (+x + 2).toFixed(2)); sh.setAttribute('cy', (+y + 3).toFixed(2));
    if (rlLast.rn === st.rn && p.hop && !p.landed && Math.random() < .08 && rlLast.ticks < 6) { rlLast.ticks++; sfx('tick'); }
    if (rlLast.rn === st.rn && p.landed && !rlLast.landed && rlSeen.get(st.rn) != null && Date.now() - rlSeen.get(st.rn) < RL_SPIN + 500) { rlLast.landed = true; sfx('pick'); const v = mgView(); if (v) mgRender(v); }
    return p.moving;
  }
  function rlLoop() { if (rlDraw()) rlRaf = requestAnimationFrame(rlLoop); else { rlRaf = 0; } }
  const rlAnimating = st => { const s = rlSeen.get(st?.rn); return s != null && Date.now() - s < RL_SPIN; };
  const rlHidden = st => { const s = rlSeen.get(st?.rn); return s != null && Date.now() - s < RL_LAND; }; // keep the result quiet until the ball drops
  function rlChip(v) { // a bet on the felt: one chip in the colour of its biggest chip, with the amount
    const c = [100, 50, 25, 10, 5, 1, 0.5].find(x => v >= x) || 0.5;
    return `<span class="rlbet bjchip v${c === 0.5 ? '05' : c}"><span>${fmtC(v)}</span></span>`;
  }
  function rlHTML(st) {
    st = st || rlFresh();
    const O = rlOpt(st), i = st.p.indexOf(myId), boss = mgSolo || mode === 'host', b = i >= 0 ? st.b[i] || {} : {}, W = O.w;
    const chip = me.rlChip && vChips().includes(me.rlChip) ? me.rlChip : 5, take = !!me.rlTake, betting = st.ph === 'bet';
    // first look at this spin: animate it if it's still rolling, and bring the wheel into view
    rlCur = st;
    if (st.rn && !rlSeen.has(st.rn)) {
      const spin = st.ph === 'spin'; rlSeen.set(st.rn, spin ? Date.now() : null); rlLast = { rn: st.rn, landed: !spin, ticks: 0 };
      if (spin) { sfx('board'); setTimeout(() => { const el = $('#tt-rlw', ui); if (el) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 170) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 30); }
    }
    // chips fly once the ball has landed and the host has paid out
    if (st.ph === 'bet' && st.rn && i >= 0 && st.r[i] && rlFxDone !== st.rn && rlSeen.get(st.rn) != null) {
      rlFxDone = st.rn; const wait = Math.max(0, rlSeen.get(st.rn) + RL_LAND + 500 - Date.now()), amt = st.r[i];
      setTimeout(() => chipFx(amt, '#tt-rlw'), wait);
    } else if (st.ph === 'bet' && st.rn && rlSeen.get(st.rn) == null) rlFxDone = st.rn;
    if (!rlRaf && rlAnimating(st)) setTimeout(() => { if (!rlRaf) rlRaf = requestAnimationFrame(rlLoop); }, 0);
    const quiet = rlHidden(st), tot = k => st.b.reduce((s, x) => s + (x?.[k] || 0), 0);
    const can = k => i >= 0 && betting && (take ? !!b[k] : chip <= st.c[i] && (b[k] || 0) + chip <= O.max);
    const won = !quiet && st.ph === 'bet' && st.res ? st.res : '';
    const cell = (k, label, cls, style, aria) => `<button type="button" class="rlc ${cls}${won && rlNums(k, W).includes(won) && k[0] === 'n' ? ' win' : ''}" style="${style || ''}" data-a="mgrl" data-x="${take ? 'take' : 'bet'}" data-o="${k}"${can(k) ? '' : ' disabled'} aria-label="Bet ${aria || label}">${k[0] === 'n' ? `<b>${label}</b>` : label}${b[k] ? rlChip(b[k]) : ''}${tot(k) - (b[k] || 0) > 0 ? '<i class="rlo"></i>' : ''}</button>`;
    // where a number sits: across (12 x 3, 3 on top) on a wide screen, down (3 x 12) on a phone
    const pos = n => ({ hc: Math.ceil(n / 3), hr: 3 - (n - 1) % 3, vc: (n - 1) % 3 + 1, vr: Math.ceil(n / 3) });
    const ctr = n => { const p = pos(n); return { hx: (p.hc - .5) / 12 * 100, hy: (p.hr - .5) / 3 * 100, vx: (p.vc - .5) / 3 * 100, vy: (p.vr - .5) / 12 * 100 }; };
    const avg = ns => { const c = ns.map(ctr), m = f => c.reduce((s, x) => s + x[f], 0) / c.length; return { hx: m('hx'), hy: m('hy'), vx: m('vx'), vy: m('vy') }; };
    const hot = (k, p, lbl) => `<button type="button" class="rlh${b[k] ? ' has' : ''}" style="--hx:${p.hx.toFixed(2)};--hy:${p.hy.toFixed(2)};--vx:${p.vx.toFixed(2)};--vy:${p.vy.toFixed(2)}" data-a="mgrl" data-x="${take ? 'take' : 'bet'}" data-o="${k}"${can(k) ? '' : ' disabled'} aria-label="${lbl}" title="${lbl}">${b[k] ? rlChip(b[k]) : ''}${tot(k) - (b[k] || 0) > 0 ? '<i class="rlo"></i>' : ''}</button>`;
    let hots = '';
    for (const k of rlKeys(W)) {
      const ns = rlNums(k, W).map(Number);
      if (/^s\d+_\d+$/.test(k) && !/^s(0|00)_/.test(k)) hots += hot(k, avg(ns), `Split ${ns.join(' and ')} (17 to 1)`);
      else if (k[0] === 'q') hots += hot(k, avg(ns), `Corner ${ns.join(', ')} (8 to 1)`);
      else if (k[0] === 't' && k !== 'tl') { const p = avg(ns); hots += hot(k, { hx: p.hx, hy: 100, vx: 0, vy: p.vy }, `Street ${ns[0]} to ${ns[2]} (11 to 1)`); }
      else if (k[0] === 'l') { const p = avg(ns); hots += hot(k, { hx: p.hx, hy: 100, vx: 0, vy: p.vy }, `Six line ${ns[0]} to ${ns[5]} (5 to 1)`); }
      else if (/^s(0|00)_\d/.test(k)) { const n = +k.split('_')[1], p = ctr(n); hots += hot(k, { hx: 0, hy: p.hy, vx: p.vx, vy: 0 }, `Split ${k.slice(1).replace('_', ' and ')} (17 to 1)`); }
    }
    hots += hot('tl', { hx: 0, hy: 100, vx: 0, vy: 0 }, W === 'eu' ? 'First four 0, 1, 2, 3 (8 to 1)' : 'Top line 0, 00, 1, 2, 3 (6 to 1)');
    const numCells = Array.from({ length: 36 }, (_, k) => { const n = k + 1, p = pos(n); return cell('n' + n, String(n), 'num ' + rlCol(String(n)), `--hc:${p.hc};--hr:${p.hr};--vc:${p.vc};--vr:${p.vr}`, String(n)); }).join('');
    const zeros = (W === 'eu' ? ['0'] : ['00', '0']).map(z => cell('n' + z, z, 'z g')).join('') + (W === 'eu' ? '' : hot('s0_00', { hx: 50, hy: 50, vx: 50, vy: 50 }, 'Split 0 and 00 (17 to 1)'));
    const board = `<div class="rlboard ${W}"><div class="rlzeros">${zeros}</div><div class="rlnums">${numCells}${hots}</div>
<div class="rlcols">${['c3', 'c2', 'c1'].map(k => cell(k, '2 to 1', 'out col')).join('')}</div>
<div class="rldoz">${[['d1', '1st 12'], ['d2', '2nd 12'], ['d3', '3rd 12']].map(([k, l]) => cell(k, l, 'out')).join('')}</div>
<div class="rlout">${[['lo', '1 to 18'], ['ev', 'EVEN'], ['rd', '<i class="rldia r"></i>', 'red'], ['bk', '<i class="rldia k"></i>', 'black'], ['od', 'ODD'], ['hi', '19 to 36']].map(([k, l, ar]) => cell(k, l, 'out', '', ar)).join('')}</div></div>`;
    const hist = (st.hist || []).slice(quiet && st.ph === 'bet' ? 1 : 0).map((n, k) => `<span class="rlhn ${rlCol(n)}${k === 0 ? ' last' : ''}">${n}</span>`).join('');
    const p0 = rlPose(st, Date.now()), tb = (p0.b - 90) * Math.PI / 180;
    const wheel = rlWheelSVG(W).replace('<g id="tt-rlrot">', `<g id="tt-rlrot" transform="rotate(${p0.w.toFixed(2)})">`).replace('<circle id="tt-rlball" r="6"', `<circle id="tt-rlball" r="6" cx="${(p0.r * Math.cos(tb)).toFixed(2)}" cy="${(p0.r * Math.sin(tb)).toFixed(2)}"`).replace('<circle id="tt-rlshadow" r="6"', `<circle id="tt-rlshadow" r="6" cx="${(p0.r * Math.cos(tb) + 2).toFixed(2)}" cy="${(p0.r * Math.sin(tb) + 3).toFixed(2)}"`);
    const mineTot = Object.values(b).reduce((s, v) => s + v, 0), L = st.lb?.[myId];
    const reb = betting && !take && L && Object.keys(L).some(k => (b[k] || 0) < Math.min(L[k], O.max));
    const people = st.p.map((id, j) => `<div class="crp${id === st.sp && st.ph === 'spin' ? ' sh' : ''}${id === myId ? ' me' : ''}"><b>${esc(st.nm[j])}${id === myId && !mgSolo ? ' (you)' : ''}</b><span>${fmtC(st.c[j])} chips</span>${!quiet && st.ph === 'bet' && st.rn && st.r[j] ? `<em class="${st.r[j] > 0 ? 'good' : 'bad'}">${st.r[j] > 0 ? '+' : ''}${fmtC(st.r[j])}</em>` : ''}</div>`).join('');
    let ctl = '';
    if (i < 0) ctl = '<div class="pu"><button type="button" data-a="mgrl" data-x="sit">Sit at the table</button></div>';
    else {
      ctl = `<p class="center">${!betting ? '\u{1F3B1} The ball is rolling\u2026 no more bets!' : take ? '\u270B Tap the bet you want to remove.' : `Pick a chip, then tap the felt. Tap a line between numbers to split them. <small class="muted">(max ${fmtC(O.max)} per spot)</small>`}</p>`;
      ctl += `<div class="rlctl"><div class="crstack" id="tt-mystack">\u{1FA99} <b>${fmtC(st.c[i])}</b> chips${mineTot ? `<small> \u00B7 ${fmtC(mineTot)} on the felt</small>` : ''}</div><div class="bjtray">${vChips().map(v => `<button type="button" class="bjchipb${v === chip && !take ? ' pick' : ''}" data-a="mgrl" data-x="chip" data-v="${v}"${v > st.c[i] || !betting ? ' disabled' : ''} aria-label="Use ${v} chips">${bjChip(v)}</button>`).join('')}</div>`;
      ctl += `<div class="pu">${reb ? '<button type="button" class="rebet" data-a="mgrl" data-x="rebet">\u21BA Rebet</button>' : ''}<button type="button" class="${take ? 'on' : 'ghost'}" data-a="mgrl" data-x="takemode"${(mineTot || take) && betting ? '' : ' disabled'}>${take ? 'Done removing' : '\u270B Remove a bet'}</button>${mineTot && betting && !take ? '<button type="button" class="ghost" data-a="mgrl" data-x="clr">Clear all</button>' : ''}</div>`;
      ctl += betting ? '<div class="pu"><button type="button" class="rlspin" data-a="mgrl" data-x="spin">\u{1F3A1} Spin the wheel</button></div>' : '';
      ctl += '</div>';
    }
    const rq = st.rq || [], myRq = rq.find(r => r[0] === myId), amt = Math.min(BJ_MAXBUY, me.rlBuyAmt || 0), broke = i >= 0 && betting && st.c[i] <= 0 && !mineTot;
    const buy = i < 0 ? '' : myRq ? `<div class="bjbuy"><span>\u23F3 Waiting for the host to OK <b>${fmtC(myRq[1])}</b> more chips\u2026</span><button type="button" class="ghost" data-a="mgrl" data-x="nobuy">Cancel</button></div>`
      : !(me.rlBuy || broke) ? `<button type="button" class="ghost bjtoggle" data-a="mgrl" data-x="buyopen">\u2795 Buy in for more chips</button>`
      : `<div class="bjbuy col"><b>${broke ? '\u{1F4B8} Out of chips! Buy in' : '\u2795 Buy in for more chips'}</b><small class="muted">Tap chips to add them up.</small><div class="bjtray">${vChips().map(v => `<button type="button" class="bjchipb" data-a="mgrl" data-x="bchip" data-v="${v}"${amt + v > BJ_MAXBUY ? ' disabled' : ''}>${bjChip(v)}</button>`).join('')}</div><p class="bjbuyamt">Buy-in: <b>${fmtC(amt)}</b> chips</p><div class="pu"><button type="button" data-a="mgrl" data-x="buy" data-v="${amt}"${amt ? '' : ' disabled'}>${boss ? `Buy ${amt ? fmtC(amt) : ''} chips` : `Ask the host for ${amt ? fmtC(amt) : ''} chips`}</button><button type="button" class="ghost" data-a="mgrl" data-x="bclr"${amt ? '' : ' disabled'}>Clear</button>${broke ? '' : '<button type="button" class="ghost" data-a="mgrl" data-x="buyopen">Close</button>'}</div></div>`;
    const approve = boss && !mgSolo && rq.length ? `<div class="bjapprove"><b>Buy-in requests</b>${rq.map(([id, v]) => { const j = st.p.indexOf(id); return j < 0 ? '' : `<div class="mrow"><span>${esc(st.nm[j])} wants <b>${fmtC(v)}</b> chips</span><button type="button" data-a="mgrl" data-x="ok" data-o="${esc(id)}">Approve</button><button type="button" class="ghost" data-a="mgrl" data-x="deny" data-o="${esc(id)}">No</button></div>`; }).join('')}</div>` : '';
    const anyBets = st.b.some(x => x && Object.keys(x).length);
    const opts = !boss ? '' : !me.rlSet ? `<button type="button" class="ghost bjtoggle" data-a="mgrl" data-x="setopen">\u2699\uFE0F Table settings</button>` : `<div class="bjopts"><b>\u2699\uFE0F Table settings</b><p>Wheel</p><div class="pu"><button type="button" class="${W === 'us' ? 'on' : 'ghost'}" data-a="mgrl" data-x="opt" data-o="w" data-v="1"${anyBets || !betting ? ' disabled' : ''}>American (0 and 00)</button><button type="button" class="${W === 'eu' ? 'on' : 'ghost'}" data-a="mgrl" data-x="opt" data-o="w" data-v="2"${anyBets || !betting ? ' disabled' : ''}>European (single 0)</button></div>${anyBets ? '<small class="muted">Change the wheel when there are no bets on the felt.</small>' : ''}<p>Max bet per spot: <b>${fmtC(O.max)}</b></p>${maxBuilder('mgrl')}<div class="pu"><button type="button" class="ghost" data-a="mgrl" data-x="setopen">Close settings</button></div></div>`;
    const msg = quiet ? (st.msg && st.ph === 'spin' ? st.msg : 'No more bets!') : st.msg;
    const last = won ? `<div class="rlres ${rlCol(won)}"><b>${won}</b></div>` : '';
    return `<div class="mgp bjwrap rlwrap"><div class="mgh"><b>\u{1F3A1} Roulette</b><span class="muted">${W === 'eu' ? 'European wheel \u00B7 single 0' : 'American wheel \u00B7 0 and 00'}</span></div>
${approve}${msg ? `<p class="center bjmsg"><b>${esc(msg)}</b></p>` : ''}
<div class="rltable"><div class="rltop"><div class="rlwheel${!betting ? ' spinning' : ''}">${wheel}${last}</div><div class="rlhist"><small>Last numbers</small><div>${hist || '<span class="muted">none yet</span>'}</div></div></div>
${board}</div>
<!--dock-->${ctl}<!--/dock--><div class="crpeople">${people}</div>${buy}${opts}
<div class="pu">${i >= 0 ? '<button type="button" class="ghost" data-a="mgrl" data-x="up">Leave the table</button>' : ''}<button type="button" class="ghost" data-a="mgclose">Close</button></div>
<details class="crhow"><summary>How to play and payouts</summary><p>Pick a chip, then tap the felt to bet. Anyone at the table can spin; once the ball is rolling, bets are closed. Winning bets are paid and your stake comes back; use <b>Rebet</b> to put the same bets down again.</p>
<p><b>Inside bets:</b> a single number pays 35 to 1. Tap the line between two numbers for a <b>split</b> (17 to 1), the outer edge of a row of three for a <b>street</b> (11 to 1), where four numbers meet for a <b>corner</b> (8 to 1), and the outer edge between two streets for a <b>six line</b> (5 to 1). ${W === 'eu' ? 'The corner by 0 and 1 is the <b>first four</b>: 0, 1, 2, 3 (8 to 1).' : 'The corner by 0 and 1 is the <b>top line</b>: 0, 00, 1, 2, 3 (6 to 1).'}</p>
<p><b>Outside bets:</b> columns and dozens pay 2 to 1; red, black, odd, even, 1 to 18 and 19 to 36 pay even money. ${W === 'eu' ? '0 loses' : '0 and 00 lose'} every outside bet.</p></details>
<p class="center muted" style="font-size:13px">Play chips only, no real money.</p></div>`;
  }
  let rlFxDone = -1;
  function rlClick(a, b, s) {
    const st = s.mg?.rl, seated = st?.p?.includes(myId);
    const playing = MG_KEYS.find(o => s.mg?.[o]?.p?.includes(myId)), pst = playing && s.mg[playing], live = pst && pst.p[0] && pst.p[1] && pst.w == null;
    if (a === 'mgclose') me.mgOpen = null;
    else if (a === 'mgopen') { me.mgOpen = 'rl'; if (!seated && (mgSolo || !live) && !(s.mg?.bj?.ph === 'play' && s.mg.bj.p.includes(myId))) mgSend({ g: 'rl', a: 'sit' }); sfx('pick'); }
    else if (a === 'mgrl') {
      const x = b.dataset.x;
      if (x === 'sit') mgSend({ g: 'rl', a: 'sit' });
      else if (x === 'up') { if (st?.ph !== 'spin' || mgWarnTwice('uprl', 'The ball is rolling. Leave now and your bets are settled on this spin. Tap again to leave.')) mgSend({ g: 'rl', a: 'up' }); }
      else if (x === 'chip') { me.rlChip = +b.dataset.v; me.rlTake = false; sfx('pick'); }
      else if (x === 'takemode') me.rlTake = !me.rlTake;
      else if (x === 'bchip') { me.rlBuyAmt = Math.min(BJ_MAXBUY, q4((me.rlBuyAmt || 0) + (+b.dataset.v || 0))); sfx('pick'); }
      else if (x === 'bclr') me.rlBuyAmt = 0;
      else if (x === 'buyopen') { me.rlBuy = !me.rlBuy; me.rlBuyAmt = 0; }
      else if (x === 'setopen') { me.rlSet = !me.rlSet; me.maxAmt = 0; }
      else if (x === 'mchip') { me.maxAmt = Math.min(BJ_MAXBET, q4((me.maxAmt || 0) + (+b.dataset.v || 0))); sfx('pick'); }
      else if (x === 'mclr') me.maxAmt = 0;
      else {
        if (x === 'buy') { me.rlBuy = false; me.rlBuyAmt = 0; } if (x === 'opt') me.maxAmt = 0; if (x === 'spin' || x === 'clr') me.rlTake = false;
        if (x === 'take' && me.rlTake) { const my = st?.b?.[st.p.indexOf(myId)] || {}; if (Object.keys(my).length <= 1) me.rlTake = false; }
        mgSend({ g: 'rl', a: 'rl', x, v: x === 'bet' ? (me.rlChip && vChips().includes(me.rlChip) ? me.rlChip : 5) : +b.dataset.v || 0, ...(b.dataset.o ? { o: b.dataset.o } : {}) }); sfx(x === 'spin' ? 'board' : 'pick');
      }
    }
    mgRender(mgView());
    if (a === 'mgopen') mgScroll();
  }
  /* Invite friends: share a link that opens the game with the room code filled in, copy it, or show a QR code for people in the same room */
  const SCRIPT_DIR = (document.currentScript?.src || '').replace(/[^/?#]*([?#].*)?$/, '');
  const invCanLink = () => !window.claude?.use && /^https?:$/.test(location.protocol); // inside Claude, friends come in through Claude's own Share button
  const invLink = code => `${location.origin}${location.pathname}?join=${encodeURIComponent(code)}${location.hash === '#mock' ? '#mock' : ''}`;
  let invQRLib = null;
  function invQR(code) { // the QR code is drawn here, from a small library loaded the first time it's needed (nothing is sent anywhere)
    if (me.invQRc === code && me.invQRsvg) return Promise.resolve(me.invQRsvg);
    invQRLib = invQRLib || new Promise((ok, no) => { if (window.qrcode) return ok(); const s = document.createElement('script'); s.src = SCRIPT_DIR + 'qr-lib.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return invQRLib.then(() => { const q = window.qrcode(0, 'M'); q.addData(invLink(code)); q.make(); me.invQRc = code; return me.invQRsvg = q.createSvgTag({ cellSize: 4, margin: 3, scalable: true, alt: 'QR code to join room ' + code }); });
  }
  function invFillQR(code) { invQR(code).then(svg => { const el = $('#tt-invqr', ui); if (el && el.dataset.c !== code) { el.innerHTML = svg; el.dataset.c = code; if (view) render(view); } }).catch(() => { const el = $('#tt-invqr', ui); if (el) el.innerHTML = '<small class="muted">The QR code couldn\u2019t load. Use the link instead.</small>'; }); }
  function inviteHTML(s) {
    const code = s.code; if (!code || s.full) return '';
    if (me.tv) { if (!invCanLink()) return ''; setTimeout(() => invFillQR(code), 0); return `<div class="invqr tv" id="tt-invqr">${me.invQRc === code ? me.invQRsvg : ''}</div>`; }
    if (!invCanLink()) return `<div class="card invite"><h3>\u{1F4E8} Invite friends</h3><p class="muted">Use Claude\u2019s <b>Share</b> button to send them this game. Then they tap <b>Join</b> and type <b>${esc(code)}</b>.</p><div class="pu"><button type="button" class="ghost" data-a="invcopy" data-v="code">\u{1F4CB} Copy the code</button></div>${me.invMsg ? `<p class="center invmsg">${esc(me.invMsg)}</p>` : ''}</div>`;
    if (me.invQ) setTimeout(() => invFillQR(code), 0);
    const link = invLink(code);
    return `<div class="card invite"><h3>\u{1F4E8} Invite friends</h3><p class="muted">Send a link that opens TriviaTime with room <b>${esc(code)}</b> already filled in.</p>
<div class="pu">${navigator.share ? '<button type="button" data-a="invshare">\u{1F4E4} Share invite</button>' : ''}<button type="button" class="${navigator.share ? 'ghost' : ''}" data-a="invcopy">\u{1F517} Copy link</button><button type="button" class="ghost" data-a="invqr">${me.invQ ? 'Hide QR code' : '\u{1F4F1} Show QR code'}</button></div>
${me.invMsg ? `<p class="center invmsg">${esc(me.invMsg)}</p>` : ''}${me.invQ ? `<div class="invqr" id="tt-invqr">${me.invQRc === code ? me.invQRsvg : ''}</div><p class="center muted" style="font-size:13px">Friends next to you can scan this with their phone camera.</p>` : ''}<p class="invlink"><a href="${esc(link)}" data-a="invnone" onclick="return false">${esc(link.replace(/^https?:\/\//, ''))}</a></p></div>`;
  }
  function invCopy(txt) {
    const done = () => { me.invMsg = '\u2705 Copied! Paste it into a text or group chat.'; clearTimeout(me.invT); me.invT = setTimeout(() => { me.invMsg = ''; if (view) render(view); }, 3500); if (view) render(view); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(done, () => fallback());
    else fallback();
    function fallback() { const a = document.createElement('textarea'); a.value = txt; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch { me.invMsg = 'Copy didn\u2019t work here. Press and hold the link below to copy it.'; if (view) render(view); } a.remove(); }
  }
  /* Casino night card in the lobby */
  function casHTML(s) {
    const C = s.cas; if (!C) return '';
    const rows = (C.r || []).slice().sort((a, b) => b[2] - a[2]);
    const host = mode === 'host';
    if (!C.on) return rows.length ? `<div class="card cas done"><h3>\u{1F3C6} Casino night results</h3>${rows.map((r, k) => `<div class="casrow"><b>${k + 1}. ${esc(r[1])}</b><span>${fmtC(r[2])} chips</span><small class="muted">bought in ${fmtC(r[3])} \u00B7 ${r[2] - r[3] >= 0 ? '+' : ''}${fmtC(r[2] - r[3])}</small></div>`).join('')}${host ? '<div class="pu"><button type="button" class="ghost" data-a="casclear">Hide results</button></div>' : ''}</div>` : '';
    return `<div class="card cas"><h3>\u{1F3B0} Speakeasy casino night</h3><p class="muted">A chip tournament: everyone starts at 0 and the host hands out chips. Your stack follows you between the Blackjack, Craps and Roulette tables below. Most chips at the end wins.</p>${rows.map((r, k) => `<div class="casrow${r[0] === myId ? ' me' : ''}"><b>${k + 1}. ${esc(r[1])}${r[0] === myId ? ' (you)' : ''}</b><span>${fmtC(r[2])} chips</span><small class="muted">in ${fmtC(r[3])} \u00B7 ${r[2] - r[3] >= 0 ? '+' : ''}${fmtC(r[2] - r[3])}</small>${host ? `<form class="casgive" data-f="casgive" data-id="${esc(r[0])}"><input name="v" type="number" inputmode="decimal" step="0.5" placeholder="+chips" aria-label="Chips for ${esc(r[1])}"><button>Give</button></form>` : ''}</div>`).join('') || '<p class="center muted">Nobody here yet.</p>'}${host ? '<p class="muted center" style="font-size:13px">Type an amount and tap Give (use a minus to take chips back). Buy-ins at the tables still come to you to approve.</p><div class="pu"><button type="button" class="ghost" data-a="casend">End casino night and show the winner</button></div>' : ''}</div>`;
  }
  /* Blackjack, player side */
  /* a casino-style table: felt, a dealer rail, real-looking cards and colored chips */
  const BJ_SUIT = { s: '\u2660', h: '\u2665', d: '\u2666', c: '\u2663' }, bjSeen = new Map();
  function bjCardHTML(c, key, wait) { // a card that just showed up slides in, one after another (wait = its place in the deal, in ms); redraws keep the remaining delay
    const now = Date.now(); if (!bjSeen.has(key)) { bjSeen.set(key, now); if (bjSeen.size > 400) bjSeen.delete(bjSeen.keys().next().value); }
    const age = now - bjSeen.get(key), left = Math.max(0, (wait || 0) - age), fresh = age < 700 + (wait || 0) ? ' deal' : '', dl = fresh && left ? ` style="animation-delay:${left}ms"` : '';
    if (c === '??') return `<span class="bjc back${fresh}"${dl}></span>`;
    const r = c[0] === 'T' ? '10' : c[0], su = BJ_SUIT[c[1]];
    return `<span class="bjc${c[1] === 'h' || c[1] === 'd' ? ' red' : ''}${fresh}"${dl}><i>${r}<br>${su}</i><b>${su}</b></span>`;
  }
  const bjChip = (v, sm) => `<span class="bjchip v${v === 0.5 ? '05' : v}${sm ? ' sm' : ''}"><span>${v === 0.5 ? '50\u00A2' : v}</span></span>`;
  const vChips = () => !mgSolo && view?.cas?.on ? [0.5, ...BJ_BETS] : BJ_BETS;
  function bjStack(n) { // a bet shown as a small pile of chips
    if (!n) return ''; const out = []; let r = n;
    for (const v of [100, 50, 25, 10, 5, 1, 0.5, 0.25]) while (r >= v - 1e-9 && out.length < 7) { out.push(v); r = q4(r - v); }
    return `<span class="bjstack">${out.reverse().map((v, k) => `<span class="bjchip v${v === 0.5 || v === 0.25 ? '05' : v} sm" style="bottom:${k * 4}px"><span></span></span>`).join('')}</span><b class="bjamt">${fmtC(n)}</b>`;
  }
  const bjFx = { ph: '', sn: 0 };
  function bjHTML(st) {
    st = st || bjFresh();
    const O = bjOpt(st), i = st.p.indexOf(myId), house = i >= 0 && i === st.hs, hide = st.ph === 'play', boss = mgSolo || mode === 'host';
    const hk = (st.sh || 0) + '.' + (st.hn || 0);
    const mine = st.p.map((_, j) => j).filter(j => i >= 0 && j !== st.hs && bjOwn(st, j) === i), multi = mine.length > 1;
    if (st.ph === 'done' && st.sn && bjFx.ph === 'play' && bjFx.sn !== st.sn && i >= 0) { // chips fly when the hand is settled
      const net = (house ? [st.hs] : mine).reduce((s, j) => s + (/^[+-]/.test(st.rs[j] || '') ? +st.rs[j] : 0), 0), dn = (st.hd[st.hs] || '').length / 2;
      if (net) setTimeout(() => chipFx(net, '.bjdealer'), 600 + Math.max(0, dn - 2) * 450);
    }
    bjFx.ph = st.ph; bjFx.sn = st.sn || 0;
    if (!mine.includes(me.bjH)) me.bjH = mine[0] ?? i;
    const handNo = j => bjSplitSeat(st.p[j]) ? 'split' : bjSub(st.p[j]) ? +st.p[j].split('#')[1] : 1, hLabel = j => handNo(j) === 'split' ? 'Split hand' : `Hand ${handNo(j)}`;
    const dealt = st.p.map((_, j) => j).filter(j => j !== st.hs && st.hd[j]), N = dealt.length, STEP = 450; // deal order: everyone's first card, the dealer's, then everyone's second
    const wait = (j, c) => bjSplitSeat(st.p[j]) ? c * 450 : j === st.hs && !hide && c >= 1 ? (c - 1) * 600 : c < 2 ? (c * (N + 1) + (j === st.hs ? N : dealt.indexOf(j))) * STEP : 0; // after the hand: the hole card flips, then the dealer's draws come one by one
    const cards = (h, j, hideHole) => { const o = []; for (let k = 0; k < (h || '').length; k += 2) o.push(bjCardHTML(hideHole && k === 2 ? '??' : h.slice(k, k + 2), `${hk}:${st.p[j]}:${k}${hideHole && k === 2 ? 'h' : ''}`, wait(j, k / 2))); return `<div class="bjcards">${o.join('')}</div>`; };
    const tag = j => { const sv = st.sv[j], rs = st.rs[j]; return `${sv === 'bu' ? '<b class="bjtag bad">Bust</b>' : sv === 'bj' ? '<b class="bjtag good">Blackjack!</b>' : sv === 'st' && st.ph === 'play' ? '<b class="bjtag">Stand</b>' : ''}${rs ? `<b class="bjtag ${rs[0] === '+' ? 'good' : rs[0] === '-' ? 'bad' : ''}">${rs === 'push' ? 'Push' : rs[0] + fmtC(rs.slice(1))}</b>` : ''}`; };
    const total = (h, show) => h && show ? `<b class="bjtot">${bjVal(h)}</b>` : '';
    const dealer = st.p.length ? `<div class="bjdealer"><div class="bjlbl">\u{1F3A9} Dealer: ${esc(st.nm[st.hs] || '')}${house ? ' (you)' : ''}${isCpu(st.p[st.hs]) ? '' : ` <small>\u00B7 ${fmtC(st.c[st.hs])} chips</small>`}</div>${st.hd[st.hs] ? cards(st.hd[st.hs], st.hs, hide) : '<div class="bjcards empty"></div>'}<div>${total(st.hd[st.hs], !hide)} ${st.ph === 'done' && !isCpu(st.p[st.hs]) ? tag(st.hs) : ''}</div></div>` : '';
    const arc = `<div class="bjarc">Blackjack pays ${O.pay === '11' ? '1 to 1' : '3 to 2'}</div><div class="bjarc2">Dealer stands on 17 \u00B7 Max bet ${fmtC(O.max)} \u00B7 ${O.rot ? `deal passes every ${O.rot === 1 ? 'hand' : O.rot + ' hands'}` : 'deal passes when the shoe runs out'}</div>`;
    const seats = st.p.map((id, j) => {
      if (j === st.hs) return '';
      const oj = bjOwn(st, j), meSeat = oj === i, many = st.p.some(x => bjSub(x) && x.split('#')[0] === st.p[oj]);
      const nm = esc(st.nm[oj]) + (meSeat && !mgSolo ? ' (you)' : '') + (many ? ` \u00B7 ${hLabel(j)}` : '');
      const sel = meSeat && multi && st.ph === 'bet' && me.bjH === j;
      return `<div class="bjseat${j === st.t ? ' cur' : ''}${meSeat ? ' me' : ''}${sel ? ' sel' : ''}">${st.hd[j] ? cards(st.hd[j], j) : `<div class="bjcards empty">${st.ph === 'bet' ? '' : '<small>Sitting out</small>'}</div>`}<div class="bjinfo">${total(st.hd[j], true)} ${tag(j)}</div><div class="bjspot">${bjStack(st.bt[j])}</div><div class="bjname">${nm}</div>${oj === j ? `<div class="bjbank">${fmtC(st.c[j])} chips</div>` : ''}</div>`;
    }).join('');
    const rq = st.rq || [], myRq = rq.find(r => r[0] === myId), hb = me.bjH;
    let ctl = i >= 0 ? `<div class="center"><span class="crstack" id="tt-mystack">\u{1FA99} <b>${fmtC(st.c[i])}</b> chips</span></div>` : '';
    if (i < 0) ctl += bjHum(st) >= BJ_MAX ? '<p class="center muted">The table is full.</p>' : '<div class="pu"><button type="button" data-a="mgbj" data-x="sit">Sit at the table</button></div>';
    else if (st.ph === 'bet') {
      if (house) ctl += `<p class="center">You\u2019re the dealer. Wait for bets, then tap Deal.</p>`;
      else ctl += `${multi ? `<p class="center">Play up to <b>${mine.length} hands</b>. Pick a hand, then tap chips. A hand with no bet sits out.</p><div class="pu bjhands">${mine.map(j => `<button type="button" class="${j === hb ? 'on' : 'ghost'}" data-a="mgbj" data-x="hsel" data-h="${j}">Hand ${handNo(j)}${st.bt[j] ? ` \u00B7 ${st.bt[j]}` : ''}</button>`).join('')}</div>` : ''}${st.dc?.[hb] ? `<p class="center bjdbl">\u{1F525} You lost the last hand, so you can bet up to <b>${fmtC(bjLimit(st, hb))}</b> on this one.</p>` : ''}<p class="center">Tap chips to bet <small class="muted">(up to ${fmtC(bjLimit(st, hb))})</small> \u00B7 ${multi ? `Hand ${handNo(hb)}` : 'Your bet'}: <b>${fmtC(st.bt[hb] || 0)}</b></p><div class="bjtray">${vChips().map(v => `<button type="button" class="bjchipb" data-a="mgbj" data-x="bet" data-v="${v}"${v > st.c[i] || st.bt[hb] + v > bjLimit(st, hb) ? ' disabled' : ''} aria-label="Bet ${v}">${bjChip(v)}</button>`).join('')}</div><div class="pu">${st.bt[hb] ? '<button type="button" class="ghost" data-a="mgbj" data-x="clear">Clear bet</button>' : ''}${multi && st.bt[hb] ? '<button type="button" class="ghost" data-a="mgbj" data-x="copy">Same bet on every hand</button>' : ''}${mine.some(j => st.lb?.[st.p[j]] > st.bt[j]) ? `<button type="button" class="rebet" data-a="mgbj" data-x="rebet">\u21BA Rebet ${fmtC(mine.reduce((s, j) => s + (st.lb?.[st.p[j]] || 0), 0))}</button>` : ''}</div>`;
      ctl += st.bt.some((b, j) => b > 0 && j !== st.hs) ? '<div class="pu"><button type="button" class="bjdeal" data-a="mgbj" data-x="deal">\u{1F0CF} Deal</button></div>' : `<p class="center muted">Place a bet, then tap Deal.${multi ? ' A hand with no bet sits out.' : ' Anyone who hasn\u2019t bet sits the hand out.'}</p>`;
    } else if (st.ph === 'play') { const myTurn = st.t >= 0 && bjOwn(st, st.t) === i, j = st.t; ctl += myTurn ? `<p class="center mgs go">Your move${multi ? ` on ${hLabel(j).replace('Split hand', 'your split hand')}` : ''}! You have ${bjVal(st.hd[j])}.</p><div class="pu bjact"><button type="button" data-a="mgbj" data-x="hit">Hit</button><button type="button" data-a="mgbj" data-x="stand">Stand</button>${st.hd[j].length === 4 && st.c[i] >= st.bt[j] ? '<button type="button" class="ghost" data-a="mgbj" data-x="double">Double</button>' : ''}${bjCanSplit(st, j) ? '<button type="button" class="ghost" data-a="mgbj" data-x="split">Split</button>' : ''}</div>` : `<p class="center muted">${st.t >= 0 ? esc(st.nm[bjOwn(st, st.t)]) + '\u2019s move\u2026' : ''}</p>`; }
    else ctl += `<div class="pu"><button type="button" data-a="mgbj" data-x="next">Next hand</button>${i >= 0 && !house && st.lb && mine.some(j => st.lb[st.p[j]]) ? '<button type="button" class="rebet" data-a="mgbj" data-x="nextre">\u21BA Next hand, same bet</button>' : ''}</div>`;
    // buying more chips: tap chips to build the amount; the host approves it (playing alone, or as the host, it's instant)
    const broke = i >= 0 && st.c[i] <= 0 && !mine.some(j => st.bt[j]), amt = Math.min(BJ_MAXBUY, me.buyAmt || 0);
    const buy = i < 0 || house ? '' : myRq ? `<div class="bjbuy"><span>\u23F3 Waiting for the host to OK <b>${fmtC(myRq[1])}</b> more chips\u2026</span><button type="button" class="ghost" data-a="mgbj" data-x="nobuy">Cancel</button></div>`
      : !(me.bjBuy || broke) ? `<button type="button" class="ghost bjtoggle" data-a="mgbj" data-x="buyopen">\u2795 Buy in for more chips</button>`
      : `<div class="bjbuy col"><b>${broke ? '\u{1F4B8} Out of chips! Buy in' : '\u2795 Buy in for more chips'}</b><small class="muted">Tap chips to add them up (as many times as you like).</small><div class="bjtray">${vChips().map(v => `<button type="button" class="bjchipb" data-a="mgbj" data-x="bchip" data-v="${v}"${amt + v > BJ_MAXBUY ? ' disabled' : ''} aria-label="Add ${v}">${bjChip(v)}</button>`).join('')}</div><p class="bjbuyamt">Buy-in: <b>${fmtC(amt)}</b> chips</p><div class="pu"><button type="button" data-a="mgbj" data-x="buy" data-v="${amt}"${amt ? '' : ' disabled'}>${boss ? `Buy ${amt ? fmtC(amt) : ''} chips` : `Ask the host for ${amt ? fmtC(amt) : ''} chips`}</button><button type="button" class="ghost" data-a="mgbj" data-x="bclr"${amt ? '' : ' disabled'}>Clear</button>${broke ? '' : '<button type="button" class="ghost" data-a="mgbj" data-x="buyopen">Close</button>'}</div><small class="muted">${boss ? 'You\u2019re the host, so it\u2019s instant.' : 'The host has to approve it.'} Up to ${BJ_MAXBUY} at a time.</small></div>`;
    const approve = boss && !mgSolo && rq.length ? `<div class="bjapprove"><b>Buy-in requests</b>${rq.map(([id, v]) => { const j = st.p.indexOf(id); return j < 0 ? '' : `<div class="mrow"><span>${esc(st.nm[j])} wants <b>${fmtC(v)}</b> chips</span><button type="button" data-a="mgbj" data-x="ok" data-o="${esc(id)}">Approve</button><button type="button" class="ghost" data-a="mgbj" data-x="deny" data-o="${esc(id)}">No</button></div>`; }).join('')}</div>` : '';
    const optB = (o, v, label) => `<button type="button" class="${(o === 'pay' ? O.pay === String(v) : O[o] === v) ? 'on' : 'ghost'}" data-a="mgbj" data-x="opt" data-o="${o}" data-v="${v}"${st.ph === 'play' ? ' disabled' : ''}>${label}</button>`;
    const opts = !boss ? '' : !me.bjSet ? `<button type="button" class="ghost bjtoggle" data-a="mgbj" data-x="setopen">\u2699\uFE0F Table settings</button>` : `<div class="bjopts"><b>\u2699\uFE0F Table settings</b><p>Blackjack pays</p><div class="pu">${optB('pay', 32, '3 to 2')}${optB('pay', 11, '1 to 1')}</div><p>The deal passes to the next player</p><div class="pu">${optB('rot', 1, 'Every hand')}${optB('rot', 2, 'Every 2 hands')}${optB('rot', 3, 'Every 3 hands')}${optB('rot', 0, 'When the shoe runs out')}</div><p>Max bet per hand: <b>${fmtC(O.max)}</b></p>${maxBuilder('mgbj')}<small class="muted">Lose a hand and you can bet up to double on the next one, even past the max.</small><p>Hands you play against the computer</p><div class="pu">${[1, 2, 3, 4, 5].map(n => optB('hands', n, String(n))).join('')}</div><small class="muted">${st.ph === 'play' ? 'You can change these between hands. ' : ''}With friends at the table, everyone plays one hand.</small><div class="pu"><button type="button" class="ghost" data-a="mgbj" data-x="setopen">Close settings</button></div></div>`;
    return `<div class="mgp bjwrap"><div class="mgh"><b>\u2660\uFE0F Blackjack</b><span class="muted">${st.left ? `Shoe: ${st.left} cards left` : ''}${st.dk ? ` \u00B7 ${st.dk} decks` : ''}</span></div>
${approve}${st.msg ? `<p class="center bjmsg"><b>${esc(st.msg)}</b></p>` : ''}<div class="bjtable">${dealer}${arc}<div class="bjseats">${seats || '<p class="center muted">Nobody at the table yet.</p>'}</div></div><!--dock-->${ctl}<!--/dock-->${buy}${opts}
<div class="pu">${i >= 0 ? '<button type="button" class="ghost" data-a="mgbj" data-x="up">Leave the table</button>' : ''}<button type="button" class="ghost" data-a="mgclose">Close</button></div>
${me.mgWarn ? `<p class="center mgwarn">${esc(me.mgWarn)}</p>` : ''}
<p class="center muted" style="font-size:13px">Play chips only, no real money. Everyone starts with ${BJ_START}. When you run low, buy in for more and the host approves it.</p></div>`;
  }
  function bjClick(a, b, s) {
    const st = s.mg?.bj, seated = st?.p?.includes(myId);
    const playing = MG_KEYS.find(o => s.mg?.[o]?.p?.includes(myId)), pst = playing && s.mg[playing], live = pst && pst.p[0] && pst.p[1] && pst.w == null;
    if (a === 'mgopen') { me.mgOpen = 'bj'; if (!seated && (mgSolo || !live)) mgSend({ g: 'bj', a: 'sit' }); sfx('pick'); }
    else if (a === 'mgclose') me.mgOpen = null;
    else if (a === 'mgbj') {
      const x = b.dataset.x;
      if (x === 'sit') { if (!live || mgWarnTwice('sitbj', `You\u2019re in the middle of ${MG[playing].name}. Tap again to leave it and sit down.`)) mgSend({ g: 'bj', a: 'sit' }); }
      else if (x === 'up') { if (st?.ph !== 'play' || mgWarnTwice('upbj', 'Leave in the middle of a hand? You\u2019ll lose your bet. Tap again to leave.')) mgSend({ g: 'bj', a: 'up' }); }
      else if (x === 'hsel') { me.bjH = +b.dataset.h; sfx('pick'); } // these four only change this screen
      else if (x === 'bchip') { me.buyAmt = Math.min(BJ_MAXBUY, q4((me.buyAmt || 0) + (+b.dataset.v || 0))); sfx('pick'); }
      else if (x === 'bclr') me.buyAmt = 0;
      else if (x === 'buyopen') { me.bjBuy = !me.bjBuy; me.buyAmt = 0; }
      else if (x === 'setopen') { me.bjSet = !me.bjSet; me.maxAmt = 0; }
      else if (x === 'mchip') { me.maxAmt = Math.min(BJ_MAXBET, q4((me.maxAmt || 0) + (+b.dataset.v || 0))); sfx('pick'); }
      else if (x === 'mclr') me.maxAmt = 0;
      else { if (x === 'buy') { me.bjBuy = false; me.buyAmt = 0; } if (x === 'opt' && b.dataset.o === 'max') me.maxAmt = 0; mgSend({ g: 'bj', a: 'bj', x, v: +b.dataset.v || 0, ...(b.dataset.o ? { o: b.dataset.o } : {}), ...(x === 'bet' || x === 'clear' || x === 'copy' ? { h: me.bjH ?? -1 } : {}) }); sfx('pick'); }
    }
    mgRender(mgView());
    if (a === 'mgopen') mgScroll();
  }
  const mgScroll = () => setTimeout(() => ui?.querySelector('#tt-mg .mgp')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60);
  function mgWarnTwice(key, text) { if (me.mgSure === key) { me.mgSure = null; me.mgWarn = null; return true; } me.mgSure = key; me.mgWarn = text; clearTimeout(me.mgSureT); me.mgSureT = setTimeout(() => { me.mgSure = null; me.mgWarn = null; mgRender(mgView()); }, 5000); return false; }
  function mgRender(s) {
    const el = ui && $('#tt-mg', ui); if (!el || !s || s.ph !== 'lobby' || (mgSolo && s.mg !== LOC)) return;
    const full = mgHTML(s), dm = full.match(/<!--dock-->([\s\S]*?)<!--\/dock-->/), h = dm ? full.replace(dm[0], '') : full;
    const dk = $('#tt-dock', ui); if (dk) { const dh = dm ? dm[1] : ''; if (dk.dataset.h !== dh) { dk.innerHTML = dh; dk.dataset.h = dh; } dk.hidden = !dh; }
    if (el.dataset.h !== h) { const inp = el.querySelector('[data-mgin]'), val = inp?.value, foc = !!inp && document.activeElement === inp; el.innerHTML = h; el.dataset.h = h; const n2 = el.querySelector('[data-mgin]'); if (n2 && val) n2.value = val; if (n2 && foc) n2.focus(); }
  }
  function mgClick(a, b) {
    const s = mgView(); if (!s || s.ph !== 'lobby') return;
    if (a === 'mglv') { me.cpuLv = CPU_LV[b.dataset.lv] ? b.dataset.lv : 'm'; store.set('cpulv', me.cpuLv); for (const k of MG_KEYS) if (LOC[k] && (LOC[k].n === 0 || LOC[k].w != null)) delete LOC[k]; if (me.mgOpen && !LOC[me.mgOpen]) { const g0 = me.mgOpen; mgSend({ g: g0, a: 'sit' }); mgSend({ g: g0, a: 'cpu', lv: me.cpuLv }); } mgRender(s); return; }
    const g = a === 'mgopen' ? b.dataset.g : me.mgOpen;
    if (a === 'mgrl' || (g === 'rl' && a !== 'mgbj' && a !== 'mgcr')) return rlClick(a, b, s);
    if (a === 'mgcr' || (g === 'cr' && a !== 'mgbj')) return crClick(a, b, s);
    if (g === 'bj' || a === 'mgbj') return bjClick(a, b, s);
    if (!MG[g]) return;
    const st = s.mg?.[g], p = st?.p || ['', ''];
    const playing = [...MG_KEYS, 'bj', 'cr', 'rl'].find(o => s.mg?.[o]?.p?.includes(myId)), pst = playing && s.mg[playing], live = pst && (playing === 'bj' ? pst.ph === 'play' : pst.p[0] && pst.p[1] && pst.w == null);
    const warn = (key, text) => { if (me.mgSure === key) { me.mgSure = null; me.mgWarn = null; return true; } me.mgSure = key; me.mgWarn = text; clearTimeout(me.mgSureT); me.mgSureT = setTimeout(() => { me.mgSure = null; me.mgWarn = null; mgRender(view); }, 5000); return false; };
    if (a !== 'mgsit' && a !== 'mgup') { me.mgSure = null; me.mgWarn = null; }
    if (a === 'mgopen' && mgSolo) { me.mgOpen = g; me.mgSel = null; if (!p.includes(myId)) mgSend({ g, a: 'sit' }); if (!LOC[g]?.p.some(isCpu)) mgSend({ g, a: 'cpu', lv: me.cpuLv || store.get('cpulv') || 'm' }); sfx('pick'); }
    else if (a === 'mgopen') { me.mgOpen = g; me.mgSel = null; if (!playing && !p.includes(myId) && p.includes('')) mgSend({ g, a: 'sit' }); sfx('pick'); }
    else if (a === 'mgcpu') { mgSend({ g, a: 'cpu', lv: b.dataset.lv }); }
    else if (a === 'mgsit') { if (!playing || !live || warn('sit' + g, `You\u2019re in the middle of ${playing === 'bj' ? 'a Blackjack hand' : MG[playing].name}. Tap again to leave it and switch.`)) mgSend({ g, a: 'sit' }); }
    else if (a === 'mgup') { if (!live || warn('up' + g, 'Leave this game? Someone else can take your seat and carry on. Tap again to leave.')) { mgSend({ g, a: 'up' }); } }
    else if (a === 'mgre') mgSend({ g, a: 're' });
    else if (a === 'mgrs') mgSend({ g, a: 'rs' });
    else if (a === 'mgclose') { me.mgOpen = null; }
    else if (a === 'mgm' && st) {
      const seat = p.indexOf(myId);
      if (!(p[0] && p[1]) || st.w != null || seat < 0 || (!MG[g].simul && seat !== st.t)) return;
      mgSend({ g, a: 'mv', m: b.dataset.m }); sfx('pick');
    }
    else if (a === 'mgc' && st) {
      const i = +b.dataset.i, seat = p.indexOf(myId);
      if (!(p[0] && p[1]) || st.w != null || seat !== st.t) return;
      if (g === 'ttt' || g === 'c4') { mgSend({ g, a: 'mv', m: i }); sfx('pick'); }
      else {
        const L = MG[g].legal(st, st.t), from = g === 'ck' && st.j >= 0 ? st.j : me.mgSel;
        if (from != null && L.some(m => m[0] === from && m[1] === i)) { mgSend({ g, a: 'mv', m: [from, i] }); me.mgSel = null; sfx('pick'); }
        else if (L.some(m => m[0] === i)) me.mgSel = i;
        else me.mgSel = null;
      }
    }
    mgRender(mgView());
    if (a === 'mgopen') mgScroll();
  }
  function tapRace() {
    if (!view || view.ph !== 'lobby' || !mode) return;
    me.tapK = view.lb; me.tap = Math.min(9999, (me.tap || 0) + 1);
    const el = ui && $('#tt-tapn', ui); if (el) el.textContent = me.tap;
    if (tapT) return;
    tapT = setTimeout(() => {
      tapT = null;
      if (!view || view.ph !== 'lobby') return;
      if (mode === 'host') { if (H && H.playing && view.lb === H.lb) { H.taps[myId] = me.tap; broadcast(); } }
      else presence({ tp: { k: view.lb, c: me.tap } });
    }, 400);
  }
  function usePower(f) {
    if (!view || view.ph !== 'q' || view.paused || !view.cfg.pu) return;
    const k = view.rd + '.' + view.qi;
    if (me.a && me.a.k === k) return;
    me.pu = me.pu && me.pu.k === k ? { ...me.pu, [f]: 1 } : { k, [f]: 1 };
    sfx('pick');
    if (mode === 'host') { if (H.playing && hostPowerUp(myId, k, f)) broadcast(); }
    else presence({ pu: me.pu });
  }
  function teamHeadline(s) {
    const tt = teamTotals(s.pl);
    if (tt[0].sc !== tt[1].sc) return (tt[0].sc > tt[1].sc ? TEAMS[0] : TEAMS[1]) + ' wins!';
    const wt = [...new Set((s.tb?.w || []).map(id => s.pl.find(p => p.id === id)?.t).filter(t => t === 0 || t === 1))];
    return wt.length === 1 ? TEAMS[wt[0]] + ' wins the tie breaker!' : 'The teams are tied!';
  }
  function hotResult(s) { const p = s.pl.find(x => x.id === s.q.hs); return p ? (p.ok ? `${p.n} got it! +${p.pt}` : `${p.n} missed this one`) : ''; }
  function picHTML(p) {
    if (!p || typeof p !== 'object') return '';
    if (p.k === 'emoji') { const m = String(p.v).match(/^(.*?)\s*\u00B7\s*(\d{4}s?)$/u); return m ? `<div class="pic emoji"><span class="em">${esc(m[1])}</span><span class="yr">${esc(m[2])}</span></div>` : `<div class="pic emoji">${esc(p.v)}</div>`; } // "emoji · 1937" shows the year as a badge
    if (p.k === 'flag') { const svg = typeof window.TT_drawFlag === 'function' ? window.TT_drawFlag(String(p.v)) : ''; return svg ? `<div class="pic flag">${svg}</div>` : ''; } // drawn by flags.js from its own table; unknown codes give ''
    if (p.k === 'img') return /^[a-z0-9][a-z0-9\/._-]*\.(jpe?g|png|webp|gif)$/i.test(String(p.v)) && !String(p.v).includes('..') ? `<div class="pic photo"><img src="${esc(p.v)}" alt="Mystery photo" draggable="false"${view?.cfg?.blur && view.ph === 'q' ? ' style="filter:blur(22px)"' : ''}></div>` : '';
    if (p.k === 'tune') return `<div class="pic"><button type="button" class="ghost" data-a="tune">\u25B6 Play the tune again</button></div>`;
    return '';
  }
  function playTune(p) { if (p?.k === 'tune' && !store.get('mute') && typeof window.TT_playTune === 'function' && window.TT_TUNES?.[p.v]) { try { window.TT_stopTune?.(); window.TT_playTune(p.v); } catch (e) { console.warn('[TTMP] tune', e); } } }
  function buzzPanel(s, playingMe, answered) {
    if (s.q?.hs) {
      const who = esc(s.pl.find(p => p.id === s.q.hs)?.n || 'Someone');
      return s.q.hs === myId ? `<p class="center big buzzme">You\u2019re in the hot seat! Double points</p>` : `<p class="center big">\u{1F525} ${who} is in the hot seat</p><p class="center muted">Only ${who} answers this one. Cheer them on!</p>`;
    }
    const bz = s.q?.bz; if (!bz) return s.q?.wg ? `<p class="center big">Final wager question${(s.pl.find(p => p.id === myId)?.w != null) ? `: you bet ${Number(s.pl.find(p => p.id === myId).w).toLocaleString()}` : ''}</p>` : '';
    const nm = id => esc(s.pl.find(p => p.id === id)?.n || 'Someone');
    if (bz.cur === myId) return `<p class="center big buzzme">Your turn! Answer now (${Math.ceil(bz.cl / 1000)}s)</p>`;
    if (bz.cur) return `<p class="center big">${nm(bz.cur)} buzzed in and is answering…</p>`;
    if (!playingMe) return '<p class="center muted">Waiting for someone to buzz in</p>';
    if (bz.lk.includes(myId) || answered) return '<p class="center muted">You\u2019re locked out of this question</p>';
    return `<button class="buzz" data-a="buzz">BUZZ!</button><p class="center muted">First to buzz answers. Right: full points. Wrong: lose half and you\u2019re locked out.</p>`;
  }
  let nxT = null;
  function nextCountdown(s, label) {
    clearInterval(nxT);
    const end = (s.recv || Date.now()) + REVEAL_MS;
    const draw = () => { const el = ui && $('#tt-next', ui); if (!el || !view || view.ph !== 'rev') return clearInterval(nxT); const n = Math.ceil((end - Date.now()) / 1000); el.textContent = view.paused ? 'Paused by the host' : n > 0 ? `${label} in ${n}…` : ''; };
    draw(); nxT = setInterval(draw, 250);
  }
  let cdT = null;
  function startCountdown(s) {
    const end = (s.recv || Date.now()) + s.left, total = s.tot || s.cfg.secs * 1000;
    cancelAnimationFrame(cdT);
    const step = () => {
      if (!ui || !view || (view.ph !== 'q' && view.ph !== 'tb' && view.ph !== 'wg')) return;
      const left = view.paused ? view.left : Math.max(0, end - Date.now());
      setBar(left / total, view);
      if (!view.paused && left > 0) cdT = requestAnimationFrame(step);
    };
    step();
  }
  function showIntro(big, small) { // a quick game-show splash at the start of each round (it doesn't cover the question for long)
    if (!ui) return; ui.querySelector('.ttintro')?.remove();
    const d = document.createElement('div'); d.className = 'ttintro'; d.innerHTML = `<b>${esc(big)}</b>${small ? `<small>${esc(small)}</small>` : ''}`;
    ui.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  function setBar(f, s) { const im = s?.cfg?.blur && $('.pic.photo img', ui); if (im) im.style.filter = s.ph === 'q' ? `blur(${(Math.max(0, Math.min(1, f)) * 22).toFixed(1)}px)` : ''; const b = $('#tt-bar', ui); if (b) { b.style.width = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%'; b.style.background = f < .25 && s.ph === 'q' ? '#e84a5f' : ''; b.classList.toggle('hurry', f < .25 && f > 0 && s.ph === 'q'); } }

  if (location.hash === '#mock') window.__TTH = () => H; // local test hook only
  window.TTMP = {
    version: VER,
    onClose: null,
    open(m) { // m: 'host' or 'join' jumps straight to that form; anything else shows both
      mount(); screen('menu'); getRoomNs();
      if (m === 'host' || m === 'join') {
        const keep = ui.querySelector(`form[data-f=${m}]`), other = ui.querySelector(`form[data-f=${m === 'host' ? 'join' : 'host'}]`);
        if (keep && other) { other.hidden = true; keep.insertAdjacentHTML('afterend', `<button type="button" class="ghost" data-a="menuboth">${m === 'host' ? 'Joining a friend\u2019s game instead?' : 'Hosting instead?'}</button>`); const f = keep.querySelector(m === 'join' ? 'input[name=code]' : 'input[name=name]'); if (f && (m === 'join' || !f.value)) setTimeout(() => f.focus(), 50); keep.scrollIntoView({ block: 'start' }); }
      }
    },
    games() { mount(); screen('games'); },
    boards(k) { if (!window.TT_FIREBASE || location.hash === '#mock' || !window.TT_DAILY_BOARD) return false; mount(); screen('boards', k); return true; }, // website: daily, monthly and my crews; returns false inside Claude
    crews: () => myCrews().map(c => c.n), // solo: tic tac toe, Connect Four, checkers and chess against the computer
    get active() { return !!ui; },
    matchAnswer, typeable: typeableItem, typedForm, editAvatar, confetti,
    avatarHTML: (id, n, size) => avatarHTML(id, n, size)
  };
  if (location.hash === '#mock' || location.hash === '#live') addEventListener('DOMContentLoaded', () => window.TTMP_AUTOOPEN !== false && TTMP.open());
  { // an invite link (?join=ABCD) opens the Join form with the room code filled in
    const inv = (new URLSearchParams(location.search).get('join') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (inv.length === 4) addEventListener('DOMContentLoaded', () => setTimeout(() => {
      try { history.replaceState(null, '', location.pathname + location.hash); } catch {}
      TTMP.open('join');
      const f = ui?.querySelector('form[data-f=join]'), c = f?.querySelector('input[name=code]'); if (!f || !c) return;
      c.value = inv; f.insertAdjacentHTML('afterbegin', `<p class="invited">\u{1F389} You\u2019re invited to room <b>${inv}</b>! Add your name and tap Join.</p>`);
      const n = f.querySelector('input[name=name]'); (n && !n.value ? n : f.querySelector('button:not([type])'))?.focus();
    }, 50));
  }
})();
