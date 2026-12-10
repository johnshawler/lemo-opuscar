// The nine instruments. Units are centimetres. Every main tube is built to its nominal sounding length (FACTS.md), and
// every length that changes the pitch (slide travel, crook, valve loop) is computed from the equal-tempered semitone.
// Valves are teaching valves: the port layout is simplified so the path of the air can be seen (FACTS.md).
import * as THREE from 'three';
import { Tube, Turtle, flare, SYS, sweepPoly, bezier } from './tube.js';
import { tag, cyl, lathe, rod, merge } from './engine.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const SEMI = Math.pow(2, 1 / 12);
export const LEN = {                    // nominal tube lengths, cm (sources in FACTS.md)
  natural: 213,                         // natural trumpet in D, 7 ft
  sackbut: 270, trombone: 270,          // tenor in B♭, 9 ft, slide closed
  hornBody: 250,                        // natural horn without its crook
  hornF: 370, hornD: 440,               // with the F crook (12 ft); with the D crook, three half steps lower (× 2^(3/12))
  serpent: 244,                         // 8 ft
  ophicleide: 274,                      // bass ophicleide in B♭, 9 ft
  trumpet: 148,
  tuba: 550,                            // BB♭, 18 ft
};
const E = SYS.energy, G = SYS.trans, C = SYS.control, N0 = SYS.neutral;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ── mouthpiece: rim, cup, throat, backbore. size 1 = trumpet ─────────────────────────────────────────────────────────
function mp(tt, k = 1, o = {}) {
  const rim = 1.36 * k, cupI = .84 * k, thr = .19 * k, end = o.end ?? .5 * k, funnel = o.funnel;
  tt.fwd(.45 * k, { sys: E, r: [rim * .96, rim], ri: [cupI * 1.03, cupI], step: .15 });
  tt.fwd(1.95 * k, { sys: E, r: u => rim - (rim - .70 * k) * Math.pow(u, 1.7), step: .09,
    ri: funnel ? (u => cupI - (cupI - thr) * Math.pow(u, .8)) : (u => u < .62 ? thr + (cupI - thr) * Math.sqrt(Math.max(0, 1 - Math.pow(u / .62, 2))) : thr) });
  tt.fwd((o.shank ?? 6.3) * Math.sqrt(k), { sys: E, r: [.68 * k, end], ri: [thr, Math.max(thr, end - .1)], step: .8 });
  tt.mark('mpEnd');
  return tt;
}
// a run of segments whose radius tapers evenly from r0 to r1 over their whole length
function taper(tt, ops, r0, r1, o = {}, pw = 1) {
  const len = ops.map(q => q[0] === 'f' ? q[1] : Math.abs(q[1]) * RAD * q[2]), tot = len.reduce((a, b) => a + b, 0); let acc = 0;
  ops.forEach((q, i) => {
    const ra = r0 + (r1 - r0) * Math.pow(acc / tot, pw); acc += len[i]; const rb = r0 + (r1 - r0) * Math.pow(acc / tot, pw);
    const oo = { ...o, r: [ra, rb] };
    if (q[0] === 'f') tt.fwd(q[1], oo); else if (q[0] === 'y') tt.yaw(q[1], q[2], oo); else tt.turn(q[1], q[2], q[3], oo);
  });
  return tt;
}

class Inst {
  constructor(eng, name, o = {}) { this.eng = eng; this.name = name; this.group = new THREE.Group(); this.tubes = []; this.loops = []; this.acc = []; this.meshes = []; this.cut = o.cut || null; this.o = o; }
  tube(tt, o = {}) {
    const t = new Tube(tt.segs, o), m = this.eng.mesh(t.geo, { cut: o.cut });
    m.matrixAutoUpdate = false; m.matrix.copy(o.matrix || tt.start); t.base = m.matrix.clone(); t.marks = tt.marks; t.tt = tt;
    m.userData.tube = t; t.mesh = m; (o.parent || this.group).add(m); this.tubes.push(t); this.meshes.push(m); return t;
  }
  part(geo, sys, o = {}) {
    const m = this.eng.mesh(tag(geo, sys, o.s ?? 0), { cut: o.cut, mode: o.mode ?? 0, holes: o.holes });
    (o.parent || this.group).add(m); this.meshes.push(m); if (!o.fixed) this.acc.push(m); return m;
  }
  U(f) { for (const m of this.meshes) f(m.userData.u, m); }
}
const stay = (I, a, b, r = .3) => I.part(rod(a, b, r), N0);

