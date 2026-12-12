// The Brass Family (about 94 s). One timeline (timeline.js) drives picture, sound events and subtitles.
// A trumpet unwinds into its true 1.48 m tube; lips buzz into the cup (energy), the air column rings on its ladder of
// harmonics (transmission), valves add loops of tube to fill the gaps (control); a trombone slide does the same; the whole
// family is the same tube at four lengths, unwound side by side, then wound back up into one B♭ chord.
import * as THREE from 'three';
import { makePost } from './post.js';
import { SHARED } from './mat.js';
import { PAL, TR, TB, trumpet, trombone, horn, tuba } from './instruments.js';
import { FULL, VO, CUE, COMBOS, SLOW, BEAT } from './timeline.js';
import { makeFace } from './face.js';
import { makeStage } from './stage.js';

THREE.ColorManagement.enabled = false;
const QS = new URLSearchParams(location.search);
// the instruments stay whole: no section cut (set true, or ?section, to show them cut open with hatching)
const SECTION = QS.has('section');
const NOSUBS = QS.has('nosubs');
const W = 1920, H = 1080;
const deg = d => d * Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eo = u => 1 - Math.pow(1 - u, 3);
const ei = u => u * u * u;
const lerp = (a, b, k) => a + (b - a) * k;
const C = h => new THREE.Color(h);
const COL = { neutral: C(PAL.neutral), energy: C(PAL.energy), trans: C(PAL.trans), ctrl: C(PAL.ctrl), accent: C(PAL.accent) };

// ───────────────────────── renderer ─────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(C(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, .01, 40);
const post = makePost(renderer, scene, camera, W, H, PAL, 2);

// ───────────────────────── instruments ─────────────────────────
const T = trumpet(), B = trombone(), Hn = horn(), U = tuba();
const FACE = makeFace(PAL); T.inner.add(FACE.group);
// the stage for the family scene; its boards sit at the trombone's shadow height, and the horn and tuba are raised so
// that every instrument's shadow falls on the boards
const FLOOR = -.108, STAGE = makeStage(FLOOR - .004); scene.add(STAGE.group);
const ALL = [T, B, Hn, U];
B.windOrder = Hn.windOrder = U.windOrder = 'end';   // the family rolls up from the bell end, one bend after another
B.stagger = Hn.stagger = U.stagger = .75;
U.rotE = w => ss(clamp((w - .78) / .22));   // the tuba turns its half turn while still coiled, then unwinds (its long tube never sweeps the frame)
for (const i of ALL) scene.add(i.group);

// coiled places in the family row, and the straight "bar chart" (mouthpieces aligned at x = X0)
const ROW = { trumpet: [-1.66, 0], trombone: [-.62, -.02], horn: [.34, 0], tuba: [1.42, .02] };
const X0 = -2.78, LANE = { trumpet: -.78, trombone: -.26, horn: .26, tuba: .80 };
function straightCentre(ins) {          // bbox centre of the unwound tube, rim at X0
  const x0 = -ins.mpLen, x1 = ins.L + ins.rO[ins.rO.length - 1];
  return [X0 + ins.mpLen + (x0 + x1) / 2, LANE[ins.name]];
}
// pose: wind w (1 coiled … 0 straight); centre blends between the straight and coiled places
function pose(ins, w, cc, cs, y = 0, params) {
  ins.update(w, params);
  const k = ins.ks(w).reduce((a, b) => a + b, 0) / ins.cmds.length;
  const e = ss(clamp(w <= 0 ? 0 : (w >= 1 ? 1 : (k - ins.k0) / (1 - ins.k0))));
  ins.group.rotation.y = (ins.rotC || 0) * (ins.rotE ? ins.rotE(w) : e);   // the horn and tuba lie turned when coiled, straight in the bar chart
  ins.place(lerp(cs[0], cc[0], e), lerp(cs[1], cc[1], e), y);
}
for (const i of ALL) { i.k0 = i.cmds.filter(c => c.t !== 'A' && !c.dy).length / i.cmds.length; }
// a fixed reference: the straight trumpet's centre at the origin
const T_STRAIGHT_C = [0, 0];

// ───────────────────────── acoustic clock (picture slowed ×1/200) ─────────────────────────
const F1 = 116.54;                                         // trumpet's pedal B♭2: harmonic n sounds n × 116.54 Hz
function trumpetN(t) { let n = 2; for (const [tt, k] of CUE.rungs) if (t >= tt) n = k; return n; }
const DT = .002, NPH = Math.ceil(FULL / DT) + 2, PH = new Float64Array(NPH);
for (let i = 1; i < NPH; i++) PH[i] = PH[i - 1] + 2 * Math.PI * (trumpetN(i * DT) * F1 / SLOW) * DT;
const phaseT = t => { const x = clamp(t / DT, 0, NPH - 2), i = Math.floor(x); return PH[i] + (PH[i + 1] - PH[i]) * (x - i); };
const buzzAmp = t => seg(t, CUE.buzz - .05, CUE.buzz + .25) * (1 - seg(t, 35.7, 36.3));
const waveAmpT = t => ss(seg(t, CUE.ring - .2, CUE.ring + .5)) * (1 - ss(seg(t, 35.8, 36.6)));
// chord: each straight tube on its own harmonic (tuba B♭1 n=2, trombone D4 n=5, horn F4 n=8, trumpet B♭4 n=4)
const CHORD = { trumpet: { n: 4, f: 466.16 }, trombone: { n: 5, f: 293.66 }, horn: { n: 8, f: 349.23 }, tuba: { n: 2, f: 58.27 } };
const chordAmp = t => ss(seg(t, CUE.chord - .05, CUE.chord + .4)) * (1 - ss(seg(t, CUE.rewindAll[0] + .6, CUE.rewindAll[0] + 1.4)));

