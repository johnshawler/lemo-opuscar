// Outline post: one geometry pass writes colour + view normals (MRT) and depth at 2×; a composite draws each part's edge in a
// darker shade of its own colour (near side of a depth step, or a crease), then a 2×2 box filter brings it to 1920×1080.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const outlineFS = `
  #include <packing>
  varying vec2 vUv;
  uniform sampler2D tCol, tN, tD; uniform vec2 px; uniform float near, far, rD, rN, kD; uniform vec3 ink;
  float lz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tD, uv).x, near, far); }
  vec3 nn(vec2 uv){ return texture2D(tN, uv).xyz * 2. - 1.; }
  void main(){
    vec3 col = texture2D(tCol, vUv).rgb;
    float zc = lz(vUv);
    vec3 nc = nn(vUv);
    float e = 0.;
    vec2 dirs[4]; dirs[0] = vec2(1., 0.); dirs[1] = vec2(0., 1.); dirs[2] = vec2(.7071, .7071); dirs[3] = vec2(.7071, -.7071);
    float thr = kD * min(zc, far * .5);
    bool bgc = zc > far * .98;
    for (int i = 0; i < 4; i++) {
      vec2 o = dirs[i] * px * rD;
      float za = lz(vUv + o), zb = lz(vUv - o);
      if (bgc) continue;
      float lap = min(za, far * .5) + min(zb, far * .5) - 2. * zc;        // > 0 only on the near side of a step
      e = max(e, smoothstep(thr, thr * 2.2, lap));
      vec2 on = dirs[i] * px * rN;
      vec3 na = nn(vUv + on), nb = nn(vUv - on);
      float dn = max(1. - dot(nc, na), 1. - dot(nc, nb));
      float zn = abs(lz(vUv + on) - zc);
      e = max(e, smoothstep(.30, .55, dn) * (1. - smoothstep(thr, thr * 3., zn)) * .85);
    }
    vec3 line = mix(col * .52, ink, .28);
    gl_FragColor = vec4(mix(col, line, e), 1.);
  }`;

const downFS = `varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.); }`;

// period outlines (2×). In: the model's colour target (engraving: 1 − ink, wash, part fraction; woodcut: cut, plate, part
// fraction; deco: colour), normals, depth. Out: RGBA with alpha = coverage (the figure, plus the woodcut's knife halo).
const periodFS = `
  #include <packing>
  varying vec2 vUv;
  uniform sampler2D tCol, tN, tD; uniform vec2 px; uniform float near, far, kD, mode, wOut, halo, revO, seed; uniform vec3 Lv;
  float lz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tD, uv).x, near, far); }
  vec3 nn(vec2 uv){ return texture2D(tN, uv).xyz * 2. - 1.; }
  float cov(vec2 uv){ return texture2D(tCol, uv).a; }
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float edgeAt(vec2 uv, float zc, vec3 nc, float r){
    float e = 0., thr = kD * min(zc, far * .5);
    vec2 dirs[4]; dirs[0] = vec2(1., 0.); dirs[1] = vec2(0., 1.); dirs[2] = vec2(.7071, .7071); dirs[3] = vec2(.7071, -.7071);
    for (int i = 0; i < 4; i++) {
      vec2 o = dirs[i] * px * r;
      float za = lz(uv + o), zb = lz(uv - o);
      float lap = min(za, far * .5) + min(zb, far * .5) - 2. * zc;
      e = max(e, smoothstep(thr, thr * 2.2, lap));
      vec3 na = nn(uv + o * .6), nb = nn(uv - o * .6);
      float dn = max(1. - dot(nc, na), 1. - dot(nc, nb));
      float zn = abs(lz(uv + o * .6) - zc);
      e = max(e, smoothstep(.30, .55, dn) * (1. - smoothstep(thr, thr * 3., zn)) * .85);
    }
    return e;
  }
  void main(){
    vec4 c = texture2D(tCol, vUv);
    float zc = lz(vUv);
    bool bg = c.a < .5;
    vec2 fp = vUv / px;
    if (bg) {
      // background: only the woodcut's knife halo lives here (a ragged white band round the figure)
      if (mode > 1.5 && mode < 2.5 && halo > 0.) {
        float hit = 0.;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * .5236;
          vec2 o = vec2(cos(a), sin(a)) * px;
          hit = max(hit, cov(vUv + o * halo) * .8 + cov(vUv + o * halo * .55) * .2);
        }
        float rag = vn(fp * .09 + seed) * .5 + vn(fp * .31) * .5;
        if (hit > .5 && rag > .2) { gl_FragColor = vec4(1., 0., 0., 1.); return; }
      }
      gl_FragColor = vec4(0.); return;
    }
    vec3 nc = nn(vUv);
    float shade = clamp(.5 - .5 * dot(nc, Lv), 0., 1.);               // 1 on the side turned from the light
    float on = step(c.b, revO);                                        // outline cut so far along the part
    float jit = .75 + .5 * vn(fp * .02 + seed);
    if (mode < 1.5) {
      // engraving: contours cut in runs, heavier on the shadow side
      float e1 = edgeAt(vUv, zc, nc, wOut * .9 * jit), e2 = edgeAt(vUv, zc, nc, wOut * (1.3 + 1.6 * shade) * jit);
      float e = max(e1, e2 * (.5 + .5 * shade)) * on;
      gl_FragColor = vec4(max(1. - c.r, e), c.g, c.b, 1.);
    } else if (mode < 2.5) {
      // woodcut: a black keep-line round every part, so a white cut never runs into the halo
      float e = edgeAt(vUv, zc, nc, wOut * jit);
      gl_FragColor = vec4(c.r * (1. - e), c.g * (1. - e * .5), 0., 1.);
    } else {
      // deco: an engraved dark underline under a gold keyline, a hairline highlight on top
      float eo = edgeAt(vUv, zc, nc, wOut * 1.6), ei = edgeAt(vUv, zc, nc, wOut * .7);
      vec3 col = mix(c.rgb, vec3(.07, .05, .04), eo);
      col = mix(col, vec3(.86, .68, .34), ei * .9);
      gl_FragColor = vec4(col, 1.);
    }
  }`;

// final compositors (1×): the model layer over the period sheet
const compFS = `
  varying vec2 vUv;
  uniform sampler2D tM, tA, tB, tP; uniform float mode, seed, inkSeed, edge, plateAmt; uniform vec2 R, reg, view0, mOff; uniform float zoom;
  uniform vec3 inkC, paperC, plateC, washC; uniform vec4 clipR;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  void main(){
    vec2 pxl = vec2(vUv.x, 1. - vUv.y) * R;                 // screen px, y down
    vec2 sp = view0 + pxl / zoom;                           // sheet px (the loupe's world)
    // the model is printed inside the plate's border only (clipR, screen px); mOff moves it with a sheet that slides in
    float inC = step(clipR.x, pxl.x) * step(pxl.x, clipR.z) * step(clipR.y, pxl.y) * step(pxl.y, clipR.w);
    vec4 m = texture2D(tM, vUv - vec2(mOff.x, -mOff.y) / R); m.a *= inC;
    if (mode < 1.5) {
      vec3 sheet = texture2D(tA, vec2(vUv.x, 1. - vUv.y)).rgb;
      vec3 paper = texture2D(tP, vec2(vUv.x, 1. - vUv.y)).rgb;
      vec3 base = paper * mix(vec3(1.), washC, m.g * .85);
      vec3 col = mix(base, inkC, clamp(m.r, 0., 1.));
      gl_FragColor = vec4(mix(sheet, col, m.a), 1.);
    } else if (mode < 2.5) {
      // the woodcut print (after the library's woodcut printer): mask → ink on laid paper, one colour plate in the cuts
      vec2 ip = sp + inkSeed * 131.;
      vec2 d = (vec2(vn(ip * .33), vn(ip * .33 + 19.7)) - .5) * 2.6 * edge + (vec2(vn(ip * 1.3 + 5.), vn(ip * 1.3 + 9.)) - .5) * 1.1 * edge;
      vec2 uvd = vec2(vUv.x, 1. - vUv.y) + d * zoom / R;
      float mk = texture2D(tA, uvd).r;
      vec4 mm = texture2D(tM, vec2(uvd.x, 1. - uvd.y));
      mk = mix(mk, mm.r, mm.a * inC);
      float th = .5 + (vn(ip * .7 + 3.) - .5) * .34 * edge;
      float cut = smoothstep(th - .1, th + .1, mk), ink = 1. - cut;
      vec2 s2 = sp + seed * 97.;
      float cloud = fbm(s2 * .0035) - .5, fib = vn(rot(.35) * s2 * vec2(.9, .035)) + vn(rot(-.8) * s2 * vec2(.7, .03)) - 1.;
      vec3 paper = paperC * (1. + .05 * cloud + .022 * fib + .018 * (h21(s2) - .5));
      vec2 ur = vec2(vUv.x, 1. - vUv.y) - reg * zoom / R;
      float c = max(texture2D(tB, ur).a, texture2D(tM, vec2(ur.x, 1. - ur.y)).g * texture2D(tM, vec2(ur.x, 1. - ur.y)).a * inC);
      float cm = c * (.8 + .28 * fbm(ip * .02 + 4.)) * plateAmt;
      cm *= 1. - .35 * smoothstep(.6, .9, vn(ip * .25 + 2.));
      vec3 base = mix(paper, paper * plateC / paperC, clamp(cm, 0., 1.));
      vec2 gp = ip;
      float dens = .965 + .035 * (fbm(ip * .004) - .5) * 2.;
      dens -= .045 * smoothstep(.62, .9, vn(gp * vec2(.0035, .7)));
      dens -= .55 * smoothstep(.84, .92, vn(ip * .5)) * smoothstep(.4, .8, fbm(ip * .007));
      dens = clamp(dens, 0., 1.);
      vec3 inkT = inkC * mix(vec3(1.), plateC / paperC, .18 * clamp(cm, 0., 1.));
      gl_FragColor = vec4(mix(base, inkT, ink * dens), 1.);
    } else {
      vec3 bgc = texture2D(tA, vec2(vUv.x, 1. - vUv.y)).rgb;
      gl_FragColor = vec4(mix(bgc, m.rgb, m.a), 1.);
    }
  }`;
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export function makePost(renderer, scene, camera, W, H, PAL, SS = 2) {
  const w = W * SS, h = H * SS;
  const rt = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
  rt.textures[0].minFilter = rt.textures[0].magFilter = THREE.NearestFilter;
  rt.textures[1].minFilter = rt.textures[1].magFilter = THREE.NearestFilter;
  const rtO = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const q = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tCol: { value: rt.textures[0] }, tN: { value: rt.textures[1] }, tD: { value: rt.depthTexture }, px: { value: new THREE.Vector2(1 / w, 1 / h) },
      near: { value: camera.near }, far: { value: camera.far }, rD: { value: 2.4 }, rN: { value: 1.5 }, kD: { value: .0016 }, ink: { value: new THREE.Color(PAL.ink) } },
    vertexShader: VS, fragmentShader: outlineFS, depthTest: false, depthWrite: false,
  }));
  const qd = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: rtO.texture } }, vertexShader: VS, fragmentShader: downFS, depthTest: false, depthWrite: false }));
  const qp = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tCol: { value: rt.textures[0] }, tN: { value: rt.textures[1] }, tD: { value: rt.depthTexture }, px: { value: new THREE.Vector2(1 / w, 1 / h) },
      near: { value: .1 }, far: { value: 10 }, kD: { value: .0016 }, mode: { value: 1 }, wOut: { value: 2.2 }, halo: { value: 9 }, revO: { value: 9 }, seed: { value: 1 },
      Lv: { value: new THREE.Vector3(0, 0, 1) } },
    vertexShader: VS, fragmentShader: periodFS, depthTest: false, depthWrite: false, transparent: false,
  }));
  const tex = c => { const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = false; t.colorSpace = THREE.NoColorSpace; return t; };
  const blank = document.createElement('canvas'); blank.width = blank.height = 4;
  const texCache = new Map();
  const texOf = c => { const k = c || blank; let t = texCache.get(k); if (!t) texCache.set(k, t = tex(k)); t.needsUpdate = true; return t; };
  const col = x => new THREE.Color(x);
  const qc = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tM: { value: rtO.texture }, tA: { value: null }, tB: { value: null }, tP: { value: null }, mode: { value: 1 }, seed: { value: 4 }, inkSeed: { value: 4 },
      edge: { value: 1 }, plateAmt: { value: 1 }, R: { value: new THREE.Vector2(W, H) }, reg: { value: new THREE.Vector2(3, 2) }, view0: { value: new THREE.Vector2(0, 0) }, zoom: { value: 1 },
      mOff: { value: new THREE.Vector2(0, 0) }, clipR: { value: new THREE.Vector4(-1e4, -1e4, 1e4, 1e4) },
      inkC: { value: col('#1c1510') }, paperC: { value: col('#efe8d8') }, plateC: { value: col('#c9952e') }, washC: { value: col('#9fb4c4') } },
    vertexShader: VS, fragmentShader: compFS, depthTest: false, depthWrite: false,
  }));
  const LV = new THREE.Vector3();
  return {
    // o: undefined → colour-coded. Otherwise { mode: 1 engraving | 2 woodcut | 3 deco, A, B, P (canvases), and uniforms }
    render(o) {
      const period = o && o.mode;
      q.material.uniforms.near.value = camera.near; q.material.uniforms.far.value = camera.far;
      if (period) renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      if (period) renderer.setClearColor(new THREE.Color(PAL.paper), 1);
      if (!period) {
        renderer.setRenderTarget(rtO); q.render(renderer);
        renderer.setRenderTarget(null); qd.render(renderer);
        return;
      }
      const u = qp.material.uniforms;
      u.near.value = camera.near; u.far.value = camera.far; u.mode.value = o.mode;
      u.wOut.value = o.wOut ?? 2.2; u.halo.value = o.halo ?? 9; u.revO.value = o.revO ?? 9; u.seed.value = o.seed ?? 1;
      if (o.Lw) { LV.copy(o.Lw).transformDirection(camera.matrixWorldInverse); u.Lv.value.copy(LV); }
      renderer.setRenderTarget(rtO); qp.render(renderer);
      const c = qc.material.uniforms;
      c.mode.value = o.mode; c.tA.value = texOf(o.A); c.tB.value = texOf(o.B); c.tP.value = texOf(o.P || o.A);
      c.zoom.value = o.zoom ?? 1; c.view0.value.set(...(o.view0 || [0, 0]));
      c.seed.value = o.seed ?? 4; c.inkSeed.value = o.inkSeed ?? o.seed ?? 4; c.edge.value = o.edge ?? 1; c.plateAmt.value = o.plateAmt ?? 1;
      c.reg.value.set(...(o.reg || [3, 2])); c.mOff.value.set(...(o.mOff || [0, 0])); c.clipR.value.set(...(o.clip || [-1e4, -1e4, 1e4, 1e4]));
      if (o.ink) c.inkC.value.set(o.ink); if (o.paper) c.paperC.value.set(o.paper); if (o.plate) c.plateC.value.set(o.plate); if (o.wash) c.washC.value.set(o.wash);
      renderer.setRenderTarget(null); qc.render(renderer);
    },
  };
}
