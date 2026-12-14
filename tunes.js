// TriviaTime "Name That Tune": public-domain melodies played as simple beeps (no audio files, no cost).
// window.TT_TUNES = {id: {title, d, notes}}, notes = "C4:1 D4:.5 R:.5 ..." (beats; R = rest).
// window.TT_playTune(id, {bpm}) plays it (call from a tap); returns the length in seconds.
(function(){
  const T = {
    twinkle: ['Twinkle, Twinkle, Little Star', 'e', 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2'],
    mary: ['Mary Had a Little Lamb', 'e', 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2'],
    birthday: ['Happy Birthday', 'e', 'G4:.75 G4:.25 A4 G4 C5 B4:2 G4:.75 G4:.25 A4 G4 D5 C5:2'],
    jingle: ['Jingle Bells', 'e', 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:3'],
    rowboat: ['Row, Row, Row Your Boat', 'e', 'C4:1.5 C4:1.5 C4 D4:.5 E4:1.5 E4 D4:.5 E4 F4:.5 G4:3'],
    oldmac: ['Old MacDonald Had a Farm', 'e', 'G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:2'],
    london: ['London Bridge Is Falling Down', 'e', 'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2'],
    wheels: ['The Wheels on the Bus', 'e', 'C4 F4 F4:.5 F4:.5 F4 A4 C5 A4 F4:2'],
    itsy: ['The Itsy Bitsy Spider', 'e', 'G3:.5 C4 C4:.5 C4 D4:.5 E4:1.5 E4 E4:.5 D4 C4:.5 D4 E4:.5 C4:1.5'],
    frere: ['Frère Jacques (Are You Sleeping?)', 'm', 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2'],
    yankee: ['Yankee Doodle', 'm', 'C4 C4 D4 E4 C4 E4 D4:2 C4 C4 D4 E4 C4:2 B3:2'],
    saints: ['When the Saints Go Marching In', 'm', 'C4 E4 F4 G4:4 C4 E4 F4 G4:4 C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:4'],
    deck: ['Deck the Halls', 'e', 'G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2'],
    wewish: ['We Wish You a Merry Christmas', 'e', 'D4 G4 G4:.5 A4:.5 G4:.5 F#4:.5 E4 E4 E4 A4 A4:.5 B4:.5 A4:.5 G4:.5 F#4 D4 D4 B4 B4:.5 C5:.5 B4:.5 A4:.5 G4:2'],
    silent: ['Silent Night', 'm', 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3'],
    joy: ['Joy to the World', 'm', 'C5 B4:.75 A4:.25 G4:1.5 F4:.5 E4 D4 C4:3'],
    amazing: ['Amazing Grace', 'm', 'D4 G4:2 B4:.5 G4:.5 B4:2 A4 G4:2 E4 D4:2'],
    auld: ['Auld Lang Syne', 'm', 'C4 F4:1.5 F4:.5 F4 A4 G4:1.5 F4:.5 G4 A4 F4:1.5 F4:.5 A4 C5 D5:3'],
    susanna: ['Oh! Susanna', 'm', 'C4:.5 D4:.5 E4 G4 G4 A4 G4 E4 C4:1.5 D4:.5 E4 E4 D4 C4 D4:2'],
    camptown: ['Camptown Races', 'h', 'G4:.5 G4:.5 E4:.5 G4:.5 A4:.5 G4:.5 E4 E4:.5 D4:1.5 E4:.5 D4:1.5'],
    odejoy: ['Ode to Joy (Beethoven)', 'm', 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2'],
    elise: ['Für Elise (Beethoven)', 'm', 'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5'],
    fifth: ["Beethoven's Fifth Symphony", 'e', 'G4:.4 G4:.4 G4:.4 D#4:2 R:.6 F4:.4 F4:.4 F4:.4 D4:2.5'],
    mountain: ['In the Hall of the Mountain King (Grieg)', 'h', 'B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4 F4:.5 C#4:.5 F4 E4:.5 C4:.5 E4'],
    bride: ['Here Comes the Bride (Bridal Chorus)', 'e', 'C4 F4:.75 F4:.25 F4:2 C4 G4:.75 E4:.25 F4:2'],
    lullaby: ["Brahms' Lullaby", 'm', 'E4:.5 E4:.5 G4:2 E4:.5 E4:.5 G4:2 E4:.5 G4:.5 C5 B4:1.5 A4:.5 A4 G4'],
    nacht: ['Eine kleine Nachtmusik (Mozart)', 'h', 'G4 D4:.5 G4 D4:.5 G4:.5 D4:.5 G4:.5 B4:.5 D5:2'],
    entertainer: ['The Entertainer (Joplin)', 'h', 'D4:.25 D#4:.25 E4:.25 C5:.5 E4:.25 C5:.5 E4:.25 C5:1.5'],
    greensleeves: ['Greensleeves', 'h', 'A4 C5:2 D5 E5:1.5 F5:.5 E5 D5:2 B4 G4:1.5 A4:.5 B4 C5:2 A4'],
    weasel: ['Pop Goes the Weasel', 'm', 'C4 C4:.5 D4 D4:.5 E4:.5 G4:.5 E4:.5 C4:1.5']
  };
  window.TT_TUNES = Object.fromEntries(Object.entries(T).map(([id, [title, d, notes]]) => [id, {title, d, notes}]));
  // Multiple-choice items [tuneId, title, wrong1, wrong2, wrong3]; wrong titles are other tunes of the same kind.
  const ids = Object.keys(T), pickWrong = id => { const o = ids.filter(x => x !== id).sort(() => Math.random() - .5); return o.slice(0, 3).map(x => T[x][0]); };
  window.TT_TUNE_ITEMS = {e: [], m: [], h: []};
  for (const id of ids) window.TT_TUNE_ITEMS[T[id][1]].push([id, T[id][0], ...pickWrong(id)]);
  const freq = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); if (!m) return 0; const k = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11}[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (k - 9) / 12 + (+m[3] - 4)); };
  let ctx = null, playing = [];
  window.TT_playTune = (id, opts = {}) => {
    const t = window.TT_TUNES[id]; if (!t) return 0;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { return 0; }
    playing.forEach(o => { try { o.stop(); } catch (e) {} }); playing = [];
    const beat = 60 / (opts.bpm || 132); let at = ctx.currentTime + .05;
    for (const tok of t.notes.trim().split(/\s+/)) {
      const [n, b] = tok.split(':'), dur = (b ? +b : 1) * beat, f = freq(n);
      if (f) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.22, at + .015); g.gain.setValueAtTime(.22, at + dur * .7); g.gain.exponentialRampToValueAtTime(.001, at + dur * .95);
        o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + dur); playing.push(o); }
      at += dur;
    }
    return at - ctx.currentTime;
  };
  window.TT_stopTune = () => { playing.forEach(o => { try { o.stop(); } catch (e) {} }); playing = []; };
})();
