// TriviaTime flags, drawn as SVG so they show on every device (flag emoji don't render on Windows,
// and pages inside Claude can't load outside images).
// window.TT_FLAGS = {code: [country, difficulty]}, window.TT_FLAG_CODES = [...codes], window.TT_drawFlag(code) -> SVG string or ''.
(function(){
  const W = 300, H = 200;
  const rect = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const h3 = (a, b, c) => rect(0, 0, W, H / 3 + 1, a) + rect(0, H / 3, W, H / 3 + 1, b) + rect(0, H * 2 / 3, W, H / 3, c);
  const v3 = (a, b, c) => rect(0, 0, W / 3 + 1, H, a) + rect(W / 3, 0, W / 3 + 1, H, b) + rect(W * 2 / 3, 0, W / 3, H, c);
  const h2 = (a, b) => rect(0, 0, W, H / 2, a) + rect(0, H / 2, W, H / 2, b);
  const nordic = (bg, cross, inner) => rect(0, 0, W, H, bg) + rect(84, 0, 36, H, cross) + rect(0, 82, W, 36, cross) + (inner ? rect(93, 0, 18, H, inner) + rect(0, 91, W, 18, inner) : '');
  const star = (cx, cy, r, f, rot = -90) => { let p = ''; for (let i = 0; i < 10; i++) { const a = (rot + i * 36) * Math.PI / 180, rr = i % 2 ? r * .4 : r; p += `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)} `; } return `<polygon points="${p}" fill="${f}"/>`; };
  const stripes = (n, cols) => { let s = ''; for (let i = 0; i < n; i++) s += rect(0, i * H / n, W, H / n + 1, cols[i % cols.length]); return s; };
  const union = (w, h) => `<svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 60 30" preserveAspectRatio="none"><clipPath id="uk${w}"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30M60 0L0 30" clip-path="url(#uk${w})" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></svg>`;
  const D = {
    fr: ['France', 'e', v3('#002395', '#fff', '#ED2939')],
    it: ['Italy', 'e', v3('#009246', '#fff', '#CE2B37')],
    de: ['Germany', 'e', h3('#000', '#DD0000', '#FFCE00')],
    jp: ['Japan', 'e', rect(0, 0, W, H, '#fff') + '<circle cx="150" cy="100" r="60" fill="#BC002D"/>'],
    us: ['United States', 'e', stripes(13, ['#B22234', '#fff']) + rect(0, 0, 130, 108, '#3C3B6E') + (() => { let s = ''; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) s += star(11 + c * 21.5 + (r % 2 ? 10.7 : 0), 8 + r * 11.5, 4.2, '#fff'); return s; })()],
    gb: ['United Kingdom', 'e', union(W, H)],
    ca: ['Canada', 'e', rect(0, 0, W, H, '#fff') + rect(0, 0, 75, H, '#D80621') + rect(225, 0, 75, H, '#D80621') + '<path d="M150 40l-11 21-13-6 5 33-16-17-4 9-17-4 7 22-8 4 34 27-3 11 24-3v25h4v-25l24 3-3-11 34-27-8-4 7-22-17 4-4-9-16 17 5-33-13 6z" fill="#D80621"/>'],
    mx: ['Mexico', 'm', v3('#006847', '#fff', '#CE1126') + '<ellipse cx="150" cy="100" rx="22" ry="20" fill="#8C5A2B"/><path d="M132 112q18 12 36 0" stroke="#4a7a2a" stroke-width="4" fill="none"/>'],
    br: ['Brazil', 'e', rect(0, 0, W, H, '#009C3B') + '<path d="M150 18l128 82-128 82-128-82z" fill="#FFDF00"/><circle cx="150" cy="100" r="46" fill="#002776"/><path d="M106 92q50-12 88 20" stroke="#fff" stroke-width="7" fill="none"/>'],
    ie: ['Ireland', 'm', v3('#169B62', '#fff', '#FF883E')],
    ci: ["Côte d'Ivoire", 'h', v3('#F77F00', '#fff', '#009E60')],
    be: ['Belgium', 'm', v3('#000', '#FDDA24', '#EF3340')],
    ro: ['Romania', 'h', v3('#002B7F', '#FCD116', '#CE1126')],
    ml: ['Mali', 'h', v3('#14B53A', '#FCD116', '#CE1126')],
    gn: ['Guinea', 'h', v3('#CE1126', '#FCD116', '#009460')],
    ng: ['Nigeria', 'm', v3('#008751', '#fff', '#008751')],
    ru: ['Russia', 'm', h3('#fff', '#0039A6', '#D52B1E')],
    nl: ['Netherlands', 'm', h3('#AE1C28', '#fff', '#21468B')],
    at: ['Austria', 'm', h3('#C8102E', '#fff', '#C8102E')],
    hu: ['Hungary', 'h', h3('#CE2939', '#fff', '#477050')],
    bg: ['Bulgaria', 'h', h3('#fff', '#00966E', '#D62612')],
    ee: ['Estonia', 'h', h3('#0072CE', '#000', '#fff')],
    lt: ['Lithuania', 'h', h3('#FDB913', '#006A44', '#C1272D')],
    am: ['Armenia', 'h', h3('#D90012', '#0033A0', '#F2A800')],
    ye: ['Yemen', 'h', h3('#CE1126', '#fff', '#000')],
    ga: ['Gabon', 'h', h3('#009E60', '#FCD116', '#3A75C4')],
    co: ['Colombia', 'm', rect(0, 0, W, 100, '#FCD116') + rect(0, 100, W, 50, '#003893') + rect(0, 150, W, 50, '#CE1126')],
    pl: ['Poland', 'm', h2('#fff', '#DC143C')],
    ua: ['Ukraine', 'e', h2('#0057B7', '#FFD700')],
    id: ['Indonesia', 'h', h2('#CE1126', '#fff')],
    se: ['Sweden', 'e', nordic('#006AA7', '#FECC00')],
    dk: ['Denmark', 'm', nordic('#C8102E', '#fff')],
    fi: ['Finland', 'm', nordic('#fff', '#003580')],
    no: ['Norway', 'm', nordic('#BA0C2F', '#fff', '#00205B')],
    is: ['Iceland', 'h', nordic('#02529C', '#fff', '#DC1E35')],
    ch: ['Switzerland', 'e', rect(0, 0, W, H, '#DA291C') + rect(132, 50, 36, 100, '#fff') + rect(100, 82, 100, 36, '#fff')],
    bd: ['Bangladesh', 'h', rect(0, 0, W, H, '#006A4E') + '<circle cx="135" cy="100" r="60" fill="#F42A41"/>'],
    gr: ['Greece', 'm', stripes(9, ['#0D5EAF', '#fff']) + rect(0, 0, 111, 111, '#0D5EAF') + rect(44, 0, 23, 111, '#fff') + rect(0, 44, 111, 23, '#fff')],
    tr: ['Turkey', 'm', rect(0, 0, W, H, '#E30A17') + '<circle cx="115" cy="100" r="50" fill="#fff"/><circle cx="128" cy="100" r="40" fill="#E30A17"/>' + star(185, 100, 26, '#fff', 180)],
    vn: ['Vietnam', 'm', rect(0, 0, W, H, '#DA251D') + star(150, 104, 62, '#FFFF00')],
    cn: ['China', 'e', rect(0, 0, W, H, '#EE1C25') + star(50, 50, 30, '#FFFF00') + star(100, 20, 10, '#FFFF00') + star(120, 40, 10, '#FFFF00') + star(120, 70, 10, '#FFFF00') + star(100, 90, 10, '#FFFF00')],
    in: ['India', 'e', h3('#FF9933', '#fff', '#138808') + '<circle cx="150" cy="100" r="26" fill="none" stroke="#000080" stroke-width="4"/>' + Array.from({length: 12}, (_, i) => `<path d="M150 100l${(26 * Math.cos(i * Math.PI / 6)).toFixed(1)} ${(26 * Math.sin(i * Math.PI / 6)).toFixed(1)}" stroke="#000080" stroke-width="2"/>`).join('')],
    ar: ['Argentina', 'm', h3('#74ACDF', '#fff', '#74ACDF') + '<circle cx="150" cy="100" r="18" fill="#F6B40E"/>'],
    th: ['Thailand', 'h', rect(0, 0, W, H, '#A51931') + rect(0, 33, W, 134, '#fff') + rect(0, 67, W, 66, '#2D2A4A')],
    il: ['Israel', 'm', rect(0, 0, W, H, '#fff') + rect(0, 22, W, 30, '#0038B8') + rect(0, 148, W, 30, '#0038B8') + '<path d="M150 64l30 52h-60zM150 136l30-52h-60z" fill="none" stroke="#0038B8" stroke-width="7"/>'],
    cl: ['Chile', 'm', h2('#fff', '#D52B1E') + rect(0, 0, 100, 100, '#0039A6') + star(50, 50, 22, '#fff')],
    cu: ['Cuba', 'm', stripes(5, ['#002A8F', '#fff']) + '<path d="M0 0l130 100L0 200z" fill="#CF142B"/>' + star(45, 100, 24, '#fff')],
    jm: ['Jamaica', 'm', rect(0, 0, W, H, '#009B3A') + '<path d="M0 0l150 100L0 200zM300 0L150 100l150 100z" fill="#000"/><path d="M0 0L300 200M300 0L0 200" stroke="#FED100" stroke-width="28"/>'],
    au: ['Australia', 'm', rect(0, 0, W, H, '#012169') + union(150, 100) + star(75, 150, 22, '#fff') + star(225, 160, 10, '#fff') + star(200, 95, 10, '#fff') + star(250, 75, 10, '#fff') + star(225, 35, 10, '#fff') + star(265, 115, 6, '#fff')],
    nz: ['New Zealand', 'h', rect(0, 0, W, H, '#012169') + union(150, 100) + star(225, 160, 13, '#fff') + star(225, 160, 9, '#C8102E') + star(195, 95, 12, '#fff') + star(195, 95, 8, '#C8102E') + star(255, 85, 12, '#fff') + star(255, 85, 8, '#C8102E') + star(225, 40, 12, '#fff') + star(225, 40, 8, '#C8102E')],
    kr: ['South Korea', 'e', rect(0, 0, W, H, '#fff') + '<circle cx="150" cy="100" r="50" fill="#0047A0"/><path d="M100 100a50 50 0 0 1 100 0a25 25 0 0 1-50 0a25 25 0 0 0-50 0z" fill="#CD2E3A"/>' + [[-1, -1], [1, 1], [1, -1], [-1, 1]].map(([dx, dy]) => `<g transform="translate(${150 + dx * 92} ${100 + dy * 62}) rotate(${dx * dy > 0 ? 56 : -56})"><rect x="-22" y="-16" width="44" height="7" fill="#000"/><rect x="-22" y="-3" width="44" height="7" fill="#000"/><rect x="-22" y="10" width="44" height="7" fill="#000"/></g>`).join('')],
    pt: ['Portugal', 'm', rect(0, 0, 120, H, '#046A38') + rect(120, 0, 180, H, '#DA291C') + '<circle cx="120" cy="100" r="36" fill="#FFE900"/><path d="M104 80h32v28q-16 16-32 0z" fill="#fff" stroke="#DA291C" stroke-width="5"/>'],
    es: ['Spain', 'e', rect(0, 0, W, H, '#AA151B') + rect(0, 50, W, 100, '#F1BF00') + '<rect x="70" y="78" width="34" height="44" rx="6" fill="#AA151B"/>'],
    eg: ['Egypt', 'm', h3('#CE1126', '#fff', '#000') + '<path d="M150 82l-12 10v18h24v-18z" fill="#C09300"/>'],
    pk: ['Pakistan', 'h', rect(0, 0, 75, H, '#fff') + rect(75, 0, 225, H, '#01411C') + '<circle cx="190" cy="100" r="52" fill="#fff"/><circle cx="208" cy="86" r="48" fill="#01411C"/>' + star(225, 78, 18, '#fff', -54)],
    za: ['South Africa', 'h', rect(0, 0, W, 100, '#E03C31') + rect(0, 100, W, 100, '#001489') + '<path d="M0 0l130 100L0 200" fill="none" stroke="#fff" stroke-width="70"/><path d="M0 0l130 100L0 200M130 100h170" fill="none" stroke="#fff" stroke-width="66"/><path d="M0 0l130 100L0 200M130 100h170" fill="none" stroke="#007749" stroke-width="40"/><path d="M0 30l90 70L0 170z" fill="#FFB81C"/><path d="M0 46l70 54L0 154z" fill="#000"/>']
  };
  window.TT_FLAGS = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, [v[0], v[1]]]));
  window.TT_FLAG_CODES = Object.keys(D);
  window.TT_drawFlag = code => { const d = D[String(code || '').toLowerCase()]; return d ? `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A flag">${d[2]}</svg>` : ''; };
})();
