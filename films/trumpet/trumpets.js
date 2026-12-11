// The trumpet film's instruments: Tutankhamun's silver trumpet, a natural trumpet in D (folding from a straight tube into
// its loop; optionally with the keys of 1796) and the series' modern B♭ trumpet with three piston valves.
// Each main path is exactly its instrument's length; layouts are simplified and planar.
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
    // the shadow strip: narrower where an instrument asks (tight bends inside valve casings would fold it)
    this.rib.update(P, rO.map((r, i) => this.ribW ? this.ribW(P.s[i], r) : r * 1.35 + .004), this.yGround, [.004, .006]);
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

// ───────────────────────── Tutankhamun's silver trumpet (c. 1323 BC) ─────────────────────────
// a straight conical tube, 57.2 cm long, with a thickened mouth ring and a flaring bell (8.2 cm), a band where bell meets tube
export const TUT = { L: .572, f1: 311.13 };          // f1: idealised ladder (E♭4, n × f1), for the drawing only
export function tut() {
  const L = TUT.L;
  const ins = new Instrument({
    name: 'tut', ds: .003, M: 36, wall: .0008, yGround: -.044, dyeEdge: .005, wetW: .035,
    mp: { sr: 1.05, su: .24 },
    makeCmds: () => [S(L, { id: 'tube' })],
    boreFn: L => boreProfile({ L, r0: .0066, rb: .0072, leadLen: .03, cone: .85, F: .19, R: .041, gamma: .95 }),
    build(ins) {
      const bore = ins.boreFn(L), s0 = L - .205, prof = [];
      for (let k = 0; k <= 6; k++) { const u = k / 6 * .016; prof.push([u, bore(s0 + u) + ins.wall + .0014 + .0006 * Math.sin(k / 6 * PI)]); }
      ins.band = bandAt(ins, s0, prof, makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .004 }));
      ins.onUpdate = () => { placeOn(ins, ins.band, s0); ins.band.visible = ins.ws > .999; };
    },
  });
  return ins;
}

// ───────────────────────── natural trumpet in D (after a 17th-century Nuremberg trumpet) ─────────────────────────
// 2.08 m of tube folded into a loop about 70 cm long (80 cm with the mouthpiece): mouthpipe yard forward, first bow, middle
// yard back, second bow, bell yard forward past the first bow, beside the mouthpipe and raised over it (on a real trumpet
// the two lie side by side), a ball on the bell yard, a garland at the bell. Bows 2–3 cm in radius, bell 10.6 cm. Winds from straight (w = 0) to the
// loop (w = 1): the fold of the 1400s. Optional keys (the keyed trumpet, 1796): five holes on the bell yard, each the ideal
// length for 1…5 semitones up (s = L · 2^(−k/12)), with a pad, a lever and a touch-piece.
export const NAT = { L: 2.08, R1: .032, R2: .022, e: .04, p: .08, lift: .016, f1: 73.42 };
export const keyS = k => NAT.L * Math.pow(2, -k / 12);
export function natural({ keys = false } = {}) {
  const { L, R1, R2, e, p, lift } = NAT;
  const m = (L - e - p - PI * R1 - PI * R2) / 3, a = m + e, b = m + p;     // bow 2 sits e ahead of the mouthpipe's start; the bell p past bow 1
  const ins = new Instrument({
    name: keys ? 'keyed' : 'natural', ds: .005, M: 32, wall: .001, yGround: -.062, dyeEdge: .01, wetW: .08,
    mp: { sr: 1.08, su: 1.0 }, stagger: .35,
    makeCmds: () => [S(a, { id: 'mpipe' }), A(PI * R1, PI, { id: 'bow1' }), S(m, { id: 'middle' }), A(PI * R2, PI, { id: 'bow2', dy: lift }), S(b, { id: 'bell' })],
    boreFn: L => boreProfile({ L, r0: .0050, rb: .0055, leadLen: .16, cone: .28, F: .30, R: .053, gamma: .78 }),
    build(ins) {
      const bore = ins.boreFn(L), transMat = () => makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .004 });
      // the ball (boss) on the bell yard, and a ferrule each side
      const sB = L - b * .52, rT = bore(sB) + ins.wall;
      const ball = []; for (let k = 0; k <= 12; k++) { const u = k / 12; ball.push([u * .046, rT + .0115 * Math.pow(Math.sin(u * PI), .85)]); }
      ins.ball = bandAt(ins, sB, ball, transMat());
      // garland: a wide band behind the bell rim
      const sG = L - .075, gar = []; for (let k = 0; k <= 8; k++) { const u = k / 8 * .034; gar.push([u, bore(sG + u) + ins.wall + .0018]); }
      ins.garland = bandAt(ins, sG, gar, transMat());
      const fer = s => { const p = []; for (let k = 0; k <= 4; k++) { const u = k / 4 * .022; p.push([u, bore(s + u) + ins.wall + .0012]); } return bandAt(ins, s, p, transMat()); };
      ins.ferrules = [a - .05, a + PI * R1 + m - .03, L - b + .02].map(s => fer(s));
      ins.bands = [ins.ball, ins.garland, ...ins.ferrules];
      ins.sBall = sB;
      // keys
      ins.keys = [];
      if (keys) {
        for (let k = 1; k <= 5; k++) {
          const s = keyS(k);
          const grp = new THREE.Group(); ins.extras.add(grp);
          const mat = makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
          const holeMat = makeMat({ colA: PAL.ink, colB: PAL.ink, edge: .002 });
          const hole = new THREE.Mesh(cylinder(.0044, 0, .0006, 24), holeMat);
          const pivot = new THREE.Group();                    // the pad and lever rock about a post just behind the pad
          const pad = new THREE.Mesh(cylinder(.0068, 0, .0032, 28), mat);
          const lever = new THREE.Mesh(boxGeo(.064, .0022, .0034), mat);
          const touch = new THREE.Mesh(boxGeo(.012, .0028, .010), mat);
          const post = new THREE.Mesh(cylinder(.0016, 0, .006, 12), mat);
          pad.position.set(.012, 0, 0); lever.position.set(-.020, .0026, 0); touch.position.set(-.052, .0034, 0);
          pivot.add(pad, lever, touch); grp.add(hole, pivot, post);
          for (const x of [hole, pad, lever, touch, post]) { ins.meshes.push(x); ins.extraMeshes.push(x); }
          ins.keys.push({ k, s, grp, pivot, pad, hole, post, mat, open: 0 });
        }
      }
      ins.onUpdate = () => {
        const sw = ins.ws > .999;
        placeOn(ins, ins.ball, sB); placeOn(ins, ins.garland, sG);
        ins.ferrules.forEach((f, i) => placeOn(ins, f, f.userData.s0));
        for (const bnd of ins.bands) bnd.visible = sw;
        for (const kk of ins.keys) {
          const p = ins.at(kk.s), r = bore(kk.s) + ins.wall;
          kk.grp.position.set(p.x, p.y, p.z); kk.grp.rotation.set(0, p.th, 0);
          kk.hole.position.set(0, r - .0004, 0);
          kk.pivot.position.set(-.012, r + .0012, 0);
          kk.pivot.rotation.z = .42 * kk.open;            // open: the pad lifts off its hole
          kk.post.position.set(-.012, r - .002, 0);
        }
      };
    },
  });
  ins.m = m; ins.b = b; ins.sBellYard = L - b;
  return ins;
}

