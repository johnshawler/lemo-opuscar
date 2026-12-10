// A brass instrument is one tube. Here a tube is a list of segments, each a length and a curvature, swept with a round
// section whose radius follows a profile. Because the path is stored as lengths and bends (never as points), it can be
// straightened without stretching: multiply every curvature by c (1 = as built, 0 = a straight tube of the same length).
import * as THREE from 'three';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const SYS = { neutral: 0, energy: 1, trans: 2, control: 3, accent: 4 };

// ── segment constructors ─────────────────────────────────────────────────────────────────────────────────────────────
// The moving frame is (T forward, U up, V = T × U). A bend turns T about the axis cos(ph)·U + sin(ph)·V:
//   ph = 0   → a turn in the T–V plane (positive = toward −V, a left turn seen from above)
//   ph = 90° → a pitch (positive = toward +U)
export const st = (L, o = {}) => ({ L, k: 0, ph: 0, tw: 0, ...o });
export const arc = (degs, R, phDeg = 0, o = {}) => ({ L: Math.abs(degs) * RAD * R, k: Math.sign(degs) / R, ph: phDeg * RAD, tw: 0, ...o });
// a helix: `turns` of radius R, rising `pitch` per turn (signed), first bend axis at phDeg
export const helix = (turns, R, pitch, phDeg = 0, o = {}) => {
  const b = pitch / TAU, d = R * R + b * b;
  return { L: Math.abs(turns) * TAU * Math.sqrt(d), k: Math.sign(turns) * R / d, tw: b / d, ph: phDeg * RAD, ...o };
};
export const pathLength = segs => segs.reduce((a, g) => a + g.L, 0);

// bell flare (a Bessel horn): radius r0 at the start of the segment, r1 at the rim, exponent g (0.5 gentle … 0.9 sudden)
export const flare = (r0, r1, g = 0.7) => {
  const q = Math.pow(r1 / r0, 1 / g) - 1;                 // d0 as a fraction of the segment length
  return u => r1 * Math.pow(1 / (1 + (1 - u) * q), g);
};
const radOf = (spec, u, dflt) => spec == null ? dflt : typeof spec === 'function' ? spec(u) : Array.isArray(spec) ? spec[0] + (spec[1] - spec[0]) * u : spec;

function rot(v, a, cs, sn) {             // rotate v about unit axis a (Rodrigues), in place
  const d = a.x * v.x + a.y * v.y + a.z * v.z;
  const cx = a.y * v.z - a.z * v.y, cy = a.z * v.x - a.x * v.z, cz = a.x * v.y - a.y * v.x;
  v.x = v.x * cs + cx * sn + a.x * d * (1 - cs);
  v.y = v.y * cs + cy * sn + a.y * d * (1 - cs);
  v.z = v.z * cs + cz * sn + a.z * d * (1 - cs);
}

export class Tube {
  // segs: [{L, k, ph, tw, sys, r, ri, wall, solid, step, Lmax}]   o: {M, wall, dth, ds, sOff}
  constructor(segs, o = {}) {
    this.segs = segs; this.M = o.M || 36; this.wall = o.wall ?? 0.11; this.sOff = o.sOff || 0;
    this.c = 1; this.fat = 0; this.fatP = 4; this.fatWall = .15;
    this.pose = new THREE.Matrix4(); this.anchorS = 0;
    const dth = (o.dth || 6) * RAD, dsm = o.ds || 3;
    // stations: every segment owns n+1 of them (so a colour or radius step between two segments stays crisp)
    const st = []; this.segFirst = [];
    segs.forEach((g, i) => {
      const L = g.Lmax ?? g.L;
      const n = Math.max(1, Math.ceil(Math.abs(g.k) * L / dth), Math.ceil(L / (g.step || dsm)), g.n || 1);
      this.segFirst.push(st.length); g._n = n;
      for (let j = 0; j <= n; j++) st.push({ i, u: j / n });
    });
    this.st = st; const N = this.N = st.length;
    this.P = new Float64Array(N * 3); this.T = new Float64Array(N * 3); this.U = new Float64Array(N * 3); this.V = new Float64Array(N * 3);
    this.S = new Float64Array(N); this.rO = new Float64Array(N); this.rI = new Float64Array(N); this.dO = new Float64Array(N); this.dI = new Float64Array(N);
    this._topology();
    this.update();
  }

