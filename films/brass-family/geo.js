// Geometry for brass instruments: a planar "turtle" path (straights and constant-curvature arcs, each with an optional rise),
// swept into a hollow tube with a real wall, and lathe solids. Every tube keeps its arc length when it winds or unwinds:
// the morph only scales curvature (and rise), so an unwound tube is exactly as long as its instrument.
import * as THREE from 'three';

export const TAU = Math.PI * 2;

// cmds: [{t:'S'|'A', len, ang (rad, + = turn left = counter-clockwise seen from above), dy (rise over the command), n (samples)}]
// ks: curvature factor per command (array) or one number. Heading θ: direction (cos θ, 0, −sin θ).
export function samplePath(cmds, ks = 1, th0 = 0) {
  const s = [0], x = [0], y = [0], z = [0], th = [th0];
  let X = 0, Y = 0, Z = 0, T = th0, S = 0;
  for (let i = 0; i < cmds.length; i++) {
    const c = cmds[i], k = typeof ks === 'number' ? ks : ks[i];
    const n = c.n, h = c.len / n, kap = c.t === 'A' ? c.ang * k / c.len : 0, rise = (c.dy || 0) * k / n;
    for (let j = 0; j < n; j++) {
      if (Math.abs(kap) < 1e-9) { X += Math.cos(T) * h; Z -= Math.sin(T) * h; }
      else { const T2 = T + kap * h; X += (Math.sin(T2) - Math.sin(T)) / kap; Z += (Math.cos(T2) - Math.cos(T)) / kap; T = T2; }
      Y += rise; S += h;
      s.push(S); x.push(X); y.push(Y); z.push(Z); th.push(T);
    }
  }
  return { s, x, y, z, th, L: S };
}

// Rodrigues: v turned by angle a about the unit axis (ax, ay, az)
export function turn(vx, vy, vz, ax, ay, az, a) {
  const c = Math.cos(a), sn = Math.sin(a), d = (ax * vx + ay * vy + az * vz) * (1 - c);
  return [vx * c + (ay * vz - az * vy) * sn + ax * d, vy * c + (az * vx - ax * vz) * sn + ay * d, vz * c + (ax * vy - ay * vx) * sn + az * d];
}
// a path sample's frame: tangent, lateral (in the path's plane) and up, turned by the sample's tilt if it has one
function frame(P, i) {
  const th = P.th[i], tx = Math.cos(th), tz = -Math.sin(th);
  const f = [tx, 0, tz, -tz, 0, tx, 0, 1, 0];
  const T = P.tilt; if (!T || !T.a[i]) return f;
  const a = T.a[i];
  return [...turn(f[0], f[1], f[2], T.ax, 0, T.az, a), ...turn(f[3], f[4], f[5], T.ax, 0, T.az, a), ...turn(0, 1, 0, T.ax, 0, T.az, a)];
}
// Tilt the path from arc length s0 on by angle `ang` about the axis through the path at s0, along its heading there (a + turn
// is counter-clockwise looking down the heading). The turn eases in over `ramp` before s0, where the path must run straight
// along that axis: there only the rings roll, the centreline stays put. Returns the turn, for parts that ride on the tilted end.
export function tiltPath(P, s0, ang, ramp = .03) {
  P.tilt = null;
  if (!ang) return null;
  let i = 0; while (i < P.s.length - 2 && P.s[i + 1] < s0) i++;
  const u = (s0 - P.s[i]) / Math.max(1e-9, P.s[i + 1] - P.s[i]);
  const jx = P.x[i] + (P.x[i + 1] - P.x[i]) * u, jy = P.y[i] + (P.y[i + 1] - P.y[i]) * u, jz = P.z[i] + (P.z[i + 1] - P.z[i]) * u;
  const th = P.th[i] + (P.th[i + 1] - P.th[i]) * u, ax = Math.cos(th), az = -Math.sin(th);
  const A = new Float32Array(P.s.length);
  for (let k = 0; k < P.s.length; k++) {
    const v = Math.min(1, Math.max(0, (P.s[k] - (s0 - ramp)) / ramp)), a = ang * v * v * (3 - 2 * v);
    A[k] = a; if (!a) continue;
    const r = turn(P.x[k] - jx, P.y[k] - jy, P.z[k] - jz, ax, 0, az, a);
    P.x[k] = jx + r[0]; P.y[k] = jy + r[1]; P.z[k] = jz + r[2];
  }
  P.tilt = { ax, az, a: A };
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(ax, 0, az), ang);
  return { jx, jy, jz, ax, az, ang, q, pt: (x, y, z) => { const r = turn(x - jx, y - jy, z - jz, ax, 0, az, ang); return [jx + r[0], jy + r[1], jz + r[2]]; } };
}

// sample counts per command from a nominal step (fixed once, so the mesh topology never changes while lengths vary)
export function withSamples(cmds, ds, lenFor = c => c.len) {
  for (const c of cmds) c.n = Math.max(c.t === 'A' ? 6 : 1, Math.ceil(lenFor(c) / ds));
  return cmds;
}

