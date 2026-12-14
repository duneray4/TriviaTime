// TriviaTime avatars: window.TT_AVATARS = [{id, label, svg}]. The player's pick is localStorage "tt_avatar" (an id string).
(function(){
  const ink = '#14262c';
  const face = (skin, extra='') => `<circle cx="32" cy="37" r="17" fill="${skin}"/><path d="M15 39a17 17 0 0 0 34 0a17 15 0 0 1-34 0z" fill="#0002"/>${extra}`;
  const eyes = `<circle cx="26" cy="35" r="2.6" fill="${ink}"/><circle cx="38" cy="35" r="2.6" fill="${ink}"/>`;
  const smile = `<path d="M26 43q6 5 12 0" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const cheeks = `<circle cx="22" cy="41" r="2.4" fill="#ff6f6f55"/><circle cx="42" cy="41" r="2.4" fill="#ff6f6f55"/>`;
  const std = eyes + smile + cheeks;
  const A = [
    ['ace','Ace','#ff5a4e','#ffcf9e', face('#ffcf9e', std) + `<path d="M15 31q17-24 34 0z" fill="#38c6e0"/><rect x="30" y="28" width="24" height="5" rx="2.5" fill="#1f8ea3"/>`],
    ['nova','Nova','#38c6e0','#c98a5a', `<path d="M14 40q-2-26 18-26t18 26z" fill="#3b2416"/>` + face('#c98a5a', std) + `<circle cx="32" cy="13" r="7" fill="#3b2416"/><path d="M16 33q16-16 32 0q-16-8-32 0z" fill="#3b2416"/>`],
    ['max','Max','#ffc83d','#f0a878', face('#f0a878', smile + cheeks) + `<circle cx="26" cy="35" r="6" fill="#fff8" stroke="${ink}" stroke-width="2.4"/><circle cx="38" cy="35" r="6" fill="#fff8" stroke="${ink}" stroke-width="2.4"/><path d="M32 35h0" stroke="${ink}" stroke-width="2.4"/><circle cx="26" cy="35" r="2" fill="${ink}"/><circle cx="38" cy="35" r="2" fill="${ink}"/><path d="M16 30q16-16 32 0q-6-4-16-4t-16 4z" fill="#7a3d1e"/>`],
    ['ruby','Ruby','#ff6fb5','#ffcf9e', `<path d="M13 52q-3-36 19-36t19 36z" fill="#d1342a"/>` + face('#ffcf9e', std) + `<path d="M16 32q16-18 32 0q-16-6-32 0z" fill="#d1342a"/><path d="M40 20l8-6v12zM40 20l-8-6v12z" fill="#ffc83d"/><circle cx="40" cy="20" r="2.6" fill="#e6a800"/>`],
    ['king','King','#7d5cff','#8d5a3b', face('#8d5a3b', std) + `<path d="M18 24l3-13 6 8 5-10 5 10 6-8 3 13z" fill="#ffc83d"/><rect x="18" y="22" width="28" height="4" rx="2" fill="#e6a800"/><circle cx="32" cy="15" r="2" fill="#ff5a4e"/>`],
    ['dj','DJ','#3ddc84','#f0a878', face('#f0a878', std) + `<path d="M14 38q0-24 18-24t18 24" stroke="${ink}" stroke-width="4" fill="none"/><rect x="10" y="34" width="8" height="12" rx="3" fill="#ff5a4e"/><rect x="46" y="34" width="8" height="12" rx="3" fill="#ff5a4e"/>`],
    ['zip','Zip','#ffc83d','#ffd84a', face('#ffd84a', std) + `<path d="M16 30l3-12 5 7 4-11 4 10 5-10 3 11 5-6 1 11q-16-8-30 0z" fill="#ff8a1e"/>`],
    ['luna','Luna','#14262c','#ffcf9e', `<path d="M12 56q-4-40 20-40t20 40z" fill="#e8d9ff"/>` + face('#ffcf9e', std) + `<path d="M15 34q17-22 34 0q-10-10-17-6q-7-4-17 6z" fill="#e8d9ff"/><path d="M44 16a5 5 0 1 0 4 7a4 4 0 1 1-4-7z" fill="#ffc83d"/>`],
    ['doc','Doc','#38c6e0','#ffcf9e', face('#ffcf9e', eyes + cheeks) + `<circle cx="38" cy="35" r="5.5" fill="none" stroke="#e6a800" stroke-width="2"/><path d="M43 37l2 10" stroke="#e6a800" stroke-width="1.5"/><path d="M24 44q4-4 8-1q4-3 8 1q-4 2-8 0q-4 2-8 0z" fill="#6b6b6b"/><path d="M16 29q2-10 16-10t16 10q-4-3-8-2q-8-5-16 0q-4-1-8 2z" fill="#d9d9d9"/>`],
    ['pip','Pip','#ff5a4e','#c98a5a', face('#c98a5a', std) + `<path d="M14 32q0-20 18-20t18 20z" fill="#ffc83d"/><rect x="13" y="28" width="38" height="7" rx="3.5" fill="#e6a800"/><circle cx="32" cy="11" r="4.5" fill="#fff7ea"/>`],
    ['bolt','Bolt','#ff6fb5','#8d5a3b', face('#8d5a3b', smile + cheeks) + `<rect x="17" y="30" width="30" height="9" rx="4.5" fill="${ink}"/><rect x="20" y="32" width="10" height="3" rx="1.5" fill="#38c6e0"/><path d="M17 27q15-14 30 0z" fill="${ink}"/><path d="M33 14l-5 9h5l-3 8 8-11h-5l3-6z" fill="#ffc83d"/>`],
    ['robo','Robo','#3ddc84','#b8c7ff', `<rect x="15" y="22" width="34" height="30" rx="8" fill="#b8c7ff"/><rect x="15" y="44" width="34" height="8" rx="4" fill="#0002"/><path d="M32 22v-8" stroke="${ink}" stroke-width="2.6"/><circle cx="32" cy="12" r="3.5" fill="#ff5a4e"/><rect x="21" y="30" width="8" height="8" rx="2" fill="${ink}"/><rect x="35" y="30" width="8" height="8" rx="2" fill="${ink}"/><circle cx="25" cy="34" r="1.6" fill="#38c6e0"/><circle cx="39" cy="34" r="1.6" fill="#38c6e0"/><rect x="24" y="42" width="16" height="4" rx="2" fill="${ink}"/>`]
  ];
  window.TT_AVATARS = A.map(([id, label, bg, , body]) => ({id, label,
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}"><circle cx="32" cy="32" r="32" fill="${bg}"/><g>${body}</g></svg>`}));
})();
