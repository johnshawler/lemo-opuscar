// The Tuba (90 s), fifth of the brass series. One timeline (timeline.js) drives picture, sound events and subtitles.
// A serpent of the late 1500s draws itself on: 2.2 m of wooden tube, bent so the fingers reach six holes. Lips buzz, the air
// column rings, its length sets the note, read on a ruler in metres: open a hole and the column ends near it, the note rises.
// The ophicleide (Paris, 1821) puts keys over wide holes; Berlioz gives it the Dies irae. The bass tuba (Berlin, 1835) adds
// tube with valves instead. Today's tuba, 5.5 m with a wide bore, sounds its lowest rung, the pedal; between the pedal and the
// next rung lies an octave, read as a staircase of tube lengths: three valves fill six of its steps, the fourth the rest.
// The serpent, the ophicleide and the tuba end to one scale.
// Scenes (TREATMENT.md §0): the history is printed in the style of its own era, the models redrawn as prints (woodcut for
// the late 1500s, copperplate engraving for 1821–1835); how it works is shown today, colour-coded, in a school band room,
// with the player's face at the serpent's mouthpiece.
import * as THREE from 'three';
import { makePost } from './post.js';
import { makeMat, SHARED } from './mat.js';
import { ellipsoid } from './geo.js';
import { PAL, serpent, ophicleide, tubaB, tubaF, holeS, keyS, SERP, OPH, TUBA, TUBF } from './tubaset.js';
import { FULL, VO, CUE, SLOW, CAM_CUTS, ROWS } from './timeline.js';
import { setPeriod, pxPerM } from './period.js';
import * as PL from './plates.js';
import { engraveText, writeScript, roundelFrame, leader as eLeader, measure as eMeasure, PAL as EPAL } from './eng/plate.js';
import { makeFace } from './face.js';
import { makeBandRoom } from './bandroom.js';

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
const NN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const NOTE = m => { m = Math.round(m); return NN[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };

// ───────────────────────── renderer ─────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(C(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, .01, 40);
const post = makePost(renderer, scene, camera, W, H, PAL, 2);

// ───────────────────────── instruments ─────────────────────────
const SE = serpent(), OP = ophicleide(), TF = tubaF(), TB = tubaB();
SE.tag = 'SE'; OP.tag = 'OP'; TF.tag = 'TF'; TB.tag = 'TB';
for (const i of [SE, OP, TF, TB]) scene.add(i.group);
TF.group.rotation.y = PI / 2;                                  // the tubas stand bell up (on screen)
TB.group.rotation.y = PI;                  // the B♭ tuba stands as in its photo: bell up at the right, mouthpiece pointing right
const END = { z: .0, se: -.98, sez: -.07, op: -.2, tb: .78 };           // the ending: three basses in a row (overhead)
function shadowA(ins, y, a = 1) { ins.ribMesh.material.uniforms.a.value = .16 * a * (1 - clamp(y / .35)); }
const setDye = (m, front, colB, back = 0) => { const u = m.material.uniforms; u.front.value = front; if (colB) u.colB.value.copy(colB); u.back.value = back; };

// lips (energy), on the serpent's mouthpiece rim (a bass mouthpiece: big)
const lipG = ellipsoid(.0135, .0122, .031, 32, 16);
const LIPU = new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .004 }));
const LIPL = new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .004 }));
SE.inner.add(LIPU, LIPL); LIPU.visible = LIPL.visible = false;
// the player's face at the serpent's mouthpiece (today, B): head upright, the serpent lying flat; a bass rim is wide
const FACE = makeFace(PAL, { rim: 1.8 * .95 });
const FACEG = new THREE.Group(); FACEG.add(FACE.group); FACE.group.visible = true; FACEG.visible = false;
SE.inner.add(FACEG);
// the band room: one set round the serpent (B), one round today's tuba (D), each on its instrument's floor
const ROOM = makeBandRoom(PAL);
const ROOM_B = ROOM.set([
  { kind: 'chair', x: 1.12, z: .62, ry: -2.5, sh: [.26, .24] },
], SE.yGround);
const ROOM_D = ROOM.set([
  { kind: 'tubaStand', x: 2.05, z: 1.05, sh: [.24, .22] },
], TB.yGround);
scene.add(ROOM_B, ROOM_D);

// ───────────────────────── notes, holes, keys, valves ─────────────────────────
const NOTES = [];        // every instrument note: { t, d, m, rung, ins, ... }
CUE.scale.forEach((o, i) => NOTES.push({ ...o, ins: 'SE', i }));
for (const o of CUE.keyDemo) NOTES.push({ ...o, rung: 2, ins: 'OP' });
for (const o of CUE.chant) NOTES.push({ ...o, k: o.m - 48, ins: 'OP', chant: 1 });
NOTES.push({ ...CUE.open, rung: 2, ins: 'TF' });
for (const p of CUE.press) NOTES.push({ t: p.t, m: p.m, d: p.d, rung: 2, ins: 'TF', v: p.v });
NOTES.push({ ...CUE.pedal, rung: 1, ins: 'TB', pedal: 1 });
for (const o of CUE.runNotes) NOTES.push({ ...o, ins: 'TB', run: 1 });
for (const o of NOTES) if (o.ins === 'OP' && o.k === undefined) o.k = o.m - 48;
const noteAt = (t, ins) => { let r = null; for (const o of NOTES) if ((!ins || o.ins === ins) && t >= o.t && t < o.t + o.d) r = o; return r; };

// serpent hole i (0…5) is open from its scale note until the holes close again
const serpOpen = (i, t) => ss(seg(t, CUE.scale[i + 1].t - .12, CUE.scale[i + 1].t)) * (1 - ss(seg(t, CUE.closeAll[0] + i * .06, CUE.closeAll[0] + i * .06 + .25)));
function serpColumn(t) {      // where the column ends: the length its note needs, past the open hole nearest the mouthpiece
  let s = SERP.L;
  SERP.holes.forEach((k, i) => { const o = serpOpen(i, t); if (o > 0) s = lerp(s, holeS(SERP.L, k), o); });
  return s;
}
// the serpent's hole opened last (nearest the mouthpiece), or −1
const serpCur = t => { let c = -1; SERP.holes.forEach((k, i) => { if (serpOpen(i, t) > .5) c = i; }); return c; };
// ophicleide key n (1…9): key 1 stands open; key n ≥ 2 is open during the notes k = n − 1 semitones above C
function keyOpen(n, t) {
  if (n === 1) return 1;
  let a = 0;
  for (const o of NOTES) if (o.ins === 'OP' && o.k === n - 1) a = Math.max(a, ss(seg(t, o.t - .1, o.t)) * (1 - ss(seg(t, o.t + o.d - .02, o.t + o.d + .1))));
  return a;
}
function opColumn(t) { let s = OPH.Lc; for (let n = 2; n <= 9; n++) { const o = keyOpen(n, t); if (o > 0) s = lerp(s, keyS(n), o); } return s; }
// the key where the column ends now (the open key nearest the mouthpiece), 1…9
const opCur = t => { let c = 1; for (let n = 2; n <= 9; n++) if (keyOpen(n, t) > .5) c = n; return c; };
// tuba valves
const tfPress = (id, t) => { let a = 0; for (const p of CUE.press) if (p.v === id) a = Math.max(a, ss(seg(t, p.t - .08, p.t + .04)) * (1 - ss(seg(t, p.up, p.up + .12)))); return a; };
function tbPress(id, t) {
  let a = ss(seg(t, CUE.v4 - .08, CUE.v4 + .04)) * (1 - ss(seg(t, CUE.v4 + .35, CUE.v4 + .5))) * (id === 4 ? 1 : 0);
  for (const o of CUE.runNotes) if (o.valves.includes(id)) a = Math.max(a, ss(seg(t, o.t - .08, o.t + .02)) * (1 - ss(seg(t, o.t + o.d - .02, o.t + o.d + .06))));
  return a;
}
const rowLen = k => TUBA.L * Math.pow(2, k / 12);
// a row is played (filled) from its note on
const rowPlayed = k => { const o = CUE.runNotes.find(q => q.k === k); return o ? o.t : 1e9; };

// ───────────────────────── reference points ─────────────────────────
SE.place(0, 0); SE.group.updateMatrixWorld(true);
const RIMS = SE.world(-SE.mpLen, 0, 0);
const SEC = new THREE.Vector3(0, 0, 0);
const ptW = (ins, s, y = 0) => { const a = ins.at(s); return ins.world(a.x, a.y + y, a.z); };

