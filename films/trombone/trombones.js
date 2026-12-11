// The trombone film's instruments: a 16th-century tenor sackbut, a Renaissance slide trumpet, slide trombones (alto, tenor, bass)
// whose bell and bore morph from the sackbut's to today's, and the 1839 F attachment (rotor, thumb trigger, 0.90 m loop).
// Each main path is exactly its instrument's length at slide position 1; layouts are simplified and planar.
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
  // a local point on the bell section, as tilted (unchanged when nothing is tilted)
  tp(x, y, z) { return this.tq ? this.tq.pt(x, y, z) : [x, y, z]; }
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

// ───────────────────────── slide trombones ─────────────────────────
// Slide travel for position n (1…7) on a tube of length L: the tube grows by twice the travel.
// Positions follow the acoustic length (2.97 m for a 2.70 m B♭ tenor, HBSJ 2014), not the physical one:
// that puts 7th position at 61.5 cm, against 613 mm measured.
export const ACOUSTIC = 2.97 / 2.70;
export const travel = (L, n) => ACOUSTIC * L * (Math.pow(2, (n - 1) / 12) - 1) / 2;
// position (fractional) from travel d
export const posOf = (L, d) => 1 + 12 * Math.log2(1 + 2 * d / (ACOUSTIC * L));
// bores: the 16th-century tenor sackbut (10 mm bore, 10 cm bell) and today's large-bore tenor (13.9 mm, 21.6 cm bell)
export const BORE = {
  old: { r0: .0046, rb: .0050, cone: .15, F: .62, R: .050 },
  now: { r0: .0055, rb: .00695, cone: .25, F: .55, R: .108 },
};
export const bellAt = m => 2 * lerp(BORE.old.R, BORE.now.R, m);            // bell diameter (m) for morph m
export const boreAt = m => 2 * lerp(BORE.old.rb, BORE.now.rb, m);          // bore (m)

