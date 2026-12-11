// The four instruments, built from published tube lengths (trumpet 1.48 m, tenor trombone 2.70 m, horn in F 3.70 m,
// B♭ tuba 5.50 m). Each main path is exactly its instrument's length; wrap layouts are simplified and planar.
import * as THREE from 'three';
import { samplePath, withSamples, Tube, Ribbon, lathe, cylinder, ellipsoid, boreProfile, tiltPath } from './geo.js';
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
    this.tq = this.tilt ? tiltPath(P, ...this.tilt(this, w)) : null;   // a part of the path turned out of the plane (trombone bell section)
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
  // a local point on the bell section, as tilted (unchanged when nothing is tilted)
  tp(x, y, z) { return this.tq ? this.tq.pt(x, y, z) : [x, y, z]; }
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
// After a side view of a modern tenor (Adam Weiss's labelled "Parts of the Trombone"), with measured slide and bell-section
// proportions: inner slide leg 1 along +x from the mouthpiece, the crook, leg 2 back to the slide receiver; a gooseneck steps
// the neckpipe toward the bell side; the neckpipe runs back past the player's head to the bell bow (main tuning slide, with
// its brace and counterweight), and the bell tube runs forward on the far side, its rim level with about 4th position.
// Slide travel for position n follows the acoustic length (2.97 m for 2.70 m of tube): 7th position 61.5 cm out.
export const TB = { L: 2.70, LA: 2.97, sl: .76, Rc: .034, pos: n => TB.LA * (Math.pow(2, (n - 1) / 12) - 1) / 2 };
// The bell section joins the slide at the slide receiver, turned 45° out of the slide's plane about the slide leg's axis (the
// player sets this angle when assembling the two halves): the bell side lifts toward +y. It folds flat before the tube unwinds.
export const BELL_TILT = 45 * PI / 180;
const jointS = cmds => { let s = 0; for (const c of cmds) { s += c.len; if (c.id === 'slideOut') return s; } return s; };
export function trombone() {
  const { sl, Rc } = TB, Rb = .052, rx = .10, goose = .035, back = -.30;
  const al = 55 * PI / 180, rg = goose / (2 * (1 - Math.cos(al))), gx = 2 * rg * Math.sin(al);
  const xN = rx - gx, gap = xN - (back + Rb), zN = -2 * Rc - goose;
  const fixed = sl + PI * Rc + (sl - rx) + 2 * rg * al + gap + PI * Rb, rest = TB.L - fixed;
  const ins = new Instrument({
    name: 'trombone', ds: .006, M: 32, wall: .0013, yGround: -.108, dyeEdge: .01, wetW: .08,
    mp: { sr: 1.32, su: 1.28 }, params0: { d: 0 },
    tilt: (ins, w) => { const u = Math.min(1, Math.max(0, (w - .8) / .2)); return [jointS(ins.cmds), -BELL_TILT * u * u * (3 - 2 * u)]; },
    makeCmds: p => [S(sl + p.d, { id: 'slideIn' }), A(PI * Rc, PI, { id: 'crook' }), S(sl - rx + p.d, { id: 'slideOut' }),
      A(rg * al, -al, { id: 'goose' }), A(rg * al, al, { id: 'goose' }), S(gap, { id: 'neck' }), A(PI * Rb, -PI, { id: 'tbow' }), S(rest, { id: 'bell' })],
    lenMax: c => c.id === 'slideIn' || c.id === 'slideOut' ? c.len + .64 : c.len,
    boreFn: L => boreProfile({ L, r0: .0055, rb: .00695, leadLen: .10, cone: .25, F: .55, R: .108 }),
    build(ins) {
      // outer slide tubes (control), riding over the inner slide tubes from just ahead of the receiver to the crook
      const xo = rx + .03;
      ins.sleeves = [];
      for (let e = 0; e < 2; e++) {
        const P = samplePath(withSamples([S(sl - xo)], .006), 1, e ? PI : 0);
        const t = new Tube(P.s.length, 32); t.update(P, P.s.map(() => .0099), P.s.map(() => .0013), 0);
        ins.sleeves.push(ins.add(new THREE.Mesh(t.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .01, wetW: .06 }))));
      }
      // stays and braces: the inner slide's stay and the hand-slide brace at the player's end of the slide (control: they move
      // with it or hold it); two bell braces and the tuning slide's brace with its round counterweight (transmission)
      const bar = (len, r) => { const g = cylinder(r, -len / 2, len / 2, 16); g.rotateX(PI / 2); return g; };
      const mat = c => makeMat({ colA: PAL.neutral, colB: c, edge: .01, wetW: .06 });
      ins.stayIn = ins.add(new THREE.Mesh(bar(2 * Rc, .0026), mat(PAL.trans)));
      ins.stayOut = ins.add(new THREE.Mesh(bar(2 * Rc, .0026), mat(PAL.ctrl)));
      ins.bellParts = [bar(2 * Rb, .0024), bar(2 * Rb, .0024), bar(2 * Rb, .0024), cylinder(.019, -.007, .007, 32)].map(g => ins.add(new THREE.Mesh(g, mat(PAL.trans))));
      for (const m of [...ins.sleeves, ins.stayIn, ins.stayOut, ...ins.bellParts]) m.userData.nocut = true;
      ins.onUpdate = () => {
        const d = ins.params.d;
        // straight parts only while the slide is straight (coiled pose); the sleeves and the brace ride with the crook
        const a = ins.at(sl + d), b = ins.at(sl + d + PI * Rc);
        ins.sleeves[0].position.set(a.x - (sl - xo), a.y, a.z);
        ins.sleeves[1].position.set(b.x, b.y, b.z);
        ins.stayIn.position.set(xo - .012, 0, -Rc);
        ins.stayOut.position.set(xo + .02 + d, 0, -Rc);
        const [br1, br2, ts, cw] = ins.bellParts;
        const onBell = (m, x, y, z) => { m.position.set(...ins.tp(x, y, z)); if (ins.tq) m.quaternion.copy(ins.tq.q); else m.quaternion.identity(); };
        onBell(br1, back + Rb + .10, 0, zN - Rb); onBell(br2, xN - .02, 0, zN - Rb);
        onBell(ts, back + Rb + .035, 0, zN - Rb); onBell(cw, back + Rb + .035, 0, zN - Rb);
        const show = ins.ws > .999;
        for (const m of [...ins.sleeves, ins.stayIn, ins.stayOut, ...ins.bellParts]) m.visible = show;
        ins.mat.uniforms.rangeR.value.set(sl + d - .002, sl + d + PI * Rc + .002);
      };
    },
  });
  return ins;
}

