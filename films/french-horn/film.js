// The French Horn (90 s), fourth of the brass series. One timeline (timeline.js) drives picture, sound events and subtitles.
// A French hunting horn of the 1720s draws itself on: over four metres of tube, its bell pointing back. Lips buzz, the air
// rings on a ladder of notes, read on an octave spiral (one turn = one octave): low down the rungs are far apart, near the top
// they crowd together, and the hunting calls live up there. Then three ways to steer a long tube: a hand in the bell bends a
// note into the gap below it (Dresden, c. 1750); a rotor adds a loop and the whole ladder turns down (1814, 1830s); a thumb
// rotor swaps the F horn for a shorter B♭ horn, whose high rungs sit further apart (1897). The three horns end to one scale,
// the hand back in the bell.
// Scenes (TREATMENT.md §0): the history is engraved, plate by plate (a hunt, Dresden, Mozart, a patent, a maker's
// catalogue), the horns redrawn as engravings; how it works is colour-coded, in a practice room today.
import * as THREE from 'three';
import { makePost } from './post.js';
import { makeMat } from './mat.js';
import { ellipsoid } from './geo.js';
import { PAL, hunting, handHorn, doubleHorn, hand, HUNT, NATH, DH as DHD, ROTORS } from './hornset.js';
import { FULL, VO, CUE, SLOW, CAM_CUTS } from './timeline.js';
import { SHARED } from './mat.js';
import { setPeriod, pxPerM } from './period.js';
import * as PL from './plates.js';
import { engraveText, writeScript, leader as eLeader, measure as eMeasure, PAL as EPAL } from './eng/plate.js';
import { makeFace } from './face.js';
import { makeRoom } from './room.js';

THREE.ColorManagement.enabled = false;
const QS = new URLSearchParams(location.search);
const NOSUBS = QS.has('nosubs');
let HIDE_SUBS = false;                 // set while a frozen frame is taken (the subtitle is not part of the sheet)
const W = 1920, H = 1080, PI = Math.PI;
const deg = d => d * PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eo = u => 1 - Math.pow(1 - u, 3);
const ei = u => u * u * u;
const lerp = (a, b, k) => a + (b - a) * k;
const C = h => new THREE.Color(h);
const COL = { neutral: C(PAL.neutral), energy: C(PAL.energy), trans: C(PAL.trans), ctrl: C(PAL.ctrl), accent: C(PAL.accent) };
const lerpC = (a, b, k) => a.clone().lerp(b, k);
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const midiOf = f => 69 + 12 * Math.log2(f / 440);

// ───────────────────────── renderer ─────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(C(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, .01, 40);
const post = makePost(renderer, scene, camera, W, H, PAL, 2);

// ───────────────────────── instruments ─────────────────────────
const HU = hunting(), NH = handHorn(), DB = doubleHorn();
for (const i of [HU, NH, DB]) scene.add(i.group);
const NHROT = -3 * PI / 4;                                   // the hand horn turned so its bell faces the camera's side
NH.group.rotation.y = NHROT;
const DBROT = -PI / 2;                                          // the modern horn's bell faces left (back), in profile
DB.group.rotation.y = DBROT;
const END = { z: -.12, hu: -.74, nh: .14, db: .86 };          // the ending: three horns in a row (overhead)
function shadowA(ins, y, a = 1) { ins.ribMesh.material.uniforms.a.value = .16 * a * (1 - clamp(y / .35)); }
const setDye = (m, front, colB, back = 0) => { const u = m.material.uniforms; u.front.value = front; if (colB) u.colB.value.copy(colB); u.back.value = back; };

// the player's face at the hunting horn's rim (the lips: energy); the head upright, the horn's plane tilted to it
const FACE = makeFace(PAL, { rim: HU.mpLen / .088 * .95 });
const FACEG = new THREE.Group(); FACEG.add(FACE.group); FACE.group.visible = true; FACEG.visible = false;
FACEG.rotation.x = -Math.PI / 4; HU.inner.add(FACEG);
// the practice room (colour-coded parts only)
const RM = makeRoom(PAL); scene.add(RM.root);
// the practice room, cheated per shot: each set stands in its own shot's margins, clear of the horn, the spiral and the
// labels (the floor is shared, the views are not)
const SETS = { B: new THREE.Group(), D: new THREE.Group(), F: new THREE.Group(), END: new THREE.Group() };
for (const k in SETS) RM.root.add(SETS[k]);
const SET_SPANS = [['B', 11.2, 28.8], ['D', 53.8, 64.0], ['F', 64.0, 79.2], ['END', 79.2, 1e9]];
{
  const P = (k, obj, x, z, o = {}) => RM.place(obj, x, z, { ...o, into: SETS[k] });
  const bands = (k, a, b, n, gap, w, al) => {     // the window's bars: parallel soft bands on the floor
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    for (let i = 0; i < n; i++) SETS[k].add(RM.band([a[0] + nx * gap * i, a[1] + nz * gap * i], [b[0] + nx * gap * i, b[1] + nz * gap * i], w, al));
  };
  // B (the wide shot): the chair and the music stand at the top edge, a page on the floor; the window's bars bottom left
  P('B', RM.chair(), .05, -1.62, { ry: .15, sh: [.26, .26, .1] });
  P('B', RM.stand(), .44, -1.2, { ry: Math.PI - .1, sh: [.3, .3, .06] });
  P('B', RM.pages(), .26, -.9, { ry: .3 });
  bands('B', [-.66, .2], [-.42, .52], 3, -.12, .045, .1);
  // D (close on the rotors): the mute at the top edge, the valve oil and pages in the bottom-right corner
  P('D', RM.mute(), -.06, -.56, { ry: .35, sh: [.16, .06, .12] });
  P('D', RM.bottle(), .74, .16, { sh: [.035, .035] });
  P('D', RM.pages(), .82, -.02, { ry: -.4 });
  // F (the double horn): the metronome and the mute along the top edge
  P('F', RM.metronome(), .2, -.72, { ry: .3, sh: [.07, .07] });
  P('F', RM.mute(), -.02, -.84, { ry: .3, sh: [.16, .06, .12] });
  // the ending, from above: the piano's corner top right (the metronome on it), the chair bottom right, pages
  P('END', RM.piano(), 1.36, -.84, { ry: 0, sh: [.8, .34, .12] });
  P('END', RM.chair(), 1.2, .55, { ry: -2.3, sh: [.26, .26, .1] });
  P('END', RM.pages(), .38, .62, { ry: .25 });
}

// the hands: one for the hand horn, one for the modern horn (the ending). A wrap holds the pose on the bell's axis.
function handRig(ins, inside = false) {
  const wrap = new THREE.Group(), h = hand(); wrap.add(h); ins.inner.add(wrap); wrap.visible = false;
  return { wrap, h, ins, inside };
}
const HN = handRig(NH), HD = handRig(DB, true);       // the modern horn's: turned over, onto the inside of the bell's curve
// slide: 1 = in place (palm 7 cm inside the rim), 0 = 14 cm out; close: 0 open … 1 closed (tilted across the throat, a little deeper)
function handPose(R, slide, close, accent) {
  const { ins, wrap, h, inside } = R, sR = ins.L - .02, a = ins.at(sR), r = ins.boreFn(ins.L)(ins.L - .06);
  wrap.position.set(a.x, a.y, a.z); wrap.rotation.set(inside ? PI : 0, a.th, 0, 'YXZ');
  h.position.set(.24 * (1 - slide) - .015 * close + (inside ? .03 : 0), r * .05, r * ((inside ? .3 : .5) - .3 * close) + .1 * (1 - slide));
  h.rotation.set(0, .05 + .2 * close, 0); h.scale.setScalar(.85);
  setDye(h.children[0], 99, lerpC(COL.ctrl, COL.accent, accent));
}

