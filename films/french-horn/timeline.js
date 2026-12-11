// One timeline for picture, sound and subtitles. 6/8 at 75 dotted-quarter beats a minute: a beat is 0.8 s, a bar 1.6 s,
// an eighth 0.2667 s. Times in seconds.
export const BEAT = 0.8, BAR = 1.6, EIGHTH = BEAT / 3;
export const bt = (bar, beat = 1) => (bar - 1) * BAR + (beat - 1) * BEAT;   // bar 1 beat 1 = 0.0 s
export const FULL = 90.0;
export const SLOW = 100;            // the lips are shown slowed ×1/100 (stated on screen)

// narration starts (durations come from voice/dur.json)
export const VO = [
  { id: 'v01', t: 0.6 }, { id: 'v02', t: 5.6 }, { id: 'v03', t: 11.4 }, { id: 'v04', t: 15.4 }, { id: 'v05', t: 18.6 },
  { id: 'v06', t: 21.4 }, { id: 'v07', t: 23.6 }, { id: 'v08', t: 29.4 }, { id: 'v09', t: 35.2 }, { id: 'v10', t: 38.8 },
  { id: 'v11', t: 45.0 }, { id: 'v12', t: 48.8 }, { id: 'v13', t: 53.8 }, { id: 'v14', t: 57.4 }, { id: 'v15', t: 64.8 },
  { id: 'v16', t: 69.8 }, { id: 'v17', t: 74.0 }, { id: 'v18', t: 80.0 }, { id: 'v19', t: 82.9 },
];

const E = EIGHTH;
// a phrase: [start, [[midi, eighths, how]...]]: how = 'open' | 'hand'
const phrase = (t0, notes) => { let t = t0; return notes.map(([m, n, how, rung]) => { const o = { t: +t.toFixed(4), m, d: n * E - .03, how: how || 'open', rung }; t += n * E; return o; }); };

export const CUE = {
  // HUNT (bars 1–7): the hunting horn draws on in grey line, takes its colours; its tube length; the bell points back
  draw: [0.3, 2.8], dyeE: 3.2, dyeT: [3.4, 5.0], len: 4.8, back: 7.2,
  // LADDER (bars 8–18): close on the mouthpiece; lips buzz, the air rings; the spiral; rungs low, then high; the call
  lipsIn: [11.3, 11.8], buzz: 11.95, ring: 13.0, spiral: [15.2, 16.8],
  low: [18.9, 19.45, 20.0],                                    // rungs 2, 3, 4: far apart
  high: 21.6, highStep: E / 2,                                 // rungs 5 … 16, a sixteenth apart: crowding
  // the hunting call on the D horn (rungs 8, 10, 12, 16): A A D A | F♯ A D
  call: phrase(25.6, [[69, 2, 'open', 12], [69, 1, 'open', 12], [74, 2, 'open', 16], [69, 1, 'open', 12], [66, 2, 'open', 10], [69, 1, 'open', 12], [62, 3, 'open', 8]]),
  lipsOut: [28.5, 28.9],
  // HAND (bars 19–30): the hand horn lands; the hand slides into the bell; F4 sounds; the hand closes: F4 bends to E4; a phrase
  natLand: [28.8, 29.6], handIn: [32.4, 33.6], bendNote: [34.4, 38.4], bend: [36.0, 37.2],
  phrase: phrase(41.6, [[72, 2, 'open', 12], [70, 1, 'hand', 11], [69, 2, 'open', 10], [67, 1, 'open', 9], [65, 2, 'open', 8], [64, 1, 'hand', 8], [65, 3, 'open', 8]]),
  mozart: 45.0,
  // ROTOR (bars 31–40): the double horn lands (played as an F horn); one note, silence; rotor 2 turns: the air takes its loop;
  // the ladder turns down a semitone with the note; then rotors 1 and 3
  dhLand: [48.0, 48.8], openNote: [52.6, 53.5], silence: [53.6, 54.5],
  rotors: [
    { id: 2, t: 54.6, up: 59.9, air: [54.7, 56.0], turn: 58.4, note: 64, semi: 1 },
    { id: 1, t: 60.8, up: 62.0, air: [60.82, 61.2], turn: 60.9, note: 63, semi: 2 },
    { id: 3, t: 62.4, up: 63.75, air: [62.42, 62.8], turn: 62.5, note: 62, semi: 3 },
  ],
  // DOUBLE (bars 41–49): the thumb rotor drops in; names; the thumb: F coil out of play, the ladder swaps; room around F5
  thumbIn: [64.0, 64.8], thumbTag: 66.2, tubeTag: 68.0, press: 70.4, swap: [70.5, 71.3], release: 74.1, press2: 76.1,
  f5: [{ t: 74.5, side: 'F' }, { t: 76.5, side: 'Bb' }],
  // ENDING (bars 50–56): the three horns to one scale; the hand returns to the bell; title block
  end: 79.2, tags: [80.0, 80.6, 81.2], handBack: [82.9, 83.7], title: 85.6,
  // the call again, now on the modern horn in F: C C F C A C F
  coda: phrase(84.8, [[72, 2, 'open', 12], [72, 1, 'open', 12], [77, 2, 'open', 16], [72, 1, 'open', 12], [69, 2, 'open', 10], [72, 1, 'open', 12], [65, 3, 'open', 8]]),
};
export const CAM_CUTS = [11.2, 28.8, 48.0, 64.0, 79.2];