// ───────────────────────── horn in F ─────────────────────────
// Laid out after Kanstul's parts drawing of its CFH285 single F horn, in the pose of a labelled photo of a modern horn
// (mouthpiece at the top left, rotors down the left inside the hoop, bell to the right: the film turns it so). The leadpipe
// enters the hoop band beside the mouthpiece and runs round it to the main tuning slide; a hairpin brings the air into the
// rotor row, the valve slides lying inside the hoop; a U-turn starts the inner loop (one oblong lap), which runs out onto the
// hoop; the wraps grow from 13.5 to 15.7 cm in radius and the bell branch leaves on a tangent, a 30.4 cm bell at its end.
// Design frame: X right, Y up the picture, the hoop's centre at the origin; the instrument's local frame has x = X − X0,
// z = −(Y − Y0). Drawn from the rotor-cap side, then mirrored top to bottom to the photo's hand.
const D2R = PI / 180;
function hornLayout({ L, rOut = .157, peel = -15, bellBend = -12, xR = 0, slideLeg = .018, yRow = .085 }) {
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
  arc(.010, -97, { id: 'mslide' }); st(slideLeg, { id: 'mslide' }); arc(.0115, 180, { id: 'mslide' }); st(slideLeg, { id: 'mslide' }); arc(.010, -100, { id: 'mslide' });
  // 3. on round the top, then a hairpin into the rotor row, which runs west
  cwTo(55, { id: 'lead' });
  const rho = (rad() * Math.sin(phi() * D2R) - yRow) / (1 + Math.sin(phi() * D2R));
  arc(rho, -(th / D2R + 180), { id: 'hairpin', dy: -.020 });
  mark('row0');
  const rot = [[1, .040], [2, .004], [3, -.032]], xEnd = -.050, rotS = {};
  for (const [id, x] of rot) rotS[id] = s + (X - x);
  st(X - xEnd, { id: 'valves' });
  // 4. a U-turn under the row onto the inner loop: one oblong lap, out onto the hoop at its left
  const xLo = -.085, rO = .050, rIn = -xLo + rO;
  arc((yRow - rO) / 2, 180, { id: 'turn', dy: -.010 });
  st(xR - X, { id: 'oblong' }); arc(rO, -180, { id: 'oblong' }); st(X - xLo, { id: 'oblong' }); arc(rO, -90, { id: 'oblong' });
  mark('hoop0');
  // 5. the wraps: as many whole turns as bring the bell branch out at `peel` with about 40 cm to the rim
  const fixed = s, rm = (rIn + rOut) / 2;
  let best = null;
  for (let n = 0; n < 5; n++) {
    let sw = phi() - peel; while (sw < 0) sw += 360; sw += 360 * n;
    const bl = L - fixed - sw * D2R * rm;
    if (bl > .28 && bl < .52 && (!best || Math.abs(bl - .40) < Math.abs(best.bl - .40))) best = { sw, bl };
  }
  const Phi = best.sw * D2R, nQ = Math.ceil(Phi / (PI / 2) - 1e-9);
  for (let k = 0; k < nQ; k++) {
    const a0 = k * PI / 2, a1 = Math.min(Phi, (k + 1) * PI / 2);
    arc(rIn + (rOut - rIn) * ((a0 + a1) / 2) / Phi, -(a1 - a0) / D2R, { id: 'hoop', dy: .010 / nQ });
  }
  mark('peel');
  // 6. the bell branch: a gentle curve, the flare at its end
  arc((L - s) / Math.abs(bellBend * D2R), bellBend, { id: 'bell' });
  // mirrored top to bottom (every turn reversed): the photo's hand, rotor caps still toward the camera
  for (const m of Object.values(marks)) { m.Y = -m.Y; m.th = -m.th; }
  return { cmds: cmds.map(c => c.t === 'A' ? { ...c, ang: -c.ang } : c), marks, rotS, X0, Y0: -Y0, row: { y: -yRow, rot }, my: -1 };
}
export const HN = { L: 3.70, rotC: -PI / 2 };       // rotC: the coiled horn turned a quarter clockwise, its bell to the right
export function horn() {
  const H = hornLayout({ L: HN.L });
  const xL = X => X - H.X0, zL = Y => -(Y - H.Y0);
  const ins = new Instrument({
    name: 'horn', ds: .007, M: 32, wall: .0012, yGround: -.165, dyeEdge: .012, wetW: .1,
    mp: { sr: .95, su: .95 },
    makeCmds: () => H.cmds.map(c => ({ ...c })),
    boreFn: L => boreProfile({ L, r0: .0040, rb: .0058, leadLen: H.marks.row0.s, cone: .9, F: .52, R: .152 }),
    build(ins) {
      ins.rotors = []; ins.slides = [];
      // valve slides: U-loops from the rotors into the hoop (drawn shorter than real)
      const LS = { 1: .24, 2: .15, 3: .27 }, RS = .0075;
      for (const [id, X] of H.row.rot) {
        const casing = ins.addExtra(new THREE.Mesh(cylinder(.0125, -.016, .016, 36), ctrlMat()));
        const cap = ins.addExtra(new THREE.Mesh(cylinder(.0085, .016, .0195, 32), ctrlMat()));
        ins.rotors.push({ id, s: H.rotS[id], casing, cap });
        const P = samplePath(uCmds(LS[id], RS, H.my), 1, -H.my * PI / 2);
        const lt = new Tube(P.s.length, 24);
        lt.update(P, P.s.map(() => .0052), P.s.map(() => .0011), 0);
        const sl = ins.addExtra(new THREE.Mesh(lt.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .004, wetW: .03 })));
        sl.position.set(xL(X - RS), .012, zL(H.row.y - H.my * .010));
        sl.userData.nocut = true; ins.slides.push(sl);
      }
      ins.onUpdate = () => {
        for (const r of ins.rotors) { const p = ins.at(r.s); r.casing.position.set(p.x, p.y, p.z); r.cap.position.set(p.x, p.y, p.z); }
      };
    },
  });
  ins.sValves = H.marks.row0.s; ins.rotC = HN.rotC; ins.layout = H;
  // label anchor: the wraps' point nearest the camera's foot (largest world z): the hoop, not the leadpipe or the bell
  const sW0 = H.marks.hoop0.s, sW1 = H.marks.peel.s, V = new THREE.Vector3();
  ins.anchor = () => {
    const P = ins.P; ins.inner.updateMatrixWorld(true); let best = null, bz = -1e9;
    for (let i = 0; i < P.s.length; i++) {
      if (P.s[i] <= sW0 || P.s[i] >= sW1) continue;
      V.set(P.x[i], P.y[i] + .01, P.z[i]).applyMatrix4(ins.inner.matrixWorld);
      if (V.z > bz) { bz = V.z; best = V.clone(); }
    }
    return best;
  };
  return ins;
}