// A hollow tube along a sampled path. radius(s) outer, wall(s). Attributes: aS (arc length), aIn (0 outer, 1 bore, .5 caps),
// aC (the centreline point the vertex belongs to: the section cut is made through it).
export class Tube {
  constructor(nRings, M, { caps = true } = {}) {
    this.n = nRings; this.M = M; this.caps = caps;
    const nv = nRings * M * 2 + (caps ? 4 * M : 0);
    this.nv = nv;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(nv * 3); this.nrm = new Float32Array(nv * 3); this.cen = new Float32Array(nv * 3);
    this.aS = new Float32Array(nv); this.aIn = new Float32Array(nv);
    const idx = [];
    const ring = (surf, i) => (surf * nRings + i) * M;
    for (let surf = 0; surf < 2; surf++)
      for (let i = 0; i < nRings - 1; i++)
        for (let j = 0; j < M; j++) {
          const a = ring(surf, i) + j, b = ring(surf, i) + (j + 1) % M, c = ring(surf, i + 1) + j, d = ring(surf, i + 1) + (j + 1) % M;
          if (surf === 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
        }
    if (caps) {
      const base = nRings * M * 2;
      for (let e = 0; e < 2; e++) {
        const o = base + e * 2 * M;            // M outer + M inner
        for (let j = 0; j < M; j++) {
          const a = o + j, b = o + (j + 1) % M, c = o + M + j, d = o + M + (j + 1) % M;
          if (e === 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
        }
      }
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3));
    g.setAttribute('aC', new THREE.BufferAttribute(this.cen, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(this.aS, 1));
    g.setAttribute('aIn', new THREE.BufferAttribute(this.aIn, 1));
    this.geo = g;
  }
  // P: sampled path; rOut[i], wall[i] per sample; sOff: value added to aS
  update(P, rOut, wall, sOff = 0) {
    const { n, M, pos, nrm, cen, aS, aIn } = this;
    const put = (v, px, py, pz, nx, ny, nz, cx, cy, cz, s, inn) => {
      pos[v * 3] = px; pos[v * 3 + 1] = py; pos[v * 3 + 2] = pz;
      nrm[v * 3] = nx; nrm[v * 3 + 1] = ny; nrm[v * 3 + 2] = nz;
      cen[v * 3] = cx; cen[v * 3 + 1] = cy; cen[v * 3 + 2] = cz; aS[v] = s; aIn[v] = inn;
    };
    for (let i = 0; i < n; i++) {
      const [tx, ty, tz, nx, ny, nz, ux, uy, uz] = frame(P, i);   // tangent, lateral (in the plane), up
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      const dsd = (P.s[i1] - P.s[i0]) || 1e-6;
      const drO = (rOut[i1] - rOut[i0]) / dsd, ri = rOut[i] - wall[i], drI = ((rOut[i1] - wall[i1]) - (rOut[i0] - wall[i0])) / dsd;
      const cx = P.x[i], cy = P.y[i], cz = P.z[i], s = P.s[i] + sOff;
      for (let j = 0; j < M; j++) {
        const ph = j / M * TAU, c = Math.cos(ph), sn = Math.sin(ph);
        const rx = c * nx + sn * ux, ry = c * ny + sn * uy, rz = c * nz + sn * uz;
        // outer: normal = radial − dr/ds · tangent
        let ox = rx - drO * tx, oy = ry - drO * ty, oz = rz - drO * tz, l = Math.hypot(ox, oy, oz);
        put(i * M + j, cx + rx * rOut[i], cy + ry * rOut[i], cz + rz * rOut[i], ox / l, oy / l, oz / l, cx, cy, cz, s, 0);
        let ix = -rx + drI * tx, iy = -ry + drI * ty, iz = -rz + drI * tz; l = Math.hypot(ix, iy, iz);
        put((n + i) * M + j, cx + rx * ri, cy + ry * ri, cz + rz * ri, ix / l, iy / l, iz / l, cx, cy, cz, s, 1);
      }
    }
    if (this.caps) {
      const base = n * M * 2;
      for (let e = 0; e < 2; e++) {
        const i = e === 0 ? 0 : n - 1, sg = e === 0 ? -1 : 1;
        const [tx, ty, tz, nx, ny, nz, ux, uy, uz] = frame(P, i), cx = P.x[i], cy = P.y[i], cz = P.z[i], ri = rOut[i] - wall[i];
        for (let j = 0; j < M; j++) {
          const ph = j / M * TAU, c = Math.cos(ph), sn = Math.sin(ph), rx = c * nx + sn * ux, ry = c * ny + sn * uy, rz = c * nz + sn * uz;
          put(base + e * 2 * M + j, cx + rx * rOut[i], cy + ry * rOut[i], cz + rz * rOut[i], sg * tx, sg * ty, sg * tz, cx, cy, cz, P.s[i] + sOff, .5);
          put(base + e * 2 * M + M + j, cx + rx * ri, cy + ry * ri, cz + rz * ri, sg * tx, sg * ty, sg * tz, cx, cy, cz, P.s[i] + sOff, .5);
        }
      }
    }
    for (const k of ['position', 'normal', 'aC', 'aS', 'aIn']) this.geo.attributes[k].needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}

// contact shadow: a soft ribbon on the ground under a path, alpha falls off across it (aA = across, −1..1)
export class Ribbon {
  constructor(n) {
    this.n = n;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.acr = new Float32Array(n * 2);
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aA', new THREE.BufferAttribute(this.acr, 1));
    this.geo = g;
  }
  update(P, width, yG, off = [0, 0]) {
    for (let i = 0; i < this.n; i++) {
      const f = frame(P, i), h = Math.hypot(f[0], f[2]) || 1, nx = -f[2] / h, nz = f[0] / h, w = width[i];   // across the tube's footprint
      for (let e = 0; e < 2; e++) {
        const sg = e ? 1 : -1, v = i * 2 + e;
        this.pos[v * 3] = P.x[i] + nx * w * sg + off[0]; this.pos[v * 3 + 1] = yG; this.pos[v * 3 + 2] = P.z[i] + nz * w * sg + off[1];
        this.acr[v] = sg;
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeBoundingSphere();
  }
}

// Lathe solid around the local +x axis. prof: list of polylines [[u, r], …] (u along the axis); each polyline is smooth,
// corners between polylines are sharp. aS = u + sOff; aC = the axis point (u, 0, 0); aIn = flag per polyline.
export function lathe(prof, M = 40, { sOff = 0, inner = [] } = {}) {
  const P = [], N = [], C = [], S = [], I = [], idx = [];
  prof.forEach((poly, pi) => {
    const base = P.length / 3;
    for (let k = 0; k < poly.length; k++) {
      const [u, r] = poly[k];
      const a = poly[Math.max(0, k - 1)], b = poly[Math.min(poly.length - 1, k + 1)];
      const du = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(du, dr) || 1;
      // profile tangent (du, dr) → normal (−dr, du): traverse the closed profile rim face → outside → end face → bore
      const nu = -dr / l, nr = du / l;
      for (let j = 0; j < M; j++) {
        const ph = j / M * TAU, c = Math.cos(ph), s = Math.sin(ph);
        P.push(u, r * s, r * c); N.push(nu, nr * s, nr * c); C.push(u, 0, 0); S.push(u + sOff); I.push(inner[pi] ? 1 : 0);
      }
    }
    for (let k = 0; k < poly.length - 1; k++)
      for (let j = 0; j < M; j++) {
        const a = base + k * M + j, b = base + k * M + (j + 1) % M, c = base + (k + 1) * M + j, d = base + (k + 1) * M + (j + 1) % M;
        idx.push(a, c, b, b, c, d);
      }
  });
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1));
  g.setAttribute('aIn', new THREE.Float32BufferAttribute(I, 1));
  return g;
}

// closed cylinder along local +y (for valve casings, pistons, rotors): sides + top/bottom caps. aC = (0, cy, 0) so a horizontal
// cut through the instrument plane (y = 0 in the parent) cuts it at that height.
export function cylinder(r, y0, y1, M = 32, sOff = 0) {
  const prof = [[[y0, 0], [y0, r]], [[y0, r], [y1, r]], [[y1, r], [y1, 0]]];
  const g = lathe(prof, M, { sOff });
  // lathe is around x: rotate so its axis is y
  g.rotateZ(Math.PI / 2);
  
  const c = g.attributes.aC.array; c.fill(0);          // the cut is made through the instrument plane (local y = 0)
  return g;
}

// a squashed ellipsoid (the lips), aC at its centre
export function ellipsoid(rx, ry, rz, M = 32, R = 16) {
  const g = new THREE.SphereGeometry(1, M, R); g.scale(rx, ry, rz);
  const n = g.attributes.position.count;
  g.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const s = new Float32Array(n); const p = g.attributes.position.array; for (let i = 0; i < n; i++) s[i] = -p[i * 3];
  g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
  g.setAttribute('aIn', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  // normals of a scaled sphere: recompute
  g.computeVertexNormals();
  return g;
}

// Bessel-horn bore: conical-ish inside, flaring over the last F metres to rim radius R.
export function boreProfile({ L, r0, rb, leadLen, cone = 0, F, R, gamma = .75 }) {
  const rcone = rb * (1 + cone);
  const e = F / (Math.pow(R / rcone, 1 / gamma) - 1);
  return s => {
    if (s < leadLen) return r0 + (rb - r0) * (s / leadLen);
    const sf = L - F;
    if (s < sf) return rb + (rcone - rb) * ((s - leadLen) / Math.max(1e-6, sf - leadLen));
    return rcone * Math.pow((F + e) / (L + e - s), gamma);
  };
}
