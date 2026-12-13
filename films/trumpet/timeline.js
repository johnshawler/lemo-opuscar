// One timeline for picture, sound and subtitles. 100 bpm, 4/4: beat 0.6 s, bar 2.4 s. Times in seconds.
export const BPM = 100, BEAT = 0.6, BAR = 2.4;
export const bt = (bar, beat = 1) => (bar - 1) * BAR + (beat - 1) * BEAT;   // bar 1 beat 1 = 0.0 s
export const FULL = 90.0;
export const SLOW = 100;            // the lips are shown slowed ×1/100 (stated on screen)

// narration starts (durations come from voice/dur.json)
export const VO = [
  { id: 'v01', t: 0.7 }, { id: 'v02', t: 5.2 }, { id: 'v03', t: 10.2 }, { id: 'v04', t: 14.4 }, { id: 'v05', t: 17.4 },
  { id: 'v06', t: 21.9 }, { id: 'v07', t: 26.5 }, { id: 'v08', t: 33.6 }, { id: 'v09', t: 38.6 },
  { id: 'v10', t: 42.6 }, { id: 'v11', t: 47.4 }, { id: 'v12', t: 54.6 }, { id: 'v13', t: 58.2 },
  { id: 'v14', t: 62.3 }, { id: 'v15', t: 66.2 }, { id: 'v16', t: 69.9 }, { id: 'v17', t: 79.8 }, { id: 'v18', t: 84.6 },
];

// a test scale: 8 notes, one per step from t0; each note { m (MIDI), play: 'open' | 'gap' | 'lip' | 'key' | 'valve', n, k (key), v (valves) }
const scale = (t0, step, notes) => notes.map((o, i) => ({ t: +(t0 + i * step).toFixed(3), ...o }));
const DMAJ = [62, 64, 66, 67, 69, 71, 73, 74];

export const CUE = {
  // TOMB (bars 1–4): the silver trumpet draws itself on in grey line, then takes its colours
  draw: [0.3, 2.6], dyeE: 3.0, dyeT: [3.2, 4.6], dim57: 6.2,
  // LADDER (bars 5–9): close on the mouth end; lips buzz, the air rings; the keyboard strip and three rungs
  lipsIn: [9.7, 10.3], buzz: 10.45, ring: 12.1, strip: [14.6, 15.8], reach: 18.0, rungs: [18.6, 19.2, 19.8], lipsOut: [20.4, 20.9],
  // CLIMB (bars 10–17): a long straight tube draws on and folds into the loop; the strip recomputes; the test scale low, then high
  longDraw: [21.9, 23.4], fold: [23.6, 26.4], dyeNat: [26.4, 27.6], lad2: [26.6, 27.6],
  low: scale(28.8, BEAT, [
    { m: 62, play: 'open', n: 4 }, { m: 64, play: 'gap' }, { m: 66, play: 'open', n: 5 }, { m: 67, play: 'gap' },
    { m: 69, play: 'open', n: 6 }, { m: 71, play: 'gap' }, { m: 73, play: 'gap' }, { m: 74, play: 'open', n: 8 }]),
  high: scale(36.0, BEAT, [
    { m: 74, play: 'open', n: 8 }, { m: 76, play: 'open', n: 9 }, { m: 78, play: 'open', n: 10 }, { m: 79, play: 'lip', n: 11 },
    { m: 81, play: 'open', n: 12 }, { m: 83, play: 'lip', n: 13 }, { m: 85, play: 'open', n: 15 }, { m: 86, play: 'open', n: 16 }]),
  names: 39.7, tutOff: [40.8, 41.6],
  // DRILL (bars 18–24): keys land on the bell yard; key 1 opens: the air leaves at its hole; the test scale with keys
  keysIn: [43.2, 43.8, 44.4, 45.0, 45.6], keyOpen: 48.0, puff: [48.4, 49.6], shorter: 49.0, ladUp: 50.8, keyClose: 52.55,
  keyed: scale(52.8, BEAT, [
    { m: 62, play: 'open', n: 4 }, { m: 64, play: 'key', n: 4, k: 2 }, { m: 66, play: 'open', n: 5 }, { m: 67, play: 'key', n: 5, k: 1 },
    { m: 69, play: 'open', n: 6 }, { m: 71, play: 'key', n: 6, k: 2 }, { m: 73, play: 'key', n: 6, k: 4 }, { m: 74, play: 'open', n: 8 }]),
  // DETOUR (bars 25–29): the keyed trumpet lifts out; the modern trumpet lands; valves 2, 1, 3 in turn
  natOff: [57.0, 57.6], trLand: [57.6, 58.4], silence: [61.75, 62.4],
  presses: [{ v: 2, t: 62.4, up: 65.1, air: [63.0, 64.4], shift: 64.0 }, { v: 1, t: 66.0, up: 67.35, air: [66.05, 66.65], shift: 66.5 },
    { v: 3, t: 67.8, up: 69.0, air: [67.85, 68.45], shift: 68.3 }],
  // WHOLE (bars 30–33): seven rows fill the strip; the test scale at speed with the pistons; a short fanfare
  rows: 70.2, rowStep: .3, gone: 72.0,
  modern: [
    ...scale(73.2, .3, [[62, [1, 2]], [64, [2]], [66, [2, 3]], [67, [1, 2]], [69, [2]], [71, [1, 2]], [73, [2]], [74, []]].map(([m, v]) => ({ m, play: 'valve', v, d: .27 }))),
    { t: 75.6, m: 69, play: 'valve', v: [2], d: .27 }, { t: 75.9, m: 74, play: 'valve', v: [], d: .27 }, { t: 76.2, m: 78, play: 'valve', v: [2, 3], d: .27 },
    { t: 76.5, m: 81, play: 'valve', v: [2], d: .55 }, { t: 77.1, m: 78, play: 'valve', v: [2, 3], d: .27 }, { t: 77.4, m: 81, play: 'valve', v: [2], d: .27 },
    { t: 77.7, m: 86, play: 'valve', v: [], d: 1.45 },
  ],
  // ENDING (bars 34–38): the three trumpets to one scale; title block
  end: 79.2, tags: [80.2, 80.8, 81.4], title: 85.2,
};
export const DMAJ_SCALE = DMAJ;
export const CAM_CUTS = [9.6, 21.6, 26.4, 38.6, 42.6, 57.6, 69.6, 79.2];