// ───────────────────────── camera ─────────────────────────
// keys: t, el, az (deg, from +z), d, target x y z, fov
const K = (t, el, az, d, x, y, z) => ({ t, el, az, d, x, y, z });
// reference points (world) computed from the instruments' rest poses
pose(T, 0, [0, 0], T_STRAIGHT_C); T.group.updateMatrixWorld(true);
const RIM = T.world(-T.mpLen, 0, 0), BELL_END = T.world(T.L, 0, 0);
pose(T, 1, [0, 0], T_STRAIGHT_C); T.group.updateMatrixWorld(true);
// valve 2's casing, a little above its lower port (the pistons lie in the wrap plane, buttons up the picture)
const V2 = (() => { const p = T.valveParts.find(p => p.v.id === 2); return T.world(p.port.x, 0, p.port.z - .03); })();
const CAMS = [
  [ // shot 1: the trumpet unwinds, pull back to the whole tube
    K(0, 34, -22, 1.38, 0, 0, -.02), K(1.2, 33, -20, 1.5, 0, 0, -.02), K(3.6, 30, -12, 2.85, 0, 0, -.02), K(7.0, 29, -8, 2.75, 0, 0, -.02),
  ],
  [ // shots 2–3: to the mouthpiece end, crane down through the cut, close on the cup; slow push-in during the buzz
    K(7.2, 29, -8, 2.75, 0, 0, -.02), K(8.4, 16, 6, .42, RIM.x + .07, 0, 0), K(9.1, 13, 8, .29, RIM.x + .04, 0, 0), K(10.2, 12, 8, .26, RIM.x + .03, 0, 0),
    K(12.0, 10, 6, .21, RIM.x + .02, 0, 0), K(21.6, 9, 2, .175, RIM.x + .018, 0, 0),
  ],
  [ // shot 4: follow the force along the tube (low tracking), then shot 5: crane up to the whole tube, ladder beside it
    K(21.6, 9, 2, .175, RIM.x + .018, 0, 0), K(22.4, 15, 16, .42, RIM.x + .32, 0, 0), K(23.4, 16, 18, .55, .1, 0, 0),
    K(24.2, 17, 16, .62, BELL_END.x - .25, 0, 0), K(26.4, 20, 10, .95, .45, 0, 0), K(28.8, 26, 4, 1.6, .25, 0, -.06),
    K(30.4, 36, -2, 2.75, .06, 0, -.40), K(36.0, 37, -3, 2.75, .06, 0, -.40), K(40.2, 38, -4, 2.7, .06, 0, -.40),
  ],
  [ // shot 7: the tube winds back up, valves land; push-in to valve 2
    K(40.2, 38, -4, 2.4, .02, 0, -.34), K(41.4, 44, -6, 2.0, .06, 0, .0), K(42.0, 50, -8, 1.5, .10, 0, -.07), K(42.6, 50, -10, 1.35, .06, 0, -.03),
    K(44.4, 38, -12, .80, V2.x + .085, 0, V2.z + .05), K(46.8, 38, -16, .76, V2.x + .085, 0, V2.z + .05),
  ],
  [ // shot 8: pull out, locked high view, seven lengths; shot 9: trumpet to the row, trombone lands, follow its slide
    K(46.8, 38, -16, .76, V2.x + .085, 0, V2.z + .05), K(48.6, 58, -6, 1.55, .19, 0, -.02), K(55.2, 59, -6, 1.55, .19, 0, -.02),
    K(56.6, 34, -10, 2.5, -.85, 0, .02), K(58.4, 24, 6, 1.8, -.37, 0, .02), K(59.4, 20, 10, 1.7, -.25, 0, .02),
    K(63.2, 18, 12, 1.8, .22, 0, .02), K(65.4, 18.5, 12, 1.84, .22, 0, .02),   // hold on position 7 to the cut
  ],
  [ // cut to the stage, curtains open; push in to the row as it grows; crane up over the unwinding; the chord; down to the row between the drapes
    K(65.4, 12, 0, 14.5, -.1, 2.2, .3), K(66.8, 12.5, 0, 14.1, -.1, 2.15, .3), K(68.4, 19, -2, 7.6, -.6, .45, .1),
    K(70.6, 20, -3, 7.3, -.4, .4, .1), K(73.4, 21, -3, 7.7, -.1, .4, .1), K(76.4, 22, -2, 8.1, .05, .4, .1),
    K(77.4, 26, -2, 8.7, .1, .3, .1), K(79.8, 40, -1, 9.8, .1, 0, .05), K(84.6, 41, -1, 9.8, .1, 0, .05),
    K(87.6, 9, -1, 12.6, -.05, .8, .3), K(94.0, 8, 0, 12.0, -.05, .7, .3),   // the row sits above the title block
  ],
];
const CAM_CUTS = [7.2, 21.6, 40.2, 46.8, CUE.family];
const CAMKEYS = ['el', 'az', 'd', 'x', 'y', 'z'];
function hermite(keys, t) {
  const n = keys.length; let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], u = clamp((t - a.t) / (b.t - a.t)), h = b.t - a.t;
  // monotone (PCHIP) tangents: a hold between equal keys stays still, no overshoot into the next move
  const tan = (j, f) => {
    if (j === 0 || j === n - 1) return 0;
    const h0 = keys[j].t - keys[j - 1].t, h1 = keys[j + 1].t - keys[j].t;
    const d0 = (keys[j][f] - keys[j - 1][f]) / h0, d1 = (keys[j + 1][f] - keys[j][f]) / h1;
    if (d0 * d1 <= 0) return 0;
    return 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  };
  const u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const o = {}; for (const f of CAMKEYS) o[f] = h00 * a[f] + h10 * h * tan(i, f) + h01 * b[f] + h11 * h * tan(i + 1, f);
  return o;
}
function camAt(t) {
  let si = 0; while (si < CAM_CUTS.length && t >= CAM_CUTS[si]) si++;
  let c = hermite(CAMS[si], t);
  if (QS.has('cam')) { const v = QS.get('cam').split(',').map(Number); c = { el: v[0], az: v[1], d: v[2], x: v[3], y: v[4], z: v[5] }; }
  const el = deg(c.el), az = deg(c.az);
  camera.position.set(c.x + c.d * Math.cos(el) * Math.sin(az), c.y + c.d * Math.sin(el), c.z + c.d * Math.cos(el) * Math.cos(az));
  camera.lookAt(c.x, c.y, c.z);
  camera.near = Math.max(.005, c.d * .05); camera.far = c.d * 6 + 4;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  return c;
}
const V3 = new THREE.Vector3();
const scr = (x, y, z) => { V3.set(x, y, z).project(camera); return [(V3.x + 1) / 2 * W, (1 - V3.y) / 2 * H, V3.z]; };
const scrV = v => scr(v.x, v.y, v.z);

// ───────────────────────── colour helpers ─────────────────────────
const setDye = (m, front, colB, back = 0) => { const u = m.material.uniforms; u.front.value = front; if (colB) u.colB.value.copy(colB); u.back.value = back; };
const lerpC = (a, b, k) => a.clone().lerp(b, k);
// US customary lengths: metres → "4 ft 10 in" (to the nearest inch; whole feet drop the inches)
const ftInN = m => { const i = Math.round(m / .0254); return [Math.floor(i / 12), i % 12]; };
const ftIn = m => { const [f, i] = ftInN(m); return i ? `${f} ft ${i} in` : `${f} ft`; };
const ftInParts = m => { const [f, i] = ftInN(m); return i ? [[String(f), 'ft'], [String(i), 'in']] : [[String(f), 'ft']]; };