// ───────────────────────── ladders, notes ─────────────────────────
const BASE = { D: midiOf(HUNT.f1), F: midiOf(NATH.f1), Bb: midiOf(DHD.f1B) };      // 26.0, 29.0, 34.0
const rungM = (base, n) => base + 12 * Math.log2(n);
const NOTES = [];        // every horn note: { t, d, m, rung, how, base, bend? }
CUE.low.forEach((t, i) => NOTES.push({ t, d: .5, m: rungM(BASE.D, i + 2), rung: i + 2, ins: 'HU' }));
for (let n = 5; n <= 16; n++) NOTES.push({ t: CUE.high + (n - 5) * CUE.highStep, d: CUE.highStep + .02, m: rungM(BASE.D, n), rung: n, ins: 'HU', rip: 1 });
for (const o of CUE.call) NOTES.push({ ...o, ins: 'HU', call: 1 });
NOTES.push({ t: CUE.bendNote[0], d: CUE.bendNote[1] - CUE.bendNote[0], m: 65, rung: 8, how: 'bend', ins: 'NH' });
for (const o of CUE.phrase) NOTES.push({ ...o, ins: 'NH' });
NOTES.push({ t: CUE.openNote[0], d: CUE.openNote[1] - CUE.openNote[0], m: 65, rung: 8, ins: 'DB' });
for (const r of CUE.rotors) NOTES.push({ t: r.turn, d: r.id === 2 ? 1.3 : .95, m: r.note, rung: 8, ins: 'DB' });
CUE.f5.forEach(o => NOTES.push({ t: o.t, d: 1.2, m: 77, rung: o.side === 'F' ? 16 : 12, ins: 'DB' }));
for (const o of CUE.coda) NOTES.push({ ...o, ins: 'DB' });
const noteAt = t => { let r = null; for (const o of NOTES) if (t >= o.t && t < o.t + o.d) r = o; return r; };
// the bend: how far the closing hand has pulled the note down (semitones, ≤ 0)
const bendAt = t => -ss(seg(t, ...CUE.bend)) * (1 - ss(seg(t, CUE.bendNote[1] - .1, CUE.bendNote[1] + .3)));
// the hand: slide in, closing (bend, hand notes of the phrase)
function handClose(t) {
  let c = ss(seg(t, CUE.bend[0] - .1, CUE.bend[1] - .2)) * (1 - ss(seg(t, CUE.bendNote[1] + .1, CUE.bendNote[1] + .5)));
  for (const o of CUE.phrase) if (o.how === 'hand') c = Math.max(c, ss(seg(t, o.t - .1, o.t)) * (1 - ss(seg(t, o.t + o.d, o.t + o.d + .1))) * (o.m === 64 ? 1 : .55));
  return c;
}
// rotors: 0 … 1 (a quarter turn); the thumb rotor: pressed
const rotorOn = (id, t) => { let a = 0; for (const r of CUE.rotors) if (r.id === id) a = Math.max(a, ss(seg(t, r.t, r.t + .15)) * (1 - ss(seg(t, r.up, r.up + .15)))); return a; };
const PRESSES = [[CUE.press, CUE.release], [CUE.press2, CUE.end]];
const thumbOn = t => { let a = 0; for (const [p, r] of PRESSES) a = Math.max(a, ss(seg(t, p, p + .15)) * (1 - ss(seg(t, r, r + .15)))); return a; };

// ───────────────────────── acoustic clock (picture slowed ×1/SLOW) ─────────────────────────
const BUZZN = 4;                                              // the buzz shown is rung 4's (D3)
const buzzAmp = t => seg(t, CUE.buzz - .05, CUE.buzz + .25) * (1 - seg(t, CUE.lipsOut[0] - .1, CUE.lipsOut[0] + .3));
const ringAmp = t => ss(seg(t, CUE.ring - .2, CUE.ring + .5)) * (1 - ss(seg(t, 15.0, 15.8)));
const phaseBuzz = t => 2 * PI * BUZZN * HUNT.f1 / SLOW * (t - CUE.buzz);

// ───────────────────────── reference points ─────────────────────────
HU.place(0, 0); HU.group.updateMatrixWorld(true);
const RIMH = HU.world(-HU.mpLen, 0, 0);
const HUC = new THREE.Vector3(0, 0, 0);
const DBC = new THREE.Vector3(0, 0, .04);                     // the modern horn's middle (it lies wide: hoop left, bell right)
const HUO = HU.world(HU.coil.cx, 0, HU.coil.cz);              // the hunting horn's hoop centre
const bellPt = (ins, back = .03) => { const a = ins.at(ins.L - back); return ins.world(a.x, a.y, a.z); };
const BELLH = bellPt(HU);
NH.place(0, 0); NH.group.updateMatrixWorld(true);
const BELLN = bellPt(NH, .05);
DB.place(0, 0); DB.group.updateMatrixWorld(true);
const rotW = id => { const r = DB.rotors.find(q => q.id === id), a = DB.at(r.s); return DB.world(a.x, a.y, a.z); };
const ROT2 = rotW(2), ROTT = rotW('T');

