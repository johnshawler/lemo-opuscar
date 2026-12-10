// Model viewer for building the instruments: index.html?v=<name>&az=&el=&d=&c=&fat=&x=&y=&z=
// render(t) orbits slowly so still.mjs can take several angles in one run (t = azimuth offset in units of 30°).
import * as THREE from 'three';
import { makeEngine, deg } from './engine.js';
import * as INS from './instruments.js';

const Q = new URLSearchParams(location.search), num = (k, d) => parseFloat(Q.get(k) ?? d);
const eng = makeEngine(1920, 1080, 2);
const name = Q.get('v');
const cut = eng.cutSet();
const I = INS[name](eng, { cut });
eng.scene.add(I.group);
const c = num('c', 1), fat = num('fat', 0);
for (const t of I.tubes) { t.c = c; t.fat = fat; t.update(); }
if (I.pose) I.pose(Object.fromEntries(Q.entries()));
const box = new THREE.Box3().setFromObject(I.group), ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
console.log(name, 'L =', I.tubes.map(t => (t.length ?? t.L ?? 0).toFixed(1)).join(' + '), 'loops', (I.loops || []).filter(Boolean).map(l => l.dL.toFixed(2) + '/' + (l.miss ?? 0).toFixed(3)).join(' '), 'bbox', size.x.toFixed(1), size.y.toFixed(1), size.z.toFixed(1));
if (Q.has('wedge')) { const [ox, oy, oz, ax, ay, az2, mx, my, mz, open] = Q.get('wedge').split(',').map(Number); cut.wedge(new THREE.Vector3(ox, oy, oz), new THREE.Vector3(ax, ay, az2), new THREE.Vector3(mx, my, mz), deg(open)); cut.hatch(num('hatch', .3)); }
if (Q.has('plane')) { const [nx, ny, nz, px, py, pz] = Q.get('plane').split(',').map(Number); cut.plane(new THREE.Vector3(nx, ny, nz), new THREE.Vector3(px, py, pz)); cut.hatch(num('hatch', .3)); }
I.U(u => { if (Q.has('front')) u.uFront.value = num('front', 1e9); });
eng.G.uDyeW.value.set(num('dw', .5), num('wet', 3));
const d0 = num("d", Math.max(size.x * 1.95, size.y * 3.5, size.z * 1.95));
window.DUR = 12;
window.render = t => {
  eng.setCam({ el: num('el', 18), az: num('az', 20) + t * 30, d: d0, x: num('x', ctr.x), y: num('y', ctr.y), z: num('z', ctr.z), ox: 0, oy: 0 });
  eng.render();
};
window.READY = true;
