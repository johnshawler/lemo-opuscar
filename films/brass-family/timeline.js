// One timeline for picture, sound and subtitles. 100 bpm, 4/4: beat 0.6 s, bar 2.4 s. Times in seconds.
export const BPM = 100, BEAT = 0.6, BAR = 2.4;
export const FULL = 94.0;
export const SLOW = 200;            // the acoustic picture is slowed ×1/200 (stated on screen)

// narration starts (durations come from voice/dur.json)
export const VO = [
  { id: 'v01', t: 0.4 }, { id: 'v02', t: 7.6 }, { id: 'v03', t: 12.8 }, { id: 'v04', t: 19.1 },
  { id: 'v05', t: 21.9 }, { id: 'v06', t: 24.4 }, { id: 'v07', t: 29.8 }, { id: 'v08', t: 36.2 },
  { id: 'v09', t: 41.0 }, { id: 'v10', t: 46.6 }, { id: 'v11', t: 50.2 }, { id: 'v12', t: 56.6 },
  { id: 'v13', t: 65.0 }, { id: 'v14', t: 68.2 }, { id: 'v15', t: 72.4 }, { id: 'v16', t: 75.8 }, { id: 'v17', t: 78.6 },
];

export const CUE = {
  valvesOff: [0.6, 1.4],        // valve block lifts away
  unwind: [1.2, 3.6],           // the trumpet unwinds into a straight tube
  dim: 3.6, dimNum: 4.0,         // dimension line, then "4 ft 10 in"
  cutSweep: [7.2, 8.4],          // section plane sweeps down to the tube's centreline
  lipsIn: [9.1, 9.8],            // the player's face slides in; the lips seal round the rim
  dyeEnergy: [9.8, 11.0],
  musicOut1: 11.4,
  buzz: 12.0,                    // first lip opening (downbeat)
  slowTag: 12.6,
  faceOff: 22.6,                 // the face leaves the picture with the camera; hidden from here
  dyeTrans: [21.6, 24.0],        // green travels mouthpiece → bell
  ring: 24.0,                    // the tube's note: B♭3 (n = 2)
  crane: 28.8,
  ladder: 29.4,
  rungs: [[31.2, 3], [32.4, 4], [33.6, 5], [34.8, 6]],
  gap: 37.2,
  lipsOut: [39.6, 40.2],
  rewind: [40.2, 42.0],
  valvesIn: [42.0, 42.6],
  musicOut2: 43.2,
  press: 43.8,                   // valve 2 goes down
  loopDye: [43.9, 44.9],
  plus: 45.0,                    // "+3.5 in"
  combos: 49.2,                  // seven lengths, one per beat
  aside: [55.2, 56.4],           // trumpet moves to its place in the row
  tbLand: [55.8, 56.4],
  tbDye: [56.4, 57.6],
  slide: 59.4,                   // positions 1…7, one per beat
  slideBack: [65.4, 65.4],       // the slide is home again at the cut to the stage (no move on screen)
  family: 65.4,                  // cut to the stage, on "family"
  octave: [69.0, 70.2],          // trumpet B♭3, then trombone B♭2
  hnLand: [71.4, 72.0], hnDye: [72.0, 73.2], hnNote: 73.2,
  tuLand: [75.0, 75.6], tuDye: [75.6, 76.4], tuNote: 76.2,
  extrasOff: [76.8, 77.4],
  unwindAll: [77.4, 79.8],
  dims: 80.0,
  musicOut3: 83.2,
  chord: 84.0,
  rewindAll: [85.2, 87.6],
  extrasIn: [87.6, 88.2],
  title: 88.4,
};

// valve combinations, open → six semitones down (the standard fingering chart)
export const COMBOS = [[], [2], [1], [1, 2], [2, 3], [1, 3], [1, 2, 3]];
