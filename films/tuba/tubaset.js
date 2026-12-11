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
// 2.2 m of conical tube (8-foot C): a brass crook from the mouthpiece, then the wooden body bent in four bends, each wider
// than the last, so the six finger holes fall in two groups of three where the hands reach: holes 1–3 at the end of the
// second leg, just before the third bend; holes 4–6 at the start of the fourth bend. Hole positions are measured on a
// serpent by Baudouin (Paris, c. 1810), from the mouthpiece end: 1168, 1207, 1245, 1588, 1629, 1670 mm.
// Mouthpiece large (bass size).
// holes: SERP.holes[i] = semitones above C2 for the note made by opening holes up to i (nearest the bell first);
// SERP.at[i] = where that hole is (metres along the tube). The column ends past a small hole, not at it.
export const SERP = { L: 2.20, f1: 65.41, holes: [2, 4, 5, 7, 9, 11], at: [1.670, 1.629, 1.588, 1.245, 1.207, 1.168] };
export function serpent() {
  const L = SERP.L, al = .06, bend = PI - 2 * al;
  const cmds = [S(.03, { id: 'lead' }), A(.30, -(PI - al), { id: 'crook' }), S(.035), S(.05),
    A(bend * .05, bend), S(.22, { id: 'legA' }), A(bend * .06, -bend), S(.31, { id: 'legB' }),
    A(bend * .075, bend), S(.094), A(bend * .095, -bend)];
  const rest = L - sumLen(cmds);
  const ins = new Instrument({
    name: 'serpent', ds: .006, M: 32, wall: .0016, yGround: -.062, dyeEdge: .012, wetW: .1, mp: { sr: 1.8, su: 1.05 },
    makeCmds: () => [...cmds.map(c => ({ ...c })), A(rest, -1.2, { id: 'end' })],
    boreFn: L => boreProfile({ L, r0: .0062, rb: .0085, leadLen: .36, cone: 4.2, F: .1, R: .053, gamma: .7 }),
    build(ins) {
      ins.holes = SERP.holes.map((k, i) => ({ k, ...toneHole(ins, SERP.at[i], .0065, false) }));
      ins.onUpdate = () => { for (const h of ins.holes) placeHole(ins, h); };
    },
  });
  return ins;
}

// ───────────────────────── the ophicleide ─────────────────────────
// 2.54 m of brass to the bell rim (8-foot C): a crook from the mouthpiece with one full spiral turn, a narrow branch down,
// a bow, the wide bell branch back up to a 22 cm bell. Nine keys over wide holes. Key 1, nearest the bell, stands open, so
// at rest the column ends there (C); each other key, opened, ends it a semitone higher: key n at Lc · 2^(−(n−1)/12).
export const OPH = { L: 2.535, Lc: 2.393, f1: 65.41, keys: [1, 2, 3, 4, 5, 6, 7, 8, 9] };
export const keyS = n => OPH.Lc * Math.pow(2, -(n - 1) / 12);
export function ophicleide() {
  const L = OPH.L;
  const cmds = [S(.03, { id: 'lead' }), A(.10, -.9), A(2 * PI * .065, -2 * PI, { id: 'crook', dy: -.03 }), A(.10, -(PI / 2 - .9)),
    S(.03), S(.80, { id: 'narrow', dy: .03 }), A(PI * .07, PI, { id: 'bow' })];
  const rest = L - sumLen(cmds);
  const ins = new Instrument({
    name: 'ophicleide', ds: .006, M: 32, wall: .0012, yGround: -.115, dyeEdge: .012, wetW: .1, mp: { sr: 1.7, su: 1.05 },
    makeCmds: () => [...cmds.map(c => ({ ...c })), S(rest, { id: 'bell' })],
    boreFn: L => boreProfile({ L, r0: .0062, rb: .0080, leadLen: .45, cone: 3.2, F: .36, R: .11, gamma: .78 }),
    build(ins) {
      const bore = ins.boreFn(L);
      ins.holes = OPH.keys.map(n => { const s = keyS(n); return { k: n - 1, n, ...toneHole(ins, s, Math.min(.017, .42 * bore(s)), true) }; });
      ins.onUpdate = () => { for (const h of ins.holes) placeHole(ins, h); };
    },
  });
  return ins;
}

