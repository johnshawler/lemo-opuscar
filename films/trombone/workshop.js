// A brass workshop today, for the colour-coded parts (TREATMENT.md §0, B1 · B2 · E): the ground is the bench top; on it,
// in the style's one light neutral, the things a brass repairer keeps to hand. Nothing here takes a system colour.
// Real sizes (metres). Two corners of one long bench: round x ≈ 0–2 (the lips, the seven positions) and x ≈ 4–5 (the
// comparison at the end).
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
// a soft contact shadow on the bench, offset away from the light (down-right in the overhead views, like the instruments')
function blob(rx, rz, a = .16) {
  const N = 40, P = [0, .0004, 0], A = [0], I = [];
  for (let i = 0; i <= N; i++) { const q = i / N * 2 * Math.PI; P.push(Math.cos(q) * rx, .0004, Math.sin(q) * rz); A.push(1.3); }
  for (let i = 1; i <= N; i++) I.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, shadowMat(a)); m.renderOrder = -1; return m;
}

export function makeWorkshop(PAL) {
  const root = new THREE.Group();
  const N = makeMat({ colA: PAL.neutral }), D = makeMat({ colA: '#C9C3B8' }), DK = makeMat({ colA: '#B4AEA3' });
  const mesh = (geo, mat = N) => new THREE.Mesh(prep(geo), mat);
  const rbox = (w, h, d, r = .004) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cyl = (r0, r1, h, s = 32) => new THREE.CylinderGeometry(r0, r1, h, s);
  const place = (obj, x, z, { y = 0, ry = 0, sh = null } = {}) => {
    const g = new THREE.Group(); g.add(obj); g.position.set(x, y, z); g.rotation.y = ry; root.add(g);
    if (sh) { const b = blob(...sh); b.position.set(x + .012, 0, z + .012); root.add(b); }
    return g;
  };

  // dent balls on a magnetic bar: 13–38 mm, for working dents out of tubes and bells
  function dentBalls() {
    const g = new THREE.Group();
    const bar = mesh(rbox(.26, .012, .03, .004), D); bar.position.y = .006; g.add(bar);
    [.0065, .0085, .011, .0135, .016, .019].forEach((r, i, a) => {
      const x = -.11 + a.slice(0, i).reduce((s, q) => s + 2 * q + .01, 0) + r;
      const b = mesh(new THREE.SphereGeometry(r, 32, 16)); b.position.set(x, .012 + r, 0); g.add(b);
    });
    return g;
  }
  // tool tray with three screwdrivers
  function tray() {
    const g = new THREE.Group(), W = .34, L = .17, Hh = .045, t = .006;
    const floor = mesh(rbox(W, t, L, .002)); floor.position.y = t / 2; g.add(floor);
    for (const [x, z, w, l] of [[0, -L / 2 + t / 2, W, t], [0, L / 2 - t / 2, W, t], [-W / 2 + t / 2, 0, t, L], [W / 2 - t / 2, 0, t, L]]) {
      const s = mesh(rbox(w, Hh, l, .002)); s.position.set(x, Hh / 2, z); g.add(s);
    }
    [[-.04, .012], [.0, .0095], [.04, .0085]].forEach(([z, r], i) => {
      const d = new THREE.Group();
      const hnd = mesh(cyl(r, r * 1.1, .1), D); hnd.rotation.z = Math.PI / 2; hnd.position.x = -.08; d.add(hnd);
      const sh = mesh(cyl(.0025, .0025, .14, 12), DK); sh.rotation.z = Math.PI / 2; sh.position.x = .04; d.add(sh);
      d.position.set(i * .01 - .01, t + r, z); d.rotation.y = (i - 1) * .05; g.add(d);
    });
    return g;
  }
  // clip-on tuner: a clip, a short neck, a round head tilted up
  function tuner() {
    const g = new THREE.Group();
    const clip = mesh(rbox(.05, .014, .028, .005), D); clip.position.y = .007; g.add(clip);
    const neck = mesh(cyl(.005, .006, .03, 16), DK); neck.position.set(.012, .025, 0); g.add(neck);
    const head = new THREE.Group(); head.position.set(.016, .046, 0); head.rotation.z = .55;
    const disc = mesh(cyl(.031, .031, .012, 48)); head.add(disc);
    const face = mesh(cyl(.024, .024, .002, 48), D); face.position.y = .007; head.add(face);
    g.add(head);
    return g;
  }
  // slide oil: a small bottle and its cap
  function bottle() {
    const g = new THREE.Group();
    const b = mesh(cyl(.016, .016, .085, 32)); b.position.y = .0425; g.add(b);
    const n = mesh(cyl(.007, .012, .012, 24)); n.position.y = .091; g.add(n);
    const c = mesh(cyl(.0045, .006, .022, 16), D); c.position.y = .108; g.add(c);
    return g;
  }
  // a folded polishing cloth
  function cloth(w = .2, l = .14) {
    const g = new THREE.Group();
    const a = mesh(rbox(w, .008, l, .004)); a.position.y = .004; g.add(a);
    const b = mesh(rbox(w * .98, .007, l * .55, .0035)); b.position.set(.002, .011, -l * .2); g.add(b);
    return g;
  }
  // a rawhide mallet
  function mallet() {
    const g = new THREE.Group();
    const h = mesh(cyl(.022, .022, .09, 32), D); h.rotation.x = Math.PI / 2; h.position.set(0, .022, 0); g.add(h);
    const s = mesh(cyl(.007, .008, .26, 16)); s.rotation.z = Math.PI / 2; s.position.set(.15, .009, 0); g.add(s);
    return g;
  }
  // round the lips and the seven positions: the overhead's right-hand margin (clear of the pitch grid and of the slide
  // at seventh position)
  place(tray(), 1.9, -.92, { ry: -.08, sh: [.2, .11] });
  place(tuner(), 1.97, -.45, { ry: -.5, sh: [.05, .045] });
  place(bottle(), 1.9, -.1, { sh: [.035, .035] });
  place(cloth(), 1.62, .31, { ry: .16, sh: [.13, .09] });
  // round the comparison at the end
  place(tray(), 5.25, -1.42, { ry: .1, sh: [.2, .11] });
  place(tuner(), 5.18, -.22, { ry: -.3, sh: [.05, .045] });
  place(cloth(.22, .15), 4.55, .1, { ry: -.1, sh: [.14, .1] });
  place(dentBalls(), 4.05, .1, { ry: -.06, sh: [.16, .04] });
  place(mallet(), 5.3, .12, { ry: .4, sh: [.17, .05] });
  return root;
}