  // rings: {q station, skin 0 outer / 1 inner, mode 0 radial / +1 axial forward / −1 axial back}
  _topology() {
    const M = this.M, rings = [], idx = [], st = this.st, segs = this.segs;
    const ring = (q, skin, mode) => { rings.push({ q, skin, mode }); return rings.length - 1; };
    const strip = (a, b, flip) => {
      for (let j = 0; j < M; j++) {
        const j1 = (j + 1) % M, a0 = a * M + j, a1 = a * M + j1, b0 = b * M + j, b1 = b * M + j1;
        if (flip) idx.push(a0, b0, a1, a1, b0, b1); else idx.push(a0, a1, b0, a1, b1, b0);
      }
    };
    const outer = [], inner = [];
    for (let q = 0; q < st.length; q++) { outer.push(ring(q, 0, 0)); inner.push(ring(q, 1, 0)); }
    for (let q = 0; q < st.length - 1; q++) {
      if (st[q].i === st[q + 1].i) { if (segs[st[q].i].hide) continue; strip(outer[q], outer[q + 1], false); if (!segs[st[q].i].solid) strip(inner[q], inner[q + 1], true); }
      else if (segs[st[q].i].hide || segs[st[q + 1].i].hide) {                // an open end where the tube meets a casing: a flat rim
        const hid = segs[st[q].i].hide, qq = hid ? q + 1 : q; if (segs[st[qq].i].hide) continue;
        const a = ring(qq, 0, hid ? -1 : 1), b = ring(qq, 1, hid ? -1 : 1); strip(a, b, hid);
      }
      else {                                              // a shoulder between two segments (radius step), faces along the axis
        const a = ring(q, 0, 2), b = ring(q + 1, 0, 2); strip(a, b, false);
        if (!segs[st[q].i].solid || !segs[st[q + 1].i].solid) { const c = ring(q, 1, 2), d = ring(q + 1, 1, 2); strip(c, d, true); }
      }
    }
    // end faces: an annulus from the outer to the inner skin (a disc when solid)
    const q1 = st.length - 1;
    { const a = ring(0, 0, -1), b = ring(0, 1, -1); strip(a, b, true); }
    { const a = ring(q1, 0, 1), b = ring(q1, 1, 1); strip(a, b, false); }
    this.rings = rings; const nv = rings.length * M;
    const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.aS = new Float32Array(nv); this.aSys = new Float32Array(nv);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(this.aS, 1)); g.setAttribute('aSys', new THREE.BufferAttribute(this.aSys, 1));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    this.cs = new Float32Array(M); this.sn = new Float32Array(M);
    for (let j = 0; j < M; j++) { this.cs[j] = Math.cos(j / M * TAU); this.sn[j] = Math.sin(j / M * TAU); }
    this.setSys();
  }

  setSys() {
    const M = this.M;
    this.rings.forEach((r, k) => { const s = this.segs[this.st[r.q].i].sys ?? SYS.trans; for (let j = 0; j < M; j++) this.aSys[k * M + j] = s; });
    this.geo.attributes.aSys.needsUpdate = true;
  }

  get length() { return pathLength(this.segs); }

  // integrate the path with every curvature × c, then write the mesh
  update() {
    const { segs, st, P, T, U, V, S, rO, rI, dO, dI, N } = this, c = this.c, fat = this.fat, fp = this.fatP;
    const p = new THREE.Vector3(), t = new THREE.Vector3(1, 0, 0), u = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(0, 0, 1), a = new THREE.Vector3();
    let s = 0, q = 0;
    const put = () => { P[q * 3] = p.x; P[q * 3 + 1] = p.y; P[q * 3 + 2] = p.z; T[q * 3] = t.x; T[q * 3 + 1] = t.y; T[q * 3 + 2] = t.z; U[q * 3] = u.x; U[q * 3 + 1] = u.y; U[q * 3 + 2] = u.z; V[q * 3] = v.x; V[q * 3 + 1] = v.y; V[q * 3 + 2] = v.z; S[q] = s; q++; };
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i], n = g._n, ds = g.L / n, k = g.k * c;
      put();
      for (let j = 0; j < n; j++) {
        if (Math.abs(k) > 1e-9) {
          const ph = g.ph + g.tw * c * (j + .5) * ds, th = k * ds, cph = Math.cos(ph), sph = Math.sin(ph);
          a.set(cph * u.x + sph * v.x, cph * u.y + sph * v.y, cph * u.z + sph * v.z);
          const ch = Math.cos(th / 2), sh = Math.sin(th / 2);
          rot(t, a, ch, sh); rot(u, a, ch, sh); rot(v, a, ch, sh);
          const chord = 2 * sh / k; p.x += t.x * chord; p.y += t.y * chord; p.z += t.z * chord;
          rot(t, a, ch, sh); rot(u, a, ch, sh); rot(v, a, ch, sh);
        } else { p.x += t.x * ds; p.y += t.y * ds; p.z += t.z * ds; }
        s += ds; put();
      }
      t.normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u);
    }
    this.L = s;
    // radii (with the optional thickening for diagrams: r' = (r^p + fat^p)^(1/p))
    const fatten = r => fat > 1e-6 ? Math.pow(Math.pow(r, fp) + Math.pow(fat, fp), 1 / fp) : r;
    for (let k = 0; k < N; k++) {
      const g = segs[st[k].i], uu = st[k].u, ro = radOf(g.r, uu, .6), w = g.wall ?? this.wall;
      const ri = g.solid ? 0 : radOf(g.ri, uu, Math.max(0, ro - w));
      const f = fatten(ro); rO[k] = f; rI[k] = g.solid ? 0 : Math.max(0, f - Math.max(ro - ri, fat * this.fatWall));
    }
    for (let k = 0; k < N; k++) {
      const a0 = k > 0 && st[k - 1].i === st[k].i ? k - 1 : k, a1 = k < N - 1 && st[k + 1].i === st[k].i ? k + 1 : k, dS = S[a1] - S[a0];
      dO[k] = dS > 1e-9 ? (rO[a1] - rO[a0]) / dS : 0; dI[k] = dS > 1e-9 ? (rI[a1] - rI[a0]) / dS : 0;
    }
    // rigid pose: the frame at anchorS is carried to `pose` (raw frame there → identity first)
    const { pos, nor, aS, M, cs, sn, rings } = this;
    for (let k = 0; k < rings.length; k++) {
      const { q: qq, skin, mode } = rings[k], o = qq * 3, r = skin ? rI[qq] : rO[qq], d = skin ? dI[qq] : dO[qq];
      const sg = skin ? -1 : 1, il = 1 / Math.hypot(1, d);
      for (let j = 0; j < M; j++) {
        const cx = cs[j], sx = sn[j], b = (k * M + j) * 3;
        const rx = cx * U[o] + sx * V[o], ry = cx * U[o + 1] + sx * V[o + 1], rz = cx * U[o + 2] + sx * V[o + 2];
        pos[b] = P[o] + r * rx; pos[b + 1] = P[o + 1] + r * ry; pos[b + 2] = P[o + 2] + r * rz;
        if (mode === 0) { nor[b] = sg * (rx - d * T[o]) * il; nor[b + 1] = sg * (ry - d * T[o + 1]) * il; nor[b + 2] = sg * (rz - d * T[o + 2]) * il; }
        else if (mode === 2) {                             // shoulder: faces forward when the tube gets smaller, back when it grows
          const nx = rings[k], other = skin ? rI : rO;
          const grow = other[Math.min(this.N - 1, qq + 1)] > other[qq] + 1e-6 || (qq > 0 && other[qq] > other[qq - 1] + 1e-6 && this.st[qq - 1].i !== this.st[qq].i);
          const f = (grow ? -1 : 1) * (skin ? -1 : 1); nor[b] = f * T[o]; nor[b + 1] = f * T[o + 1]; nor[b + 2] = f * T[o + 2]; void nx;
        } else { nor[b] = mode * T[o]; nor[b + 1] = mode * T[o + 1]; nor[b + 2] = mode * T[o + 2]; }
        aS[k * M + j] = S[qq] + this.sOff;
      }
    }
    const ga = this.geo.attributes; ga.position.needsUpdate = ga.normal.needsUpdate = ga.aS.needsUpdate = true;
    this.geo.computeBoundingSphere(); this.geo.computeBoundingBox();
    return this;
  }

  // the frame at arc length s (in the tube's own coordinates): {p, t, u, v, r}
  frameAt(s) {
    const { S, N, P, T, U, V, rO } = this; s = Math.min(Math.max(s, 0), this.L);
    let lo = 0, hi = N - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const f = S[hi] > S[lo] ? (s - S[lo]) / (S[hi] - S[lo]) : 0;
    const L3 = (A) => new THREE.Vector3(A[lo * 3] + (A[hi * 3] - A[lo * 3]) * f, A[lo * 3 + 1] + (A[hi * 3 + 1] - A[lo * 3 + 1]) * f, A[lo * 3 + 2] + (A[hi * 3 + 2] - A[lo * 3 + 2]) * f);
    return { p: L3(P), t: L3(T).normalize(), u: L3(U).normalize(), v: L3(V).normalize(), r: rO[lo] + (rO[hi] - rO[lo]) * f };
  }
  // arc length where segment i starts
  sOf(i) { let s = 0; for (let k = 0; k < i; k++) s += this.segs[k].L; return s; }
  // matrix that places an object at the frame at s: x = T, y = U, z = V
  matrixAt(s, m = new THREE.Matrix4()) { const f = this.frameAt(s); return m.makeBasis(f.t, f.u, f.v).setPosition(f.p); }
}