// ───────────────────────── tubas ─────────────────────────
// Each valve: a casing, a piston with stem and button, and its loop of tube, drawn shorter than real (the ruler uses the
// real length). axis: the piston's direction in the instrument (button end); loopTh: the loop's heading from the casing.
export const TUBA = { L: 5.50, f1: 29.14, R: .22 };
export const TUBF = { L: 3.70, f1: 43.65, R: .085 };
export const VALVES = { 1: 2, 2: 1, 3: 3, 4: 5 };                // today's tuba: semitones each valve lowers
export const VALVES_F = { 1: 2, 2: 1, 3: 5, 4: 2, 5: 1 };        // the 1835 tuba (Berlin, VSL): tone, semitone, fourth, and a second tone and semitone
function addValves(ins, { L, semis, at, rc, hc, axis, loopTh, loopY, loopR = .014, wide = false }) {
  ins.valves = [];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  semis.forEach((semi, i) => {
    const id = i + 1, s = at[i];
    const real = L * (Math.pow(2, semi / 12) - 1), drawn = Math.min(.44, .1 + real * .2);
    const grp = new THREE.Group(); grp.quaternion.copy(q); ins.extras.add(grp);
    const casing = new THREE.Mesh(cylinder(rc, -hc * .45, hc * .55, 36), ctrlMat());
    const piston = new THREE.Mesh(cylinder(rc * .8, hc * .55, hc * .55 + .008, 32), ctrlMat());
    const stem = new THREE.Mesh(cylinder(.003, hc * .55 + .008, hc * .55 + .036, 16), ctrlMat());
    const btn = new THREE.Mesh(cylinder(wide ? rc * .75 : .0155, hc * .55 + .036, hc * .55 + .044, 36), ctrlMat());
    piston.add(stem, btn); grp.add(casing, piston);
    for (const m of [casing, piston, stem, btn]) { ins.meshes.push(m); ins.extraMeshes.push(m); }
    const P = samplePath(loopCmds(drawn, loopR), 1, loopTh(i));
    const lt = new Tube(P.s.length, 24);
    lt.update(P, P.s.map(() => .0085), P.s.map(() => .0012), 0);
    const loop = ins.addExtra(new THREE.Mesh(lt.geo, makeMat({ colA: PAL.neutral, colB: PAL.trans, edge: .004, wetW: .03 })));
    ins.valves.push({ id, semi, s, real, drawn, Lloop: P.L, grp, casing, piston, stem, btn, loop, y: loopY(i), press: 0 });
  });
  ins.onUpdate = () => {
    for (const v of ins.valves) {
      const a = ins.at(v.s);
      v.grp.position.set(a.x, a.y, a.z); v.piston.position.set(0, -.022 * v.press, 0);
      v.loop.position.set(a.x, v.y, a.z);
    }
  };
}

// The bass tuba in F (Wieprecht and Moritz, Berlin, 1835): a tall, narrow oval, a 17 cm bell. Five short, wide valves
// ("Berliner Pumpen") stand in one column along the tube, two for the left hand above three for the right; their pistons
// point out of the instrument, toward the player.
export function tubaF() {
  const L = TUBF.L, nv = 5, sp = .05, gap = .035;
  const vw = .03 + nv * sp + gap;
  const head = [S(.03, { id: 'lead0' }), S(.36, { id: 'lead' }), A(PI * .04, PI), S(.05), S(vw, { id: 'valves' }), S(.05)];
  const sV = sumLen(head.slice(0, 4));
  const radii = [.055, .075], legs = [.66, .70], bowR = .095;
  const wraps = []; radii.forEach((r, i) => { wraps.push(A(PI * r, PI)); wraps.push(S(legs[i])); });
  const fixed = [...head, ...wraps, A(PI * bowR, PI, { id: 'bow' })];
  const rest = L - sumLen(fixed);
  const ins = new Instrument({
    name: 'tubaF', ds: .008, M: 36, wall: .0014, yGround: -.095, dyeEdge: .015, wetW: .12, mp: { sr: 1.8, su: 1.05 },
    makeCmds: () => [...fixed.map(c => ({ ...c })), S(rest, { id: 'bell' })],
    boreFn: L => boreProfile({ L, r0: .0080, rb: .0090, leadLen: .40, cone: 2.4, F: .34, R: TUBF.R, gamma: .8 }),
    build(ins) {
      const at = [0, 1, 2, 3, 4].map(i => sV + .015 + sp / 2 + i * sp + (i >= 2 ? gap : 0));
      addValves(ins, { L, semis: [1, 2, 3, 4, 5].map(i => VALVES_F[i]), at, rc: .021, hc: .05, wide: true, axis: new THREE.Vector3(0, 1, 0),
        loopTh: i => i % 2 ? -PI / 2 : PI / 2, loopY: i => .044 + .008 * i });
    },
  });
  ins.sValves = sV;
  return ins;
}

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

export function tubaB() {
  const L = TUBA.L, { fixed, rest, sV, sp, lift } = tubaLayout(L);
  const ins = new Instrument({
    name: 'tuba', ds: .008, M: 36, wall: .0014, yGround: -lift - .225, dyeEdge: .015, wetW: .12, mp: { sr: 1.9, su: 1.05 },
    makeCmds: () => [...fixed.map(c => ({ ...c })), S(rest, { id: 'bell' })],
    // the bore widens slowly through the wraps (1.9 cm at the valves, 5.7 cm in the bottom bow) and flares in the last 0.95 m
    boreFn: L => boreProfile({ L, r0: .0085, rb: .0095, leadLen: .45, cone: 2.0, F: .95, R: TUBA.R, gamma: .8 }),
    build(ins) {
      const at = [0, 1, 2, 3].map(i => sV + .015 + sp / 2 + i * sp);
      // local +z is up the picture once the group is turned (the bell's direction): the pistons point that way, the valve
      // slides hang down (heading π/2), in front of the wraps
      addValves(ins, { L, semis: [1, 2, 3, 4].map(i => VALVES[i]), at, rc: .017, hc: .13, axis: new THREE.Vector3(0, 0, 1),
        loopTh: () => PI / 2, loopY: () => 0, loopR: .012 });
    },
  });
  ins.sValves = sV;
  return ins;
}