// path (planar, y up), after a side view of a modern tenor (Adam Weiss's labelled "Parts of the Trombone", checked against
// slide and bell-section measurements): inner slide leg 1 along +x (mouthpiece at the origin), the crook turns toward −z,
// leg 2 runs back to the slide receiver at x = rx; a gooseneck steps the neckpipe `goose` further toward −z; the neckpipe
// runs back past the player's head to the bell bow (the main tuning slide), which turns on toward −z, and the bell tube
// runs forward on the far side, its rim level with about 4th position. Slide travel d moves only the crook: the bell
// section stays put. Sackbuts have no gooseneck (rx = goose = 0): the slide joins the bell section in a straight line.
// The bell section joins the slide at the slide receiver, turned 45° out of the slide's plane about the slide leg's axis (the
// player sets this angle when assembling the two halves): the bell side lifts toward +y.
export const BELL_TILT = 45 * PI / 180;
const jointS = cmds => { let s = 0; for (const c of cmds) { s += c.len; if (c.id === 'slideOut') return s; } return s; };
const Q0 = new THREE.Quaternion(), QY = new THREE.Quaternion(), YAX = new THREE.Vector3(0, 1, 0);
// set a bell-section part from its untilted local place (and turn)
function onBell(ins, m, x, y, z, q = Q0) {
  m.position.set(...ins.tp(x, y, z)); m.quaternion.copy(q);
  if (ins.tq) m.quaternion.premultiply(ins.tq.q);
}
export function slideTrombone(o) {
  const { name, L, sl = .76, Rc = .034, Rb = .052, rx = .10, goose = .035, back = -.30, m0 = 1, sackbut = false, valve = false, tuning = false, ds = .006 } = o;
  const al = 55 * PI / 180, rg = goose ? goose / (2 * (1 - Math.cos(al))) : 0, gx = 2 * rg * Math.sin(al);
  const xN = rx - gx, gap = xN - (back + Rb);                       // the neckpipe: from the gooseneck back to the bow
  const head = sl + PI * Rc + (sl - rx);                             // mouthpiece → slide receiver
  const fixed = head + 2 * rg * al + gap + PI * Rb, rest = L - fixed;
  const zN = -2 * Rc - goose, zB = zN - 2 * Rb;                      // neckpipe, bell tube (local z)
  const sBellSec = head;                                             // where the bell section starts
  let me;
  const ins = new Instrument({
    name, ds, M: 32, wall: sackbut ? .0011 : .0013, yGround: o.yGround ?? -.108, dyeEdge: .01, wetW: .08,
    mp: o.mp || { sr: 1.32, su: 1.28 }, params0: { d: 0, m: m0 },
    tilt: ins => [jointS(ins.cmds), -BELL_TILT * (o.tilt ?? 1)],
    makeCmds: p => [S(sl + p.d, { id: 'slideIn' }), A(PI * Rc, PI, { id: 'crook' }), S(sl - rx + p.d, { id: 'slideOut' }),
      ...(goose ? [A(rg * al, -al, { id: 'goose' }), A(rg * al, al, { id: 'goose' })] : []),
      S(gap, { id: 'neck' }), A(PI * Rb, -PI, { id: 'tbow' }), S(rest, { id: 'bell' })],
    lenMax: c => c.id === 'slideIn' || c.id === 'slideOut' ? c.len + .62 : c.len,
    boreFn: L => { const m = me ? me.params.m : m0, a = BORE.old, b = BORE.now;
      return boreProfile({ L, r0: lerp(a.r0, b.r0, m), rb: lerp(a.rb, b.rb, m), leadLen: .10, cone: lerp(a.cone, b.cone, m), F: lerp(a.F, b.F, m), R: lerp(a.R, b.R, m) }); },
    build(ins) {
      me = ins;
      const ctrlMat = () => makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .01, wetW: .06 });
      const transMat = () => makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .01, wetW: .06 });
      // two more copies of the main tube for the assembly: the bell section and the crook fly in as separate parts
      ins.mat2 = makeMat({ colA: PAL.neutral, colB: PAL.trans, colR: PAL.ctrl, edge: .01, wetW: .08 });
      ins.mesh2 = ins.add(new THREE.Mesh(ins.tube.geo, ins.mat2));
      ins.mat3 = makeMat({ colA: PAL.neutral, colB: PAL.trans, colR: PAL.ctrl, edge: .01, wetW: .08 });
      ins.mesh3 = ins.add(new THREE.Mesh(ins.tube.geo, ins.mat3));
      ins.mat2.uniforms.vis.value.set(1e9, 1e9); ins.mat3.uniforms.vis.value.set(1e9, 1e9);   // hidden unless split
      // outer slide tubes (control), riding over the inner slide tubes from just ahead of the receiver to the crook
      ins.sleeves = [];
      const xo = o.xo ?? rx + .03, sR = (sackbut ? BORE.old.rb : BORE.now.rb) + ins.wall + .0017;
      for (let e = 0; e < 2; e++) {
        const P = samplePath(withSamples([S(sl - xo)], .006), 1, e ? PI : 0);
        const t = new Tube(P.s.length, 32); t.update(P, P.s.map(() => sR), P.s.map(() => .0012), 0);
        ins.sleeves.push(ins.add(new THREE.Mesh(t.geo, ctrlMat())));
      }
      // stays: flat bars on the sackbut, round on the later instruments. The inner slide's stay (fixed) and the hand-slide
      // brace (moves) sit at the player's end of the slide; two bell braces join the neckpipe to the bell tube.
      const bar = (len, r) => { if (sackbut) return boxGeo(.016, .003, len); const g = cylinder(r, -len / 2, len / 2, 16); g.rotateX(PI / 2); return g; };
      ins.stayIn = ins.add(new THREE.Mesh(bar(2 * Rc, .0026), transMat()));
      ins.stayOut = ins.add(new THREE.Mesh(bar(2 * Rc, .0026), ctrlMat()));
      ins.brace = ins.add(new THREE.Mesh(bar(2 * Rb, .0024), transMat()));
      ins.brace2 = ins.add(new THREE.Mesh(bar(2 * Rb, .0024), transMat()));
      ins.bellParts = [ins.brace, ins.brace2];
      // the main tuning slide in the bow: its brace and the round counterweight on it
      if (tuning) {
        ins.tsBrace = ins.add(new THREE.Mesh(bar(2 * Rb, .0024), transMat()));
        ins.cw = ins.add(new THREE.Mesh(cylinder(.019, -.007, .007, 32), transMat()));
        ins.bellParts.push(ins.tsBrace, ins.cw);
      }
      // the crook's water key (a lever on the crook) and bumper (the rubber tip at its end): with the slide (control)
      if (tuning) {
        ins.wkey = ins.add(new THREE.Mesh(boxGeo(.05, .004, .007), ctrlMat()));
        ins.bump = ins.add(new THREE.Mesh(ellipsoid(.010, .011, .016, 20, 10), ctrlMat()));
        ins.slideParts = [ins.wkey, ins.bump];
      }
      // the garland: a band round the sackbut's bell, just behind the rim
      if (sackbut) {
        const bore = ins.boreFn(L), prof = [];
        for (let k = 0; k <= 8; k++) { const u = k / 8 * .032; prof.push([u, bore(L - .040 + u) + ins.wall + .0016]); }
        const gg = lathe([prof, [prof[8], [prof[8][0], prof[8][1] - .0018]], [[prof[0][0], prof[0][1] - .0018], prof[0]]], 48, { sOff: L - .040 });
        ins.garland = ins.add(new THREE.Mesh(gg, transMat()));
        ins.bellParts.push(ins.garland);
      }
      // the 1839 F attachment: a rotor on the neckpipe behind the gooseneck, a thumb trigger, and an open wrap: one 0.90 m
      // loop lifted over the bell section, out past the back of the bow and round to the rotor again
      if (valve) {
        // from the rotor (heading back): an S-bend in over the bell section, back over its middle and round the back of the
        // bow, forward again just outside the bell tube, and a wide turn down onto the rotor. Lifted 3 cm over the section.
        const rise = .032, dIn = .037, be = PI / 3, rho = dIn / (2 * (1 - Math.cos(be))), adv = 2 * rho * Math.sin(be);
        const dFar = (zB - zN) - .028, Rbk = (-dFar - dIn) / 2, Rf = -dFar / 2;
        const Ls = (.904 - 2 * rho * be - PI * Rbk - PI * Rf - adv) / 2;
        ins.loopLen = .904;
        const P = samplePath(withSamples([A(rho * be, -be, { dy: rise / 2 }), A(rho * be, be, { dy: rise / 2 }), S(Ls), A(PI * Rbk, -PI), S(Ls + adv), A(PI * Rf, -PI, { dy: -rise })], .004), 1, PI);
        const lt = new Tube(P.s.length, 24); lt.update(P, P.s.map(() => .0068), P.s.map(() => .0012), 0);
        ins.loopMat = makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .012, wetW: .06 });
        ins.loop = ins.addExtra(new THREE.Mesh(lt.geo, ins.loopMat));
        ins.rotorMat = makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
        ins.rotor = new THREE.Group(); ins.extras.add(ins.rotor);
        const cas = new THREE.Mesh(cylinder(.0135, -.015, .015, 36), ins.rotorMat);
        const mark = new THREE.Mesh(boxGeo(.024, .003, .0042), ins.rotorMat); mark.position.y = .0165;
        ins.rotor.add(cas, mark); ins.rotorMark = mark;
        ins.trigMat = makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .002 });
        ins.trigger = new THREE.Group(); ins.extras.add(ins.trigger);
        const arm = new THREE.Mesh(boxGeo(.10, .004, .005), ins.trigMat), pad = new THREE.Mesh(boxGeo(.018, .005, .024), ins.trigMat);
        arm.position.set(.05, 0, 0); pad.position.set(.10, 0, .008);
        ins.trigger.add(arm, pad);
        for (const m of [cas, mark, arm, pad]) { ins.meshes.push(m); ins.extraMeshes.push(m); }
        ins.valveX = xN - .055; ins.valveZ = zN;
      }
      ins.onUpdate = () => {
        const d = ins.params.d, sw = ins.ws > .999;
        const a = ins.at(sl + d), b = ins.at(sl + d + PI * Rc);
        ins.sleeves[0].position.set(a.x - (sl - xo), a.y, a.z);
        ins.sleeves[1].position.set(b.x, b.y, b.z);
        ins.stayIn.position.set(xo - .012, 0, -Rc);
        ins.stayOut.position.set(xo + .02 + d, 0, -Rc);
        onBell(ins, ins.brace, back + Rb + .10, 0, zN - Rb);
        onBell(ins, ins.brace2, xN - .02, 0, zN - Rb);
        if (ins.tsBrace) { onBell(ins, ins.tsBrace, back + Rb + .035, 0, zN - Rb); onBell(ins, ins.cw, back + Rb + .035, 0, zN - Rb); }
        if (ins.wkey) {
          const c = ins.at(sl + d + PI * Rc / 2);
          ins.bump.position.set(c.x + .006, c.y, c.z); ins.wkey.position.set(c.x - .028, c.y + .010, c.z - .008);
        }
        for (const m of [...ins.sleeves, ins.stayIn, ins.stayOut, ...ins.bellParts, ...(ins.slideParts || [])]) m.visible = sw;
        for (const mt of [ins.mat, ins.mat2, ins.mat3]) mt.uniforms.rangeR.value.set(sl + d - .002, sl + d + PI * Rc + .002);
        if (ins.garland) {
          const e = ins.at(ins.L - .040); ins.garland.position.set(e.x, e.y, e.z);
          ins.garland.quaternion.setFromAxisAngle(YAX, e.th); if (ins.tq) ins.garland.quaternion.premultiply(ins.tq.q);
        }
        if (ins.loop) {
          onBell(ins, ins.rotor, ins.valveX, 0, ins.valveZ);
          onBell(ins, ins.loop, ins.valveX - .012, 0, ins.valveZ);
          onBell(ins, ins.trigger, ins.valveX, .019, ins.valveZ + .006);
        }
      };
      ins.sBellSec = sBellSec;
    },
  });
  ins.sl = sl; ins.Rc = Rc; ins.Rb = Rb; ins.gap = gap; ins.L0 = L; ins.zN = zN; ins.zB = zB; ins.back = back; ins.rx = rx;
  // the d = 0 outline's centre (local), kept fixed so that a morph or a slide never moves the instrument
  ins.c0 = { cx: ins.bbox.cx, cz: ins.bbox.cz };
  return ins;
}