// ── a tube that is a blend of two others, for the re-bend between instruments ───────────────────────────────────────
// Both are resampled on the same grid of n steps; turning (curvature × length), radius and system are blended.
export function sample(tube, n) {
  const out = { n, L: tube.length, bx: new Float64Array(n), by: new Float64Array(n), r: new Float64Array(n + 1), ri: new Float64Array(n + 1), sys: new Float32Array(n + 1) };
  const segs = tube.segs, L = out.L; let acc = 0; const ends = segs.map(g => (acc += g.L));
  const at = s => { let i = 0; while (i < segs.length - 1 && s > ends[i]) i++; const g = segs[i], s0 = ends[i] - g.L; return { g, u: g.L > 0 ? Math.min(1, Math.max(0, (s - s0) / g.L)) : 0, sl: s - s0 }; };
  for (let j = 0; j < n; j++) {
    const { g, sl } = at((j + .5) / n * L), ph = g.ph + g.tw * sl;
    out.bx[j] = g.k * L * Math.cos(ph); out.by[j] = g.k * L * Math.sin(ph);         // turning per unit of normalised length
  }
  for (let j = 0; j <= n; j++) {
    const { g, u } = at(Math.min(L - 1e-6, Math.max(1e-6, j / n * L))), ro = radOf(g.r, u, .6);
    out.r[j] = ro; out.ri[j] = g.solid ? 0 : radOf(g.ri, u, Math.max(0, ro - (g.wall ?? tube.wall))); out.sys[j] = g.sys ?? SYS.trans;
  }
  return out;
}