// ── 1. natural trumpet, c. 1700: two yards, two bows, a bell with its ball. No valves, no holes ──────────────────────
export function naturalTrumpet(eng, o = {}) {
  const I = new Inst(eng, 'natural', o), r = .58, tm = new Turtle();
  mp(tm, 1); I.mp = I.tube(tm, { cut: o.cutMp, M: 48 });
  const tt = new Turtle({ p: tm.p, t: tm.t, u: tm.u }); tt.set({ sys: G, r });
  tt.fwd(2.6, { r: .74 }).fwd(60).turn(180, 3.6, [0, -1, 0])
    .fwd(1.4, { r: .7 }).fwd(55.2).fwd(1.4, { r: .7 })
    .turn(180, 3.83, [0, 7.2, 2.6]);                                      // back bow, tilted so the bell lies beside the first yard
  const fl = 34, ball = 3.4, rest = LEN.natural - tm.L - tt.L - fl - ball - 9 - 1.2;
  tt.fwd(rest, { r: [r, .68] })
    .fwd(ball, { r: u => .68 + 1.15 * Math.pow(Math.sin(Math.PI * u), .7), step: .2 }).mark('ball')
    .fwd(9, { r: [.68, .8] })
    .fwd(fl, { r: flare(.8, 5.6, .62), step: .5 })
    .fwd(1.2, { r: 5.75, ri: 5.5 });                                       // garland
  I.main = I.tube(tt, { cut: o.cut, sOff: tm.L }); I.L = LEN.natural; I.path = [I.mp, I.main];
  return I;
}

// ── 2. slide trombone (and its ancestor the sackbut: the same slide, a narrower bell) ───────────────────────────────
export function trombone(eng, o = {}) {
  const sack = !!o.sackbut, I = new Inst(eng, sack ? 'sackbut' : 'trombone', o), tt = new Turtle();
  const LEG = 68, ST = 3, ri = .66, ro = .78, R1 = 4.25, R2 = sack ? 7.8 : 10.5, bellR = sack ? 5.6 : 10.2, XMAX = 60;
  mp(tt, 1.15, { shank: 5.4 }); tt.set({ sys: G });
  tt.fwd(3, { r: .84 }).mark('rec');
  const segA = tt.segs.length; tt.fwd(ST, { r: ri, Lmax: ST + XMAX }).mark('outA');
  tt.fwd(LEG - ST, { sys: C, r: ro }).turn(180, R1, [0, -1, 0], { sys: C, r: ro }).fwd(LEG - ST, { sys: C, r: ro });
  const segB = tt.segs.length; tt.fwd(ST, { r: ri, Lmax: ST + XMAX });
  tt.fwd(3, { r: .88 }).mark('lock').fwd(25, { r: [.72, .8] }).mark('neck').turn(180, R2, [0, 1, 0], { r: [.8, 1.08] }).mark('bellStart');
  const fl = sack ? 40 : 36, rest = LEN.trombone - tt.L - fl - .9;
  tt.fwd(rest, { r: [1.08, 1.35] }).mark('bellMid').fwd(fl, { r: flare(1.35, bellR, sack ? .5 : .72), step: .6 }).fwd(.9, { r: bellR + .14, ri: bellR - .1 });
  I.main = I.tube(tt, { cut: o.cut }); I.L = LEN.trombone;
  const m = tt.marks, d = V(0, -2 * R1, 0);
  stay(I, m.rec.p.clone().add(V(1.5, 0, 0)), m.rec.p.clone().add(V(1.5, 0, 0)).add(d), .34);                       // inner slide stay
  I.hand = stay(I, m.outA.p.clone().add(V(2.2, 0, 0)), m.outA.p.clone().add(V(2.2, 0, 0)).add(d), .34);            // outer slide stay: the hand grip
  stay(I, V(m.rec.p.x - 1, 0, 0), V(m.rec.p.x - 1, 2 * R2 - 2 * R1, 0), .34);                                      // bell stay
  // slide position n (1…7, fractions allowed): each step one half step lower; the slide moves half the added tube
  I.xOf = n => I.L * (Math.pow(SEMI, n - 1) - 1) / 2;
  I.setSlide = x => { tt.segs[segA].L = tt.segs[segB].L = ST + x; I.main.update(); I.hand.position.x = x; I.x = x; };
  I.slideS = [tt.segs.slice(0, segA + 1).reduce((a, g) => a + g.L, 0), 0];
  I.pose = q => { if (q.pos) I.setSlide(I.xOf(+q.pos)); };
  return I;
}
export const sackbut = (eng, o = {}) => trombone(eng, { ...o, sackbut: true });