// ───────────────────────── one frame: state ─────────────────────────
const STATE = {};
function sceneAt(t) {
  const st = { t };
  // ── section cut orientation: tilted toward the camera on the straight tube, horizontal once instruments are coiled
  const a1 = 22, a2 = 50, a3 = 90;
  let alpha = t < 28.8 ? a1 : t < 40.2 ? lerp(a1, a2, ss(seg(t, 28.8, 30.4))) : lerp(a2, a3, ss(seg(t, 40.2, 42.0)));
  const al = deg(alpha);
  SHARED.cutN.value.set(0, Math.sin(al), Math.cos(al));
  SHARED.hatchDir.value.set(1, Math.cos(al), -Math.sin(al)).normalize();

  // ── trumpet
  let wT = 1, ccT = [0, 0];
  if (t < CUE.rewind[1]) wT = 1 - ss(seg(t, CUE.unwind[0], CUE.unwind[1])) + ss(seg(t, CUE.rewind[0], CUE.rewind[1])) * (t >= CUE.rewind[0] ? 1 : 0);
  if (t >= CUE.aside[0]) ccT = [lerp(0, ROW.trumpet[0], eio(seg(t, CUE.aside[0], CUE.aside[1]))), lerp(0, ROW.trumpet[1], eio(seg(t, CUE.aside[0], CUE.aside[1])))];
  let csT = T_STRAIGHT_C;
  if (t >= CUE.extrasOff[0]) {        // the family unwinds and winds back
    wT = 1 - ss(seg(t, CUE.unwindAll[0], CUE.unwindAll[1])) + ss(seg(t, CUE.rewindAll[0], CUE.rewindAll[1]));
    csT = null;
  }
  st.wT = wT;
  T.windOrder = 'end';                                   // the trumpet unrolls from the mouthpiece end and rolls back up from the bell end
  {
    const cs = csT || (T.update(0), straightCentre(T));
    pose(T, wT, ccT, cs);
  }
  // trumpet extras (valve block): lifted away in shot 1, land at 42.0, lift for the unwinding at 76.8, land at 87.6
  let yx = 0;
  if (t < CUE.valvesIn[1]) yx = .9 * ei(seg(t, CUE.valvesOff[0], CUE.valvesOff[1])) * (t < CUE.valvesIn[0] ? 1 : 0) + (t >= CUE.valvesIn[0] ? .5 * (1 - ei(seg(t, CUE.valvesIn[0], CUE.valvesIn[1]))) : 0);
  if (t >= CUE.extrasOff[0]) yx = .6 * ei(seg(t, CUE.extrasOff[0], CUE.extrasOff[1])) * (t < CUE.extrasIn[0] ? 1 : 0) + (t >= CUE.extrasIn[0] ? .6 * (1 - ei(seg(t, CUE.extrasIn[0], CUE.extrasIn[1]))) : 0);
  T.extras.position.y = yx;
  T.extras.visible = wT > .999 && yx < .89;
  // valve presses: shot 7 (valve 2), shot 8 (the seven lengths)
  const pressed = new Set(); let comboI = -1;
  if (t >= CUE.press && t < CUE.combos - .3) pressed.add(2);
  if (t >= CUE.combos && t < CUE.aside[0]) { comboI = Math.min(6, Math.floor((t - CUE.combos) / BEAT)); for (const v of COMBOS[comboI]) pressed.add(v); }
  st.comboI = comboI;
  for (const p of T.valveParts) {
    const id = p.v.id;
    // piston travel: down in 0.08 s, up in 0.1 s
    let dn = 0;
    if (pressed.has(id)) {
      let t0 = CUE.press; if (comboI >= 0) { for (let k = comboI; k >= 0; k--) { if (COMBOS[k].includes(id)) t0 = CUE.combos + k * BEAT; else break; } }
      dn = ss(seg(t, t0, t0 + .08));
    } else {
      let tu = -1; if (comboI > 0 && COMBOS[comboI - 1].includes(id)) tu = CUE.combos + comboI * BEAT; else if (t >= CUE.combos && t < CUE.combos + .3 && id === 2) tu = CUE.combos - .3;
      dn = tu > 0 ? 1 - ss(seg(t, tu, tu + .1)) : 0;
    }
    p.piston.position.y = -.018 * dn;
    // colours: control violet once landed; the pressed piston and its loop in the accent
    const landed = seg(t, CUE.valvesIn[1], CUE.valvesIn[1] + .6);
    const acc = pressed.has(id) ? 1 : 0;
    for (const m of [p.casing, p.piston]) setDye(m, landed > 0 ? 1 : -1, lerpC(COL.ctrl, COL.accent, (m === p.piston || !SECTION) ? acc : 0));
    // loop: violet when landed; accent front runs in when pressed (shot 7: slow; combos: quick)
    let lf = landed > 0 ? 9 : -1, lc = COL.ctrl;
    if (acc) {
      let t0 = CUE.loopDye[0], d = CUE.loopDye[1] - CUE.loopDye[0];
      if (comboI >= 0) { t0 = CUE.combos; for (let k = comboI; k >= 0; k--) { if (COMBOS[k].includes(id)) t0 = CUE.combos + k * BEAT; else break; } d = .3; }
      // accent dye over the violet: draw as front on colB with colA = violet
      p.loop.material.uniforms.colA.value.copy(COL.ctrl);
      lf = (p.Lloop + .01) * eo(seg(t, t0, t0 + d)); lc = COL.accent;
    } else p.loop.material.uniforms.colA.value.copy(landed > 0 ? COL.ctrl : COL.neutral);
    setDye(p.loop, lf, lc);
  }
  // trumpet dye: mouthpiece (energy) from the lips; tube (transmission) from the receiver
  setDye(T.mpMesh, t < CUE.dyeEnergy[0] ? -1 : .095 * eo(seg(t, CUE.dyeEnergy[0], CUE.dyeEnergy[1])), COL.energy);
  setDye(T.mesh, t < CUE.dyeTrans[0] ? -1 : (T.L + .1) * seg(t, CUE.dyeTrans[0], CUE.dyeTrans[1]), COL.trans);
  // section cut: sweeps down at 7.2 (trumpet); stays
  const cutT = t < CUE.cutSweep[0] ? 1e3 : lerp(.034, 0, ss(seg(t, CUE.cutSweep[0], CUE.cutSweep[1])));
  if (SECTION) T.setCut(cutT);
  // the player's face: slides in, the lips seal round the rim and buzz (×1/200); it leaves the picture with the camera
  const faceVis = t >= CUE.lipsIn[0] && t < CUE.faceOff;
  FACE.group.visible = faceVis;
  if (faceVis) {
    const slide = 130 * (1 - eo(seg(t, CUE.lipsIn[0], CUE.lipsIn[1])));          // mm from contact
    const n = trumpetN(t), ph = phaseT(t);
    const tight = 1 - (n - 2) * .09;
    const gap = .0034 * buzzAmp(t) * tight * Math.pow(Math.max(0, Math.sin(ph)), .8);
    FACE.group.position.set(-T.mpLen + .0015 - slide * .001, 0, 0);
    FACE.update(slide - 1.5, gap * 1000 / 2, 1 - ss(clamp(slide / 4)));
    setDye(FACE.mesh, t < CUE.dyeEnergy[0] ? -9 : lerp(-2, 0, eo(seg(t, CUE.dyeEnergy[0], CUE.dyeEnergy[0] + .7))), COL.energy);
    st.gap = gap;
  }
  // standing wave in the trumpet bore
  {
    const u = T.mat.uniforms, a = waveAmpT(t) * (wT < .001 ? 1 : 0);
    u.waveAmp.value = a * .85; u.waveN.value = trumpetN(t); u.wavePh.value = phaseT(t); u.waveL.value = T.L; u.waveS0.value = 0;
    st.waveT = a;
  }

  // ── trombone
  const bVis = t >= CUE.tbLand[0];
  B.group.visible = bVis;
  if (bVis) {
    let d = 0, slideAcc = 0;
    if (t >= CUE.slide && t < CUE.slideBack[1]) {
      const k = (t - CUE.slide) / BEAT;            // position 1 at CUE.slide, then one per beat; the slide moves in 0.36 s
      const i = Math.min(6, Math.floor(k)), f = ss(clamp((k - i) / .6));
      const pi = Math.min(7, i + 1), pn = Math.min(7, i + 2);
      d = i >= 6 ? TB.pos(7) : lerp(TB.pos(pi), TB.pos(pn), k >= 0 ? f : 0);
      if (t >= CUE.slideBack[0]) d = lerp(TB.pos(7), 0, eio(seg(t, CUE.slideBack[0], CUE.slideBack[1])));
      slideAcc = 1 - ss(seg(t, CUE.slideBack[0], CUE.slideBack[1]));
      st.slidePos = i + 1; st.slideD = d;
    }
    const landY = .7 * (1 - ei(seg(t, CUE.tbLand[0], CUE.tbLand[1])));
    let wB = 1, csB = [0, 0];
    if (t >= CUE.extrasOff[0]) { wB = 1 - ss(seg(t, CUE.unwindAll[0], CUE.unwindAll[1])) + ss(seg(t, CUE.rewindAll[0], CUE.rewindAll[1])); B.update(0, { d: 0 }); csB = straightCentre(B); }
    pose(B, wB, ROW.trombone, csB, landY, { d });
    const dy = seg(t, CUE.tbDye[0], CUE.tbDye[1]);
    setDye(B.mpMesh, t < CUE.tbDye[0] ? -1 : .12 * eo(seg(t, CUE.tbDye[0], CUE.tbDye[0] + .4)), COL.energy);
    B.mat.uniforms.colR.value.copy(lerpC(COL.ctrl, COL.accent, slideAcc));
    setDye(B.mesh, t < CUE.tbDye[0] + .2 ? -1 : (B.L + .1) * seg(t, CUE.tbDye[0] + .2, CUE.tbDye[1]), COL.trans);
    for (const m of B.sleeves) setDye(m, t < CUE.tbDye[1] - .4 ? -1 : 9, lerpC(COL.ctrl, COL.accent, slideAcc));
    setDye(B.stayOut, t < CUE.tbDye[1] - .4 ? -1 : 9, lerpC(COL.ctrl, COL.accent, slideAcc));
    for (const m of [B.stayIn, ...B.bellParts]) setDye(m, t < CUE.tbDye[1] - .2 ? -1 : 9, COL.trans);
    if (SECTION) B.setCut(t < CUE.tbDye[0] ? 1e3 : lerp(.03, 0, ss(seg(t, CUE.tbDye[0], CUE.tbDye[0] + .8))));
  }
  STAGE.group.visible = t >= CUE.family;
  // ── horn and tuba: land, dye, (later) unwind
  for (const [ins, land, dyeR, key] of [[Hn, CUE.hnLand, CUE.hnDye, 'horn'], [U, CUE.tuLand, CUE.tuDye, 'tuba']]) {
    const vis = t >= land[0]; ins.group.visible = vis; if (!vis) continue;
    const landY = .8 * (1 - ei(seg(t, land[0], land[1])));
    let w = 1, cs = [0, 0];
    if (t >= CUE.extrasOff[0]) { w = 1 - ss(seg(t, CUE.unwindAll[0], CUE.unwindAll[1])) + ss(seg(t, CUE.rewindAll[0], CUE.rewindAll[1])); ins.update(0); cs = straightCentre(ins); }
    pose(ins, w, ROW[key], cs, landY + FLOOR - ins.yGround);
    setDye(ins.mpMesh, t < dyeR[0] ? -1 : .2 * eo(seg(t, dyeR[0], dyeR[0] + .4)), COL.energy);
    setDye(ins.mesh, t < dyeR[0] + .15 ? -1 : (ins.L + .1) * seg(t, dyeR[0] + .15, dyeR[1]), COL.trans);
    for (const m of ins.extraMeshes) setDye(m, t < dyeR[1] - .3 ? -1 : 9, COL.ctrl);
    let ye = 0;
    if (t >= CUE.extrasOff[0]) ye = .6 * ei(seg(t, CUE.extrasOff[0], CUE.extrasOff[1])) * (t < CUE.extrasIn[0] ? 1 : 0) + (t >= CUE.extrasIn[0] ? .6 * (1 - ei(seg(t, CUE.extrasIn[0], CUE.extrasIn[1]))) : 0);
    ins.extras.position.y = ye; ins.extras.visible = w > .999 && ye < .59;
    if (SECTION) ins.setCut(t < dyeR[0] ? 1e3 : lerp(.05, 0, ss(seg(t, dyeR[0], dyeR[0] + .8))));
  }
  // ── chord: standing waves in the four straight tubes
  const ca = chordAmp(t);
  for (const ins of [T, B, Hn, U]) {
    if (t < CUE.chord - .1) { if (ins !== T) ins.mat.uniforms.waveAmp.value = 0; continue; }
    const c = CHORD[ins.name], u = ins.mat.uniforms;
    u.waveAmp.value = ca * .9; u.waveN.value = c.n; u.waveL.value = ins.L; u.waveS0.value = 0;
    u.wavePh.value = 2 * Math.PI * c.f / SLOW * (t - CUE.chord) / (ins.name === 'tuba' ? 1 : 1);
  }
  st.chord = ca;
  Object.assign(STATE, st);
  return st;
}

