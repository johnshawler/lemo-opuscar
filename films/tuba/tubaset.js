// The tuba film's instruments: the serpent (wood, six finger holes), the ophicleide (brass, keys over wide holes), the bass
// tuba in F with five valves (Berlin, 1835) and the series' modern tuba in B♭ with four valves.
// Each main path is exactly its instrument's length; layouts are simplified; valve loops are drawn shorter than real.
import * as THREE from 'three';
import { samplePath, withSamples, Tube, Ribbon, lathe, cylinder, ellipsoid, boreProfile } from './geo.js';
import { makeMat, shadowMat } from './mat.js';

export const PAL = {
  paper: '#F3F0EA', neutral: '#DDD8CF', ink: '#25282D', grey: '#8C867D', mid: '#5E5A54',
  energy: '#E6B94F', trans: '#79B09F', ctrl: '#8A97D4', accent: '#E8472A',
};
const PI = Math.PI;
const S = (len, o = {}) => ({ t: 'S', len, ...o });
const A = (len, ang, o = {}) => ({ t: 'A', len, ang, ...o });
const sumLen = cmds => cmds.reduce((a, c) => a + c.len, 0);

// mouthpiece profile (trumpet size, metres), closed loop: rim face → outside → shank end → bore back to the cup
function mpProfile(sr = 1, su = 1) {
  const P = [
    [[.002, .0083], [.0004, .0090], [0, .0105], [.0004, .0120], [.003, .0132]],
    [[.003, .0132], [.008, .0128], [.016, .0106], [.026, .0079], [.034, .0069], [.088, .0061]],
    [[.088, .0061], [.088, .0045]],
    [[.088, .0045], [.050, .0035], [.030, .0026], [.018, .0019], [.013, .0019], [.0115, .0030], [.009, .0058], [.005, .0077], [.002, .0083]],
  ];
  return P.map(poly => poly.map(([u, r]) => [u * su, r * sr]));
}

// a U-shaped valve loop (two legs + a bend), local: legs along +z from the casing centre, at height y
function loopCmds(Lloop, R) {
  const arc = PI * R, leg = (Lloop - arc) / 2;
  return withSamples([S(leg), A(arc, PI), S(leg)], .003);
}