// ── 3. natural horn: a hoop, a bell, and a crook (the removable coil that sets the key) ─────────────────────────────
export function naturalHorn(eng, o = {}) {
  const I = new Inst(eng, 'nhorn', o), Rh = 14.5, tb = new Turtle();
  tb.set({ sys: G });
  tb.fwd(4, { r: [.74, .68] }).helix(2, Rh, 1.9, [0, -1, 0], [0, 0, -1], { r: [.64, 1.5] })
    .turn(50, 24, [0, -1, 0], { r: [1.5, 2.1] }).turn(26, 18, [0, 0, 1], { r: [2.1, 2.5] });
  const fl = LEN.hornBody - tb.L - .9;
  tb.fwd(fl, { r: flare(2.5, 14.2, .8), step: .5 }).fwd(.9, { r: 14.4, ri: 14.1 });
  const crook = L => {
    const tc = new Turtle(); mp(tc, .86, { shank: 4.6, funnel: true }); tc.set({ sys: C });
    tc.fwd(6, { r: [.46, .54] });
    const turns = L > 150 ? 2.875 : 1.875, exit = L > 150 ? 15 : 12.8, hl = L - tc.L - exit, pitch = 1.5, R = Math.sqrt(Math.pow(hl / (turns * TAU), 2) - Math.pow(pitch / TAU, 2));
    tc.helix(turns, R, pitch, [0, -1, 0], [0, 0, -1], { r: [.54, .6] }).fwd(exit, { r: [.6, .66] });
    const end = new THREE.Matrix4().makeBasis(tc.t, tc.u, tc.v).setPosition(tc.p).invert();         // carry its end onto the socket
    const t = I.tube(tc, { matrix: end }); t.Lc = L; return t;
  };
  I.crookF = crook(LEN.hornF - LEN.hornBody); I.crookD = crook(LEN.hornD - LEN.hornBody);
  I.body = I.tube(tb, { sOff: LEN.hornF - LEN.hornBody }); I.main = I.body; I.L = LEN.hornF;
  I.crookD.mesh.visible = false; I.path = [I.crookF, I.body];
  return I;
}

// ── 4. serpent: a conical wooden tube with six finger holes ─────────────────────────────────────────────────────────
function pad(I, at, n, r, parent) {          // a hole in the tube wall: a chimney ring and a cover that lifts off along n
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().normalize());
  const ch = I.part(cyl(r * .86, -.5, .22, 32), C, { parent }); ch.position.copy(at); ch.quaternion.copy(q);
  const cov = I.part(lathe([[0, .22], [r, .22], [r, .5], [r * .55, .62], [0, .62]], 32), C, { parent }); cov.position.copy(at); cov.quaternion.copy(q);
  cov.userData.home = at.clone(); cov.userData.n = n.clone().normalize();
  return cov;
}
export function serpent(eng, o = {}) {
  const I = new Inst(eng, 'serpent', o), tt = new Turtle({ t: [Math.cos(-75 * RAD), Math.sin(-75 * RAD), 0], u: [0, 0, 1] });
  mp(tt, 1.05, { shank: 4.8 }); tt.set({ sys: G });
  tt.fwd(5, { r: [.5, .6] }).yaw(75, 11, { r: [.6, .72] }).fwd(7, { r: [.72, .82] }).mark('body');
  // six runs side by side, joined by bends of a little more than a half turn: 2.4 m of tube in an instrument under a metre tall
  const s0 = tt.L, ops = [['f', 5], ['y', -188, 5.2], ['f', 15], ['y', 196, 5.6], ['f', 16], ['y', -196, 6.2], ['f', 16], ['y', 196, 7.2], ['f', 15], ['y', -196, 8.4], ['f', 12], ['y', 60, 12]];
  const used = ops.reduce((a, q) => a + (q[0] === 'f' ? q[1] : Math.abs(q[1]) * RAD * q[2]), 0);
  ops.push(['f', LEN.serpent - s0 - used]);
  tt.fwd(.01, { r: 1.25 }); taper(tt, ops, 1.15, 4.7, { wall: .42 });
  I.main = I.tube(tt, { cut: o.cut }); I.L = LEN.serpent;
  const bl = I.main.length - s0; I.holes = []; I.holeS = [];
  for (const f of [.40, .445, .49, .62, .665, .71]) {
    const s = s0 + f * bl, fr = I.main.frameAt(s), p = fr.p.clone().applyMatrix4(tt.start), n = V(0, 0, 1);
    I.holes.push(pad(I, p.addScaledVector(n, fr.r - .12), n, 1.5)); I.holeS.push(s);
  }
  I.openHole = (i, k) => { const c = I.holes[i]; c.position.copy(c.userData.home).addScaledVector(c.userData.n, 2.4 * k); };
  return I;
}