// ───────────────────────── camera ─────────────────────────
const K = (t, el, az, d, x, y, z) => ({ t, el, az, d, x, y, z });
// a target shifted k metres to the screen's right (camera azimuth az): the subject sits left of centre
const R = (P, az, k) => ({ x: P.x + k * Math.cos(deg(az)), z: P.z - k * Math.sin(deg(az)) });
const KR = (t, el, az, d, P, k, y = 0) => { const q = R(P, az, k); return K(t, el, az, d, q.x, y, q.z); };
// a cut inside shot 2, on the sentence break: pulling out from the mouthpiece swept the serpent through the subtitles
const CUT2 = 18.3, CAM2B = [KR(CUT2, 46, 2, 2.4, SEC, .3), KR(27.5, 42, 12, 2.3, SEC, .3)];
const CAMS = [
  [ // shot 1: the woodcut; a slow 3 % push (the church floor is laid out from this camera at 6 s)
    KR(0, 40, 0, 2.6, SEC, .33), KR(13.5, 40, 0, 2.52, SEC, .33),
  ],
  [ // shot 2: close on the mouthpiece; at CUT2 a cut to the whole serpent over its holes
    K(13.5, 22, -32, .46, RIMS.x + .05, 0, RIMS.z), K(17.4, 23, -28, .44, RIMS.x + .055, 0, RIMS.z), K(18.3, 23, -27, .44, RIMS.x + .056, 0, RIMS.z),
  ],
  [ // shot 3: the ophicleide lands; push in on the keys
    KR(27.5, 36, -8, 3.2, SEC, .5), KR(34.0, 38, 4, 2.95, SEC, .45), KR(46.0, 36, 10, 2.9, SEC, .45),
  ],
  [ // shot 4: the bass tuba in F lands; push in on the valves
    KR(46.0, 34, -6, 3.3, SEC, .5), KR(52.0, 40, 6, 2.75, SEC, .38), KR(58.0, 42, 10, 2.65, SEC, .38),
  ],
  [ // shot 5: today's tuba lands, big; hold
    KR(58.0, 30, -10, 4.4, SEC, .78), KR(64.0, 33, 0, 4.2, SEC, .74), KR(80.5, 34, 8, 4.1, SEC, .74),
  ],
  [ // shot 6: overhead, the three basses to one scale; rise
    K(80.5, 76, 0, 4.6, .0, 0, END.z + .2), K(86.0, 78, 0, 4.7, .0, 0, END.z + .22), K(90.5, 79, 0, 4.8, .0, 0, END.z + .23),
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
function camAt(t) {
  let si = 0; while (si < CAM_CUTS.length && t >= CAM_CUTS[si]) si++;
  let c = hermite(si === 1 && t >= CUT2 ? CAM2B : CAMS[si], t);
  if (QS.has('cam')) { const v = QS.get('cam').split(',').map(Number); c = { el: v[0], az: v[1], d: v[2], x: v[3], y: v[4], z: v[5] }; }
  const el = deg(c.el), az = deg(c.az);
  camera.position.set(c.x + c.d * Math.cos(el) * Math.sin(az), c.y + c.d * Math.sin(el), c.z + c.d * Math.cos(el) * Math.cos(az));
  camera.lookAt(c.x, c.y, c.z);
  camera.near = Math.max(.005, c.d * .05); camera.far = c.d * 6 + 8;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  STATE.cam = c;
  return c;
}
const V3 = new THREE.Vector3();
const scr = (x, y, z) => { V3.set(x, y, z).project(camera); return [(V3.x + 1) / 2 * W, (1 - V3.y) / 2 * H, V3.z]; };
const scrV = v => scr(v.x, v.y, v.z);

// ───────────────────────── one frame: state ─────────────────────────
const STATE = {};
// the standing wave of the note sounding now (slowed), along the air column (from the mouthpiece to where it ends)
function waves(ins, t, colLen) {
  const o = noteAt(t, ins.tag), u = ins.mat.uniforms;
  if (!o) { u.waveAmp.value = 0; return; }
  const a = ss(seg(t, o.t, o.t + .06)) * (1 - ss(seg(t, o.t + o.d - .05, o.t + o.d)));
  u.waveAmp.value = .7 * a; u.waveN.value = o.rung; u.waveL.value = colLen ?? ins.L; u.waveS0.value = 0;
  u.wavePh.value = 2 * PI * hz(o.m) / SLOW * (t - o.t);
}
const BUZZN = 1;                                              // the buzz shown is the serpent's lowest rung (C2)
const buzzAmp = t => seg(t, CUE.buzz - .05, CUE.buzz + .25) * (1 - seg(t, CUE.lipsOut[0] - .1, CUE.lipsOut[0] + .3));
const ringAmp = t => ss(seg(t, CUE.ring - .2, CUE.ring + .5)) * (1 - ss(seg(t, 17.6, 18.4)));
const phaseBuzz = t => 2 * PI * BUZZN * SERP.f1 / SLOW * (t - CUE.buzz);
function landY(t, span) { const u = seg(t, ...span); return .3 * (1 - u * u); }
function valveLook(ins, v, on, lf) {
  for (const m of [v.casing, v.piston]) setDye(m, 99, lerpC(COL.ctrl, COL.accent, on > .5 ? 1 : 0));
  for (const m of [v.stem, v.btn]) setDye(m, 99, lerpC(COL.ctrl, COL.accent, on > .5 ? 1 : 0));
  v.loop.material.uniforms.colA.value.copy(COL.ctrl); setDye(v.loop, lf, COL.trans);
  v.press = on;
}
function sceneAt(t) {
  const st = { t };
  const end = t >= CUE.end;
  // ── the serpent: draws on, dyes, buzzes; holes open; the ending
  const seVis = t < CAM_CUTS[1] || end;
  SE.group.visible = seVis;
  if (seVis) {
    if (!end) { SE.place(0, 0); shadowA(SE, 0, ss(seg(t, 2.0, 3.4))); } else { SE.place(END.se, END.z + END.sez); shadowA(SE, 0); }
    const dk = end ? 99 : t < CUE.draw[0] ? -1 : (SE.L + .03) * eio(seg(t, ...CUE.draw));
    SE.mat.uniforms.vis.value.set(-1, dk); SE.mpMesh.visible = dk > 0;
    setDye(SE.mpMesh, end ? 99 : t < CUE.dyeE ? -1 : (SE.mpLen + .01) * eo(seg(t, CUE.dyeE, CUE.dyeE + .5)), COL.energy);
    const col = end ? SE.L : serpColumn(t);
    const dyeT = end ? 99 : t < CUE.dyeT[0] ? -1 : (SE.L + .05) * seg(t, ...CUE.dyeT);
    setDye(SE.mesh, Math.min(dyeT, col < SE.L - .01 ? col : 99), COL.trans);
    const hk = end ? 1 : ss(seg(t, ...CUE.dyeC));
    SE.holes.forEach((h, i) => {
      h.grp.visible = end || dk > h.s;
      h.open = end ? 0 : serpOpen(i, t);
      const cur = !end && i === serpCur(t);
      for (const m of [h.rim, h.cover]) setDye(m, hk > .02 ? 99 : -1, cur ? COL.accent : COL.ctrl);
      const pulse = !end && t > CUE.sixHoles && t < CUE.sixHoles + 1.2 ? Math.sin(seg(t, CUE.sixHoles + i * .12, CUE.sixHoles + i * .12 + .4) * PI) : 0;
      h.cover.scale.setScalar(1 + .5 * pulse);
    });
    SE.onUpdate(SE);
    // the face: slides in, the lips seal round the rim and buzz (slowed), then it leaves
    const lipsVis = !end && t >= CUE.lipsIn[0] && t < CUE.lipsOut[1];
    FACEG.visible = lipsVis;
    if (lipsVis) {
      const gap = .0052 * buzzAmp(t) * Math.pow(Math.max(0, Math.sin(phaseBuzz(t))), .8);
      const slide = 130 * (1 - eo(seg(t, ...CUE.lipsIn))) + 160 * ei(seg(t, ...CUE.lipsOut));      // mm from contact
      FACEG.position.set(-SE.mpLen + .0015 - slide * .001, 0, 0);
      FACE.update(slide - 1.5, gap * 1000 / 2, 1 - ss(clamp(slide / 4)));
      setDye(FACE.mesh, t < CUE.lipsIn[1] ? -9 : lerp(-2, 0, eo(seg(t, CUE.lipsIn[1], CUE.lipsIn[1] + .7))), COL.energy);
      st.gap = gap;
    }
    const u = SE.mat.uniforms;
    if (!end && t >= CUE.buzz && t < 18.4) { const a = ringAmp(t); u.waveAmp.value = a * .7; u.waveN.value = BUZZN; u.wavePh.value = phaseBuzz(t); u.waveL.value = SE.L; u.waveS0.value = 0; }
    else if (!end) waves(SE, t, col); else u.waveAmp.value = 0;
    st.seCol = col;
  }

  // ── the ophicleide: lands; its keys turn violet; keys open for the demo and the Dies irae; the ending
  const opVis = (t >= CAM_CUTS[1] && t < CAM_CUTS[2]) || end;
  OP.group.visible = opVis;
  if (opVis) {
    if (!end) { const y = landY(t, CUE.opLand); OP.place(0, 0, y); shadowA(OP, y); } else { OP.place(END.op, END.z); shadowA(OP, 0); }
    const col = opColumn(t);
    setDye(OP.mpMesh, 99, COL.energy); setDye(OP.mesh, col, COL.trans);
    const kd = end ? 1 : seg(t, ...CUE.keysDye);
    const cn = opCur(t), sounding = !end && noteAt(t, 'OP');
    OP.holes.forEach((h, i) => {
      h.open = end ? (h.n === 1 ? 1 : 0) : keyOpen(h.n, t);
      const cur = sounding && h.n === cn;
      const ki = clamp(kd * 9 - i * .9);         // the keys take their colour one after another, bell end first
      for (const m of [h.rim, h.cover, ...h.pivot.children, h.grp.userData.post]) setDye(m, ki > .5 ? 99 : -1, cur ? COL.accent : COL.ctrl);
    });
    OP.onUpdate(OP);
    if (!end) waves(OP, t, col); else OP.mat.uniforms.waveAmp.value = 0;
    st.opCol = col;
  }

  // ── the bass tuba in F (1835): lands; its five valves; a valve adds its loop
  const tfVis = t >= CAM_CUTS[2] && t < CAM_CUTS[3];
  TF.group.visible = tfVis;
  if (tfVis) {
    const y = landY(t, CUE.tfLand); TF.place(0, 0, y); shadowA(TF, y);
    setDye(TF.mpMesh, 99, COL.energy); setDye(TF.mesh, 99, COL.trans);
    const vd = seg(t, ...CUE.valvesDye);
    let add = 0;
    TF.valves.forEach((v, i) => {
      const on = tfPress(v.id, t);
      let lf = -1;
      const p = CUE.press.find(q => q.v === v.id && t >= q.t - .05 && t < q.up + .15);
      if (p && on > .02) lf = (v.Lloop + .01) * eo(seg(t, p.t, p.t + .35));
      valveLook(TF, v, on, lf);
      const ki = clamp(vd * 5 - i * .8);
      if (ki < .5) for (const m of [v.casing, v.piston, v.stem, v.btn]) setDye(m, -1, COL.ctrl);
      if (ki < .5) v.loop.material.uniforms.colA.value.copy(COL.neutral);
      add += v.real * (p ? eo(seg(t, p.t, p.t + .35)) * (1 - ss(seg(t, p.up, p.up + .2))) : 0);
    });
    TF.onUpdate(TF);
    waves(TF, t);
    st.tfAdd = add;
  }

  // ── today's tuba in B♭: lands; the pedal; the run down the bottom octave; the ending
  const tbVis = t >= CAM_CUTS[3];
  TB.group.visible = tbVis;
  if (tbVis) {
    if (!end) { const y = landY(t, CUE.tbLand); TB.place(0, 0, y); shadowA(TB, y); } else { TB.place(END.tb, END.z); shadowA(TB, 0); }
    setDye(TB.mpMesh, 99, COL.energy); setDye(TB.mesh, 99, COL.trans);
    for (const v of TB.valves) {
      const on = end ? 0 : tbPress(v.id, t);
      let lf = -1;
      if (on > .02) {
        const o = CUE.runNotes.find(q => q.valves.includes(v.id) && t >= q.t - .1 && t < q.t + q.d + .1);
        lf = o ? (v.Lloop + .01) * eo(seg(t, o.t - .06, o.t + .2)) : (v.Lloop + .01) * eo(seg(t, CUE.v4, CUE.v4 + .3));
      }
      valveLook(TB, v, on, lf);
    }
    TB.onUpdate(TB);
    if (!end) waves(TB, t); else TB.mat.uniforms.waveAmp.value = 0;
  }
  ROOM_B.visible = t >= CAM_CUTS[0] && t < CAM_CUTS[1];
  ROOM_D.visible = t >= CAM_CUTS[3];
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
function line(pts, col, w = 1.4, alpha = 1, dash = null) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash);
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
}
function rect(x, y, w, h, fill, alpha = 1, stroke = null, dash = null, sw = 1.2) {
  g.save(); g.globalAlpha = alpha;
  if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = sw; if (dash) g.setLineDash(dash); g.strokeRect(x, y, w, h); }
  g.restore();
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

// ── the ruler: the air column as a length, 0 to 11 metres. One row per instrument; in shot 5 a staircase of rows, one per
// note from B♭1 (rung 2, open) down through the bottom octave, and the pedal (rung 1) under them.
const RP = { x0: 1196, ppm: 52, yR: 214, y0: 262, dy: 36, bh: 13 };
const RULER = [14.5, 15.5], BARIN = 15.7;                   // the ruler draws in once the print has peeled off (B)
// the instrument in play on row 0: its tube length, where the column ends, the loop a valve adds, the holes or keys (ticks)
function rowState(t, st) {
  let L = SERP.L, col = SERP.L, add = 0, ticks = [], curTick = -1, ins = 'SE';
  if (t >= CAM_CUTS[1]) { ins = 'OP'; L = lerp(SERP.L, OPH.L, ss(seg(t, ...CUE.opLand))); col = st.opCol ?? L; }
  else col = st.seCol ?? L;
  if (t < CAM_CUTS[1]) { ticks = SERP.at; curTick = serpCur(t); }
  else if (t < CAM_CUTS[2]) { ticks = OPH.keys.map(keyS); curTick = noteAt(t, 'OP') ? opCur(t) - 1 : -1; }
  if (t >= CAM_CUTS[2]) { ins = 'TF'; L = lerp(OPH.L, TUBF.L, eio(seg(t, CAM_CUTS[2], CAM_CUTS[2] + .9))); col = L; add = st.tfAdd || 0; ticks = []; }
  if (t >= CAM_CUTS[3]) { ins = 'TB'; L = lerp(TUBF.L, TUBA.L, eio(seg(t, CUE.tbLand[0] + .3, CUE.tbLand[1] + .5))); col = L; add = 0; }
  return { ins, L, col, add, ticks, curTick };
}
const mx = m => RP.x0 + m * RP.ppm;
const rowY = k => k < 12 ? RP.y0 + k * RP.dy : RP.y0 + 12 * RP.dy + 18;
function ruler(t, st) {
  if (t < RULER[0] || t > CUE.end + .1) return;
  const a = 1 - ss(seg(t, CUE.end - .5, CUE.end)), dr = t >= CAM_CUTS[3] ? 1 : eio(seg(t, ...RULER));
  txt('ru.h', 'AIR COLUMN · METRES', RP.x0, RP.yR - 56, F.small, PAL.grey, { alpha: a * (t >= CAM_CUTS[3] ? 1 : ss(seg(t, RULER[0] + .4, RULER[0] + .8))), ls: 1.8 });
  line([[RP.x0, RP.yR], [RP.x0 + 11 * RP.ppm * dr, RP.yR]], PAL.ink, 1.3, a);
  for (let m = 0; m <= 11; m++) {
    if (m / 11 > dr + 1e-6) break;
    line([[mx(m), RP.yR], [mx(m), RP.yR - 7]], PAL.ink, 1.2, a * .9);
    if (m < 11) line([[mx(m + .5), RP.yR], [mx(m + .5), RP.yR - 4]], PAL.grey, 1, a * .7);
    txt('ru.n' + m, String(m), mx(m), RP.yR - 14, F.tiny, PAL.grey, { align: 'center', alpha: a });
  }
  if (t < BARIN) return;
  // row 0: the instrument in play
  const y = rowY(0), k = t >= CAM_CUTS[3] ? 1 : ss(seg(t, BARIN, BARIN + .5));
  const { ins, L, col, add, ticks, curTick } = rowState(t, st);
  const wb = (mx(L) - RP.x0) * k;
  // the tube beyond an open hole: neutral (no air); the column: green; a mouthpiece tick: energy
  rect(RP.x0, y - RP.bh / 2, wb, RP.bh, PAL.neutral, a);
  rect(RP.x0, y - RP.bh / 2, (mx(col) - RP.x0) * k, RP.bh, PAL.trans, a);
  if (add > .002) rect(mx(L), y - RP.bh / 2, add * RP.ppm, RP.bh, PAL.ctrl, a);
  rect(RP.x0, y - RP.bh / 2, 5, RP.bh, PAL.energy, a * k);
  rect(RP.x0, y - RP.bh / 2, wb + (add > .002 ? add * RP.ppm : 0), RP.bh, null, a * .7, PAL.ink, null, 1);
  ticks.forEach((s, i) => {
    const cur = i === curTick;
    line([[mx(s), y - RP.bh / 2 - 8], [mx(s), y - RP.bh / 2 - 1]], cur ? PAL.accent : PAL.ctrl, cur ? 2.4 : 1.6, a * k);
  });
  // the note sounding now, at the left; the length at the bar's end
  const o = noteAt(t, ins);
  if (o && !(ins === 'TB' && (t >= CUE.rows[0] || o.rung === 1))) {
    const fl = ss(seg(t, o.t, o.t + .04)) * (1 - ss(seg(t, o.t + o.d, o.t + o.d + .08)));
    txt('ru.note', NOTE(o.m), RP.x0 - 16, y + 7, F.mono, PAL.accent, { align: 'right', alpha: a * fl, pass: true });
  }
  if (t < CUE.rows[0]) {
    const lenNow = col + add;
    txt('ru.len', lenNow.toFixed(2) + ' m', mx(Math.max(L, col) + add) + 12, y + 6, F.small, PAL.ink, { alpha: a * k, ls: 1, pass: true });
  }
  if (t >= CAM_CUTS[3]) staircase(t, a);
}
function staircase(t, a) {
  // rows 1 … 11 open as dashed outlines; the pedal row from its note
  const pk = ss(seg(t, CUE.pedal.t - .1, CUE.pedal.t + .3));
  if (t >= CUE.pedal.t - .1) {
    const y = rowY(12);
    rect(RP.x0, y - RP.bh / 2, (mx(TUBA.L) - RP.x0) * pk, RP.bh, PAL.trans, a);
    rect(RP.x0, y - RP.bh / 2, 5, RP.bh, PAL.energy, a * pk);
    rect(RP.x0, y - RP.bh / 2, (mx(TUBA.L) - RP.x0) * pk, RP.bh, null, a * .7, PAL.ink, null, 1);
    txt('st.pn', 'B♭0', RP.x0 - 16, y + 7, F.mono, PAL.ink, { align: 'right', alpha: a * pk });
    txt('st.pr', 'RUNG 1 · THE PEDAL', mx(TUBA.L) + 14, y + 6, F.small, PAL.ink, { alpha: a * pk, ls: 1.4 });
    const o = noteAt(t, 'TB');
    if (o && o.rung === 1) { const fl = ss(seg(t, o.t, o.t + .05)) * (1 - ss(seg(t, o.t + o.d, o.t + o.d + .1))); rect(RP.x0 - 3, y - RP.bh / 2 - 3, mx(TUBA.L) - RP.x0 + 6, RP.bh + 6, null, a * fl, PAL.accent, null, 2.2); }
  }
  if (t < CUE.rows[0]) return;
  const r0 = rowY(0);
  txt('st.r2', 'RUNG 2', mx(TUBA.L) + 14, r0 + 6, F.small, PAL.ink, { alpha: a * ss(seg(t, CUE.rows[0], CUE.rows[0] + .3)), ls: 1.4 });
  txt('st.n0', 'B♭1', RP.x0 - 16, r0 + 7, F.mono, PAL.ink, { align: 'right', alpha: a * ss(seg(t, CUE.rows[0], CUE.rows[0] + .3)) });
  const cur = noteAt(t, 'TB');
  for (let k = 1; k <= 11; k++) {
    const t0 = CUE.rows[0] + (k - 1) / 10 * (CUE.rows[1] - CUE.rows[0] - .3), rk = ss(seg(t, t0, t0 + .3));
    if (rk <= 0) continue;
    const y = rowY(k), len = rowLen(k), played = t >= rowPlayed(k), pk2 = ss(seg(t, rowPlayed(k), rowPlayed(k) + .15));
    const out = k >= 7 && t >= CUE.out && !played, fl = out ? .55 + .45 * Math.cos((t - CUE.out) * 6) : 1;
    // outline: the tube this note needs; filled once the note is played: the tuba (green) + the valves' loops (violet)
    rect(RP.x0, y - RP.bh / 2, (mx(len) - RP.x0) * rk, RP.bh, null, a * (out ? fl : .8), out ? PAL.accent : PAL.grey, [4, 4], out ? 1.6 : 1.1);
    if (played) {
      rect(RP.x0, y - RP.bh / 2, (mx(TUBA.L) - RP.x0) * pk2, RP.bh, PAL.trans, a);
      rect(mx(TUBA.L), y - RP.bh / 2, (len - TUBA.L) * RP.ppm * pk2, RP.bh, PAL.ctrl, a);
      rect(RP.x0, y - RP.bh / 2, 5, RP.bh, PAL.energy, a * pk2);
      rect(RP.x0, y - RP.bh / 2, mx(len) - RP.x0, RP.bh, null, a * .7 * pk2, PAL.ink, null, 1);
    }
    const isCur = cur && cur.k === k;
    txt('st.n' + k, NOTE(34 - k), RP.x0 - 16, y + 7, F.mono, isCur ? PAL.accent : played ? PAL.ink : PAL.grey, { align: 'right', alpha: a * rk, pass: true });
    if (played) txt('st.v' + k, ROWS[k].join('+'), RP.x0 - 84, y + 6, F.small, isCur ? PAL.accent : PAL.mid, { align: 'right', alpha: a * pk2, ls: 1, pass: true });
    if (isCur) rect(RP.x0 - 3, y - RP.bh / 2 - 3, mx(len) - RP.x0 + 6, RP.bh + 6, null, a, PAL.accent, null, 2.2);
  }
  if (cur && cur.k === 0) rect(RP.x0 - 3, r0 - RP.bh / 2 - 3, mx(TUBA.L) - RP.x0 + 6, RP.bh + 6, null, a, PAL.accent, null, 2.2);
  if (cur && cur.k === 0) txt('st.v0', 'open', RP.x0 - 84, r0 + 6, F.small, PAL.accent, { align: 'right', alpha: a, ls: 1, pass: true });
  // the lines under the staircase
  const yb = rowY(12) + 74;
  if (t < CUE.out) txt('st.oct', 'ONE OCTAVE · 12 STEPS DOWN', RP.x0 - 84, yb, F.small, PAL.grey, { alpha: a * ss(seg(t, CUE.rows[0] + .2, CUE.rows[0] + .6)) * (1 - ss(seg(t, CUE.out - .3, CUE.out))), ls: 1.8 });
  if (t >= CUE.out) txt('st.out', 'OUT OF REACH WITH THREE VALVES', RP.x0 - 84, yb, F.small, PAL.accent, { alpha: a * ss(seg(t, CUE.out, CUE.out + .3)) * (1 - ss(seg(t, CUE.pedal2, CUE.pedal2 + .3))), ls: 1.8 });
  if (t >= CUE.v4) txt('st.v4', 'FOURTH VALVE: +1.84 m', RP.x0 - 84, yb + 34, F.small, PAL.ink, { alpha: a * ss(seg(t, CUE.v4, CUE.v4 + .3)), ls: 1.8 });
}
// lips slowed tag
function lipTag(t) {
  if (t < CUE.buzz - .2 || t > 17.8) return;
  const a = ss(seg(t, CUE.buzz - .2, CUE.buzz + .2)) * (1 - ss(seg(t, 17.4, 17.8)));
  txt('slow', `LIPS AND AIR SLOWED ×1/${SLOW}`, 1236, 880, F.mono, PAL.ink, { alpha: a, ls: 1.5 });
}
function titleBlock(t) {
  if (t < CUE.title) return;
  const k = seg(t, CUE.title, CUE.title + 1.2), x = 112, yb = H - 134, w = 640;   // above the last subtitle
  const rows = [['TITLE', 'The Tuba', '600 28px Inter', PAL.ink], ['SHEET', '5 of the brass series · filling the bottom octave', '400 22px Inter', PAL.mid],
    ['SCALE', 'three basses to one scale', '400 22px Inter', PAL.mid], ['SYSTEMS', 'energy · transmission · control', '400 22px Inter', PAL.mid]];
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
// the ending: one caption under each bass
const ENDCAP = [
  [SE, 'Late 1500s', '2.2 m · six finger holes'],
  [OP, '1821', '2.5 m · keys over wide holes'],
  [TB, 'Today', '5.5 m · four valves'],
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
    const k = ss(seg(t, CUE.tags[i], CUE.tags[i] + .4)), b = scrBox(ins);
    txt('end.a' + i, a1, b.x0 + 10, b.y1 + 50, F.name, PAL.ink, { alpha: k });
    txt('end.b' + i, a2, b.x0 + 10, b.y1 + 80, F.line, PAL.mid, { alpha: k });
  });
}

