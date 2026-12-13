// Period looks for the brass series: the loupe (a camera over a sheet), and small helpers shared by the plates.
// The 3D instruments are drawn by mat.js (pMode) and post.js (period outlines + compositor); the plates around them are
// drawn in 2D with the library's engraving and woodcut engines (copied into eng/ and wc/).
import * as THREE from 'three';
import { SHARED } from './mat.js';

export const W = 1920, H = 1080, SS = 2;
export const MODE = { cc: 0, engraving: 1, woodcut: 2, deco: 3 };

// a camera over the sheet: zoom ≥ 1 and the sheet point at the centre of the frame. The 3D camera sees the same sub-rectangle
// (setViewOffset), so the instruments stay printed into the plate while the loupe moves.
export function loupe(camera, zoom = 1, cx = W / 2, cy = H / 2) {
  const w = W / zoom, h = H / zoom, x0 = cx - w / 2, y0 = cy - h / 2;
  if (zoom === 1 && x0 === 0 && y0 === 0) camera.clearViewOffset(); else camera.setViewOffset(W, H, x0, y0, w, h);
  camera.updateProjectionMatrix();
  return { zoom, view0: [x0, y0], apply: g => g.setTransform(zoom, 0, 0, zoom, -x0 * zoom, -y0 * zoom) };
}
export function noLoupe(camera) { camera.clearViewOffset(); camera.updateProjectionMatrix(); }

// render-target px per metre at a world point (for the crossing family and the length of the runs)
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
export function pxPerM(camera, p, zoom = 1) {
  V1.set(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse);
  const d = -V1.z, f = H / (2 * Math.tan(camera.fov * Math.PI / 360));
  return f / Math.max(d, 1e-3) * SS * zoom;
}
// set the shared period uniforms for a frame
export function setPeriod(mode, { sp = 4.5, zoom = 1, pxm = 2000, rev = [9, 9, 9] } = {}) {
  SHARED.pMode.value = mode;
  SHARED.pRes.value.set(W * SS, H * SS);
  SHARED.pSp.value = sp * SS * zoom;
  SHARED.pPxM.value = pxm;
  SHARED.pRev.value.set(...rev);
}
export function canvas(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