// ── 5. ophicleide: a keyed bass, folded like a hairpin ───────────────────────────────────────────────────────────────
export function ophicleide(eng, o = {}) {
  const I = new Inst(eng, 'ophicleide', o), tt = new Turtle({ u: [0, 0, 1] });
  mp(tt, 1.12, { shank: 5 }); tt.set({ sys: G });
  tt.fwd(5, { r: [.56, .62] }).helix(1.25, 4.6, 2.0, [0, -1, 0], [0, 0, -1], { r: [.62, .8] }).fwd(3, { r: [.8, .9] }).mark('body');
  const s0 = tt.L, bow = Math.PI * 4.6, fl = 17, rem = LEN.ophicleide - s0 - bow - fl - 1, down = rem * .485, up = rem - down;
  taper(tt, [['f', down], ['y', 180, 4.6], ['f', up]], .95, 5.0, { wall: .16 });
  tt.mark('throat').fwd(fl, { r: flare(5.0, 10.4, .55), step: .5 }).fwd(1, { r: 10.6, ri: 10.3 });
  I.main = I.tube(tt, { cut: o.cut }); I.L = LEN.ophicleide;
  I.holes = []; I.holeS = [];
  const sUp = s0 + down + bow;
  for (let i = 0; i < 9; i++) {
    const s = sUp + up * (.12 + .095 * i), fr = I.main.frameAt(s), p = fr.p.clone().applyMatrix4(tt.start), n = V(0, 0, 1);
    const at = p.clone().addScaledVector(n, fr.r - .1), rr = 1.25 + .16 * i;
    I.holes.push(pad(I, at, n, rr)); I.holeS.push(s);
    const arm = I.part(rod(at.clone().add(V(0, 0, .45)), at.clone().add(V(-fr.r - 1.6, -2.2, .45)), .16), C);          // key arm
    I.holes[i].userData.arm = arm;
  }
  I.openHole = (i, k) => { const c = I.holes[i]; c.position.copy(c.userData.home).addScaledVector(c.userData.n, 2.6 * k); };
  return I;
}

// ── the piston valve (teaching layout) ──────────────────────────────────────────────────────────────────────────────
// Main bore along x at height 0. The loop's two legs leave the casing on the +z side at heights 0 and 2.4. The piston is
// an open cage carrying three passages: one straight (in use when up), two elbows (in use when down, 1.2 lower):
// in → upper leg, lower leg → out. Air flows toward −x.
function pistonValve(I, c, k, cut, back) {
  const g = new THREE.Group(); g.position.copy(c); if (back) g.rotation.y = Math.PI; I.group.add(g);   // back: the loop leaves on the −z side
  const sz = back ? -1 : 1;
  const pr = .86 * k, lr = .5 * k, li = .4 * k, STROKE = 1.2 * k;
  const casing = I.part(merge([
    lathe([[.92 * k, -2.5 * k], [1.06 * k, -2.5 * k], [1.06 * k, 5.2 * k], [.92 * k, 5.2 * k]], 72),
    lathe([[0, -3.0 * k], [1.13 * k, -3.0 * k], [1.13 * k, -2.5 * k], [0, -2.5 * k]], 72),                      // bottom cap
    lathe([[.27 * k, 5.2 * k], [1.13 * k, 5.2 * k], [1.13 * k, 5.7 * k], [.27 * k, 5.7 * k]], 72),              // top cap
  ]), N0, { parent: g, cut });
  const pg = new THREE.Group(); g.add(pg);
  const P = (geo, sys = C) => I.part(geo, sys, { parent: pg });
  const pts = (a, b, n = 2) => [a, b].length && Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n));
  const parts = [
    P(merge([
      lathe([[0, 4.3 * k], [pr, 4.3 * k], [pr, 4.65 * k], [0, 4.65 * k]], 56), lathe([[0, -.85 * k], [pr, -.85 * k], [pr, -.5 * k], [0, -.5 * k]], 56),
      rod(V(-.6 * k, -.5 * k, -.58 * k), V(-.6 * k, 4.3 * k, -.58 * k), .1 * k), rod(V(.6 * k, -.5 * k, -.58 * k), V(.6 * k, 4.3 * k, -.58 * k), .1 * k),
      cyl(.2 * k, 4.65 * k, 8.3 * k, 20),                                                                       // stem
      lathe([[0, 8.3 * k], [.85 * k, 8.3 * k], [.85 * k, 8.75 * k], [0, 8.75 * k]], 48),                         // finger button
    ])),
    P(sweepPoly(pts(V(pr, 0, 0), V(-pr, 0, 0), 2), lr, li)),                                                     // straight passage
    P(sweepPoly(bezier(V(pr, 1.2 * k, 0), V(.1 * k, 1.2 * k, 0), V(0, 3.6 * k, .1 * k), V(0, 3.6 * k, pr), 22), lr, li)),      // in → upper leg
    P(sweepPoly(bezier(V(0, 1.2 * k, pr), V(0, 1.2 * k, .25 * k), V(-.25 * k, 1.2 * k, 0), V(-pr, 1.2 * k, 0), 18), lr, li)),  // lower leg → out
  ];
  return { g, casing, pg, parts, STROKE, set(d) { pg.position.y = -STROKE * d; }, legUp: c.clone().add(V(0, 2.4 * k, sz * 1.06 * k)), legLo: c.clone().add(V(0, 0, sz * 1.06 * k)) };
}