function overlayCC(t, st) {
  fig(t, .3, 13.2, 'FIG. 1 · SERPENT, FRANCE, LATE 1500s');
  fig(t, 13.8, 27.2, 'FIG. 2 · LIPS, AIR AND SIX HOLES');
  fig(t, 27.8, 45.7, 'FIG. 3 · THE OPHICLEIDE, PARIS, 1821');
  fig(t, 46.3, 57.7, 'FIG. 4 · THE BASS TUBA, BERLIN, 1835');
  fig(t, 58.3, 80.2, 'FIG. 5 · THE BOTTOM OCTAVE');
  fig(t, 80.8, 85.6, 'FIG. 6 · THREE BASSES, ONE SCALE');

  // shot 1: the serpent
  if (t >= 2.4 && t < 13.4) {
    label('serp', t, 2.6, 7.4, ptW(SE, SE.L * .62, .02), [760, 170], 'Serpent', 'Auxerre, France · late 1500s', PAL.trans);
    label('six', t, 9.6, 13.0, ptW(SE, SE.holes[2].s, .03), [760, 830], 'Six finger holes', 'control', PAL.ctrl);
  }
  // shot 2: lips, air, holes
  if (t >= 13.8 && t < 18.4) label('lips', t, 14.0, 17.85, SE.world(-SE.mpLen - .003, -.013, 0), [820, 780], 'Lips', 'energy: they buzz on the rim', PAL.energy);
  if (t >= 14.4 && t < 18.4) label('air', t, 14.6, 17.85, ptW(SE, .06, .012), [1290, 650], 'Air column', 'transmission: it rings', PAL.trans);
  lipTag(t);
  if (t >= 23.5 && t < 27.5) label('fing', t, 23.7, 27.2, ptW(SE, SE.holes[3].s, .03), [700, 830], 'Finger holes', 'small, spaced for the hands', PAL.ctrl);
  ruler(t, st);
  // shot 3: the ophicleide
  if (t >= 28.6 && t < 34.2) label('oph', t, 28.8, 33.8, ptW(OP, .9, .02), [140, 540], 'Ophicleide', 'Halary, Paris, 1821', PAL.trans);
  if (t >= 33.8 && t < 39.2) label('keys', t, 34.0, 38.8, (() => { const h = OP.holes[3]; return ptW(OP, h.s, .04); })(), [760, 820], 'Keys', 'control: wide holes in the right places', PAL.ctrl);
  if (t >= CUE.berlioz && t < 46.0) {
    const k = ss(seg(t, CUE.berlioz, CUE.berlioz + .4)) * (1 - ss(seg(t, 45.4, 45.8)));
    txt('bz.k', 'SYMPHONIE FANTASTIQUE, 1830', 112, 770, F.small, PAL.grey, { alpha: k, ls: 2 });
    txt('bz.v', 'Berlioz', 112, 810, F.name, PAL.ink, { alpha: k });
    if (t >= CUE.chant[0].t - .2) txt('bz.d', 'DIES IRAE', 112, 850, F.small, PAL.accent, { alpha: k * ss(seg(t, CUE.chant[0].t - .2, CUE.chant[0].t + .1)), ls: 2 });
  }
  // shot 4: the bass tuba in F
  if (t >= 46.8 && t < 53.0) label('tf', t, 47.0, 52.6, ptW(TF, TF.L * .78, .02), [180, 230], 'Bass tuba in F', 'Wieprecht and Moritz, Berlin, 1835', PAL.trans);
  if (t >= 52.0 && t < 58.0) { const v = TF.valves[2], a = TF.at(v.s); label('tfv', t, 52.2, 57.6, TF.world(a.x, .1, a.z), [760, 830], 'Valves', 'control: each adds a loop of tube', TF.valves.some(q => q.press > .5) ? PAL.accent : PAL.ctrl); }
  // shot 5: today's tuba
  if (t >= 58.8 && t < 63.6) label('tb', t, 59.0, 63.2, ptW(TB, TB.L * .8, .03), [180, 230], 'Tuba in B♭', 'today · 5.5 m of tube', PAL.trans);
  if (t >= CUE.bore - .2 && t < 66.2) label('bore', t, CUE.bore, 65.8, ptW(TB, TB.L - .28, .0), [760, 860], 'Wide bore', '2 cm at the valves, 44 cm at the bell', PAL.trans);
  if (t >= CUE.v4 - .2 && t < 80.3) { const v = TB.valves[3], a = TB.at(v.s); label('v4', t, CUE.v4, 79.9, TB.world(a.x, a.y + .02, a.z + .085), [760, 860], 'Fourth valve', 'five steps down', v.press > .5 ? PAL.accent : PAL.ctrl); }
  // ending
  endCaps(t);
  titleBlock(t);
  subs(t);
}

