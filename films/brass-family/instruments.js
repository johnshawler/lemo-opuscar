// The four instruments, built from published tube lengths (trumpet 1.48 m, tenor trombone 2.70 m, horn in F 3.70 m,
// B♭ tuba 5.50 m). Each main path is exactly its instrument's length; wrap layouts are simplified and planar.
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

// ───────────────────────── trumpet ─────────────────────────
// The series' B♭ trumpet, laid out from a side elevation of a Yamaha YTR-8335 (as in the trumpet film): seen from the
// player's right, bell to the right, valve buttons up the picture. Mouthpiece → leadpipe in front of the casings → main
// tuning slide (the U under the bell) → back, low, into valve 3 → valves 3, 2, 1 → bell tail → the bell bow beside the
// receiver → bell pipe along the top, behind the casings → bell. Slide 1 points back toward the player, slide 3 forward,
// slide 2 is the short U on the front of valve 2. The 1.48 m includes the 8.8 cm mouthpiece; each slide is its ideal length.
export const TR = {
  L: 1.48,
  valves: [                 // air passes 3, then 2, then 1; loop = ideal added length for 3 / 1 / 2 semitones
    { id: 3, loop: 1.48 * (Math.pow(2, 3 / 12) - 1) },
    { id: 2, loop: 1.48 * (Math.pow(2, 1 / 12) - 1) },
    { id: 1, loop: 1.48 * (Math.pow(2, 2 / 12) - 1) },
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
// a U: two legs and a half turn (sgn +1 turns left of the heading, −1 right)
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
    boreFn: L => boreProfile({ L, r0: .0045, rb: .0058, leadLen: .30, cone: 0, F: .32, R: .0615, gamma: 1.1 }),
    build(ins) {
      ins.valveParts = [];
      const up = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1));
      const ctrl = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
      const metal = () => makeMat({ colA: PAL.neutral, colB: PAL.neutral, edge: .002 });
      const loopMat = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .004, wetW: .03 });
      const XC = { 1: G.X1, 2: G.X2, 3: G.X3 }, rL = .0056;
      const V = new THREE.Vector3();
      TR.valves.forEach(v => {
        // casing (with its caps), piston top, stem and button: a group whose +y runs up the picture (local −z)
        const grp = new THREE.Group(); grp.quaternion.copy(up); grp.position.set(xL(XC[v.id]), yL(dep.cas), 0); ins.extras.add(grp);
        const casing = new THREE.Mesh(lathY([[-.089, 0], [-.089, .0112], [-.080, .0112], [-.080, .0100], [.015, .0100], [.015, .0112], [.022, .0112], [.022, 0]]), ctrl());
        const piston = new THREE.Mesh(cylinder(.0068, .022, .026, 28), ctrl()); piston.userData.nocut = true;
        const stem = new THREE.Mesh(cylinder(.0022, .026, .036, 16), makeMat({ colA: PAL.neutral })); stem.userData.nocut = true;
        const btn = new THREE.Mesh(cylinder(.0083, .036, .041, 36), makeMat({ colA: PAL.neutral })); btn.userData.nocut = true;
        piston.add(stem, btn); grp.add(casing, piston);
        for (const m of [casing, piston, stem, btn]) { ins.meshes.push(m); ins.extraMeshes.push(m); }
        // the valve slide, its ideal length
        let P, loop;
        if (v.id === 1) {          // back toward the player, below the leadpipe and in front of the bell tail
          P = samplePath(uCmds(v.loop, .009, 1), 1, PI);
          loop = ins.addExtra(wire(P, rL, loopMat())); loop.position.set(xL(G.X1), yL(dep.s1), zL(-46 * G.k));
        } else if (v.id === 3) {   // forward toward the bell, inside the main slide's U
          P = samplePath(uCmds(v.loop, .0072, -1), 1, 0);
          loop = ins.addExtra(wire(P, rL, loopMat())); loop.position.set(xL(G.X3), yL(dep.s3), zL(-35 * G.k));
        } else {                   // the short U on the front of valve 2: toward the camera, tipped 35° down the picture
          P = samplePath(uCmds(v.loop, .006, 1), 1, 0);
          loop = ins.addExtra(wire(P, rL * .92, loopMat()));
          const a = 35 * PI / 180, ex = new THREE.Vector3(0, Math.cos(a), Math.sin(a)), ez = new THREE.Vector3(1, 0, 0), ey = ez.clone().cross(ex);
          loop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez));
          loop.position.set(xL(G.X2) + .006, yL(dep.cas), zL(-55));
        }
        loop.userData.nocut = true;
        const im = P.s.findIndex(s => s >= v.loop / 2);
        V.set(P.x[im], P.y[im], P.z[im]).applyQuaternion(loop.quaternion).add(loop.position);
        ins.valveParts.push({
          v, s: sOf[v.id], grp, casing, piston, stem, btn, loop, Lloop: v.loop,
          port: { x: xL(XC[v.id]), z: .0625 },                   // the casing's lower port level (port.z − .1035: the button top)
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
      const b0 = new THREE.Vector3(xL(330 * G.k), yL(dep.bell), zL(13 * G.k)), b1 = new THREE.Vector3(xL(330 * G.k), yL(dep.low), zL(-54 * G.k));
      const rod = fit(new THREE.Mesh(cylinder(.0015, 0, b0.distanceTo(b1), 12), metal()));
      rod.position.copy(b0); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b1.clone().sub(b0).normalize());
      // lips (energy): two pads at the rim
      const lipG = ellipsoid(.0075, .0068, .017, 32, 16);
      ins.lipU = ins.add(new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .003 })));
      ins.lipL = ins.add(new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .003 })));
      ins.lipU.userData.nocut = ins.lipL.userData.nocut = true;
      ins.lipU.visible = ins.lipL.visible = false;
    },
  });
  ins.sValves = sV3a; ins.layout = G;
  return ins;
}

