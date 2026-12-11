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
  return {
    render() {
      q.material.uniforms.near.value = camera.near; q.material.uniforms.far.value = camera.far;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(rtO); q.render(renderer);
      renderer.setRenderTarget(null); qd.render(renderer);
    },
  };
}