// ───────────────────────── period overlays ─────────────────────────
// woodcut: the carved tablets are on the block (plates.js); here only the letterpress caption in the bottom margin
function wrap2(str, font, maxW) {
  g.save(); g.font = font; const W0 = g.measureText(str).width;
  if (W0 <= maxW) { g.restore(); return [str]; }
  const words = str.split(' '); let best = null;
  for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '), w = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || w < best.w) best = { w, l: [a, b] }; }
  g.restore(); return best.l;
}
function subsWoodcut(t) {
  if (NOSUBS || HIDE_SUBS) return;
  const font = '40px "IM Fell English"';
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) {
    const L = wrap2(s.text, font, 1760);
    L.forEach((l, i) => txt('sub.' + s.id + (L.length > 1 ? '.' + i : ''), l, 960, 1000 + (i - (L.length - 1) / 2) * 46, font, PL.WOOD.ink, { align: 'center', pass: true }));
  }
}
// engraving: roman capitals cut glyph by glyph, italics, script written left to right; registered once fully cut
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
  if (p >= 1) TX.push({ id, text: str, x0, y0: y - size * .75, x1: x0 + w, y1: y + size * .25, pass });
  return w;
}
// subtitles on a deckled paper slip, bottom centre, in script, at most two lines
const SLIP = 46;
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
// the ruler, engraved on each sheet (it slides in with the sheet: ox): the column as a bar of fine lines, a valve's loop
// cross-hatched, the holes or keys as ticks, lengths as engraved figures
// (on the sheet the ruler sits lower than today's, clear of the plate's centred title block)
const EDY = 118;
function eRuler(t, st, ox) {
  const x0 = RP.x0 + ox, yR = RP.yR + EDY, X = m => x0 + m * RP.ppm, bh = RP.bh;
  etxt('er.h', 'AIR COLUMN · METRES', x0, yR - 50, t, -1, { size: 16, track: .22, dur: .01 });
  g.save(); g.strokeStyle = EPAL.ink; g.fillStyle = EPAL.ink; g.lineCap = 'round';
  g.lineWidth = 1.3; g.beginPath(); g.moveTo(X(0), yR); g.lineTo(X(11), yR); g.stroke();
  for (let m = 0; m <= 11; m++) {
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(m), yR); g.lineTo(X(m), yR - 8); g.stroke();
    if (m < 11) { g.lineWidth = .8; g.beginPath(); g.moveTo(X(m + .5), yR); g.lineTo(X(m + .5), yR - 4); g.stroke(); }
  }
  g.restore();
  for (let m = 0; m <= 11; m++) etxt('er.n' + m, String(m), X(m), yR - 14, t, -1, { size: 17, align: 'center', dur: .01, track: 0 });
  const y = rowY(0) + EDY, { ins, L, col, add, ticks, curTick } = rowState(t, st), yt = y - bh / 2;
  g.save(); g.strokeStyle = EPAL.ink; g.fillStyle = EPAL.ink;
  // the column: fine lines along the bar
  g.lineWidth = .8;
  for (let yy = yt + 2.2; yy < yt + bh - 1; yy += 2.6) { g.beginPath(); g.moveTo(X(0), yy); g.lineTo(X(col), yy); g.stroke(); }
  // the loop a valve adds: cross-hatched
  if (add > .002) {
    g.save(); g.beginPath(); g.rect(X(L), yt, add * RP.ppm, bh); g.clip(); g.lineWidth = .8;
    for (let x = X(L) - bh; x < X(L + add) + bh; x += 4) { g.beginPath(); g.moveTo(x, yt); g.lineTo(x + bh, yt + bh); g.stroke(); g.beginPath(); g.moveTo(x + bh, yt); g.lineTo(x, yt + bh); g.stroke(); }
    g.restore();
  }
  g.lineWidth = 1.1; g.strokeRect(X(0), yt, (L + add) * RP.ppm, bh);
  g.fillRect(X(0), yt, 4, bh);
  ticks.forEach((s, i) => {
    const cur = i === curTick;
    g.lineWidth = cur ? 2.4 : 1.1; g.beginPath(); g.moveTo(X(s), yt - (cur ? 12 : 8)); g.lineTo(X(s), yt - 1); g.stroke();
    if (cur) { g.beginPath(); g.arc(X(s), yt - 16, 3, 0, 7); g.fill(); }
  });
  g.restore();
  const o = noteAt(t, ins);
  if (o) etxt('er.note', NOTE(o.m), x0 - 16, y + 7, t, -1, { size: 22, italic: true, align: 'right', dur: .01, pass: true });
  etxt('er.len', (col + add).toFixed(2) + ' m', X(Math.max(L, col) + add) + 12, y + 6, t, -1, { size: 20, italic: true, dur: .01, pass: true });
}
// a label on the sheet: a leader from the part, capitals and an italic line
function eLabel(id, t, t0, anchor, to, cap, ital, ox) {
  if (t < t0) return;
  const a = scrV(anchor), b = [to[0] + ox, to[1]];
  elead([a[0] + ox, a[1]], b, ss(seg(t, t0, t0 + .4)));
  const w = etxt(id + '.c', cap, b[0] + 14, b[1] + 7, t, t0 + .35, { size: 20, track: .18 });
  etxt(id + '.i', ital, b[0] + 14, b[1] + 40, t, t0 + .6, { size: 23, italic: true });
}
// a cartouche: the plate cut back to clean paper inside a double rule, for words over a busy view
function cartouche(x0, y0, x1, y1, p = 1) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = p;
  g.drawImage(PL.cleanSheet(), x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = EPAL.ink; g.lineWidth = 1.8; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  g.lineWidth = .7; g.strokeRect(x0 + 6, y0 + 6, x1 - x0 - 12, y1 - y0 - 12);
  g.restore();
}
// a chant note's place on the bass staff (0 = the bottom line, G2)
const DIA = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const staffPos = m => (Math.floor(m / 12) - 1) * 7 + DIA[((m % 12) + 12) % 12] - (2 * 7 + 4);
function overlayEngraving(t, st, S) {
  const ox = STATE.sheetOff || 0, T0 = S.t0 + LAY + .1;
  eRuler(t, st, ox);
  const D = PL.DETAIL;
  if (S.id === 'C1') {
    etxt('c1.t', 'II · THE OPHICLEIDE', 960, 124, t, T0, { size: 32, align: 'center', track: .18 });
    etxt('c1.s', 'Halary, Paris, 1821', 960, 172, t, T0 + .55, { size: 40, align: 'center', script: true });
    etxt('c1.b', 'BREVET D’INVENTION', 960, 216, t, T0 + 1.3, { size: 16, align: 'center', track: .3 });
    etxt('c1.f', 'Fig. 2 · a key lifted off a wide hole', D[0] + 22, D[1] + 40, t, 29.5, { size: 22, italic: true });
    eLabel('c1.k', t, 33.0, (() => { const h = OP.holes[3]; return ptW(OP, h.s, .04); })(), [760, 820], 'KEYS', 'over wide holes', 0);
  }
  if (S.id === 'C2') {
    etxt('c2.t', 'III · SYMPHONIE FANTASTIQUE', 960, 124, t, T0, { size: 32, align: 'center', track: .18 });
    etxt('c2.s', 'Berlioz, Paris, 1830', 960, 172, t, T0 + .6, { size: 40, align: 'center', script: true });
    const M = PL.MUSIC, nx = i => M.x0 + 134 + i * 56 + ox;
    etxt('c2.m', 'Finale · Songe d’une nuit du sabbat', M.x1 + ox, PL.staffY(5) - 74, t, 39.6, { size: 22, italic: true, align: 'right' });
    etxt('c2.o', 'Ophicléide', M.x0 - 14 + ox, PL.staffY(3) + 8, t, 40.0, { size: 22, italic: true, align: 'right' });
    etxt('c2.d', 'DIES IRAE', nx(0) - 14, PL.staffY(5) - 34, t, 40.6, { size: 18, track: .28 });
    CUE.chant.forEach((o, i) => { if (t >= o.t - .06) PL.wholeNote(g, nx(i), staffPos(o.m), ss(seg(t, o.t - .06, o.t + .08))); });
    // the words underlaid, a syllable under each note, hyphens between the syllables of a word
    const SYL = ['Di', 'es', 'i', 'rae,', 'di', 'es', 'il', 'la'], tl = CUE.chant[0].t - .1;
    if (t >= tl) {
      SYL.forEach((w, i) => etxt('c2.l' + i, w, nx(i), M.y + 62, t, tl, { size: 24, italic: true, align: 'center', track: 0 }));
      const p = clamp((t - tl) / .4);
      g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = 1.2; g.globalAlpha = p;
      for (const i of [0, 2, 4, 6]) { const xm = (nx(i) + nx(i + 1)) / 2 + 2; g.beginPath(); g.moveTo(xm - 5, M.y + 55); g.lineTo(xm + 5, M.y + 55); g.stroke(); }
      g.restore();
    }
  }
  if (S.id === 'C3') {
    etxt('c3.t', 'IV · THE BASS TUBA IN F', 960, 124, t, T0, { size: 32, align: 'center', track: .18 });
    etxt('c3.s', 'Wieprecht and Moritz, Berlin, 1835', 960, 172, t, T0 + .55, { size: 40, align: 'center', script: true });
    etxt('c3.b', 'PATENT · 12 SEPTEMBER 1835', 960, 216, t, T0 + 2.2, { size: 16, align: 'center', track: .3 });
    etxt('c3.f', 'Fig. 2 · a valve pressed: the air takes its loop', D[0] + 22, D[1] + 40, t, 48.4, { size: 22, italic: true });
    const v = TF.valves[2], a = TF.at(v.s), R0 = scrV(TF.world(a.x, .05, a.z));
    roundelFrame(g, R0[0] + ox, R0[1], 128, { p: ss(seg(t, CUE.valvesDye[0], CUE.valvesDye[0] + .8)), w: 2.2 });
    eLabel('c3.v', t, 52.0, TF.world(a.x, .1, a.z), [760, 840], 'FIVE VALVES', 'each adds a loop of tube', 0);
  }
  subsEngraving(t);
}
// the woodcut proof peels off the block, upward from its lower edge, onto the present day
function peel(t, snap) {
  const k = eio(seg(t, PEEL[0], PEEL[1])), yF = H * (1 - k * 1.25), fh = Math.min(220, 60 + 400 * k);
  g.save(); g.beginPath(); g.rect(0, 0, W, Math.max(0, yF - fh)); g.clip(); g.drawImage(snap, 0, 0); g.restore();
  if (yF > -fh) {
    const y0 = Math.max(0, yF - fh), y1 = Math.max(0, yF);
    g.save(); g.shadowColor = 'rgba(20,14,8,.45)'; g.shadowBlur = 30; g.shadowOffsetY = 18;
    const gr = g.createLinearGradient(0, y0, 0, y1 + 1); gr.addColorStop(0, '#d9cfb9'); gr.addColorStop(.7, '#efe8d8'); gr.addColorStop(1, '#b9ad94');
    g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0 + 1); g.restore();
  }
}
// the last engraved sheet is lifted off the bed and drawn away to the left, onto the present day
function liftSheet(t, snap) {
  const k = eio(seg(t, LIFT[0], LIFT[1])), x = -W * 1.04 * k;
  g.save(); g.shadowColor = 'rgba(40,28,16,.35)'; g.shadowBlur = 24 + 30 * k; g.shadowOffsetX = 8; g.shadowOffsetY = 10 * k;
  g.drawImage(snap, x, 0); g.restore();
}
function overlay(t, st, S, tb = [], { snapA = null, lift = null } = {}) {
  g.clearRect(0, 0, W, H); TX = [];
  if (S.mode === 0) overlayCC(t, st);
  if (S.mode === 2) { tb.forEach(b => TX.push({ id: 'wc.' + b.text, ...b })); subsWoodcut(t); }
  if (S.mode === 1) overlayEngraving(t, st, S);
  if (snapA) peel(t, snapA);
  if (lift) liftSheet(t, lift);
}