// ───────────────────────── trombone ─────────────────────────
// slide travel for position n follows the acoustic length (2.97 m for 2.70 m of tube): 7th position 61.5 cm out
export const TB = { L: 2.70, LA: 2.97, pos: n => TB.LA * (Math.pow(2, (n - 1) / 12) - 1) / 2 };
export function trombone() {
  const Rc = .045, Rb = .11;
  const gap = .32, fixed = .70 * 2 + PI * Rc + gap + PI * Rb;
  const rest = TB.L - fixed;
  const ins = new Instrument({
    name: 'trombone', ds: .006, M: 32, wall: .0013, yGround: -.108, dyeEdge: .01, wetW: .08,
    mp: { sr: 1.32, su: 1.28 }, params0: { d: 0 },
    makeCmds: p => [S(.70 + p.d, { id: 'slideIn' }), A(PI * Rc, PI, { id: 'crook' }), S(.70 + p.d, { id: 'slideOut' }), S(gap), A(PI * Rb, PI, { id: 'tbow' }), S(rest, { id: 'bell' })],
    lenMax: c => c.id === 'slideIn' || c.id === 'slideOut' ? c.len + .64 : c.len,
    boreFn: L => boreProfile({ L, r0: .0055, rb: .00695, leadLen: .10, cone: .25, F: .55, R: .108 }),
    build(ins) {
      // outer slide sleeves (control), riding over the inner slide tubes
      ins.sleeves = [];
      for (let e = 0; e < 2; e++) {
        const cm = withSamples([S(.67)], .006);
        const P = samplePath(cm, 1, e ? PI : 0);
        const t = new Tube(P.s.length, 32); t.update(P, P.s.map(() => .0099), P.s.map(() => .0013), 0);
        const m = ins.add(new THREE.Mesh(t.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .01, wetW: .06 })));
        ins.sleeves.push(m);
      }
      ins.onUpdate = () => {
        const d = ins.params.d;
        // straight sleeves only while the slide is straight (coiled pose); they ride with the crook
        const a = ins.at(.70 + d), b = ins.at(.70 + d + PI * Rc);
        ins.sleeves[0].position.set(a.x - .67, a.y, a.z);
        ins.sleeves[1].position.set(b.x, b.y, b.z);
        const show = ins.ws > .999;
        ins.sleeves[0].visible = ins.sleeves[1].visible = show;
        ins.mat.uniforms.rangeR.value.set(.70 + d - .002, .70 + d + PI * Rc + .002);
      };
    },
  });
  return ins;
}

