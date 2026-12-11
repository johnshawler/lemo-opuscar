// The French horn film's instruments: a French hunting horn (trompe de chasse) in D, a hand horn (natural horn) in F, and the
// series' modern horn as a double horn in F/B♭ (B♭ horn with three rotary valves + the F wrap, switched by a thumb rotor).
// Each main path is exactly its instrument's length (the double horn: the B♭ path, plus the F wrap); layouts are simplified.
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


// ───────────────────────── coiled natural horns: a helix of quarter arcs, the bell leaving it on a tangent ─────────────────────────
// mouthpiece at x = −mpLen heading +x; the coil turns CCW (toward −z) round a centre at z = −R0, rising `rise` per turn;
// after nQ quarter turns a straight tail carries the flare out of the coil.
function coilHorn({ name, L, lead, R0, nQ, rise, bore, yGround, mp, wall = .0011, tailAng = 0 }) {
  const qLen = R0 * PI / 2, tail = L - lead - nQ * qLen;
  const ins = new Instrument({
    name, ds: .008, M: 32, wall, yGround, dyeEdge: .012, wetW: .1, mp,
    makeCmds: () => [S(lead, { id: 'lead' }), ...Array.from({ length: nQ }, () => A(qLen, PI / 2, { dy: rise / 4 })), tailAng ? A(tail, tailAng, { id: 'bell' }) : S(tail, { id: 'bell' })],
    boreFn: L => boreProfile({ L, ...bore }),
  });
  ins.coil = { R0, cx: 0, cz: -R0, nQ, tail };
  return ins;
}

// French hunting horn in D (trompe de chasse), the Dauphine of 1729: 4.545 m in two and a half turns, a hoop about 50 cm
// across (tube centre), worn over the shoulder and across the body; bell 25 cm, leaving the hoop on a tangent
export const HUNT = { L: 4.545, f1: 36.71 };
export function hunting() {
  return coilHorn({ name: 'hunting', L: HUNT.L, lead: .08, R0: .25, nQ: 10, rise: .032, yGround: -.125, tailAng: .75, mp: { sr: .95, su: .95 },
    bore: { r0: .0045, rb: .0058, leadLen: .10, cone: 1.0, F: .40, R: .125, gamma: .8 } });
}

// hand horn: a natural horn in F, 3.70 m in three and a quarter turns; bell 28 cm
export const NATH = { L: 3.70, f1: 43.65 };
export function handHorn() {
  return coilHorn({ name: 'handhorn', L: NATH.L, lead: .08, R0: .165, nQ: 13, rise: .03, yGround: -.142, mp: { sr: .95, su: .95 },
    bore: { r0: .0042, rb: .0052, leadLen: .10, cone: 1.0, F: .5, R: .14, gamma: .8 } });
}