export const sackbut = () => slideTrombone({ name: 'sackbut', L: 2.70, sl: .68, Rc: .040, Rb: .050, rx: 0, xo: .10, goose: 0, back: -.39, m0: 0, sackbut: true, mp: { sr: 1.22, su: 1.2 } });
export const tenor = (o = {}) => slideTrombone({ name: 'tenor', L: 2.70, m0: 0, valve: true, tuning: true, ...o });
export const alto = () => slideTrombone({ name: 'alto', L: 2.70 / Math.pow(2, 5 / 12), sl: .56, Rc: .030, Rb: .045, rx: .08, goose: .030, back: -.22, m0: 0, mp: { sr: 1.18, su: 1.15 } });
export const bass = () => slideTrombone({ name: 'bass', L: 2.70 * Math.pow(2, 5 / 12), sl: .90, Rc: .040, Rb: .062, rx: .12, goose: .040, back: -.50, m0: 0, mp: { sr: 1.45, su: 1.35 }, yGround: -.118 });

// ───────────────────────── slide trumpet (c. 1400) ─────────────────────────
// a Z-folded trumpet whose whole body slides along one long mouthpipe: one tube telescopes, so the tube grows by the travel
export function slideTrumpet() {
  const L = 1.90, leg = .42, R1 = .045, fixed = 2 * leg + 2 * PI * R1;
  const ins = new Instrument({
    name: 'slt', ds: .005, M: 28, wall: .0011, yGround: -.075, dyeEdge: .008, wetW: .06,
    mp: { sr: 1.05, su: 1.05 }, params0: { d: 0 },
    makeCmds: p => [S(leg + p.d, { id: 'mpipe' }), A(PI * R1, PI), S(leg), A(PI * R1, -PI), S(L - fixed, { id: 'bell' })],
    lenMax: c => c.id === 'mpipe' ? c.len + .3 : c.len,
    boreFn: L => boreProfile({ L, r0: .0045, rb: .0049, leadLen: .2, cone: .2, F: .45, R: .056 }),
    build(ins) {
      const P = samplePath(withSamples([S(leg - .05)], .005), 1, 0);
      const t = new Tube(P.s.length, 28); t.update(P, P.s.map(() => .0078), P.s.map(() => .0011), 0);
      ins.sleeve = ins.add(new THREE.Mesh(t.geo, makeMat({ colA: PAL.neutral, colB: PAL.ctrl, edge: .01, wetW: .06 })));
      ins.onUpdate = () => { const a = ins.at(leg + ins.params.d); ins.sleeve.position.set(a.x - (leg - .05), a.y, a.z); ins.sleeve.visible = ins.ws > .999; };
    },
  });
  return ins;
}
