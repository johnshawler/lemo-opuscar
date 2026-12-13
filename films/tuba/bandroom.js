// A school band room today, for the colour-coded parts (TREATMENT.md §0, B · D): the ground is the room's floor; round the
// instruments, in the style's one light neutral, the furniture of a band room: a stacking chair, a tuba stand.
// Nothing here takes a system colour. Real sizes (metres). Two sets: one round the serpent (B), one round
// today's tuba (D), each on its instrument's floor; props stand in the frame's margins, clear of labels and readouts.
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
function blob(rx, rz, a = .14) {
  const N = 40, P = [0, .0004, 0], A = [0], I = [];
  for (let i = 0; i <= N; i++) { const q = i / N * 2 * Math.PI; P.push(Math.cos(q) * rx, .0004, Math.sin(q) * rz); A.push(1.3); }
  for (let i = 1; i <= N; i++) I.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, shadowMat(a)); m.renderOrder = -1; return m;
}

export function makeBandRoom(PAL) {
  const N = makeMat({ colA: PAL.neutral }), D = makeMat({ colA: '#C9C3B8' }), DK = makeMat({ colA: '#B4AEA3' });
  const mesh = (geo, mat = N) => new THREE.Mesh(prep(geo), mat);
  const rbox = (w, h, d, r = .004) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cyl = (r0, r1, h, s = 24) => new THREE.CylinderGeometry(r0, r1, h, s);
  // a rod from a to b (world-ish, in the prop's frame)
  const rod = (a, b, r, mat = DK) => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = mesh(cyl(r, r, L, 12), mat); m.position.copy(A).add(Bv).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
  };

  // a stacking chair: moulded seat and back on a steel frame (seat 45 cm high)
  function chair() {
    const g = new THREE.Group(), sh = .45;
    const seat = mesh(rbox(.43, .025, .41, .01)); seat.position.y = sh; g.add(seat);
    const back = mesh(rbox(.42, .22, .022, .01)); back.position.set(0, sh + .26, -.2); back.rotation.x = -.12; g.add(back);
    for (const sx of [-1, 1]) {
      g.add(rod([sx * .19, 0, .18], [sx * .19, sh - .01, .17], .009));
      g.add(rod([sx * .19, 0, -.19], [sx * .19, sh - .01, -.17], .009));
      g.add(rod([sx * .19, sh - .01, -.17], [sx * .19, sh + .36, -.22], .009));
      g.add(rod([sx * .19, .004, .18], [sx * .19, .004, -.19], .009));
    }
    return g;
  }
  function tubaStand() {
    const g = new THREE.Group();
    for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3; g.add(rod([0, .12, 0], [Math.cos(a) * .26, .004, Math.sin(a) * .26], .01)); }
    g.add(rod([0, .1, 0], [0, .3, 0], .014, D));
    for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + .5; g.add(rod([0, .3, 0], [Math.cos(a) * .2, .38, Math.sin(a) * .2], .009)); }
    const ring = mesh(new THREE.TorusGeometry(.2, .022, 14, 64), D); ring.rotation.x = Math.PI / 2; ring.position.y = .385; g.add(ring);
    return g;
  }
  const make = { chair, tubaStand };
  // build one set: items [{ kind, x, z, ry, args, sh }]
  function set(items, yFloor) {
    const root = new THREE.Group(); root.position.y = yFloor;
    for (const it of items) {
      const o = make[it.kind](...(it.args || [])), gp = new THREE.Group(); gp.add(o); gp.position.set(it.x, 0, it.z); gp.rotation.y = it.ry || 0; root.add(gp);
      if (it.sh) { const b = blob(...it.sh); b.position.set(it.x + .02, 0, it.z + .02); root.add(b); }
    }
    return root;
  }
  return { set };
}