// ───────────────────────── camera ─────────────────────────
const K = (t, el, az, d, x, y, z) => ({ t, el, az, d, x, y, z });
// a target shifted k metres to the screen's right (camera azimuth az): the subject sits left of centre
const R = (P, az, k) => ({ x: P.x + k * Math.cos(deg(az)), z: P.z - k * Math.sin(deg(az)) });
const KR = (t, el, az, d, P, k) => { const q = R(P, az, k); return K(t, el, az, d, q.x, 0, q.z); };
const CAMS = [
  [ // shot 1: the hunting horn draws itself on; slow orbit
    K(0, 36, 16, 2.35, .14, 0, .04), K(11.2, 31, 4, 2.25, .14, 0, .04),
  ],
  [ // shot 2: close on the player's lips at the mouthpiece (the face in profile), then pull out: the horn left, the spiral right
    K(11.2, 40, 14, .54, RIMH.x + .04, 0, RIMH.z), K(14.6, 40, 12, .52, RIMH.x + .042, 0, RIMH.z),
    KR(16.4, 34, -6, 2.6, HUO, .3), KR(28.8, 33, 4, 2.55, HUO, .3),
  ],
  [ // shot 3: the hand horn lands; push in to its bell; the hand
    KR(28.8, 30, 20, 1.8, HUC, .34), K(31.4, 25, 33, 1.42, .16, .06, .035),
    K(34.0, 24, 36, 1.35, .15, .06, .03), K(41.0, 24, 38, 1.33, .15, .06, .03), K(48.0, 26, 34, 1.42, .16, .06, .04),
  ],
  [ // shot 4: the modern horn lands; push in to the rotors
    KR(48.0, 34, -4, 1.8, HUC, .22), K(51.0, 46, 6, 1.6, .13, .03, .04),
    K(53.6, 55, 18, 1.55, .155, .03, -.02), K(64.0, 55, 22, 1.55, .155, .03, -.02),
  ],
  [ // shot 5: the whole horn, slow orbit; the thumb rotor and the F coil
    KR(64.0, 40, -14, 1.9, DBC, .27), KR(79.2, 38, 6, 1.85, DBC, .27),
  ],
  [ // shot 6: overhead, the three horns to one scale; rise
    K(79.2, 78, 0, 3.6, .06, 0, END.z + .16), K(85.6, 79, 0, 3.65, .06, 0, END.z + .17), K(90.5, 80, 0, 3.7, .06, 0, END.z + .18),
  ],
];
const CAMKEYS = ['el', 'az', 'd', 'x', 'y', 'z'];
function hermite(keys, t) {
  const n = keys.length; let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], u = clamp((t - a.t) / (b.t - a.t)), h = b.t - a.t;
  const tan = (j, f) => {          // monotone (PCHIP) tangents: holds stay still, no overshoot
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
// the engraved plates III and V are locked (a sheet on the bed); the camera moves on when the present day returns
const LOCKS = [[44.8, 48.0], [65.25, 69.8]];
function camAt(t) {
  for (const [a, b] of LOCKS) if (t >= a && t < b) t = a;
  let si = 0; while (si < CAM_CUTS.length && t >= CAM_CUTS[si]) si++;
  let c = hermite(CAMS[si], t); STATE.cam = c;
  if (QS.has('cam')) { const v = QS.get('cam').split(',').map(Number); c = { el: v[0], az: v[1], d: v[2], x: v[3], y: v[4], z: v[5] }; }
  const el = deg(c.el), az = deg(c.az);
  camera.position.set(c.x + c.d * Math.cos(el) * Math.sin(az), c.y + c.d * Math.sin(el), c.z + c.d * Math.cos(el) * Math.cos(az));
  camera.lookAt(c.x, c.y, c.z);
  camera.near = Math.max(.005, c.d * .05); camera.far = c.d * 6 + 8;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  return c;
}
const V3 = new THREE.Vector3();
const scr = (x, y, z) => { V3.set(x, y, z).project(camera); return [(V3.x + 1) / 2 * W, (1 - V3.y) / 2 * H, V3.z]; };
const scrV = v => scr(v.x, v.y, v.z);
if (QS.has('probe')) {     // layout probe for placing the room: screen → floor, floor → screen
  window.PROBE = (sx, sy) => { const v = new THREE.Vector3(sx / W * 2 - 1, 1 - sy / H * 2, .5).unproject(camera), d = v.sub(camera.position).normalize(), k = -camera.position.y / d.y; return [camera.position.x + d.x * k, camera.position.z + d.z * k]; };
  window.SCR = (x, y, z) => scr(x, y, z);
}

// ───────────────────────── one frame: state ─────────────────────────
const STATE = {};
function waves(ins, t) {      // the standing wave of the note sounding now (slowed), along the whole tube
  const o = noteAt(t), u = ins.mat.uniforms;
  if (!o || o.ins !== ins.tag) { u.waveAmp.value = 0; return; }
  const a = ss(seg(t, o.t, o.t + .06)) * (1 - ss(seg(t, o.t + o.d - .05, o.t + o.d)));
  u.waveAmp.value = .75 * a; u.waveN.value = o.rung; u.waveL.value = ins.L; u.waveS0.value = 0;
  u.wavePh.value = 2 * PI * hz(o.m) / SLOW * (t - o.t);
}
HU.tag = 'HU'; NH.tag = 'NH'; DB.tag = 'DB';
function landY(t, span) { const u = seg(t, ...span); return .26 * (1 - u * u); }
function sceneAt(t) {
  const st = { t };
  const end = t >= CUE.end;
  // ── the hunting horn: draws on, dyes, buzzes, the call; the ending
  const huVis = t < CAM_CUTS[1] || end;
  HU.group.visible = huVis;
  if (huVis) {
    if (!end) { HU.place(0, 0); shadowA(HU, 0, ss(seg(t, 2.0, 3.4))); } else { HU.place(END.hu, END.z); shadowA(HU, 0); }
    const dk = end ? 99 : t < CUE.draw[0] ? -1 : (HU.L + .03) * eio(seg(t, ...CUE.draw));
    HU.mat.uniforms.vis.value.set(-1, dk); HU.mpMesh.visible = dk > 0;
    setDye(HU.mpMesh, end ? 99 : t < CUE.dyeE ? -1 : (HU.mpLen + .01) * eo(seg(t, CUE.dyeE, CUE.dyeE + .5)), COL.energy);
    setDye(HU.mesh, end ? 99 : t < CUE.dyeT[0] ? -1 : (HU.L + .05) * seg(t, ...CUE.dyeT), COL.trans);
    // the face: slides in, the lips seal round the rim and buzz (slowed), then it leaves; as the camera pulls out, the
    // skin falls away from the lips (cut back by its distance from them) and the lips alone play the ladder
    const lipsVis = !end && t >= CUE.lipsIn[0] && t < CUE.lipsOut[1];
    FACEG.visible = lipsVis;
    if (lipsVis) {
      const gap = .0038 * buzzAmp(t) * Math.pow(Math.max(0, Math.sin(phaseBuzz(t))), .8);
      const slide = 130 * (1 - eo(seg(t, ...CUE.lipsIn))) + 160 * ei(seg(t, ...CUE.lipsOut));      // mm from contact
      FACEG.position.set(-HU.mpLen + .0015 - slide * .001, 0, 0);
      FACE.update(slide - 1.5, gap * 1000 / 2, 1 - ss(clamp(slide / 4)));
      setDye(FACE.mesh, t < CUE.lipsIn[1] ? -9 : lerp(-2, 0, eo(seg(t, CUE.lipsIn[1], CUE.lipsIn[1] + .7))), COL.energy);
      FACE.mesh.material.uniforms.vis.value.set(-1e9, t < 14.45 ? 40 : .6 + 13 * Math.pow(1 - ss(seg(t, 14.45, 15.05)), 1.5));
    }
    const u = HU.mat.uniforms;
    if (!end && t < 16) { const a = ringAmp(t); u.waveAmp.value = a * .8; u.waveN.value = BUZZN; u.wavePh.value = phaseBuzz(t); u.waveL.value = HU.L; u.waveS0.value = 0; }
    else if (!end) waves(HU, t); else u.waveAmp.value = 0;
  }

  // ── the hand horn: lands; the hand slides in, closes (the bend), the phrase; the ending
  const nhVis = (t >= CAM_CUTS[1] && t < CAM_CUTS[2]) || end;
  NH.group.visible = nhVis;
  if (nhVis) {
    NH.group.rotation.y = end ? PI / 2 : NHROT;
    if (!end) { const y = landY(t, CUE.natLand); NH.place(0, 0, y); shadowA(NH, y); } else { NH.place(END.nh, END.z); shadowA(NH, 0); }
    setDye(NH.mpMesh, 99, COL.energy); setDye(NH.mesh, 99, COL.trans);
    const slide = end ? 1 : eio(seg(t, ...CUE.handIn)), close = end ? 0 : handClose(t);
    HN.wrap.visible = !end && t >= CUE.handIn[0] - .05;
    handPose(HN, slide, close, clamp(close * 1.6));
    if (!end) waves(NH, t); else NH.mat.uniforms.waveAmp.value = 0;
    st.close = close;
  }

  // ── the modern horn (double horn in F/B♭): lands; rotors; the thumb rotor and the F coil; the ending, the hand back in
  const dbVis = t >= CAM_CUTS[2];
  DB.group.visible = dbVis;
  if (dbVis) {
    if (!end) { const y = landY(t, CUE.dhLand); DB.place(0, 0, y); shadowA(DB, y); } else { DB.place(END.db, END.z); shadowA(DB, 0); }
    setDye(DB.mpMesh, 99, COL.energy); setDye(DB.mesh, 99, COL.trans);
    for (const r of DB.rotors) r.turn = r.id === 'T' ? thumbOn(t) : end ? 0 : rotorOn(r.id, t);
    DB.onUpdate(DB);
    for (const r of DB.rotors) {
      const acc = r.turn > .5 ? 1 : 0;
      for (const m of [r.casing, r.arm, r.cap]) setDye(m, 99, lerpC(COL.ctrl, COL.accent, acc));
      if (r.loop) {
        let lf = -1;
        if (r.turn > .02) { const c = CUE.rotors.find(q => q.id === r.id && t >= q.t - .02 && t < q.up + .2); if (c) lf = (r.Lloop + .01) * eo(seg(t, c.air[0], c.air[1])); }
        r.loop.material.uniforms.colA.value.copy(COL.ctrl); setDye(r.loop, lf, COL.trans);
      }
    }
    // the thumb rotor drops in at 64.0
    const th = DB.thumb, tv = end || t >= CUE.thumbIn[0] - .05;
    for (const m of [th.casing, th.arm, th.cap]) { m.visible = tv; if (!end) m.position.y += .16 * (1 - Math.pow(seg(t, ...CUE.thumbIn), 2)); }
    // the F coil: in play (green) unless the thumb is pressed; the air drains from it on a press, refills on release
    let back = -1, front = 99;
    for (const [p, r] of PRESSES) {
      if (end) break;
      if (t >= p && t < r + .5) { back = (DB.fcoilL + .02) * eo(seg(t, p + .05, p + .45)); if (t >= r) { back = -1; front = (DB.fcoilL + .02) * eo(seg(t, r + .02, r + .42)); } }
    }
    setDye(DB.fcoil, front, COL.trans, back);
    setDye(DB.fpipe, back > .02 || front < .05 ? -1 : 99, COL.trans);
    const hdVis = end && t >= CUE.handBack[0] - .05;
    HD.wrap.visible = hdVis;
    if (hdVis) handPose(HD, eio(seg(t, ...CUE.handBack)), 0, 0);
    if (!end || t >= CUE.coda[0].t - .1) waves(DB, t); else DB.mat.uniforms.waveAmp.value = 0;
    st.thumb = thumbOn(t);
  }
  scene.updateMatrixWorld(true);
  Object.assign(STATE, st);
  return st;
}

// ───────────────────────── overlay (2D) ─────────────────────────
const ov = document.getElementById('ov'), g = ov.getContext('2d');
let TX = [];
const F = {
  head: '650 64px Inter', name: '600 30px Inter', line: '400 18px Inter',
  sec: '600 22px Inter', mono: '500 19px "Plex Mono"', fig: '500 15px "Plex Mono"', sub: '450 34px Inter', small: '500 15px "Plex Mono"',
  val: '500 26px Inter', tiny: '500 13px "Plex Mono"',
};
function txt(id, s, x, y, font, col, { align = 'left', ls = 0, alpha = 1, pass = false } = {}) {
  g.save(); g.font = font; g.fillStyle = col; g.globalAlpha = alpha; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.letterSpacing = ls + 'px';
  g.fillText(s, x, y);
  const m = g.measureText(s), w = m.width, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  g.restore();
  if (alpha > .5) TX.push({ id, text: s, x0, y0: y - a, x1: x0 + w, y1: y + d, pass });
  return w;
}
function dot(x, y, col, r = 9, alpha = 1, stroke = 'rgba(37,40,45,.5)') {
  g.save(); g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill();
  g.lineWidth = 1.4; g.strokeStyle = stroke; g.stroke(); g.restore();
}
function ring(x, y, r, col, alpha = 1, w = 1.3) { g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.stroke(); g.restore(); }
function line(pts, col, w = 1.4, alpha = 1, dash = null) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash);
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
}
function arrow(a, b, col, alpha = 1, w = 1.6) {
  line([a, b], col, w, alpha);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 13;
  g.save(); g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); g.moveTo(b[0], b[1]);
  g.lineTo(b[0] - L * Math.cos(ang - .38), b[1] - L * Math.sin(ang - .38)); g.lineTo(b[0] - L * Math.cos(ang + .38), b[1] - L * Math.sin(ang + .38)); g.closePath(); g.fill(); g.restore();
}
// a label growing out of a part: leader from a dot on the part (anchor, world), colour dot, name + one line
function label(id, t, t0, t1, anchor, to, name, sub, col, { secondary = false, align = 'left' } = {}) {
  if (t < t0 || t > t1 + .4) return;
  const out = 1 - ss(seg(t, t1, t1 + .4));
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
// a readout: small caps key over a value (and an optional grey line)
function readout(id, t, t0, t1, x, y, key, val, sub, { align = 'left', valCol = PAL.ink } = {}) {
  if (t < t0 || t > t1 + .4) return;
  const k = ss(seg(t, t0, t0 + .35)) * (1 - ss(seg(t, t1, t1 + .4)));
  if (key) txt(id + '.k', key, x, y, F.small, PAL.grey, { alpha: k, ls: 2, align });
  txt(id + '.v', val, x, y + 38, F.val, valCol, { alpha: k, align });
  if (sub) txt(id + '.s', sub, x, y + 66, F.line, PAL.mid, { alpha: k, align });
}

// subtitles
let SUBS = [];
function subs(t) {
  if (NOSUBS || HIDE_SUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) txt('sub.' + s.id, s.text, 112, H - 64, F.sub, PAL.ink, { ls: -.2, pass: true });
}

// ── the octave spiral: pitch runs clockwise and outward, one turn per octave, F at the top. A ladder's rungs are dots on it.
const SP = { cx: 1470, cy: 486, r0: 40, pitch: 56, m0: 25, m1: 80 };
const spR = m => SP.r0 + (m - SP.m0) / 12 * SP.pitch;
const spA = m => (m - 65) / 12 * 2 * PI;
const spP = m => { const r = spR(m), a = spA(m); return [SP.cx + r * Math.sin(a), SP.cy - r * Math.cos(a)]; };
const NN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const NOTE = m => { m = Math.round(m); return NN[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
// the ladder on the spiral now: base pitch (MIDI) and which rungs are lit
function ladderAt(t) {
  let base = BASE.D, head = 'LADDER · HORN IN D · n × 36.7 Hz', hk = 'D';
  if (t >= CAM_CUTS[1]) { base = BASE.D + 3 * ss(seg(t, ...CUE.natLand)); head = 'LADDER · HORN IN F · n × 43.7 Hz'; hk = 'F'; }
  if (t >= CAM_CUTS[2]) {
    base = BASE.F;
    for (const r of CUE.rotors) base -= r.semi * ss(seg(t, r.turn - .2, r.turn + .2)) * (1 - ss(seg(t, r.up, r.up + .3)));
  }
  if (t >= CAM_CUTS[3]) {
    base = BASE.F; head = 'LADDER · DOUBLE HORN, F AND B♭ SIDES'; hk = 'FB';
    for (const [p, r] of PRESSES) base += 5 * ss(seg(t, p + .1, p + .9)) * (1 - ss(seg(t, r, r + .6)));
  }
  const lit = n => {
    if (t >= CAM_CUTS[1]) return 1;
    if (n === 1) return ss(seg(t, CUE.spiral[1] - .1, CUE.spiral[1] + .2));
    if (n <= 4) return ss(seg(t, CUE.low[n - 2], CUE.low[n - 2] + .15));
    const tn = CUE.high + (n - 5) * CUE.highStep; return ss(seg(t, tn, tn + .1));
  };
  return { base, head, hk, lit };
}
function spiral(t) {
  if (t < CUE.spiral[0] || t > CUE.end + .1) return;
  const a = ss(seg(t, CUE.spiral[0], CUE.spiral[0] + .4)) * (1 - ss(seg(t, CUE.end - .5, CUE.end)));
  const draw = eio(seg(t, ...CUE.spiral)), mEnd = SP.m0 + (SP.m1 - SP.m0) * draw;
  // the spiral line and its semitone ticks; F on every turn labelled
  const pts = []; for (let m = SP.m0; m <= mEnd + 1e-6; m += .1) pts.push(spP(m));
  line(pts, PAL.grey, 1.2, a);
  for (let m = Math.ceil(SP.m0); m <= mEnd; m++) {
    const r = spR(m), an = spA(m), isF = ((m % 12) + 12) % 12 === 5, l = isF ? 7 : 3.5;
    const s = Math.sin(an), c = Math.cos(an);
    line([[SP.cx + (r - l) * s, SP.cy - (r - l) * c], [SP.cx + (r + l) * s, SP.cy - (r + l) * c]], isF ? PAL.ink : PAL.grey, isF ? 1.4 : 1, a * (isF ? .8 : .7));
    if (isF) txt('sp.f' + m, NOTE(m), SP.cx - 12, SP.cy - r + 4, F.tiny, PAL.grey, { align: 'right', alpha: a * ss(seg(t, CUE.spiral[0] + (m - SP.m0) / (SP.m1 - SP.m0) * 1.6, CUE.spiral[0] + (m - SP.m0) / (SP.m1 - SP.m0) * 1.6 + .3)), pass: true });
  }
  if (draw < .999) return;
  const L = ladderAt(t), o = noteAt(t);
  // the room round F5: from the F5 rung half-way to each neighbour, on the side in play
  if (t >= CUE.f5[0].t && t < CUE.end) {
    const ma = n => L.base + 12 * Math.log2(n), nF = Math.round(Math.pow(2, (77 - L.base) / 12)), m5 = ma(nF);
    const lo = (m5 + ma(nF - 1)) / 2, hi = (m5 + ma(nF + 1)) / 2, k = ss(seg(t, CUE.f5[0].t, CUE.f5[0].t + .4)) * a;
    const band = []; for (let m = lo; m <= hi + 1e-6; m += .05) band.push(spP(m));
    line(band, PAL.accent, 12, k * .28);
    for (const m of [lo, hi]) { const r = spR(m), an = spA(m), s = Math.sin(an), c = Math.cos(an); line([[SP.cx + (r - 11) * s, SP.cy - (r - 11) * c], [SP.cx + (r + 11) * s, SP.cy - (r + 11) * c]], PAL.accent, 1.6, k); }
  }
  // rungs
  for (let n = 1; n <= (t < CAM_CUTS[1] ? 16 : 17); n++) {
    const m = L.base + 12 * Math.log2(n); if (m > SP.m1 + .3) break;
    const al = a * L.lit(n) * (1 - ss(seg(m, SP.m1 - .4, SP.m1 + .3)));
    if (al <= 0) continue;
    const isCur = o && o.rung === n && (t < CAM_CUTS[1] ? o.ins === 'HU' : true);
    let mm = m, fl = 0;
    if (isCur) {
      fl = ss(seg(t, o.t, o.t + .05)) * (1 - ss(seg(t, o.t + o.d - .05, o.t + o.d + .1)));
      if (o.how === 'bend') mm = m + bendAt(t);
      else if (o.how === 'hand') mm = m + (o.m - m) * ss(seg(t, o.t - .1, o.t));
    }
    if (Math.abs(mm - m) > .05) { const p = spP(m); ring(p[0], p[1], 6, PAL.grey, al * .7); }
    const p = spP(mm);
    dot(p[0], p[1], isCur && fl > .3 ? PAL.accent : PAL.trans, 7 + 3 * fl, al);
    if (isCur && fl > .5 && !o.rip) txt('sp.note', NOTE(o.how === 'bend' ? m + bendAt(t) : o.m), p[0] + 16, p[1] - 12, F.small, PAL.ink, { alpha: al, ls: 1, pass: true });
  }
  // header
  const hy = SP.cy - spR(SP.m1) - 46;
  txt('sp.h' + L.hk, L.head, SP.cx - 300, hy, F.small, PAL.grey, { alpha: a * ss(seg(t, CUE.spiral[1] - .3, CUE.spiral[1] + .1)), ls: 1.6 });
}
// shot 2's readout under the spiral: one turn = one octave; rungs per turn double
function turnsReadout(t) {
  if (t < CUE.spiral[1] || t > CAM_CUTS[1] - .1) return;
  const a = ss(seg(t, CUE.spiral[1], CUE.spiral[1] + .4)) * (1 - ss(seg(t, CAM_CUTS[1] - .5, CAM_CUTS[1] - .1)));
  const x = SP.cx - 300, y = SP.cy + spR(SP.m1) + 64;
  txt('tr.k', 'ONE TURN = ONE OCTAVE', x, y, F.small, PAL.grey, { alpha: a, ls: 2 });
  const tAt = [CUE.spiral[1] + .1, CUE.low[1], CUE.high + 2 * CUE.highStep, CUE.high + 10 * CUE.highStep];
  if (t >= CUE.low[0] - .3) txt('tr.k2', 'RUNGS PER TURN', x, y + 40, F.small, PAL.grey, { alpha: a * ss(seg(t, CUE.low[0] - .3, CUE.low[0])), ls: 2 });
  [1, 2, 4, 8].forEach((v, i) => {
    if (t < tAt[i]) return;
    txt('tr.n' + i, String(v), x + 196 + i * 52, y + 42, F.val, i === 3 ? PAL.accent : PAL.ink, { alpha: a * ss(seg(t, tAt[i], tAt[i] + .3)) });
  });
}
// lips slowed tag
function lipTag(t) {
  if (t < CUE.buzz - .2 || t > 15.4) return;
  const a = ss(seg(t, CUE.buzz - .2, CUE.buzz + .2)) * (1 - ss(seg(t, 15.0, 15.4)));
  txt('slow', `LIPS AND AIR SLOWED ×1/${SLOW}`, 1236, 880, F.mono, PAL.ink, { alpha: a, ls: 1.5 });
}
// rotor readouts: one row per rotor, kept
const RROWS = [[2, '1 semitone down'], [1, '2 semitones down'], [3, '3 semitones down']];
function rotorRows(t) {
  const x = SP.cx - 300, y0 = SP.cy + spR(SP.m1) + 64;
  if (t < CUE.rotors[0].turn || t > 66.4) return;
  const a = 1 - ss(seg(t, 66.0, 66.4));
  CUE.rotors.forEach((r, i) => {
    if (t < r.turn) return;
    const k = ss(seg(t, r.turn, r.turn + .35)), y = y0 + i * 40, cur = rotorOn(r.id, t) > .5;
    txt('rr.v' + i, `ROTOR ${r.id}`, x, y, F.mono, cur ? PAL.accent : PAL.mid, { alpha: a * k, ls: 1.4 });
    txt('rr.s' + i, RROWS[i][1], x + 130, y, F.line, PAL.ink, { alpha: a * k });
  });
}
// shot 5: the room round F5 on each side
function marginRows(t) {
  if (t < CUE.f5[0].t || t > CUE.end + .4) return;
  const a = 1 - ss(seg(t, CUE.end, CUE.end + .4)), x = SP.cx - 300, y = SP.cy + spR(SP.m1) + 64;
  txt('mg.k', 'NEXT RUNG FROM F5, IN SEMITONES', x, y, F.small, PAL.grey, { alpha: a * ss(seg(t, CUE.f5[0].t, CUE.f5[0].t + .35)), ls: 2 });
  [['F SIDE', '1.1', CUE.f5[0].t], ['B♭ SIDE', '1.45', CUE.f5[1].t]].forEach(([k, v, t0], i) => {
    if (t < t0) return;
    const kk = a * ss(seg(t, t0, t0 + .35)), yy = y + 42 + i * 38;
    txt('mg.s' + i, k, x, yy, F.mono, PAL.mid, { alpha: kk, ls: 1.4 });
    txt('mg.v' + i, v, x + 130, yy + 1, F.val, PAL.ink, { alpha: kk });
  });
}
// the arrow out of the hunting horn's bell
function bellArrow(t) {
  if (t < CUE.back || t > 11.1) return;
  const k = eo(seg(t, CUE.back, CUE.back + .5)), out = 1 - ss(seg(t, 10.7, 11.1));
  const a = HU.at(HU.L - .02), d = HU.at(HU.L - .2);
  const P = scrV(HU.world(a.x, a.y, a.z)), Q = scrV(HU.world(d.x, d.y, d.z));
  const ux = P[0] - Q[0], uy = P[1] - Q[1], l = Math.hypot(ux, uy) || 1, L = 150 * k;
  const A = [P[0] + ux / l * 40, P[1] + uy / l * 40];
  if (k > .02) arrow(A, [A[0] + ux / l * L, A[1] + uy / l * L], PAL.accent, out);
}
function titleBlock(t) {
  if (t < CUE.title) return;
  const k = seg(t, CUE.title, CUE.title + 1.2), x = 112, yb = H - 134, w = 660;
  const rows = [['TITLE', 'The French Horn', '600 28px Inter', PAL.ink], ['SHEET', '4 of the brass series · steering a long tube', '400 22px Inter', PAL.mid],
    ['SCALE', 'three horns to one scale', '400 22px Inter', PAL.mid], ['SYSTEMS', 'energy · transmission · control', '400 22px Inter', PAL.mid]];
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
}
// the ending: one caption under each horn
const ENDCAP = [
  [HU, '1720s', '4.5 m · calls, up high'],
  [NH, 'c. 1750', '3.7 m · the hand fills the gaps'],
  [DB, 'Today', '3.7 m or 2.8 m · two horns in one'],
];
const MW = new THREE.Vector3();
function scrBox(ins) {
  ins.inner.updateMatrixWorld(true); const M = ins.inner.matrixWorld, P = ins.P;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < P.s.length; i += 3) {
    const r = ins.rO[i]; for (const dy of [-r, r]) {
      MW.set(P.x[i], P.y[i] + dy, P.z[i]).applyMatrix4(M); const p = scrV(MW);
      x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
    }
  }
  return { x0, x1, y0, y1 };
}
function endCaps(t) {
  if (t < CUE.tags[0]) return;
  ENDCAP.forEach(([ins, a1, a2], i) => {
    const k = ss(seg(t, CUE.tags[i], CUE.tags[i] + .4));
    if (ins === HU) {         // the hunting horn's hoop is wide: its caption sits inside it
      const c = scrV(HU.world(HU.coil.cx, 0, HU.coil.cz));
      txt('end.a' + i, a1, c[0], c[1] - 4, F.name, PAL.ink, { alpha: k, align: 'center' });
      txt('end.b' + i, a2, c[0], c[1] + 26, F.line, PAL.mid, { alpha: k, align: 'center' });
      return;
    }
    const b = scrBox(ins);
    txt('end.a' + i, a1, b.x0 + 20, b.y1 + 50, F.name, PAL.ink, { alpha: k });
    txt('end.b' + i, a2, b.x0 + 20, b.y1 + 80, F.line, PAL.mid, { alpha: k });
  });
}

// the colour-coded parts (today): B 11.2–28.8, D 53.8–65.25, F 69.8–90. The history between them is engraved
// (overlayEngraving): its labels live there.
function overlayCC(t, st) {
  fig(t, 11.5, 28.5, 'FIG. 2 · LIPS, AIR AND A LADDER OF NOTES');
  fig(t, 54.1, 63.7, 'FIG. 4 · THE ROTARY VALVE, VIENNA, 1830s');
  fig(t, 70.1, 78.9, 'FIG. 5 · TWO HORNS IN ONE, 1897');
  fig(t, 79.5, 85.2, 'FIG. 6 · THREE HORNS, ONE SCALE');

  // shot 2: lips, air, the spiral
  if (t >= 11.4 && t < 16.0) label('lips', t, 11.5, 15.5, HU.world(-HU.mpLen - .006, .009, .0), [760, 760], 'Lips', 'energy: they buzz on the rim', PAL.energy);
  if (t >= 11.4 && t < 15.1) { const b = HU.at(.12); label('air', t, 11.5, 14.6, HU.world(b.x, .008, b.z), [1230, 730], 'Air column', 'transmission: it rings', PAL.trans); }
  lipTag(t);
  spiral(t);
  turnsReadout(t);
  if (t >= CUE.call[0].t - .3 && t < CAM_CUTS[1]) {
    const k = ss(seg(t, CUE.call[0].t - .3, CUE.call[0].t)) * (1 - ss(seg(t, CAM_CUTS[1] - .4, CAM_CUTS[1])));
    txt('call', 'A HUNTING CALL · RUNGS 8 TO 16', 112, 860, F.small, PAL.ink, { alpha: k, ls: 1.6 });
  }
  // shot 4: rotors
  if (t >= 54.2 && t < 58.7) label('rot', t, 54.3, 58.3, new THREE.Vector3(ROT2.x, ROT2.y + .02, ROT2.z), [1010, 180], 'Rotor', 'a quarter turn opens its loop', rotorOn(2, t) > .5 ? PAL.accent : PAL.ctrl, { align: 'right' });
  rotorRows(t);
  // shot 5: the double horn (its name was engraved on plate V); the thumb valve; the tube in play
  if (t >= 69.9 && t < 75.1) label('thumb', t, 70.0, 74.6, new THREE.Vector3(ROTT.x, ROTT.y + .02, ROTT.z), [600, 800], 'Thumb valve', 'sends the air through the F coil, or past it', st.thumb > .5 ? PAL.accent : PAL.ctrl);
  const TUBE0 = 69.95;
  if (t >= TUBE0 && t < CUE.end + .4) {
    const pB = st.thumb > .5, ky = pB ? 'B' : 'F', t0s = [TUBE0, CUE.press, CUE.release, CUE.press2];
    let t0 = TUBE0; for (const q of t0s) if (t >= q) t0 = q;
    const k = ss(seg(t, t0 + .02, t0 + .3)) * (1 - ss(seg(t, CUE.end, CUE.end + .4)));
    txt('tube.k', 'TUBE IN PLAY', 112, 836, F.small, PAL.grey, { alpha: (1 - ss(seg(t, CUE.end, CUE.end + .4))) * ss(seg(t, TUBE0, TUBE0 + .35)), ls: 2 });
    txt('tube.v' + ky, pB ? '2.77 m' : '3.70 m', 112, 876, F.val, PAL.ink, { alpha: k });
    txt('tube.s' + ky, pB ? 'horn in B♭' : 'horn in F', 112, 904, F.line, PAL.mid, { alpha: k });
  }
  marginRows(t);
  // ending
  endCaps(t);
  titleBlock(t);
  subs(t);
}

// ───────────────────────── engraved words and figures (TREATMENT.md §0) ─────────────────────────
// roman capitals cut glyph by glyph, italics, script written left to right; reported once half cut
function etxt(id, str, x, y, t, t0, { size = 20, italic = false, align = 'left', track = .1, weight = 500, dur = null, script = false, pass = false } = {}) {
  if (t < t0 || !str) return 0;
  const d = dur ?? (script ? Math.max(.4, str.length * .045) : Math.max(.25, str.length * .03)), p = clamp((t - t0) / d);
  let w;
  if (script) {
    writeScript(g, str, x, y, { size, p, align });
    g.save(); g.font = `${size}px "Pinyon Script"`; w = g.measureText(str).width; g.restore();
  } else {
    engraveText(g, str, x, y, { size, italic, align, track, weight, p });
    w = eMeasure(g, str, { size, italic, weight, track }).tw;
  }
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  if (p >= .5) TX.push({ id, text: str, x0, y0: y - size * .75, x1: x0 + w, y1: y + size * .25, pass });
  return w;
}
// subtitles on a deckled paper slip, bottom centre, in script, at most two lines
const SLIP = 46;
function wrap2(str, font, maxW) {
  g.save(); g.font = font; const W0 = g.measureText(str).width;
  if (W0 <= maxW) { g.restore(); return [str]; }
  const words = str.split(' '); let best = null;
  for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '), w = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || w < best.w) best = { w, l: [a, b] }; }
  g.restore(); return best.l;
}
function subsEngraving(t) {
  if (NOSUBS || HIDE_SUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) {
    const font = `${SLIP}px "Pinyon Script"`, lines = wrap2(s.text, font, 1250);
    g.save(); g.font = font; const w = Math.max(...lines.map(l => g.measureText(l).width)); g.restore();
    const hh = lines.length * SLIP * 1.05 + 30, cy = 1000 - (lines.length - 1) * SLIP * .5, x0 = 960 - w / 2 - 50, y0 = cy - hh / 2 - 8;
    g.save(); g.shadowColor = 'rgba(60,40,20,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
    g.fillStyle = '#f3ecda'; g.beginPath(); let first = true;
    for (let x = x0; x <= x0 + w + 100; x += 9) { const y = y0 + Math.sin(x * .37 + s.t0) * 1.6; first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; }
    for (let x = x0 + w + 100; x >= x0; x -= 9) g.lineTo(x, y0 + hh + Math.sin(x * .29 + 3 * s.t0) * 1.6);
    g.closePath(); g.fill(); g.restore();
    lines.forEach((l, i) => { writeScript(g, l, 960, cy + 12 + (i - (lines.length - 1) / 2) * SLIP * 1.05, { size: SLIP }); });
    TX.push({ id: 'sub.' + s.id, text: s.text, x0: x0 + 50, y0: y0 + 10, x1: x0 + 50 + w, y1: y0 + hh - 10, pass: true });
  }
}
const elead = (a, b, p = 1) => eLeader(g, a, b, { p, w: 1 });
// a cartouche: the plate cut back to clean paper inside a double rule, for words over a busy view
function cartouche(x0, y0, x1, y1, p = 1) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = p;
  g.drawImage(PL.cleanSheet(), x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = EPAL.ink; g.lineWidth = 1.8; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  g.lineWidth = .7; g.strokeRect(x0 + 6, y0 + 6, x1 - x0 - 12, y1 - y0 - 12);
  g.restore();
}
// words printed on the sheet itself (plates III and V): they arrive with it, so they are reported where the sheet is
function printedTX(key, off = 0) { for (const b of PL.PRINTED[key] || []) if (b.x0 + off < W - 40) TX.push({ ...b, x0: b.x0 + off, x1: b.x1 + off }); }
// plate I: an engraved arrow out of the bell, the way the bell points
function bellArrowEng(t) {
  if (t < CUE.back) return;
  const k = eo(seg(t, CUE.back, CUE.back + .6));
  const a = HU.at(HU.L - .02), d = HU.at(HU.L - .2);
  const P = scrV(HU.world(a.x, a.y, a.z)), Q = scrV(HU.world(d.x, d.y, d.z));
  const ux = P[0] - Q[0], uy = P[1] - Q[1], l = Math.hypot(ux, uy) || 1, L = 150 * k, A = [P[0] + ux / l * 40, P[1] + uy / l * 40];
  const Bp = [A[0] + ux / l * L, A[1] + uy / l * L];
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const ang = Math.atan2(uy, ux), Lh = 26;
  const head = () => { g.beginPath(); g.moveTo(Bp[0] + ux / l * 10, Bp[1] + uy / l * 10);
    g.lineTo(Bp[0] - Lh * Math.cos(ang - .34), Bp[1] - Lh * Math.sin(ang - .34)); g.lineTo(Bp[0] - Lh * .55 * Math.cos(ang), Bp[1] - Lh * .55 * Math.sin(ang));
    g.lineTo(Bp[0] - Lh * Math.cos(ang + .34), Bp[1] - Lh * Math.sin(ang + .34)); g.closePath(); };
  // a paper halo first, so the arrow reads over the forest's hatching
  g.strokeStyle = EPAL.paper; g.globalAlpha = .92; g.lineWidth = 16; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(Bp[0], Bp[1]); g.stroke();
  if (k > .95) { head(); g.lineWidth = 12; g.stroke(); g.fillStyle = EPAL.paper; g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = EPAL.ink;
  for (const o of [-2.6, 2.6]) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(A[0] - uy / l * o, A[1] + ux / l * o); g.lineTo(Bp[0] - uy / l * o * .4, Bp[1] + ux / l * o * .4); g.stroke(); }
  if (k > .95) { g.fillStyle = EPAL.ink; head(); g.fill(); }
  g.restore();
}
// plate II, fig. 2: the octave spiral cut with the burin; rungs as engraved rings, the one sounding filled; when the hand
// closes, it slides down the spiral into the gap below and its open place stays as a dotted ring
const SPE = { t0: 29.7, d: 1.4 };
function spiralEng(t) {
  const draw = ss(seg(t, SPE.t0, SPE.t0 + SPE.d)); if (draw <= 0) return;
  const mEnd = SP.m0 + (SP.m1 - SP.m0) * draw;
  g.save(); g.strokeStyle = EPAL.ink; g.fillStyle = EPAL.ink; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 1.15; g.beginPath();
  for (let m = SP.m0, i = 0; m <= mEnd + 1e-6; m += .1, i++) { const p = spP(m); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
  g.stroke();
  for (let m = Math.ceil(SP.m0); m <= mEnd; m++) {
    const r = spR(m), an = spA(m), isF = ((m % 12) + 12) % 12 === 5, l = isF ? 8 : 3.5, s = Math.sin(an), c = Math.cos(an);
    g.lineWidth = isF ? 1.5 : .8; g.beginPath(); g.moveTo(SP.cx + (r - l) * s, SP.cy - (r - l) * c); g.lineTo(SP.cx + (r + l) * s, SP.cy - (r + l) * c); g.stroke();
  }
  g.restore();
  for (let m = Math.ceil(SP.m0); m <= mEnd; m++) if (((m % 12) + 12) % 12 === 5) etxt('se.f' + m, NOTE(m), SP.cx - 14, SP.cy - spR(m) + 5, t, SPE.t0 + (m - SP.m0) / (SP.m1 - SP.m0) * SPE.d, { size: 16, italic: true, align: 'right', dur: .1, pass: true });
  if (draw < .999) return;
  const L = ladderAt(t), o = noteAt(t), a = ss(seg(t, SPE.t0 + SPE.d, SPE.t0 + SPE.d + .5));
  g.save(); g.globalAlpha = a; g.strokeStyle = EPAL.ink; g.fillStyle = EPAL.ink;
  for (let n = 1; n <= 17; n++) {
    const m = L.base + 12 * Math.log2(n); if (m > SP.m1 + .3) break;
    const isCur = o && o.ins === 'NH' && o.rung === n;
    let mm = m, fl = 0;
    if (isCur) {
      fl = ss(seg(t, o.t, o.t + .05)) * (1 - ss(seg(t, o.t + o.d - .05, o.t + o.d + .1)));
      if (o.how === 'bend') mm = m + bendAt(t); else if (o.how === 'hand') mm = m + (o.m - m) * ss(seg(t, o.t - .1, o.t));
    }
    const p = spP(m);
    if (Math.abs(mm - m) > .05) { g.save(); g.setLineDash([2, 3]); g.lineWidth = 1; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.stroke(); g.restore(); }
    else { g.lineWidth = 1.3; g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.stroke(); }
    if (isCur && fl > .05) { const q = spP(mm); g.beginPath(); g.arc(q[0], q[1], 6 + 2.5 * fl, 0, 7); g.fill(); g.lineWidth = 1; g.beginPath(); g.arc(q[0], q[1], 11 + 2 * fl, 0, 7); g.stroke(); }
    else { g.beginPath(); g.arc(p[0], p[1], 2.2, 0, 7); g.fill(); }
  }
  g.restore();
  if (o && o.ins === 'NH' && ss(seg(t, o.t, o.t + .05)) > .5) {
    const m0 = L.base + 12 * Math.log2(o.rung), mm = o.how === 'bend' ? m0 + bendAt(t) : o.m, q = spP(mm);
    etxt('se.note', NOTE(mm), q[0] + 18, q[1] - 12, t, o.t, { size: 20, italic: true, dur: .01, pass: true });
  }
  etxt('se.h', 'Fig. 2 · the ladder of a horn in F', SP.cx - 300, SP.cy - spR(SP.m1) - 40, t, SPE.t0 + SPE.d, { size: 24, italic: true });
}
// plate IV: the patent's reference letters at the three rotors
const ROTL = [[1, 'a', [-150, -200]], [2, 'b', [-40, -250]], [3, 'c', [80, -210]]];
function overlayEngraving(t, st, S) {
  if (S.id === 'A') {
    // title, top right; the bell's note, top left; the tube's length, bottom left (cartouches: the forest is busy)
    cartouche(1190, 78, 1810, 214, ss(seg(t, .9, 1.2)));
    etxt('a.t', 'I · THE HUNTING HORN', 1500, 128, t, 1.1, { size: 32, align: 'center', track: .18 });
    etxt('a.s', 'trompe de chasse, France, 1720s', 1500, 184, t, 1.8, { size: 40, align: 'center', script: true });
    if (t >= CUE.len - .2) {
      cartouche(100, 672, 640, 900, ss(seg(t, CUE.len - .2, CUE.len)));
      const X = 136, w = etxt('a.n', '4.5', X, 800, t, CUE.len, { size: 110, weight: 600, track: 0, dur: .3 });
      etxt('a.u', 'm', X + w + 12, 800, t, CUE.len + .3, { size: 64, italic: true, dur: .1 });
      etxt('a.l', 'of tube, coiled to sit over a shoulder', X + 4, 850, t, CUE.len + .4, { size: 25, italic: true });
    }
    bellArrowEng(t);
    if (t >= CUE.back - .1) {
      cartouche(100, 78, 560, 214, ss(seg(t, CUE.back - .1, CUE.back + .1)));
      etxt('a.b', 'THE BELL', 330, 128, t, CUE.back, { size: 24, align: 'center', track: .2 });
      etxt('a.b2', 'points back, past the rider', 330, 180, t, CUE.back + .1, { size: 27, align: 'center', italic: true, dur: .7 });
    }
  }
  if (S.id === 'C1') {
    etxt('c1.t', 'II · THE HAND IN THE BELL', 112, 128, t, 29.4, { size: 32, track: .18 });
    etxt('c1.s', 'Dresden, c. 1750', 116, 184, t, 30.1, { size: 42, script: true });
    etxt('c1.d', 'a natural horn in F · 3.7 m of tube', 116, 226, t, 30.8, { size: 24, italic: true });
    spiralEng(t);
    if (t >= 33.8) {
      const a = scrV(HN.h.localToWorld(new THREE.Vector3(.06, .02, 0)));
      elead(a, [600, 846], ss(seg(t, 33.8, 34.2)));
      etxt('c1.h', 'THE HAND', 620, 852, t, 34.1, { size: 22, track: .2 });
      etxt('c1.h2', 'it shapes the bell’s throat', 620, 890, t, 34.35, { size: 26, italic: true });
    }
    const RX = SP.cx - 300, RY = SP.cy + spR(SP.m1) + 64;
    etxt('c1.r', 'HAND CLOSED', RX, RY, t, CUE.bend[0] - .1, { size: 20, track: .2 });
    etxt('c1.r2', 'F4 bends to E4', RX, RY + 40, t, CUE.bend[0] + .15, { size: 32, italic: true });
    etxt('c1.v', 'the notes between came out veiled', RX, RY + 86, t, 39.3, { size: 34, script: true });
  }
  if (S.id === 'C2') printedTX('mozart', STATE.sheetOff || 0);
  if (S.id === 'C3') {
    etxt('c3.t', 'IV · VALVES ON THE HORN', 1420, 150, t, 48.6, { size: 32, align: 'center', track: .18 });
    etxt('c3.s', 'Heinrich Stölzel, 1814', 1420, 206, t, 49.1, { size: 42, align: 'center', script: true });
    etxt('c3.l', 'a, b, c · rotary valves', 1420, 256, t, 49.8, { size: 26, align: 'center', italic: true, dur: .5 });
    ROTL.forEach(([id, L, [dx, dy]], i) => {
      const t0 = 50.3 + i * .25; if (t < t0) return;
      const P = scrV(rotW(id)), Q = [P[0] + dx, P[1] + dy];
      elead(P, Q, ss(seg(t, t0, t0 + .3)));
      etxt('c3.' + L, L, Q[0], Q[1] - 10, t, t0 + .25, { size: 30, italic: true, align: 'center', dur: .1 });
    });
    etxt('c3.f', 'Fig. 1.', 150, 960, t, 50.0, { size: 26, italic: true, dur: .2 });
  }
  if (S.id === 'E') {
    printedTX('cat', STATE.sheetOff || 0);
    etxt('e.t', 'V · TWO HORNS IN ONE', 1440, 312, t, 65.75, { size: 32, align: 'center', track: .18 });
    etxt('e.s', 'Gumpert and Kruspe, 1897', 1440, 368, t, 66.2, { size: 42, align: 'center', script: true, dur: .8 });
  }
  subsEngraving(t);
}

// ───────────────────────── scenes: a period style per era (TREATMENT.md §0) ─────────────────────────
// mode: 0 colour-coded (today, the practice room), 1 engraving
const SEC = [
  { id: 'A', t0: 0, t1: 11.2, mode: 1, plate: 'hunt' },
  { id: 'B', t0: 11.2, t1: 28.8, mode: 0 },
  { id: 'C1', t0: 28.8, t1: 44.8, mode: 1, plate: 'treatise' },
  { id: 'C2', t0: 44.8, t1: 48.0, mode: 1, plate: 'mozart' },
  { id: 'C3', t0: 48.0, t1: 53.8, mode: 1, plate: 'patent' },
  { id: 'D', t0: 53.8, t1: 65.25, mode: 0 },
  { id: 'E', t0: 65.25, t1: 69.8, mode: 1, plate: 'catalogue' },
  { id: 'F', t0: 69.8, t1: 999, mode: 0 },
];
const secAt = t => SEC.find(x => t >= x.t0 && t < x.t1) || SEC[SEC.length - 1];
const PEELS = [[11.2, 12.1], [53.8, 54.7], [69.8, 70.7]];       // an engraving lifts off the present day
const LD0 = SHARED.Ld.value.clone();
const [CA, ca] = PL.canvas(), [CS, cs] = PL.canvas();
const reset2d = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
const HORNS = [HU, NH, DB];
const meshesOf = ins => ins.group.getObjectsByProperty('type', 'Mesh').filter(m => m.material.uniforms && m.material.uniforms.front);
// the room and the shadows only today; in the prints no dye, no wash: the engraver's lines alone
function periodState(S, t) {
  RM.root.visible = S.mode === 0;
  for (const [k, a, b] of SET_SPANS) SETS[k].visible = t >= a && t < b;
  for (const ins of HORNS) ins.ribMesh.visible = S.mode === 0 && ins.group.visible;
  if (S.mode) FACEG.visible = false;
  if (S.mode === 1) for (const ins of HORNS) for (const m of meshesOf(ins)) { m.material.uniforms.front.value = -1e3; m.material.uniforms.back.value = 0; }
}
// the plates behind the models
const huntPan = () => clamp((16 - (STATE.cam ? STATE.cam.az : 16)) / 12) * (PL.HUNT.w - W) * .75;
function drawBackdrop(S, t) {
  reset2d(ca);
  if (S.plate === 'hunt') PL.drawHunt(ca, t, huntPan());
  if (S.plate === 'treatise') PL.drawTreatise(ca);
  if (S.plate === 'mozart') PL.drawMozart(ca);
  if (S.plate === 'patent') PL.drawPatent(ca);
  if (S.plate === 'catalogue') PL.drawCatalogue(ca);
}
// each later plate is a new sheet laid on the bed: it slides in from the right over a frozen frame of what came before
const LAY = .55;
function layNewSheet(S, t, under) {
  if (!under) return 0;
  const k = eio(clamp((t - S.t0) / LAY)), x = W * (1 - k);
  reset2d(cs); cs.clearRect(0, 0, W, H); cs.drawImage(CA, 0, 0);
  reset2d(ca); ca.drawImage(under, 0, 0);
  ca.save(); ca.shadowColor = 'rgba(40,28,16,.35)'; ca.shadowBlur = 24; ca.shadowOffsetX = -6; ca.drawImage(CS, x, 0); ca.restore();
  return x;
}
// the model is printed inside the plate's hairline border
function plateClip(off = 0) { const [x0, y0, x1, y1] = PL.SHEET.border; return [x0 + 9 + off, y0 + 9, x1 - 9 + off, y1 - 9]; }
function renderPeriod(S, t, under = null) {
  STATE.sheetOff = 0;
  if (!S.mode) { SHARED.pMode.value = 0; SHARED.Ld.value.copy(LD0); post.render(); return; }
  drawBackdrop(S, t);
  const off = layNewSheet(S, t, under);
  STATE.sheetOff = off;
  // the engraver lights every plate from the picture's upper left, wherever the camera stands
  SHARED.Ld.value.set(-.55, .62, .56).normalize().applyQuaternion(camera.quaternion);
  const pxm = pxPerM(camera, new THREE.Vector3(STATE.cam.x, STATE.cam.y, STATE.cam.z));
  setPeriod(1, { sp: 4.2, pxm, rev: [9, 9, 9] });
  post.render({
    mode: 1, A: CA, B: CA, P: PL.paperCanvas(), Lw: SHARED.Ld.value, seed: 3 + SEC.indexOf(S), inkSeed: 5,
    halo: 8, wOut: 2.0, reg: [3, 2], mOff: [off, 0], clip: plateClip(off), ink: EPAL.ink, paper: EPAL.paper, wash: '#8fa9b8',
  });
}
// a frozen frame of another moment, with its words (not its subtitle): a sheet that peels off, the day a new sheet covers
const SNAP = {};
function snapshotFull(key, tF) {
  if (SNAP[key]) return SNAP[key];
  const S = secAt(tF), st = sceneAt(tF); camAt(tF); periodState(S, tF); renderPeriod(S, tF);
  HIDE_SUBS = true; overlay(tF, st, S); HIDE_SUBS = false;
  const [c, cg] = PL.canvas(); cg.drawImage(renderer.domElement, 0, 0, W, H); cg.drawImage(g.canvas, 0, 0, W, H);
  return SNAP[key] = c;
}
// the print peels off the bed, upward from its lower edge, onto the present day
function peel(t, snap, [p0, p1]) {
  const k = eio(seg(t, p0, p1)), yF = H * (1 - k * 1.25), fh = Math.min(220, 60 + 400 * k);
  g.save(); g.beginPath(); g.rect(0, 0, W, Math.max(0, yF - fh)); g.clip(); g.drawImage(snap, 0, 0); g.restore();
  if (yF > -fh) {
    const y0 = Math.max(0, yF - fh), y1 = Math.max(0, yF);
    g.save(); g.shadowColor = 'rgba(20,14,8,.45)'; g.shadowBlur = 30; g.shadowOffsetY = 18;
    const gr = g.createLinearGradient(0, y0, 0, y1 + 1); gr.addColorStop(0, '#d9cfb9'); gr.addColorStop(.7, '#efe8d8'); gr.addColorStop(1, '#b9ad94');
    g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0 + 1); g.restore();
  }
}
function overlay(t, st, S, { snapA = null, pl = null } = {}) {
  g.clearRect(0, 0, W, H); TX = [];
  if (S.mode === 0) overlayCC(t, st);
  else {          // the plate's words ride on their sheet while it is laid (the model moves with it: mOff)
    const off = STATE.sheetOff || 0;
    g.save(); if (off > 0) { g.beginPath(); g.rect(off, 0, W - off, H); g.clip(); g.translate(off, 0); }
    overlayEngraving(t, st, S); g.restore();
  }
  if (snapA) peel(t, snapA, pl);
}

// ───────────────────────── render ─────────────────────────
function renderAt(t) {
  const S = secAt(t);
  const pl = PEELS.find(([a, b]) => t >= a && t < b);
  const snapA = pl ? snapshotFull('peel.' + pl[0], pl[0] - .001) : null;
  const under = S.mode === 1 && S.t0 > 0 && t - S.t0 < LAY ? snapshotFull('lay.' + S.id, S.t0 - .001) : null;
  const st = sceneAt(t);
  camAt(t);
  periodState(S, t);
  renderPeriod(S, t, under);
  overlay(t, st, S, { snapA, pl });
}

const durs = await fetch('voice/dur.json').then(r => r.json());
const lines = await fetch('voice/lines.json').then(r => r.json());
SUBS = VO.map((v, i) => {
  const L = lines.find(l => l.id === v.id), end = v.t + durs[v.id], nxt = VO[i + 1] ? VO[i + 1].t - .15 : FULL;
  return { id: v.id, t0: v.t, t1: Math.min(nxt, Math.max(v.t + 1.8, end + .6, v.t + L.sub.replace(/\s/g, '').length / 15 + 1.5)), text: L.sub, vEnd: end };
});

window.DUR = FULL;
window.render = t => renderAt(t);
window.TEXTS = t => { renderAt(t); return TX; };

// ───────────────────────── sound / cue events ─────────────────────────
{
  const ev = [];
  const at = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  // engraved words: the burin cuts capitals and figures; script is written
  const bur = (t0, str, script = false, dur = null) => at(t0, 'burin', { d: dur ?? (script ? Math.max(.4, str.length * .045) : Math.max(.25, str.length * .03)), script: script ? 1 : 0 });
  // plate I engraves itself: the horn first, then the forest and the rider; its words
  at(CUE.draw[0], 'burin', { d: CUE.draw[1] - CUE.draw[0], long: 1 }); at(3.0, 'burin', { d: 2.6, long: 1 });
  bur(1.1, 'I · THE HUNTING HORN'); bur(1.8, 'trompe de chasse, France, 1720s', true);
  bur(CUE.len, '4.5', false, .3); bur(CUE.len + .4, 'of tube, coiled to sit over a shoulder');
  bur(CUE.back, 'THE BELL'); bur(CUE.back + .1, 'points back', false, .7);
  // the print peels off the present day
  at(PEELS[0][0], 'peel', { d: PEELS[0][1] - PEELS[0][0] });
  // the ladder
  at(CUE.lipsIn[0], 'slidein'); at(CUE.lipsIn[1], 'press');
  at(CUE.buzz, 'buzz', { t1: 15.4, f: [[CUE.buzz, BUZZN * HUNT.f1]] });
  at(CUE.ring, 'air', { d: 1.1, soft: 1 });
  at(CUE.spiral[0], 'draw', { d: CUE.spiral[1] - CUE.spiral[0] });
  at(CUE.spiral[1] + .1, 'tick', { soft: 1 });
  for (const o of NOTES) {
    if (o.ins === 'HU') at(o.t, 'note', { inst: o.rip ? 'horn_stac' : 'horn', p: +o.m.toFixed(2), d: o.d, v: o.rip ? .3 : o.call ? .78 : .82, g: o.rip ? .42 : o.call ? 1 : 1.5, rip: o.rip ? 1 : 0 });
  }
  at(CUE.lipsOut[0], 'lift', { soft: 1 });
  // the hand horn: a new sheet over the day; its words, the spiral engraved
  for (const S of SEC) if (S.mode === 1 && S.t0 > 0) at(S.t0, 'sheet', { d: LAY });
  bur(29.4, 'II · THE HAND IN THE BELL'); bur(30.1, 'Dresden, c. 1750', true); bur(30.8, 'a natural horn in F · 3.7 m of tube');
  at(SPE.t0, 'burin', { d: SPE.d, long: 1 }); bur(SPE.t0 + SPE.d, 'Fig. 2 · the ladder of a horn in F');
  bur(34.1, 'THE HAND'); bur(34.35, 'it shapes the bell’s throat'); bur(CUE.bend[0] - .1, 'HAND CLOSED'); bur(CUE.bend[0] + .15, 'F4 bends to E4');
  bur(39.3, 'the notes between came out veiled', true);
  at(CUE.handIn[0], 'handin', { d: CUE.handIn[1] - CUE.handIn[0] });
  at(CUE.bendNote[0] - .8, 'silence', { t1: CUE.bendNote[0] });
  at(CUE.bendNote[0], 'bend', { inst: 'horn', p: 65, d: CUE.bendNote[1] - CUE.bendNote[0], b0: CUE.bend[0] - CUE.bendNote[0], b1: CUE.bend[1] - CUE.bendNote[0], semi: -1, open: CUE.bendNote[1] - CUE.bendNote[0] - .1 });
  for (const o of CUE.phrase) at(o.t, 'note', { inst: 'horn', p: o.m, d: o.d, v: .74, veiled: o.how === 'hand' ? (o.m === 64 ? 1 : .6) : 0 });
  // the rotors: plate IV, a patent drawing; then the day again
  bur(48.6, 'IV · VALVES ON THE HORN'); bur(49.1, 'Heinrich Stölzel, 1814', true); bur(49.8, 'a, b, c · rotary', false, .5);
  ROTL.forEach((r, i) => at(50.55 + i * .25, 'burin', { d: .25 })); bur(50.0, 'Fig. 1.', false, .2);
  at(PEELS[1][0], 'peel', { d: PEELS[1][1] - PEELS[1][0] });
  at(CUE.openNote[0], 'note', { inst: 'horn', p: 65, d: CUE.openNote[1] - CUE.openNote[0], v: .7 });
  at(CUE.silence[0], 'silence', { t1: CUE.silence[1] });
  for (const r of CUE.rotors) {
    at(r.t, 'rotor', { id: r.id }); at(r.air[0], 'air', { d: Math.max(.4, r.air[1] - r.air[0]), soft: 1 }); at(r.up, 'rotor', { id: r.id, up: 1 });
    at(r.turn - .2, 'run', { down: 1 });
    at(r.turn, 'note', { inst: 'horn', p: r.note, d: r.id === 2 ? 1.3 : .95, v: .68 });
  }
  // the double horn
  at(CAM_CUTS[3], 'cut');
  at(CUE.thumbIn[0], 'descend', { soft: 1 }); at(CUE.thumbIn[1], 'land');
  bur(65.75, 'V · TWO HORNS IN ONE'); bur(66.2, 'Gumpert and Kruspe, 1897', true, .8);
  at(PEELS[2][0], 'peel', { d: PEELS[2][1] - PEELS[2][0] }); at(69.95, 'tick', { soft: 1 }); at(70.0, 'draw', { d: .35 });
  for (const [p, r] of PRESSES) { at(p, 'thumb'); at(p + .1, 'run', { up: 1 }); if (r < CUE.end) { at(r, 'thumb', { up: 1 }); at(r + .05, 'run', { down: 1 }); } }
  CUE.f5.forEach(o => { at(o.t, 'note', { inst: 'horn', p: 77, d: 1.2, v: .45, g: .45 }); at(o.t, 'draw', { d: .4 }); });
  // ending
  at(CAM_CUTS[4], 'cut');
  CUE.tags.forEach(tt => at(tt, 'tick'));
  at(CUE.handBack[0], 'handin', { d: CUE.handBack[1] - CUE.handBack[0] });
  for (const o of CUE.coda) at(o.t, 'note', { inst: 'horn', p: o.m, d: o.d, v: .76 });
  at(CUE.title, 'draw');
  for (const s of SUBS) ev.push({ t: s.t0, type: 'sub', id: s.id, t1: +s.t1.toFixed(3), vEnd: +s.vEnd.toFixed(3), text: s.text });
  ev.sort((a, b) => a.t - b.t);
  window.EV = ev;
}
await document.fonts.load('600 30px Inter'); await document.fonts.load('500 19px "Plex Mono"');
for (const f of ['500 32px "Bodoni Moda"', 'italic 500 22px "Bodoni Moda"', '600 44px "Bodoni Moda"', '40px "Pinyon Script"']) await document.fonts.load(f);
await document.fonts.ready;
window.READY = true;