class Instrument {
  constructor(def) {
    Object.assign(this, def);
    this.group = new THREE.Group();          // pose in the world
    this.inner = new THREE.Group(); this.group.add(this.inner);
    this.meshes = [];
    this.params = { ...(def.params0 || {}) };
    this.cmds = def.makeCmds(this.params);
    withSamples(this.cmds, def.ds, def.lenMax ? (c => def.lenMax(c)) : undefined);
    this.nR = this.cmds.reduce((a, c) => a + c.n, 0) + 1;
    this.tube = new Tube(this.nR, def.M || 32);
    this.mat = makeMat({ colA: PAL.neutral, colB: PAL.trans, colR: PAL.ctrl, edge: def.dyeEdge || .006, wetW: def.wetW || .05 });
    this.mesh = this.add(new THREE.Mesh(this.tube.geo, this.mat));
    // mouthpiece: its rim at x = −len, shank at x = 0
    const mp = def.mp; this.mpLen = .088 * mp.su;
    const mg = lathe(mpProfile(mp.sr, mp.su), 40, { sOff: 0 });
    mg.translate(-this.mpLen, 0, 0);
    this.mpMat = makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .002, wetW: .012 });
    this.mpMesh = this.add(new THREE.Mesh(mg, this.mpMat));
    // shadow
    this.rib = new Ribbon(this.nR);
    this.ribMesh = new THREE.Mesh(this.rib.geo, shadowMat(.16)); this.ribMesh.renderOrder = -1; this.inner.add(this.ribMesh);
    this.ws = 1;                              // wind state (1 = coiled)
    this.extras = new THREE.Group(); this.inner.add(this.extras);    // valves etc.: only on the coiled instrument
    this.extraMeshes = [];
    if (def.build) def.build(this);
    this.update(1);
  }
  add(m) { this.inner.add(m); this.meshes.push(m); return m; }
  addExtra(m) { this.extras.add(m); this.meshes.push(m); this.extraMeshes.push(m); return m; }
  // w: wind 0 (straight) … 1 (coiled), staggered per arc
  ks(w) {
    const arcs = this.cmds.map((c, i) => i).filter(i => this.cmds[i].t === 'A' || this.cmds[i].dy);
    const n = arcs.length, d = this.stagger ?? .5 / Math.max(1, n);
    const k = this.cmds.map(() => 1);
    arcs.forEach((i, j) => {
      const order = this.windOrder === 'end' ? n - 1 - j : j;
      const u = Math.min(1, Math.max(0, (w * (1 + d * (n - 1)) - d * order)));
      k[i] = u * u * (3 - 2 * u);
    });
    return k;
  }
  update(w, params) {
    if (params) { Object.assign(this.params, params); const c = this.makeCmds(this.params); c.forEach((x, i) => { x.n = this.cmds[i].n; }); this.cmds = c; }
    this.ws = w;
    const P = samplePath(this.cmds, this.ks(w));
    this.P = P; this.L = P.L;
    const bore = this.boreFn(P.L);
    const rO = [], wl = [];
    for (let i = 0; i < P.s.length; i++) { const b = bore(P.s[i]); rO.push(b + this.wall); wl.push(this.wall); }
    this.rO = rO;
    this.tube.update(P, rO, wl, 0);
    this.rib.update(P, rO.map(r => r * 1.35 + .004), this.yGround, [.004, .006]);
    // bounding box of the path (centre used for the pose)
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < P.s.length; i++) { const r = rO[i]; x0 = Math.min(x0, P.x[i] - r); x1 = Math.max(x1, P.x[i] + r); z0 = Math.min(z0, P.z[i] - r); z1 = Math.max(z1, P.z[i] + r); }
    x0 = Math.min(x0, -this.mpLen);
    // the trombone's place is its d = 0 outline: the slide runs out, the body stays still
    const x1p = this.params.d && w > .999 ? x1 - this.params.d : x1;
    this.bbox = { x0, x1, z0, z1, cx: (x0 + x1p) / 2, cz: (z0 + z1) / 2 };
    if (this.onUpdate) this.onUpdate(this);
  }
  // point / heading on the current path at arc length s (local)
  at(s) {
    const P = this.P; let i = 0; while (i < P.s.length - 2 && P.s[i + 1] < s) i++;
    const u = (s - P.s[i]) / Math.max(1e-9, P.s[i + 1] - P.s[i]);
    return { x: P.x[i] + (P.x[i + 1] - P.x[i]) * u, y: P.y[i] + (P.y[i + 1] - P.y[i]) * u, z: P.z[i] + (P.z[i + 1] - P.z[i]) * u, th: P.th[i] + (P.th[i + 1] - P.th[i]) * u };
  }
  // place: keep the bbox centre at world point c (blend between poses is done by the caller)
  place(cx, cz, y = 0) { this.inner.position.set(-this.bbox.cx, 0, -this.bbox.cz); this.group.position.set(cx, y, cz); }
  // local point → world
  world(x, y, z) { const v = new THREE.Vector3(x, y, z); this.inner.updateMatrixWorld(true); return v.applyMatrix4(this.inner.matrixWorld); }
  setCut(level) { for (const m of this.meshes) if (!m.userData.nocut) m.material.uniforms.cutLevel.value = level; }
}


// a box with the material's attributes (aC at its centre, aS = 0)
function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), n = g.attributes.position.count;
  g.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aIn', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  return g;
}
const lerp = (a, b, k) => a + (b - a) * k;

// a lathe band round a path at arc length s0 (length len), radius = outer tube radius + lift: garlands, ferrules, the ball
function bandAt(ins, s0, prof, mat) {
  const g = lathe([prof, [prof[prof.length - 1], [prof[prof.length - 1][0], prof[prof.length - 1][1] * .8]], [[prof[0][0], prof[0][1] * .8], prof[0]]], 48, { sOff: s0 });
  const m = ins.add(new THREE.Mesh(g, mat));
  m.userData.s0 = s0;
  return m;
}
const placeOn = (ins, m, s) => { const a = ins.at(s); m.position.set(a.x, a.y, a.z); m.rotation.set(0, a.th, 0); };


// holes and keys sit where the air column must end for k semitones up: s = L · 2^(−k/12)
export const holeS = (L, k) => L * Math.pow(2, -k / 12);
const ctrlMat = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });

