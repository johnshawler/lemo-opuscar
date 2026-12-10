// Renderer for the film: soft cel shading with one flat colour per system, dye that travels along a tube (or spreads as a
// sphere), pale pulses for the sounding air column, section cuts with world-space hatching, and an outline pass that rings
// every part in a darker shade of its own colour.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

THREE.ColorManagement.enabled = false;

export const PAL = {
  paper: '#F3F0EA', neutral: '#DDD8CF', ink: '#25282D', grey: '#7A756D', mid: '#6F6A62',
  energy: '#E6B94F', trans: '#79B09F', control: '#8A97D4', accent: '#E8472A',
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = u => u * u * (3 - 2 * u);
export const eo = u => 1 - Math.pow(1 - u, 3);
export const ei = u => u * u * u;
export const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
export const lerp = (a, b, k) => a + (b - a) * k;
export const deg = d => d * Math.PI / 180;

const VS = `
  #include <clipping_planes_pars_vertex>
  attribute float aS; attribute float aSys;
  varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vS; varying float vSys;
  void main(){
    vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz; vL = position; vS = aS; vSys = aSys;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
const FS_HEAD = `
  #include <clipping_planes_pars_fragment>
  uniform vec3 uPal[5]; uniform vec3 uLd; uniform vec2 uDyeW;
  uniform float uFront, uStop, uGrey, uAcc, uMode, uR, uCut, uHatch, uFlat;
  uniform vec3 uO, uH1, uH2; uniform vec4 uP1, uP2, uPulse; uniform vec2 uPulseR;
  uniform vec4 uHole[8]; uniform int uNH;
  varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vS; varying float vSys;
  bool inHole(){
    float th = atan(vL.z, vL.x);
    for (int i = 0; i < 8; i++) {
      if (i >= uNH) break;
      vec4 h = uHole[i];                                   // angle, height, radius, cylinder radius (object space, axis y)
      float d = th - h.x; d -= 6.2831853 * floor(d / 6.2831853 + .5);
      vec2 q = vec2(d * h.w, vL.y - h.y);
      if (dot(q, q) < h.z * h.z) return true;
    }
    return false;
  }
  // where the view ray leaves the removed region: the point on the cut plane, and which plane
  float capHit(out vec3 hp, out vec3 pn, out vec3 hv){
    vec3 rd = normalize(vW - cameraPosition);
    float best = 1e9; hp = vW; pn = -rd; hv = uH1;
    for (int i = 0; i < 2; i++) {
      vec4 P = i == 0 ? uP1 : uP2; vec4 Q = i == 0 ? uP2 : uP1;
      float dn = dot(P.xyz, rd); if (dn < 1e-5) continue;
      float s = -(dot(P.xyz, cameraPosition) + P.w) / dn;
      vec3 p = cameraPosition + rd * s;
      if (s > 0. && dot(Q.xyz, p) + Q.w < 1e-3 && s < best) { best = s; hp = p; pn = -P.xyz; hv = i == 0 ? uH1 : uH2; }
    }
    return best;
  }`;
const FS = FS_HEAD + `
  vec3 cel(vec3 col, float d){
    float lit = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    return mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
  }
  void main(){
    #include <clipping_planes_fragment>
    if (uNH > 0 && inHole()) discard;
    int sys = int(vSys + .5);
    vec3 sc = sys == 1 ? uPal[1] : sys == 2 ? uPal[2] : sys == 3 ? mix(uPal[3], uPal[4], uAcc) : sys == 4 ? uPal[4] : uPal[0];
    float k, rim;
    if (uMode < .5) { k = 1. - smoothstep(uFront - uDyeW.x, uFront + uDyeW.x, vS); rim = smoothstep(uFront - uDyeW.y, uFront - uDyeW.x, vS) * k; }
    else { float dd = distance(vW, uO); k = 1. - smoothstep(uR - uDyeW.x, uR + uDyeW.x, dd); rim = smoothstep(uR - uDyeW.y, uR - uDyeW.x, dd) * k; }
    float live = (1. - smoothstep(uStop - uDyeW.x, uStop + uDyeW.x, vS)) * (1. - uGrey);
    k *= live; rim *= live;
    vec3 col = mix(uPal[0], sc, k);
    col = mix(col, min(sc * 1.10 + .10, vec3(1.)), rim * .55);
    if (sys > 0) {
      float inR = step(uPulseR.x, vS) * step(vS, uPulseR.y);
      float band = pow(.5 + .5 * cos(6.2831853 * (vS - uPulse.y) / uPulse.z), uPulse.w) * uPulse.x * k * inR;
      col = mix(col, min(col * 1.12 + .16, vec3(1.)), band);
    }
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) {
      if (uCut > .5) {
        vec3 hp, pn, hv; capHit(hp, pn, hv);
        float f = abs(fract(dot(hp, hv) / uHatch) - .5);
        float line = 1. - smoothstep(.13, .21, f);
        vec3 base = mix(col, vec3(1.), .18);
        gl_FragColor = vec4(mix(base, col * .55, line * .85), 1.);
        return;
      }
      n = -n;
    }
    gl_FragColor = vec4(uFlat > .5 ? col : cel(col, dot(n, uLd)), 1.);
  }`;
const FS_N = FS_HEAD + `
  void main(){
    #include <clipping_planes_fragment>
    if (uNH > 0 && inHole()) discard;
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) {
      if (uCut > .5) { vec3 hp, pn, hv; capHit(hp, pn, hv); n = normalize((viewMatrix * vec4(pn, 0.)).xyz); }
      else n = -n;
    }
    gl_FragColor = vec4(n * .5 + .5, 1.);
  }`;

const FS_OUT = `
  #include <packing>
  varying vec2 vUv;
  uniform sampler2D tCol, tN, tD; uniform vec2 px; uniform float near, far, rD, rN, kD; uniform vec3 ink;
  float lz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tD, uv).x, near, far); }
  vec3 nn(vec2 uv){ return texture2D(tN, uv).xyz * 2. - 1.; }
  void main(){
    vec3 col = texture2D(tCol, vUv).rgb;
    float zc = lz(vUv);
    if (zc > far * .98) { gl_FragColor = vec4(col, 1.); return; }
    vec3 nc = nn(vUv);
    float e = 0.;
    vec2 dirs[4]; dirs[0] = vec2(1., 0.); dirs[1] = vec2(0., 1.); dirs[2] = vec2(.7071, .7071); dirs[3] = vec2(.7071, -.7071);
    float thr = kD * zc;
    for (int i = 0; i < 4; i++) {
      vec2 o = dirs[i] * px * rD;
      float za = lz(vUv + o), zb = lz(vUv - o);
      float lap = za + zb - 2. * zc;                       // > 0 only on the near side of a depth step
      e = max(e, smoothstep(thr, thr * 2.2, lap));
      vec2 on = dirs[i] * px * rN;
      float dn = max(1. - dot(nc, nn(vUv + on)), 1. - dot(nc, nn(vUv - on)));
      float zn = abs(lz(vUv + on) - zc);
      e = max(e, smoothstep(.30, .55, dn) * (1. - smoothstep(thr, thr * 3., zn)) * .85);
    }
    vec3 line = mix(col * .52, ink, .28);
    gl_FragColor = vec4(mix(col, line, e), 1.);
  }`;

export function makeEngine(W, H, PR = 2) {
  let renderer = null;                                     // without WebGL (the reading-time check) only the text layer runs
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(PR); renderer.setSize(W, H);
    renderer.setClearColor(new THREE.Color(PAL.paper), 1);
    renderer.localClippingEnabled = true;
    document.getElementById('stage').appendChild(renderer.domElement);
  } catch (e) { renderer = null; console.warn('no WebGL: text layer only'); }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, W / H, 1, 4000);
  const LIGHT = new THREE.Vector3(-0.55, 1.0, 0.45).normalize();

  const G = {                                              // uniforms shared by every material
    uLd: { value: new THREE.Vector3() },
    uPal: { value: [PAL.neutral, PAL.energy, PAL.trans, PAL.control, PAL.accent].map(h => new THREE.Color(h)) },
    uDyeW: { value: new THREE.Vector2(.5, 3) },
  };
  // a cut set: one plane, or two planes whose common negative side (a wedge) is removed
  function cutSet() {
    const P1 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5), P2 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5);
    const u = { uP1: { value: new THREE.Vector4(0, 1, 0, 1e5) }, uP2: { value: new THREE.Vector4(0, 1, 0, 1e5) }, uH1: { value: new THREE.Vector3(1, 0, 0) }, uH2: { value: new THREE.Vector3(1, 0, 0) }, uHatch: { value: .3 } };
    const hatchDir = n => {                                 // a unit vector in the plane, at 45° between its two axes
      const a = Math.abs(n.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const e1 = a.clone().addScaledVector(n, -a.dot(n)).normalize(), e2 = new THREE.Vector3().crossVectors(n, e1);
      return e1.add(e2).normalize();
    };
    const sync = () => {
      u.uP1.value.set(P1.normal.x, P1.normal.y, P1.normal.z, P1.constant); u.uP2.value.set(P2.normal.x, P2.normal.y, P2.normal.z, P2.constant);
      u.uH1.value.copy(hatchDir(P1.normal)); u.uH2.value.copy(hatchDir(P2.normal));
    };
    return {
      planes: [P1, P2], u,
      off() { P1.set(new THREE.Vector3(0, 1, 0), 1e5); P2.copy(P1); sync(); },
      // remove everything on the negative side of the plane through `point` with normal `n` (the kept side is +n)
      plane(n, point) { P1.setFromNormalAndCoplanarPoint(n.clone().normalize(), point); P2.copy(P1); sync(); },
      // remove the wedge of angle `open` (rad) centred on direction `mid`, about the axis through `point` along `axis`
      wedge(point, axis, mid, open) {
        if (open < 1e-4) return this.off();
        const ax = axis.clone().normalize(), m = mid.clone().addScaledVector(ax, -mid.dot(ax)).normalize(), side = new THREE.Vector3().crossVectors(ax, m);
        const h = open / 2;
        const e1 = m.clone().multiplyScalar(Math.cos(h)).addScaledVector(side, -Math.sin(h)), e2 = m.clone().multiplyScalar(Math.cos(h)).addScaledVector(side, Math.sin(h));
        const n1 = new THREE.Vector3().crossVectors(e1, ax), n2 = new THREE.Vector3().crossVectors(ax, e2);   // each points out of the wedge
        if (n1.dot(m) > 0) n1.negate(); if (n2.dot(m) > 0) n2.negate();
        P1.setFromNormalAndCoplanarPoint(n1.normalize(), point); P2.setFromNormalAndCoplanarPoint(n2.normalize(), point); sync();
      },
      hatch(v) { u.uHatch.value = v; },
    };
  }

  const parts = [];                                        // every mesh that takes part in the outline pass
  // material pair for one part. o: {cut: cutSet, mode: 0 arc-length dye | 1 spherical, holes: [[angle, y, r, R]…], flat}
  function mat(o = {}) {
    const cs = o.cut || null;
    const u = {
      ...G,
      uFront: { value: o.front ?? 1e9 }, uStop: { value: 1e9 }, uGrey: { value: 0 }, uAcc: { value: 0 }, uMode: { value: o.mode || 0 },
      uO: { value: new THREE.Vector3() }, uR: { value: 1e9 }, uCut: { value: cs ? 1 : 0 }, uFlat: { value: o.flat ? 1 : 0 },
      uPulse: { value: new THREE.Vector4(0, 0, 10, 6) }, uPulseR: { value: new THREE.Vector2(-1e9, 1e9) },
      uHole: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector4(...(o.holes && o.holes[i] ? o.holes[i] : [0, 0, 0, 1]))) }, uNH: { value: o.holes ? o.holes.length : 0 },
      ...(cs ? cs.u : { uP1: { value: new THREE.Vector4(0, 1, 0, 1e5) }, uP2: { value: new THREE.Vector4(0, 1, 0, 1e5) }, uH1: { value: new THREE.Vector3(1, 0, 0) }, uH2: { value: new THREE.Vector3(1, 0, 0) }, uHatch: { value: .3 } }),
    };
    const common = { uniforms: u, vertexShader: VS, side: THREE.DoubleSide, clipping: !!cs, clippingPlanes: cs ? cs.planes : null, clipIntersection: true };
    const cm = new THREE.ShaderMaterial({ ...common, fragmentShader: FS });
    const nm = new THREE.ShaderMaterial({ ...common, fragmentShader: FS_N });
    return { cm, nm, u };
  }
  function mesh(geo, o = {}) {
    const m = mat(o), me = new THREE.Mesh(geo, m.cm);
    me.userData.nm = m.nm; me.userData.u = m.u; me.frustumCulled = false; parts.push(me);
    return me;
  }

  // outline pass
  const w = W * PR, h = H * PR;
  const rtC = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  const rtN = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tCol: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: rtN.depthTexture }, px: { value: new THREE.Vector2(1 / w, 1 / h) },
      near: { value: 1 }, far: { value: 4000 }, rD: { value: 2.6 }, rN: { value: 1.6 }, kD: { value: .0022 }, ink: { value: new THREE.Color(PAL.ink) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: FS_OUT, depthTest: false, depthWrite: false,
  }));
  function render() {
    if (!renderer) return;
    quad.material.uniforms.near.value = camera.near; quad.material.uniforms.far.value = camera.far;
    camera.layers.enableAll();
    renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(scene, camera);
    camera.layers.set(0);
    const bg = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    for (const m of parts) { m.userData.cm = m.material; m.material = m.userData.nm; }
    renderer.setClearColor(0x8080ff, 1);
    renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(scene, camera);
    for (const m of parts) m.material = m.userData.cm;
    renderer.setClearColor(bg, a);
    camera.layers.enableAll();
    renderer.setRenderTarget(null); quad.render(renderer);
  }

  // camera: orbit coordinates about a target, with a screen offset (px) so the subject can sit off-centre
  const cam = { el: 20, az: 0, d: 300, x: 0, y: 0, z: 0, ox: 0, oy: 0, fov: 20, roll: 0 };
  function setCam(c) {
    Object.assign(cam, c);
    const el = deg(cam.el), az = deg(cam.az);
    camera.fov = cam.fov; camera.near = Math.max(.5, cam.d * .12); camera.far = cam.d * 5 + 800;
    camera.position.set(cam.x + cam.d * Math.cos(el) * Math.sin(az), cam.y + cam.d * Math.sin(el), cam.z + cam.d * Math.cos(el) * Math.cos(az));
    camera.up.set(0, 1, 0);
    if (Math.abs(cam.el) > 89.5) camera.up.set(-Math.sin(az), 0, -Math.cos(az));
    camera.lookAt(cam.x, cam.y, cam.z);
    if (cam.roll) camera.rotateZ(deg(cam.roll));
    camera.setViewOffset(W, H, cam.ox, cam.oy, W, H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    G.uLd.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
  }
  const _v = new THREE.Vector3();
  const scr = (x, y, z) => { _v.set(x, y, z).project(camera); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H, _v.z]; };
  const scrV = v => scr(v.x, v.y, v.z);

  return { renderer, scene, camera, G, cutSet, mat, mesh, parts, render, setCam, cam, scr, scrV, W, H, LIGHT };
}

// ── geometry helpers: every geometry carries aS (arc length, for dye) and aSys (its system) ──────────────────────────
export function tag(geo, sys = 0, s = 0) {
  const n = geo.attributes.position.count;
  geo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(s), 1));
  geo.setAttribute('aSys', new THREE.BufferAttribute(new Float32Array(n).fill(sys), 1));
  return geo;
}
// cylinder along y from y0 to y1
export const cyl = (r, y0, y1, n = 48, open = false) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, n, 1, open); g.translate(0, (y0 + y1) / 2, 0); return g; };
// a body of revolution about y from a closed profile [[r, y]…] (sharp corners kept: each edge gets its own vertices)
export function lathe(profile, n = 64) {
  const pos = [], nor = [], idx = [];
  for (let e = 0; e < profile.length; e++) {
    const [r0, y0] = profile[e], [r1, y1] = profile[(e + 1) % profile.length];
    const dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy); if (l < 1e-9) continue;
    const nr = dy / l, ny = -dr / l, base = pos.length / 3;
    for (let j = 0; j <= n; j++) {
      const a = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(r0 * c, y0, r0 * s, r1 * c, y1, r1 * s); nor.push(nr * c, ny, nr * s, nr * c, ny, nr * s);
    }
    for (let j = 0; j < n; j++) { const a = base + j * 2, b = a + 1, c2 = a + 2, d = a + 3; idx.push(a, b, c2, b, d, c2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
// extrude a 2D outline (with holes) along y: outline points [[x, z]…]
export function slab(outline, holes, y0, y1) {
  const sh = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const hl of holes || []) sh.holes.push(new THREE.Path(hl.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); g.computeVertexNormals();
  return g;
}
// a rod between two points
export function rod(a, b, r, n = 20) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, n); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}
export function merge(geos) {
  let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += (g.index ? g.index.count : g.attributes.position.count); }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3);
    if (g.index) for (let k = 0; k < g.index.count; k++) idx[oi++] = g.index.array[k] + ov; else for (let k = 0; k < g.attributes.position.count; k++) idx[oi++] = k + ov;
    ov += g.attributes.position.count;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setIndex(new THREE.BufferAttribute(idx, 1));
  return o;
}