// ───────────────────────── overlay (2D) ─────────────────────────
const ov = document.getElementById('ov'), g = ov.getContext('2d');
let TX = [];
const F = {
  head: '650 64px Inter', big: '640 132px Inter', bigU: '400 92px Inter', name: '600 30px Inter', line: '400 18px Inter',
  sec: '600 22px Inter', mono: '500 19px "Plex Mono"', fig: '500 15px "Plex Mono"', sub: '450 34px Inter', small: '500 15px "Plex Mono"',
};
function txt(id, s, x, y, font, col, { align = 'left', ls = 0, alpha = 1, pass = false, base = 'alphabetic', halo = 5 } = {}) {
  g.save(); g.font = font; g.fillStyle = col; g.globalAlpha = alpha; g.textAlign = align; g.textBaseline = base;
  g.letterSpacing = ls + 'px';
  // a paper-coloured halo: invisible on the ground, it keeps text readable where it crosses the picture
  if (halo) { g.strokeStyle = PAL.paper; g.lineWidth = halo; g.lineJoin = 'round'; g.globalAlpha = alpha * .85; g.strokeText(s, x, y); g.globalAlpha = alpha; }
  g.fillText(s, x, y);
  const m = g.measureText(s), w = m.width, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  g.restore();
  if (alpha > .5) TX.push({ id, text: s, x0, y0: y - a, x1: x0 + w, y1: y + d, pass });
  return w;
}
function dot(x, y, col, r = 9, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(37,40,45,.5)'; g.stroke(); g.restore();
}
function line(pts, col, w = 1.4, alpha = 1, dash = null) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash);
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
}
// a label growing out of a part: leader from a dot on the part (anchor, world), colour dot, name + one line
function label(id, t, t0, t1, anchor, to, name, sub, col, { secondary = false, align = 'left' } = {}) {
  if (t < t0 || t > t1 + .4) return;
  const k = ss(seg(t, t0, t0 + .45)), out = 1 - ss(seg(t, t1, t1 + .4));
  const a = scrV(anchor), b = to;
  const lk = eo(seg(t, t0, t0 + .3));
  const ex = [a[0] + (b[0] - a[0]) * lk, a[1] + (b[1] - a[1]) * lk];
  line([a, ex], PAL.ink, 1.3, out * (secondary ? .45 : .85));
  g.save(); g.globalAlpha = out; g.fillStyle = PAL.ink; g.beginPath(); g.arc(a[0], a[1], 3.2, 0, 7); g.fill(); g.restore();
  if (lk < 1) return;
  const tk = ss(seg(t, t0 + .3, t0 + .65));
  const dx = align === 'left' ? 1 : -1;
  dot(b[0] + dx * 14, b[1], col, 9 * Math.min(1, tk * 1.4), out * (secondary ? .5 : 1));
  const tx = b[0] + dx * (36 - 12 * (1 - tk));
  txt(id + '.n', name, tx, b[1] + 10, secondary ? F.sec : F.name, secondary ? PAL.grey : PAL.ink, { align, alpha: tk * out, ls: -.3 });
  if (sub) txt(id + '.l', sub, tx, b[1] + 38, F.line, secondary ? PAL.grey : PAL.mid, { align, alpha: tk * out * (secondary ? .8 : 1) });
}
function fig(t, t0, t1, s) {
  if (t < t0 || t > t1) return;
  const a = ss(seg(t, t0, t0 + .4)) * (1 - ss(seg(t, t1 - .4, t1)));
  txt('fig', s, 112, 84, F.fig, PAL.grey, { alpha: a, ls: 2.2 });
}