// ───────────────────────── the modern horn: layout ─────────────────────────
// Laid out after Kanstul's parts drawing of its CFH285 single F horn, checked against a labelled photo of a double horn.
// Seen from the rotor caps: the mouthpiece outside the hoop; the leadpipe bends into the hoop band and runs clockwise over
// the top; the main tuning slide drops from the top of the hoop toward the rotors; a hairpin brings the air into the rotor
// row, which lies across the top of the hoop's inside, the valve slides hanging from it into the hoop; a U-turn under the
// row starts the inner loop (one oblong lap), which runs out onto the hoop; clockwise wraps grow from 13.5 to 15.7 cm in
// radius and the bell branch leaves at the lower right, a 30.5 cm bell at its end. Design frame: X right, Y up the
// picture, the hoop's centre at the origin; the instrument's local frame has x = X − X0, z = −(Y − Y0).
// The double horn in F/B♭ is the same horn with a thumb rotor at the head of the row and one wrap fewer on its B♭ side
// (2.77 m): its F side is that wrap (0.93 m, with the F tuning slide), which the thumb rotor switches in or out.
const D2R = PI / 180;
export function hornLayout({ L, double = false, rOut = .157, peel = -15, bellBend = -12, xR = 0, slideLeg = .018, yRow = .085, mirror = true }) {
  const cmds = [], marks = {};
  const jA = 50, rL0 = .141, rhoL = .045;
  const Y0 = rL0 * Math.sin((jA + 90) * D2R) - rhoL * (1 - Math.cos(jA * D2R));
  const X0 = rL0 * Math.cos((jA + 90) * D2R) - rhoL * Math.sin(jA * D2R) - .047;
  let X = X0, Y = Y0, th = 0, s = 0;
  const st = (len, o = {}) => { if (len <= 1e-6) return; cmds.push(S(len, o)); X += Math.cos(th) * len; Y += Math.sin(th) * len; s += len; };
  const arc = (rho, dDeg, o = {}) => {                 // + = left (CCW)
    const d = dDeg * D2R, len = Math.abs(d) * rho; if (len <= 1e-6) return;
    const sg = Math.sign(d), cx = X - sg * rho * Math.sin(th), cy = Y + sg * rho * Math.cos(th);
    th += d; X = cx + sg * rho * Math.sin(th); Y = cy - sg * rho * Math.cos(th);
    cmds.push(A(len, d, o)); s += len;
  };
  const mark = k => { marks[k] = { s, X, Y, th }; };
  const phi = () => Math.atan2(Y, X) / D2R, rad = () => Math.hypot(X, Y);
  const cwTo = (p, o = {}) => { let a0 = phi(); while (a0 < p) a0 += 360; arc(rad(), -(a0 - p), o); };
  // 1. leadpipe: in from the left, bending up into the hoop band (on top of the wraps), then clockwise over the top
  st(.047, { id: 'lead' }); arc(rhoL, jA, { id: 'lead', dy: .020 }); cwTo(97, { id: 'lead' });
  // 2. main tuning slide: a U dropping from the top of the hoop toward the rotors
  mark('slide0');
  arc(.010, -97, { id: 'mslide' }); st(slideLeg, { id: 'mslide' }); arc(.0115, 180, { id: 'mslide' }); st(slideLeg, { id: 'mslide' }); arc(.010, -100, { id: 'mslide' });
  mark('slide1');
  // 3. on round the top, then a hairpin into the rotor row, which runs west
  cwTo(55, { id: 'lead' });
  const rho = (rad() * Math.sin(phi() * D2R) - yRow) / (1 + Math.sin(phi() * D2R));
  arc(rho, -(th / D2R + 180), { id: 'hairpin', dy: -.020 });
  mark('row0');
  const rot = double ? [['T', .058], [1, .022], [2, -.014], [3, -.050]] : [[1, .040], [2, .004], [3, -.032]];
  const xEnd = double ? -.068 : -.050, rotS = {};
  for (const [id, x] of rot) rotS[id] = s + (X - x);
  st(X - xEnd, { id: 'valves' });
  mark('row1');
  // 4. a U-turn under the row onto the inner loop: one oblong lap, out onto the hoop at its left
  const xLo = -.085, rO = .050, rIn = -xLo + rO;
  arc((yRow - rO) / 2, 180, { id: 'turn', dy: -.010 });
  st(xR - X, { id: 'oblong' }); arc(rO, -180, { id: 'oblong' }); st(X - xLo, { id: 'oblong' }); arc(rO, -90, { id: 'oblong' });
  mark('hoop0');
  // 5. the wraps: as many whole turns as bring the F horn's bell branch out at `peel` with about 40 cm to the rim
  const fixed = s, fixedF = double ? fixed - .018 : fixed, rm = (rIn + rOut) / 2, LF = 3.70;
  let best = null;
  for (let n = 0; n < 5; n++) {
    let sw = phi() - peel; while (sw < 0) sw += 360; sw += 360 * n;
    const bl = LF - fixedF - sw * D2R * rm;
    if (bl > .28 && bl < .52 && (!best || Math.abs(bl - .40) < Math.abs(best.bl - .40))) best = { sw, bl };
  }
  const Phi = (best.sw - (double ? 360 : 0)) * D2R, nQ = Math.ceil(Phi / (PI / 2) - 1e-9);
  for (let k = 0; k < nQ; k++) {
    const a0 = k * PI / 2, a1 = Math.min(Phi, (k + 1) * PI / 2);
    arc(rIn + (rOut - rIn) * ((a0 + a1) / 2) / Phi, -(a1 - a0) / D2R, { id: 'hoop', dy: .010 / nQ });
  }
  mark('peel');
  // 6. the bell branch: a gentle curve, the flare at its end
  arc((L - s) / Math.abs(bellBend * D2R), bellBend, { id: 'bell' });
  mark('rim');
  const out = { cmds, marks, rotS, X0, Y0, row: { y: yRow, rot }, rIn, rOut };
  // the double horn's F side: from the thumb rotor up over the band, one clockwise turn with the F tuning slide dipping in
  // at the bottom, and back to the rotor; its radius is solved for 0.93 m
  if (double) {
    const xT = rot[0][1], th0 = Math.atan2(yRow, xT), rT = Math.hypot(xT, yRow);
    const fLoop = rF => {
      const c = []; let x = xT, y = yRow, t = th0, len = 0;
      const fs = (l, o = {}) => { c.push(S(l, o)); x += Math.cos(t) * l; y += Math.sin(t) * l; len += l; };
      const fa = (r, dd, o = {}) => { const d = dd * D2R, sg = Math.sign(d), cx = x - sg * r * Math.sin(t), cy = y + sg * r * Math.cos(t);
        t += d; x = cx + sg * r * Math.sin(t); y = cy - sg * r * Math.cos(t); c.push(A(Math.abs(d) * r, d, o)); len += Math.abs(d) * r; };
      const fph = () => Math.atan2(y, x) / D2R, fcw = p => { let a = fph(); while (a < p) a += 360; fa(Math.hypot(x, y), -(a - p)); };
      const rq = .010;
      fs(rF - rq - rT, { dy: .040 }); fa(rq, -90);
      fcw(-82); fa(.008, -90); fs(.030); fa(.009, 180); fs(.030); fa(.008, -90);          // F tuning slide
      fcw(th0 / D2R + 9); fa(rq, -90); fs(Math.max(.001, Math.hypot(x, y) - rT), { dy: -.040 });
      return { c, len };
    };
    let lo = .10, hi = .15;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fLoop(m).len < DH.LF - DH.LB) lo = m; else hi = m; }
    const F = fLoop((lo + hi) / 2);
    out.fLoop = { cmds: F.c, L: F.len, X: xT, Y: yRow, th: th0 };
  }
  // mirrored top to bottom (every turn reversed): the photo's hand, rotor caps toward the camera; the drawing is its mirror
  if (mirror) {
    const flip = c => c.t === 'A' ? { ...c, ang: -c.ang } : c;
    out.cmds = out.cmds.map(flip); out.Y0 = -out.Y0; out.row.y = -out.row.y;
    for (const m of Object.values(out.marks)) { m.Y = -m.Y; m.th = -m.th; }
    if (out.fLoop) { const f = out.fLoop; f.cmds = f.cmds.map(flip); f.Y = -f.Y; f.th = -f.th; }
  }
  out.my = mirror ? -1 : 1;
  return out;
}