// ───────────────────────── B♭ tuba ─────────────────────────
// The B♭ tuba's path, after a labelled photo of a Yamaha-style upright four-valve tuba (bell up at the right, mouthpiece
// pointing right at mid-height, four top-action pistons in a row above the wraps, their slides hanging down). Seen with the
// instrument's group turned half a turn (rotation.y = π): heading 0 runs to the left of the picture, a + turn is
// counter-clockwise on screen. From the receiver the mouthpipe runs left in front of the bell branch into valves 1 → 4,
// then steps back behind them and the tube winds outward in a spiral of two and a half laps: down the inner left, round
// a small bottom bow, up beside the bell, over the inner top bow, down the left, round the middle bottom bow, up beside
// the bell again, over the outer top bow, down the outer left, and round the big bottom bow into the bell branch, which
// rises on the right to a 44 cm bell. About 0.9 m tall; picture x of each branch in the comments.
function tubaLayout(L) {
  const sp = .045, lift = .09, r1 = .03;
  const vw = .03 + 4 * sp;
  const lead = .2985;                                   // receiver (x +.25) → valve block (x −.05)
  const xV1 = .25 - lead - .015 - sp / 2;               // first piston
  const xA = xV1 - 3 * sp - .015 - sp / 2 - r1;         // inner left (down)
  const xIR = -.05, xIL = xA - .037, xOR = xIR + .044, xOL = xIL - .051, xB = xOR + .065;
  const t = -.20, b = .15;                              // tops and bottoms of the straight branches (picture z, down +)
  const R1 = (xIR - xA) / 2, R2 = (xIR - xIL) / 2, R3 = (xOR - xIL) / 2, R4 = (xOR - xOL) / 2, R5 = (xB - xOL) / 2;
  const head = [S(.02, { id: 'lead0' }), S(lead - .02, { id: 'lead' }), S(vw, { id: 'valves' }), A(PI / 2 * r1, PI / 2, { dy: -lift })];
  const sV = .02 + (lead - .02);
  const body = [
    S(b + .04, { id: 'in1' }), A(PI * R1, PI),                     // down the inner left, the small bottom bow
    S(b - t, { id: 'in2' }), A(PI * R2, PI, { id: 'top1' }),       // up beside the bell, the inner top bow
    S(b + .02 - t, { id: 'mid1' }), A(PI * R3, PI),                // down the left, the middle bottom bow
    S(b + .025 - t, { id: 'mid2' }), A(PI * R4, PI, { id: 'top2' }), // up beside the bell again, the outer top bow
    S(b + .035 - t, { id: 'out1' }), A(PI * R5, PI, { id: 'bow' }),   // down the outer left, the big bottom bow
  ];
  const fixed = [...head, ...body];
  const rest = L - sumLen(fixed);
  return { fixed, rest, sV, sp, lift, xB };
}