// subtitles
let SUBS = [];
function subs(t) {
  if (NOSUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) txt('sub.' + s.id, s.text, 112, H - 64, F.sub, PAL.ink, { ls: -.2, pass: true });
}

// the harmonic ladder: rungs at their pitch (semitones above B♭3), the gap, the filled lengths
const LAD = { x: 1360, y0: 610, px: 17, w: 300 };
const HARM = [[2, 233], [3, 350], [4, 466], [5, 583], [6, 699]];
const NOTE = { 2: 'B♭3', 3: 'F4', 4: 'B♭4', 5: 'D5', 6: 'F5' };
const semi = n => 12 * Math.log2(n / 2);
function ladder(t, st) {
  if (t < CUE.ladder || t > CUE.aside[0] + .6) return;
  const a = ss(seg(t, CUE.ladder, CUE.ladder + .5)) * (1 - ss(seg(t, CUE.aside[0], CUE.aside[0] + .6)))
    * (1 - ss(seg(t, 40.4, 40.9)) * (1 - ss(seg(t, 48.9, 49.3))));
  if (a < .01) return;
  const { x, y0, px, w } = LAD;
  txt('lad.h', `HARMONICS OF ONE ${ftIn(TR.L).toUpperCase()} TUBE`, x, y0 - 19 * px - 70, F.small, PAL.grey, { alpha: a, ls: 1.8 });
  line([[x, y0 + 14], [x, y0 - 19 * px - 30]], PAL.ink, 1.2, a * .5);
  const nNow = trumpetN(t), ringOn = t >= CUE.ring && t < 36.4;
  for (const [n, hz] of HARM) {
    const show = n === 2 ? CUE.ladder : CUE.rungs.find(r => r[1] === n)[0];
    if (t < show) continue;
    const k = eo(seg(t, show, show + .3)), y = y0 - semi(n) * px;
    const act = ringOn && n === nNow && t < 36.0;
    line([[x, y], [x + w * k, y]], act ? PAL.trans : PAL.ink, act ? 4 : 2, a);
    txt('lad.' + n, `n = ${n}`, x + w + 18, y + 6, F.mono, act ? PAL.ink : PAL.mid, { alpha: a * k });
    txt('lad.hz' + n, `${hz} Hz  ${NOTE[n]}`, x + w + 100, y + 6, F.mono, PAL.grey, { alpha: a * k });
  }
  // the gap between n = 2 and n = 3
  if (t >= CUE.gap) {
    const k = ss(seg(t, CUE.gap, CUE.gap + .5)), ya = y0, yb = y0 - semi(3) * px;
    line([[x - 26, ya], [x - 34, ya], [x - 34, yb], [x - 26, yb]], PAL.accent, 2, a * k);
    txt('lad.gap', '7 semitones', x - 46, (ya + yb) / 2 + 7, F.name, PAL.ink, { align: 'right', alpha: a * k * (t < CUE.combos ? 1 : .0) });
    txt('lad.gap2', 'no notes', x - 46, (ya + yb) / 2 + 34, F.line, PAL.mid, { align: 'right', alpha: a * k * (t < CUE.press ? 1 : 0) });
  }
  // the six lower lengths filling the gap (violet rungs), one per combination
  if (st.comboI >= 1) {
    for (let k = 1; k <= st.comboI; k++) {
      const y = y0 - (7 - k) * px, kk = eo(seg(t, CUE.combos + k * BEAT, CUE.combos + k * BEAT + .25));
      line([[x, y], [x + w * .82 * kk, y]], PAL.ctrl, 2.4, a);
    }
  }
}
// valve table: the seven lengths, one row per beat
function comboTable(t, st) {
  if (st.comboI < 0 && !(t >= CUE.combos && t < CUE.aside[0] + .6)) return;
  const a = 1 - ss(seg(t, CUE.aside[0], CUE.aside[0] + .5));
  const x = 1360, y = 700, rows = Math.min(6, Math.floor((t - CUE.combos) / BEAT));
  txt('tab.h', 'VALVES      ADDED TUBE   NOTE', x, y, F.small, PAL.grey, { alpha: a, ls: 1.6 });
  const loops = { 1: TR.valves.find(v => v.id === 1).loop, 2: TR.valves.find(v => v.id === 2).loop, 3: TR.valves.find(v => v.id === 3).loop };
  const notes = ['F4', 'E4', 'E♭4', 'D4', 'D♭4', 'C4', 'B3'];
  for (let k = 0; k <= rows; k++) {
    const c = COMBOS[k], add = c.reduce((s, v) => s + loops[v], 0) * 100;
    const kk = eo(seg(t, CUE.combos + k * BEAT, CUE.combos + k * BEAT + .2));
    const name = c.length ? c.join(' + ') : 'open';
    const s = `${name.padEnd(11)} ${('+' + (add / 2.54).toFixed(1) + ' in').padStart(9)}    ${notes[k]}`;   // add: centimetres
    txt('tab.' + k, s, x, y + 30 + k * 27, F.mono, k === rows ? PAL.ink : PAL.mid, { alpha: a * kk });
  }
}
// a big comparison number with a small line under it
function bigNum(id, t, t0, t1, x, y, num, unit, sub) {
  if (t < t0 || t > t1 + .4) return;
  const k = ss(seg(t, t0, t0 + .35)) * (1 - ss(seg(t, t1, t1 + .4)));
  const parts = Array.isArray(num) ? num : [[num, unit]];
  let cx = x;
  parts.forEach(([n, u], i) => {
    g.save(); g.font = F.big; g.letterSpacing = '-4px'; const w = g.measureText(n).width; g.restore();
    txt(id + '.n' + i, n, cx, y, F.big, PAL.ink, { alpha: k, ls: -4 });
    g.save(); g.font = F.bigU; const wu = g.measureText(u).width; g.restore();
    txt(id + '.u' + i, u, cx + w + 10, y, F.bigU, PAL.grey, { alpha: k });
    cx += w + 10 + wu + 26;
  });
  if (sub) txt(id + '.s', sub, x + 4, y + 50, F.line, PAL.mid, { alpha: k });
}
// dimension line along a straight tube (world points a → b, offset toward the camera)
function dimLine(id, t, t0, t1, a, b, lab, off, { big = false, alpha = 1 } = {}) {
  if (t < t0 || t > t1 + .4) return;
  const k = eo(seg(t, t0, t0 + .5)), out = (1 - ss(seg(t, t1, t1 + .4))) * alpha;
  const A = scr(a.x, a.y, a.z + off), Bp = scr(b.x, b.y, b.z + off), Bx = [A[0] + (Bp[0] - A[0]) * k, A[1] + (Bp[1] - A[1]) * k];
  line([A, Bx], PAL.ink, 1.3, out);
  const tick = p => line([[p[0] - 5, p[1] + 9], [p[0] + 5, p[1] - 9]], PAL.ink, 1.6, out);
  tick(A); if (k > .99) tick(Bp);
  const ea = scr(a.x, a.y, a.z), eb = scr(b.x, b.y, b.z);
  line([[ea[0], ea[1]], [A[0], A[1]]], PAL.ink, 1, out * .35); if (k > .99) line([[eb[0], eb[1]], [Bp[0], Bp[1]]], PAL.ink, 1, out * .35);
  if (!big && k > .99) txt(id, lab, Bp[0] + 14, Bp[1] + 7, F.mono, PAL.ink, { alpha: out * ss(seg(t, t0 + .5, t0 + .8)) });
}
// standing-wave envelope drawn on the ground around a straight tube (± cos(nπs/L)·cos φ)
function envelope(ins, n, ph, amp, A, alpha) {
  if (alpha <= .01) return;
  const P = ins.P, pts1 = [], pts2 = [];
  const st = Math.max(1, Math.floor(P.s.length / 160));
  for (let i = 0; i < P.s.length; i += st) {
    const s = P.s[i], e = A * Math.cos(n * Math.PI * s / ins.L) * Math.cos(ph) * amp;
    const nx = Math.sin(P.th[i]), nz = Math.cos(P.th[i]);
    const p1 = ins.world(P.x[i] + nx * e, ins.yGround * .0, P.z[i] + nz * e), p2 = ins.world(P.x[i] - nx * e, 0, P.z[i] - nz * e);
    pts1.push(scrV(p1)); pts2.push(scrV(p2));
  }
  line(pts1, PAL.trans, 2.2, alpha); line(pts2, PAL.trans, 2.2, alpha);
}
// title block (the credit)
function titleBlock(t) {
  if (t < CUE.title) return;
  const k = seg(t, CUE.title, CUE.title + 1.2), x = 112, yb = H - 64, w = 660;
  const rows = [['TITLE', 'The Brass Family', '600 28px Inter', PAL.ink], ['SHEET', '1 of the brass series · four instruments, one tube', '400 22px Inter', PAL.mid],
    ['SCALE', 'true tube lengths', '400 22px Inter', PAL.mid], ['SYSTEMS', 'energy · transmission · control', '400 22px Inter', PAL.mid]];
  const rh = 54, y0 = yb - rows.length * rh;
  rows.forEach((r, i) => {
    const kk = ss(clamp(k * 4 - i * .7)), y = y0 + i * rh;
    line([[x, y], [x + w * kk, y]], PAL.ink, 1.3, 1);
    if (kk > .6) {
      txt('tb.k' + i, r[0], x, y + 34, F.small, PAL.grey, { ls: 2.4, alpha: ss(seg(kk, .6, 1)) });
      txt('tb.v' + i, r[1], x + 140, y + 36, r[2], r[3], { alpha: ss(seg(kk, .6, 1)) });
    }
  });
  line([[x, yb], [x + w * ss(clamp(k * 4 - 2.8)), yb]], PAL.ink, 1.3, 1);
  // the colour key, drawn as part of the block
  const keyA = ss(seg(t, CUE.title + 1.0, CUE.title + 1.5));
  [['energy', PAL.energy], ['transmission', PAL.trans], ['control', PAL.ctrl]].forEach(([n, c], i) => {
    dot(x + 140 + i * 172 + 9, y0 + 3 * rh + 28 + 32, c, 8, keyA * 0);
  });
}