// a tone hole on the top of the tube: a violet rim, the dark hole, and a cover (a fingertip, or a key's pad) that lifts off.
// key: a pad on a lever with a touch-piece, rocking about a post (the ophicleide); else a round finger cover (the serpent)
function toneHole(ins, s, rh, key) {
  const grp = new THREE.Group(); ins.extras.add(grp);
  const rim = new THREE.Mesh(cylinder(rh + .0035, 0, .0012, 32), ctrlMat());
  const hole = new THREE.Mesh(cylinder(rh, 0, .0018, 32), makeMat({ colA: PAL.ink, colB: PAL.ink, edge: .002 }));
  const pivot = new THREE.Group(), parts = [rim, hole];
  let cover;
  if (key) {
    cover = new THREE.Mesh(cylinder(rh + .0045, 0, .0045, 36), ctrlMat());
    const lever = new THREE.Mesh(boxGeo(.07 + rh, .003, .0045), ctrlMat());
    const touch = new THREE.Mesh(boxGeo(.016, .0035, .013), ctrlMat());
    const post = new THREE.Mesh(cylinder(.0022, -.004, .008, 12), ctrlMat());
    cover.position.set(rh + .004, 0, 0); lever.position.set(-.02 - rh * .2, .0035, 0); touch.position.set(-.058 - rh * .6, .0045, 0);
    pivot.add(cover, lever, touch); grp.add(post); parts.push(lever, touch, post);
    grp.userData.post = post;
  } else {
    cover = new THREE.Mesh(ellipsoid(rh + .004, .0045, rh + .004, 24, 10), ctrlMat());
    pivot.add(cover);
  }
  grp.add(rim, hole, pivot); parts.push(cover);
  for (const x of parts) { ins.meshes.push(x); ins.extraMeshes.push(x); }
  return { s, rh, grp, rim, hole, pivot, cover, key, open: 0 };
}
function placeHole(ins, h) {
  const p = ins.at(h.s), r = ins.boreFn(ins.L)(h.s) + ins.wall;
  h.grp.position.set(p.x, p.y, p.z); h.grp.rotation.set(0, p.th, 0);
  h.rim.position.set(0, r - .0006, 0); h.hole.position.set(0, r - .0002, 0);
  if (h.key) { h.pivot.position.set(-.004 - h.rh, r + .0016, 0); h.pivot.rotation.z = .5 * h.open; h.grp.userData.post.position.set(-.004 - h.rh, r - .003, 0); }
  else { h.pivot.position.set(0, r + .002 + .03 * h.open, 0); h.cover.visible = h.open < .98; }
}

// ───────────────────────── the serpent ─────────────────────────
// 2.4 m (8-foot C) of conical tube: a brass crook, then the wooden body bent in two U-bends and a curl, so the six finger
// holes fall in two groups of three on two straight legs. The holes are at the ideal places for C D E F G A B on its
// lowest rungs (2, 4, 5, 7, 9, 11 semitones up). Mouthpiece large (bass size).
export const SERP = { L: 2.40, f1: 65.41, holes: [2, 4, 5, 7, 9, 11] };
export function serpent() {
  const L = SERP.L;
  const cmds = [S(.03, { id: 'lead' }), A(.26, -1.7, { id: 'crook' }), S(.10), A(.31, .35), A(PI * .09, PI - .35), A(.633, -.35, { id: 'legA' }),
    A(PI * .055, -(PI - .7)), A(.371, .35, { id: 'legB' })];
  const rest = L - sumLen(cmds);
  const ins = new Instrument({
    name: 'serpent', ds: .006, M: 32, wall: .0016, yGround: -.062, dyeEdge: .012, wetW: .1, mp: { sr: 1.8, su: 1.05 },
    makeCmds: () => [...cmds.map(c => ({ ...c })), A(rest, 1.3, { id: 'end' })],
    boreFn: L => boreProfile({ L, r0: .0062, rb: .0085, leadLen: .39, cone: 4.2, F: .1, R: .052, gamma: .7 }),
    build(ins) {
      ins.holes = SERP.holes.map(k => ({ k, ...toneHole(ins, holeS(L, k), .0055, false) }));
      ins.onUpdate = () => { for (const h of ins.holes) placeHole(ins, h); };
    },
  });
  return ins;
}

// ───────────────────────── the ophicleide ─────────────────────────
// 2.44 m (8-foot C) of brass: a crook from the mouthpiece, a narrow branch down, a bow, the wide bell branch back up to a
// 21 cm bell. Nine keys over wide holes, each where the column must end for 1 … 9 semitones up (drawn closed-standing).
export const OPH = { L: 2.44, f1: 65.41, keys: [1, 2, 3, 4, 5, 6, 7, 8, 9] };
export function ophicleide() {
  const L = OPH.L;
  const cmds = [S(.03, { id: 'lead' }), A(.30, -1.4, { id: 'crook' }), S(.10), S(.86, { id: 'narrow' }), A(PI * .07, PI, { id: 'bow' })];
  const rest = L - sumLen(cmds);
  const ins = new Instrument({
    name: 'ophicleide', ds: .006, M: 32, wall: .0012, yGround: -.11, dyeEdge: .012, wetW: .1, mp: { sr: 1.7, su: 1.05 },
    makeCmds: () => [...cmds.map(c => ({ ...c })), S(rest, { id: 'bell' })],
    boreFn: L => boreProfile({ L, r0: .0062, rb: .0080, leadLen: .45, cone: 3.2, F: .36, R: .105, gamma: .78 }),
    build(ins) {
      const bore = ins.boreFn(L);
      ins.holes = OPH.keys.map(k => { const s = holeS(L, k); return { k, ...toneHole(ins, s, Math.min(.016, .42 * bore(s)), true) }; });
      ins.onUpdate = () => { for (const h of ins.holes) placeHole(ins, h); };
    },
  });
  return ins;
}

