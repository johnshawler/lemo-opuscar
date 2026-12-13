// A music school's practice room today, for the colour-coded parts (TREATMENT.md §0, B · D · F): the ground is the
// room's floor, the horns lying on it; round them, in the style's one light neutral, a chair, a music stand, the
// upright piano's corner, the small things of practice, and the window's light falling across the floor. Nothing here
// takes a system colour. Real sizes (metres). Everything stands at the edges of the frames (the margins of each shot).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeMat, shadowMat } from './mat.js';

const prep = geo => {
  const n = geo.attributes.position.count;
  geo.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('aIn', new THREE.BufferAttribute(new Float32Array(n), 1));
  return geo;
};
// a soft patch on the floor (contact shadow, or the window frame's shadow): an ellipse or a polygon, faded at its edge
function blob(rx, rz, a = .16) {
  const N = 40, P = [0, .0004, 0], A = [0], I = [];
  for (let i = 0; i <= N; i++) { const q = i / N * 2 * Math.PI; P.push(Math.cos(q) * rx, .0004, Math.sin(q) * rz); A.push(1.3); }
  for (let i = 1; i <= N; i++) I.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, shadowMat(a)); m.renderOrder = -1; return m;
}
// a soft-edged band on the floor from a to b (x, z), width w: the window's bars
function band(a, b, w, al) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L * w / 2, nz = dx / L * w / 2, f = .6;
  // three strips across: soft edge, core, soft edge (aA: 0 at the core … 1.3 at the edge, like blob())
  const P = [], A = [], I = [];
  const row = (k, s, al) => { P.push(a[0] + nx * s, .0005, a[1] + nz * s, b[0] + nx * s, .0005, b[1] + nz * s); A.push(al, al); };
  row(0, -1 - f, 1.3); row(1, -1, 0); row(2, 1, 0); row(3, 1 + f, 1.3);
  for (let r = 0; r < 3; r++) { const i = r * 2; I.push(i, i + 1, i + 3, i, i + 3, i + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, shadowMat(al)); m.renderOrder = -1; return m;
}

