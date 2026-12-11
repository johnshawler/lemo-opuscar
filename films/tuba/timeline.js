// One timeline for picture, sound and subtitles. 3/4 at 120 beats a minute: a beat is 0.5 s, a bar 1.5 s. Times in seconds.
export const BEAT = 0.5, BAR = 1.5;
export const bt = (bar, beat = 1) => (bar - 1) * BAR + (beat - 1) * BEAT;   // bar 1 beat 1 = 0.0 s
export const FULL = 90.0;
export const SLOW = 100;            // the lips are shown slowed ×1/100 (stated on screen)

// narration starts (durations come from voice/dur.json)
export const VO = [
  { id: 'v01', t: 0.6 }, { id: 'v02', t: 6.9 }, { id: 'v03', t: 13.9 }, { id: 'v04', t: 16.5 }, { id: 'v05', t: 18.4 },
  { id: 'v06', t: 23.6 }, { id: 'v07', t: 28.2 }, { id: 'v08', t: 34.1 }, { id: 'v09', t: 37.9 }, { id: 'v10', t: 46.4 },
  { id: 'v11', t: 54.2 }, { id: 'v12', t: 56.5 }, { id: 'v13', t: 58.5 }, { id: 'v14', t: 62.9 }, { id: 'v15', t: 68.1 },
  { id: 'v16', t: 71.4 }, { id: 'v17', t: 75.9 }, { id: 'v18', t: 81.0 }, { id: 'v19', t: 85.5 },
];

// notes: { t, m (MIDI), d, rung, ... }
const seq = (t0, step, ms, o = {}) => ms.map((m, i) => ({ t: +(t0 + i * step).toFixed(4), m, d: step - .05, ...o }));

export const CUE = {
  // SERPENT (bars 1–9): the serpent draws on in grey line, takes its colours; the ruler draws in; the column lands on it
  draw: [0.3, 3.0], dyeE: 3.2, dyeT: [3.4, 5.0], dyeC: [5.2, 5.8], ruler: [6.4, 7.6], bar: 7.8, sixHoles: 11.3,
  // HOLES (bars 10–18): close on the mouthpiece; lips buzz, the column rings; pull out; holes open one by one: C2 … B2
  lipsIn: [13.5, 14.0], buzz: 14.1, ring: 15.0, lipsOut: [17.3, 17.7],
  scale: seq(19.5, .5, [36, 38, 40, 41, 43, 45, 47], { rung: 1 }),   // C2 (all closed), then hole after hole
  closeAll: [23.2, 23.7], fingers: [24.0, 27.0],
  // KEYS (bars 19–31): the ophicleide lands; its keys; one key opens; Berlioz; the Dies irae (F E F D E C D D)
  opLand: [27.6, 28.4], keysDye: [32.4, 33.4], keyDemo: [{ t: 35.3, k: 0, m: 48, d: .9 }, { t: 36.3, k: 4, m: 52, d: 1.0 }],
  berlioz: 38.3,
  chant: [...seq(41.5, .5, [53, 52, 53, 50, 52, 48, 50], { rung: 2 }), { t: 45.0, m: 50, d: .95, rung: 2 }],
  // VALVES (bars 32–39): the bass tuba in F lands; its five valves; F2 open; a valve adds its loop: E2; another: E♭2
  tfLand: [46.0, 46.8], valvesDye: [51.6, 52.4], open: { t: 53.0, m: 41, d: .85 },
  silence: [53.9, 54.45],
  press: [{ t: 54.5, up: 55.5, v: 2, m: 40, d: .9 }, { t: 56.0, up: 57.3, v: 1, m: 39, d: 1.1 }],
  // BOTTOM (bars 40–54): today's tuba lands; 5.5 m; the wide bore; the pedal; the bottom octave's rows; the run down
  tbLand: [58.0, 58.9], bore: 61.2, pedalSil: [65.9, 66.5], pedal: { t: 66.5, m: 22, d: 1.4 },
  rows: [69.0, 70.6],
  run3: 72.0, out: 75.4, v4: 76.5, run4: 77.0, pedal2: 79.5,
  // ENDING (bars 54–60): serpent, ophicleide, tuba to one scale; title block
  end: 80.5, tags: [81.0, 81.6, 82.2], title: 85.2,
};
// the bottom octave on today's tuba: row k = k semitones under B♭1 (rung 2), the valves that make it (ideal lengths)
export const ROWS = [[], [2], [1], [1, 2], [2, 3], [1, 3], [1, 2, 3], [4, 1], [4, 1, 2], [4, 2, 3], [4, 1, 3], [4, 1, 2, 3]];
CUE.runNotes = [
  ...ROWS.slice(0, 7).map((v, k) => ({ t: CUE.run3 + k * .5, k, m: 34 - k, d: .45, rung: 2, valves: v })),
  ...ROWS.slice(7).map((v, j) => ({ t: CUE.run4 + j * .5, k: 7 + j, m: 27 - j, d: .45, rung: 2, valves: v })),
  { t: CUE.pedal2, k: 12, m: 22, d: 1.0, rung: 1, valves: [] },
];
export const CAM_CUTS = [13.5, 27.5, 46.0, 58.0, 80.5];