// ───────────────────────── the double horn in F/B♭ ─────────────────────────
// The B♭ side (2.77 m = 3.70 m ÷ 2^(5/12)) is the main path; the F side adds one wrap (0.93 m), switched by the thumb rotor.
export const DH = { LB: 2.77, LF: 3.70, f1F: 43.65, f1B: 58.27 };
export const ROTORS = [{ id: 1, semi: 2, i: 0 }, { id: 2, semi: 1, i: 1 }, { id: 3, semi: 3, i: 2 }];
const uCmds = (L, R, sgn) => { const arc = PI * R, leg = (L - arc) / 2; return withSamples([S(leg), A(arc, sgn * PI), S(leg)], .003); };
export function doubleHorn() {
  const H = hornLayout({ L: DH.LB, double: true });
  const xL = X => X - H.X0, zL = Y => -(Y - H.Y0);
  const ins = new Instrument({
    name: 'double', ds: .007, M: 32, wall: .0012, yGround: -.165, dyeEdge: .012, wetW: .1,
    mp: { sr: .95, su: .95 },
    makeCmds: () => H.cmds.map(c => ({ ...c })),
    boreFn: L => boreProfile({ L, r0: .0040, rb: .0058, leadLen: H.marks.row0.s, cone: .9, F: .50, R: .1525 }),
    build(ins) {
      const ctrlMat = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
      ins.rotors = [];
      // valve slides: U-loops hanging from the rotors into the hoop, in front of the inner loop (drawn shorter than real)
      const LS = { 1: .24, 2: .15, 3: .27 }, RS = .0075, ySl = .012;
      const mkRotor = (id, X, loopLen) => {
        const casing = ins.addExtra(new THREE.Mesh(cylinder(.0125, -.016, .016, 36), ctrlMat()));
        const arm = ins.addExtra(new THREE.Mesh(boxGeo(.026, .0035, .006), ctrlMat()));      // the stop arm: turns with the rotor
        const cap = ins.addExtra(new THREE.Mesh(cylinder(.0085, .016, .0195, 32), ctrlMat()));
        let loop = null, Lloop = 0;
        if (loopLen) {
          const P = samplePath(uCmds(loopLen, RS, H.my), 1, -H.my * PI / 2);
          const lt = new Tube(P.s.length, 24);
          lt.update(P, P.s.map(() => .0052), P.s.map(() => .0011), 0);
          loop = ins.addExtra(new THREE.Mesh(lt.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .004, wetW: .03 })));
          loop.position.set(xL(X - RS), ySl, zL(H.row.y - H.my * .010));
          Lloop = P.L;
        }
        const r = { id, s: H.rotS[id], casing, arm, cap, loop, Lloop, turn: 0 };
        ins.rotors.push(r); return r;
      };
      for (const [id, X] of H.row.rot) { const r = mkRotor(id, X, LS[id] || 0); if (id === 'T') ins.thumb = r; }
      // the F side: one more wrap, from the thumb rotor and back to it
      const F = H.fLoop, PC = samplePath(withSamples(F.cmds.map(c => ({ ...c })), .006), 1, F.th);
      const ct = new Tube(PC.s.length, 24); ct.update(PC, PC.s.map(() => .0056), PC.s.map(() => .0011), 0);
      ins.fcoil = ins.addExtra(new THREE.Mesh(ct.geo, makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .006, wetW: .05 })));
      ins.fcoil.position.set(xL(F.X), 0, zL(F.Y));
      ins.fcoilL = PC.L;
      // (kept for the film: a stub inside the thumb rotor's casing)
      ins.fpipe = ins.addExtra(new THREE.Mesh(cylinder(.004, -.004, .004, 12), makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .004 })));
      ins.fpipe.position.set(xL(F.X), 0, zL(F.Y));
      ins.buildPipe = () => {};
      ins.onUpdate = () => {
        for (const r of ins.rotors) {
          const p = ins.at(r.s);
          r.casing.position.set(p.x, p.y, p.z); r.cap.position.set(p.x, p.y, p.z);
          r.arm.position.set(p.x, p.y + .0215, p.z); r.arm.rotation.set(0, p.th + PI / 2 * r.turn, 0);
        }
      };
    },
  });
  ins.sValves = H.marks.row0.s; ins.layout = H;
  return ins;
}