// ───────────────────────── scenes: a period style per era (TREATMENT.md §0) ─────────────────────────
// mode: 0 colour-coded (today), 1 engraving, 2 woodcut
const SECS = [
  { id: 'A', t0: 0, t1: 13.5, mode: 2, plate: 'church' },
  { id: 'B', t0: 13.5, t1: 27.5, mode: 0 },
  { id: 'C1', t0: 27.5, t1: 37.9, mode: 1, plate: 'oph' },
  { id: 'C2', t0: 37.9, t1: 46.0, mode: 1, plate: 'music' },
  { id: 'C3', t0: 46.0, t1: 58.0, mode: 1, plate: 'berlin' },
  { id: 'D', t0: 58.0, t1: 999, mode: 0 },
];
const secAt = t => SECS.find(x => t >= x.t0 && t < x.t1) || SECS[SECS.length - 1];
const LD0 = SHARED.Ld.value.clone();
const [CA, ca] = PL.canvas(), [CB, cb] = PL.canvas(), [CS, cs] = PL.canvas();
const reset2d = x => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
const INS = [SE, OP, TF, TB];
const meshesOf = ins => ins.group.getObjectsByProperty('type', 'Mesh').filter(m => m.material.uniforms && m.material.uniforms.front);
// per-section shading of the models: shadows off in the prints; the engraver's wash only where the film asks for it (the
// ophicleide's column, which an open key shortens; the loop a pressed valve adds; the key or valve acting now)
function periodState(S, t) {
  if (S.mode) { ROOM_B.visible = ROOM_D.visible = false; }
  for (const ins of INS) ins.ribMesh.visible = S.mode === 0 && ins.group.visible;
  for (const ins of INS) for (const m of meshesOf(ins)) m.material.uniforms.pPlate.value = 1;
  if (S.mode === 1) {
    // washes only where the film needs them: the ophicleide's column and its keys (as they take their colour), the
    // Berlin valves' loops
    const keep = new Set([OP.mesh, ...OP.holes.flatMap(h => h.grp.getObjectsByProperty('type', 'Mesh')), ...TF.valves.map(v => v.loop)]);
    for (const ins of INS) for (const m of meshesOf(ins)) {
      const u = m.material.uniforms;
      if (keep.has(m) || u.colB.value.equals(COL.accent)) continue;
      u.front.value = -1e3; u.back.value = 0;
    }
  }
}
// the plates behind the models; returns the plate's carved words (for TEXTS)
function drawBackdrop(S, t) {
  for (const x of [ca, cb]) reset2d(x);
  cb.clearRect(0, 0, W, H);
  const u = t - S.t0;
  if (S.plate === 'church') { const tb = PL.drawChurch(ca, cb, u); return t >= CUE.bar ? tb.concat(PL.serpentTablet(ca, t - CUE.bar)) : tb; }
  if (S.plate === 'oph') return PL.drawPatentOph(ca, u);
  if (S.plate === 'music') return PL.drawMusic(ca, u);
  if (S.plate === 'berlin') return PL.drawPatentBerlin(ca, u);
  return [];
}
// each engraved plate is a new sheet laid on the bed: it slides in from the right over a frozen frame of what came before
const LAY = .55;
function layNewSheet(S, t, under) {
  if (!under) return 0;
  const k = eio((t - S.t0) / LAY), x = W * (1 - k);
  reset2d(cs); cs.clearRect(0, 0, W, H); cs.drawImage(CA, 0, 0);
  reset2d(ca); ca.drawImage(under, 0, 0);
  ca.save(); ca.shadowColor = 'rgba(40,28,16,.35)'; ca.shadowBlur = 24; ca.shadowOffsetX = -6; ca.drawImage(CS, x, 0); ca.restore();
  return x;
}
// the model is printed inside the plate: within the engraving's hairline border, or the woodcut's block
function plateClip(S, off = 0) {
  if (S.mode === 1) { const [x0, y0, x1, y1] = PL.SHEET.border; return [x0 + 9 + off, y0 + 9, x1 - 9 + off, y1 - 9]; }
  if (S.mode === 2) { const [x0, y0, x1, y1] = PL.WOOD.block; return [x0 + 12, y0 + 12, x1 - 12, y1 - 12]; }
  return null;
}
function renderPeriod(S, t, under = null) {
  const tb = drawBackdrop(S, t);
  const off = S.mode === 1 ? layNewSheet(S, t, under) : 0;
  STATE.sheetOff = off;
  if (!S.mode) { SHARED.pMode.value = 0; SHARED.Ld.value.copy(LD0); post.render(); return []; }
  // the engraver lights every plate from the picture's upper left, wherever the camera stands
  if (S.mode === 1) SHARED.Ld.value.set(-.55, .62, .56).normalize().applyQuaternion(camera.quaternion);
  else SHARED.Ld.value.copy(LD0);
  const pxm = pxPerM(camera, new THREE.Vector3(STATE.cam.x, STATE.cam.y, STATE.cam.z));
  setPeriod(S.mode, { sp: S.mode === 2 ? 7 : 4.2, pxm, rev: [9, 9, 9] });
  post.render({
    mode: S.mode, A: CA, B: CB, P: PL.paperCanvas(), Lw: SHARED.Ld.value, seed: 3 + SECS.indexOf(S), inkSeed: 5,
    halo: 8, wOut: S.mode === 2 ? 1.7 : 2.0, reg: [3, 2], mOff: [off, 0], clip: plateClip(S, off),
    plate: PL.WOOD.umber, ink: S.mode === 2 ? PL.WOOD.ink : EPAL.ink, paper: S.mode === 2 ? PL.WOOD.paper : EPAL.paper, wash: '#8fa9b8',
  });
  return tb;
}
// a frozen frame of another section (a proof that peels off; the frame a new sheet covers, or the sheet lifted off)
const SNAP = {};
function snapshot(key, tF) {
  if (SNAP[key]) return SNAP[key];
  const S = secAt(tF); sceneAt(tF); camAt(tF); periodState(S, tF); renderPeriod(S, tF);
  const [c, cg] = PL.canvas(); cg.drawImage(renderer.domElement, 0, 0, W, H);
  return SNAP[key] = c;
}
function snapshotFull(key, tF) {
  if (SNAP[key]) return SNAP[key];
  const S = secAt(tF), st = sceneAt(tF); camAt(tF); periodState(S, tF); const tb = renderPeriod(S, tF);
  HIDE_SUBS = true; overlay(tF, st, S, tb); HIDE_SUBS = false;
  const [c, cg] = PL.canvas(); cg.drawImage(renderer.domElement, 0, 0, W, H); cg.drawImage(g.canvas, 0, 0, W, H);
  return SNAP[key] = c;
}

