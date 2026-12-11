// The Tuba (90 s), fifth of the brass series. One timeline (timeline.js) drives picture, sound events and subtitles.
// A serpent of the late 1500s draws itself on: 2.2 m of wooden tube, bent so the fingers reach six holes. Lips buzz, the air
// column rings, its length sets the note, read on a ruler in metres: open a hole and the column ends near it, the note rises.
// The ophicleide (Paris, 1821) puts keys over wide holes; Berlioz gives it the Dies irae. The bass tuba (Berlin, 1835) adds
// tube with valves instead. Today's tuba, 5.5 m with a wide bore, sounds its lowest rung, the pedal; between the pedal and the
// next rung lies an octave, read as a staircase of tube lengths: three valves fill six of its steps, the fourth the rest.
// The serpent, the ophicleide and the tuba end to one scale.
import * as THREE from 'three';
import { makePost } from './post.js';
import { makeMat } from './mat.js';
import { ellipsoid } from './geo.js';
import { PAL, serpent, ophicleide, tubaB, tubaF, holeS, keyS, SERP, OPH, TUBA, TUBF } from './tubaset.js';
import { FULL, VO, CUE, SLOW, CAM_CUTS, ROWS } from './timeline.js';

THREE.ColorManagement.enabled = false;
const QS = new URLSearchParams(location.search);
const NOSUBS = QS.has('nosubs');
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
  [ // shot 1: the serpent draws itself on; slow orbit
    KR(0, 42, 14, 2.6, SEC, .34), KR(13.5, 38, 2, 2.5, SEC, .32),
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
    const lipsVis = !end && t >= CUE.lipsIn[0] && t < CUE.lipsOut[1];
    LIPU.visible = LIPL.visible = lipsVis;
    if (lipsVis) {
      const inK = eo(seg(t, ...CUE.lipsIn)), outK = ei(seg(t, ...CUE.lipsOut));
      const gap = .0065 * buzzAmp(t) * Math.pow(Math.max(0, Math.sin(phaseBuzz(t))), .8);
      const x = -SE.mpLen - .011 - .08 * (1 - inK) - .12 * outK;
      LIPU.position.set(x, .0122 + gap / 2, 0); LIPL.position.set(x, -.0122 - gap / 2, 0);
      const lf = lerp(-.02, .02, eo(seg(t, CUE.lipsIn[1], CUE.lipsIn[1] + .4)));
      setDye(LIPU, lf, COL.energy); setDye(LIPL, lf, COL.energy);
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
  if (NOSUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) txt('sub.' + s.id, s.text, 112, H - 64, F.sub, PAL.ink, { ls: -.2, pass: true });
}

// ── the ruler: the air column as a length, 0 to 11 metres. One row per instrument; in shot 5 a staircase of rows, one per
// note from B♭1 (rung 2, open) down through the bottom octave, and the pedal (rung 1) under them.
const RP = { x0: 1196, ppm: 52, yR: 214, y0: 262, dy: 36, bh: 13 };
const mx = m => RP.x0 + m * RP.ppm;
const rowY = k => k < 12 ? RP.y0 + k * RP.dy : RP.y0 + 12 * RP.dy + 18;
function ruler(t, st) {
  if (t < CUE.ruler[0] || t > CUE.end + .1) return;
  const a = 1 - ss(seg(t, CUE.end - .5, CUE.end)), dr = eio(seg(t, ...CUE.ruler));
  txt('ru.h', 'AIR COLUMN · METRES', RP.x0, RP.yR - 56, F.small, PAL.grey, { alpha: a * ss(seg(t, CUE.ruler[0] + .4, CUE.ruler[0] + .8)), ls: 1.8 });
  line([[RP.x0, RP.yR], [RP.x0 + 11 * RP.ppm * dr, RP.yR]], PAL.ink, 1.3, a);
  for (let m = 0; m <= 11; m++) {
    if (m / 11 > dr + 1e-6) break;
    line([[mx(m), RP.yR], [mx(m), RP.yR - 7]], PAL.ink, 1.2, a * .9);
    if (m < 11) line([[mx(m + .5), RP.yR], [mx(m + .5), RP.yR - 4]], PAL.grey, 1, a * .7);
    txt('ru.n' + m, String(m), mx(m), RP.yR - 14, F.tiny, PAL.grey, { align: 'center', alpha: a });
  }
  if (t < CUE.bar) return;
  // row 0: the instrument in play
  const y = rowY(0), k = ss(seg(t, CUE.bar, CUE.bar + .5));
  let L = SERP.L, col = SERP.L, add = 0, ticks = [], curTick = -1, ins = 'SE';
  if (t >= CAM_CUTS[1]) { ins = 'OP'; L = lerp(SERP.L, OPH.L, ss(seg(t, ...CUE.opLand))); col = st.opCol ?? L; }
  else col = st.seCol ?? L;
  if (t < CAM_CUTS[1]) { ticks = SERP.at; curTick = serpCur(t); }
  else if (t < CAM_CUTS[2]) { ticks = OPH.keys.map(keyS); curTick = noteAt(t, 'OP') ? opCur(t) - 1 : -1; }
  if (t >= CAM_CUTS[2]) { ins = 'TF'; L = lerp(OPH.L, TUBF.L, eio(seg(t, CAM_CUTS[2], CAM_CUTS[2] + .9))); col = L; add = st.tfAdd || 0; ticks = []; }
  if (t >= CAM_CUTS[3]) { ins = 'TB'; L = lerp(TUBF.L, TUBA.L, eio(seg(t, CUE.tbLand[0] + .3, CUE.tbLand[1] + .5))); col = L; add = 0; }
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

function overlay(t, st) {
  g.clearRect(0, 0, W, H); TX = [];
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
  if (t >= 13.8 && t < 18.4) label('lips', t, 14.0, 17.85, SE.world(-SE.mpLen - .011, .016, 0), [820, 780], 'Lips', 'energy: they buzz on the rim', PAL.energy);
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

// ───────────────────────── render ─────────────────────────
function renderAt(t) {
  const st = sceneAt(t);
  camAt(t);
  post.render();
  overlay(t, st);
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
  // the serpent
  at(CUE.draw[0], 'draw', { d: CUE.draw[1] - CUE.draw[0], long: 1 });
  at(CUE.dyeE, 'dye', { sys: 'energy' }); at(CUE.dyeT[0], 'dye', { sys: 'trans' }); at(CUE.dyeC[0], 'dye', { sys: 'ctrl' });
  at(CUE.ruler[0], 'draw', { d: CUE.ruler[1] - CUE.ruler[0] }); at(CUE.bar, 'tick');
  SE.holes.forEach((h, i) => at(CUE.sixHoles + i * .12, 'tick', { soft: 1 }));
  // lips, holes
  at(CAM_CUTS[0], 'cut');
  at(CUE.lipsIn[0], 'slidein'); at(CUE.lipsIn[1], 'press');
  at(CUE.buzz, 'buzz', { t1: 17.4, f: [[CUE.buzz, BUZZN * SERP.f1]] });
  at(CUE.ring, 'air', { d: 1.1, soft: 1 });
  at(CUE.lipsOut[0], 'lift', { soft: 1 });
  at(CUT2, 'cut');
  CUE.scale.forEach((o, i) => { if (i > 0) at(o.t - .08, 'finger'); at(o.t, 'note', { inst: 'tuba', p: o.m, d: o.d, v: .62, g: 1.5, serpent: 1, i }); });
  at(CUE.closeAll[0], 'finger', { n: 6 });
  // the ophicleide
  at(CAM_CUTS[1], 'cut');
  at(CUE.opLand[0], 'descend'); at(CUE.opLand[1], 'land', { big: 1 });
  OP.holes.forEach((h, i) => at(CUE.keysDye[0] + i * (CUE.keysDye[1] - CUE.keysDye[0]) / 9, 'tick', { soft: 1 }));
  for (const o of NOTES) if (o.ins === 'OP') {
    if (o.k > 0) at(o.t - .1, 'key', { up: 0 });
    at(o.t, 'note', { inst: 'tuba', p: o.m, d: o.d, v: o.chant ? .7 : .62, g: o.chant ? 1.1 : 1.5, oph: 1 });
    if (o.k > 0) at(o.t + o.d, 'key', { up: 1 });
  }
  at(CUE.berlioz, 'tick');
  // the bass tuba in F
  at(CAM_CUTS[2], 'cut');
  at(CUE.tfLand[0], 'descend'); at(CUE.tfLand[1], 'land', { big: 1 });
  TF.valves.forEach((v, i) => at(CUE.valvesDye[0] + i * .16, 'tick', { soft: 1 }));
  at(CUE.open.t, 'note', { inst: 'tuba', p: CUE.open.m, d: CUE.open.d, v: .72, g: 1.15 });
  at(CUE.silence[0], 'silence', { t1: CUE.silence[1] });
  for (const p of CUE.press) {
    at(p.t - .04, 'piston'); at(p.t + .02, 'air', { d: .5, soft: 1 }); at(p.up, 'piston', { up: 1 });
    at(p.t, 'note', { inst: 'tuba', p: p.m, d: p.d, v: .72, g: 1.25 });
  }
  // today's tuba
  at(CAM_CUTS[3], 'cut');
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
await document.fonts.ready;
window.READY = true;