export const TU = { L: 5.50, R: .22, valves: { 1: 2, 2: 1, 3: 3, 4: 5 }, rotC: -PI };   // rotC: the coiled tuba turned half a turn, bell up
const ctrlMat = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
export function tuba() {
  const L = TU.L, { fixed, rest, sV, sp, lift } = tubaLayout(L);
  const ins = new Instrument({
    name: 'tuba', ds: .009, M: 36, wall: .0016, yGround: -lift - .225, dyeEdge: .02, wetW: .14,
    mp: { sr: 1.9, su: 1.05 },
    makeCmds: () => [...fixed.map(c => ({ ...c })), S(rest, { id: 'bell' })],
    boreFn: L => boreProfile({ L, r0: .0085, rb: .0095, leadLen: .45, cone: 2.0, F: .95, R: TU.R, gamma: .8 }),
    build(ins) {
      ins.valves = [];
      // local +z is the bell's direction (up the picture once the coiled tuba is turned half a turn): the pistons point that
      // way, the valve slides hang the other way (heading π/2), in front of the wraps
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
      const rc = .017, hc = .13, loopR = .012;
      [1, 2, 3, 4].forEach((id, i) => {
        const s = sV + .015 + sp / 2 + i * sp, real = L * (Math.pow(2, TU.valves[id] / 12) - 1), drawn = Math.min(.44, .1 + real * .2);
        const grp = new THREE.Group(); grp.quaternion.copy(q); ins.extras.add(grp);
        const casing = new THREE.Mesh(cylinder(rc, -hc * .45, hc * .55, 36), ctrlMat());
        const piston = new THREE.Mesh(cylinder(rc * .8, hc * .55, hc * .55 + .008, 32), ctrlMat());
        const stem = new THREE.Mesh(cylinder(.003, hc * .55 + .008, hc * .55 + .036, 16), ctrlMat());
        const btn = new THREE.Mesh(cylinder(.0155, hc * .55 + .036, hc * .55 + .044, 36), ctrlMat());
        piston.add(stem, btn); grp.add(casing, piston);
        for (const m of [casing, piston, stem, btn]) { ins.meshes.push(m); ins.extraMeshes.push(m); }
        const P = samplePath(loopCmds(drawn, loopR), 1, PI / 2);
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
  // label anchor: the big bottom bow's lowest point on screen (largest world z), not the bell rim
  const bw = fixed.find(c => c.id === 'bow'), sB0 = sumLen(fixed) - bw.len, V = new THREE.Vector3();
  ins.anchor = () => {
    const P = ins.P; ins.inner.updateMatrixWorld(true); let best = null, bz = -1e9;
    for (let i = 0; i < P.s.length; i++) {
      if (P.s[i] < sB0 || P.s[i] > sB0 + bw.len) continue;
      V.set(P.x[i], P.y[i] + .01, P.z[i]).applyMatrix4(ins.inner.matrixWorld);
      if (V.z > bz) { bz = V.z; best = V.clone(); }
    }
    return best;
  };
  ins.rotC = TU.rotC;
  return ins;
}