// ───────────────────────── render ─────────────────────────
const PEEL = [13.5, 14.4], LIFT = [58.0, 58.55];
function renderAt(t) {
  const S = secAt(t);
  const snapA = t >= PEEL[0] && t < PEEL[1] ? snapshot('peel', PEEL[0] - .001) : null;
  const under = S.mode === 1 && t - S.t0 < LAY ? snapshotFull('lay.' + S.id, S.t0 - .001) : null;
  const lift = t >= LIFT[0] && t < LIFT[1] ? snapshotFull('lift', LIFT[0] - .001) : null;
  const st = sceneAt(t);
  camAt(t);
  periodState(S, t);
  const tb = renderPeriod(S, t, under);
  overlay(t, st, S, tb, { snapA, lift });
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
  // the woodcut: the block is carved (the church, then the serpent along its length), the title tablet cut; the colour
  // plate prints; the measure is cut on its own tablet
  at(0, 'carve', { d: 1.6 }); at(1.2, 'carve', { d: .5, soft: 1 });
  at(CUE.draw[0] + .1, 'carve', { d: CUE.draw[1] - CUE.draw[0] - .2, soft: 1 });
  at(CUE.dyeT[0], 'impress');
  at(CUE.bar - .3, 'carve', { d: .55, soft: 1 });
  SE.holes.forEach((h, i) => at(CUE.sixHoles + i * .12, 'tick', { soft: 1 }));
  // the proof peels off the block onto the present day
  at(PEEL[0], 'peel', { d: PEEL[1] - PEEL[0] });
  at(RULER[0], 'draw', { d: RULER[1] - RULER[0] }); at(BARIN, 'tick');
  // lips, holes
  at(CUE.lipsIn[0], 'slidein'); at(CUE.lipsIn[1], 'press');
  at(CUE.buzz, 'buzz', { t1: 17.4, f: [[CUE.buzz, BUZZN * SERP.f1]] });
  at(CUE.ring, 'air', { d: 1.1, soft: 1 });
  at(CUE.lipsOut[0], 'lift', { soft: 1 });
  at(CUT2, 'cut');
  CUE.scale.forEach((o, i) => { if (i > 0) at(o.t - .08, 'finger'); at(o.t, 'note', { inst: 'tuba', p: o.m, d: o.d, v: .62, g: 1.5, serpent: 1, i }); });
  at(CUE.closeAll[0], 'finger', { n: 6 });
  // the engravings: each plate a new sheet laid on the bed; titles cut with the burin, names written
  for (const S of SECS) if (S.mode === 1) at(S.t0, 'sheet', { d: LAY });
  const bur = (t0, str, script = false) => at(t0, 'burin', { d: script ? Math.max(.4, str.length * .045) : Math.max(.25, str.length * .03), script: script ? 1 : 0 });
  const T0 = S => S.t0 + LAY + .1, sec = id => SECS.find(x => x.id === id);
  bur(T0(sec('C1')), 'II · THE OPHICLEIDE'); bur(T0(sec('C1')) + .55, 'Halary, Paris, 1821', true);
  bur(T0(sec('C2')), 'III · SYMPHONIE FANTASTIQUE'); bur(T0(sec('C2')) + .6, 'Berlioz, Paris, 1830', true);
  bur(T0(sec('C3')), 'IV · THE BASS TUBA IN F'); bur(T0(sec('C3')) + .55, 'Wieprecht and Moritz, Berlin, 1835', true);
  CUE.chant.forEach(o => at(o.t - .06, 'burin', { d: .14 }));            // each chant note cut on the staff as it sounds
  at(CUE.valvesDye[0], 'burin', { d: .8 });                              // the roundel round the valves
  at(LIFT[0], 'sheet', { d: LIFT[1] - LIFT[0], lift: 1 });
  // the ophicleide
  at(CUE.opLand[0], 'descend'); at(CUE.opLand[1], 'land', { big: 1 });
  for (const o of NOTES) if (o.ins === 'OP') {
    if (o.k > 0) at(o.t - .1, 'key', { up: 0 });
    at(o.t, 'note', { inst: 'tuba', p: o.m, d: o.d, v: o.chant ? .7 : .62, g: o.chant ? 1.1 : 1.5, oph: 1 });
    if (o.k > 0) at(o.t + o.d, 'key', { up: 1 });
  }
  // the bass tuba in F
  at(CUE.tfLand[0], 'descend'); at(CUE.tfLand[1], 'land', { big: 1 });
  at(CUE.open.t, 'note', { inst: 'tuba', p: CUE.open.m, d: CUE.open.d, v: .72, g: 1.15 });
  at(CUE.silence[0], 'silence', { t1: CUE.silence[1] });
  for (const p of CUE.press) {
    at(p.t - .04, 'piston'); at(p.t + .02, 'air', { d: .5, soft: 1 }); at(p.up, 'piston', { up: 1 });
    at(p.t, 'note', { inst: 'tuba', p: p.m, d: p.d, v: .72, g: 1.25 });
  }
  // today's tuba
  at(CUE.tbLand[0], 'descend'); at(CUE.tbLand[1], 'land', { big: 1, heavy: 1 });
  at(CUE.bore, 'tick', { soft: 1 });
  at(CUE.pedalSil[0], 'silence', { t1: CUE.pedalSil[1] });
  at(CUE.pedal.t, 'note', { inst: 'tuba', p: CUE.pedal.m, d: CUE.pedal.d, v: .85, g: 2.3, pedal: 1 });
  at(CUE.rows[0], 'draw', { d: CUE.rows[1] - CUE.rows[0] });
  at(CUE.out, 'tick');
  at(CUE.v4 - .04, 'piston'); at(CUE.v4 + .4, 'piston', { up: 1 });
  for (const o of CUE.runNotes) {
    if (o.valves.length) at(o.t - .05, 'piston', { n: o.valves.length });
    at(o.t, 'note', { inst: o.rung === 1 ? 'tuba' : 'tuba_stac', p: o.m, d: o.d, v: o.rung === 1 ? .85 : .7, g: o.rung === 1 ? 2.3 : 1.8, pedal: o.rung === 1 ? 1 : 0 });
  }
  // ending
  at(CAM_CUTS[4], 'cut');
  CUE.tags.forEach(tt => at(tt, 'tick'));
  at(CUE.title, 'draw');
  at(88.0, 'note', { inst: 'tuba', p: 34, d: 1.9, v: .7, g: 1.3 });       // the final chord: the tuba under it
  for (const s of SUBS) ev.push({ t: s.t0, type: 'sub', id: s.id, t1: +s.t1.toFixed(3), vEnd: +s.vEnd.toFixed(3), text: s.text });
  ev.sort((a, b) => a.t - b.t);
  window.EV = ev;
}
await document.fonts.load('600 30px Inter'); await document.fonts.load('500 19px "Plex Mono"');
for (const f of ['30px "IM Fell English SC"', '40px "IM Fell English"', '500 32px "Bodoni Moda"', 'italic 500 22px "Bodoni Moda"', '40px "Pinyon Script"', '40px "Noto Music"']) await document.fonts.load(f);
await document.fonts.ready;
// Plate I: the church floor laid out from the woodcut's camera: the wall stands just beyond the serpent's far end, and the
// joints between the flagstones are a 0.5 m grid on the serpent's floor
{
  sceneAt(6); camAt(6);
  const y = SE.yGround, P = (x, z) => scr(x, y, z), top = scrBox(SE).y0;
  let z0 = -3, z1 = 0;                                     // the floor line whose screen height is 34 px above the serpent
  for (let i = 0; i < 40; i++) { const zm = (z0 + z1) / 2; if (P(0, zm)[1] < top - 34) z0 = zm; else z1 = zm; }
  const zb = z0, base = Math.round(P(0, zb)[1]);
  const box = [40, base, 1880, 918];
  const clip = (a, b) => {                                  // Liang–Barsky against the floor's rectangle
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - box[0]], [dx, box[2] - a[0]], [-dy, a[1] - box[1]], [dy, box[3] - a[1]]]) {
      if (p === 0) { if (q < 0) return null; continue; }
      const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
    }
    return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
  };
  const J = [];
  for (let z = Math.ceil(zb / .5) * .5; z < 1.5; z += .5) { const c = clip(P(-6, z), P(6, z)); if (c) J.push(c); }
  for (let x = -6; x <= 6; x += .5) { const c = clip(P(x, zb), P(x, 1.5)); if (c) J.push(c); }
  PL.FLOOR.base = base; PL.FLOOR.joints = J;
}
window.READY = true;