function overlay(t, st) {
  g.clearRect(0, 0, W, H); TX = [];
  // FIG lines (tertiary)
  fig(t, .3, 7.2, 'FIG. 1 · B♭ TRUMPET, UNWOUND');
  fig(t, 7.6, 21.6, 'FIG. 2 · THE SOURCE: LIPS ON A CUP');
  fig(t, 21.8, 40.2, 'FIG. 3 · THE RESONATOR: ONE TUBE OF AIR');
  fig(t, 40.4, 55.2, 'FIG. 4 · THE CONTROL: THREE VALVES');
  fig(t, 55.6, CUE.family, 'FIG. 5 · TROMBONE: ONE SLIDE');
  fig(t, CUE.family + .2, 86.0, 'FIG. 6 · THE BRASS FAMILY, TRUE LENGTHS');
  // shot 1: the straight tube's length
  if (t >= CUE.dim && t < 7.9) {
    T.group.updateMatrixWorld(true);
    const a = T.world(-T.mpLen, 0, 0), b = T.world(T.L, 0, 0);
    dimLine('dim.t', t, CUE.dim, 7.0, a, b, '', .16, { big: true });
    bigNum('n148', t, CUE.dimNum, 7.4, 760, 300, ftInParts(TR.L), null, 'of tube, end to end');
  }
  // shot 2–3: lips + mouthpiece label, buzz readouts
  if (t >= 9.8 && t < 22.4) {
    const anchor = T.world(-T.mpLen * .55, .0, .009);
    label('lab.lips', t, 10.0, 21.6, anchor, [1120, 250], 'Lips + mouthpiece', 'energy: every note starts as a buzz', PAL.energy);
  }
  if (t >= CUE.slowTag && t < 22.0) {
    const a = ss(seg(t, CUE.slowTag, CUE.slowTag + .4)) * (1 - ss(seg(t, 21.6, 22.0)));
    txt('slow', 'SLOWED ×1/200', 1156, 800, F.mono, PAL.ink, { alpha: a, ls: 1.5 });
    txt('rate', '233 OPENINGS PER SECOND', 1156, 832, F.mono, PAL.mid, { alpha: a, ls: 1.5 });
    // scrolling trace of the lip opening (same slowed clock as the picture)
    const x0 = 1156, x1 = 1596, yb = 930, h = 48, pps = 170;
    g.save(); g.globalAlpha = a;
    g.strokeStyle = 'rgba(37,40,45,.28)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, yb + .5); g.lineTo(x1, yb + .5); g.stroke();
    g.strokeStyle = '#B98E2A'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath();
    for (let px = x0; px <= x1; px += 2) {
      const tau = t - (x1 - px) / pps;
      const o = tau < CUE.buzz - .05 ? 0 : buzzAmp(tau) * Math.pow(Math.max(0, Math.sin(phaseT(tau))), .8);
      const y = yb - o * h; px === x0 ? g.moveTo(px, y) : g.lineTo(px, y);
    }
    g.stroke();
    const oNow = buzzAmp(t) * Math.pow(Math.max(0, Math.sin(phaseT(t))), .8);
    g.restore();
    dot(x1, yb - oNow * h, PAL.energy, 6, a);
    txt('trace', 'LIP OPENING', x0, yb + 26, F.mono, PAL.mid, { alpha: a, ls: 1.5, pass: true });
  }
  // shot 4: the air column
  if (t >= 24.2 && t < 40.4) {
    const anchor = T.world(T.L * .62, 0, 0);
    label('lab.air', t, 24.6, 36.0, anchor, [720, 330], 'Air column', 'transmission: rings only at certain pitches', PAL.trans, { secondary: t > 29 });
  }
  if (t >= 24.0 && t < 36.6 && st.waveT > .01) {
    T.group.updateMatrixWorld(true);
    envelope(T, trumpetN(t), phaseT(t), 1, .05, st.waveT * .9);
    const a = ss(seg(t, 24.4, 24.8)) * (1 - ss(seg(t, 35.8, 36.3)));
    if (t > 28.8) txt('slow2', 'SLOWED ×1/200', 112, 132, F.mono, PAL.mid, { alpha: a, ls: 1.5, pass: true });
  }
  ladder(t, st);
  // shot 7: valve 2 and its loop
  if (t >= 43.0 && t < 48.6) {
    const p = T.valveParts.find(p => p.v.id === 2);
    T.group.updateMatrixWorld(true);
    const a = T.world(p.btnTop.x, p.btnTop.y, p.btnTop.z);   // the button
    label('lab.v2', t, 43.2, 46.8, a, [300, 210], 'Valve 2', 'control: adds a loop of tube', PAL.accent);
  }
  bigNum('n88', t, CUE.plus, 48.6, 1240, 640, '+' + (TR.valves.find(v => v.id === 2).loop / .0254).toFixed(1), 'in', 'of tube: one semitone lower');
  comboTable(t, st);
  // shot 9: slide
  if (t >= 57.2 && t < 64.8) {
    B.group.updateMatrixWorld(true);
    const d = B.params.d, c = B.at(TB.sl + d + Math.PI * TB.Rc / 2);
    label('lab.slide', t, 57.4, 64.2, B.world(c.x, .01, c.z), [1240, 250], 'Slide', 'control: seven positions, a semitone apart', PAL.ctrl);
  }
  if (t >= CUE.slide && t < CUE.family) {   // gone at the cut to the stage
    // position marks along the slide, appearing as the crook reaches them
    B.group.updateMatrixWorld(true);
    const a = 1;                                     // held to the cut
    for (let n = 1; n <= 7; n++) {
      const tn = CUE.slide + (n - 1) * BEAT; if (t < tn) continue;
      const d = TB.pos(n), c = B.at(TB.sl + d + Math.PI * TB.Rc / 2);
      const p = scrV(B.world(c.x + .05, 0, c.z + .14));
      txt('pos.' + n, String(n), p[0], p[1], F.mono, n === Math.min(7, Math.floor((t - CUE.slide) / BEAT) + 1) ? PAL.ink : PAL.grey, { align: 'center', alpha: a, pass: true });
    }
    if (t >= CUE.slide + 6 * BEAT) {
      const ra = 1;
      txt('slide7', 'POSITION 7', 1240, 720, F.mono, PAL.ink, { ls: 1.5, alpha: ra });
      txt('slide7b', `+${ftIn(TB.pos(7) * 2)} of tube`, 1240, 752, F.line, PAL.mid, { alpha: ra });
    }
  }
  // family labels
  const famLab = (ins, id, t0, t1, name, len, to) => {
    if (t < t0 || t > t1 + .4) return;
    ins.group.updateMatrixWorld(true);
    const a = ins.anchor ? ins.anchor() : ins.world(ins.bbox.cx, .03, ins.bbox.z1 - .02);
    const p = to(scrV(a)); p[0] = clamp(p[0], 80, W - 330); p[1] = clamp(p[1], 140, H - 190);
    label(id, t, t0, t1, a, p, name, len, PAL.trans, { secondary: false });
  };
  famLab(T, 'f.t', 68.4, 77.4, 'Trumpet', ftIn(TR.L), p => [p[0] - 10, p[1] + 150]);
  famLab(B, 'f.b', 69.2, 77.4, 'Trombone', ftIn(TB.L) + ' · one octave lower', p => [p[0] - 80, p[1] + 150]);   // left, clear of the horn's label
  famLab(Hn, 'f.h', 72.4, 77.4, 'Horn in F', ftIn(Hn.L) + ', coiled', p => [p[0] + 15, p[1] + 150]);
  famLab(U, 'f.u', 75.3, 77.5, 'B♭ tuba', ftIn(U.L), p => [p[0] - 10, p[1] + 150]);   // a beat's tenth longer: "18 ft 1 in" needs 2 s
  // the unwound family: dimension lines at true scale
  if (t >= CUE.dims && t < 86.4) {
    for (const [ins, lab] of [[T, ftIn(TR.L)], [B, ftIn(TB.L)], [Hn, ftIn(Hn.L)], [U, ftIn(U.L)]]) {
      ins.group.updateMatrixWorld(true);
      dimLine('dim.' + ins.name, t, CUE.dims + ALL.indexOf(ins) * .15, 85.6, ins.world(ins === T ? -T.mpLen : 0, 0, 0), ins.world(ins.L, 0, 0), lab, -.2);   // the trumpet's length counts its mouthpiece
    }
  }
  if (st.chord > .01 && STATE.wAll < .02) {
    for (const ins of ALL) { ins.group.updateMatrixWorld(true); envelope(ins, CHORD[ins.name].n, 2 * Math.PI * CHORD[ins.name].f / SLOW * (t - CUE.chord), 1, .09, st.chord * .9); }
    const a = ss(seg(t, CUE.chord, CUE.chord + .4)) * (1 - ss(seg(t, 85.4, 85.9)));
    txt('chord', 'B♭ MAJOR · OPEN NOTES ONLY · SLOWED ×1/200', 112, 132, F.mono, PAL.mid, { alpha: a, ls: 1.5, pass: true });
  }
  titleBlock(t);
  subs(t);
}