export class MorphTube {
  constructor(n = 520, M = 36) {
    this.n = n; this.M = M; this.fat = 0; this.pose = new THREE.Matrix4();
    const R = n + 1, nv = (2 * R + 4) * M, idx = [];
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.aS = new Float32Array(nv); this.aSys = new Float32Array(nv);
    const strip = (a, b, flip) => { for (let j = 0; j < M; j++) { const j1 = (j + 1) % M, a0 = a * M + j, a1 = a * M + j1, b0 = b * M + j, b1 = b * M + j1; if (flip) idx.push(a0, b0, a1, a1, b0, b1); else idx.push(a0, a1, b0, a1, b1, b0); } };
    for (let q = 0; q < n; q++) { strip(q, q + 1, false); strip(R + q, R + q + 1, true); }
    strip(2 * R, 2 * R + 1, true); strip(2 * R + 2, 2 * R + 3, false);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(this.aS, 1)); g.setAttribute('aSys', new THREE.BufferAttribute(this.aSys, 1));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    this.P = new Float64Array(R * 3); this.T = new Float64Array(R * 3); this.U = new Float64Array(R * 3); this.V = new Float64Array(R * 3); this.S = new Float64Array(R);
  }
  // A, B: sample() results on this.n · cA, cB: how much of each one's bending · w: 0 = A's length, radius and colours, 1 = B's
  set(A, B, cA, cB, w) {
    const { n, M, P, T, U, V, S, pos, nor, aS, aSys } = this, R = n + 1, L = A.L + (B.L - A.L) * w, ds = L / n, fat = this.fat;
    const p = new THREE.Vector3(), t = new THREE.Vector3(1, 0, 0), u = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(0, 0, 1), a = new THREE.Vector3();
    const put = q => { P[q * 3] = p.x; P[q * 3 + 1] = p.y; P[q * 3 + 2] = p.z; T[q * 3] = t.x; T[q * 3 + 1] = t.y; T[q * 3 + 2] = t.z; U[q * 3] = u.x; U[q * 3 + 1] = u.y; U[q * 3 + 2] = u.z; V[q * 3] = v.x; V[q * 3 + 1] = v.y; V[q * 3 + 2] = v.z; S[q] = q * ds; };
    put(0);
    for (let j = 0; j < n; j++) {
      const bx = (cA * A.bx[j] + cB * B.bx[j]) / n, by = (cA * A.by[j] + cB * B.by[j]) / n, th = Math.hypot(bx, by);
      if (th > 1e-9) {
        a.set((bx * u.x + by * v.x) / th, (bx * u.y + by * v.y) / th, (bx * u.z + by * v.z) / th);
        const ch = Math.cos(th / 2), sh = Math.sin(th / 2);
        rot(t, a, ch, sh); rot(u, a, ch, sh); rot(v, a, ch, sh);
        const chord = 2 * sh / th * ds; p.x += t.x * chord; p.y += t.y * chord; p.z += t.z * chord;
        rot(t, a, ch, sh); rot(u, a, ch, sh); rot(v, a, ch, sh);
      } else { p.x += t.x * ds; p.y += t.y * ds; p.z += t.z * ds; }
      if ((j & 31) === 31) { t.normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u); }
      put(j + 1);
    }
    this.L = L;
    const fatten = r => fat > 1e-6 ? Math.pow(Math.pow(r, 4) + Math.pow(fat, 4), .25) : r;
    const rO = q => fatten(A.r[q] + (B.r[q] - A.r[q]) * w), rI = q => { const ro = A.r[q] + (B.r[q] - A.r[q]) * w, ri = A.ri[q] + (B.ri[q] - A.ri[q]) * w, f = fatten(ro); return Math.max(0, f - Math.max(ro - ri, fat * .15)); };
    const sysAt = q => (w < .5 ? A.sys[q] : B.sys[q]);
    const write = (k, q, r, d, sg, mode) => {
      const o = q * 3, il = 1 / Math.hypot(1, d);
      for (let j = 0; j < M; j++) {
        const an = j / M * TAU, cx = Math.cos(an), sx = Math.sin(an), b = (k * M + j) * 3;
        const rx = cx * U[o] + sx * V[o], ry = cx * U[o + 1] + sx * V[o + 1], rz = cx * U[o + 2] + sx * V[o + 2];
        pos[b] = P[o] + r * rx; pos[b + 1] = P[o + 1] + r * ry; pos[b + 2] = P[o + 2] + r * rz;
        if (mode) { nor[b] = mode * T[o]; nor[b + 1] = mode * T[o + 1]; nor[b + 2] = mode * T[o + 2]; }
        else { nor[b] = sg * (rx - d * T[o]) * il; nor[b + 1] = sg * (ry - d * T[o + 1]) * il; nor[b + 2] = sg * (rz - d * T[o + 2]) * il; }
        aS[k * M + j] = S[q]; aSys[k * M + j] = sysAt(q);
      }
    };
    for (let q = 0; q < R; q++) {
      const q0 = Math.max(0, q - 1), q1 = Math.min(n, q + 1), dS = (q1 - q0) * ds;
      write(q, q, rO(q), (rO(q1) - rO(q0)) / dS, 1, 0); write(R + q, q, rI(q), (rI(q1) - rI(q0)) / dS, -1, 0);
    }
    write(2 * R, 0, rO(0), 0, 1, -1); write(2 * R + 1, 0, rI(0), 0, 1, -1); write(2 * R + 2, n, rO(n), 0, 1, 1); write(2 * R + 3, n, rI(n), 0, 1, 1);
    const ga = this.geo.attributes; ga.position.needsUpdate = ga.normal.needsUpdate = ga.aS.needsUpdate = ga.aSys.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
  frameAt(s) {
    const { S, n, P, T, U, V } = this; const x = Math.min(n - 1e-6, Math.max(0, s / this.L * n)), lo = Math.floor(x), hi = lo + 1, f = x - lo;
    const L3 = (A) => new THREE.Vector3(A[lo * 3] + (A[hi * 3] - A[lo * 3]) * f, A[lo * 3 + 1] + (A[hi * 3 + 1] - A[lo * 3 + 1]) * f, A[lo * 3 + 2] + (A[hi * 3 + 2] - A[lo * 3 + 2]) * f);
    void S; return { p: L3(P), t: L3(T).normalize(), u: L3(U).normalize(), v: L3(V).normalize() };
  }
}

