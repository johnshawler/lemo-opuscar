// The Trumpet (90 s), third of the brass series. One timeline (timeline.js) drives picture, sound events and subtitles.
// Tutankhamun's silver trumpet draws itself on; the lips buzz and the air rings on a ladder of notes, read on a keyboard strip:
// a short tube has three rungs in reach. Three answers to the gaps follow, each tested with the same D-major scale: a longer
// tube folded into a loop (gaps low, a scale at the top: the clarino), keys that open holes (every note, the keyed ones
// muffled), valves that add tube (seven ladders, no gaps). The three trumpets end side by side to one scale.
// Scenes (TREATMENT.md §0): the history is printed in the style of its era (an engraved antiquities plate, a woodcut, three
// engraved sheets); how it works is colour-coded, in a recording studio today, with the player's face at the mouthpiece.
import * as THREE from 'three';
import { makePost } from './post.js';
import { makeMat } from './mat.js';
import { ellipsoid } from './geo.js';
import { PAL, tut, natural, trumpet, TUT, NAT, TR, keyS, ladder } from './trumpets.js';
import { FULL, VO, CUE, SLOW, BEAT, CAM_CUTS } from './timeline.js';
import { SHARED } from './mat.js';
import { setPeriod, pxPerM } from './period.js';
import * as PL from './plates.js';
import { engraveText, writeScript, roundelFrame, leader as eLeader, measure as eMeasure, PAL as EPAL } from './eng/plate.js';
import { makeFace } from './face.js';
import { makeStudio } from './studio.js';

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

// ───────────────────────── renderer ─────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(C(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, .01, 40);
const post = makePost(renderer, scene, camera, W, H, PAL, 2);

// ───────────────────────── instruments ─────────────────────────
const TT = tut(), NT = natural({ keys: true }), TP = trumpet();
for (const i of [TT, NT, TP]) scene.add(i.group);
const Z = { tut: .26, nat: -.26, trp: -.10 };
const END = { x: -.44, tut: -.44, nat: -.18, trp: .12 };         // the ending: rims in line, three rows (overhead)
function shadowA(ins, y, a = 1) { ins.ribMesh.material.uniforms.a.value = .16 * a * (1 - clamp(y / .35)); }
// place by the rim: the mouthpiece's rim at world x = xr
function putRim(ins, xr, cz, y = 0) { ins.inner.position.set(-ins.bbox.x0, 0, -ins.bbox.cz); ins.group.position.set(xr, y, cz); }

// lips (energy), on the silver trumpet's mouth ring
const lipG = ellipsoid(.0075, .0068, .017, 32, 16);
const LIPU = new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .003 }));
const LIPL = new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .003 }));
TT.inner.add(LIPU, LIPL); LIPU.visible = LIPL.visible = false;
// the player's lower face (from The Brass Family), its lips sealed on the silver trumpet's rim; head upright
const FACE = makeFace(PAL, { rim: 1.05 });
const FACEG = new THREE.Group(); FACEG.add(FACE.group); FACE.group.visible = true; FACEG.visible = false; TT.inner.add(FACEG);
const ALL = [TT, NT, TP];
const STUDIO = makeStudio(PAL); scene.add(STUDIO);             // the recording studio today (colour-coded parts only)

const setDye = (m, front, colB, back = 0) => { const u = m.material.uniforms; u.front.value = front; if (colB) u.colB.value.copy(colB); u.back.value = back; };
function dyeBands(ins, f) { for (const b of ins.bands || (ins.band ? [ins.band] : [])) setDye(b, f, COL.trans); }

// ───────────────────────── the ladders (MIDI, fractional) ─────────────────────────
const LAD_TUT = ladder(TUT.f1, 1, 4);                 // E♭4, E♭5, B♭5 in reach; E♭6 above
const LAD_NAT = ladder(NAT.f1, 2, 21);                // D3 … ; rungs 4–16 in reach
const LAD_TR = ladder(TR.f1, 2, 13);                  // B♭3 … ; rungs 2–10 in reach
const REACH = [58, 86];                               // B♭3 … D6: the lips' reach, roughly (trained player, trumpet mouthpiece)
const inReach = m => m >= REACH[0] - .3 && m <= REACH[1] + .3;

// ───────────────────────── test scales: which note sounds now ─────────────────────────
const TESTS = [
  { id: 'low', notes: CUE.low, d: .55, hold: 2.3 }, { id: 'high', notes: CUE.high, d: .55 },
  { id: 'keyed', notes: CUE.keyed, d: .55 }, { id: 'modern', notes: CUE.modern.slice(0, 8), d: .27 },
];
const ALLNOTES = [...CUE.low, ...CUE.high, ...CUE.keyed, ...CUE.modern].map(o => ({ d: .55, ...o }));
const noteAt = t => { for (const o of ALLNOTES) if (o.play !== 'gap' && t >= o.t && t < o.t + o.d) return o; return null; };

// keys: which are open at t (the demonstration of key 1, then the keyed notes)
function keyOpen(k, t) {
  let o = 0;
  if (k === 1) o = Math.max(o, ss(seg(t, CUE.keyOpen, CUE.keyOpen + .22)) * (1 - ss(seg(t, CUE.keyClose, CUE.keyClose + .2))));
  for (const n of CUE.keyed) if (n.play === 'key' && n.k === k) o = Math.max(o, ss(seg(t, n.t - .08, n.t)) * (1 - ss(seg(t, n.t + .5, n.t + .58))));
  return o;
}
// valves: which are down at t (shot 5 one at a time; shot 6 per note, fingers change at each onset)
function valvesAt(t) {
  const s = new Set();
  for (const p of CUE.presses) if (t >= p.t && t < p.up) s.add(p.v);
  if (t >= CUE.modern[0].t - .02 && t < 79.2) {
    let cur = null; for (const o of CUE.modern) if (t >= o.t - .02) cur = o;
    if (cur && t < cur.t + cur.d + .03) for (const v of cur.v) s.add(v);
  }
  return s;
}
const semisOf = set => [...set].reduce((a, v) => a + TR.valves.find(x => x.id === v).semi, 0);
// smoothed piston travel (0 up … 1 down): the average over the last 60 ms
const pistonDn = (v, t) => { let a = 0; for (let i = 0; i < 6; i++) a += valvesAt(t - i * .012).has(v) ? 1 : 0; return a / 6; };

// ───────────────────────── acoustic clock (picture slowed ×1/SLOW) ─────────────────────────
const tutN = t => t < CUE.rungs[1] ? 1 : t < CUE.rungs[2] ? 2 : 3;
const DT = .002, NPH = Math.ceil(FULL / DT) + 2, PH = new Float64Array(NPH);
for (let i = 1; i < NPH; i++) PH[i] = PH[i - 1] + 2 * PI * (tutN(i * DT) * TUT.f1 / SLOW) * DT;
const phaseT = t => { const x = clamp(t / DT, 0, NPH - 2), i = Math.floor(x); return PH[i] + (PH[i + 1] - PH[i]) * (x - i); };
const buzzAmp = t => seg(t, CUE.buzz - .05, CUE.buzz + .25) * (1 - seg(t, CUE.lipsOut[0] - .1, CUE.lipsOut[0] + .3));
const ringAmp = t => ss(seg(t, CUE.ring - .2, CUE.ring + .5)) * (1 - ss(seg(t, CUE.lipsOut[0], CUE.lipsOut[1] + .4)));

// ───────────────────────── reference points ─────────────────────────
TT.place(0, Z.tut); TT.group.updateMatrixWorld(true);
const RIMT = TT.world(-TT.mpLen, 0, 0);
NT.update(1); NT.place(0, Z.nat); NT.group.updateMatrixWorld(true);
const KEY1 = (() => { const a = NT.at(keyS(1)); return NT.world(a.x, a.y, a.z); })();
const KEY3 = (() => { const a = NT.at(keyS(3)); return NT.world(a.x, a.y, a.z); })();
TP.place(0, Z.trp); TP.group.updateMatrixWorld(true);
const V2 = (() => { const p = TP.valveParts.find(p => p.v.id === 2); return TP.world(p.port.x, 0, p.port.z - .03); })();

