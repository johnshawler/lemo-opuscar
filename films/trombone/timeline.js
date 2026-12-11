// One timeline for picture, sound and subtitles. 96 bpm, 4/4: beat 0.625 s, bar 2.5 s. Times in seconds.
export const BPM = 96, BEAT = 0.625, BAR = 2.5;
export const bt = (bar, beat = 1) => (bar - 1) * BAR + (beat - 1) * BEAT;   // bar 1 beat 1 = 0.0 s
export const FULL = 90.0;
export const SLOW = 100;            // the lips are shown slowed ×1/100 (stated on screen)

// narration starts (durations come from voice/dur.json)
export const VO = [
  { id: 'v01', t: 0.6 }, { id: 'v02', t: 4.4 }, { id: 'v03', t: 9.4 }, { id: 'v04', t: 12.4 }, { id: 'v05', t: 17.6 },
  { id: 'v06', t: 22.6 }, { id: 'v07', t: 30.4 }, { id: 'v08', t: 34.0 }, { id: 'v09', t: 38.5 },
  { id: 'v10', t: 43.2 }, { id: 'v11', t: 48.9 }, { id: 'v12', t: 55.0 }, { id: 'v13', t: 58.75 },
  { id: 'v14', t: 63.8 }, { id: 'v15', t: 69.4 }, { id: 'v16', t: 74.4 }, { id: 'v17', t: 80.0 }, { id: 'v18', t: 83.1 },
];

export const CUE = {
  // ASSEMBLE (bars 1–4): the sackbut's parts fly together, then it dyes by system
  parts: [[0.30, 1.25], [0.94, 1.88], [1.56, 2.50], [2.19, 3.13], [2.81, 3.75]],   // bell section, inner slide, outer slide, mouthpiece, stays
  dyeE: 4.0, dyeT: [4.2, 5.6], dyeC: 5.8,
  // ORIGIN (bars 4–9): a slide trumpet lands in front; its body slides on one tube; the sackbut's slide answers with two
  sltLand: [8.4, 9.05], sltSlide: [10.0, 12.5], sbSlide: [15.0, 17.0], names: 17.6, sltOff: [20.6, 21.4],
  // LADDER (bars 9–12): lips buzz, the air column rings, five rungs
  lipsIn: [21.3, 21.9], buzz: 22.5, dyeAir: [23.1, 24.4], ring: 24.4, rungs: [25.0, 25.625, 26.25, 26.875, 27.5], lipsOut: [28.3, 28.75],
  // POSITIONS (bars 12–18): silence, then the slide; seven positions; seven ladders fill the scale
  silence1: [28.75, 30.0], pos2: 30.0, dims: 31.0, posRun: 35.0, union: 38.75, posBack: [41.25, 41.9],
  // HISTORY (bars 18–26)
  low: 42.5, track: [43.0, 48.0], trioLand: [48.1, 48.75], trioChord: 51.25,
  toValve: [53.75, 55.0], trioOff: [53.75, 54.5], valveGrow: [55.6, 57.0], press: 59.4, loopAir: [59.6, 60.9], fourth: 61.85, release: 62.9,
  bell: [64.9, 66.5],
  // JAZZ (bars 28–32)
  jazz: 68.8, silence2: [71.6, 72.5], gliss1: [72.5, 74.1], gliss2: [76.25, 78.4],
  // ENDING (bars 32–36)
  rise: [78.75, 80.6], oldGlide: [79.0, 80.6], cmp: 80.6, sameSlide: [83.6, 85.6], title: 85.0,
};

// the stops: slide position n (1…7) lowers every note by n − 1 semitones; travel = L(2^((n−1)/12) − 1) / 2
export const GLISS1 = [[0, 6], [.25, 6], [1.0, 1], [1.6, 1]];          // (s after start, position): a rising smear 6 → 1
export const GLISS2 = [[0, 1], [.5, 4], [.75, 4], [1.25, 2], [1.5, 2], [2.15, 5.6]];   // a phrase, ending on a falling smear
