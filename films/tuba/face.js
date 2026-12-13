// The player's face in profile (forehead, nose, lips, chin) pressed onto a mouthpiece's rim, modelled in code after
// the two reference illustrations the user supplied (lips on a trumpet mouthpiece seen from the side; a face profile); the seal round the rim scales with the mouthpiece (a bass rim is wide).
// One open shell in horizontal slices round a vertical axis, with the nose, the alae and the lips added as forward bumps;
// the lips (energy) are a dye mask on the same surface, so the skin stays the neutral.
// Face space, millimetres: x forward (along the mouthpiece), y up, z across; origin on the lip line at the midline.
import * as THREE from 'three';
import { makeMat } from './mat.js';

const MM = .001;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// monotone cubic through [x, y] points (flat outside them)
function pchip(pts) {
  const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
    const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i];
    m[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
  }
  return x => {
    if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
    let i = 0; while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], u = (x - X[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

// the midline of the face without nose and lip bulges (forehead → brow → philtrum → mentolabial fold → chin → throat → neck)
const xBase = pchip([[-95, -88], [-75, -84], [-67, -76], [-63, -62], [-59, -45], [-55, -28], [-52, -16], [-49, -8], [-44, -2.5],
  [-38, 0], [-32, -1.5], [-24, -6], [-18, -8], [-14, -6.5], [-11, -5], [-5, -4.3], [0, -3.8], [5, -3.4], [9, -3], [12, -3.6],
  [16, -4.5], [20, -4.8], [24, -8.5], [30, -11], [40, -13], [55, -13.5], [72, -13], [82, -9], [95, -5],
  [105, -6], [120, -10], [145, -19], [175, -33], [200, -50]]);
// a smooth version of it: only the difference (lips, folds, chin) is carried round onto the cheeks, and it fades there
const xSm = pchip([[-95, -88], [-67, -76], [-59, -45], [-52, -16], [-44, -3], [-36, -1.5], [-20, -4], [0, -4], [20, -6], [40, -12], [72, -12], [95, -5], [120, -10], [175, -33], [200, -50]]);
// the nose's midline (subnasale → columella → tip → dorsum → nasion) and its half-width
const xNose = pchip([[19, -4.8], [20, -3.5], [21.5, 1], [24, 7], [27, 12.5], [30, 14], [33, 13.2], [38, 9.5], [48, 2.5], [60, -6], [72, -13]]);
const wNose = pchip([[19, 3], [21, 6], [24, 9.5], [28, 11.5], [33, 11], [40, 9.5], [55, 8.5], [72, 7.5]]);
// half-width of the head, and how strongly the jaws' arch draws the sides back
const halfW = pchip([[-95, 46], [-70, 44], [-55, 48], [-40, 55], [-20, 62], [0, 66], [30, 68], [60, 70], [95, 70]]);
const archW = pchip([[-95, .6], [-55, .9], [-45, 1], [22, 1], [35, .6], [50, .35], [95, .3]]);
// each slice is an ellipse round a smooth vertical axis (so the cheek does not copy the profile's bumps)
const axisX = pchip([[-95, -160], [-62, -140], [-48, -112], [-30, -100], [0, -95], [40, -98], [95, -100]]);
const chinW = pchip([[-62, 0], [-50, 1], [-28, 1], [-18, 0]]);
// lips: vermilion heights (upper with the Cupid's bow), thickness across, protrusion along the normalised height v
const bow = z => 1.1 * Math.exp(-(((Math.abs(z) - 6) / 3) ** 2)) - .9 * Math.exp(-((z / 2.2) ** 2));
const MW = 24;                                   // half the mouth's width
const hU = z => Math.max(.6, Math.abs(z) < MW ? 9 * Math.pow(1 - (z / MW) ** 2, .32) + bow(z) : 0);
const hL = z => Math.max(.6, Math.abs(z) < MW ? 11 * Math.pow(1 - (z / MW) ** 2, .36) : 0);
// the bulge never outgrows the lip's height, so the lips close to a soft corner and not a fin
const thick = z => Math.abs(z) < MW ? Math.min(1.2 * Math.pow(1 - (z / (MW + 1)) ** 2, .35), 1.26 * Math.pow(1 - (z / MW) ** 2, .32)) : 0;
const lipP = pchip([[-2, 0], [-1.8, .1], [-1.4, 1.5], [-1.1, 3.5], [-.8, 5.8], [-.4, 6.6], [0, 5], [.31, 5.8], [.6, 5], [.94, 3.1], [1.125, 1.5], [1.5, .3], [1.9, 0]]);
// the line where the lips meet, deepest in the corners
const creaseD = z => { const a = Math.abs(z); return (2 - .4 * sm(MW - 8, MW - 2, a)) * (1 - sm(MW - 3.5, MW - .3, a)); };
const crease = (y, z) => { const w = .75 + 1.1 * sm(MW - 7, MW, Math.abs(z)); return creaseD(z) * Math.exp(-((y / w) ** 2)); };
// > 0 outside the vermilion (mm), ≤ 0 inside
const lipOut = (y, z) => Math.max(y - hU(z), -hL(z) - y, Math.abs(z) - MW);
// the mouthpiece rim: cup radius and rim face (trumpet 8.3 / 13.2 mm; makeFace scales them to the mouthpiece)
let RIN = 8.3, ROUT = 13.2;
const rimL = r => r < RIN ? 1.8 * (1 - (r / RIN) ** 2) : r < ROUT ? 0 : (r - ROUT) ** 2 / 8;
const smin = (a, b, k = .35) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const openW = z => Math.max(0, 1 - (z / 21) ** 2);

// rest x of the surface at height y, lateral angle φ (z = halfW·sin φ); features fade out toward the sides
function restX(y, phi) {
  const B = halfW(y), c = Math.cos(phi), z = B * Math.sin(phi), xa = axisX(y);
  let x = xa + (xSm(y) - xa) * c + (xBase(y) - xSm(y)) * Math.exp(-((z / 28) ** 2)) * sm(0, .3, c);
  x -= archW(y) * (6 * (1 - Math.exp(-((z / 20) ** 2))) + 14 * sm(15, 55, Math.abs(z))) * sm(0, .5, c);
  x -= 5 * chinW(y) * (1 - Math.exp(-((z / 15) ** 2))) * sm(0, .5, c);
  const wf = sm(0, .3, c);
  if (wf > 0) {
    const v = y >= 0 ? y / hU(z) : y / hL(z);
    let f = lipP(v) * thick(z);
    let nose = 0;
    if (y > 19 && y < 72) {
      const N = Math.max(0, xNose(y) - xBase(y)), u = z / wNose(y);
      if (Math.abs(u) < 1) nose = N * Math.pow(1 - u * u, 1.1);
    }
    const d2 = ((y - 25.5) / 7) ** 2 + ((Math.abs(z) - 13.5) / 6.5) ** 2;
    const ala = d2 < 1 ? 9 * Math.pow(1 - d2, 1.3) : 0;
    f += Math.max(nose, ala);
    x += wf * f;
  }
  return [x, z];
}

export function makeFace(PAL, { rim = 1 } = {}) {
  RIN = 8.3 * rim; ROUT = 13.2 * rim;
  // rows: dense round the lips, finer on the nose and chin
  const ys = [0];
  for (let y = 0; y < 200;) { y += y < 15 ? .3 : y < 40 ? .6 : y < 95 ? 1.2 : 2.5; ys.push(Math.min(200, y)); }
  for (let y = 0; y > -95;) { y -= y > -15 ? .3 : y > -40 ? .6 : 1.2; ys.unshift(Math.max(-95, y)); }
  // columns: even and fine across the mouth and nose (|φ| < .5, z within ±32 mm), widening round the cheek
  const NU = 321, PH = [];
  for (let j = 0; j < NU; j++) {
    const u = -1 + 2 * j / (NU - 1), a = Math.abs(u), d = a - .6;
    PH.push(Math.sign(u) * (a <= .6 ? .5 * a / .6 : .5 + .5 / .6 * d + 9.52 * d * d));
  }
  const NY = ys.length, N = NY * NU;
  const Y0 = new Float32Array(N), Z0 = new Float32Array(N), XR = new Float32Array(N), CR = new Float32Array(N);
  const pos = new Float32Array(N * 3), S = new Float32Array(N);
  for (let i = 0; i < NY; i++) for (let j = 0; j < NU; j++) {
    const k = i * NU + j, y = ys[i], [x, z] = restX(y, PH[j]);
    Y0[k] = y; Z0[k] = z; XR[k] = x; CR[k] = Math.cos(PH[j]) > .3 ? crease(y, z) : 0;
    pos[k * 3] = x * MM; pos[k * 3 + 1] = y * MM; pos[k * 3 + 2] = z * MM;
    // dye coordinate: distance from the mouthpiece's axis, pushed far past the front outside the vermilion
    S[k] = .3 * lipOut(y, z);                          // the dye fills each lip from its middle out to the vermilion border
  }
  const idx = [];
  for (let i = 0; i < NY - 1; i++) for (let j = 0; j < NU - 1; j++) {
    const a = i * NU + j, b = a + 1, c = a + NU, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(S, 1));
  geo.setAttribute('aIn', new THREE.BufferAttribute(new Float32Array(N), 1));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .03, wetW: .02 });
  const mesh = new THREE.Mesh(geo, mat);

  // the mouth's dark inside, seen only where the lips part
  const SZ = 43, sPos = new Float32Array(SZ * 2 * 3), sIdx = [];
  for (let j = 0; j < SZ - 1; j++) { const a = j * 2; sIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(SZ * 2 * 3), 3));
  sGeo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(SZ * 2), 1));
  sGeo.setAttribute('aIn', new THREE.BufferAttribute(new Float32Array(SZ * 2), 1));
  sGeo.setIndex(sIdx);
  const inside = new THREE.Mesh(sGeo, makeMat({ colA: '#5F5850' }));

  const group = new THREE.Group(); group.add(mesh, inside); group.visible = false;

  // xr: the rim's plane in face space (mm; < 0 pressed in); half: half the lip opening at the midline (mm);
  // contact 0…1: how firmly the lips seal round the rim
  const surf = (k, y, xr, contact) => {
    const z = Z0[k], r = Math.hypot(y, z);
    let x = XR[k], W = 0;
    if (r < ROUT + 12.8) {
      const L = xr + rimL(r);
      x = smin(x, L);
      W = (1 - sm(ROUT, ROUT + 4.3, r)) * contact;
      x += Math.max(0, L - x) * W;                 // the lips seal round the rim
      x += 1.6 * contact * Math.exp(-(((r - ROUT - 1.6) / 2) ** 2));   // and the flesh bulges a little round it
    }
    return x - CR[k] * (1 - .6 * W);
  };
  let last = '';
  function update(xr, half, contact) {
    const key = `${xr.toFixed(3)}|${half.toFixed(4)}|${contact.toFixed(3)}`;
    if (key === last) return; last = key;
    for (let k = 0; k < N; k++) {
      const y0 = Y0[k], z = Z0[k];
      const h = half * openW(z), y = y0 + Math.sign(y0) * h * Math.exp(-((y0 / 10) ** 2));
      let x = surf(k, y, xr, contact);
      if (h > 0) x -= 10 * Math.min(1, h / .4) * Math.exp(-((y0 / .9) ** 2));
      pos[k * 3] = x * MM; pos[k * 3 + 1] = y * MM;
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    // the dark strip follows the lip line 4.5 mm inside
    const j0 = (NU - 1) / 2, i0 = ys.indexOf(0);
    for (let j = 0; j < SZ; j++) {
      const z = -21 + 42 * j / (SZ - 1);
      // nearest column at this z on the lip line
      let jj = j0; while (jj < NU - 1 && Z0[i0 * NU + jj + 1] < z) jj++; while (jj > 0 && Z0[i0 * NU + jj] > z) jj--;
      const x = surf(i0 * NU + jj, 0, xr, contact) - 4.5;
      for (const [s, yy] of [[0, 5.5], [1, -5.5]]) { const q = (j * 2 + s) * 3; sPos[q] = x * MM; sPos[q + 1] = yy * MM; sPos[q + 2] = z * MM; }
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.computeVertexNormals();
  }
  return { group, mesh, inside, update };
}
