// The French horn film's instruments: a French hunting horn (trompe de chasse) in D, a hand horn (natural horn) in F, and the
// series' modern horn as a double horn in F/B♭ (B♭ horn with three rotary valves + the F coil, switched by a thumb rotor).
// Each main path is exactly its instrument's length (the double horn: the B♭ path, plus the F coil); layouts are simplified.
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

// ───────────────────────── the double horn in F/B♭ ─────────────────────────
// The hoop of the series' horn: from the mouthpiece the leadpipe runs round the outside, turns in and rises over the wraps to
// the rotors, U-turns down onto the innermost wrap, spirals outward and the bell grows out of the last wrap. Here the hoop is
// the B♭ horn (2.77 m = 3.70 m ÷ 2^(5/12)); the F coil (0.93 m, two turns inside the hoop) is the rest of the F horn.
// The thumb rotor sends the air through the F coil (up: F horn, 3.70 m) or past it (pressed: B♭ horn, 2.77 m).
export const DH = { LB: 2.77, LF: 3.70, f1F: 43.65, f1B: 58.27, a: .06, Rl: .19, phi1: PI / 3, rt: .045, dy: .034, r0: .12, pitch: .028, W: 1.75,
  dIn: .075, valves: .10, bellS: .20, bellK: .5 };
export const ROTORS = [{ id: 1, semi: 2, i: 0 }, { id: 2, semi: 1, i: 1 }, { id: 3, semi: 3, i: 2 }];
export function doubleHorn() {
  const { LB: L, a, Rl, phi1, rt, dy, r0, pitch, W, dIn, valves, bellS, bellK } = DH;
  const rho = (rt + r0) / 2, D = Rl - rt;
  const head = [S(a), A(Rl * phi1, phi1, { id: 'lead' }), A(rt * PI / 2, PI / 2, { dy }), S(dIn), S(valves, { id: 'valves' }), S(D - dIn - valves), A(PI * rho, PI, { dy: -dy })];
  const wraps = []; const nA = Math.round(W * 4);
  for (let k = 0; k < nA; k++) { const r = r0 + pitch * (k + .5) / 4; wraps.push(A(r * PI / 2, PI / 2)); }
  const rOut = r0 + pitch * W, la = L - sumLen(head) - sumLen(wraps) - bellS;
  const sValves = a + Rl * phi1 + rt * PI / 2 + dIn;
  const ins = new Instrument({
    name: 'double', ds: .007, M: 32, wall: .0012, yGround: -.155, dyeEdge: .012, wetW: .1,
    mp: { sr: .95, su: .95 },
    makeCmds: () => [...head, ...wraps, A(la, la / rOut * bellK, { id: 'bell' }), S(bellS)].map(c => ({ ...c })),
    boreFn: L => boreProfile({ L, r0: .0040, rb: .0058, leadLen: sValves, cone: .9, F: .52, R: .152 }),
    build(ins) {
      const ctrlMat = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
      ins.rotors = [];
      const RS = .008, LS = { 1: .14, 2: .10, 3: .18 };            // valve loops (drawn shorter than their real lengths)
      const mkRotor = (id, s, loopLen) => {
        const casing = ins.addExtra(new THREE.Mesh(cylinder(.0125, -.016, .016, 36), ctrlMat()));
        const arm = ins.addExtra(new THREE.Mesh(boxGeo(.026, .0035, .006), ctrlMat()));      // the stop arm: turns with the rotor
        const cap = ins.addExtra(new THREE.Mesh(cylinder(.0085, .016, .0195, 32), ctrlMat()));
        let loop = null, Lloop = 0;
        if (loopLen) {
          const P = samplePath(loopCmds(loopLen, RS), 1, PI / 2);
          const lt = new Tube(P.s.length, 24);
          lt.update(P, P.s.map(() => .005), P.s.map(() => .0011), 0);
          loop = ins.addExtra(new THREE.Mesh(lt.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .004, wetW: .03 })));
          Lloop = P.L;
        }
        const r = { id, s, casing, arm, cap, loop, Lloop, turn: 0 };
        ins.rotors.push(r); return r;
      };
      for (const v of ROTORS) mkRotor(v.id, sValves + .02 + v.i * .03, LS[v.id]);
      ins.thumb = mkRotor('T', sValves - .028, 0);
      // the F coil: one turn (0.93 m) lying over the hoop, 7 cm above it; joined to the thumb rotor by a short pipe
      const RC = DH.LF - DH.LB, rc = RC / (2 * PI), cmds = withSamples(Array.from({ length: 4 }, () => A(rc * PI / 2, PI / 2)), .006);
      const PC = samplePath(cmds, 1, 0);
      const ct = new Tube(PC.s.length, 24); ct.update(PC, PC.s.map(() => .0056), PC.s.map(() => .0011), 0);
      ins.fcoil = ins.addExtra(new THREE.Mesh(ct.geo, makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .006, wetW: .05 })));
      ins.fcoilL = PC.L; ins.fcoilR = rc; ins.fcoilY = .07;
      ins.fpipe = null;
      ins.onUpdate = () => {
        for (const r of ins.rotors) {
          const p = ins.at(r.s);
          r.casing.position.set(p.x, p.y, p.z); r.cap.position.set(p.x, p.y, p.z);
          r.arm.position.set(p.x, p.y + .0215, p.z); r.arm.rotation.set(0, p.th + PI / 2 * r.turn, 0);
          if (r.loop) { r.loop.position.set(p.x + RS * Math.cos(p.th), p.y, p.z - RS * Math.sin(p.th)); r.loop.rotation.y = p.th; }
        }
        // the hoop's centre: the mean of the first full turn of the wraps
        const P = ins.P, s0 = sumLen(head), s1 = s0 + sumLen(wraps.slice(0, 4));
        let cx = 0, cz = 0, n = 0; for (let i = 0; i < P.s.length; i++) if (P.s[i] >= s0 && P.s[i] < s1) { cx += P.x[i]; cz += P.z[i]; n++; }
        cx /= n; cz /= n; ins.hoop = { cx, cz };
        // the coil starts on the side nearest the thumb rotor: local start (0,0) heading +x, local centre (0, −rc)
        const t = ins.at(ins.thumb.s), ang = Math.atan2(t.z - cz, t.x - cx), rc = ins.fcoilR;
        const ry = PI / 2 - ang; ins.fcoil.rotation.set(0, ry, 0);
        const lc = new THREE.Vector3(0, 0, -rc).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        ins.fcoil.position.set(cx - lc.x, ins.fcoilY, cz - lc.z);
        const sx = cx + rc * Math.cos(ang), sz = cz + rc * Math.sin(ang);
        ins.fstart = { x: sx, z: sz, rotor: t };
      };
      // the joining pipe: a short riser from the thumb rotor's cap up into the coil
      ins.buildPipe = () => {
        if (ins.fpipe) return;
        const t = ins.fstart.rotor;
        ins.fpipe = ins.addExtra(new THREE.Mesh(cylinder(.0048, t.y + .012, ins.fcoilY + .002, 20), makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .004 })));
        ins.fpipe.position.set(ins.fstart.x, 0, ins.fstart.z);
      };
    },
  });
  ins.sValves = sValves;
  ins.update(1); ins.buildPipe();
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