// ───────────────────────── modern B♭ trumpet (the series model) ─────────────────────────
// Laid out from a side elevation of a Yamaha YTR-8335 (research notes, trumpet Q1–Q2), checked against Yamaha's labelled
// parts photo: seen from the player's right, bell to the right, valve buttons up. Mouthpiece → leadpipe, straight forward
// in front of the valve casings → main tuning slide (the U under the bell) → back, low, into valve 3 → valves 3, 2, 1 →
// bell tail → the bell bow beside the mouthpiece receiver → bell pipe along the top, behind the casings → bell.
// Slide 1 points back toward the player (thumb saddle), slide 3 forward toward the bell (finger ring), slide 2 is the short
// U on the front of valve 2. The 1.48 m includes the 8.8 cm mouthpiece: the tube from the receiver is 1.39 m, which puts the
// layout at 1.04 × the photo estimate. Each valve's slide is the ideal length for its semitones.
export const TR = {
  L: 1.48, f1: 116.54,
  valves: [                 // air passes 3, then 2, then 1; loop = ideal added length for 3 / 1 / 2 semitones
    { id: 3, semi: 3, loop: 1.48 * (Math.pow(2, 3 / 12) - 1) },
    { id: 2, semi: 1, loop: 1.48 * (Math.pow(2, 1 / 12) - 1) },
    { id: 1, semi: 2, loop: 1.48 * (Math.pow(2, 2 / 12) - 1) },
  ],
};
// a closed solid of revolution along local +y from a list of [y, r] corners (casings with their caps)
function lathY(pts, M = 36) {
  const prof = []; for (let i = 0; i < pts.length - 1; i++) prof.push([pts[i], pts[i + 1]]);
  const g = lathe(prof, M); g.rotateZ(PI / 2); g.attributes.aC.array.fill(0);
  return g;
}
// a thin tube (wire, rod, small slide) along a sampled path
function wire(P, r, mat) {
  const t = new Tube(P.s.length, 16); t.update(P, P.s.map(() => r), P.s.map(() => r * .45), 0);
  return new THREE.Mesh(t.geo, mat);
}
// a U: two legs and a half turn (sgn +1 turns left of the heading, −1 right), legs ending where they began
const uCmds = (L, R, sgn) => { const arc = PI * R, leg = (L - arc) / 2; return withSamples([S(leg), A(arc, sgn * PI), S(leg)], .003); };
export function trumpet() {
  const mm = .001, X0 = 27;                        // the tube starts 27 mm inside the receiver: mouthpiece rim at x = −61
  const rq = 4, dz = 50;                           // inside casings 3 and 2 the air runs 50 mm along the piston
  // depth of each run (mm, + toward the camera): leadpipe in front of the casings, bell pipe behind them
  const dep = { lead: 0, low: -12.5, cas: -17.5, tail: -25.5, bell: -35, s1: -12.5, s3: -25.5 };
  const lay = k => ({ k, R1: 27 * k, R2: 33.5 * k, X3: 194 * k, X2: 170.5 * k, X1: 147 * k, Xc0: 343 * k, Xbc: 40.5 * k, Xrim: 481 * k });
  const headOf = g => {
    const q = v => v * mm;
    return [
      S(q(g.Xc0 - X0), { id: 'lead' }),
      A(q(PI * g.R1), -PI, { id: 'tslide', dy: q(dep.low - dep.lead) }),
      S(q(g.Xc0 - g.X3 - rq - 25)), S(q(25), { dy: q(dep.cas - dep.low) }),
      A(q(PI / 2 * rq), -PI / 2, { id: 'v3' }), S(q(dz - 2 * rq), { id: 'v3' }), A(q(PI / 2 * rq), PI / 2, { id: 'v3' }),
      S(q(g.X3 - g.X2 - 2 * rq)),
      A(q(PI / 2 * rq), PI / 2, { id: 'v2' }), S(q(dz - 2 * rq), { id: 'v2' }), A(q(PI / 2 * rq), -PI / 2, { id: 'v2' }),
      S(q(g.X2 - rq - g.X1 + 12)), S(q(25), { dy: q(dep.tail - dep.cas) }), S(q(g.X1 - 37 - g.Xbc)),
      A(q(PI * g.R2), -PI, { id: 'bow', dy: q(dep.bell - dep.tail) }),
    ];
  };
  // scale k: the tube from the receiver (1.48 m less the mouthpiece) ends at the rim, x = 481 k
  const Lt = TR.L - .088, tot = k => { const g = lay(k); return sumLen(headOf(g)) + (g.Xrim - g.Xbc) * mm; };
  const G = lay(1 + (Lt - tot(1)) / (tot(1.1) - tot(1)) * .1), head = headOf(G);
  const sAt = i => sumLen(head.slice(0, i));
  const iV3 = head.findIndex(c => c.id === 'v3'), iV2 = head.findIndex(c => c.id === 'v2');
  const sV3a = sAt(iV3), sV2b = sAt(iV2 + 3);
  const sOf = { 3: sAt(iV3 + 1) + (dz - 2 * rq) * mm / 2, 2: sAt(iV2 + 1) + (dz - 2 * rq) * mm / 2, 1: sAt(iV2 + 3) + (G.X2 - rq - G.X1) * mm };
  const xL = X => (X - X0) * mm, zL = Y => -Y * mm, yL = D => D * mm;      // layout (mm) → local metres
  const ins = new Instrument({
    name: 'trumpet', ds: .004, M: 32, wall: .0008, yGround: -.105, dyeEdge: .006, wetW: .05,
    ribW: (s, r) => s > sV3a - .003 && s < sV2b + .003 ? .0034 : r * 1.35 + .004,
    mp: { sr: 1, su: 1 },
    makeCmds: () => [...head.map(c => ({ ...c })), S(Lt - sumLen(head), { id: 'bell' })],
    boreFn: L => boreProfile({ L, r0: .0045, rb: .0058, leadLen: .30, cone: 0, F: .32, R: .0615, gamma: 1.1 }),   // narrow past the valves, then a sharp flare
    build(ins) {
      ins.valveParts = [];
      const up = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1));
      const ctrl = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
      const metal = () => makeMat({ colA: PAL.neutral, colB: PAL.neutral, edge: .002 });
      const loopMat = () => makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .004, wetW: .03 });
      const XC = { 1: G.X1, 2: G.X2, 3: G.X3 }, rL = .0056;
      const V = new THREE.Vector3();
      TR.valves.forEach(v => {
        // casing (with its caps), piston top, stem and button: a group whose +y runs up the picture (local −z)
        const grp = new THREE.Group(); grp.quaternion.copy(up); grp.position.set(xL(XC[v.id]), yL(dep.cas), 0); ins.extras.add(grp);
        const casing = new THREE.Mesh(lathY([[-.089, 0], [-.089, .0112], [-.080, .0112], [-.080, .0100], [.015, .0100], [.015, .0112], [.022, .0112], [.022, 0]]), ctrl());
        const piston = new THREE.Mesh(cylinder(.0068, .022, .026, 28), ctrl());
        const stem = new THREE.Mesh(cylinder(.0022, .026, .036, 16), ctrl());
        const btn = new THREE.Mesh(cylinder(.0083, .036, .041, 36), ctrl());
        piston.add(stem, btn); grp.add(casing, piston);
        for (const m of [casing, piston, stem, btn]) { ins.meshes.push(m); ins.extraMeshes.push(m); }
        // the valve slide, its ideal length
        let P, loop;
        if (v.id === 1) {          // back toward the player, legs 18 mm apart, below the leadpipe and in front of the bell tail
          P = samplePath(uCmds(v.loop, .009, 1), 1, PI);
          loop = ins.addExtra(wire(P, rL, loopMat())); loop.position.set(xL(G.X1), yL(dep.s1), zL(-46 * G.k));
        } else if (v.id === 3) {   // forward toward the bell, inside the main slide's U, legs 14.4 mm apart
          P = samplePath(uCmds(v.loop, .0072, -1), 1, 0);
          loop = ins.addExtra(wire(P, rL, loopMat())); loop.position.set(xL(G.X3), yL(dep.s3), zL(-35 * G.k));
        } else {                   // the short U on the front of valve 2: toward the camera, tipped 35° down the picture
          P = samplePath(uCmds(v.loop, .006, 1), 1, 0);
          loop = ins.addExtra(wire(P, rL * .92, loopMat()));
          const a = 35 * PI / 180, ex = new THREE.Vector3(0, Math.cos(a), Math.sin(a)), ez = new THREE.Vector3(1, 0, 0), ey = ez.clone().cross(ex);
          loop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez));
          loop.position.set(xL(G.X2) + .006, yL(dep.cas), zL(-55));
        }
        const im = P.s.findIndex(s => s >= v.loop / 2);
        V.set(P.x[im], P.y[im], P.z[im]).applyQuaternion(loop.quaternion).add(loop.position);
        ins.valveParts.push({
          v, s: sOf[v.id], grp, casing, piston, stem, btn, loop, Lloop: v.loop,
          port: { x: xL(XC[v.id]), z: .0625 },                   // (kept for the films: port.z − .1035 is the button top)
          btnTop: { x: xL(XC[v.id]), y: yL(dep.cas), z: -.041 },
          loopTip: { x: V.x, y: V.y, z: V.z },
        });
      });
      // the fittings, in plain metal: receiver sleeve, finger hook, thumb saddle, third-slide ring, main-slide brace
      const fit = m => { m.userData.nocut = true; return ins.addExtra(m); };
      fit(new THREE.Mesh(lathe([[[xL(0), .0068], [xL(0), .0076]], [[xL(0), .0076], [xL(45), .0076]], [[xL(45), .0076], [xL(45), .0068]]], 36), metal()));
      const hook = fit(wire(samplePath(withSamples([S(.020), A(PI * .0045, PI), S(.003)], .002), 1, PI / 2), .0013, metal()));
      hook.position.set(xL(217 * G.k), yL(dep.lead), zL(5));
      const sad = fit(wire(samplePath(withSamples([S(.008), A(PI * .006, PI), S(.008)], .002), 1, -PI / 2), .0012, metal()));
      sad.position.set(xL(120 * G.k) - .006, yL(dep.s1), zL(-17));
      const sadStem = fit(wire(samplePath(withSamples([S(.012)], .002), 1, -PI / 2), .0013, metal()));
      sadStem.position.set(xL(120 * G.k), yL(dep.s1), zL(-31));
      const ring = fit(wire(samplePath(withSamples([A(2 * PI * .0082, 2 * PI)], .002), 1, 0), .0013, metal()));
      ring.position.set(xL(236 * G.k), yL(dep.s3), zL(-35 * G.k + rL * 1000 + 1.3));
      // brace: bell pipe down to the main slide's lower leg (they are at different depths, so it leans)
      const b0 = new THREE.Vector3(xL(330 * G.k), yL(dep.bell), zL(13 * G.k)), b1 = new THREE.Vector3(xL(330 * G.k), yL(dep.low), zL(-54 * G.k));
      const rod = fit(new THREE.Mesh(cylinder(.0015, 0, b0.distanceTo(b1), 12), metal()));
      rod.position.copy(b0); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b1.clone().sub(b0).normalize());
    },
  });
  ins.sValves = sV3a; ins.layout = G;
  return ins;
}

// ideal ladders (MIDI numbers, fractional) for a tube with fundamental f1, rungs n = n0…n1
export const midiOf = f => 69 + 12 * Math.log2(f / 440);
export const ladder = (f1, n0, n1, shift = 0) => { const r = []; for (let n = n0; n <= n1; n++) r.push({ n, m: midiOf(n * f1) + shift }); return r; };