// ── 6. trumpet in B♭: three piston valves ───────────────────────────────────────────────────────────────────────────
export function trumpet(eng, o = {}) {
  const I = new Inst(eng, 'trumpet', o), r = .6, VS = 2.6, CR = 1.06, tt = new Turtle({ p: [-31, 6.2, 1.9] });
  mp(tt, 1); tt.set({ sys: G, r });
  tt.fwd(2.6, { r: .76 }); tt.fwd(16 - tt.p.x).mark('tune').turn(180, 3.24, [0, -6.2, -1.9]);
  tt.fwd(16 - (VS + CR)).mark('v3').fwd(2 * CR, { hide: true }).fwd(VS - 2 * CR).mark('v2').fwd(2 * CR, { hide: true }).fwd(VS - 2 * CR).mark('v1').fwd(2 * CR, { hide: true });
  tt.fwd(21 - VS - CR).turn(180, 3.24, [0, 6.2, -1.9]).mark('bell');
  const rest = LEN.trumpet - tt.L - 30 - .9;
  tt.fwd(rest, { r: [r, .74] }).fwd(30, { r: flare(.74, 6.1, .68), step: .5 }).fwd(.9, { r: 6.22, ri: 6.0 });
  I.main = I.tube(tt, { cut: o.cut }); I.L = LEN.trumpet;
  I.valves = []; I.loops = [];
  const add = [0, SEMI * SEMI - 1, SEMI - 1, Math.pow(SEMI, 3) - 1];           // valve 1: a whole step, 2: a half step, 3: a step and a half
  for (const n of [1, 2, 3]) {
    // valve 2's loop lies in front, where the section is cut; the loops of 1 and 3 run behind, toward the bell and the mouthpiece
    const back = n !== 2, c = V((2 - n) * VS, 0, 0), v = pistonValve(I, c, 1, n === 2 ? o.cutValve : null, back), dL = I.L * add[n];
    const tl = new Turtle({ p: v.legUp, t: [0, 0, back ? -1 : 1], u: [0, 1, 0] }); tl.set({ sys: C, r: .5 });
    if (n === 2) { const a = (dL - 1.2 - Math.PI * 1.0 - Math.PI * 1.2) / 2; tl.fwd(.6).turn(90, 1.0, [-1, 0, 0]).fwd(a).turn(180, 1.2, [0, -1, 0]).fwd(a).turn(90, 1.0, [0, 0, -1]).fwd(.6); }
    else {
      const dir = n === 1 ? 1 : -1, b = (dL - 1.6 - Math.PI * 1.3 - Math.PI * 1.2) / 2;
      tl.fwd(.8).turn(90, 1.3, [dir, 0, 0]).fwd(b).turn(180, 1.2, [0, -1, 0]).fwd(b).turn(90, 1.3, [0, 0, 1]).fwd(.8);
    }
    const loop = I.tube(tl, { sOff: tt.marks['v' + n].s + CR }); loop.dL = dL; I.loops[n] = loop; I.valves[n] = v; v.sIn = tt.marks['v' + n].s;
  }
  // stays and details in the neutral
  const lead = V(0, 6.2, 1.9), bell = V(0, 6.2, -1.9);
  for (const x of [-12, 9]) stay(I, V(x, 6.2, 1.9), V(x, 6.2, -1.9), .22);
  stay(I, V(-VS, 5.7, 0), lead.clone().setX(-VS), .2); stay(I, V(VS, 5.7, 0), bell.clone().setX(VS), .2);
  I.press = (n, d) => I.valves[n].set(d);
  return I;
}

