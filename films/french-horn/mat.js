// Soft cel + dye front + section cut with world-space hatching + standing-wave bands on the bore.
// One material per mesh; it writes colour and view normal at once (two render targets), so the outline pass sees
// exactly the cut geometry.
import * as THREE from 'three';

export const SHARED = {
  Ld: { value: new THREE.Vector3(-0.45, 1.0, 0.55).normalize() },   // world light
  cutN: { value: new THREE.Vector3(0, 1, 0) },                       // section-cut normal (world)
  hatchDir: { value: new THREE.Vector3(1, 0, 1).normalize() },
  hatchP: { value: 0.0016 },                                          // hatch period, metres
  // period looks (period.js): 0 colour-coded, 1 engraving, 2 woodcut, 3 deco
  pMode: { value: 0 }, pRes: { value: new THREE.Vector2(3840, 2160) },
  pSp: { value: 9 },        // line spacing in render-target pixels (sheet spacing × supersampling × loupe zoom)
  pPxM: { value: 3000 },    // render-target px per metre at the subject (sets the crossing family and the length of runs)
  pRev: { value: new THREE.Vector3(9, 9, 9) },   // reveal fronts (fraction of each part's length): first family, crossing, plate/wash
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
  uniform float pMode, pSp, pPxM, sLen, pPlate; uniform vec2 pRes; uniform vec3 pRev; uniform mat4 projectionMatrix;
  float ph(float a, float b){ return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
  // one family of swelling lines: coordinate u (px) across the lines, width w (px), broken into runs along v
  float lineFam(float u, float sp, float w, float v, float runL, float id0){
    float i = floor(u / sp), f = u / sp - i, d = abs(f - .5) * sp;
    float r = v / runL + ph(i, id0) * 7.;
    float ri = floor(r), rf = fract(r);
    float jw = .78 + .44 * ph(i * 3.1 + ri, id0 + 2.);
    float tap = smoothstep(0., .16, rf) * smoothstep(1., .82, rf);   // each run enters fine and lifts out
    float hw = .5 * w * jw * mix(.35, 1., tap);
    return 1. - smoothstep(hw - .75, hw + .75, d);
  }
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
    if (pMode > .5) {
      // ── period looks: the same surface, drawn as an engraver's or a wood-cutter's lines, or as deco gold
      vec3 V = normalize(cameraPosition - vW);
      float dl = dot(n, Ld);
      float spec = pow(max(dot(reflect(-V, n), Ld), 0.), 14.);
      float tone = clamp(.52 - .6 * dl, 0., 1.);                       // 0 lit … 1 turned away
      tone = clamp(tone - spec * .85 - .16 * smoothstep(-.3, -.95, dl), 0., 1.);   // highlight bare; reflected light on the far side
      if (vIn > .75) tone = clamp(tone + .35, 0., 1.);                // inside a bell: in shadow
      vec2 gs = vec2(dFdx(vS), dFdy(vS)); float gl = length(gs);
      vec4 cc = projectionMatrix * viewMatrix * vec4(vC, 1.);
      vec2 pc = (cc.xy / cc.w * .5 + .5) * pRes, fp = gl_FragCoord.xy;
      bool tube = gl > 1e-7 && length(vW - vC) > 1e-5;
      vec2 ax = tube ? gs / gl : vec2(.7071, .7071), pp = vec2(-ax.y, ax.x);
      float across = tube ? dot(fp - pc, pp) : dot(fp, vec2(.7071, -.7071));
      float along = tube ? vS * pPxM : dot(fp, vec2(.7071, .7071));      // render-target px along the tube
      float sf = vS / max(sLen, 1e-4);                                   // where along the part (for the cutting order)
      if (pMode < 1.5) {
        // engraving: a first family along the tube (swelling with shade), a crossing family round it in the half-tones
        tone = clamp(.86 - .72 * dl - spec * .9 - .14 * smoothstep(-.3, -.95, dl) + (vIn > .75 ? .3 : 0.), 0., 1.);
        float w1 = pSp * .82 * pow(clamp((tone - .12) / .88, 0., 1.), .85);
        float l1 = lineFam(across, pSp, w1, along, pSp * 70., 1.) * step(sf, pRev.x);
        // crossing family at ~55° to the first, only in the shade, broken into runs so it never reads as a grid
        float w2 = pSp * 1.1 * .62 * clamp((tone - .58) / .42, 0., 1.);
        float l2 = w2 > 0. ? lineFam(along * .57 + across * .82, pSp * 1.1, w2, along * .82 - across * .57, pSp * 26., 9.) : 0.;
        l2 *= step(sf, pRev.y);
        float w3 = pSp * 1.25 * clamp((tone - .8) / .2, 0., 1.) * .5;
        float l3 = lineFam(dot(fp, vec2(.866, .5)), pSp * 1.25, w3, dot(fp, vec2(-.5, .866)), 1e4, 5.) * step(sf, pRev.y);
        float ink = max(max(l1, l2 * .9), l3);
        float wash = k * step(sf, pRev.z);
        oCol = vec4(1. - ink, wash, clamp(sf, 0., 1.), 1.);
      } else if (pMode < 2.5) {
        // woodcut: black wood, white cuts along the tube where the light falls; runs of 30–160 px
        float lt = clamp(.08 + .9 * pow(max(dl, 0.), 1.6) + spec * .9 - (vIn > .75 ? .5 : 0.), 0., 1.);
        float w1 = pSp * clamp((lt - .12) / .8, 0., .92);
        float cut = lineFam(across, pSp, w1, along, pSp * 11., 3.) * step(sf, pRev.x);
        if (lt > .93) cut = max(cut, smoothstep(.93, .99, lt));
        oCol = vec4(cut, pPlate * k * step(sf, pRev.z), clamp(sf, 0., 1.), 1.);   // the colour plate follows the dye
      } else {
        // deco: gold as a banded metal gradient across the form; the dyed part carries the one accent colour
        float u = clamp(dot(normalize(vVN.xy), pp) * length(vVN.xy), -1., 1.);
        float b = .5 + .5 * u + .18 * (dl);
        vec3 g0 = vec3(.30, .19, .07), g1 = vec3(.78, .58, .26), g2 = vec3(1., .90, .62);
        vec3 gold = b < .35 ? mix(g0, g1, b / .35) : b < .62 ? mix(g1, g2, (b - .35) / .27) : b < .8 ? mix(g2, g1, (b - .62) / .18) : mix(g1, g0 * 1.4, (b - .8) / .2);
        gold += vec3(1., .95, .8) * spec * .6;
        vec3 acc = cB * (.55 + .7 * clamp(b, 0., 1.)) + spec * .4;
        oCol = vec4(mix(gold, acc, k * max(pPlate, inR)), 1.);           // the one accent: the slide (pPlate on its parts, rangeR on the tube)
      }
      oNrm = vec4(vn * .5 + .5, 1.);
      return;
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
    cutLevel: { value: 1e3 }, sLen: { value: o.sLen ?? 1 }, pPlate: { value: o.pPlate ?? 1 },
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