// ───────────────────────── render ─────────────────────────
function renderAt(t) {
  const st = sceneAt(t);
  STATE.wAll = Math.min(T.ws, B.ws, Hn.ws, U.ws);
  camAt(t);
  post.render();
  overlay(t, st);
}

const durs = await fetch('voice/dur.json').then(r => r.json());
const lines = await fetch('voice/lines.json').then(r => r.json());
SUBS = VO.map((v, i) => {
  const end = v.t + durs[v.id], nxt = VO[i + 1] ? VO[i + 1].t - .15 : FULL;
  return { id: v.id, t0: v.t, t1: Math.min(nxt, Math.max(v.t + 1.8, end + .6, v.t + lines.find(l => l.id === v.id).sub.replace(/\s/g, '').length / 15 + 1.5)), text: lines.find(l => l.id === v.id).sub, vEnd: end };
});

window.DUR = FULL;
window.render = t => renderAt(t);
window.TEXTS = t => { renderAt(t); return TX; };

// ───────────────────────── sound / cue events ─────────────────────────
{
  const ev = [];
  const at = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  const cut = (t, o) => { if (SECTION) at(t, 'cut', o); };   // the metal swish only when there is a section cut
  const panOf = v => { const p = scrV(v); return +clamp(p[0] / W * 2 - 1, -1, 1).toFixed(3); };
  at(CUE.valvesOff[0], 'lift'); at(CUE.unwind[0], 'unwind', { d: CUE.unwind[1] - CUE.unwind[0] });
  at(CUE.dim, 'draw'); at(CUE.dimNum, 'tick');
  cut(CUE.cutSweep[0], { d: 1.2 });
  at(CUE.lipsIn[0], 'slidein'); at(CUE.lipsIn[1], 'press');
  at(CUE.dyeEnergy[0], 'dye', { sys: 'energy' });
  at(CUE.musicOut1, 'silence', { t1: CUE.buzz });
  // the buzz: frequency curve (real-time sound; the picture is slowed)
  at(CUE.buzz, 'buzz', { t1: 36.0, f: CUE.rungs.reduce((a, [tt, n]) => (a.push([tt, n * F1]), a), [[CUE.buzz, 2 * F1]]) });
  at(CUE.dyeTrans[0], 'air', { d: 2.4 });
  at(CUE.ring, 'note', { inst: 'trumpet', p: 58, d: 4.4 });          // B♭3
  for (const [tt, n] of CUE.rungs) at(tt, 'note', { inst: 'trumpet', p: 58 + Math.round(semi(n)), d: n === 6 ? 1.6 : 1.15 });
  at(CUE.ladder, 'draw'); at(CUE.gap, 'tick');
  at(CUE.rewind[0], 'unwind', { d: CUE.rewind[1] - CUE.rewind[0] });
  at(CUE.valvesIn[0], 'descend'); at(CUE.valvesIn[1], 'land');
  at(CUE.valvesIn[1] + .05, 'dye', { sys: 'ctrl' });
  at(CUE.musicOut2, 'silence', { t1: CUE.press });
  at(CUE.press, 'valve', { big: 1 }); at(CUE.press, 'note', { inst: 'trumpet', p: 57, d: 2.6 });   // A3
  at(CUE.loopDye[0], 'air', { d: 1.0, soft: 1 });
  at(CUE.plus, 'tick');
  at(CUE.combos - .3, 'valveup');
  const nts = [65, 64, 63, 62, 61, 60, 59];
  COMBOS.forEach((c, k) => { at(CUE.combos + k * BEAT, 'valve', { n: c.length }); at(CUE.combos + k * BEAT, 'note', { inst: 'trumpet_stac', p: nts[k], d: .5 }); });
  at(CUE.aside[0], 'slide', { d: 1.2 });
  at(CUE.tbLand[0], 'descend'); at(CUE.tbLand[1], 'land');
  cut(CUE.tbDye[0], { d: .8 }); at(CUE.tbDye[0], 'dye', { sys: 'all' });
  for (let n = 1; n <= 7; n++) { const tn = CUE.slide + (n - 1) * BEAT; if (n > 1) at(tn - .36, 'slidemove', { d: .36 }); at(tn, 'note', { inst: 'trombone', p: 53 - (n - 1), d: n === 7 ? 1.4 : .55 }); }
  at(CUE.octave[0], 'note', { inst: 'trumpet', p: 58, d: 1.1 }); at(CUE.octave[1], 'note', { inst: 'trombone', p: 46, d: 1.5 });
  at(CUE.hnLand[0], 'descend'); at(CUE.hnLand[1], 'land'); cut(CUE.hnDye[0], { d: .8 }); at(CUE.hnNote, 'note', { inst: 'horn', p: 53, d: 1.6 });
  at(CUE.tuLand[0], 'descend'); at(CUE.tuLand[1], 'land', { big: 1 }); cut(CUE.tuDye[0], { d: .8 }); at(CUE.tuNote, 'note', { inst: 'tuba', p: 34, d: 1.8 });
  at(CUE.extrasOff[0], 'lift');
  at(CUE.unwindAll[0], 'unwind', { d: CUE.unwindAll[1] - CUE.unwindAll[0], big: 1 });
  for (let i = 0; i < 4; i++) at(CUE.dims + i * .15, 'tick');
  at(CUE.musicOut3, 'silence', { t1: CUE.chord });
  at(CUE.chord, 'chord');
  at(CUE.rewindAll[0], 'unwind', { d: CUE.rewindAll[1] - CUE.rewindAll[0], soft: 1 });
  at(CUE.extrasIn[0], 'descend'); at(CUE.extrasIn[1], 'land');
  at(CUE.title, 'draw');
  for (const s of SUBS) ev.push({ t: s.t0, type: 'sub', id: s.id, t1: +s.t1.toFixed(3), vEnd: +s.vEnd.toFixed(3), text: s.text });
  ev.sort((a, b) => a.t - b.t);
  window.EV = ev;
}
await document.fonts.load('600 30px Inter'); await document.fonts.load('500 19px "Plex Mono"');
await document.fonts.ready;
window.READY = true;