// ───────────────────────── horn in F ─────────────────────────
// The hoop: from the mouthpiece the leadpipe runs round the outside of the hoop, turns in and rises over the wraps to the
// rotary valves inside it, U-turns down onto the innermost wrap, spirals outward 2½ turns, and the bell grows out of the last
// wrap tangentially. Built so the leadpipe arc and the wraps share one centre.
export const HN = { L: 3.70, a: .06, Rl: .225, phi1: PI / 3, rt: .045, dy: .034, r0: .12, pitch: .028, W: 2.5, dIn: .075, valves: .10, bellS: .20, bellK: .5 };
export function horn() {
  const { L, a, Rl, phi1, rt, dy, r0, pitch, W, dIn, valves, bellS, bellK } = HN;
  const rho = (rt + r0) / 2, D = Rl - rt;                 // the U-turn lands tangent on the inner wrap
  const head = [S(a), A(Rl * phi1, phi1, { id: 'lead' }), A(rt * PI / 2, PI / 2, { dy }), S(dIn), S(valves, { id: 'valves' }), S(D - dIn - valves), A(PI * rho, PI, { dy: -dy })];
  const wraps = []; const nA = Math.round(W * 4);
  for (let k = 0; k < nA; k++) { const r = r0 + pitch * (k + .5) / 4; wraps.push(A(r * PI / 2, PI / 2)); }
  const rOut = r0 + pitch * W, la = L - sumLen(head) - sumLen(wraps) - bellS;
  const sValves = a + Rl * phi1 + rt * PI / 2 + dIn;
  const ins = new Instrument({
    name: 'horn', ds: .007, M: 32, wall: .0012, yGround: -.155, dyeEdge: .012, wetW: .1,
    mp: { sr: .95, su: .95 },
    makeCmds: () => [...head, ...wraps, A(la, la / rOut * bellK, { id: 'bell' }), S(bellS)].map(c => ({ ...c })),
    boreFn: L => boreProfile({ L, r0: .0040, rb: .0058, leadLen: sValves, cone: .9, F: .52, R: .152 }),
    build(ins) {
      ins.rotors = []; ins.slides = [];
      const RS = .008, LS = [.13, .11, .09];               // valve slides: short U-loops toward the hoop's centre
      for (let i = 0; i < 3; i++) {
        const m = ins.addExtra(new THREE.Mesh(cylinder(.0125, -.016, .016, 36), makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 })));
        ins.rotors.push(m);
        const P = samplePath(loopCmds(LS[i], RS), 1, PI / 2);
        const lt = new Tube(P.s.length, 24);
        lt.update(P, P.s.map(() => .005), P.s.map(() => .0011), 0);
        const sl = ins.addExtra(new THREE.Mesh(lt.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .004, wetW: .03 })));
        sl.userData.nocut = true; ins.slides.push(sl);
      }
      ins.onUpdate = () => {
        ins.rotors.forEach((m, i) => {
          const p = ins.at(sValves + .02 + i * .03);
          m.position.set(p.x, p.y, p.z);
          const sl = ins.slides[i];
          sl.position.set(p.x + RS * Math.cos(p.th), p.y, p.z - RS * Math.sin(p.th)); sl.rotation.y = p.th;
        });
      };
    },
  });
  ins.sValves = sValves;
  // label anchor: the front-most point of the wraps (the hoop, not the leadpipe or the bell)
  const sW0 = sumLen(head), sW1 = sW0 + sumLen(wraps);
  ins.anchor = () => {
    const P = ins.P; let best = -1;
    for (let i = 0; i < P.s.length; i++) if (P.s[i] > sW0 && P.s[i] < sW1 && (best < 0 || P.z[i] > P.z[best])) best = i;
    return ins.world(P.x[best], P.y[best] + .01, P.z[best]);
  };
  return ins;
}

