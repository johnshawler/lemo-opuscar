// The Trumpet (90 s), third of the brass series. One timeline (timeline.js) drives picture, sound events and subtitles.
// Tutankhamun's silver trumpet draws itself on; the lips buzz and the air rings on a ladder of notes, read on a keyboard strip:
// a short tube has three rungs in reach. Three answers to the gaps follow, each tested with the same D-major scale: a longer
// tube folded into a loop (gaps low, a scale at the top: the clarino), keys that open holes (every note, the keyed ones
// muffled), valves that add tube (seven ladders, no gaps). The three trumpets end side by side to one scale.
import * as THREE from 'three';
import { makePost } from './post.js';
import { makeMat } from './mat.js';
import { ellipsoid } from './geo.js';
import { PAL, tut, natural, trumpet, TUT, NAT, TR, keyS, ladder } from './trumpets.js';
import { FULL, VO, CUE, SLOW, BEAT, CAM_CUTS } from './timeline.js';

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
  [ // shot 1: the silver trumpet draws itself on; slow orbit
    K(0, 33, 16, 1.32, .02, 0, Z.tut + .02), K(9.6, 29, 5, 1.24, .03, 0, Z.tut + .02),
  ],
  [ // shot 2: close on the mouth end, then pull out to the whole trumpet over the strip
    K(9.6, 28, -34, .30, RIMT.x + .05, 0, RIMT.z + .01), K(12.6, 27, -30, .29, RIMT.x + .055, 0, RIMT.z + .01),
    K(15.2, 24, -8, 1.2, .16, 0, Z.tut + .16), K(21.6, 25, -3, 1.24, .17, 0, Z.tut + .16),
  ],
  [ // shot 3: wide on both tubes; the fold; push in over the strip for the test scales
    K(21.6, 34, -4, 3.3, .05, 0, .02), K(23.4, 34, -4, 3.25, .05, 0, .02), K(26.4, 36, -2, 2.1, .1, 0, .07),
    K(29.0, 37, 0, 1.72, .12, 0, .09), K(42.6, 38, 6, 1.68, .12, 0, .09),
  ],
  [ // shot 4: the keys on the bell yard; push in to key 1
    K(42.6, 36, -14, 1.25, KEY3.x - .05, 0, KEY3.z + .14), K(46.6, 38, -10, 1.0, KEY3.x - .02, 0, KEY3.z + .12),
    K(48.6, 38, -8, .9, KEY1.x - .08, 0, KEY1.z + .1), K(52.2, 37, -8, .92, KEY1.x - .09, 0, KEY1.z + .11),
    K(57.6, 38, -10, .9, KEY3.x, 0, KEY3.z + .15),
  ],
  [ // shot 5: the modern trumpet lands; push in to the valves
    K(57.6, 30, 6, 1.3, .06, 0, Z.trp + .15), K(60.0, 33, -4, 1.0, V2.x + .1, 0, V2.z + .07),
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
    // lips
    const lipsVis = t >= CUE.lipsIn[0] && t < CUE.lipsOut[1];
    LIPU.visible = LIPL.visible = lipsVis;
    if (lipsVis) {
      const inK = eo(seg(t, ...CUE.lipsIn)), outK = ei(seg(t, ...CUE.lipsOut));
      const gap = .0036 * buzzAmp(t) * Math.pow(Math.max(0, Math.sin(phaseT(t))), .8);
      const x = -TT.mpLen - .0062 - .05 * (1 - inK) - .08 * outK;
      LIPU.position.set(x, .0068 + gap / 2, 0); LIPL.position.set(x, -.0068 - gap / 2, 0);
      const lf = lerp(-.01, .01, eo(seg(t, CUE.lipsIn[1], CUE.lipsIn[1] + .4)));
      setDye(LIPU, lf, COL.energy); setDye(LIPL, lf, COL.energy);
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
  else { g.strokeStyle = PAL.grey; g.lineWidth = 1.2; g.stroke(); }
  g.restore();
}
// key fills from the test scales: { m: { col, alpha, mark } }
function testState(t) {
  const fills = {}, res = [];
  for (const T of TESTS) {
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
function strip(t) {
  if (t < CUE.strip[0] || t > CUE.end + .1) return;
  const a = ss(seg(t, CUE.strip[0], CUE.strip[0] + .5)) * (1 - ss(seg(t, CUE.end - .5, CUE.end)));
  const draw = eo(seg(t, CUE.strip[0], CUE.strip[1]));
  const { fills, res } = testState(t);
  const xR = KB.x0 + (KB_X1 - KB.x0) * draw;
  // white keys, then black
  for (const m of WHITES) {
    const x = KB.x0 + WHITES.indexOf(m) * KB.ww; if (x > xR) break;
    rect(x, KB.y, KB.ww, KB.wh, '#FBFAF6', 'rgba(37,40,45,.45)', a, 1);
    const f = fills[m];
    if (f && f.col) rect(x + 3, KB.y + KB.bh + 4, KB.ww - 6, KB.wh - KB.bh - 8, f.col, null, a * f.alpha);
  }
  for (let m = KB.m0; m <= KB.m1; m++) {
    if (!isBlack(m)) continue; const x = keyX(m) - KB.bw / 2; if (x > xR) break;
    const f = fills[m];
    rect(x, KB.y, KB.bw, KB.bh, f && f.col ? f.col : '#3A3D42', 'rgba(37,40,45,.9)', a, 1);
  }
  // gaps: a cross on the key
  for (const [m, f] of Object.entries(fills)) {
    if (!f.gap) continue;
    const x = keyX(+m), y = isBlack(+m) ? KB.y + 26 : KB.y + KB.wh - 16, r = 7;
    line([[x - r, y - r], [x + r, y + r]], isBlack(+m) ? '#FBFAF6' : PAL.accent, 2.4, a * f.alpha);
    line([[x - r, y + r], [x + r, y - r]], isBlack(+m) ? '#FBFAF6' : PAL.accent, 2.4, a * f.alpha);
  }
  // C labels under the keys
  const ca = res.length ? 1 - Math.max(...res.map(r => r.alpha)) : 1;
  for (const m of [60, 72, 84]) if (keyX(m) < xR) txt('kb.c' + m, NOTE(m), keyX(m), KB.y + KB.wh + 22, F.tiny, PAL.grey, { align: 'center', alpha: a * ca, pass: true });
  // the lips' reach
  if (t >= CUE.reach) {
    const k = ss(seg(t, CUE.reach, CUE.reach + .4)), ya = KB.y - 112, xa = keyX(REACH[0]) - 6, xb = keyX(REACH[1]) + 6;
    line([[xa, ya + 8], [xa, ya], [lerp(xa, xb, k), ya]], PAL.ink, 1.3, a * .8);
    if (k > .99) line([[xb, ya], [xb, ya + 8]], PAL.ink, 1.3, a * .8);
    txt('kb.reach', 'WITHIN REACH OF THE LIPS', xa, ya - 10, F.small, PAL.mid, { alpha: a * k, ls: 1.4 });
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
      if (S.ghost) rung(mX(r.m), y, false, PAL.grey, a * .55, 5);
      rung(mX(m), y, inr, cur ? PAL.accent : PAL.trans, al);
    });
    if (S.name) txt('kb.row' + S.r, S.name, KB.x0 - 14, y - 1, F.row, PAL.mid, { align: 'right', alpha: a * (S.k ?? 1), ls: .8 });
  }
  // Tut: the three rungs' notes
  if (t >= CUE.rungs[0] && t < CUE.lad2[0]) LAD_TUT.slice(0, 3).forEach((r, i) => {
    if (t < CUE.rungs[i]) return;
    txt('kb.tn' + i, NOTE(Math.round(r.m)), mX(r.m), RY - 20, F.tiny, PAL.ink, { align: 'center', alpha: a * ss(seg(t, CUE.rungs[i], CUE.rungs[i] + .3)) * (1 - ss(seg(t, 21.9, 22.3))) });
  });
  // the clarino bracket: rungs 8–16 of the natural trumpet
  if (t >= CUE.high[0].t && t < 42.2) {
    const k = ss(seg(t, CUE.high[0].t, CUE.high[0].t + .5)) * (1 - ss(seg(t, 41.6, 42.2)));
    const xa = mX(74) - 8, xb = mX(86) + 8, ya = KB.y - 64;
    line([[xa, ya + 8], [xa, ya], [xb, ya], [xb, ya + 8]], PAL.ink, 1.4, a * k);
    txt('kb.clar', 'CLARINO · RUNGS 8 TO 16', xa, ya - 10, F.small, PAL.ink, { alpha: a * k, ls: 1.4 });
  }
  // header (left) and test result (right)
  const hy = KB.y - 150;
  if (t >= CUE.strip[1] - .3) txt('kb.h', L.head, KB.x0, hy, F.small, PAL.grey, { alpha: a * ss(seg(t, CUE.strip[1] - .3, CUE.strip[1] + .1)), ls: 1.6 });
  for (const r of res) {
    const lab = r.done ? `${r.got} OF ${r.n} NOTES` : 'TEST SCALE · D MAJOR';
    txt('kb.r.' + r.id + (r.done ? 'd' : ''), lab, KB_X1, hy, F.mono, r.done ? PAL.ink : PAL.mid, { align: 'right', alpha: a * r.alpha, ls: 1.4 });
  }
  // the test scale: degree numbers under its keys
  for (const r of res) r.notes.forEach((o, i) => {
    const k = r.alpha;
    txt(`kb.d.${r.id}.${i}`, String(i + 1), keyX(o.m), KB.y + KB.wh + 22, F.tiny, PAL.ink, { align: 'center', alpha: a * k, pass: true });
    const f = fills[o.m];
    if (f && f.lip) txt(`kb.lip.${i}`, '≈', keyX(o.m), KB.y + KB.wh - 7, F.mono, PAL.ink, { align: 'center', alpha: a * k * f.alpha, pass: true });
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

function overlay(t, st) {
  g.clearRect(0, 0, W, H); TX = [];
  fig(t, .3, 9.3, 'FIG. 1 · SILVER TRUMPET, TOMB OF TUTANKHAMUN');
  fig(t, 9.8, 21.3, 'FIG. 2 · LIPS, AIR AND A LADDER OF NOTES');
  fig(t, 21.8, 42.4, 'FIG. 3 · A LONGER TUBE, FOLDED');
  fig(t, 42.8, 57.3, 'FIG. 4 · THE KEYED TRUMPET, 1796');
  fig(t, 57.8, 69.3, 'FIG. 5 · THE VALVE, 1818');
  fig(t, 69.8, 78.9, 'FIG. 6 · SEVEN LENGTHS, NO GAPS');
  fig(t, 79.4, 86.0, 'FIG. 7 · THREE TRUMPETS, ONE SCALE');

  // shot 1: the silver trumpet
  if (t >= 1.0 && t < 9.6) {
    const b = TT.at(TT.L * .55);
    label('tut', t, 1.2, 9.0, TT.world(b.x, .012, b.z), [1260, 250], 'Silver trumpet', 'tomb of Tutankhamun, Egypt, c. 1323 BC', PAL.trans);
    dimX('dim57', t, CUE.dim57, 9.0, TT, -TT.mpLen, TT.L, .075, '57.2 cm', 1);
  }
  // shot 2: lips, air, the strip
  if (t >= 10.2 && t < 14.8) label('lips', t, 10.3, 14.4, TT.world(-TT.mpLen - .006, .009, .0), [760, 760], 'Lips', 'energy: they buzz against the rim', PAL.energy);
  if (t >= 12.0 && t < 17.4) { const b = TT.at(.16); label('air', t, 12.2, 17.0, TT.world(b.x, .009, b.z), [1180, 250], 'Air column', 'transmission: rings only at certain pitches', PAL.trans); }
  lipTag(t);
  strip(t);
  // shot 3: the long tube, the fold
  if (t >= CUE.longDraw[1] - .2 && t < CUE.fold[0] + .6) {
    dimX('dim208', t, CUE.longDraw[1] - .2, CUE.fold[0] + .2, NT, -NT.mpLen, NT.L, .07, '2.08 m', 1, true);   // restated in the label
  }
  if (t >= CUE.dyeNat[0] && t < 33.0) {
    const b = NT.at(NT.sBall);
    label('nat', t, CUE.dyeNat[0] + .2, 32.4, NT.world(b.x, .02, b.z), [640, 480], 'Natural trumpet in D', '2.08 m of tube · drawn after a Nuremberg trumpet, 1666', PAL.trans);
  }
  if (t >= CUE.names && t < 42.6) {
    const k = ss(seg(t, CUE.names, CUE.names + .4)) * (1 - ss(seg(t, 42.1, 42.5)));
    txt('nm.k', 'BAROQUE', 1420, 466, F.small, PAL.grey, { alpha: k, ls: 2 });
    txt('nm.v', 'Bach · Handel', 1420, 506, F.name, PAL.ink, { alpha: k });
  }
  // shot 4: the keys
  if (t >= 42.7 && t < 48.2) { const b = NT.at(NT.sBellYard + .12); label('keyed', t, 42.9, 47.75, NT.world(b.x, .012, b.z), [560, 760], 'Keyed trumpet', 'Haydn’s concerto for Anton Weidinger, Vienna, 1796', PAL.trans); }
  if (t >= 43.8 && t < 53.0) {
    const kk = NT.keys[0], a = NT.at(kk.s), r = NT.boreFn(NT.L)(kk.s) + NT.wall;
    label('key', t, 44.0, 52.5, NT.world(a.x + .004, a.y + r + .004, a.z), [1010, 130], 'Key', st.open1 > .5 ? 'open: the air leaves through the hole' : 'control: covers a hole in the tube', st.open1 > .5 ? PAL.accent : PAL.ctrl, { align: 'right' });
  }
  puff(t);
  if (t >= CUE.shorter && t < CUE.keyClose + .4) {
    const k = ss(seg(t, CUE.shorter, CUE.shorter + .3)) * (1 - ss(seg(t, CUE.keyClose, CUE.keyClose + .3)));
    txt('short', 'AIR COLUMN 11.7 cm SHORTER', 112, 730, F.mono, PAL.ink, { alpha: k, ls: 1.5 });
    txt('short2', 'the tube past the hole is out of play', 112, 764, F.line, PAL.mid, { alpha: k });
  }
  // shot 5: the valves
  if (t >= 58.4 && t < 63.2) { const p = TP.valveParts[1]; label('valves', t, 58.5, 62.75, TP.world(p.btnTop.x, p.btnTop.y, p.btnTop.z), [560, 180], 'Valves', 'Stölzel and Blühmel, Prussian patent, 1818', PAL.ctrl, { align: 'right' }); }
  if (t >= 62.6 && t < 66.7) { const p = TP.valveParts.find(q => q.v.id === 2); label('loop', t, 62.7, 66.15, TP.world(p.loopTip.x, p.loopTip.y, p.loopTip.z), [460, 850], 'Valve slide', 'the detour: 8.8 cm more tube', PAL.trans); }
  valveRows(t);
  // shot 6: Périnet
  if (t >= 73.0 && t < 79.0) { const p = TP.valveParts[0]; label('perinet', t, 73.2, 78.6, TP.world(p.btnTop.x, p.btnTop.y, p.btnTop.z), [700, 200], 'Piston valves, as used today', 'François Périnet, Paris, 1838', PAL.ctrl); }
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
  // the tomb
  at(CUE.draw[0], 'draw', { d: CUE.draw[1] - CUE.draw[0] });
  at(CUE.dyeE, 'dye', { sys: 'energy' }); at(CUE.dyeT[0], 'dye', { sys: 'trans' });
  at(CUE.dim57, 'draw', { d: .45 });
  // the ladder
  at(CUE.lipsIn[0], 'slidein'); at(CUE.lipsIn[1], 'press');
  at(CUE.buzz, 'buzz', { t1: CUE.lipsOut[0] + .2, f: [[CUE.buzz, TUT.f1], [CUE.rungs[1], 2 * TUT.f1], [CUE.rungs[2], 3 * TUT.f1]] });
  at(CUE.ring, 'air', { d: 1.1, soft: 1 });
  at(CUE.strip[0], 'draw', { d: CUE.strip[1] - CUE.strip[0] });
  at(CUE.reach, 'tick');
  CUE.rungs.forEach((tt, i) => at(tt, 'note', { inst: 'trumpet', p: Math.round(LAD_TUT[i].m), d: i === 2 ? 1.3 : .5, v: .62 }));
  at(CUE.lipsOut[0], 'lift', { soft: 1 });
  // the fold
  at(CUE.longDraw[0], 'draw', { d: CUE.longDraw[1] - CUE.longDraw[0], long: 1 });
  at(CUE.fold[0], 'fold', { d: CUE.fold[1] - CUE.fold[0] });
  at(CUE.fold[1], 'clack', { soft: 1 });
  at(CUE.dyeNat[0], 'dye', { sys: 'trans' });
  // the test scales (natural, keyed): each note on the beat; gaps are silent; keyed notes muffled
  for (const o of [...CUE.low, ...CUE.high, ...CUE.keyed]) {
    if (o.play === 'gap') { at(o.t, 'gap'); continue; }
    if (o.play === 'key') at(o.t - .08, 'key', { k: o.k });
    at(o.t, 'note', { inst: 'trumpet', p: o.m, d: .55, v: .7, muffled: o.play === 'key' ? 1 : 0, test: 1 });
  }
  at(CUE.names, 'tick');
  at(CUE.tutOff[0], 'lift');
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
  at(CAM_CUTS[5], 'cut');
  CUE.tags.forEach(tt => at(tt, 'tick'));
  at(CUE.title, 'draw');
  for (const s of SUBS) ev.push({ t: s.t0, type: 'sub', id: s.id, t1: +s.t1.toFixed(3), vEnd: +s.vEnd.toFixed(3), text: s.text });
  ev.sort((a, b) => a.t - b.t);
  window.EV = ev;
}
await document.fonts.load('600 30px Inter'); await document.fonts.load('500 19px "Plex Mono"');
await document.fonts.ready;
window.READY = true;
