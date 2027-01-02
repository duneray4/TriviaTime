// TriviaTime look: Trivia Town home + Live Show stage. Load after avatars/flags/themes and before the game script.
// It only draws. The game logic in index.html and multiplayer.js stays the same.
(function () {
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = (s, r = document) => r.querySelector(s);
/* ---------- shared characters ---------- */
const myImg = () => { try { const v = localStorage.getItem('tt_avatar_img') || '', u = v.startsWith('"') ? JSON.parse(v) : v; return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u) ? u : ''; } catch (e) { return ''; } };
const avRaw = id => (TT_AVATARS.find(a => a.id === id) || TT_AVATARS[0]).svg;
const avDisc = (id, x, y, s) => avRaw(id).replace('<svg', `<svg x="${x}" y="${y}" width="${s}" height="${s}"`);
const avHead = (id, x, y, s) => id === 'custom' && myImg() ? `<svg x="${x + s * .12}" y="${y + s * .12}" width="${s * .76}" height="${s * .76}" viewBox="0 0 64 64"><clipPath id="cvh"><circle cx="32" cy="32" r="30"/></clipPath><image href="${myImg()}" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#cvh)"/><circle cx="32" cy="32" r="30" fill="none" stroke="#fff" stroke-width="3"/></svg>` : avDisc(id, x, y, s).replace(/<(circle cx="32" cy="32" r="3[0-2]"|rect[^>]*width="64")[^>]*\/>/, '');
const avCol = id => (avRaw(id).match(/fill="(#[0-9a-f]{6})"/i) || [0, '#ff5a4e'])[1];
// a little person standing on (x,y); s = scale; 1 is about 60 units tall
const person = (id, x, y, s = 1, cls = '') => `<g class="per ${cls}" style="--x:${x}px;--y:${y}px;--s:${s}"><g class="bodyb">
  <ellipse cx="0" cy="0" rx="14" ry="3.5" fill="#0005"/><path class="lg1" d="M-5-16v14h-4" /><path class="lg2" d="M5-16v14h4"/>
  <path d="M-11-14q-2-22 11-22t11 22q-11 5-22 0z" fill="${avCol(id)}"/><path d="M4-35q9 3 7 21-4 2-7 2.500z" fill="#0003"/>
  ${avHead(id, -24, -76, 48)}</g></g>`;
// Tick, the clock-headed host. mood: hi | ok | no | think. The red hand follows the question timer (--t, 1 to 0).
const tick = (x, y, s = 1, mood = 'hi', cls = '') => {
  const ink = '#1a2233', eye = mood === 'ok' ? '<path d="M-17-91q6-8 12 0M5-91q6-8 12 0" fill="none" stroke="#1a2233" stroke-width="4" stroke-linecap="round"/>'
    : mood === 'no' ? '<circle cx="-11" cy="-91" r="5" fill="#1a2233"/><circle cx="11" cy="-91" r="5" fill="#1a2233"/><path d="M-19-103l12 4M19-103l-12 4" stroke="#1a2233" stroke-width="3.500" stroke-linecap="round"/>'
    : '<g class="blink"><circle cx="-11" cy="-92" r="6.500" fill="#1a2233"/><circle cx="11" cy="-92" r="6.500" fill="#1a2233"/><circle cx="-9" cy="-94" r="2.200" fill="#fff"/><circle cx="13" cy="-94" r="2.200" fill="#fff"/></g>';
  const mouth = mood === 'ok' ? '<path d="M-13-78h26q-2 15-13 15t-13-15z" fill="#8e1f33"/><path d="M-7-68q7-5 14 0-3 5-7 5t-7-5z" fill="#ff8d8d"/>' : mood === 'no' ? '<path d="M-9-68q9-9 18 0" fill="none" stroke="#1a2233" stroke-width="4" stroke-linecap="round"/>' : '<path d="M-10-76q10 11 20 0" fill="none" stroke="#1a2233" stroke-width="4" stroke-linecap="round"/>';
  const armL = mood === 'ok' ? 'M-20-38q-26-8-28-34' : mood === 'no' ? 'M-20-38q-16 8-14 24' : 'M-20-38q-20 4-22 18', armR = mood === 'hi' || mood === 'ok' ? 'M20-38q24-6 28-32' : mood === 'no' ? 'M20-38q16 8 14 24' : 'M20-38q16-4 10-22';
  const end = d => { const n = d.match(/-?\d+/g).map(Number); return [n[0] + n[4], n[1] + n[5]]; }, [lx, ly] = end(armL), [rx, ry] = end(armR);
  return `<g transform="translate(${x} ${y}) scale(${s})" class="tick ${cls}"><ellipse rx="34" ry="6" fill="#0005"/><g class="tickb">
    <path d="M-9-14v10M9-14v10" stroke="${ink}" stroke-width="7"/><path d="M-22 0q0-9 11-9h7v9zM22 0q0-9-11-9h-7v9z" fill="#d7263d"/>
    <path d="${armL}" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><g class="wave"><path d="${armR}" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><circle cx="${rx}" cy="${ry}" r="8" fill="#fff"/></g><circle cx="${lx}" cy="${ly}" r="8" fill="#fff"/>
    <path d="M-22-46h44l-4 34h-36z" fill="#24508f"/><path d="M8-46h14l-4 34H6z" fill="#0003"/><path d="M-9-46h18L0-26z" fill="#fff"/><path d="M0-42l-12-6v12zM0-42l12-6v12z" fill="#d7263d"/><circle cy="-42" r="3.500" fill="#a3172b"/>
    <path d="M-30-114l-8-8M30-114l8-8" stroke="#c98a12" stroke-width="6" stroke-linecap="round"/><path d="M-50-118a16 16 0 0 1 26-15zM50-118a16 16 0 0 0-26-15z" fill="#d7263d"/><path d="M0-132v-9" stroke="#c98a12" stroke-width="6"/><circle cy="-143" r="5" fill="#ffc83d"/>
    <circle cy="-88" r="45" fill="#ffc83d"/><path d="M28-123a45 45 0 0 1-52 73 45 45 0 0 0 52-73z" fill="#d9930f"/><circle cy="-88" r="36" fill="#fffaf0"/>
    ${[...Array(12)].map((_, i) => `<path d="M0-121v${i % 3 ? 3 : 6}" transform="rotate(${i * 30} 0 -88)" stroke="${ink}" stroke-width="${i % 3 ? 2 : 3}"/>`).join('')}
    <g class="tickhand"><path d="M0-88V-116" stroke="#ff5a4e" stroke-width="3.500" stroke-linecap="round"/></g>${eye}<circle cx="-22" cy="-80" r="5" fill="#ff9d8a"/><circle cx="22" cy="-80" r="5" fill="#ff9d8a"/>${mouth}</g></g>`; };
// 20 category pictures, 48 x 48
const I = '#1a2233', ICON = {
  'General Knowledge': `<path d="M24 4a14 14 0 0 0-8 25q2 2 2 6h12q0-4 2-6a14 14 0 0 0-8-25z" fill="#ffd84a"/><path d="M28 5a14 14 0 0 1 2 26l-1 4h-4q8-12 3-30z" fill="#e89f12"/><path d="M18 37h12v4q-6 5-12 0z" fill="${I}"/>`,
  'Science': `<path d="M19 5h10v13l11 20q1 5-4 5H12q-5 0-4-5l11-20z" fill="#eaf6ff"/><path d="M14 28h20l6 10q1 5-4 5H12q-5 0-4-5z" fill="#2fc08a"/><circle cx="20" cy="36" r="3" fill="#b8f5d8"/><circle cx="29" cy="33" r="2" fill="#b8f5d8"/><path d="M17 4h14v4H17z" fill="${I}"/>`,
  'History': `<path d="M5 17L24 5l19 12v3H5z" fill="#fff3da"/><path d="M9 22h6v15H9zM21 22h6v15h-6zM33 22h6v15h-6z" fill="#fff3da"/><path d="M13 22h2v15h-2zM25 22h2v15h-2zM37 22h2v15h-2z" fill="#c9ae7c"/><path d="M5 38h38v5H5z" fill="#c9ae7c"/>`,
  'Geography': `<circle cx="24" cy="22" r="16" fill="#37a6e6"/><path d="M14 11q8-3 9 3t-6 6-3 9q-7-4-6-12zM28 20q9-4 11 2-1 9-8 13-5-3-3-7z" fill="#7bd36b"/><path d="M36 11a16 16 0 0 1-18 26 16 16 0 0 0 18-26z" fill="#0002"/><path d="M15 43h18" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`,
  'Movies': `<rect x="6" y="20" width="36" height="23" rx="3" fill="${I}"/><path d="M5 13l34-8 2 8-34 8z" fill="${I}"/><path d="M12 11l6 7M21 9l6 7M30 7l6 7" stroke="#fff" stroke-width="4"/><path d="M20 26l10 6-10 6z" fill="#ffd84a"/>`,
  'Television': `<path d="M16 3l8 9 8-9" fill="none" stroke="${I}" stroke-width="3"/><rect x="5" y="11" width="38" height="28" rx="5" fill="#e0533d"/><rect x="9" y="15" width="24" height="20" rx="4" fill="#bdf0f5"/><path d="M13 33l14-16h4L17 33z" fill="#fff9"/><circle cx="38" cy="20" r="2.500" fill="#ffe08a"/><circle cx="38" cy="28" r="2.500" fill="#ffe08a"/><path d="M12 39v5M36 39v5" stroke="${I}" stroke-width="4"/>`,
  'Music': `<path d="M18 9l22-5v27a6.500 6 0 1 1-4-5V13l-14 3v21a6.500 6 0 1 1-4-5z" fill="${I}"/><path d="M22 10l14-3v4l-14 3z" fill="#ff7fbb"/>`,
  'Sports': `<circle cx="24" cy="24" r="19" fill="#f27a2c"/><path d="M24 5v38M5 24h38M11 10q11 14 0 28M37 10q-11 14 0 28" fill="none" stroke="${I}" stroke-width="2.500"/>`,
  'Animals': `<path d="M10 8l9 7h10l9-7 2 17q-2 17-16 18Q10 42 8 25z" fill="#f2953c"/><path d="M12 13l5 5-6 5zM36 13l-5 5 6 5z" fill="#ffd9b0"/><path d="M24 26q9 2 11 8-5 9-11 9t-11-9q2-6 11-8z" fill="#fff3e0"/><circle cx="17" cy="26" r="2.500" fill="${I}"/><circle cx="31" cy="26" r="2.500" fill="${I}"/><path d="M20 32h8l-4 5z" fill="${I}"/>`,
  'Food & Drink': `<path d="M6 21Q8 7 24 7t18 14z" fill="#e9a04a"/><path d="M4 24h40q-3 6-8 2-4 6-9 1-5 5-10 0-6 5-13-3z" fill="#5fbf4d"/><path d="M6 30h36v4H6z" fill="#8a3b1c"/><path d="M6 36h36q0 7-7 7H13q-7 0-7-7z" fill="#e9a04a"/><path d="M15 14h1M24 11h1M32 15h1" stroke="#fff3da" stroke-width="3" stroke-linecap="round"/>`,
  'Books': `<path d="M24 12Q14 5 4 9v30q10-3 20 4z" fill="#fffaf0"/><path d="M24 12Q34 5 44 9v30q-10-3-20 4z" fill="#e6d9bd"/><path d="M24 12v31" stroke="#d7263d" stroke-width="3"/><path d="M9 17q6-1 10 2M9 24q6-1 10 2M29 19q5-3 10-2M29 26q5-3 10-2" fill="none" stroke="${I}" stroke-width="2"/>`,
  'Art': `<path d="M24 5C11 5 4 14 4 24s8 19 18 19c6 0 3-6 5-9s17 2 17-11C44 12 36 5 24 5z" fill="#f4dfb8"/><circle cx="15" cy="17" r="4" fill="#ff5a4e"/><circle cx="26" cy="13" r="4" fill="#ffc83d"/><circle cx="36" cy="20" r="4" fill="#37a6e6"/><circle cx="13" cy="29" r="4" fill="#4fbf74"/>`,
  'Technology': `<rect x="8" y="9" width="32" height="23" rx="3" fill="${I}"/><rect x="11" y="12" width="26" height="17" fill="#5fe0c8"/><path d="M17 17l-4 4 4 4M27 17l4 4-4 4M24 15l-3 12" fill="none" stroke="${I}" stroke-width="2.500"/><path d="M3 34h42l-3 7H6z" fill="#dbe6ee"/>`,
  'Space': `<path d="M24 3q12 9 10 27H14Q12 12 24 3z" fill="#fffaf0"/><path d="M24 3q12 9 10 27h-7q3-16-3-27z" fill="#cfd8e6"/><circle cx="24" cy="18" r="4.500" fill="#37a6e6" stroke="${I}" stroke-width="2"/><path d="M14 22L6 34l8-2zM34 22l8 12-8-2z" fill="#ff5a4e"/><path d="M18 32h12q-1 9-6 13-5-4-6-13z" fill="#ffb02e"/>`,
  'Mythology': `<path d="M28 3L9 27h12l-4 18 22-27H26z" fill="#ffd84a"/><path d="M28 3l-9 20h7l-9 22 22-27H26z" fill="#ef9f17"/>`,
  'Video Games': `<path d="M14 14h20q10 0 11 14 1 12-6 12-4 0-8-7H17q-4 7-8 7-7 0-6-12 1-14 11-14z" fill="${I}"/><path d="M15 19v10M10 24h10" stroke="#fff" stroke-width="4"/><circle cx="32" cy="27" r="3" fill="#ff5a4e"/><circle cx="37" cy="21" r="3" fill="#ffc83d"/>`,
  'Words & Language': `<path d="M4 6h27v20H17l-8 8v-8H4z" fill="#fffaf0"/><path d="M20 18h24v19h-5v7l-8-7H20z" fill="#37a6e6"/><path d="M11 22l6-13 6 13M13 18h8" fill="none" stroke="${I}" stroke-width="3"/><path d="M28 24h9M28 30h6" stroke="#fff" stroke-width="3"/>`,
  'Human Body': `<path d="M24 43Q4 30 4 17 5 6 15 6q6 0 9 6 3-6 9-6 10 0 11 11 0 13-20 26z" fill="#e8344a"/><path d="M5 23h12l4-9 6 17 4-8h12" fill="none" stroke="#fff" stroke-width="3"/>`,
  'Math & Numbers': `<rect x="8" y="4" width="32" height="40" rx="5" fill="#24508f"/><rect x="13" y="9" width="22" height="9" rx="2" fill="#c8f0c0"/>${[0,1,2].map(r => [0,1,2].map(c => `<circle cx="${16 + c * 8}" cy="${25 + r * 6.5}" r="2.600" fill="${c === 2 ? '#ffc83d' : '#fff'}"/>`).join('')).join('')}`,
  'Inventions': `<path d="M20 4h8l1 6 4 2 5-3 5 7-4 4v5l4 4-5 7-5-3-4 2-1 6h-8l-1-6-4-2-5 3-5-7 4-4v-5l-4-4 5-7 5 3 4-2z" fill="#8f9fb3"/><path d="M28 4l1 6 4 2 5-3 5 7-4 4v5l4 4-5 7-5-3-4 2-1 6h-4V4z" fill="#66778d"/><circle cx="24" cy="23" r="7" fill="#ffc83d"/>`
};
Object.assign(ICON, {
  'The Office': `<rect x="9" y="5" width="30" height="38" rx="3" fill="#fffaf0"/><path d="M14 13h20M14 20h20M14 27h13" stroke="#8f9fb3" stroke-width="3"/><path d="M31 30h12v6q0 7-6 7t-6-7z" fill="#e0533d"/><path d="M43 32q5 0 3 5-1 2-4 2" fill="none" stroke="#e0533d" stroke-width="2.5"/>`,
  'South Park': `<path d="M2 42L17 12l9 15 6-9 14 24z" fill="#58b6ff"/><path d="M17 12l6 10-5 3-4-3-4 2zM32 18l5 9-5 2-4-3z" fill="#fff"/><path d="M8 42v-9l-4 0 6-10 6 10h-4v9z" fill="#1c7a52"/>`,
  'Star Wars': `<circle cx="17" cy="15" r="9" fill="#ffd84a"/><circle cx="33" cy="11" r="6" fill="#ff8a5c"/><path d="M2 34q12-9 24-3t20-2v14H2z" fill="#e9a04a"/><path d="M2 38q14-6 26 0t18 0v6H2z" fill="#c47a2c"/>`,
  'Harry Potter': `<path d="M6 42L30 18" stroke="#8a5a2a" stroke-width="5" stroke-linecap="round"/><path d="M35 3l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffd84a"/><path d="M13 8l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500zM38 30l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#b58cff"/>`,
  'Friends': `<path d="M6 24q0-8 7-8v12h22V16q7 0 7 8v14H6z" fill="#e8823a"/><path d="M13 12q0-4 4-4h14q4 0 4 4v14H13z" fill="#ffa95c"/><path d="M6 34h36v5H6z" fill="#b3561b"/><path d="M10 39v5M38 39v5" stroke="#1a2233" stroke-width="4"/>`,
  'Disney': `<path d="M6 43V25h6v-8l4-8 4 8v5h8v-5l4-8 4 8v8h6v18z" fill="#8fa8ff"/><path d="M16 9l4 8h-8zM32 9l4 8h-8zM24 4l5 12H19z" fill="#ff7fbb"/><path d="M20 43v-9q4-5 8 0v9z" fill="#1a2233"/><path d="M36 22h6v21h-6z" fill="#0002"/>`,
  'Marvel': `<path d="M24 3l17 6v13q0 15-17 23Q7 37 7 22V9z" fill="#e0233a"/><path d="M24 3l17 6v13q0 15-17 23z" fill="#a8142a"/><path d="M26 11L15 27h8l-3 11 13-17h-8z" fill="#ffd84a"/>`,
  '90s Nostalgia': `<rect x="3" y="10" width="42" height="28" rx="4" fill="#59c9c0"/><rect x="8" y="14" width="32" height="13" rx="2" fill="#fffaf0"/><circle cx="17" cy="20.500" r="4" fill="#1a2233"/><circle cx="31" cy="20.500" r="4" fill="#1a2233"/><path d="M13 38l3-8h16l3 8z" fill="#ff7fbb"/>`,
  'Holidays': `<rect x="7" y="20" width="34" height="23" rx="2" fill="#e0233a"/><path d="M4 14h40v8H4z" fill="#ff5a5a"/><path d="M20 14h8v29h-8z" fill="#ffd84a"/><path d="M24 14Q10 12 12 6q5-5 12 8 7-13 12-8 2 6-12 8z" fill="none" stroke="#ffd84a" stroke-width="4"/>`,
  'Brands & Logos': `<path d="M5 8h20l19 19-17 17L5 25z" fill="#ffb02e"/><path d="M25 8l19 19-17 17-5-5 13-12z" fill="#d98200"/><circle cx="14" cy="17" r="4" fill="#1a2233"/>`,
  'Pop Culture This Year': `<rect x="12" y="3" width="24" height="42" rx="5" fill="#1a2233"/><rect x="15" y="8" width="18" height="30" fill="#ff7fbb"/><path d="M24 31q-9-6-7-11 3-4 7 1 4-5 7-1 2 5-7 11z" fill="#fff"/>`,
  'The Simpsons': `<circle cx="24" cy="25" r="18" fill="#ff9fcb"/><circle cx="24" cy="25" r="18" fill="none" stroke="#d98a3d" stroke-width="4"/><circle cx="24" cy="25" r="6" fill="#d98a3d"/><path d="M13 18l4 2M30 13l3 3M35 27l-4 1M28 38l-1-4M14 32l4-2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  'Flags': `<path d="M10 4v41" stroke="#1a2233" stroke-width="4"/><path d="M12 6q9-5 16 0t15 0v22q-8 5-15 0t-16 0z" fill="#e0233a"/><path d="M12 13q9-5 16 0t15 0v7q-8 5-15 0t-16 0z" fill="#fff"/>`,
  'Name That Tune': `<path d="M6 28a18 18 0 0 1 36 0" fill="none" stroke="#1a2233" stroke-width="5"/><rect x="3" y="25" width="11" height="17" rx="4" fill="#e0233a"/><rect x="34" y="25" width="11" height="17" rx="4" fill="#e0233a"/><path d="M21 21l9-2v13a3 3 0 1 1-2-3v-6l-5 1v9a3 3 0 1 1-2-3z" fill="#37a6e6"/>`,
  'Movies Through the Decades': `<circle cx="22" cy="23" r="18" fill="#1a2233"/><circle cx="22" cy="12" r="4.500" fill="#ffd84a"/><circle cx="22" cy="34" r="4.500" fill="#ffd84a"/><circle cx="11" cy="23" r="4.500" fill="#ffd84a"/><circle cx="33" cy="23" r="4.500" fill="#ffd84a"/><path d="M22 41h24" stroke="#1a2233" stroke-width="5"/>`,
  'Famous Landmarks': `<path d="M24 3l3 16 7 24h-7q-3-9-6 0h-7l7-24z" fill="#37a6e6"/><path d="M24 3l3 16 7 24h-5L24 20z" fill="#1f76b5"/><path d="M16 27h16v4H15z" fill="#1a2233"/>`,
  'Animal Close-ups': `<path d="M3 24Q24 4 45 24 24 44 3 24z" fill="#7bd36b"/><circle cx="24" cy="24" r="11" fill="#ffd84a"/><path d="M24 13q5 11 0 22-5-11 0-22z" fill="#1a2233"/>`,
  'Zoomed-in Objects': `<circle cx="20" cy="20" r="14" fill="#bdf0f5"/><circle cx="20" cy="20" r="14" fill="none" stroke="#1a2233" stroke-width="5"/><path d="M31 31l12 12" stroke="#e0533d" stroke-width="7" stroke-linecap="round"/><path d="M12 18q2-7 9-7" fill="none" stroke="#fff" stroke-width="3"/>`,
  'Faces from History': `<rect x="6" y="3" width="36" height="42" rx="3" fill="#d98a12"/><rect x="11" y="8" width="26" height="32" fill="#bdd9d2"/><circle cx="24" cy="20" r="7" fill="#f0b48a"/><path d="M12 40q0-12 12-12t12 12z" fill="#24508f"/><path d="M15 14h18l-4-6H19z" fill="#1a2233"/>`,
  'Guess the Decade': `<path d="M8 4h32v6q-2 9-13 14 11 5 13 14v6H8v-6q2-9 13-14Q10 19 8 10z" fill="#eaf6ff"/><path d="M14 13h20q-4 6-10 9-6-3-10-9zM13 40q2-7 11-11 9 4 11 11z" fill="#ff8a3d"/><path d="M6 2h36v5H6zM6 41h36v5H6z" fill="#8a5a2a"/>`,
  'Logo Shapes': `<path d="M4 42L16 21l12 21z" fill="#37a6e6"/><circle cx="33" cy="14" r="10" fill="#ff5a4e"/><rect x="29" y="28" width="15" height="15" rx="2" fill="#ffc83d"/><path d="M12 3l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#4fbf74"/>`,
  'Random': `<rect x="4" y="16" width="26" height="26" rx="6" fill="#fff"/><rect x="21" y="5" width="23" height="23" rx="6" fill="#e0233a"/><circle cx="11" cy="23" r="2.500" fill="#1a2233"/><circle cx="23" cy="35" r="2.500" fill="#1a2233"/><circle cx="17" cy="29" r="2.500" fill="#1a2233"/><circle cx="28" cy="12" r="2.500" fill="#fff"/><circle cx="37" cy="21" r="2.500" fill="#fff"/>`
});
const EMO = `<circle cx="24" cy="24" r="20" fill="#ffd84a"/><circle cx="17" cy="20" r="3" fill="#1a2233"/><circle cx="31" cy="20" r="3" fill="#1a2233"/><path d="M13 28h22q-2 11-11 11T13 28z" fill="#8e1f33"/>`;
const icon = (c, x = 0, y = 0, s = 48) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${ICON[c] || (/^Emoji/.test(c) ? EMO : ICON.Books)}</svg>`;
const DAY = new Date(), MON = DAY.toLocaleDateString('en-US', {month: 'short'}), WKD = DAY.toLocaleDateString('en-US', {weekday: 'long'});


/* ---------- Trivia Town ---------- */
const lamps = (x, y, w, h, n, m) => { let s = '', k = 0; const p = (a, b) => s += `<circle class="lb l${k++ % 2}" cx="${a}" cy="${b}" r="2.6"/>`;
  for (let i = 0; i <= n; i++) p(x + w * i / n, y); for (let i = 1; i <= m; i++) p(x + w, y + h * i / (m + 1)); for (let i = n; i >= 0; i--) p(x + w * i / n, y + h); for (let i = m; i > 0; i--) p(x, y + h * i / (m + 1)); return s; };
const win = (x, y, w, h, on = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${on ? '#ffdf8a' : '#1d3a52'}"/>${on ? `<path d="M${x} ${y + h}v-${h * .45}l${w}-${h * .3}v${h * .75}z" fill="#ffb84a"/>` : ''}<path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#14283a" stroke-width="2"/>`;
const T = (x, y, s, t, f = '#fff', font = 'Lilita One', extra = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" font-family="${font}" text-anchor="middle" ${extra}>${t}</text>`;
const B = (go, label, x, y, s, body, door = 0) => `<g class="bld b-${go}" data-go="${go}" data-door="${x + door * s}" data-y="${y}" role="button" tabindex="0" aria-label="${label}" transform="translate(${x} ${y}) scale(${s})"><g class="bi">${body}</g></g>`;

const studio = `<path d="M-92 0v-150h22v-34h28v-26h84v26h28v34h22V0z" fill="#d8452f"/><path d="M48 0v-210h-6 0v26h28v34h22V0z" fill="#a82d25"/>
  <path d="M-92-150h22v6h-22zM-70-184h28v6h-28zM-42-210h84v6h-84zM42-184h28v6H42zM70-150h22v6H70z" fill="#ffd27a"/>
  <path d="M0-210v-34" stroke="#ffd27a" stroke-width="4"/><g class="star"><path d="M0-268l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z" fill="#ffe59a"/></g>
  ${win(-82, -136, 14, 20)}${win(68, -136, 14, 20)}${win(-82, -104, 14, 20, 0)}${win(68, -104, 14, 20)}
  <rect x="-62" y="-176" width="124" height="96" rx="14" fill="#5d1018"/><rect x="-62" y="-176" width="124" height="96" rx="14" fill="none" stroke="#ffc83d" stroke-width="5"/>${lamps(-62, -176, 124, 96, 8, 5)}
  ${T(0, -117, 49, 'PLAY', '#fff3c9', 'Lilita One', 'class="neon" stroke="#ff9a3d" stroke-width="2.500" paint-order="stroke"')}${T(0, -93, 17, 'solo game', '#ffd27a')}
  <path d="M-58-66H58l8 14H-66z" fill="#ffc83d"/><path d="M-66-52H66v6H-66z" fill="#c07d12"/><rect x="-44" y="-46" width="88" height="46" fill="#3a0a12"/><path class="glow" d="M-40-42h38V0h-38zM2-42h38V0H2z" fill="#ffe08a"/><path d="M-40-42h10V0h-10zM30-42h10V0H30z" fill="#b3213a"/><circle cx="-8" cy="-20" r="2.500" fill="#8a5a10"/><circle cx="8" cy="-20" r="2.500" fill="#8a5a10"/>
  <path d="M-30 0h60l10 12h-80z" fill="#d7263d"/><path d="M-56 0v-14M56 0v-14" stroke="#ffc83d" stroke-width="4"/>`;
const theater = `<path d="M-72 0v-104q72-36 144 0V0z" fill="#1f8f8f"/><path d="M46 0v-117q14 4 26 13V0z" fill="#136468"/><path d="M-72-104q72-36 144 0v8q-72-36-144 0z" fill="#ffe2a8"/>
  <path d="M-50-106h10V-60h-10zM40-106h10V-60H40z" fill="#0f5256"/>${win(-34, -104, 16, 22)}${win(-8, -108, 16, 26)}${win(18, -104, 16, 22)}
  <path d="M-80-78H80v38H-80z" fill="#fffaf0"/><path d="M-80-78H80v38H-80z" fill="none" stroke="#e8432f" stroke-width="5"/>${T(0, -50, 25, 'HOST LIVE', '#1a2233', 'Lilita One')}${lamps(-80, -78, 160, 38, 11, 1)}
  <rect x="-52" y="-37" width="104" height="37" fill="#0b3b40"/><path class="glow" d="M-20-34h40V0h-40z" fill="#ffe08a"/><path d="M-20-34h8V0h-8zM12-34h8V0h-8z" fill="#c23a2c"/><rect x="-46" y="-32" width="18" height="24" fill="#ff8a5c"/><circle cx="-37" cy="-22" r="5" fill="#fff3da"/><rect x="28" y="-32" width="18" height="24" fill="#5ec8e5"/><path d="M37-29l7 14H30z" fill="#fff3da"/>`;
const flagUS = () => window.TT_drawFlag ? `<path d="M0-122v-50" stroke="#ffe2a8" stroke-width="3"/><circle cy="-173" r="3" fill="#ffc83d"/><g class="usf">${TT_drawFlag('us').replace('<svg', '<svg x="1" y="-170" width="40" height="27"')}</g>` : '';
const booth = `<path d="M-27 0v-84q27-16 54 0V0z" fill="#e23b32"/><path d="M15 0v-91q7 2 12 7V0z" fill="#a82620"/><rect x="-27" y="-82" width="54" height="17" fill="#fffaf0"/>${T(0, -68.5, 15, 'JOIN', '#b3251f')}
  <rect class="glow" x="-20" y="-60" width="40" height="53" rx="3" fill="#ffe9a8"/><path d="M-20-43h40M-20-25h40M-7-60v53M7-60v53" stroke="#e23b32" stroke-width="3"/><path d="M-6-50h12v17H-6z" fill="#1a2233"/><path d="M-3-46h6M-3-41h6" stroke="#5fe0c8" stroke-width="2.500"/><rect x="-31" y="-5" width="62" height="6" fill="#8e1f1a"/>`;
const arcade = `<path d="M-72 0v-112h144V0z" fill="#f0a72c"/><path d="M52 0v-112h20V0z" fill="#b97512"/><path d="M-76-112H76v-8H-76z" fill="#fff0c4"/>
  <path d="M-62-124h124v-30H-62z" fill="#12324a"/><path d="M-62-124h124v-30H-62z" fill="none" stroke="#5fe0e8" stroke-width="3" class="neon2"/>${T(0, -131, 21, 'MINI GAMES', '#b8fbff', 'Lilita One', 'class="neon2"')}<path d="M-40-120v8M40-120v8" stroke="#12324a" stroke-width="5"/>
  <rect x="-60" y="-98" width="34" height="34" rx="4" fill="#1a2233"/><path d="M-50-92h14v6h6v8h-26v-8h6zM-52-74h4v5h-4zM-38-74h4v5h-4z" fill="#8cf08c"/><rect x="-17" y="-98" width="34" height="34" rx="4" fill="#1a2233"/><path d="M0-94l12 13L0-68l-12-13z" fill="#ff5a6e"/><rect x="26" y="-98" width="34" height="34" rx="4" fill="#1a2233"/><path d="M43-70a10 10 0 1 1 9-15l-9 5 9 5q-3 5-9 5z" fill="#ffd84a"/>
  <path d="M-66-56H66l6 12H-72z" fill="#e8432f"/><path d="M-44-56h22l-3 12h-24zM0-56h22l2 12H0zM44-56h22l6 12H47z" fill="#fff3da"/><rect x="-58" y="-44" width="70" height="44" fill="#4a2508"/><path class="glow" d="M-54-40h62V0h-62z" fill="#ffdf8a"/>
  <path d="M-46 0v-28h14V0zM-26 0v-28h14V0zM-6 0v-28H8V0z" fill="#24508f"/><path d="M-44-25h10v9h-10z" fill="#5fe0c8"/><path d="M-24-25h10v9h-10z" fill="#ff7fbb"/><path d="M-4-25H6v9H-4z" fill="#8cf08c"/><rect x="24" y="-40" width="32" height="40" fill="#8a3b1c"/><rect x="29" y="-35" width="22" height="18" fill="#ffdf8a"/>`;
const hands = (() => { const h = DAY.getHours() % 12 * 30 + DAY.getMinutes() / 2, m = DAY.getMinutes() * 6; return `<path d="M0 0v-11" transform="rotate(${h})" stroke="#1a2233" stroke-width="4" stroke-linecap="round"/><path d="M0 0v-17" transform="rotate(${m})" stroke="#1a2233" stroke-width="2.800" stroke-linecap="round"/>`; })();
const clock = `<path d="M-28 0v-150h56V0z" fill="#efe0bd"/><path d="M12 0v-150h16V0z" fill="#c4a877"/><path d="M-34-150h68v-8h-68z" fill="#8a5a2a"/><path d="M-32-158L0-204l32 46z" fill="#1c6e7a"/><path d="M0-204l32 46H14z" fill="#124b56"/><path d="M0-204v-16" stroke="#ffd27a" stroke-width="3"/><path d="M0-220l16 5-16 6z" fill="#ff5a4e"/>
  <circle cy="-122" r="25" fill="#8a5a2a"/><circle class="glow" cy="-122" r="21" fill="#fff6d8"/><g transform="translate(0 -122)">${[0, 90, 180, 270].map(r => `<path d="M0-18v4" transform="rotate(${r})" stroke="#1a2233" stroke-width="2.500"/>`).join('')}${hands}</g>
  <rect x="-36" y="-88" width="72" height="35" rx="4" fill="#d7263d"/><rect x="-36" y="-88" width="72" height="35" rx="4" fill="none" stroke="#ffe2a8" stroke-width="2.500"/>${T(0, -72, 17, 'DAILY')}${T(0, -58, 13, '@DAY@', '#ffe2a8', 'Nunito', 'font-weight="900"')}${win(-20, -44, 12, 18)}${win(5, -44, 12, 18)}<path d="M-10 0v-18q10-9 20 0V0z" fill="#8a5a2a"/>`;
const hall = `<path d="M-52-72L0-104l52 32z" fill="#fff0d2"/><path d="M0-104l52 32H30z" fill="#d3b98c"/><rect x="-56" y="-72" width="112" height="21" fill="#24508f"/>${T(0, -56, 16, 'CHAMPIONS', '#ffe59a')}<path d="M-50-51H50V-8H-50z" fill="#8f6f45"/><path class="glow" d="M-13-44h26v36h-26z" fill="#ffe08a"/>
  ${[-44, -24, 16, 36].map(x => `<path d="M${x}-51h9v43h-9z" fill="#fff0d2"/><path d="M${x + 6}-51h3v43h-3z" fill="#d3b98c"/>`).join('')}<path d="M-56-8H56V0H-56z" fill="#e6d0a6"/><path d="M-8-92H8q0 9-5 11v4h-6v-4q-5-2-5-11z" fill="#ffb92e"/>`;
const work = `<path d="M-40 0v-58h80V0z" fill="#5a86c4"/><path d="M24 0v-58h16V0z" fill="#3c62a0"/><path d="M-46-58L0-90l46 32z" fill="#3a2b4a"/><rect x="-37" y="-58" width="74" height="31" rx="3" fill="#fffaf0"/>${T(0, -44, 13, 'WRITE', '#24508f')}${T(0, -31, 13, 'YOUR OWN', '#24508f')}<path class="glow" d="M-30-22h26V0h-26z" fill="#ffdf8a"/>${win(4, -21, 18, 14)}<path d="M18-92l8 8 20-26-7-6z" fill="#ffc83d"/><path d="M18-92l8 8-11 4z" fill="#1a2233"/>`;
const alley = `<path d="M-17 0v-96h34V0z" fill="#101a26"/><path d="M-11 0v-44h22V0z" fill="#4a1f2a"/><path d="M-8-4v-36H8v36z" fill="#3a1520"/><rect x="-7" y="-36" width="14" height="6" rx="1.500" fill="#0a0507"/><g class="eyes"><circle cx="-3" cy="-33" r="1.800" fill="#ffe59a"/><circle cx="3" cy="-33" r="1.800" fill="#ffe59a"/></g><path d="M0-58l9-8H-9z" fill="#7a5a20"/><path class="glow" d="M-8-58H8l8 30h-32z" fill="#ffb84a26"/><circle cx="7" cy="-18" r="1.600" fill="#d4a84b"/>`;
const cart = `<path d="M-27-26h54v22h-54z" fill="#fffaf0"/><path d="M-27-18h54v14h-54z" fill="#e8432f"/>${T(0, -6.500, 11.500, 'COFFEE', '#fff')}<path d="M-25-26v-24M25-26v-24" stroke="#8a5a2a" stroke-width="3"/><path d="M-33-48l6-12h54l6 12z" fill="#ffc83d"/><path d="M-13-60h13v12h-15zM14-60h13l6 12H15z" fill="#fffaf0"/><path d="M-6-34h11v8H-6z" fill="#24508f"/><path d="M5-32q5 2 0 5" fill="none" stroke="#24508f" stroke-width="2"/><path class="steam" d="M-2-38q-3-4 0-7t0-7" fill="none" stroke="#fff" stroke-width="1.800"/><circle cx="-15" cy="-2" r="6" fill="#1a2233"/><circle cx="15" cy="-2" r="6" fill="#1a2233"/>`;
const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0h6v-26h-6z" fill="#4a2c1a"/><circle cy="-36" r="18" fill="#22715a"/><circle cx="-11" cy="-26" r="12" fill="#22715a"/><path d="M6-53a18 18 0 0 1-6 35q16-12 6-35z" fill="#17503f"/></g>`;
const lamp = (x, y) => `<g transform="translate(${x} ${y})"><circle class="glow" cy="-52" r="17" fill="#ffdf8a33"/><path d="M0 0v-46" stroke="#14212e" stroke-width="3.500"/><path d="M-6-46H6l3-13H-9z" fill="#ffe9a8"/><path d="M-10-59h20l-6-6h-8z" fill="#14212e"/></g>`;
const star = (n, w, h) => { let s = '', r = 9; const R = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) s += `<circle class="${i % 3 ? '' : 'tw'}" cx="${R() * w | 0}" cy="${R() * h | 0}" r="${(.7 + R() * 1.300).toFixed(1)}" fill="#fff6d8"/>`; return s; };
const sign = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" class="tsign"><path d="M-120 8l-12 62M-50 8l-8 62M50 8l8 62M120 8l12 62M-128 40h256M-122 10l70 56M122 10L52 66M-50 10L54 66" stroke="#173043" stroke-width="4" fill="none"/>
  <g font-family="Lilita One" text-anchor="middle" font-size="86"><text x="-6" y="-44" fill="#8a4a00" stroke="#8a4a00" stroke-width="10" stroke-linejoin="round" transform="translate(4 6)">Trivia</text><text x="-6" y="-44" fill="#ffd54a" stroke="#fff3c9" stroke-width="5" paint-order="stroke" stroke-linejoin="round">Trivia</text>
  <text x="10" y="28" fill="#0b4a5a" stroke="#0b4a5a" stroke-width="10" stroke-linejoin="round" transform="translate(4 6)">Time</text><text x="10" y="28" fill="#5fe0f2" stroke="#e6fcff" stroke-width="5" paint-order="stroke" stroke-linejoin="round">Time</text></g></g>`;

const scene = (wide, me) => { const V = wide ? [1200, 660] : [400, 720], gy = wide ? 560 : 610, sky = wide ? 0 : Math.max(0, Math.min(190, 400 * (innerHeight) / innerWidth - 720));
  const P = wide ? {sign: [250, 185, 1.22], daily: [470, 440, 1.15], season: [148, 468, 1.18], custom: [1085, 455, 1.15], cats: [625, 548, 1.28], host: [330, 560, 1.28], join: [466, 566, 1.16], games: [885, 560, 1.28], spk: [1004, 560, 1.16], kofi: [1090, 606, 1.25]}
    : {sign: [200, 132 - sky * .42, .9 + sky / 900], daily: [53, 392, .98], season: [335, 352, .98], custom: [352, 462, .95], cats: [186, 480, 1], host: [75, 610, .88], join: [184, 614, .92], games: [310, 610, .95], spk: [225, 608, .92], kofi: [342, 664, .95]};
  const b = (k, lab, body, door) => B(k, lab, ...P[k], body, door);
  return `<svg class="town" viewBox="0 0 ${V.join(' ')}" preserveAspectRatio="xMidYMax meet">
    <g class="sky"><g transform="translate(0 ${-sky})">${star(wide ? 90 : 52, V[0], V[1] * .42 + sky)}</g><g transform="translate(${wide ? '1060 110' : `346 ${112 - sky * .6}`})"><circle r="${wide ? 46 : 25}" fill="#fff0c8"/><circle cx="${wide ? 16 : 9}" cy="${wide ? -8 : -5}" r="${wide ? 40 : 22}" fill="#14384f"/></g></g>
    <path d="M-900 ${gy - 300}Q-200 ${gy - 360} ${V[0] * .25} ${gy - 330}T${V[0] * .75} ${gy - 320}T${V[0] + 900} ${gy - 330}V${gy}H-900z" fill="#2a6473"/>
    <path d="M-900 ${gy - 210}Q0 ${gy - 290} ${V[0] * .4} ${gy - 215}T${V[0] + 900} ${gy - 270}V${gy}H-900z" fill="#1f5060"/>
    <path d="M-900 ${gy - 110}Q0 ${gy - 165} ${V[0] * .5} ${gy - 125}T${V[0] + 900} ${gy - 150}V${gy}H-900z" fill="#173f4e"/>
    ${sign(...P.sign)}
    ${wide ? tree(60, 430, 1.3) + tree(170, 455, 1) + tree(980, 440, 1.1) + tree(1180, 470, 1.5) + tree(715, 410, .8) : tree(118, 382, .8) + tree(262, 350, .75) + tree(18, 478, 1) + tree(394, 372, .8)}
    ${b('daily', 'Daily challenge', clock.replace('@DAY@', me.played ? me.dscore.toLocaleString() + ' pts' : `${MON} ${DAY.getDate()}`))}${b('season', 'Season board and badges', hall)}${b('custom', 'Custom rounds', work, -17)}
    ${b('cats', 'Play solo', studio)}
    <path d="M-900 ${gy - 8}H${V[0] + 900}V${gy + 16}H-900z" fill="#c2a985"/><path d="M-900 ${gy + 12}H${V[0] + 900}v7H-900z" fill="#8d7757"/><path d="M-900 ${gy + 19}H${V[0] + 900}V${V[1] + 400}H-900z" fill="#263846"/><path d="M-900 ${gy + (wide ? 62 : 66)}H${V[0] + 900}" stroke="#ffdf8a" stroke-width="4" stroke-dasharray="30 24"/>
    ${b('spk', 'A dark alley door', alley)}${b('host', 'Host a live game', flagUS() + theater)}${b('games', 'Mini games', arcade, -20)}${b('join', 'Join with a code', booth)}
    ${wide ? lamp(212, 568) + lamp(756, 568) + lamp(1150, 568) : lamp(151, 616) + lamp(396, 616)}
    <g class="car"><path d="M-50-8q0-16 16-17l12-16h34l15 16q20 1 21 17z" fill="#ffc83d"/><path d="M-18-26l9-11h9v11zM5-37h6l11 11H5z" fill="#bdf0f5"/><path d="M-50-8H48v5H-50z" fill="#c98a12"/><circle cx="-27" cy="-3" r="8" fill="#10181f"/><circle cx="26" cy="-3" r="8" fill="#10181f"/><circle cx="-27" cy="-3" r="3" fill="#dbe6ee"/><circle cx="26" cy="-3" r="3" fill="#dbe6ee"/>${T(1, -12, 9, 'TAXI', '#1a2233')}</g>
    ${b('kofi', 'Support TriviaTime', cart)}
    ${person('nova', wide ? 740 : 268, gy + 12, wide ? .78 : .62, 'p2')}${person('robo', wide ? 200 : 128, gy + 14, wide ? .78 : .62, 'p3')}
    ${person(me.avatar, wide ? 625 : 150, gy + (wide ? 34 : 44), wide ? 1.050 : .85, 'you')}${tick(wide ? 545 : 52, gy + (wide ? 44 : 74), wide ? .68 : .55, 'hi')}
  </svg>`; };


/* ---------- the stage ---------- */
const bulbs = (x, y, w, h, n, m) => { let s = '', k = 0; const p = (a, b) => s += `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="7" fill="#5b1d06"/><circle class="bl b${k++ % 3}" cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="5.500"/>`;
  for (let i = 0; i < n; i++) p(x + w * i / n, y); for (let i = 0; i < m; i++) p(x + w, y + h * i / m); for (let i = n; i > 0; i--) p(x + w * i / n, y + h); for (let i = m; i > 0; i--) p(x, y + h * i / m); return s; };
const word = (t, x, y, a, b, c, d) => `<g transform="translate(${x} ${y}) rotate(-4)" font-family="Lilita One" font-size="118" text-anchor="middle"><text y="9" fill="${d}" stroke="#2b0613" stroke-width="22" stroke-linejoin="round">${t}</text><text y="9" fill="${c}" stroke="${c}" stroke-width="5">${t}</text><text fill="url(#${a})" stroke="${b}" stroke-width="2">${t}</text></g>`;
const marquee = `<svg class="marq" viewBox="0 0 520 330" role="img" aria-label="TriviaTime"><defs><linearGradient id="gy" x2="0" y2="1"><stop stop-color="#ffec8f"/><stop offset=".55" stop-color="#ffc52e"/><stop offset=".56" stop-color="#ffb114"/><stop offset="1" stop-color="#ff9d0a"/></linearGradient><linearGradient id="gc" x2="0" y2="1"><stop stop-color="#c9f8ff"/><stop offset=".55" stop-color="#4fd9f5"/><stop offset=".56" stop-color="#2cc0e6"/><stop offset="1" stop-color="#18a3d3"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffe9a0"/><stop offset=".5" stop-color="#e0a021"/><stop offset="1" stop-color="#a8660a"/></linearGradient><radialGradient id="red"><stop stop-color="#d1173f"/><stop offset="1" stop-color="#6b0822"/></radialGradient></defs>
  <path d="M90 0v24M430 0v24" stroke="#e0a021" stroke-width="7"/><rect x="6" y="18" width="508" height="290" rx="44" fill="#4f0518"/><rect x="6" y="12" width="508" height="288" rx="44" fill="url(#gold)"/><rect x="16" y="22" width="488" height="268" rx="36" fill="#3a0a08"/>${bulbs(30, 36, 460, 240, 12, 6)}<rect x="46" y="52" width="428" height="208" rx="20" fill="url(#red)" stroke="#ffd15c" stroke-width="3"/>${word('Trivia', 252, 146, 'gy', '#fff6c9', '#b86a00', '#b86a00')}${word('Time', 272, 244, 'gc', '#eafdff', '#0c6c94', '#0c6c94')}
  <path class="spk" d="M428 78l5 14 14 5-14 5-5 14-5-14-14-5 14-5z" fill="#fff"/><path class="spk s2" d="M92 200l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#fff"/></svg>`;
const curtain = side => `<svg class="curt ${side}" viewBox="0 0 120 800" preserveAspectRatio="none" aria-hidden="true">${[...Array(5)].map((_, i) => `<path d="M${i * 24} 0h24v${790 - i * 6}q-12 12-24 0z" fill="url(#cf${i % 2}${side})"/>`).join('')}<defs>${[0, 1].map(k => `<linearGradient id="cf${k}${side}"><stop stop-color="#5e0519"/><stop offset=".5" stop-color="${k ? '#b4112f' : '#d01a3a'}"/><stop offset="1" stop-color="#5e0519"/></linearGradient>`).join('')}</defs></svg>`;
const stage = `<div class="beams" aria-hidden="true"><i></i><i></i><i></i><i></i></div>${curtain('L')}${curtain('R')}<svg class="val" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h600v30q-50 34-100 0-50 34-100 0-50 34-100 0-50 34-100 0-50 34-100 0-50 34-100 0z" fill="#a30e2b"/><path d="M0 28q50 34 100 0 50 34 100 0 50 34 100 0 50 34 100 0 50 34 100 0 50 34 100 0" fill="none" stroke="#ffc83d" stroke-width="5"/></svg><div class="floor" aria-hidden="true"></div>`;
const crowd = (wd = innerWidth, n = Math.ceil(wd / 44)) => `<svg class="aud" viewBox="0 0 ${wd} 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${[...Array(n)].map((_, i) => { const x = i * 44, h = 50 + (i * 37) % 20; return `<g class="hd h${i % 4}"><circle cx="${x + 20}" cy="${h}" r="${17 + i % 3}" fill="#1c0410"/><path d="M${x - 12} 100q2-38 32-34 30-4 32 34z" fill="#1c0410"/>${i % 4 === 1 ? `<path d="M${x + 44} ${h + 30}l8-44" stroke="#1c0410" stroke-width="9" stroke-linecap="round"/><path d="M${x + 42} ${h - 16}h20v-22q-3-5-6 0v8-20q-4-6-8 0v20z" fill="#ffc83d"/>` : ''}</g>`; }).join('')}</svg>`;

/* ---------- glue: swaps the drawing of a few screens, keeps every real button ---------- */
let A = null, more = false, wheelKey = '', wheelSet = [], rot = 0, busy = false;
const WC = ['#d3163a', '#c27a00', '#1580b8', '#d9500f', '#12806a', '#a82b78'];
const isWide = () => innerWidth > innerHeight * 1.1;
const bodyOf = (id, cls = 'cheer') => `<svg class="stand" viewBox="-34 -84 68 90" aria-hidden="true">${person(id || 'ace', 0, 0, 1, cls)}</svg>`;
const host = (mood = 'hi', cls = '') => `<svg class="tk ${cls}" viewBox="-60 -152 120 160" aria-hidden="true">${tick(0, 0, 1, mood)}</svg>`;
const say = (h, p) => { let t = $('#tt-say'); if (!t) { t = document.createElement('div'); t.id = 'tt-say'; t.setAttribute('role', 'status'); document.body.append(t); } t.innerHTML = `<b>${h}</b><span>${p}</span>`; void t.offsetWidth; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 4200); };
const real = {cats: '<button data-go="setup">Play solo</button>', host: '<button data-act="mp" data-mode="host">Host a game</button>', join: '<button data-act="mp" data-mode="join">Join with a code</button>', daily: '<button data-act="daily">Daily challenge</button>', season: '<button data-act="boards">Season</button>', custom: '<button data-go="custom">Custom rounds</button>', games: '<button data-act="games">Mini games</button>', kofi: '<button data-act="kofi">Support TriviaTime</button>'};
const menuI = '<svg viewBox="0 0 24 24"><path d="M3 5h18v3H3zm0 6h18v3H3zm0 6h18v3H3z"/></svg>';

function home() {
  const s = A.S(), dm = A.store.get('tt_daily', {}), played = dm.date === A.today(), on = A.store.get('tt_music', true) && !A.muted(), best = A.best();
  return `<section class="screen townhome${more ? ' more' : ''}"><h1 class="vh">TriviaTime</h1>${scene(isWide(), {avatar: s.avatar || 'ace', played, dscore: +dm.score || 0})}
    <div hidden>${Object.entries(real).map(([k, b]) => `<i data-real="${k}">${b}</i>`).join('')}</div>
    <div class="tcorner"><button class="ic" data-look="more" aria-label="More" aria-expanded="${more}">${menuI}</button><span></span>${A.installBtn()}<button class="ic" data-act="music" aria-label="${on ? 'Music off' : 'Music on'}" aria-pressed="${on}">${A.icons.music}</button><button class="ic" data-act="mute" aria-label="${A.muted() ? 'Sound on' : 'Sound off'}">${A.muted() ? A.icons.off : A.icons.on}</button></div>
    <div class="sheet" ${more ? '' : 'inert'}><div class="shh"><h2>Town hall</h2><button class="ic" data-look="more" aria-label="Close">✕</button></div>
      <button class="srow" data-act="howto"><svg width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#fffaf0"/><text x="24" y="33" font-family="Lilita One" font-size="26" text-anchor="middle" fill="#d3163a">?</text></svg><span><b>How to play</b><small>A few quick tips</small></span></button>
      <button class="srow" data-go="badges">${icon('Marvel')}<span><b>My badges</b><small>${A.badges()} earned</small></span></button>
      <button class="srow" data-act="kofi"><svg width="48" height="48" viewBox="0 0 48 48"><path d="M7 16h28v14q0 11-14 11T7 30z" fill="#fffaf0"/><path d="M35 19q9 0 8 7t-9 6" fill="none" stroke="#fffaf0" stroke-width="4"/><path d="M21 34q-8-5-6-9 3-3 6 1 3-4 6-1 2 4-6 9z" fill="#ff5a4e"/></svg><span><b>Support TriviaTime</b><small>Free, no ads. Buy us a coffee.</small></span></button>
      ${/SamsungBrowser/i.test(navigator.userAgent) ? '<p class="tip"><b>Colors look foggy?</b> Samsung Internet’s dark mode changes them. In its menu, open Settings, then Labs, and turn on “Use website dark theme”.</p>' : ''}
      <p class="lbl">Show background</p><div class="themes">${(window.TT_THEMES || []).map(t => `<button data-th="${t.id}" aria-pressed="${TT_getTheme() === t.id}"><i style="--sw:${t.swatch}"></i>${t.label}</button>`).join('')}</div>
      ${best.length ? `<p class="lbl">Top scores on this device</p><div class="best"><ol>${best.slice(0, 5).map((b, i) => `<li><span>${i + 1}. ${b.avatar ? A.av(b.avatar) + ' ' : ''}${esc(b.name)}</span><span>${b.score.toLocaleString()}</span></li>`).join('')}</ol></div>` : ''}
      ${window.TT_PHOTO_CREDITS && Object.keys(TT_PHOTO_CREDITS).length ? '<button class="credlink" data-act="credits">Photo credits</button>' : ''}</div></section>`;
}
function travel(g) { // your character walks to the door, then the camera dives inside
  const svg = $('.townhome .town'), k = g.dataset.go, you = $('.you', svg); if (!svg || svg.dataset.busy) return; svg.dataset.busy = 1;
  const fire = () => { if (svg.isConnected) { if (k === 'spk') say('Psst... the Speakeasy', 'Host a room, then open this door from your lobby for casino night and the tournament.'); else $(`[data-real="${k}"] button`)?.click(); } delete svg.dataset.busy; };
  const x0 = parseFloat(you.style.getPropertyValue('--x')), x = +g.dataset.door, d = calm ? 0 : Math.min(560, 160 + Math.abs(x - x0) * 2);
  window.TT_SFX?.('pick'); you.classList.add('walk'); you.style.transitionDuration = d + 'ms'; you.style.setProperty('--x', x + 'px'); you.classList.toggle('flip', x < x0); g.classList.add('pick');
  setTimeout(() => { you.classList.remove('walk', 'flip'); g.classList.remove('pick'); if (calm || k === 'kofi' || k === 'spk') return fire();
    const r = g.getBoundingClientRect(), R = svg.getBoundingClientRect(); svg.style.transformOrigin = `${r.left + r.width / 2 - R.left}px ${r.bottom - R.top - r.height * .1}px`; svg.classList.add('dive');
    setTimeout(() => { fire(); setTimeout(() => svg.classList.remove('dive'), 900); }, 430); }, d);
}
const setupHero = s => `<div class="mirror"><div class="glass"><div class="spot"></div>${bodyOf(s.avatar, 'idle')}<b id="lk-nm">${esc(s.name || 'Player 1')}</b></div></div>`;
function setup(orig) {
  const s = A.S(); let h = orig(); const cut = ['Answer style', 'Speed bonus'].map(t => h.indexOf(`<label class="fld"><span>${t}`)).find(i => i > 0);
  if (cut) { const end = h.indexOf('<p class="note">Scoring'), close = h.lastIndexOf('</div>', end), on = ['speed', 'power', 'blur', 'wager'].filter(k => s[k]).length + (s.style === 'text' ? 1 : 0);
    h = h.slice(0, cut) + `</div><details class="opts2"><summary>More ways to play${on ? ` (${on} on)` : ''}</summary><div class="flds">` + h.slice(cut, close) + '</div></details>' + h.slice(close + 6); }
  return h.replace('<h2>New game</h2>', '<h2>Get ready</h2>').replace('<p class="lbl">Your name</p>', setupHero(s) + '<p class="lbl">Your name</p>').replace('class="screen"', 'class="screen dress"').replace("Let's go", 'On with the show');
}
const R2 = (r, d) => [Math.sin(d * Math.PI / 180) * r, -Math.cos(d * Math.PI / 180) * r].map(n => n.toFixed(1)).join(' ');
function cats() {
  const s = A.S(), all = A.CATS.concat(A.PCATS), key = s.round + ':' + s.score + ':' + (s.rounds_log || []).length;
  if (key !== wheelKey || !wheelSet.length) { wheelKey = key; const p = all.slice(); wheelSet = []; while (wheelSet.length < 12 && p.length) wheelSet.push(p.splice(Math.random() * p.length | 0, 1)[0]); rot = 0; busy = false; }
  const n = wheelSet.length, a = 360 / n, card = (c, i) => `<button class="cat" style="--c:${WC[i % 6]}" data-cat="${esc(c)}">${icon(c)}<span>${esc(c)}</span></button>`, cr = A.custom();
  return `<section class="screen wheelpage">${A.hud()}<h2 id="lk-wt">Round ${s.round + 1}: spin it!</h2>
    <div class="seg">${Object.entries(A.DIFF).map(([k, d]) => `<button data-d="${k}" aria-pressed="${s.diff === k}">${d.label}</button>`).join('')}</div>
    <div class="wheelbox"><svg class="ptr" viewBox="0 0 40 50" aria-hidden="true"><path d="M20 48L4 14a17 14 0 1 1 32 0z" fill="#fff"/><path d="M20 48L22 2q16 0 14 12z" fill="#cfd8e6"/><circle cx="20" cy="15" r="6" fill="#d01a3a"/></svg>
      <svg id="lk-wheel" viewBox="-210 -210 420 420" style="rotate:${rot}deg" aria-hidden="true"><circle r="209" fill="#8a5208"/><circle r="206" fill="#f0b530"/><circle r="194" fill="#3a0a08"/>${wheelSet.map((c, i) => { const w = c.length > 13 ? c.replace(/^(.{5,13}?) (.*)$/, '$1|$2').split('|') : [c]; return `<path d="M0 0L${R2(190, i * a - a / 2)}A190 190 0 0 1 ${R2(190, i * a + a / 2)}z" fill="${WC[i % 6]}"/><path d="M0 0L${R2(190, i * a)}A190 190 0 0 1 ${R2(190, i * a + a / 2)}z" fill="#0000001f"/><path d="M0 0L${R2(190, i * a - a / 2)}" stroke="#ffe7a0" stroke-width="3"/><g transform="rotate(${i * a})"><circle cy="-157" r="27" fill="#fffaf0"/>${icon(c, -19, -176, 38)}<g transform="translate(0 -122) rotate(90)" font-family="Lilita One" font-size="${Math.max(...w.map(x => x.length)) > 11 ? 10.5 : 13}" fill="#fff" stroke="#2b0613" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${w.map((t, j) => `<text y="${4.5 + (j - (w.length - 1) / 2) * 13}">${esc(t)}</text>`).join('')}</g></g>`; }).join('')}<circle r="190" fill="none" stroke="#0003" stroke-width="8"/>${[...Array(36)].map((_, i) => { const [x, y] = R2(200, i * 10).split(' '); return `<circle class="bl b${i % 3}" cx="${x}" cy="${y}" r="4.500"/>`; }).join('')}</svg>
      <button class="hub" data-look="spin">SPIN</button></div>
    <div class="or"><span>or choose your own</span></div>
    <button class="cat rand" data-cat="Random">${icon('Random')}<span>Random mix</span></button>
    <p class="lbl">Categories</p><div class="cats">${A.CATS.map(card).join('')}</div>
    ${A.PCATS.length ? `<p class="lbl">Picture and sound rounds</p><div class="cats">${A.PCATS.map(card).join('')}</div>` : ''}
    <p class="lbl">Your custom rounds</p><div class="cats">${cr.map((r, i) => r.qs.length >= 5 ? `<button class="cat" style="--c:#5a2b7a" data-cat="custom:${i}">${icon('Words & Language')}<span>${esc(r.name)}</span></button>` : '').join('')}<button class="ghost" data-act="newcustom">+ Make a custom round</button></div>
    <p class="note">Games with a custom round don't count toward the season leaderboard.</p></section>`;
}
function spin() {
  const w = $('#lk-wheel'); if (!w || busy) return; busy = true;
  const n = wheelSet.length, i = Math.random() * n | 0, want = (360 - i * 360 / n + (Math.random() - .5) * 300 / n + 360) % 360, cur = ((rot % 360) + 360) % 360, T = calm ? 30 : 3800;
  rot += 360 * 5 + (want - cur + 360) % 360; w.style.transitionDuration = T + 'ms'; w.style.rotate = rot + 'deg'; w.parentNode.classList.add('spinning');
  let t = 0, k = 0; if (!calm) while (t < 3500) { setTimeout(() => w.isConnected && window.TT_SFX?.('tick'), t); t += 55 + Math.pow(t / 3500, 3) * 330; k++; }
  setTimeout(() => { busy = false; if (!w.isConnected || $('#ov')) return; w.parentNode.classList.remove('spinning'); const h = $('#lk-wt'); h.textContent = wheelSet[i] + '!'; h.classList.add('pop'); window.TT_SFX?.('reveal');
    setTimeout(() => { if (!w.isConnected || $('#ov')) return; $(`.wheelpage [data-cat="${CSS.escape(wheelSet[i])}"]`)?.click(); }, calm ? 200 : 1000); }, T + 60);
}
const banner = (h, art) => h.replace('class="screen"', 'class="screen bn"').replace('</h2></div>', `</h2><span class="art">${art}</span></div>`);

window.TT_LOOK = {
  host, body: bodyOf, icon,
  install(view, api) {
    A = api; const o = {...view};
    view.home = home; view.cats = cats; view.setup = () => setup(o.setup);
    view.badges = () => banner(o.badges(), host('ok')); view.daily = () => banner(o.daily(), host('hi')); view.season = () => banner(o.season(), host('ok')); view.custom = () => banner(o.custom(), host('hi')); view.wager = () => banner(o.wager(), host('hi')).replace('<h2>Final wager</h2>', `<div class="row"><h2>Final wager</h2><span class="art">${host('hi')}</span></div>`);
  }
};
document.addEventListener('click', e => {
  const g = e.target.closest?.('.townhome g[data-go]'); if (g) return travel(g);
  const b = e.target.closest?.('[data-look]'); if (b) { if (b.dataset.look === 'spin') return spin(); if (b.dataset.look === 'more') { more = !more; window.TT_SFX?.('pick'); A.render(); } return; }
  if (more && e.target.closest?.('.town')) { more = false; A.render(); }
  const av = e.target.closest?.('.dress [data-av]'); if (av) { const g = $('.mirror .stand'); if (g) { g.outerHTML = bodyOf(av.dataset.av, 'cheer'); } }
  if (e.target.closest?.('.sheet [data-go], .sheet [data-act]')) more = false;
}, true);
document.addEventListener('input', e => { if (e.target.id === 'name' && $('#lk-nm')) $('#lk-nm').textContent = e.target.value || 'Player 1'; });
document.addEventListener('keydown', e => { const t = e.target.closest?.('g[data-go]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); travel(t); } if (e.key === 'Escape' && more) { more = false; A.render(); } });
let wd = innerWidth, ws = isWide(); addEventListener('resize', () => { if (innerWidth === wd && isWide() === ws) return; wd = innerWidth; ws = isWide(); if ($('.townhome') && !$('.ttmp')) A.render(); stageOn(); });

/* ---------- the "Game show" background becomes the real stage ---------- */
function stageOn() { const el = $('#tt-bg'); if (!el || document.body.dataset.theme !== 'show') return; el.innerHTML = `<div class="lkst">${stage}${crowd()}</div>`; const r = document.documentElement.style; r.setProperty('--bg', '#2b0613'); r.setProperty('--tt-bg', '#2b0613'); }
addEventListener('tt-theme', stageOn); { const t = (window.TT_THEMES || []).find(t => t.id === 'show'); if (t) t.swatch = 'linear-gradient(90deg,#b4112f 0 22%,#7a1038 22% 78%,#b4112f 78%)'; }
if (document.body?.dataset.theme) stageOn(); else document.addEventListener('DOMContentLoaded', () => setTimeout(stageOn));


/* ---------- drawn icons for the mini game shelf (shown in place of the emoji) ---------- */
const disc = (x, y, r, a, b) => `<circle cx="${x}" cy="${y + 3}" r="${r}" fill="#0005"/><circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/><circle cx="${x}" cy="${y}" r="${r * .66}" fill="none" stroke="${b}" stroke-width="2.5"/>`;
const MGI = {
  ttt: '<path d="M26 5v50M48 5v50M6 20h62M6 40h62" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M9 6l9 9m0-9l-9 9M54 44l9 9m0-9l-9 9" stroke="#ffd54a" stroke-width="5" stroke-linecap="round"/><circle cx="37" cy="30" r="6" fill="none" stroke="#ff9ccb" stroke-width="5"/>',
  c4: '<rect x="6" y="4" width="62" height="52" rx="8" fill="#1f4fd1"/><path d="M6 46h62v2q0 8-8 8H14q-8 0-8-8z" fill="#15389b"/>' + [0,1,2].map(y => [0,1,2,3].map(x => `<circle cx="${16 + x * 14}" cy="${14 + y * 16}" r="5.800" fill="${y === 2 ? (x % 2 ? '#ffd43b' : '#ff4b55') : y === 1 && x < 2 ? '#ffd43b' : '#0b2a80'}"/>`).join('')).join(''),
  ck: disc(26, 38, 18, '#d0213f', '#ff8d9d') + disc(48, 22, 18, '#1f2530', '#77839a'),
  ch: '<path d="M22 54h32l-3-9q5-27-11-35l-3-7-5 6q-14 5-17 19l6 6 10-5q0 9-7 16z" fill="#fffaf0"/><path d="M40 10q16 8 11 35l3 9H44q6-28-4-44z" fill="#d5c5a5"/><circle cx="31" cy="19" r="2.500" fill="#1a2233"/><path d="M17 54h42v5H17z" fill="#5a3517"/>',
  db: '<path d="M14 8h23v22H14z" fill="#4fd9f5"/><path d="M37 30h23v22H37z" fill="#ff7fbb"/><path d="M14 8h46M14 8v22h46M37 8v44M60 30v22H37" stroke="#ffd54a" stroke-width="4" fill="none"/>' + [0,1,2].map(y => [0,1,2].map(x => `<circle cx="${14 + x * 23}" cy="${8 + y * 22}" r="5" fill="#fff"/>`).join('')).join(''),
  man: '<rect x="2" y="14" width="70" height="34" rx="17" fill="#a8683a"/><path d="M2 31q0 17 17 17h36q17 0 17-17-4 9-17 9H19Q6 40 2 31z" fill="#70401c"/>' + [16, 37, 58].map((x, i) => `<circle cx="${x}" cy="29" r="9" fill="#5c3415"/><circle cx="${x - 3}" cy="28" r="3.500" fill="${['#4fd9f5','#ffd54a','#ff7fbb'][i]}"/><circle cx="${x + 3}" cy="31" r="3.500" fill="#8cf08c"/>`).join(''),
  bs: '<path d="M4 34h66l-9 16H14z" fill="#9fb0c4"/><path d="M40 34h30l-9 16H40z" fill="#71839a"/><path d="M20 34V22h30v12M30 22V12h10v10" fill="#dbe6ee"/><path d="M50 26h16M36 12V4" stroke="#dbe6ee" stroke-width="4"/><path d="M2 52q9-6 18 0t18 0 18 0 16 0v7H2z" fill="#bff2ff"/>',
  mm: '<g transform="rotate(-10 24 30)"><rect x="8" y="6" width="30" height="44" rx="5" fill="#fffaf0"/><path d="M23 16l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="#ffb61e"/></g><g transform="rotate(10 52 32)"><rect x="37" y="8" width="30" height="44" rx="5" fill="#fffaf0"/><rect x="41" y="12" width="22" height="36" rx="3" fill="#7a2bb0"/><path d="M52 18l8 12-8 12-8-12z" fill="#ffd54a"/></g>',
  rps: '<path d="M6 42q-3-20 12-24 15-1 17 12 1 16-14 18-12 1-15-6z" fill="#9aa7b8"/><path d="M35 30q1 16-14 18-12 1-15-6 18 5 29-12z" fill="#6c7a8d"/><path d="M36 6l22-2 4 26-22 3z" fill="#fff"/><path d="M41 12l13-1M42 18l13-1M43 24l9-1" stroke="#8fb9d9" stroke-width="2"/><path d="M40 52l24-15M44 36l20 14" stroke="#dbe6ee" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="36" r="5" fill="none" stroke="#ffd54a" stroke-width="4"/><circle cx="37" cy="53" r="5" fill="none" stroke="#ffd54a" stroke-width="4"/>',
  hl: '<path d="M21 4l17 22H28v22H14V26H4z" fill="#2bd576"/><path d="M21 4l17 22H28v22h-7z" fill="#159450"/><path d="M53 58L36 36h10V14h14v22h10z" fill="#ffd54a"/><path d="M53 58V14h7v22h10z" fill="#d98a00"/>',
  hm: '<path d="M8 56h34M16 56V6h30v9M16 18L28 6" stroke="#ffe39a" stroke-width="5" fill="none"/><circle cx="46" cy="22" r="7" fill="#fff"/><path d="M46 29v14M46 33l-8 6M46 33l8 6M46 43l-6 9M46 43l6 9" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  ws: [['W', 3, 20, -12, '#ffd54a'], ['O', 26, 8, 8, '#4fd9f5'], ['R', 48, 24, -6, '#ff9ccb']].map(([t, x, y, a, c]) => `<g transform="translate(${x} ${y}) rotate(${a} 12 14)"><rect y="4" width="24" height="28" rx="5" fill="#0005"/><rect width="24" height="28" rx="5" fill="${c}"/><text x="12" y="21" font-family="Arial Black,Arial" font-weight="900" font-size="18" text-anchor="middle" fill="#2b0613">${t}</text></g>`).join(''),
  rd: '<path d="M44 2L14 34h17l-7 25 32-35H38z" fill="#ffd54a"/><path d="M44 2L34 24h4l-14 35 32-35H38z" fill="#f09a10"/>',
  cr: '<g transform="rotate(-12 24 34)"><rect x="6" y="18" width="34" height="34" rx="8" fill="#d0213f"/><path d="M33 18q7 0 7 8v18q0 8-8 8z" fill="#8e0a25"/><g fill="#fff"><circle cx="15" cy="27" r="3.500"/><circle cx="30" cy="27" r="3.500"/><circle cx="22.500" cy="35" r="3.500"/><circle cx="15" cy="43" r="3.500"/><circle cx="30" cy="43" r="3.500"/></g></g><g transform="rotate(14 52 22)"><rect x="36" y="5" width="32" height="32" rx="8" fill="#ff4b62"/><g fill="#fff"><circle cx="45" cy="14" r="3.500"/><circle cx="59" cy="28" r="3.500"/></g></g>',
  bj: '<g transform="rotate(-10 26 32)"><rect x="8" y="8" width="33" height="46" rx="5" fill="#fff"/><path d="M24 20q-12 9-9 16 4 5 8 0l-3 8h9l-3-8q5 5 8 0 3-7-10-16z" fill="#1a2233"/></g><g transform="rotate(10 50 32)"><rect x="34" y="8" width="33" height="46" rx="5" fill="#fff"/><path d="M50.500 42q-12-10-10-17 4-6 10 1 6-7 10-1 2 7-10 17z" fill="#d0213f"/></g>',
  rl: '<circle cx="37" cy="30" r="28" fill="#6b3d12"/><circle cx="37" cy="30" r="24" fill="#1a1a1a"/>' + [...Array(8)].map((_, i) => `<path d="M37 30L${37 + 23 * Math.cos(i * .785)} ${30 + 23 * Math.sin(i * .785)}A23 23 0 0 1 ${37 + 23 * Math.cos(i * .785 + .39)} ${30 + 23 * Math.sin(i * .785 + .39)}z" fill="#d0213f"/>`).join('') + '<circle cx="37" cy="30" r="13" fill="#a8683a"/><path d="M37 19v22M26 30h22" stroke="#ffd54a" stroke-width="3"/><circle cx="52" cy="17" r="4" fill="#fff"/>'
};
{ const st = document.createElement('style'); st.textContent = Object.entries(MGI).map(([k, b]) => `html body .ttmp .mgt[data-g=${k}] .mgic{font-size:0!important;width:74px;height:60px;background:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 74 62">${b}</svg>`)}") center/contain no-repeat}`).join('\n'); document.head.append(st); }

/* ---------- live rooms: split-flap room code and a marquee sign (drawn on top, text stays the same) ---------- */
let lastQ = null;
new MutationObserver(() => { const u = $('.ttmp'); if (!u) return;
  const c = $('.code:not([data-lk])', u); if (c) { c.dataset.lk = 1; const t = c.textContent.trim(); if (/^[A-Z0-9]{4}$/.test(t)) { c.classList.add('flp'); c.innerHTML = [...t].map((x, i) => `<i style="--i:${i}">${x}</i>`).join(''); } }
  const m = $('#tt-main', u); if (m && m.querySelector('form[data-f=host]') && !m.querySelector('.lkm')) m.insertAdjacentHTML('afterbegin', `<div class="lkm" aria-hidden="true">${marquee}${host('hi')}</div>`);
  const o = $('.opts:not(.rev)', u), k = o && o.textContent; if (k !== lastQ) { lastQ = k; if (k) u.scrollTo(0, 0); }
  const p = $('.podium:not([data-lk])', u); if (p) { p.dataset.lk = 1; }
}).observe(document.documentElement, {childList: true, subtree: true});

/* ---------- phone back button: steps back one screen instead of leaving the game ---------- */
// Spare history entries are kept while the player is anywhere but the plain home screen. Each back press uses one.
const SPARE = 8; let have = 0, skipPop = 0;
try { have = history.state?.ttn || 0; } catch (e) {}
const tapAct = act => { const b = document.createElement('button'); b.dataset[act === 'setup' || act === 'home' ? 'go' : 'act'] = act; b.hidden = true; $('#app').append(b); b.click(); b.remove(); };
const deep = () => !!(A && (more || $('#ov') || $('.ttmp') || $('.ttfb') || A.S().screen !== 'home'));
const syncBack = () => { try {
  if (deep()) { if (have < 2 || navigator.userActivation?.isActive !== false) while (have < SPARE) history.pushState({ttn: ++have}, ''); }
  else if (have) { const n = have; have = 0; skipPop++; history.go(-n); setTimeout(() => skipPop = 0, 600); }
} catch (e) {} };
function goBack() {
  const fb = $('.ttfb'), ed = $('.ttav-ed'), ov = $('#ov'), u = $('.ttmp:not(.ttav-ed)'), s = A.S();
  if (fb) return ($('[data-fbx]', fb) || {click: () => fb.remove()}).click();
  if (ed) return $('[data-cancel]', ed)?.click();
  if (ov) { const b = $('[data-act=stay],[data-act=resume],[data-act=closeov]', ov); return b ? b.click() : ov.remove(); }
  if (u) { const c = $('[data-a=mgclose]', u); return (c || $('#tt-home', u))?.click(); } // in a room, Leave room asks before it closes
  if (more) { more = false; return A.render(); }
  const c = s.screen;
  if (c === 'cedit') return tapAct('ccancel');
  if (c === 'custom') return tapAct('cback');
  if (c === 'cats' && !s.round && !s.daily) return tapAct('setup');
  if (c === 'q' || c === 'cats' || c === 'wager' || (c === 'board' && !s.savedAt)) return tapAct('quit'); // asks "Leave this game?"
  if (c !== 'home') tapAct('home');
}
addEventListener('popstate', e => {
  if (skipPop) { skipPop--; return; }
  const n = e.state?.ttn || 0, back = n < have; have = n;
  if (back && deep()) goBack();
  setTimeout(syncBack, 60);
});
let backT = 0; const backSoon = () => { clearTimeout(backT); backT = setTimeout(syncBack, 80); };
addEventListener('click', backSoon); new MutationObserver(backSoon).observe(document.documentElement, {childList: true, subtree: true});

/* ---------- Samsung Internet's dark mode repaints SVG art (gold turns brown, white turns gray) and pages can't switch it off.
   It leaves canvas alone, so in that browser the same art is copied onto canvases. Add ?paint to the address to test it elsewhere. ---------- */
const SAM = /SamsungBrowser/i.test(navigator.userAgent) || /[?&]paint\b/.test(location.search);
if (SAM) {
  const DPR = Math.min(2.5, devicePixelRatio || 1), cache = new Map(), ser = new XMLSerializer();
  const fonts = new Promise(r => { const t = document.createElement('script'); t.src = 'look-font.js'; t.onload = t.onerror = () => r(window.TT_FONT || ''); document.head.append(t); });
  const CSS = '.lg1,.lg2{fill:none;stroke:#1a2233;stroke-width:5}.lb{fill:#fff0b0}.bl{fill:#fff6c8}.eyes{opacity:1}';
  // one drawing (markup, and the part of it to show) as a ready-made canvas; finished ones are kept
  function shot(html, b, k) {
    const w = Math.max(1, Math.min(4096, Math.ceil(b.w * k))), h = Math.max(1, Math.min(4096, Math.ceil(b.h * k))), key = w + 'x' + h + '|' + b.x.toFixed(1) + ',' + b.y.toFixed(1) + html, old = cache.get(key);
    if (old) return old;
    const o = {cv: null, ready: null}; cache.set(key, o); if (cache.size > 400) cache.delete(cache.keys().next().value);
    o.ready = fonts.then(async f => { const im = new Image(); im.src = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" preserveAspectRatio="none"><style>${/<text/.test(html) ? f : ''}${CSS}</style>${html}</svg>`], {type: 'image/svg+xml'}));
      await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(im.src); o.cv = c; return o; });
    o.ready.catch(() => cache.delete(key)); return o;
  }
  // the town: the real drawing stays on top, invisible, for taps and movement; a canvas under it shows the picture
  const MOV = '.per,.bodyb,.tick,.tickb,.wave,.blink,.tickhand,.bi,.star,.usf,.eyes,.steam,.car', DOT = 'circle.l0,circle.l1,circle.tw';
  function split(svg) {
    const out = [], R = svg.getBoundingClientRect(), view = P => { const m = P.getScreenCTM().inverse(), a = new DOMPoint(0, 0).matrixTransform(m), z = new DOMPoint(innerWidth, innerHeight).matrixTransform(m); return [a.x - 4, a.y - 4, z.x + 4, z.y + 4]; };
    const walk = P => { let run = [], dots = [];
      const flush = () => { if (run.length) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const inv = P.getScreenCTM().inverse();
          for (const c of run) { let g; try { g = c.getBBox(); } catch (e) { continue; } if (!g.width && !g.height) continue; const m = inv.multiply(c === c.ownerSVGElement ? P.getScreenCTM() : c.tagName === 'svg' ? P.getScreenCTM() : c.getScreenCTM());
            for (const [x, y] of c.tagName === 'svg' ? [[+c.getAttribute('x') || 0, +c.getAttribute('y') || 0], [(+c.getAttribute('x') || 0) + (+c.getAttribute('width') || 0), (+c.getAttribute('y') || 0) + (+c.getAttribute('height') || 0)]] : [[g.x, g.y], [g.x + g.width, g.y], [g.x, g.y + g.height], [g.x + g.width, g.y + g.height]]) { const p = c.tagName === 'svg' ? {x, y} : new DOMPoint(x, y).matrixTransform(m); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } }
          if (P === svg || P.classList.contains('sky')) { const v = view(P); x0 = Math.max(x0, v[0]); y0 = Math.max(y0, v[1]); x1 = Math.min(x1, v[2]); y1 = Math.min(y1, v[3]); } else { x0 -= 12; y0 -= 12; x1 += 12; y1 += 12; }
          if (x1 > x0 && y1 > y0) { const m = P.getScreenCTM(), b = {x: Math.floor(x0), y: Math.floor(y0)}; b.w = Math.ceil(x1) - b.x; b.h = Math.ceil(y1) - b.y; out.push({P, b, s: shot(run.map(c => ser.serializeToString(c)).join(''), b, Math.hypot(m.a, m.b) * DPR), fade: P.matches('.eyes,.steam')}); } run = []; }
        for (const c of dots) out.push({P, c, x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), r: +c.getAttribute('r'), f: c.getAttribute('fill') || '#fff0b0', t: c.matches('.tw') ? 3 : 1.2, o: c.matches('.l0') ? .6 : 0}); dots = []; };
      for (const c of P.children) { if (/^(title|defs|style)$/.test(c.tagName)) continue; if (c.matches(DOT)) { dots.push(c); continue; }
        if (c.children.length && (c.matches(MOV) || c.querySelector(MOV + ',' + DOT))) { flush(); walk(c); } else if (c.matches(MOV)) { flush(); const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', c.getAttribute('class')); c.removeAttribute('class'); c.replaceWith(g); g.append(c); walk(g); } else run.push(c); }
      flush(); };
    walk(svg); return out;
  }
  let townRun = 0;
  async function town(svg) {
    const id = ++townRun; await document.fonts?.ready; if (!svg.isConnected || !svg.getBoundingClientRect().width) { delete svg.dataset.pt; return; }
    const parts = split(svg); try { await Promise.all(parts.filter(p => p.s).map(p => p.s.ready)); } catch (e) { return; } if (!svg.isConnected || id !== townRun) return;
    const cv = document.createElement('canvas'), W = innerWidth, H = svg.clientHeight || innerHeight, cx = cv.getContext('2d'); cv.className = 'towncv'; cv.setAttribute('aria-hidden', 'true'); cv.width = W * DPR; cv.height = H * DPR;
    const bg = cx.createLinearGradient(0, 0, 0, cv.height); [[0, '#0e2a42'], [.32, '#1a5265'], [.64, '#e98a5b'], [.74, '#ffcf87'], [.7401, '#263846'], [1, '#263846']].forEach(s => bg.addColorStop(...s));
    let last = -99; const draw = t => { if (!svg.isConnected || id !== townRun) return; requestAnimationFrame(draw); if (t - last < (svg.classList.contains('dive') ? 14 : 38) || document.hidden || $('.ttmp')) return; last = t;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, cv.height); const at = new Map(), R = cv.getBoundingClientRect();
      for (const p of parts) { let m = at.get(p.P); if (!m) at.set(p.P, m = p.P.getScreenCTM()); cx.setTransform(m.a * DPR, m.b * DPR, m.c * DPR, m.d * DPR, (m.e - R.left) * DPR, (m.f - R.top) * DPR);
        if (p.c) { cx.globalAlpha = calm || (t / 1000 + p.o) % p.t < p.t / 2 ? 1 : .35; cx.fillStyle = p.f; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
        else { cx.globalAlpha = p.fade ? +getComputedStyle(p.P).opacity : 1; if (cx.globalAlpha) cx.drawImage(p.s.cv, p.b.x, p.b.y, p.b.w, p.b.h); } } };
    svg.before(cv); draw(performance.now()); svg.classList.add('ghosted');
  }
  // every other drawing: a still copy laid inside the same SVG, so sizes and layout stay the same
  const ART = ['.cat', '.stand', '.tk', '.marq', '.lkst', '.wheelbox', '.av', '.qcard', '.srow', '.pic', '.kofi', '.mirror', '.podium'].join();
  function still(svg) {
    const v = svg.viewBox?.baseVal, r = svg.getBoundingClientRect(); if (!v || !v.width) return; if (!r.width) { delete svg.dataset.pt; return; }
    const loose = svg.matches('.tk,.stand') ? v.width * .25 : 0, b = {x: v.x - loose, y: v.y - loose, w: v.width + loose * 2, h: v.height + loose * 2}, sz = svg.matches('#lk-wheel') ? svg.clientWidth : r.width;
    const s = shot([...svg.children].map(c => ser.serializeToString(c)).join(''), b, Math.max(sz / v.width, svg.matches('.curt,.val') ? r.height / v.height : 0) * DPR);
    const put = () => { if (!svg.isConnected || !s.cv || svg.querySelector(':scope>.ptc')) return; const f = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject'), c = document.createElement('canvas'); f.setAttribute('class', 'ptc'); for (const [k, x] of [['x', b.x], ['y', b.y], ['width', b.w], ['height', b.h]]) f.setAttribute(k, x);
      c.width = s.cv.width; c.height = s.cv.height; c.getContext('2d').drawImage(s.cv, 0, 0); f.append(c); svg.append(f); svg.classList.add('pted'); };
    s.cv ? put() : s.ready.then(put, () => {});
  }
  const scan = () => { const t = $('svg.town:not([data-pt])'); if (t && !$('.ttmp')) { t.dataset.pt = 1; town(t); }
    for (const s of document.querySelectorAll('svg:not([data-pt]):not(.town):not(.ptc svg)')) if (!s.ownerSVGElement && !s.closest('.ic,.rlwrap,.townhome>svg') && (s.matches(ART) || s.closest(ART))) { s.dataset.pt = 1; still(s); } };
  new MutationObserver(scan).observe(document.documentElement, {childList: true, subtree: true}); addEventListener('load', scan); document.fonts?.ready.then(scan);
  addEventListener('resize', () => { const t = $('svg.town'); if (t && !$('.ttmp') && Math.abs(($('.towncv')?.width || 0) - innerWidth * DPR) > 2) { $('.towncv')?.remove(); t.classList.remove('ghosted'); town(t); } });
}

})();