// ── the rotary valve (teaching layout) ──────────────────────────────────────────────────────────────────────────────
// Axis z. Four ports on the rim, 90° apart: in 135°, out 225°, loop out 45°, loop back 315° (before `th` rotation).
// The rotor carries two curved channels, each joining two neighbouring ports. At rest: in–out, and the loop closed on
// itself. A quarter turn: in–loop, loop–out.
function arcPts(cx, cy, r, a0, a1, n = 24) { return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }); }
function slabZ(outline, z0, z1) {
  const sh = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, z0); g.computeVertexNormals(); return g;
}
function rotaryValve(I, c, k, th, cut) {
  const g = new THREE.Group(); g.position.copy(c); g.rotation.z = th; I.group.add(g);
  const Ro = 1.9 * k, Ri = 1.66 * k, Rr = 1.6 * k, w = 1.0 * k, zh = 1.05 * k;
  const ringSeg = (a0, a1) => slabZ([...arcPts(0, 0, Ro, a0, a1, 20), ...arcPts(0, 0, Ri, a1, a0, 20)], -zh, zh);
  const gap = 20 * RAD, segs = [0, 90, 180, 270].map(a => ringSeg((a - 45) * RAD + gap, (a + 45) * RAD - gap));
  const zc = g => { g.rotateX(Math.PI / 2); return g; };                                  // a lathe about y, turned to lie about z
  const casing = I.part(merge([...segs, zc(lathe([[0, -zh - .3 * k], [Ro, -zh - .3 * k], [Ro, -zh], [0, -zh]], 72))]), N0, { parent: g, cut });
  const lid = I.part(merge([zc(lathe([[0, zh], [Ro, zh], [Ro, zh + .3 * k], [.5 * k, zh + .3 * k], [.5 * k, zh + .75 * k], [0, zh + .75 * k]], 72))]), N0, { parent: g });
  // rotor: a body with two notches, and the two crescents that close the channels on the rim side
  const rg = new THREE.Group(); g.add(rg);
  const ro = Rr + w / 2, rin = Rr - w / 2, D = Math.SQRT2 * Rr;
  const bo = Math.acos((3 * Rr * Rr - ro * ro) / (2 * Math.SQRT2 * Rr * Rr)), bi = Math.acos((3 * Rr * Rr - rin * rin) / (2 * Math.SQRT2 * Rr * Rr));
  const notch = al => {                                  // the channel's inner wall: an arc about the corner point, from rim to rim
    const cx = D * Math.cos(al), cy = D * Math.sin(al), p0 = [Rr * Math.cos(al - bo), Rr * Math.sin(al - bo)], p1 = [Rr * Math.cos(al + bo), Rr * Math.sin(al + bo)];
    let a0 = Math.atan2(p0[1] - cy, p0[0] - cx), a1 = Math.atan2(p1[1] - cy, p1[0] - cx); while (a1 > a0) a1 -= TAU; if (a0 - a1 > Math.PI) a1 += TAU;
    return arcPts(cx, cy, ro, a0, a1, 28);
  };
  const body = [...arcPts(0, 0, Rr, bo, Math.PI - bo, 30), ...notch(Math.PI), ...arcPts(0, 0, Rr, Math.PI + bo, TAU - bo, 30), ...notch(0)];
  const cres = al => {
    const cx = D * Math.cos(al), cy = D * Math.sin(al), p0 = [Rr * Math.cos(al - bi), Rr * Math.sin(al - bi)], p1 = [Rr * Math.cos(al + bi), Rr * Math.sin(al + bi)];
    let a0 = Math.atan2(p1[1] - cy, p1[0] - cx), a1 = Math.atan2(p0[1] - cy, p0[0] - cx); if (Math.abs(a1 - a0) > Math.PI) a1 += a1 < a0 ? TAU : -TAU;
    return [...arcPts(0, 0, Rr, al - bi, al + bi, 16), ...arcPts(cx, cy, rin, a0, a1, 16)];
  };
  const rotor = I.part(merge([slabZ(body, -zh + .12 * k, zh - .1 * k), slabZ(cres(0), -zh + .12 * k, zh - .1 * k), slabZ(cres(Math.PI), -zh + .12 * k, zh - .1 * k),
    zc(lathe([[0, -zh + .02 * k], [Rr, -zh + .02 * k], [Rr, -zh + .12 * k], [0, -zh + .12 * k]], 64)), zc(cyl(.34 * k, zh - .1 * k, zh + .2 * k, 24))]), C, { parent: rg });
  const port = a => c.clone().add(V(Ro * Math.cos(a * RAD + th), Ro * Math.sin(a * RAD + th), 0));
  return { g, casing, lid, rotor, rg, Ro, k, th, set(q) { rg.rotation.z = -q * Math.PI / 2; }, lift(h) { lid.position.z = h; }, in: port(135), out: port(225), loopA: port(45), loopB: port(315) };
}
// pass the main tube through a rotary valve: it arrives at the `in` port heading for the centre and leaves by `out`
function thruRotary(I, tt, k, n, cut) {
  const Ro = 1.9 * k, c = tt.p.clone().addScaledVector(tt.t, Ro), th = (tt.hd - 315) * RAD;
  tt.mark('v' + n); tt.yaw(-90, Ro, { hide: true });
  const v = rotaryValve(I, c, k, th, cut); v.sIn = tt.marks['v' + n].s; return v;
}
// a valve loop as a coil: out of the `loop out` port, `wind` + ¾ windings about an axis parallel to the valve's, back into
// the `loop back` port. The coil is centred on the port plane, so both ends meet their ports; its radius sets the length.
function coilLoop(I, v, dL, wind, sOff, o = {}) {
  const k = v.k, th = v.th, Ro = v.Ro, zs = o.zs ?? 1, pitch = (o.pitch ?? 1.22) * k, b = pitch / TAU, turns = wind + .75, Th = turns * TAU;
  const ex = V(Math.cos(th), Math.sin(th), 0), ey = V(-Math.sin(th), Math.cos(th), 0), ez = V(0, 0, 1), c0 = v.g.position;
  const dA = ex.clone().add(ey).normalize(), dB = ex.clone().sub(ey).normalize();
  const build = F => {
    const rho = Ro + F, tl = new Turtle({ p: v.loopA, t: dA, u: [0, 0, 1] }); tl.set({ sys: C, r: .52 * k });
    const Ps = c0.clone().addScaledVector(ex, Math.SQRT2 * rho - Math.SQRT1_2 * rho).addScaledVector(ey, Math.SQRT1_2 * rho).addScaledVector(ez, -zs * b * Th / 2);
    const Ts = dA.clone().multiplyScalar(rho).addScaledVector(ez, zs * b).normalize();
    tl.fwd(.35 * k).biarc(Ps, Ts);
    tl.helix(turns, rho, pitch, c0.clone().addScaledVector(ex, Math.SQRT2 * rho).sub(tl.p).setZ(0), [0, 0, zs]);
    tl.biarc(v.loopB.clone().addScaledVector(dB, .35 * k), dB.clone().negate()).fwd(.35 * k);
    return tl;
  };
  let lo = 1.0 * k, hi = 60; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (build(m).L < dL) lo = m; else hi = m; }
  const tl = build((lo + hi) / 2), loop = I.tube(tl, { sOff }); loop.dL = dL; loop.miss = tl.p.distanceTo(v.loopB); return loop;
}