// ───────────────────────── B♭ tuba ─────────────────────────
// 5.5 m. Mouthpiece and leadpipe at one end; the valve block runs across the instrument, in front of the wraps, its four
// pistons parallel to the bell branch (the tuba's "up"). From the block the tube drops into four bows of growing radius,
// then the big bottom bow, and the bell branch runs back to a 44 cm bell. About 1.06 m from the bottom bow to the bell rim.
export const TU = { L: 5.50, R: .22, valves: { 1: 2, 2: 1, 3: 3, 4: 5 } };
const ctrlMat = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
export function tuba() {
  const L = TU.L, nv = 4, sp = .046, lift = .09;
  const vw = .03 + nv * sp;
  const head = [S(.03, { id: 'lead0' }), S(.40, { id: 'lead' }), A(PI / 2 * .04, PI / 2), S(.03), S(vw, { id: 'valves' }), S(.03),
    A(PI / 2 * .04, -PI / 2, { dy: -lift })];
  const sV = sumLen(head.slice(0, 4));
  const radii = [.07, .10, .13, .16], leg = .40, bowR = .22;
  const wraps = [S(.20, { id: 'drop' })]; radii.forEach(r => { wraps.push(A(PI * r, PI)); wraps.push(S(leg)); });
  const fixed = [...head, ...wraps, A(PI * bowR, PI, { id: 'bow' })];
  const rest = L - sumLen(fixed);
  const ins = new Instrument({
    name: 'tuba', ds: .009, M: 36, wall: .0016, yGround: -lift - .225, dyeEdge: .02, wetW: .14,
    mp: { sr: 1.9, su: 1.05 },
    makeCmds: () => [...fixed.map(c => ({ ...c })), S(rest, { id: 'bell' })],
    boreFn: L => boreProfile({ L, r0: .0085, rb: .0095, leadLen: .45, cone: 3.6, F: .62, R: TU.R, gamma: .8 }),
    build(ins) {
      ins.valves = [];
      // local −x is the bell's direction: the pistons point that way
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));
      const rc = .017, hc = .092, loopR = .014;
      [1, 2, 3, 4].forEach((id, i) => {
        const s = sV + .015 + sp / 2 + i * sp, real = L * (Math.pow(2, TU.valves[id] / 12) - 1), drawn = Math.min(.44, .1 + real * .2);
        const grp = new THREE.Group(); grp.quaternion.copy(q); ins.extras.add(grp);
        const casing = new THREE.Mesh(cylinder(rc, -hc * .45, hc * .55, 36), ctrlMat());
        const piston = new THREE.Mesh(cylinder(rc * .8, hc * .55, hc * .55 + .008, 32), ctrlMat());
        const stem = new THREE.Mesh(cylinder(.003, hc * .55 + .008, hc * .55 + .036, 16), ctrlMat());
        const btn = new THREE.Mesh(cylinder(.0155, hc * .55 + .036, hc * .55 + .044, 36), ctrlMat());
        piston.add(stem, btn); grp.add(casing, piston);
        for (const m of [casing, piston, stem, btn]) { ins.meshes.push(m); ins.extraMeshes.push(m); }
        const P = samplePath(loopCmds(drawn, loopR), 1, 0);
        const lt = new Tube(P.s.length, 24);
        lt.update(P, P.s.map(() => .0085), P.s.map(() => .0012), 0);
        const loop = ins.addExtra(new THREE.Mesh(lt.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .004, wetW: .03 })));
        ins.valves.push({ id, s, grp, loop });
      });
      ins.onUpdate = () => {
        for (const v of ins.valves) { const a = ins.at(v.s); v.grp.position.set(a.x, a.y, a.z); v.loop.position.set(a.x, 0, a.z); }
      };
    },
  });
  return ins;
}