// ── a turtle for laying out a tube in world directions ───────────────────────────────────────────────────────────────
// fwd(L), turn(deg, R, toward) with `toward` the world direction of the centre of the bend, helix(turns, R, pitch, toward, rise).
// It keeps the frame the Tube integrator will reproduce, so marks give true positions for valves, stays and keys.
const V3 = (a) => a.isVector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]);
export class Turtle {
  constructor(o = {}) {
    this.p = V3(o.p || [0, 0, 0]); this.t = V3(o.t || [1, 0, 0]).normalize();
    this.u = V3(o.u || [0, 1, 0]); this.u.addScaledVector(this.t, -this.u.dot(this.t)).normalize(); this.v = new THREE.Vector3().crossVectors(this.t, this.u);
    this.start = new THREE.Matrix4().makeBasis(this.t, this.u, this.v).setPosition(this.p);
    this.segs = []; this.s = 0; this.marks = {}; this.def = {};
  }
  set(o) { this.def = { ...this.def, ...o }; return this; }
  _push(g, o) { const sg = { ...this.def, ...g, ...o }; this.segs.push(sg); this._run(sg); return this; }
  _run(g) {
    const n = Math.max(1, Math.ceil(Math.abs(g.k) * g.L / (2 * RAD))), ds = g.L / n, a = new THREE.Vector3(), { p, t, u, v } = this;
    for (let j = 0; j < n; j++) {
      if (Math.abs(g.k) > 1e-9) {
        const ph = g.ph + g.tw * (j + .5) * ds, th = g.k * ds, c = Math.cos(ph), s = Math.sin(ph);
        a.set(c * u.x + s * v.x, c * u.y + s * v.y, c * u.z + s * v.z);
        const ch = Math.cos(th / 2), sh = Math.sin(th / 2);
        rot(t, a, ch, sh); rot(u, a, ch, sh); rot(v, a, ch, sh); p.addScaledVector(t, 2 * sh / g.k); rot(t, a, ch, sh); rot(u, a, ch, sh); rot(v, a, ch, sh);
      } else p.addScaledVector(t, ds);
    }
    t.normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u); this.s += g.L;
  }
  _ph(toward) { const d = V3(toward); d.addScaledVector(this.t, -d.dot(this.t)).normalize(); return Math.atan2(d.dot(this.u), -d.dot(this.v)); }
  fwd(L, o = {}) { return L > 1e-9 ? this._push({ L, k: 0, ph: 0, tw: 0 }, o) : this; }
  turn(degs, R, toward, o = {}) { return this._push({ L: Math.abs(degs) * RAD * R, k: 1 / R, ph: this._ph(toward), tw: 0 }, o); }
  // a helix whose first bend is toward `toward` and which advances along the world direction `rise` by `pitch` per turn
  helix(turns, R, pitch, toward, rise, o = {}) {
    const ph = this._ph(toward), b = pitch / TAU, d = R * R + b * b;
    const ax = this.u.clone().multiplyScalar(Math.cos(ph)).addScaledVector(this.v, Math.sin(ph));
    const sgn = Math.sign(ax.dot(V3(rise))) || 1;
    return this._push({ L: turns * TAU * Math.sqrt(d), k: R / d, ph, tw: sgn * b / d }, o);
  }
  // a turn in the plane whose normal is nz: positive = counter-clockwise seen from +nz
  yaw(degs, R, o = {}, nz = [0, 0, 1]) { const left = new THREE.Vector3().crossVectors(V3(nz), this.t); return this.turn(Math.abs(degs), R, degs > 0 ? left : left.negate(), o); }
  // one arc from here to the point q (it leaves along the present heading)
  arcTo(q, o = {}) {
    const c = V3(q).sub(this.p), L = c.length(); if (L < 1e-7) return this;
    const perp = c.clone().addScaledVector(this.t, -c.dot(this.t)); if (perp.length() < 1e-6 * L) return this.fwd(L, o);
    const phi = Math.acos(Math.max(-1, Math.min(1, c.dot(this.t) / L)));
    return this.turn(2 * phi / RAD, L / (2 * Math.sin(phi)), perp, o);
  }
  // two arcs that arrive at the point p1 with the heading t1
  biarc(p1, t1, o = {}) {
    const P1 = V3(p1), T1 = V3(t1).normalize(), v = P1.clone().sub(this.p), ts = this.t.clone().add(T1), c = this.t.dot(T1), vt = v.dot(ts);
    const d = 1 - c < 1e-9 ? v.dot(v) / (2 * vt) : (-vt + Math.sqrt(vt * vt + 2 * (1 - c) * v.dot(v))) / (2 * (1 - c));
    const pm = this.p.clone().addScaledVector(this.t, d).add(P1.clone().addScaledVector(T1, -d)).multiplyScalar(.5);
    return this.arcTo(pm, o).arcTo(P1, o);
  }
  // heading angle in the x–y plane, degrees
  get hd() { return Math.atan2(this.t.y, this.t.x) / RAD; }
  mark(name) { this.marks[name] = { s: this.s, p: this.p.clone(), t: this.t.clone(), u: this.u.clone(), v: this.v.clone() }; return this; }
  get L() { return this.s; }
}