// ───────────────────────── camera ─────────────────────────
const K = (t, el, az, d, x, y, z) => ({ t, el, az, d, x, y, z });
const CAMS = [
  [ // plate I: the silver trumpet as a measured figure, the plate engraving itself round it; a 2 % push
    K(0, 50, 2, 1.20, .02, 0, .40), K(9.6, 50, 2, 1.176, .02, 0, .40),
  ],
  [ // shot 2: close on the mouth end, then pull out to the whole trumpet over the strip
    K(9.6, 28, -34, .30, RIMT.x + .05, 0, RIMT.z + .01), K(12.6, 27, -30, .29, RIMT.x + .055, 0, RIMT.z + .01),
    K(15.2, 24, -8, 1.2, .16, 0, Z.tut + .16), K(21.6, 25, -3, 1.24, .17, 0, Z.tut + .16),
  ],
  [ // plate II (woodcut): wide on both tubes for the fold; locked
    K(21.6, 34, -4, 3.3, .05, 0, .02), K(26.4, 34, -4, 3.27, .05, 0, .02),
  ],
  [ // today: push in over the strip for the test scales
    K(26.4, 36, -2, 2.1, .1, 0, .07), K(29.0, 37, 0, 1.72, .12, 0, .09), K(38.6, 37.8, 4.7, 1.69, .12, 0, .09),
  ],
  [ // plate III: the natural trumpet as the figure, left; the music page right; locked
    K(38.6, 42, 0, 1.62, -.02, 0, -.07), K(42.6, 42, 0, 1.61, -.02, 0, -.07),
  ],
  [ // shot 4: the keys on the bell yard; push in to key 1
    K(42.6, 36, -14, 1.25, KEY3.x - .05, 0, KEY3.z + .05), K(46.6, 38, -10, 1.0, KEY3.x - .02, 0, KEY3.z + .04),
    K(48.6, 38, -8, .9, KEY1.x - .08, 0, KEY1.z + .02), K(52.2, 37, -8, .92, KEY1.x - .09, 0, KEY1.z + .03),
    K(57.6, 38, -10, .9, KEY3.x, 0, KEY3.z + .06),
  ],
  [ // shot 5: the modern trumpet lands; push in to the valves
    K(57.6, 30, 6, 1.3, .06, 0, Z.trp + .02), K(60.0, 33, -4, 1.0, V2.x + .1, 0, V2.z + .07),
    K(62.0, 36, -14, .80, V2.x + .075, 0, V2.z + .045), K(69.6, 37, -10, .78, V2.x + .075, 0, V2.z + .045),
  ],
  [ // shot 6: the whole trumpet, slow orbit, over the strip's seven rows
    K(69.6, 30, -16, 1.3, .14, 0, Z.trp + .13), K(79.2, 33, 10, 1.25, .14, 0, Z.trp + .13),
  ],
  [ // shot 7: overhead, the three trumpets to one scale; rise
    K(79.2, 72, 0, 3.0, -.16, 0, .06), K(85.2, 73, 0, 3.05, -.16, 0, .07), K(90.5, 74, 0, 3.1, -.16, 0, .08),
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
  let c = hermite(CAMS[si], t);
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
function waves(ins, t, sEnd) {      // the standing wave of the note sounding now (slowed), on the tube up to sEnd
  const o = noteAt(t), u = ins.mat.uniforms;
  if (!o || o.play === 'gap') { u.waveAmp.value = 0; return; }
  const a = ss(seg(t, o.t, o.t + .08)) * (1 - ss(seg(t, o.t + o.d - .06, o.t + o.d)));
  const n = o.n || Math.max(1, Math.round(hz(o.m) / TR.f1 * Math.pow(2, semisOf(valvesAt(t)) / 12)));
  u.waveAmp.value = .8 * a; u.waveN.value = n; u.waveL.value = sEnd ?? ins.L; u.waveS0.value = 0;
  u.wavePh.value = 2 * PI * hz(o.m) / SLOW * (t - o.t);
}
function sceneAt(t) {
  const st = { t };
  const end = t >= CUE.end;
  // ── Tutankhamun's trumpet: draws on, dyes, buzzes; steps aside for the fold; leaves; returns for the ending
  const tutVis = t < CUE.tutOff[1] || end;
  TT.group.visible = tutVis;
  if (tutVis) {
    TT.update(1);
    if (!end) { const y = .8 * ei(seg(t, ...CUE.tutOff)); TT.place(0, Z.tut, y); shadowA(TT, y, ss(seg(t, 2.2, 3.4))); }
    else { putRim(TT, END.x, END.tut); shadowA(TT, 0); }
    const dk = end ? 99 : t < CUE.draw[0] ? -1 : (TT.L + .03) * eio(seg(t, ...CUE.draw));
    TT.mat.uniforms.vis.value.set(-1, dk); TT.band.visible = dk > TT.L - .19; TT.mpMesh.visible = dk > 0;
    setDye(TT.mpMesh, end ? 99 : t < CUE.dyeE ? -1 : .03 * eo(seg(t, CUE.dyeE, CUE.dyeE + .4)), COL.energy);
    setDye(TT.mesh, end ? 99 : t < CUE.dyeT[0] ? -1 : (TT.L + .05) * seg(t, ...CUE.dyeT), COL.trans);
    dyeBands(TT, end || t >= CUE.dyeT[1] ? 99 : -1);
    // the face: slides in, the lips seal round the rim and buzz (slowed), then it leaves
    const lipsVis = t >= CUE.lipsIn[0] && t < CUE.lipsOut[1];
    FACEG.visible = lipsVis;
    if (lipsVis) {
      const gap = .0036 * buzzAmp(t) * Math.pow(Math.max(0, Math.sin(phaseT(t))), .8);
      const slide = 130 * (1 - eo(seg(t, ...CUE.lipsIn))) + 160 * ei(seg(t, ...CUE.lipsOut));      // mm from contact
      FACEG.position.set(-TT.mpLen + .0015 - slide * .001, 0, 0);
      FACE.update(slide - 1.5, gap * 1000 / 2, 1 - ss(clamp(slide / 4)));
      setDye(FACE.mesh, t < CUE.lipsIn[1] ? -9 : lerp(-2, 0, eo(seg(t, CUE.lipsIn[1], CUE.lipsIn[1] + .7))), COL.energy);
      // as the camera pulls out, the face falls away from the lips (skin cut back by its distance from the vermilion)
      FACE.mesh.material.uniforms.vis.value.set(-1e9, .6 + 40 * (1 - ss(seg(t, 13.2, 14.6))));
      st.gap = gap;
    }
    const u = TT.mat.uniforms, a = t < 22 ? ringAmp(t) : 0;
    u.waveAmp.value = a * .85; u.waveN.value = tutN(t); u.wavePh.value = phaseT(t); u.waveL.value = TT.L; u.waveS0.value = 0;
    st.ring = a;
  }

  // ── the natural trumpet: draws on straight, folds into its loop, dyes; grows keys; leaves; returns (keyless) for the ending
  const natVis = (t >= CUE.longDraw[0] && t < CUE.natOff[1]) || end;
  NT.group.visible = natVis;
  if (natVis) {
    const w = end ? 1 : eio(seg(t, ...CUE.fold));
    NT.update(w);
    if (!end) { const y = .8 * ei(seg(t, ...CUE.natOff)); NT.place(0, Z.nat, y); shadowA(NT, y, ss(seg(t, CUE.longDraw[1] - .4, CUE.longDraw[1] + .4))); }
    else { putRim(NT, END.x, END.nat); shadowA(NT, 0); }
    const dk = end ? 99 : (NT.L + .1) * eio(seg(t, ...CUE.longDraw)) - .05;
    NT.mat.uniforms.vis.value.set(-1, dk); NT.mpMesh.visible = dk > -.04;
    const dyeOn = end || t >= CUE.dyeNat[0];
    setDye(NT.mpMesh, end ? 99 : !dyeOn ? -1 : .1 * eo(seg(t, CUE.dyeNat[0], CUE.dyeNat[0] + .4)), COL.energy);
    // the tube's dye stops at the first open hole: the air leaves there
    let front = end ? 99 : !dyeOn ? -1 : (NT.L + .1) * seg(t, CUE.dyeNat[0] + .15, CUE.dyeNat[1]);
    let open1 = 0;
    for (const kk of NT.keys) {
      kk.open = keyOpen(kk.k, t);
      if (kk.open > 0) { front = Math.min(front, lerp(NT.L + .1, kk.s, ss(kk.open))); }
      if (kk.k === 1) open1 = kk.open;
    }
    setDye(NT.mesh, front, COL.trans);
    dyeBands(NT, end || t >= CUE.dyeNat[1] ? 99 : -1);
    // keys: land one per beat; control, the open one in the accent
    const keysVis = !end && t >= CUE.keysIn[0] - .45;
    NT.extras.visible = keysVis;
    NT.update(w);                          // re-run onUpdate so the pads follow their open state
    if (keysVis) NT.keys.forEach((kk, i) => {
      const tl = CUE.keysIn[i], k = ei(seg(t, tl - .45, tl));
      kk.grp.position.y += .14 * (1 - k); kk.grp.visible = t >= tl - .45;
      const lc = lerpC(COL.ctrl, COL.accent, clamp(kk.open * 1.5));
      for (const m of [kk.pad, kk.post, ...kk.pivot.children]) setDye(m, t >= tl ? 99 : -1, lc);
    });
    // the scale's notes ring in the tube (slowed), only up to the hole when a key is open
    if (!end && t >= 28 && t < 57.5) waves(NT, t, Math.min(NT.L, front)); else NT.mat.uniforms.waveAmp.value = 0;
    st.open1 = open1; st.front = front;
  }

  // ── the modern trumpet: lands, valves one at a time, then the scale at speed; ending
  const trVis = t >= CUE.trLand[0] - .1;
  TP.group.visible = trVis;
  if (trVis) {
    TP.update(1);
    if (!end) { const u = seg(t, ...CUE.trLand), y = .26 * (1 - u * u); TP.place(0, Z.trp, y); shadowA(TP, y); }
    else { putRim(TP, END.x, END.trp); shadowA(TP, 0); }
    setDye(TP.mpMesh, 99, COL.energy); setDye(TP.mesh, 99, COL.trans);
    const down = valvesAt(t);
    for (const p of TP.valveParts) {
      const id = p.v.id, dn = pistonDn(id, t);
      p.piston.position.y = -.018 * dn;
      const acc = down.has(id) ? 1 : 0;
      for (const m of [p.casing]) setDye(m, 99, COL.ctrl);
      for (const m of [p.piston, p.stem, p.btn]) setDye(m, 99, lerpC(COL.ctrl, COL.accent, acc));
      // the loop: violet; the air (green) runs through it while its valve is down
      const lu = p.loop.material.uniforms; lu.colA.value.copy(COL.ctrl);
      let lf = -1;
      if (acc) {
        const pr = CUE.presses.find(q => q.v === id && t >= q.t && t < q.up);
        let t0 = pr ? pr.air[0] : t, d = pr ? pr.air[1] - pr.air[0] : .2;
        if (!pr) { for (const o of CUE.modern) if (t >= o.t - .02 && o.v.includes(id)) { t0 = o.t; } else if (t >= o.t - .02) t0 = 1e9; d = .18; if (t0 > t) t0 = t - .2; }
        lf = (p.Lloop + .01) * eo(seg(t, t0, t0 + d));
      }
      setDye(p.loop, lf, COL.trans);
    }
    if (!end && t >= 69.6) waves(TP, t); else TP.mat.uniforms.waveAmp.value = 0;
    st.down = down;
  }
  scene.updateMatrixWorld(true);
  Object.assign(STATE, st);
  return st;
}

// ───────────────────────── overlay (2D) ─────────────────────────
const ov = document.getElementById('ov'), g = ov.getContext('2d');
let TX = [];
const F = {
  head: '650 64px Inter', big: '640 132px Inter', bigU: '400 92px Inter', name: '600 30px Inter', line: '400 18px Inter',
  sec: '600 22px Inter', mono: '500 19px "Plex Mono"', fig: '500 15px "Plex Mono"', sub: '450 34px Inter', small: '500 15px "Plex Mono"',
  val: '500 26px Inter', tiny: '500 13px "Plex Mono"', row: '500 11px "Plex Mono"',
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
function tw(s, font, ls = 0) { g.save(); g.font = font; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.restore(); return w; }
function dot(x, y, col, r = 9, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill();
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(37,40,45,.5)'; g.stroke(); g.restore();
}
function line(pts, col, w = 1.4, alpha = 1, dash = null) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash);
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
}
function rect(x, y, w, h, fill, stroke, alpha = 1, lw = 1) {
  g.save(); g.globalAlpha = alpha; if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeRect(x + .5, y + .5, w - 1, h - 1); } g.restore();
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
// a dimension along an instrument's local x (from xa to xb at local z), label beside the far end
function dimX(id, t, t0, t1, ins, xa, xb, z, lab, side = 1, pass = false) {
  if (t < t0 || t > t1 + .4) return;
  const k = eo(seg(t, t0, t0 + .45)), out = 1 - ss(seg(t, t1, t1 + .4));
  const A = scrV(ins.world(xa, 0, z)), B = scrV(ins.world(xb, 0, z)), Bx = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
  line([A, Bx], PAL.ink, 1.4, out);
  const tick = p => line([[p[0] - 5, p[1] + 8], [p[0] + 5, p[1] - 8]], PAL.ink, 1.6, out);
  tick(A); if (k > .99) tick(B);
  if (k > .99) txt(id, lab, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + side * 30 + 6, F.mono, PAL.ink, { align: 'center', alpha: out * ss(seg(t, t0 + .45, t0 + .75)), ls: 1, pass });
}

// subtitles
let SUBS = [];
function subs(t) {
  if (NOSUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) txt('sub.' + s.id, s.text, 112, H - 64, F.sub, PAL.ink, { ls: -.2, pass: true });
}

// ── the keyboard strip: D3 … G6; rungs of the ladder above the keys; the lips' reach; the test scale on the keys
const NN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const NOTE = m => NN[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const KB = { x0: 1162, y: 950, ww: 27, wh: 80, bw: 16, bh: 50, m0: 50, m1: 91 };      // right edge at 1837, clear of a long subtitle
const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
const WHITES = []; for (let m = KB.m0; m <= KB.m1; m++) if (!isBlack(m)) WHITES.push(m);
const KB_X1 = KB.x0 + WHITES.length * KB.ww;
const keyX = m => { m = clamp(m, KB.m0, KB.m1); return isBlack(m) ? KB.x0 + (WHITES.indexOf(m - 1) + 1) * KB.ww : KB.x0 + (WHITES.indexOf(m) + .5) * KB.ww; };
const mX = mf => { const a = Math.floor(mf), u = mf - a; return lerp(keyX(a), keyX(a + 1), u); };
const RY = KB.y - 13;                     // rung row 0 (y of the marker tip)
function rung(x, y, filled, col, alpha, r = 6) {
  g.save(); g.globalAlpha = alpha; g.beginPath(); g.moveTo(x, y); g.lineTo(x - r, y - r * 1.5); g.lineTo(x + r, y - r * 1.5); g.closePath();
  if (filled) { g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(37,40,45,.55)'; g.lineWidth = 1; g.stroke(); }
  else { g.strokeStyle = col === EPAL.ink ? col : PAL.grey; g.lineWidth = 1.2; g.stroke(); }
  g.restore();
}
// key fills from the test scales: { m: { col, alpha, mark } }
function testState(t, only = null) {
  const fills = {}, res = [];
  for (const T of TESTS) {
    if (only && T.id !== only) continue;
    const t0 = T.notes[0].t, t1 = T.notes[T.notes.length - 1].t + (T.hold ?? 2.5);
    if (t < t0 - .5 || t > t1 + .4) continue;
    const fade = 1 - ss(seg(t, t1, t1 + .4));
    let got = 0, heard = 0;
    T.notes.forEach((o, i) => {
      if (t < o.t) return;
      heard++; const flash = 1 - ss(seg(t, o.t, o.t + .35));
      if (o.play === 'gap') { fills[o.m] = { gap: 1, alpha: fade }; return; }
      got++;
      const base = o.play === 'key' ? lerpC(C(PAL.trans), C('#FFFFFF'), .55) : C(PAL.trans);
      fills[o.m] = { col: '#' + lerpC(base, COL.accent, flash * .9).getHexString(), alpha: fade, lip: o.play === 'lip', key: o.play === 'key' ? o.k : 0 };
    });
    res.push({ id: T.id, got, heard, n: T.notes.length, alpha: fade * ss(seg(t, t0 - .45, t0 - .2)), done: t >= T.notes[T.notes.length - 1].t + .3, notes: T.notes });
  }
  return { fills, res };
}
// the current ladder(s): [{ rungs, shift, row, label, ghost }]
function ladders(t) {
  if (t < CUE.lad2[0]) {
    const lit = LAD_TUT.map((r, i) => i < 3 ? (t >= CUE.rungs[i] ? 1 : 0) : (t >= CUE.reach ? 1 : 0));
    return { head: 'LADDER · n × 311 Hz, IDEALISED', sets: [{ rungs: LAD_TUT, shift: 0, row: 0, lit }] };
  }
  if (t < CUE.natOff[1]) {
    const k = ss(seg(t, CUE.lad2[0], CUE.lad2[1]));
    let shift = 0; if (t >= CUE.keyed[0].t - .1) for (const kk of NT.keys) shift = Math.max(shift, kk.k * clamp(kk.open * 1.2));
    if (t >= CUE.ladUp - .1 && t < CUE.keyClose + .3) shift = ss(seg(t, CUE.ladUp, CUE.ladUp + .35)) * (1 - ss(seg(t, CUE.keyClose, CUE.keyClose + .25)));
    const head = t >= CUE.keyed[0].t ? 'LADDER · KEYS OPEN AS NEEDED' : 'LADDER · n × 73.4 Hz';
    return { head, sets: [{ rungs: LAD_NAT, shift, row: 0, lit: LAD_NAT.map((r, i) => k * 1 > i / LAD_NAT.length ? 1 : 0), ghost: shift > .05 && t < CUE.keyClose + .2 }] };
  }
  // modern trumpet
  if (t < CUE.rows) {
    let shift = 0, head = 'LADDER · n × 116.5 Hz';
    for (const p of CUE.presses) {
      const on = ss(seg(t, p.shift, p.shift + .35)) * (1 - ss(seg(t, p.up, p.up + .25)));
      if (on > 0) shift = -TR.valves.find(v => v.id === p.v).semi * on;
    }
    return { head, sets: [{ rungs: LAD_TR, shift, row: 0, lit: LAD_TR.map(() => 1), ghost: shift < -.05 }] };
  }
  const COMBO = ['open', '2', '1', '1+2', '2+3', '1+3', '1+2+3'];
  const sets = [];
  for (let r = 0; r < 7; r++) {
    const tr = CUE.rows + r * CUE.rowStep, k = eo(seg(t, tr, tr + .3));
    if (t < tr) break;
    sets.push({ rungs: LAD_TR, shift: -r * k, row: r * k, r, lit: LAD_TR.map(() => 1), name: COMBO[r], k });
  }
  const s = semisOf(valvesAt(t));
  return { head: 'THREE VALVES · SEVEN LADDERS', sets, cur: t >= CUE.modern[0].t - .02 ? s : -1 };
}
// the strip; E: the same strip engraved on the sheet (keys in hairline, the heard notes hatched, the muffled ones
// hatched open, words cut in Bodoni)
function hatchRect(x, y, w, h, sp, a, col = EPAL.ink, lw = 1.1) {
  if (a <= .01) return;
  g.save(); g.globalAlpha = a; g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
  for (let u = -h; u < w; u += sp) { g.moveTo(x + u, y + h); g.lineTo(x + u + h, y); }
  g.stroke(); g.restore();
}
function strip(t, E = false) {
  if (t < CUE.strip[0] || t > CUE.end + .1) return;
  const a = E ? 1 : ss(seg(t, CUE.strip[0], CUE.strip[0] + .5)) * (1 - ss(seg(t, CUE.end - .5, CUE.end)));
  const draw = E ? 1 : eo(seg(t, CUE.strip[0], CUE.strip[1]));
  const { fills, res } = testState(t, E ? 'keyed' : null);
  const xR = KB.x0 + (KB_X1 - KB.x0) * draw;
  const INK = EPAL.ink, PAP = EPAL.paper;
  const T = (id, s, x, y, font, col, o = {}) => E
    ? etxt(id, s, x, y, t, -1, { size: o.size || 16, align: o.align || 'left', track: o.track ?? .12, italic: !!o.italic, dur: .01, pass: o.pass })
    : txt(id, s, x, y, font, col, o);
  // white keys, then black
  for (const m of WHITES) {
    const x = KB.x0 + WHITES.indexOf(m) * KB.ww; if (x > xR) break;
    const f = fills[m];
    if (E) {
      g.save(); g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(x + .5, KB.y + .5, KB.ww - 1, KB.wh - 1); g.restore();
      if (f && f.col) hatchRect(x + 3, KB.y + KB.bh + 4, KB.ww - 6, KB.wh - KB.bh - 8, f.key ? 6 : 2.6, f.alpha);
    } else {
      rect(x, KB.y, KB.ww, KB.wh, '#FBFAF6', 'rgba(37,40,45,.45)', a, 1);
      if (f && f.col) rect(x + 3, KB.y + KB.bh + 4, KB.ww - 6, KB.wh - KB.bh - 8, f.col, null, a * f.alpha);
    }
  }
  for (let m = KB.m0; m <= KB.m1; m++) {
    if (!isBlack(m)) continue; const x = keyX(m) - KB.bw / 2; if (x > xR) break;
    const f = fills[m];
    if (E) {
      rect(x, KB.y, KB.bw, KB.bh, INK, null, 1);
      if (f && f.col) { rect(x + 2, KB.y + 2, KB.bw - 4, KB.bh - 4, PAP, null, f.alpha); hatchRect(x + 2, KB.y + 2, KB.bw - 4, KB.bh - 4, f.key ? 6 : 2.6, f.alpha); }
    } else rect(x, KB.y, KB.bw, KB.bh, f && f.col ? f.col : '#3A3D42', 'rgba(37,40,45,.9)', a, 1);
  }
  // gaps: a cross on the key
  for (const [m, f] of Object.entries(fills)) {
    if (!f.gap) continue;
    const x = keyX(+m), y = isBlack(+m) ? KB.y + 26 : KB.y + KB.wh - 16, r = 7, col = isBlack(+m) ? (E ? PAP : '#FBFAF6') : (E ? INK : PAL.accent);
    line([[x - r, y - r], [x + r, y + r]], col, 2.4, a * f.alpha);
    line([[x - r, y + r], [x + r, y - r]], col, 2.4, a * f.alpha);
  }
  // C labels under the keys
  const ca = res.length ? 1 - Math.max(...res.map(r => r.alpha)) : 1;
  for (const m of [60, 72, 84]) if (keyX(m) < xR && a * ca > .5) T('kb.c' + m, NOTE(m), keyX(m), KB.y + KB.wh + 22, F.tiny, PAL.grey, { align: 'center', alpha: a * ca, pass: true, size: 15 });
  // the lips' reach
  if (t >= CUE.reach) {
    const k = E ? 1 : ss(seg(t, CUE.reach, CUE.reach + .4)), ya = KB.y - 112, xa = keyX(REACH[0]) - 6, xb = keyX(REACH[1]) + 6;
    line([[xa, ya + 8], [xa, ya], [lerp(xa, xb, k), ya]], E ? INK : PAL.ink, E ? 1 : 1.3, a * .8);
    if (k > .99) line([[xb, ya], [xb, ya + 8]], E ? INK : PAL.ink, E ? 1 : 1.3, a * .8);
    T('kb.reach', E ? 'within reach of the lips' : 'WITHIN REACH OF THE LIPS', xa, ya - 10, F.small, PAL.mid, { alpha: a * k, ls: 1.4, italic: true, size: 19 });
  }
  // ladder rungs
  const L = ladders(t);
  for (const S of L.sets) {
    const y = RY - S.row * 12.5;
    S.rungs.forEach((r, i) => {
      if (!S.lit[i]) return;
      const m = r.m + S.shift; if (m < KB.m0 - .4 || m > KB.m1 + .4) return;
      const inr = inReach(m), cur = L.cur !== undefined && L.cur >= 0 && Math.round(-S.shift) === L.cur;
      const al = a * (S.k ?? 1) * (L.cur !== undefined && L.cur >= 0 && !cur ? .45 : 1);
      if (S.ghost) rung(mX(r.m), y, false, E ? INK : PAL.grey, a * .55, 5);
      rung(mX(m), y, inr, E ? INK : cur ? PAL.accent : PAL.trans, al);
    });
    if (S.name) T('kb.row' + S.r, S.name, KB.x0 - 14, y - 1, F.row, PAL.mid, { align: 'right', alpha: a * (S.k ?? 1), ls: .8 });
  }
  // Tut: the three rungs' notes
  if (!E && t >= CUE.rungs[0] && t < CUE.lad2[0]) LAD_TUT.slice(0, 3).forEach((r, i) => {
    if (t < CUE.rungs[i]) return;
    txt('kb.tn' + i, NOTE(Math.round(r.m)), mX(r.m), RY - 20, F.tiny, PAL.ink, { align: 'center', alpha: a * ss(seg(t, CUE.rungs[i], CUE.rungs[i] + .3)) * (1 - ss(seg(t, 21.9, 22.3))) });
  });
  // the clarino bracket: rungs 8–16 of the natural trumpet
  if (!E && t >= CUE.high[0].t && t < 38.6) {
    const k = ss(seg(t, CUE.high[0].t, CUE.high[0].t + .5));
    const xa = mX(74) - 8, xb = mX(86) + 8, ya = KB.y - 64;
    line([[xa, ya + 8], [xa, ya], [xb, ya], [xb, ya + 8]], PAL.ink, 1.4, a * k);
    txt('kb.clar', 'CLARINO · RUNGS 8 TO 16', xa, ya - 10, F.small, PAL.ink, { alpha: a * k, ls: 1.4 });
  }
  // header (left) and test result (right)
  const hy = KB.y - 150;
  if (t >= CUE.strip[1] - .3) T('kb.h', E ? L.head.replace('LADDER · ', 'THE LADDER · ') : L.head, KB.x0, hy, F.small, PAL.grey, { alpha: a * ss(seg(t, CUE.strip[1] - .3, CUE.strip[1] + .1)), ls: 1.6, size: 17, track: .14 });
  for (const r of res) {
    const lab = r.done ? `${r.got} OF ${r.n} NOTES` : 'TEST SCALE · D MAJOR';
    if (!E || r.alpha > .5) T('kb.r.' + r.id + (r.done ? 'd' : ''), lab, KB_X1, hy, F.mono, r.done ? PAL.ink : PAL.mid, { align: 'right', alpha: a * r.alpha, ls: 1.4, size: r.done ? 22 : 17, track: .14 });
  }
  // the test scale: degree numbers under its keys
  for (const r of res) r.notes.forEach((o, i) => {
    const k = r.alpha;
    if (!E || k > .5) T(`kb.d.${r.id}.${i}`, String(i + 1), keyX(o.m), KB.y + KB.wh + 22, F.tiny, PAL.ink, { align: 'center', alpha: a * k, pass: true, size: 16, track: 0 });
    const f = fills[o.m];
    if (f && f.lip && !E) txt(`kb.lip.${i}`, '≈', keyX(o.m), KB.y + KB.wh - 7, F.mono, PAL.ink, { align: 'center', alpha: a * k * f.alpha, pass: true });
  });
}

// lips slowed tag
function lipTag(t) {
  if (t < CUE.buzz - .2 || t > CUE.lipsOut[0] + .3) return;
  const a = ss(seg(t, CUE.buzz - .2, CUE.buzz + .2)) * (1 - ss(seg(t, 14.0, 14.4)));
  txt('slow', `LIPS AND AIR SLOWED ×1/${SLOW}`, 1236, 880, F.mono, PAL.ink, { alpha: a, ls: 1.5 });
}
// the puff of air leaving the open hole
function puff(t) {
  if (t < CUE.puff[0] || t > CUE.puff[1]) return;
  const a = NT.at(keyS(1)), r0 = NT.boreFn(NT.L)(keyS(1)) + NT.wall;
  const p = scrV(NT.world(a.x, a.y + r0 + .004, a.z));
  for (let i = 0; i < 3; i++) {
    const u = seg(t, CUE.puff[0] + i * .22, CUE.puff[0] + i * .22 + .7); if (u <= 0 || u >= 1) continue;
    g.save(); g.globalAlpha = (1 - u) * .9; g.strokeStyle = PAL.trans; g.lineWidth = 3;
    g.beginPath(); g.arc(p[0] + 30 * u, p[1] - 80 * u, 10 + 40 * u, PI * 1.05, PI * 1.95); g.stroke(); g.restore();
  }
}
// valve readouts: one row per press, kept
const VROWS = [[2, '+8.8 cm', '1 semitone down'], [1, '+18.1 cm', '2 semitones down'], [3, '+28.0 cm', '3 semitones down']];
function valveRows(t) {
  if (t < CUE.presses[0].t || t > CUE.rows + .6) return;
  const a = 1 - ss(seg(t, CUE.rows + .1, CUE.rows + .6));
  CUE.presses.forEach((p, i) => {
    if (t < p.t) return;
    const k = ss(seg(t, p.t + .1, p.t + .45)), y = 616 + i * 50, cur = t < p.up;
    const [v, add, sem] = VROWS[i];
    txt('vr.v' + i, `VALVE ${v}`, 1112, y, F.mono, cur ? PAL.accent : PAL.mid, { alpha: a * k, ls: 1.4 });
    txt('vr.a' + i, add, 1272, y, F.val, PAL.ink, { alpha: a * k });
    txt('vr.s' + i, sem, 1420, y, F.line, PAL.mid, { alpha: a * k });
  });
}
function titleBlock(t) {
  if (t < CUE.title) return;
  const k = seg(t, CUE.title, CUE.title + 1.2), x = 112, yb = H - 134, w = 660;
  const rows = [['TITLE', 'The Trumpet', '600 28px Inter', PAL.ink], ['SHEET', '3 of the brass series · three answers to the gaps', '400 22px Inter', PAL.mid],
    ['SCALE', 'three trumpets to one scale', '400 22px Inter', PAL.mid], ['SYSTEMS', 'energy · transmission · control', '400 22px Inter', PAL.mid]];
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
// the ending: one caption per trumpet, right of its bell
const ENDCAP = [
  [TT, 'c. 1323 BC', '57.2 cm · about three notes'],
  [NT, '1700s', '2.08 m · a scale only at the top'],
  [TP, 'Today', '1.48 m · every note'],
];
function endCaps(t) {
  if (t < CUE.tags[0]) return;
  ENDCAP.forEach(([ins, a1, a2], i) => {
    const k = ss(seg(t, CUE.tags[i], CUE.tags[i] + .4));
    const x1 = ins.bbox.x1, p = scrV(ins.world(x1, 0, ins.bbox.cz));
    txt('end.a' + i, a1, p[0] + 40, p[1] - 2, F.name, PAL.ink, { alpha: k });
    txt('end.b' + i, a2, p[0] + 40, p[1] + 28, F.line, PAL.mid, { alpha: k });
  });
}

// today (colour-coded): the figures between the plates are numbered in their own series
function overlayCC(t, st) {
  fig(t, 10.4, 21.3, 'FIG. 1 · LIPS, AIR AND A LADDER OF NOTES');
  fig(t, 27.0, 38.4, 'FIG. 2 · A LONGER TUBE, FOLDED');
  fig(t, 62.6, 69.3, 'FIG. 3 · THE VALVE');
  fig(t, 69.8, 78.9, 'FIG. 4 · SEVEN LENGTHS, NO GAPS');
  fig(t, 79.4, 86.0, 'FIG. 5 · THREE TRUMPETS, ONE SCALE');
  // shot 2: lips, air, the strip
  if (t >= 10.2 && t < 14.8) label('lips', t, 10.3, 14.4, TT.world(-TT.mpLen - .006, .009, .0), [760, 760], 'Lips', 'energy: they buzz against the rim', PAL.energy);
  if (t >= 12.0 && t < 17.4) { const b = TT.at(.16); label('air', t, 12.2, 17.0, TT.world(b.x, .009, b.z), [1180, 250], 'Air column', 'transmission: rings only at certain pitches', PAL.trans); }
  lipTag(t);
  strip(t);
  // the folded trumpet, today
  if (t >= CUE.dyeNat[0] && t < 33.0) {
    const b = NT.at(NT.sBall);
    label('nat', t, CUE.dyeNat[0] + .2, 32.4, NT.world(b.x, .02, b.z), [640, 480], 'Natural trumpet in D', '2.08 m of tube · drawn after a Nuremberg trumpet, 1666', PAL.trans);
  }
  // the valves, today
  if (t >= 62.6 && t < 66.7) { const p = TP.valveParts.find(q => q.v.id === 2); label('loop', t, 62.7, 66.15, TP.world(p.loopTip.x, p.loopTip.y, p.loopTip.z), [460, 850], 'Valve slide', 'the detour: 8.8 cm more tube', PAL.trans); }
  valveRows(t);
  // shot 6: Périnet
  if (t >= 73.0 && t < 79.0) { const p = TP.valveParts[0]; label('perinet', t, 73.2, 78.6, TP.world(p.btnTop.x, p.btnTop.y, p.btnTop.z), [700, 200], 'Piston valves, as used today', 'François Périnet, Paris, 1838', PAL.ctrl); }
  // ending
  endCaps(t);
  titleBlock(t);
  subs(t);
}

// ───────────────────────── period overlays ─────────────────────────
// woodcut: subtitles as letterpress captions in the bottom margin
function subsWoodcut(t) {
  if (NOSUBS || HIDE_SUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) txt('sub.' + s.id, s.text, 960, 1002, '40px "IM Fell English"', PL.WOOD.ink, { align: 'center', pass: true });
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
// subtitles on a deckled paper slip, in script, at most two lines (bottom centre, or left of the strip)
const SLIP = 46;
function wrap2(str, font, maxW) {
  g.save(); g.font = font; const W0 = g.measureText(str).width;
  if (W0 <= maxW) { g.restore(); return [str]; }
  const words = str.split(' '); let best = null;
  for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '), w = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || w < best.w) best = { w, l: [a, b] }; }
  g.restore(); return best.l;
}
function subsEngraving(t, cx = 960, maxW = 1250) {
  if (NOSUBS || HIDE_SUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) {
    const font = `${SLIP}px "Pinyon Script"`, lines = wrap2(s.text, font, maxW);
    g.save(); g.font = font; const w = Math.max(...lines.map(l => g.measureText(l).width)); g.restore();
    const hh = lines.length * SLIP * 1.05 + 30, cy = 1000 - (lines.length - 1) * SLIP * .5, x0 = cx - w / 2 - 50, y0 = cy - hh / 2 - 8;
    g.save(); g.shadowColor = 'rgba(60,40,20,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
    g.fillStyle = '#f3ecda'; g.beginPath(); let first = true;
    for (let x = x0; x <= x0 + w + 100; x += 9) { const y = y0 + Math.sin(x * .37 + s.t0) * 1.6; first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; }
    for (let x = x0 + w + 100; x >= x0; x -= 9) g.lineTo(x, y0 + hh + Math.sin(x * .29 + 3 * s.t0) * 1.6);
    g.closePath(); g.fill(); g.restore();
    lines.forEach((l, i) => { writeScript(g, l, cx, cy + 12 + (i - (lines.length - 1) / 2) * SLIP * 1.05, { size: SLIP }); });
    TX.push({ id: 'sub.' + s.id, text: s.text, x0: x0 + 50, y0: y0 + 10, x1: x0 + 50 + w, y1: y0 + hh - 10, pass: true });
  }
}
const elead = (a, b, p = 1) => eLeader(g, a, b, { p, w: 1 });
function eline(pts, w = 1.1, a = 1) {
  g.save(); g.globalAlpha = a; g.strokeStyle = EPAL.ink; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
}
// plate I: a scale of centimetres along the trumpet's axis, below the figure; the trumpet's length above it
function cmScale(t, t0) {
  const k = eo(seg(t, t0, t0 + .7)); if (k <= 0) return;
  const P = c => scrV(TT.world(-TT.mpLen + c / 100, 0, .095));
  const A = P(0), Bp = P(60 * k), n = [A[1] - Bp[1], Bp[0] - A[0]], L = Math.hypot(...n), nx = n[0] / L * 7, ny = n[1] / L * 7;
  eline([A, Bp], 1.2); eline([[A[0] + nx, A[1] + ny], [Bp[0] + nx, Bp[1] + ny]], 1.2);
  g.save(); g.fillStyle = EPAL.ink;
  for (let c = 0; c < 60 * k - .01; c += 10) if ((c / 10) % 2 === 0) { const a = P(c), b = P(Math.min(c + 10, 60 * k)); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(b[0] + nx, b[1] + ny); g.lineTo(a[0] + nx, a[1] + ny); g.fill(); }
  g.restore();
  for (let c = 0; c <= 60 * k + .01; c += 10) { const a = P(c); eline([a, [a[0] + nx * 1.8, a[1] + ny * 1.8]], 1); }
  if (k >= 1) {
    for (let c = 0; c <= 60; c += 10) { const a = P(c); etxt('i.sc' + c, String(c), a[0], a[1] + 34, t, t0 + .7, { size: 17, align: 'center', dur: .01, pass: true }); }
    const m = P(30); etxt('i.scl', 'scale of centimetres', m[0], m[1] + 64, t, t0 + .8, { size: 19, italic: true, align: 'center' });
  }
}
function lengthLine(t, t0) {
  const k = eo(seg(t, t0, t0 + .45)); if (k <= 0) return;
  const z = -.062, A = scrV(TT.world(-TT.mpLen, 0, z)), B = scrV(TT.world(TT.L, 0, z));
  const Bx = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
  eline([A, Bx], 1);
  for (const P of [A, ...(k > .99 ? [B] : [])]) eline([[P[0], P[1] - 9], [P[0], P[1] + 9]], 1);
  if (k > .99) {
    const arrow = (P, d) => eline([[P[0] + d * 12, P[1] - 4], P, [P[0] + d * 12, P[1] + 4]], 1);
    arrow(A, 1); arrow(B, -1);
    const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 12];
    g.save(); g.drawImage(PL.cleanSheet(), m[0] - 90, m[1] - 30, 180, 40, m[0] - 90, m[1] - 30, 180, 40); g.restore();
    etxt('i.len', '57·2 centimetres', m[0], m[1], t, t0 + .45, { size: 24, italic: true, align: 'center' });
  }
}
// plate IV: the puff of air leaving the open hole, in short engraved curls
function puffE(t) {
  if (t < CUE.puff[0] || t > CUE.puff[1]) return;
  const a = NT.at(keyS(1)), r0 = NT.boreFn(NT.L)(keyS(1)) + NT.wall;
  const p = scrV(NT.world(a.x, a.y + r0 + .004, a.z));
  for (let i = 0; i < 3; i++) {
    const u = seg(t, CUE.puff[0] + i * .22, CUE.puff[0] + i * .22 + .7); if (u <= 0 || u >= 1) continue;
    g.save(); g.globalAlpha = 1 - u; g.strokeStyle = EPAL.ink; g.lineWidth = 1.3;
    for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(p[0] + 30 * u, p[1] - 80 * u, 10 + 40 * u - j * 5, PI * (1.08 + j * .05), PI * (1.9 - j * .04)); g.stroke(); }
    g.restore();
  }
}
function overlayEngraving(t, st, S) {
  if (S.id === 'A') {
    etxt('i.t', 'I · A TRUMPET OF SILVER', 960, 124, t, 1.4, { size: 32, align: 'center', track: .18 });
    etxt('i.s', 'from the tomb of Tutankhamun, Egypt, c. 1323 BC', 960, 176, t, 2.2, { size: 40, align: 'center', script: true });
    const M = scrV(TT.world(-TT.mpLen, 0, 0));
    etxt('i.f', 'Fig. 1.', M[0] - 20, M[1] - 44, t, 2.6, { size: 24, italic: true, align: 'center' });
    cmScale(t, 3.0);
    lengthLine(t, CUE.dim57);
    const [x0, , x1, y1] = PL.VALLEY.inset;
    etxt('i.v', 'the Valley of the Kings, Thebes, where it was found', (x0 + x1) / 2, y1 + 30, t, 2.4, { size: 21, italic: true, align: 'center' });
  }
  if (S.id === 'E1') {
    etxt('e1.t', 'III · THE CLARINO', 960, 124, t, 38.9, { size: 32, align: 'center', track: .18 });
    etxt('e1.s', 'trumpet music of the Baroque', 960, 176, t, 39.4, { size: 40, align: 'center', script: true });
    // the high test scale on the staff: each note engraved as it sounds
    const M = PL.MUSIC, steps = [6, 7, 8, 9, 10, 11, 12, 13];
    CUE.high.forEach((o, i) => { if (t >= o.t) PL.quarter(g, M.x0 + 230 + i * 82, steps[i], 1); });
    etxt('e1.c', 'the top of the ladder, rungs 8 to 16: a scale', M.x0, M.y + 66, t, 38.9, { size: 22, italic: true });
    // the names, cut at "Bach and Handel"
    etxt('e1.b', 'J. S. BACH', M.x0 + 120, 800, t, CUE.names, { size: 26, track: .16 });
    etxt('e1.bd', '1685–1750 · Leipzig', M.x0 + 120, 836, t, CUE.names + .3, { size: 22, italic: true });
    etxt('e1.h', 'G. F. HANDEL', M.x0 + 520, 800, t, CUE.names + .45, { size: 26, track: .16 });
    etxt('e1.hd', '1685–1759 · London', M.x0 + 520, 836, t, CUE.names + .75, { size: 22, italic: true });
  }
  if (S.id === 'E2') {
    etxt('e2.t', 'IV · THE KEYED TRUMPET', 960, 124, t, 42.9, { size: 32, align: 'center', track: .18 });
    etxt('e2.s', 'Haydn’s concerto, for Anton Weidinger, Vienna, 1796', 960, 176, t, 43.4, { size: 40, align: 'center', script: true });
    // key 1: a roundel round it, a leader to its legend
    const kk = NT.keys[0], a = NT.at(kk.s), r = NT.boreFn(NT.L)(kk.s) + NT.wall, K1 = scrV(NT.world(a.x + .004, a.y + r + .004, a.z));
    // the key's legend on the clear paper below the trumpet; the roundel once the camera has come to the key
    if (t >= 45.6 && t < CUE.keyClose + .2) {
      const rr = t >= 48.2 ? 96 : 0, LG = [760, 690], dx = LG[0] - K1[0], dy = LG[1] - K1[1], d = Math.hypot(dx, dy);
      if (rr) roundelFrame(g, K1[0], K1[1], rr, { p: ss(seg(t, 48.2, 48.9)), w: 2.0 });
      elead([K1[0] + dx / d * (rr ? rr + 2 : 6), K1[1] + dy / d * (rr ? rr + 2 : 6)], [LG[0] + 40, LG[1] - 32], ss(seg(t, 45.6, 46.0)));
      etxt('e2.k', 'THE KEY', LG[0], LG[1], t, 45.9, { size: 22, track: .18 });
      const open = st.open1 > .5;
      etxt(open ? 'e2.ko' : 'e2.kc', open ? 'open: the air leaves by the hole' : 'covers a hole in the tube', LG[0], LG[1] + 34, t, open ? CUE.keyOpen + .2 : 46.2, { size: 24, italic: true });
    }
    puffE(t);
    if (t >= CUE.shorter && t < CUE.keyClose + .2) {
      const X = 130, w = etxt('e2.n', '11.7', X, 770, t, CUE.shorter, { size: 96, weight: 600, track: 0, dur: .3 });
      etxt('e2.u', 'cm', X + w + 12, 770, t, CUE.shorter + .3, { size: 58, italic: true, dur: .1 });
      etxt('e2.us', 'of air column out of play', X + 4, 812, t, CUE.shorter + .4, { size: 26, italic: true });
    }
    { const n0 = TX.length, dx = -56, dy = -44;              // the strip sits inside the plate's border
      g.save(); g.translate(dx, dy); strip(t, true); g.restore();
      for (let i = n0; i < TX.length; i++) TX[i] = { ...TX[i], x0: TX[i].x0 + dx, x1: TX[i].x1 + dx, y0: TX[i].y0 + dy, y1: TX[i].y1 + dy }; }
  }
  if (S.id === 'E3') {
    etxt('e3.t', 'V · THE VALVE', 960, 124, t, 58.0, { size: 32, align: 'center', track: .18 });
    etxt('e3.s', 'patented by Stölzel and Blühmel, Prussia, 1818', 960, 176, t, 58.6, { size: 40, align: 'center', script: true });
    // the patent figure: each valve numbered, the legend beside
    const BT = TP.valveParts.map(p => scrV(TP.world(p.btnTop.x, p.btnTop.y, p.btnTop.z)));
    const bx = BT.reduce((s, b) => s + b[0], 0) / BT.length;
    TP.valveParts.forEach((p, i) => {
      const t0 = 59.3 + i * .25; if (t < t0) return;
      const rank = BT.filter(b => b[0] < BT[i][0]).length;           // the numbers fanned out above the valves, in screen order
      const B0 = BT[i], E0 = [bx - 110 + rank * 110, 300];
      elead(B0, E0, ss(seg(t, t0, t0 + .35)));
      etxt('e3.n' + i, String(p.v.id), E0[0], E0[1] - 10, t, t0 + .3, { size: 30, italic: true, align: 'center', dur: .1 });
    });
    if (t >= 60.3) { etxt('e3.l', 'VALVES 1 · 2 · 3', 1240, 830, t, 60.3, { size: 22, track: .18 }); etxt('e3.l2', 'each opens a loop of extra tube', 1240, 866, t, 60.7, { size: 24, italic: true }); }
  }
}
// the print peels off its bed, upward from the lower edge, onto the present day
function peel(t, snap, P) {
  const k = eio(seg(t, P[0], P[1])), yF = H * (1 - k * 1.25), fh = Math.min(220, 60 + 400 * k);
  g.save(); g.beginPath(); g.rect(0, 0, W, Math.max(0, yF - fh)); g.clip(); g.drawImage(snap, 0, 0); g.restore();
  if (yF > -fh) {
    const y0 = Math.max(0, yF - fh), y1 = Math.max(0, yF);
    g.save(); g.shadowColor = 'rgba(20,14,8,.45)'; g.shadowBlur = 30; g.shadowOffsetY = 18;
    const gr = g.createLinearGradient(0, y0, 0, y1 + 1); gr.addColorStop(0, '#d9cfb9'); gr.addColorStop(.7, '#efe8d8'); gr.addColorStop(1, '#b9ad94');
    g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0 + 1); g.restore();
  }
}
function overlay(t, st, S, tb = [], { snapA = null, peelT = null } = {}) {
  g.clearRect(0, 0, W, H); TX = [];
  if (S.mode === 0) overlayCC(t, st);
  if (S.mode === 2) { tb.forEach(b => TX.push({ id: 'wc.' + S.id + '.' + b.text, ...b })); subsWoodcut(t); }
  if (S.mode === 1) {
    const off = STATE.sheetOff || 0;
    g.save(); g.translate(off, 0); overlayEngraving(t, st, S); g.restore();
    if (off) TX = TX.map(b => ({ ...b, x0: b.x0 + off, x1: b.x1 + off }));
    subsEngraving(t, ...(S.slip || []));
  }
  if (snapA) peel(t, snapA, peelT);
}

// ───────────────────────── scenes: a period style per era (TREATMENT.md §0) ─────────────────────────
// mode: 0 colour-coded (today), 1 engraving, 2 woodcut
const SEC = [
  { id: 'A', t0: 0, t1: 9.6, mode: 1, plate: 'valley' },
  { id: 'B', t0: 9.6, t1: 21.6, mode: 0 },
  { id: 'C', t0: 21.6, t1: 26.4, mode: 2, plate: 'gate' },
  { id: 'D', t0: 26.4, t1: 38.6, mode: 0 },
  { id: 'E1', t0: 38.6, t1: 42.6, mode: 1, plate: 'music' },
  { id: 'E2', t0: 42.6, t1: 57.6, mode: 1, plate: 'maker', slip: [600, 860] },
  { id: 'E3', t0: 57.6, t1: 61.7, mode: 1, plate: 'patent' },
  { id: 'F', t0: 61.7, t1: 999, mode: 0 },
];
const PEELS = [[9.6, 10.5], [26.4, 27.3], [61.7, 62.4]];
const secAt = t => SEC.find(x => t >= x.t0 && t < x.t1) || SEC[SEC.length - 1];
const LD0 = SHARED.Ld.value.clone();
const [CA, ca] = PL.canvas(), [CB, cb] = PL.canvas(), [CS, cs] = PL.canvas();
const reset2d = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
const meshesOf = ins => ins.group.getObjectsByProperty('type', 'Mesh').filter(m => m.material.uniforms && m.material.uniforms.front);
// per-section drawing of the models: shadows off in the prints; engraving washes only where the plate asks (the silver of
// plate I, the keyed trumpet's air column on plate IV); woodcut: the brass trumpet's cuts printed in ochre, the silver one not
// the studio's props, shot by shot: each at a margin of its frame, on the floor of the instrument in view
// [x, z, ry] in metres; a prop not listed is put away
const PROPS = [
  { t0: 9.6, y: -.044, mic: [.86, .36, 0], phones: [-.34, -.02, .5], straight: [.72, -.05, 0] },
  { t0: 26.4, y: -.062, mic: [.86, -.2, .1], phones: [-.62, .42, .3], cup: [.72, .34, -.4], oil: [.8, .12, 0] },
  { t0: 61.7, y: -.105, mic: [.92, -.1, 0], straight: [-.42, .3, 0], oil: [.62, .28, 0], phones: [-.5, -.42, .2] },
  { t0: 79.2, y: -.105, mic: [.62, .6, -.6], phones: [-1.05, -.5, .3], cup: [.72, -.62, .5], oil: [.5, -.68, 0] },
];
function placeProps(t) {
  let P = PROPS[0]; for (const q of PROPS) if (t >= q.t0) P = q;
  STUDIO.position.y = P.y;
  for (const n of ['mic', 'phones', 'straight', 'cup', 'oil']) { const v = P[n]; if (v) STUDIO.put(n, v[0], v[1], v[2]); else STUDIO.put(n, 0, 0, 0, false); }
}
function periodState(S, t) {
  STUDIO.visible = S.mode === 0;
  if (S.mode === 0) placeProps(t);
  if (S.id === 'E1') TT.group.visible = false;               // plate III shows the natural trumpet alone
  for (const ins of ALL) ins.ribMesh.visible = S.mode === 0 && ins.group.visible;
  for (const ins of ALL) for (const m of meshesOf(ins)) m.material.uniforms.pPlate.value = 1;
  if (S.mode === 1) {
    const wash = S.id === 'A' ? [TT.mesh] : S.id === 'E2' ? [NT.mesh] : [];
    for (const ins of ALL) for (const m of meshesOf(ins)) if (!wash.includes(m)) { m.material.uniforms.front.value = -1e3; m.material.uniforms.back.value = 0; }
  }
  if (S.mode === 2) {
    for (const m of meshesOf(TT)) m.material.uniforms.pPlate.value = 0;
    for (const m of meshesOf(NT)) setDye(m, 99);
  }
}
function drawBackdrop(S, t) {
  for (const g of [ca, cb]) reset2d(g);
  cb.clearRect(0, 0, W, H);
  const u = t - S.t0;
  if (S.plate === 'valley') return PL.drawValley(ca, u);
  if (S.plate === 'gate') return PL.drawGate(ca, cb, 9);
  if (S.plate === 'music') return PL.drawMusic(ca, 9);
  if (S.plate === 'maker') return PL.drawMaker(ca);
  if (S.plate === 'patent') return PL.drawPatent(ca);
  return [];
}
// each later engraved plate is a new sheet laid on the bed: it slides in from the right over a frozen frame of what came before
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
  const c = STATE.cam;
  const pxm = pxPerM(camera, new THREE.Vector3(c.x, c.y, c.z));
  setPeriod(S.mode, { sp: S.mode === 2 ? 7 : 4.2, pxm, rev: [9, 9, 9] });
  // woodcut hard cuts: two frames of misregistration on the new impression
  const mis = S.mode === 2 && t - S.t0 < 2 / 30;
  post.render({
    mode: S.mode, A: CA, B: CB, P: PL.paperCanvas(), Lw: SHARED.Ld.value, seed: 3 + SEC.indexOf(S), inkSeed: 5,
    halo: 8, wOut: S.mode === 2 ? 1.7 : 2.0, reg: mis ? [15, 9] : [3, 2], mOff: [off, 0], clip: plateClip(S, off),
    plate: PL.WOOD.ochre, ink: S.mode === 2 ? PL.WOOD.ink : EPAL.ink, paper: S.mode === 2 ? PL.WOOD.paper : EPAL.paper, wash: '#8fa9b8',
  });
  return tb;
}
// a frozen frame of another section, with its words (a print that peels off, the day that a new sheet covers)
const SNAP = {};
function snapshotFull(key, tF) {
  if (SNAP[key]) return SNAP[key];
  const S = secAt(tF), st = sceneAt(tF); camAt(tF); periodState(S, tF); const tb = renderPeriod(S, tF);
  HIDE_SUBS = true; overlay(tF, st, S, tb); HIDE_SUBS = false;
  const [c, cg] = PL.canvas(); cg.drawImage(renderer.domElement, 0, 0, W, H); cg.drawImage(g.canvas, 0, 0, W, H);
  return SNAP[key] = c;
}

// ───────────────────────── render ─────────────────────────
function renderAt(t) {
  const S = secAt(t);
  const pk = PEELS.find(p => t >= p[0] && t < p[1]);
  const snapA = pk ? snapshotFull('peel.' + pk[0], pk[0] - .001) : null;
  const under = S.mode === 1 && S.t0 > 0 && t - S.t0 < LAY ? snapshotFull('lay.' + S.id, S.t0 - .001) : null;
  const st = sceneAt(t);
  camAt(t);
  periodState(S, t);
  const tb = renderPeriod(S, t, under);
  overlay(t, st, S, tb, { snapA, peelT: pk });
}

const durs = await fetch('voice/dur.json').then(r => r.json());
const lines = await fetch('voice/lines.json').then(r => r.json());
SUBS = VO.flatMap((v, i) => {
  const L = lines.find(l => l.id === v.id), end = v.t + durs[v.id], nxt = VO[i + 1] ? VO[i + 1].t - .15 : FULL;
  const t1 = Math.min(nxt, Math.max(v.t + 1.8, end + .6, v.t + L.sub.replace(/\s|\//g, '').length / 15 + 1.5));
  // a line too long for one row beside the keyboard is written "first part / second part": each part shows from where the voice reaches it
  const parts = L.sub.split(' / '), n = parts.map(p => p.replace(/\s/g, '').length), tot = n.reduce((a, b) => a + b, 0);
  let acc = 0;
  return parts.map((p, k) => {
    const s0 = v.t + (end - v.t) * acc / tot; acc += n[k];
    const s1 = k < parts.length - 1 ? v.t + (end - v.t) * acc / tot : t1;
    return { id: v.id + (k ? String.fromCharCode(97 + k) : ''), t0: s0, t1: s1, text: p, vEnd: Math.min(end, s1) };
  });
});

window.DUR = FULL;
window.render = t => renderAt(t);
window.TEXTS = t => { renderAt(t); return TX; };

// ───────────────────────── sound / cue events ─────────────────────────
{
  const ev = [];
  const at = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  // plate I: the plate and the figure engrave themselves; the words are cut; the silver takes its wash
  const bur = (t0, str, script = false) => at(t0, 'burin', { d: script ? Math.max(.4, str.length * .045) : Math.max(.25, str.length * .03), script: script ? 1 : 0 });
  at(0, 'burin', { d: 2.4 });
  bur(1.4, 'I · A TRUMPET OF SILVER'); bur(2.2, 'from the tomb of Tutankhamun, Egypt, c. 1323 BC', true);
  at(CUE.dyeT[0], 'dye', { sys: 'trans' });
  at(3.0, 'burin', { d: .7 }); at(CUE.dim57, 'burin', { d: .45 }); bur(CUE.dim57 + .45, '57·2 centimetres');
  // the prints peel off onto the present day
  for (const [p0, p1] of PEELS) at(p0, 'peel', { d: p1 - p0 });
  // the ladder
  at(CUE.lipsIn[0], 'slidein'); at(CUE.lipsIn[1], 'press');
  at(CUE.buzz, 'buzz', { t1: CUE.lipsOut[0] + .2, f: [[CUE.buzz, TUT.f1], [CUE.rungs[1], 2 * TUT.f1], [CUE.rungs[2], 3 * TUT.f1]] });
  at(CUE.ring, 'air', { d: 1.1, soft: 1 });
  at(CUE.strip[0], 'draw', { d: CUE.strip[1] - CUE.strip[0] });
  at(CUE.reach, 'tick');
  CUE.rungs.forEach((tt, i) => at(tt, 'note', { inst: 'trumpet', p: Math.round(LAD_TUT[i].m), d: i === 2 ? 1.3 : .5, v: .62 }));
  at(CUE.lipsOut[0], 'lift', { soft: 1 });
  // plate II (woodcut): a new impression; the long tube is cut into the block, then folds
  at(21.6, 'impress');
  at(CUE.longDraw[0], 'carve', { d: CUE.longDraw[1] - CUE.longDraw[0] });
  at(CUE.fold[0], 'fold', { d: CUE.fold[1] - CUE.fold[0] });
  at(CUE.fold[1], 'clack', { soft: 1 });
  at(CUE.dyeNat[0], 'dye', { sys: 'trans' });
  // the test scales (natural, keyed): each note on the beat; gaps are silent; keyed notes muffled
  for (const o of [...CUE.low, ...CUE.high, ...CUE.keyed]) {
    if (o.play === 'gap') { at(o.t, 'gap'); continue; }
    if (o.play === 'key') at(o.t - .08, 'key', { k: o.k });
    at(o.t, 'note', { inst: 'trumpet', p: o.m, d: .55, v: .7, muffled: o.play === 'key' ? 1 : 0, test: 1 });
  }
  // plates III–V: each a new sheet laid on the bed, its words cut with the burin
  for (const S of SEC) if (S.mode === 1 && S.t0 > 0) at(S.t0, 'sheet', { d: LAY });
  bur(38.9, 'III · THE CLARINO'); bur(39.4, 'trumpet music of the Baroque', true);
  bur(CUE.names, 'J. S. BACH'); bur(CUE.names + .45, 'G. F. HANDEL');
  bur(42.9, 'IV · THE KEYED TRUMPET'); bur(43.4, 'Haydn’s concerto, for Anton Weidinger, Vienna, 1796', true);
  bur(45.9, 'THE KEY'); bur(CUE.shorter, '11.7');
  bur(58.0, 'V · THE VALVE'); bur(58.6, 'patented by Stölzel and Blühmel, Prussia, 1818', true);
  for (let i = 0; i < 3; i++) at(59.3 + i * .25, 'burin', { d: .35 });
  bur(60.3, 'VALVES 1 · 2 · 3');
  // the keys
  CUE.keysIn.forEach(tt => { at(tt - .45, 'descend', { soft: 1 }); at(tt, 'land', { soft: 1 }); });
  at(CUE.keyOpen, 'key', { k: 1 }); at(CUE.puff[0], 'puff'); at(CUE.keyClose, 'key', { k: 1, close: 1 });
  at(CUE.ladUp, 'run', { up: 1 });
  // the valves
  at(CUE.natOff[0], 'lift');
  at(CUE.trLand[0], 'descend'); at(CUE.trLand[1], 'land', { big: 1 });
  at(CUE.silence[0], 'silence', { t1: CUE.silence[1] });
  for (const p of CUE.presses) {
    at(p.t, 'piston', { v: p.v }); at(p.air[0], 'air', { d: p.air[1] - p.air[0], soft: 1 }); at(p.up, 'piston', { v: p.v, up: 1 });
    const semi = TR.valves.find(v => v.id === p.v).semi;
    at(p.shift, 'run', { down: 1 });
    at(p.shift + .1, 'note', { inst: 'trumpet', p: 70 - semi, d: .9, v: .6 });
  }
  // seven ladders; the scale at speed; the fanfare
  for (let r = 0; r < 7; r++) at(CUE.rows + r * CUE.rowStep, 'tick', { soft: 1 });
  let prev = '';
  for (const o of CUE.modern) {
    const key = o.v.join('');
    if (key !== prev) at(o.t - .01, 'piston', { v: o.v.length ? o.v[0] : 0, quick: 1, up: o.v.length ? 0 : 1 });
    prev = key;
    at(o.t, 'note', { inst: 'trumpet', p: o.m, d: o.d, v: .8, test: 1 });
  }
  // ending
  at(CAM_CUTS[7], 'cut');
  CUE.tags.forEach(tt => at(tt, 'tick'));
  at(CUE.title, 'draw');
  for (const s of SUBS) ev.push({ t: s.t0, type: 'sub', id: s.id, t1: +s.t1.toFixed(3), vEnd: +s.vEnd.toFixed(3), text: s.text });
  ev.sort((a, b) => a.t - b.t);
  window.EV = ev;
}
await document.fonts.load('600 30px Inter'); await document.fonts.load('500 19px "Plex Mono"');
for (const f of ['30px "IM Fell English SC"', '40px "IM Fell English"', '500 32px "Bodoni Moda"', 'italic 500 22px "Bodoni Moda"', '40px "Pinyon Script"', '40px "Noto Music"']) await document.fonts.load(f);
await document.fonts.ready;
window.READY = true;