// ── 7. horn in F: three rotary valves, a hoop, a wide bell ───────────────────────────────────────────────────────────
export function horn(eng, o = {}) {
  const I = new Inst(eng, 'horn', o), Rh = 15.5, zf = 1.7, S = 7.9, tt = new Turtle({ p: [-17.6, Rh, zf] });
  mp(tt, .86, { shank: 4.6, funnel: true }); tt.set({ sys: G });
  tt.fwd(-tt.p.x, { r: [.46, .56] }).yaw(-270, Rh, { r: [.56, .62] }).fwd(7.12, { r: .62 }).yaw(-135, 3, { r: .62 });
  I.valves = []; I.loops = [];
  for (const n of [1, 2, 3]) {
    I.valves[n] = thruRotary(I, tt, 1, n, n === 2 ? o.cutValve : null);
    if (n < 3) tt.yaw(90, (S - 2 * 1.9 * Math.SQRT1_2) / Math.SQRT2, { r: .62 });
  }
  // merge counter-clockwise onto the hoop, one layer back, then round it twice and out to the bell
  { const p = tt.p, nl = V(-tt.t.y, tt.t.x, 0), rho = (Rh * Rh - (p.x * p.x + p.y * p.y)) / (2 * (nl.x * p.x + nl.y * p.y + Rh));
    const cx = p.x + rho * nl.x, cy = p.y + rho * nl.y, tang = Math.atan2(cy, cx), ang = ((tang / RAD + 90) - tt.hd + 720) % 360;
    tt.helix(ang / 360, rho, -zf / (ang / 360), nl, [0, 0, -1], { r: [.62, .66] }); }
  const pos = Math.atan2(tt.p.y, tt.p.x) / RAD, toBottom = ((270 - pos) % 360 + 360) % 360;
  tt.helix((toBottom + 360) / 360, Rh, 1.8, V(-tt.p.x, -tt.p.y, 0), [0, 0, -1], { r: [.66, 1.0] });
  tt.helix(1, Rh + 1.4, 3.2, V(-tt.p.x, -tt.p.y, 0), [0, 0, -1], { r: [1.0, 2.5] }).turn(24, 20, [0, 0, 1], { r: [2.5, 2.9] }).mark('bell');
  const fl = LEN.hornF - tt.L - .9;
  tt.fwd(fl, { r: flare(2.9, 15.3, .8), step: .5 }).fwd(.9, { r: 15.5, ri: 15.2 });
  I.main = I.tube(tt, { cut: o.cut }); I.L = LEN.hornF;
  const add = [0, SEMI * SEMI - 1, SEMI - 1, Math.pow(SEMI, 3) - 1], wind = [0, 1, 0, 2];
  for (const n of [1, 2, 3]) I.loops[n] = coilLoop(I, I.valves[n], I.L * add[n], wind[n], I.valves[n].sIn);
  I.press = (n, d) => I.valves[n].set(d);
  return I;
}

