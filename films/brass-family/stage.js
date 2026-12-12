// The stage for the family scene: a proscenium stage with its curtains open. A board floor with a curved apron, the
// proscenium frame, the main drapes gathered to the sides at their tiebacks, a swagged border across the top, side walls
// and a pale back curtain. Built in the film's cel material, so it shades and outlines like the instruments.
import * as THREE from 'three';
import { makeMat, SHARED } from './mat.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function pchip(pts) {
  const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
    const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i];
    m[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
  }
  return x => {
    if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
    let i = 0; while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], u = (x - X[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

// the attributes the cel material reads (cut centre, dye coordinate, inner flag), all zero here
function celAttrs(g) {
  const n = g.attributes.position.count;
  g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aIn', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}
// a surface from a function (u, v) → [x, y, z] on an nu × nv grid
function sheet(nu, nv, fn) {
  const pos = [], idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) pos.push(...fn(i / (nu - 1), j / (nv - 1)));
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i; idx.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return celAttrs(g);
}
const box = (x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return celAttrs(g); };

// boards: the cel shading plus thin seams in world space (boards run up- and downstage, butt joints staggered)
function floorMat(col, seam) {
  return new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(col) }, seam: { value: new THREE.Color(seam) }, Ld: SHARED.Ld },
    vertexShader: `out vec3 vW; out vec3 vN; out vec3 vVN;
      void main(){ vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
        vVN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `precision highp float; layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oNrm;
      in vec3 vW; in vec3 vN; in vec3 vVN; uniform vec3 col, seam, Ld;
      float line(float u, float w){ float f = abs(fract(u) - .5); float fw = fwidth(u); return 1. - smoothstep(.5 - w - fw, .5 - w + fw, f); }
      void main(){
        float bw = .16, bx = vW.x / bw, k = floor(bx);
        float lx = 1. - smoothstep(0., fwidth(bx) * 1.2, min(fract(bx), 1. - fract(bx)) - .006);
        float bz = vW.z / 2.4 + fract(k * .37) ;
        float lz = 1. - smoothstep(0., fwidth(bz) * 1.2, min(fract(bz), 1. - fract(bz)) - .0015);
        vec3 c = mix(col, seam, max(lx, lz) * .8);
        float d = dot(normalize(vN), Ld);
        vec3 shade = c * vec3(.80, .80, .86);
        oCol = vec4(mix(shade, c, smoothstep(.02, .30, d)), 1.);
        oNrm = vec4(normalize(vVN) * .5 + .5, 1.);
      }`,
    glslVersion: THREE.GLSL3,
  });
}

export function makeStage(FY) {
  const C = {
    floor: '#E2D6C2', seam: '#C9B99F', apron: '#D6C8B1', frame: '#E9E3D8', drape: '#A2403A', border: '#963A34',
    back: '#E5DED2', wall: '#E2DBCF',
  };
  const g = new THREE.Group();
  const XS = 4.95, ZB = -2.85, ZP = 1.15, TOP = 4.7;            // stage half-width, back, proscenium line, opening height
  const front = x => 1.3 + .45 * (1 - (x / XS) ** 2);            // the apron's curved front edge
  // floor and apron
  g.add(new THREE.Mesh(sheet(97, 9, (u, v) => { const x = XS - 2 * XS * u; return [x, FY, ZB + (front(x) - ZB) * v]; }), floorMat(C.floor, C.seam)));   // x runs right to left so the boards face up
  g.add(new THREE.Mesh(sheet(97, 2, (u, v) => { const x = -XS + 2 * XS * u; return [x, FY - .9 * (1 - v), front(x)]; }), makeMat({ colA: C.apron })));
  // proscenium: two pillars and a header
  for (const s of [-1, 1]) g.add(new THREE.Mesh(s < 0 ? box(-XS - .75, -XS, FY - .9, TOP + .7, ZP, ZP + .4) : box(XS, XS + .75, FY - .9, TOP + .7, ZP, ZP + .4), makeMat({ colA: C.frame })));
  g.add(new THREE.Mesh(box(-XS - .75, XS + .75, TOP, TOP + .7, ZP, ZP + .4), makeMat({ colA: C.frame })));
  // side walls and the back curtain
  for (const s of [-1, 1]) g.add(new THREE.Mesh(sheet(2, 2, (u, v) => [s * XS, FY + (TOP - FY) * v, ZB + (ZP - ZB) * (s > 0 ? u : 1 - u)]), makeMat({ colA: C.wall })));
  g.add(new THREE.Mesh(sheet(161, 3, (u, v) => { const x = -XS + 2 * XS * u; return [x, FY + (TOP - FY) * v, ZB + .05 * Math.sin(x * 2 * Math.PI / .55)]; }), makeMat({ colA: C.back })));
  // main drapes, gathered to the sides: the inner edge sweeps out to the tieback at 1.5 m and falls back to the floor
  const inner = pchip([[0, 3.95], [.6, 4.12], [1.5, 4.38], [2.4, 4.05], [3.4, 3.65], [TOP, 3.3]]);
  const OUT = XS + .1, Z0 = ZP - .2;
  for (const s of [-1, 1]) {
    const geo = sheet(121, 60, (u, v) => {
      const y = FY + (TOP - FY) * v, xi = inner(y - FY), w = OUT - xi;
      const gather = (OUT - 3.3) / w, A = Math.min(.075, .022 * gather) * (1 - .6 * sm(.85, 1, v));
      const ph = u * 10 * 2 * Math.PI;
      return [s * (xi + w * u), y, Z0 - .02 + A * Math.sin(ph) - .04 * u];
    });
    g.add(new THREE.Mesh(geo, makeMat({ colA: C.drape })));
    const ti = inner(1.5);
    g.add(new THREE.Mesh(s < 0 ? box(-OUT, -ti + .02, FY + 1.46, FY + 1.56, Z0 - .13, Z0 + .07) : box(ti - .02, OUT, FY + 1.46, FY + 1.56, Z0 - .13, Z0 + .07), makeMat({ colA: C.frame })));
  }
  // the border: swags between gathering points every 2.5 m, pleated
  g.add(new THREE.Mesh(sheet(241, 14, (u, v) => {
    const x = -OUT + 2 * OUT * u, f = ((x + OUT) / 2.5) % 1, bot = TOP - .5 - .32 * Math.sin(Math.PI * f);
    const y = TOP + (bot - TOP) * v, A = .02 + .02 * v * Math.sin(Math.PI * f);
    return [x, y, ZP - .1 + A * Math.sin(x * 2 * Math.PI / .3) + .04 * v * Math.sin(Math.PI * f)];
  }), makeMat({ colA: C.border })));
  g.visible = false;
  return { group: g, front, XS, ZB, ZP, TOP };
}