// a tube along a polyline (for the short passages inside a piston): outer and inner skin, open ends with flat rims
export function sweepPoly(pts, r, ri, M = 24) {
  const n = pts.length, pos = [], nor = [], idx = [];
  const T = pts.map((p, i) => new THREE.Vector3().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize());
  let u = new THREE.Vector3(0, 1, 0); if (Math.abs(u.dot(T[0])) > .9) u.set(1, 0, 0);
  u.addScaledVector(T[0], -u.dot(T[0])).normalize();
  const ring = (i, rad, sg, mode) => {
    const v = new THREE.Vector3().crossVectors(T[i], u);
    for (let j = 0; j < M; j++) {
      const a = j / M * TAU, c = Math.cos(a), s = Math.sin(a), rx = c * u.x + s * v.x, ry = c * u.y + s * v.y, rz = c * u.z + s * v.z;
      pos.push(pts[i].x + rad * rx, pts[i].y + rad * ry, pts[i].z + rad * rz);
      if (mode) nor.push(mode * T[i].x, mode * T[i].y, mode * T[i].z); else nor.push(sg * rx, sg * ry, sg * rz);
    }
    return pos.length / 3 / M - 1;
  };
  const strip = (a, b, flip) => { for (let j = 0; j < M; j++) { const j1 = (j + 1) % M, a0 = a * M + j, a1 = a * M + j1, b0 = b * M + j, b1 = b * M + j1; if (flip) idx.push(a0, b0, a1, a1, b0, b1); else idx.push(a0, a1, b0, a1, b1, b0); } };
  const U = [u.clone()];
  for (let i = 1; i < n; i++) { u = u.clone().addScaledVector(T[i], -u.dot(T[i])).normalize(); U.push(u.clone()); }
  const o = [], q = [];
  for (let i = 0; i < n; i++) { u = U[i]; o.push(ring(i, r, 1, 0)); q.push(ring(i, ri, -1, 0)); }
  for (let i = 0; i < n - 1; i++) { strip(o[i], o[i + 1], false); strip(q[i], q[i + 1], true); }
  u = U[0]; { const a = ring(0, r, 1, -1), b = ring(0, ri, 1, -1); strip(a, b, true); }
  u = U[n - 1]; { const a = ring(n - 1, r, 1, 1), b = ring(n - 1, ri, 1, 1); strip(a, b, false); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
export const bezier = (p0, c1, c2, p1, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3; return new THREE.Vector3(a * p0.x + b * c1.x + c * c2.x + d * p1.x, a * p0.y + b * c1.y + c * c2.y + d * p1.y, a * p0.z + b * c1.z + c * c2.z + d * p1.z); });