export function makeRoom(PAL) {
  const root = new THREE.Group();
  const N = makeMat({ colA: PAL.neutral }), D = makeMat({ colA: '#C9C3B8' }), DK = makeMat({ colA: '#B4AEA3' }), KB = makeMat({ colA: '#857F76' });
  const mesh = (geo, mat = N) => new THREE.Mesh(prep(geo), mat);
  const rbox = (w, h, d, r = .004) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cyl = (r0, r1, h, s = 32) => new THREE.CylinderGeometry(r0, r1, h, s);
  const rod = (a, b, r, mat = N) => {           // a round rod between two points
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), m = mesh(cyl(r, r, d.length(), 16), mat);
    m.position.copy(A).add(Bv).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
  };
  const place = (obj, x, z, { y = 0, ry = 0, sh = null, into = root } = {}) => {
    const g = new THREE.Group(); g.add(obj); g.position.set(x, y, z); g.rotation.y = ry; into.add(g);
    if (sh) { const b = blob(...sh); b.position.set(x + .012, y, z + .012); b.rotation.y = ry; into.add(b); }
    return g;
  };

  // a practice chair: seat at 45 cm, four legs, a curved back
  function chair() {
    const g = new THREE.Group(), S = .42, h = .45;
    const seat = mesh(rbox(S, .03, S, .01)); seat.position.y = h; g.add(seat);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(rod([x * (S / 2 - .03), 0, z * (S / 2 - .03)], [x * (S / 2 - .035), h - .01, z * (S / 2 - .035)], .013, D));
    for (const x of [-1, 1]) g.add(rod([x * (S / 2 - .035), h, -S / 2 + .02], [x * (S / 2 - .03), h + .42, -S / 2 - .01], .012, D));
    const back = mesh(rbox(S - .02, .12, .02, .008)); back.position.set(0, h + .36, -S / 2 - .005); back.rotation.x = -.08; g.add(back);
    return g;
  }
  // a music stand: three splayed feet, a shaft, a tilted desk with a page on it
  function stand() {
    const g = new THREE.Group(), hub = .16, top = 1.05;
    for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + .4; g.add(rod([Math.cos(a) * .3, .006, Math.sin(a) * .3], [0, hub, 0], .007, D)); }
    g.add(rod([0, hub - .02, 0], [0, top, 0], .009, DK));
    const desk = new THREE.Group(); desk.position.set(0, top + .14, .02); desk.rotation.x = -.38;
    const plate = mesh(rbox(.5, .32, .008, .004), N); desk.add(plate);
    const lip = mesh(rbox(.5, .02, .04, .004), N); lip.position.set(0, -.16, .02); desk.add(lip);
    const page = mesh(rbox(.42, .29, .002, .001), D); page.position.set(.01, .005, .006); desk.add(page);
    g.add(desk);
    return g;
  }
  // the corner of an upright piano: a cabinet, the keyboard's cheek and shelf, a pedal
  function piano() {
    const g = new THREE.Group(), Wd = 1.48, Dp = .58, Hh = 1.22;
    const body = mesh(rbox(Wd, Hh, Dp, .02)); body.position.set(0, Hh / 2, 0); g.add(body);
    const shelf = mesh(rbox(Wd - .08, .05, .26, .01)); shelf.position.set(0, .72, Dp / 2 + .11); g.add(shelf);
    const keys = mesh(rbox(Wd - .16, .02, .15, .004), N); keys.position.set(0, .755, Dp / 2 + .14); g.add(keys);
    for (let i = 0; i < 35; i++) { const k = i % 7; if (k === 2 || k === 6) continue; const b = mesh(rbox(.012, .014, .095, .002), KB); b.position.set(-Wd / 2 + .1 + (i + 1) * .0365, .772, Dp / 2 + .115); g.add(b); }
    for (const x of [-1, 1]) { const ch = mesh(rbox(.05, .28, .3, .01)); ch.position.set(x * (Wd / 2 - .025), .78, Dp / 2 + .12); g.add(ch); }
    const toe = mesh(rbox(Wd, .1, .06, .01), D); toe.position.set(0, .05, Dp / 2 + .03); g.add(toe);
    for (const x of [-.06, 0, .06]) { const p = mesh(rbox(.03, .012, .09, .004), DK); p.position.set(x, .04, Dp / 2 + .1); g.add(p); }
    return g;
  }
  // a pyramid metronome, its pendulum at rest
  function metronome() {
    const g = new THREE.Group();
    const b = mesh(new THREE.CylinderGeometry(.02, .07, .22, 4, 1)); b.rotation.y = Math.PI / 4; b.position.y = .11; g.add(b);
    const base = mesh(rbox(.11, .02, .11, .004), D); base.position.y = .01; g.add(base);
    g.add(rod([0, .05, .045], [0, .2, .05], .002, DK));
    const w = mesh(rbox(.016, .014, .006, .002), DK); w.position.set(0, .16, .05); g.add(w);
    return g;
  }
  // a straight mute for the horn: a long cone with a cork band
  function mute() {
    const g = new THREE.Group();
    const c = mesh(cyl(.028, .068, .27, 32)); c.rotation.z = Math.PI / 2; c.position.y = .068; g.add(c);
    const k = mesh(cyl(.03, .036, .05, 32), D); k.rotation.z = Math.PI / 2; k.position.set(-.09, .068, 0); g.add(k);
    return g;
  }
  // loose pages of music, a pencil on them
  function pages() {
    const g = new THREE.Group();
    [[0, 0, 0], [.03, -.02, .12], [-.02, .03, -.09]].forEach(([x, z, r], i) => { const p = mesh(rbox(.215, .0016, .28, .0006), i ? D : N); p.position.set(x, .001 + i * .0017, z); p.rotation.y = r; g.add(p); });
    const pen = mesh(cyl(.0035, .0035, .17, 12), DK); pen.rotation.z = Math.PI / 2; pen.rotation.y = .5; pen.position.set(.02, .009, .02); g.add(pen);
    return g;
  }
  // valve oil
  function bottle() {
    const g = new THREE.Group();
    const b = mesh(cyl(.016, .016, .085, 32)); b.position.y = .0425; g.add(b);
    const n = mesh(cyl(.007, .012, .012, 24)); n.position.y = .091; g.add(n);
    const c = mesh(cyl(.0045, .006, .022, 16), D); c.position.y = .108; g.add(c);
    return g;
  }
  return { root, place, chair, stand, piano, metronome, mute, pages, bottle, band, blob };
}
