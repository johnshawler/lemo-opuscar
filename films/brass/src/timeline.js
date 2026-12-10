// The grid and the script. 96 bpm in 4/4: one bar = 2.5 s, one beat = 0.625 s = 15 frames at 24 fps, so every cue below
// is on a whole frame. bar(n, beat) is the time of that beat (both counted from 1).
export const FPS = 24, BPM = 96, BEAT = 60 / BPM, BAR = 4 * BEAT, DUR = 72 * BAR;
export const bar = (n, beat = 1) => (n - 1) * BAR + (beat - 1) * BEAT;

// Narration: t = start (s), d = length (s) of the recorded line, cues = how it is split into subtitle lines.
// d is replaced by the measured length of each recording (voice/lines.json) when the voice is made.
export const LINES = [
  { id: 'n01', t: 1.0, d: 3.0, cues: ['This is a trumpet from the year seventeen hundred.'] },
  { id: 'n02', t: 4.3, d: 4.4, cues: ['No valves. No holes.', 'Just two meters of folded brass tube.'] },
  { id: 'n03', t: 12.8, d: 4.6, cues: ['The sound starts at the lips.', 'They buzz in the mouthpiece, hundreds of times a second.'] },
  { id: 'n04', t: 18.0, d: 5.6, cues: ['The tube does the rest.', 'The air inside it can only ring at certain notes: its harmonics.'] },
  { id: 'n05', t: 25.6, d: 5.6, cues: ['Tighten the lips, and the note jumps up a ladder.', 'But down low, the rungs are far apart.'] },
  { id: 'n06', t: 37.7, d: 4.6, cues: ['Most notes are simply missing.', 'To reach them, the tube has to change its length.'] },
  { id: 'n07', t: 43.3, d: 5.2, cues: ['The oldest answer is a slide.', 'Pull it out, the tube grows, and every note sinks.'] },
  { id: 'n08', t: 51.4, d: 3.6, cues: ['Trombones have worked this way since the fourteen hundreds.'] },
  { id: 'n09', t: 58.2, d: 7.4, cues: ['Horn players carried spare coils called crooks,', 'and swapped one in for each new key.', 'Never in the middle of a tune.'] },
  { id: 'n10', t: 70.6, d: 7.4, cues: ['Others drilled holes, as on a flute.', 'The serpent, and later the keyed ophicleide,', 'could reach every note.'] },
  { id: 'n11', t: 82.2, d: 5.6, cues: ['But a note that leaves through a hole never reaches the bell,', 'and the tone turns uneven from note to note.'] },
  { id: 'n12', t: 93.1, d: 4.4, cues: ['Then, in eighteen eighteen,', 'two musicians in Prussia patented the valve.'] },
  { id: 'n13', t: 98.6, d: 3.6, cues: ['Press it, and the air takes a detour through an extra loop.'] },
  { id: 'n14', t: 104.2, d: 3.6, cues: ['Six percent more tube, and the note drops a half step.'] },
  { id: 'n15', t: 110.5, d: 5.0, cues: ['Three valves, in combination, give seven lengths.', 'Enough to fill every gap.'] },
  { id: 'n16', t: 120.6, d: 4.8, cues: ["The horn's valve turns instead of sliding.", 'A quarter turn, the same detour.'] },
  { id: 'n17', t: 130.5, d: 3.4, cues: ['Today the family is one idea at four sizes.'] },
  { id: 'n17b', t: 132.5, d: 8.4, cues: ['Trumpet.', 'Trombone.', 'Horn.', 'Tuba.'], at: [0, 2.5, 5.0, 7.5] },
  { id: 'n18', t: 144.2, d: 2.6, cues: ['Unroll them, and you can see it.'] },
  { id: 'n18b', t: 147.6, d: 6.2, cues: ['One and a half meters.', 'Nearly three.', 'Nearly four.', 'Five and a half.'], at: [0, 1.25, 2.5, 3.75] },
  { id: 'n19', t: 155.1, d: 3.4, cues: ['Double the tube, and every note drops an octave.'] },
  { id: 'n20', t: 165.1, d: 5.4, cues: ['A buzz, a tube, and a way to change its length.', 'That is the whole brass family.'] },
];
// subtitle cues: each line's time is shared out by the length of its cues (or placed by `at`), held ≥ 1.8 s and ≥ speech + 0.6 s
export const CUES = (() => {
  const out = [];
  for (const L of LINES) {
    const n = L.cues.map(c => c.length + 8), tot = n.reduce((a, b) => a + b, 0); let acc = 0;
    L.cues.forEach((text, i) => {
      const t0 = L.at ? L.t + L.at[i] : L.t + L.d * acc / tot; acc += n[i];
      const sp = L.at ? Math.max(.7, text.length * .075) : L.d * n[i] / tot;
      out.push({ t0, t1: t0 + Math.max(1.8, sp + .6), text, line: L.id });
    });
  }
  out.sort((a, b) => a.t0 - b.t0);
  for (let i = 0; i < out.length - 1; i++) out[i].t1 = Math.min(out[i].t1, out[i + 1].t0 - .04);
  return out;
})();