// ── 8. tuba in BB♭: the same idea, 5.5 m of wide conical tube ───────────────────────────────────────────────────────
export function tuba(eng, o = {}) {
  const I = new Inst(eng, 'tuba', o), k = 1.5, zf = 9, S = 12, tt = new Turtle({ p: [-34, 66, zf] });
  mp(tt, 1.45, { shank: 4.2 }); tt.set({ sys: G });
  tt.fwd(6, { r: [.8, .86] }).yaw(-45, 12, { r: [.86, .9] });
  I.valves = []; I.loops = [];
  for (const n of [1, 2, 3]) {
    I.valves[n] = thruRotary(I, tt, k, n, null);
    if (n < 3) tt.yaw(90, (S - 2 * 1.9 * k * Math.SQRT1_2) / Math.SQRT2, { r: .95 });
  }
  // dive back to the coil plane, then spiral outward: three laps, each wider, and up into the bell
  tt.yaw(45, 5, { r: [.95, 1.0] }).turn(90, 4.5, [0, 0, -1], { r: [1.0, 1.05] }).turn(90, 4.5, [0, -1, 0], { r: [1.05, 1.1] }).mark('coil');
  const x0 = tt.p.x, s1 = tt.L;
  const laps = ext => [['f', 26 + ext], ['y', -180, 6], ['f', 30 + ext], ['y', -180, 9.2], ['f', 38 + ext], ['y', -180, 12.4], ['f', 42 + ext], ['y', -180, 16.4], ['f', 46 + ext], ['y', -180, 20.6]];
  const lapLen = ext => laps(ext).reduce((a, q) => a + (q[0] === 'f' ? q[1] : Math.abs(q[1]) * RAD * q[2]), 0);
  const stack = 34, fl = 40, ext = (LEN.tuba - s1 - lapLen(0) - stack - fl - 1.2) / 5;
  taper(tt, laps(ext), 1.1, 6.4, {}, 1.25);
  tt.mark('stack').fwd(stack, { r: [6.4, 8.2] }).fwd(fl, { r: flare(8.2, 22.3, .72), step: .7 }).fwd(1.2, { r: 22.6, ri: 22.2 });
  I.main = I.tube(tt, { cut: o.cut, M: 44 }); I.L = LEN.tuba; void x0;
  const add = [0, SEMI * SEMI - 1, SEMI - 1, Math.pow(SEMI, 3) - 1], wind = [0, 1, 0, 2];
  for (const n of [1, 2, 3]) I.loops[n] = coilLoop(I, I.valves[n], I.L * add[n], wind[n], I.valves[n].sIn);
  I.press = (n, d) => I.valves[n].set(d);
  return I;
}
