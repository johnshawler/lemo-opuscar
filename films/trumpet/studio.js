// A recording studio today, for the colour-coded parts (TREATMENT.md §0, B · D · F): the ground is the studio floor; on
// it, in the style's one light neutral, what a trumpet session leaves lying about. Nothing here takes a system colour.
// Real sizes (metres). The props keep to the margins of the colour-coded shots (they never sit under a label, the
// keyboard strip or an instrument); each is placed by its own shots in film.js (STUDIO.place).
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
// a soft contact shadow on the floor, offset away from the light
function blob(rx, rz, a = .16) {
  const N = 40, P = [0, .0004, 0], A = [0], I = [];
  for (let i = 0; i <= N; i++) { const q = i / N * 2 * Math.PI; P.push(Math.cos(q) * rx, .0004, Math.sin(q) * rz); A.push(1.3); }
  for (let i = 1; i <= N; i++) I.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, shadowMat(a)); m.renderOrder = -1; return m;
}

export function makeStudio(PAL) {
  const root = new THREE.Group();
  const N = makeMat({ colA: PAL.neutral }), D = makeMat({ colA: '#C9C3B8' }), DK = makeMat({ colA: '#B4AEA3' });
  const mesh = (geo, mat = N) => new THREE.Mesh(prep(geo), mat);
  const rbox = (w, h, d, r = .004) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cyl = (r0, r1, h, s = 32) => new THREE.CylinderGeometry(r0, r1, h, s);
  const tube = (pts, r, mat = DK) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 120, r, 10, false), mat);
  const place = (obj, x, z, { y = 0, ry = 0, sh = null } = {}) => {
    const g = new THREE.Group(); g.add(obj); g.position.set(x, y, z); g.rotation.y = ry; root.add(g);
    if (sh) { const b = blob(...sh); b.position.set(x + .012, 0, z + .012); root.add(b); }
    return g;
  };

  // a large-diaphragm microphone on a short floor stand, its boom reaching toward the bell (local −x), its cable to +x
  function mic() {
    const g = new THREE.Group();
    const base = mesh(cyl(.11, .115, .018, 64), D); base.position.y = .009; g.add(base);
    const pole = mesh(cyl(.009, .009, .26, 20), DK); pole.position.y = .148; g.add(pole);
    const knuckle = mesh(new THREE.SphereGeometry(.016, 24, 12), D); knuckle.position.y = .28; g.add(knuckle);
    const boom = mesh(cyl(.007, .007, .34, 16), DK); boom.rotation.z = Math.PI / 2 - .32; boom.position.set(-.13, .23, 0); g.add(boom);
    // shock mount ring and the body, tilted to look along the boom at the bell
    const head = new THREE.Group(); head.position.set(-.29, .175, 0); head.rotation.z = -.32 + Math.PI / 2;
    const ring = mesh(new THREE.TorusGeometry(.04, .004, 12, 48), DK); ring.rotation.x = Math.PI / 2; head.add(ring);
    const body = mesh(cyl(.026, .026, .13, 48)); head.add(body);
    const grille = mesh(new THREE.SphereGeometry(.026, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), D); grille.position.y = .065; head.add(grille);
    const band = mesh(cyl(.0268, .0268, .012, 48), DK); band.position.y = .02; head.add(band);
    g.add(head);
    g.add(tube([[.0, .004, 0], [.12, .003, .03], [.26, .003, -.02], [.4, .003, .05], [.62, .003, .02], [.9, .003, .08]], .0035));
    return g;
  }
  // closed-back headphones lying on the floor, the cups up
  function phones() {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const cup = mesh(cyl(.042, .045, .03, 40), D); cup.position.set(s * .085, .015, 0); g.add(cup);
      const pad = mesh(new THREE.TorusGeometry(.034, .009, 12, 40)); pad.rotation.x = Math.PI / 2; pad.position.set(s * .085, .031, 0); g.add(pad);
    }
    const arc = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; arc.push([-.085 * Math.cos(a), .01 + .006 * Math.sin(a), -.07 * Math.sin(a)]); }
    g.add(tube(arc, .006, D));
    g.add(tube([[.11, .004, .02], [.2, .003, .07], [.27, .003, .03], [.34, .003, .09]], .0022));
    return g;
  }
  // a straight mute standing on its wide end, and a cup mute on its side
  function straightMute() {
    const g = new THREE.Group();
    const cone = mesh(cyl(.012, .05, .13, 40)); cone.position.y = .065; g.add(cone);
    const cap = mesh(cyl(.05, .05, .006, 40), D); cap.position.y = .003; g.add(cap);
    for (let k = 0; k < 3; k++) { const c = mesh(rbox(.004, .03, .012, .001), DK); const a = k * 2 * Math.PI / 3; c.position.set(Math.cos(a) * .017, .123, Math.sin(a) * .017); c.rotation.y = -a; g.add(c); }
    return g;
  }
  function cupMute() {
    const g = new THREE.Group();
    const cone = mesh(cyl(.013, .042, .11, 40)); cone.rotation.z = Math.PI / 2; cone.position.set(0, .045, 0); g.add(cone);
    const cup = mesh(cyl(.05, .05, .045, 40), D); cup.rotation.z = Math.PI / 2; cup.position.set(.075, .05, 0); g.add(cup);
    return g;
  }
  // valve oil
  function oil() {
    const g = new THREE.Group();
    const b = mesh(cyl(.016, .016, .075, 32)); b.position.y = .0375; g.add(b);
    const c = mesh(cyl(.006, .011, .016, 24), D); c.position.y = .083; g.add(c);
    return g;
  }
  const P = {
    mic: place(mic(), 0, 0, { sh: [.13, .13] }),
    phones: place(phones(), 0, 0, { sh: [.15, .07] }),
    straight: place(straightMute(), 0, 0, { sh: [.06, .06] }),
    cup: place(cupMute(), 0, 0, { sh: [.1, .05] }),
    oil: place(oil(), 0, 0, { sh: [.03, .03] }),
  };
  // each prop's shadow is the group's next sibling: move them together
  root.put = (name, x, z, ry = 0, vis = true) => {
    const g = P[name], i = root.children.indexOf(g), sh = root.children[i + 1];
    g.position.set(x, 0, z); g.rotation.y = ry; g.visible = vis;
    if (sh) { sh.position.set(x + .012, 0, z + .012); sh.visible = vis; }
  };
  return root;
}