// ───────────────────────── the player's right hand (control), cupped; it sits in a bell ─────────────────────────
// local: the bell's axis along x (+x out of the bell); the hand stands on its edge (palm normal along z), four fingers
// together into the bell, thumb along the top; the forearm leaves the rim to the side (+z), as a player's arm does
export function hand() {
  const g = new THREE.Group(), mat = makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .003 });
  const parts = [
    [ellipsoid(.042, .040, .013, 32, 16), [-.03, 0, 0], [0, 0, 0]],                // palm
    [ellipsoid(.020, .036, .015, 24, 12), [.01, -.004, .004], [0, 0, 0]],           // heel of the hand
    [ellipsoid(.034, .026, .020, 24, 12), [.035, -.004, .02], [0, -.6, 0]],         // wrist
    [ellipsoid(.085, .027, .023, 32, 16), [.085, -.006, .085], [0, -.85, 0]],       // forearm, out to the side
    [ellipsoid(.032, .011, .011, 24, 12), [-.036, .044, .006], [0, .1, .32]],       // thumb, along the top
  ];
  [[.026, .040], [.009, .044], [-.008, .041], [-.024, .033]].forEach(([y, l]) =>      // index … little finger
    parts.push([ellipsoid(l, .0095, .0095, 20, 10), [-.07 - l * .92, y, .004], [0, .12, 0]]));
  const meshes = parts.map(([geo, p, r]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); g.add(m); return m; });
  g.userData.meshes = meshes; g.userData.mat = mat;
  return g;
}
