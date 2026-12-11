// Soft cel + dye front + section cut with world-space hatching + standing-wave bands on the bore.
// One material per mesh; it writes colour and view normal at once (two render targets), so the outline pass sees
// exactly the cut geometry.
import * as THREE from 'three';

export const SHARED = {
  Ld: { value: new THREE.Vector3(-0.45, 1.0, 0.55).normalize() },   // world light
  cutN: { value: new THREE.Vector3(0, 1, 0) },                       // section-cut normal (world)
  hatchDir: { value: new THREE.Vector3(1, 0, 1).normalize() },
  hatchP: { value: 0.0016 },                                          // hatch period, metres
};

const VS = `
  in vec3 aC; in float aS; in float aIn;
  out vec3 vN; out vec3 vW; out vec3 vC; out float vS; out float vIn; out vec3 vVN;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz;
    vC = (modelMatrix * vec4(aC, 1.)).xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vVN = normalize(normalMatrix * normal);
    vS = aS; vIn = aIn;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

const FS = `
  precision highp float;
  layout(location = 0) out vec4 oCol;
  layout(location = 1) out vec4 oNrm;
  in vec3 vN; in vec3 vW; in vec3 vC; in float vS; in float vIn; in vec3 vVN;
  uniform vec3 colA, colB, colR, colW; uniform vec2 rangeR, vis, hide;
  uniform float front, edge, wetW, back;           // dye: coloured where s < front (or s > front when back = 1)
  uniform float cutLevel;                           // discard where height above the centreline (along cutN) > cutLevel
  uniform vec3 Ld, cutN, hatchDir; uniform float hatchP;
  uniform float waveN, wavePh, waveL, waveAmp, waveS0;   // standing wave on the bore: n half-waves over [waveS0, waveS0 + waveL]
  vec3 cel(vec3 col, float d){
    float lit = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    return mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
  }
  void main(){
    if (vS < vis.x || vS > vis.y || (vS > hide.x && vS < hide.y)) discard;   // split ranges along the path (assembly)
    float h = dot(vW - vC, cutN);
    if (h > cutLevel) discard;
    float inR = step(rangeR.x, vS) * step(vS, rangeR.y);
    vec3 cB = mix(colB, colR, inR);
    float ds = back > .5 ? vS - front : front - vS;     // > 0: dyed
    float k = smoothstep(-edge, edge, ds);
    float rim = (1. - smoothstep(0., wetW, ds)) * k;     // pale wet edge just behind the front
    vec3 col = mix(colA, cB, k);
    col = mix(col, min(cB * 1.10 + .10, vec3(1.)), rim * .55);
    // standing wave: pressure bands along the tube (dark = compression, pale = rarefaction); drawn on the bore when the
    // tube is cut open (cutLevel < 50), on the outside when it is whole
    float onSurf = cutLevel < 50. ? step(.75, vIn) : step(vIn, .25);
    if (waveAmp > 0. && onSurf > .5 && vS > waveS0 && vS < waveS0 + waveL) {
      float p = cos(waveN * 3.14159265 * (vS - waveS0) / waveL) * cos(wavePh);
      col = mix(col, colW * .55, max(p, 0.) * waveAmp);
      col = mix(col, mix(colW, vec3(1.), .6), max(-p, 0.) * waveAmp * .9);
    }
    vec3 n = normalize(vN); vec3 vn = normalize(vVN);
    if (!gl_FrontFacing) {
      if (cutLevel < 50.) {
        // the cut face: where the view ray meets the cut plane through this centreline; 45° hatch in world units
        vec3 rd = normalize(vW - cameraPosition);
        float dn = dot(cutN, rd);
        float tt = abs(dn) > 1e-5 ? dot(vC + cutN * cutLevel - cameraPosition, cutN) / dn : 0.;
        vec3 hp = cameraPosition + rd * tt;
        float u = dot(hp, hatchDir) / hatchP;
        float f = abs(fract(u) - .5);
        float line = 1. - smoothstep(.16, .26, f);
        vec3 base = mix(col, vec3(1.), .22);
        oCol = vec4(mix(base, col * .58, line * .8), 1.);
        oNrm = vec4(normalize((viewMatrix * vec4(cutN, 0.)).xyz) * .5 + .5, 1.);
        return;
      }
      n = -n; vn = -vn;
    }
    oCol = vec4(cel(col, dot(n, Ld)), 1.);
    oNrm = vec4(vn * .5 + .5, 1.);
  }`;

export function makeMat(o = {}) {
  const c = x => new THREE.Color(x);
  const u = {
    colA: { value: c(o.colA || '#DDD8CF') }, colB: { value: c(o.colB || o.colA || '#DDD8CF') }, colR: { value: c(o.colR || o.colB || '#DDD8CF') },
    colW: { value: c(o.colW || '#79B09F') }, rangeR: { value: new THREE.Vector2(1e9, -1e9) }, vis: { value: new THREE.Vector2(-1e9, 1e9) }, hide: { value: new THREE.Vector2(1e9, 1e9) },
    front: { value: -1e3 }, edge: { value: o.edge ?? 0.004 }, wetW: { value: o.wetW ?? 0.03 }, back: { value: 0 },
    cutLevel: { value: 1e3 },
    waveN: { value: 0 }, wavePh: { value: 0 }, waveL: { value: 1 }, waveAmp: { value: 0 }, waveS0: { value: 0 },
    ...SHARED,
  };
  return new THREE.ShaderMaterial({
    uniforms: u, vertexShader: VS, fragmentShader: FS, glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
  });
}

// contact shadow: a soft ribbon on the ground (colour target only: alpha 0 on the normal target leaves it unchanged)
export function shadowMat(alpha = 0.2) {
  return new THREE.ShaderMaterial({
    uniforms: { a: { value: alpha }, col: { value: new THREE.Color('#5d564c') } },
    vertexShader: `in float aA; out float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `precision highp float; layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oNrm;
      in float vA; uniform float a; uniform vec3 col;
      void main(){ float k = exp(-3.2 * vA * vA) * a; oCol = vec4(col, k); oNrm = vec4(0.); }`,
    glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}