// ───────────────────────── tubas ─────────────────────────
// mouthpiece heading +x: the leadpipe, a small bow, back through the valve block, then a spiral of bows of growing radius
// (straight legs between), the big bottom bow, and the bell branch running back past the bundle to the bell.
// Pistons stand across the plane (buttons up); each valve's loop lies flat above the bundle, drawn shorter than real.
export const TUBA = { L: 5.50, f1: 29.14, R: .22 };
export const TUBF = { L: 3.70, f1: 43.65, R: .17 };
export const VALVES = { 1: 2, 2: 1, 3: 3, 4: 5, 5: 7 };          // semitones each valve lowers (the 1835 fifth valve: drawn as 7)
export function tuba({ name, L, nv, R, legs, radii, bowR, mp, ground, bore }) {
  const vw = .03 + nv * .046, sV = .03 + .40 + PI * .045 + .06;
  const head = [S(.03, { id: 'lead0' }), S(.40, { id: 'lead' }), A(PI * .045, PI), S(.06), S(vw, { id: 'valves' }), S(.06)];
  const wraps = []; radii.forEach((r, i) => { wraps.push(A(PI * r, PI)); wraps.push(S(legs[i])); });
  const fixed = [...head, ...wraps, A(PI * bowR, PI, { id: 'bow' })];
  const rest = L - sumLen(fixed);
  const ins = new Instrument({
    name, ds: .008, M: 36, wall: .0014, yGround: ground, dyeEdge: .015, wetW: .12, mp,
    makeCmds: () => [...fixed.map(c => ({ ...c })), S(rest, { id: 'bell' })],
    boreFn: L => boreProfile({ L, ...bore, R }),
    build(ins) {
      ins.valves = [];
      for (let i = 0; i < nv; i++) {
        const id = i + 1, semi = VALVES[id], s = sV + .03 + i * .046;
        const real = L * (Math.pow(2, semi / 12) - 1), drawn = Math.min(.44, .1 + real * .2);
        const casing = ins.addExtra(new THREE.Mesh(cylinder(.017, -.034, .058, 36), ctrlMat()));
        const piston = ins.addExtra(new THREE.Mesh(cylinder(.0135, .058, .066, 32), ctrlMat()));
        const stem = new THREE.Mesh(cylinder(.003, .066, .094, 16), ctrlMat());
        const btn = new THREE.Mesh(cylinder(.0155, .094, .102, 36), ctrlMat());
        piston.add(stem, btn); ins.meshes.push(stem, btn);
        const P = samplePath(loopCmds(drawn, .014), 1, i % 2 ? -PI / 2 : PI / 2);
        const lt = new Tube(P.s.length, 24);
        lt.update(P, P.s.map(() => .0085), P.s.map(() => .0012), 0);
        const loop = ins.addExtra(new THREE.Mesh(lt.geo, makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .004, wetW: .03 })));
        ins.valves.push({ id, semi, s, real, drawn, Lloop: P.L, casing, piston, stem, btn, loop, side: i % 2 ? 1 : -1, y: .046 + .009 * i, press: 0 });
      }
      ins.onUpdate = () => {
        for (const v of ins.valves) {
          const a = ins.at(v.s);
          v.casing.position.set(a.x, 0, a.z); v.piston.position.set(a.x, -.024 * v.press, a.z);
          v.loop.position.set(a.x - .014 * v.side * 0, v.y, a.z); v.loop.rotation.y = 0;
        }
      };
    },
  });
  ins.sValves = sV;
  return ins;
}
export function tubaB() {
  return tuba({ name: 'tuba', L: TUBA.L, nv: 4, R: TUBA.R, radii: [.07, .10, .13], legs: [.55, .62, .68], bowR: .22,
    mp: { sr: 1.9, su: 1.05 }, ground: -.225, bore: { r0: .0085, rb: .0095, leadLen: .45, cone: 3.6, F: .62, gamma: .8 } });
}
export function tubaF() {
  return tuba({ name: 'tubaF', L: TUBF.L, nv: 5, R: TUBF.R, radii: [.065, .09], legs: [.48, .54], bowR: .18,
    mp: { sr: 1.8, su: 1.05 }, ground: -.175, bore: { r0: .0080, rb: .0090, leadLen: .45, cone: 3.0, F: .42, gamma: .8 } });
}
