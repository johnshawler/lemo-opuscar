// One Tube, Every Note: the film. window.render(t) draws any moment of the 180 s timeline from nothing (no state is carried
// from frame to frame), so frames can be rendered in any order.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { makeEngine, PAL, clamp, seg, ss, eo, ei, eio, lerp, deg, tag } from './engine.js';
import { MorphTube, sample } from './tube.js';
import * as INS from './instruments.js';
import { makeOverlay } from './overlay.js';
import { BEAT, BAR, DUR, bar, CUES } from './timeline.js';

const W = 1920, H = 1080, Q = new URLSearchParams(location.search);
const eng = makeEngine(W, H, +(Q.get('pr') || 2)), ov = makeOverlay(), { scene } = eng;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ONE = V(1, 1, 1), SEMI = INS.SEMI, LEN = INS.LEN;
const fade = (t, a, b, f = .3) => seg(t, a, a + f) * (1 - seg(t, b - f, b));

// ── the cast ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const cutA = eng.cutSet(), cutMp = eng.cutSet(), cutV = eng.cutSet();
const N = INS.naturalTrumpet(eng, { cut: cutA, cutMp }), SB = INS.sackbut(eng), NH = INS.naturalHorn(eng), SE = INS.serpent(eng), OP = INS.ophicleide(eng);
const TR = INS.trumpet(eng, { cutValve: cutV }), TB = INS.trombone(eng), HN = INS.horn(eng), TU = INS.tuba(eng);
const ALL = [N, SB, NH, SE, OP, TR, TB, HN, TU], NSAMP = 520;
const sampOf = tubes => sample({ segs: tubes.flatMap(t => t.segs), length: tubes.reduce((a, t) => a + t.length, 0), wall: .11 }, NSAMP);
for (const I of ALL) {
  I.root = new THREE.Group(); scene.add(I.root); I.root.add(I.group); I.path = I.path || [I.main];
  I.group.updateMatrixWorld(true);
  const box = new THREE.Box3(); for (const m of I.meshes) if (m.visible) box.expandByObject(m);
  I.ctr = box.getCenter(V()); I.size = box.getSize(V()); I.box = box.clone();
  // the control layer and the fittings: everything that is not the sounding tube. It can shrink away and land again.
  I.ctl = [];
  for (const ch of I.group.children) {
    if (I.path.some(t => t.mesh === ch) || ch === I.hand || (I === NH && (ch === NH.crookF.mesh || ch === NH.crookD.mesh))) continue;
    const inPlace = ch.position.lengthSq() > 1e-9; if (!inPlace && ch.matrixAutoUpdate) ch.updateMatrix();
    I.ctl.push({ o: ch, inPlace, base: ch.matrix.clone(), c: new THREE.Box3().setFromObject(ch).getCenter(V()) });
  }
  I.group.position.copy(I.ctr).negate(); I.root.visible = false; I.samp = sampOf(I.path);
}
NH.sampD = sampOf([NH.crookD, NH.body]);
const TMP = new THREE.Matrix4();
function ctlK(I, k, lift = 0) {
  const key = k + '|' + lift; if (I._ctl === key) return; I._ctl = key;
  for (const q of I.ctl) {
    q.o.visible = k > .004; const s = Math.max(k, 1e-4);
    if (q.inPlace) { q.o.scale.setScalar(s); q.o.position.y = q.y0 ?? (q.y0 = q.o.position.y); q.o.position.y = q.y0 + lift; }
    else { q.o.matrixAutoUpdate = false; q.o.matrix.makeTranslation(q.c.x, q.c.y + lift, q.c.z).scale(V(s, s, s)).multiply(TMP.makeTranslation(-q.c.x, -q.c.y, -q.c.z)).multiply(q.base); q.o.matrixWorldNeedsUpdate = true; }
  }
}
// lips (the energy source) and the standing-wave ribbon belong to the natural trumpet
const lipG = new THREE.SphereGeometry(1, 40, 24); lipG.scale(.6, .46, 1.3);
const lips = [1, -1].map(sg => { const m = eng.mesh(tag(lipG.clone(), 1, 0), {}); N.group.add(m); m.userData.sg = sg; return m; });
const RIBK = 480, ribGeo = new THREE.BufferGeometry();
{ const pos = new Float32Array((RIBK + 1) * 6), nor = new Float32Array((RIBK + 1) * 6), idx = [];
  for (let i = 0; i <= RIBK; i++) { nor[i * 6 + 1] = nor[i * 6 + 4] = 1; if (i < RIBK) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  ribGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ribGeo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); ribGeo.setIndex(idx); tag(ribGeo, 1, 0); }
const rib = eng.mesh(ribGeo, { flat: true }); N.group.add(rib);
function waves(n, amp) {
  rib.visible = amp > .01; if (!rib.visible) return; const pos = ribGeo.attributes.position.array;
  for (let i = 0; i <= RIBK; i++) { const u = i / RIBK, x = lerp(.8, LEN.natural - .6, u), a = amp * 4.3 * Math.abs(Math.sin(n * Math.PI * u)) + .02; pos[i * 6] = pos[i * 6 + 3] = x; pos[i * 6 + 1] = pos[i * 6 + 4] = -.4; pos[i * 6 + 2] = a; pos[i * 6 + 5] = -a; }
  ribGeo.attributes.position.needsUpdate = true;
}
// the tube between two instruments
const morph = new MorphTube(NSAMP, 36), morphMesh = eng.mesh(morph.geo, {}); morphMesh.matrixAutoUpdate = false; scene.add(morphMesh);

// ── state helpers (everything is set again each frame) ──────────────────────────────────────────────────────────────
let FRAME = 0;
function shape(tube, c = 1, fat = 0) { if (tube.c !== c || tube.fat !== fat) { tube.c = c; tube.fat = fat; tube.update(); } tube._f = FRAME; }
function place(I, x = 0, y = 0, z = 0, o = {}) { I.root.visible = o.show !== false; I.root.position.set(x, y, z); I.root.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); I.root.scale.setScalar(o.s || 1); I.root.updateMatrixWorld(true); }
function paintM(m, o) { const u = m.userData.u; u.uFront.value = o.front ?? 1e9; u.uStop.value = o.stop ?? 1e9; u.uGrey.value = o.grey ?? 0; u.uAcc.value = o.acc ?? 0; u.uPulse.value.set(0, 0, 9, 5); u.uPulseR.value.set(-1e9, 1e9); }
function paint(I, o = {}) { for (const m of I.meshes) paintM(m, o); }
function pulse(tube, amp, phase, wl = 9, p0 = -1e9, p1 = 1e9, sharp = 5) { const u = tube.mesh.userData.u; u.uPulse.value.set(amp, phase, wl, sharp); u.uPulseR.value.set(p0, p1); }
const wp = (I, x, y, z) => V(x, y, z).applyMatrix4(I.group.matrixWorld);
const tw = (tube, s) => { const f = tube.frameAt(s); f.p.applyMatrix4(tube.mesh.matrixWorld); return f; };
const P = v => eng.scrV(v);
function pathFrame(path, f, out = new THREE.Matrix4()) {
  let s = f * path.reduce((a, t) => a + t.L, 0);
  for (let i = 0; i < path.length; i++) { const t = path[i]; if (s <= t.L || i === path.length - 1) { t.matrixAt(Math.min(s, t.L), out); return out.premultiply(t.mesh.matrixWorld); } s -= t.L; }
}
const _p1 = V(), _p2 = V(), _s = V(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
// A re-bends into B: u 0…1. A's bends relax while B's grow; the middle of the tube is carried from one pose to the other.
function doMorph(pa, sa, pb, sb, u, o = {}) {
  const e = eio(u), f = o.f ?? .5;
  morph.fat = lerp(o.fatA || 0, o.fatB || 0, e); morph.set(sa, sb, (o.cA ?? 1) * (1 - e), (o.cB ?? 1) * e, e);
  pathFrame(pa, f).decompose(_p1, _q1, _s); pathFrame(pb, f).decompose(_p2, _q2, _s); _p1.lerp(_p2, e); _q1.slerp(_q2, e);
  const fr = morph.frameAt(f * morph.L), Ml = new THREE.Matrix4().makeBasis(fr.t, fr.u, fr.v).setPosition(fr.p);
  morphMesh.matrix.compose(_p1, _q1, ONE).multiply(Ml.invert()); morphMesh.matrixWorldNeedsUpdate = true; morphMesh.visible = true;
  paintM(morphMesh, { grey: o.grey || 0 });
}
const CAMK = ['el', 'az', 'd', 'x', 'y', 'z', 'ox', 'oy'];
function kf(t, keys) {
  const n = keys.length; let a, b, e;
  if (t <= keys[0][0]) a = b = keys[0], e = 0; else if (t >= keys[n - 1][0]) a = b = keys[n - 1], e = 0;
  else { let i = 0; while (t > keys[i + 1][0]) i++; a = keys[i]; b = keys[i + 1]; e = (b[2] || eio)(seg(t, a[0], b[0])); }
  const o = {}; for (const k of CAMK) o[k] = lerp(a[1][k] ?? 0, b[1][k] ?? 0, e); return o;
}
const lin = u => u;
// the distance at which a subject w × h (cm) fills the fractions fw, fh of the frame
const fitD = (w, h, fw = .6, fh = .72) => Math.max(w / (.6268 * fw), h / (.3527 * fh));

// ── contact shadow: the silhouette seen from above, blurred, laid on the ground under the subject ──────────────────
const SH = { on: false, cx: 0, cz: 0, half: 100, y: 0, k: 1 };
const shadow = (cx, cz, half, y, k = 1) => Object.assign(SH, { on: true, cx, cz, half, y, k });
let shadowPass = () => {};
if (eng.renderer) {
  const R = eng.renderer, SZ = 512, rtA = new THREE.WebGLRenderTarget(SZ, SZ), rtB = new THREE.WebGLRenderTarget(SZ, SZ);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000); cam.layers.set(0);
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const blur = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
      void main(){ float a = texture2D(t, vUv).r * .2270; a += (texture2D(t, vUv + d * 1.385).r + texture2D(t, vUv - d * 1.385).r) * .3162; a += (texture2D(t, vUv + d * 3.231).r + texture2D(t, vUv - d * 3.231).r) * .0703; gl_FragColor = vec4(a, a, a, 1.); }`,
  }));
  const gm = new THREE.ShaderMaterial({
    uniforms: { t: { value: rtA.texture }, k: { value: .2 }, col: { value: new THREE.Color('#3B362E') } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float k; uniform vec3 col;
      void main(){ float s = 1. - texture2D(t, vUv).r; vec2 e = smoothstep(0., .08, vUv) * smoothstep(0., .08, 1. - vUv); gl_FragColor = vec4(col, (1. - exp(-2.6 * s)) * k * e.x * e.y); }`,
  });
  const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(pg, gm); ground.layers.set(1); ground.frustumCulled = false; scene.add(ground);
  shadowPass = () => {
    ground.visible = false; if (!SH.on) return;
    cam.left = -SH.half; cam.right = SH.half; cam.top = SH.half; cam.bottom = -SH.half; cam.position.set(SH.cx, SH.y + 2000, SH.cz); cam.up.set(0, 0, -1); cam.lookAt(SH.cx, SH.y, SH.cz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const bg = R.getClearColor(new THREE.Color()), al = R.getClearAlpha();
    scene.overrideMaterial = black; R.setClearColor(0xffffff, 1); R.setRenderTarget(rtA); R.clear(); R.render(scene, cam); scene.overrideMaterial = null;
    const sp = Math.max(1, SH.blur / (2 * SH.half / SZ) / 3.2);              // blur radius in world units → texels
    for (let i = 0; i < 2; i++) { blur.material.uniforms.t.value = rtA.texture; blur.material.uniforms.d.value.set(sp / SZ, 0); R.setRenderTarget(rtB); blur.render(R); blur.material.uniforms.t.value = rtB.texture; blur.material.uniforms.d.value.set(0, sp / SZ); R.setRenderTarget(rtA); blur.render(R); }
    R.setClearColor(bg, al); R.setRenderTarget(null);
    ground.visible = true; ground.position.set(SH.cx, SH.y, SH.cz); ground.scale.set(SH.half * 2, 1, SH.half * 2); gm.uniforms.k.value = .2 * SH.k;
  };
}

// ── note ladders ─────────────────────────────────────────────────────────────────────────────────────────────────────
const NS_ = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], NF_ = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];   // the fonts have no ♯ or ♭
const nn = (m, flat) => (flat ? NF_ : NS_)[m % 12] + (Math.floor(m / 12) - 1);
const LADX = 1640;
function ladder(lo, n, flat, f, o = {}) {
  const pitch = o.pitch || 22, rungs = []; for (let i = 0; i < n; i++) rungs.push({ name: nn(lo + i, flat), st: 0, ...f(i) });
  ov.ladder({ x: LADX, y: 540 - ((n - 1) * pitch + 8) / 2 + (o.dy || 0), rungs, pitch, a: o.a ?? 1, title: 'NOTES', cap: o.cap || 'ONE RUNG = A HALF STEP' });
}

// ── 0:00–0:42.5 · a tube with no valves and no holes ────────────────────────────────────────────────────────────────
function placeN(c, fat) {
  shape(N.main, c, fat); shape(N.mp, 1, fat);
  const b = N.main.geo.boundingBox, sx = N.mp.length;
  const x0 = Math.min(-1.4, b.min.x + sx), x1 = b.max.x + sx, cy = (Math.min(b.min.y, -1.4) + Math.max(b.max.y, 1.4)) / 2, cz = (b.min.z + b.max.z) / 2;
  place(N, N.ctr.x - (x0 + x1) / 2, N.ctr.y - cy, N.ctr.z - cz);
  return N.root.position.y - N.ctr.y + Math.min(b.min.y, -1.4);          // the lowest point, in the world
}
const nPos = s => s < N.mp.length ? tw(N.mp, s) : tw(N.main, s - N.mp.length);
const HARM = [0, 7, 12, 16, 19];                                                  // harmonics 2…6 of the D trumpet, half steps above D3
function seqA(t) {
  const c = t < 15 ? eio(seg(t, 3.3, 6.5)) : 1 - eio(seg(t, 23.0, 24.9)), fat = 6 * ss(seg(t, 23.9, 25.0));
  const low = placeN(c, fat);
  const LN = LEN.natural, u4 = seg(t, bar(8, 2.3), bar(10)), front = t < 13.3 ? -1 : t < bar(8, 2.3) ? lerp(0, 8.72, seg(t, 13.3, 14.3)) : t < bar(10) ? lerp(8.72, LN + 3, lerp(u4, ss(u4), .55)) : 1e9;
  paint(N, { front });
  const run = t > 14.3 && t < 24.4 ? .7 * seg(t, 14.3, 15) * (1 - seg(t, 23.6, 24.4)) : 0;
  pulse(N.mp, run, 9 * t, 2.3, -1e9, 1e9, 4); pulse(N.main, run * .8, 30 * t, 8.5);
  // lips: one cycle on each beat
  const ls = eo(seg(t, 12.75, 13.15)) * (1 - ei(seg(t, 17.45, 17.9))), ph = ((t - bar(6)) / BEAT) % 1, open = Math.pow(Math.max(0, Math.sin(Math.PI * ph)), 1.6);
  for (const m of lips) { m.visible = ls > .01; m.scale.setScalar(Math.max(ls, 1e-3)); m.position.set(-.5 - .04 * open, m.userData.sg * (.47 + .17 * open), 0); paintM(m, {}); }
  // the standing waves, one harmonic to a bar
  let hb = -1, wa = 0;
  if (t >= bar(11) && t < bar(16) + .5) { hb = Math.min(4, Math.floor((t - bar(11)) / BAR)); const u = t - bar(11) - hb * BAR; wa = eo(seg(u, 0, .32)) * (hb < 4 ? 1 - ei(seg(u, 2.25, 2.5)) : 1 - ei(seg(u, 2.5, 2.95))) * (.66 + .34 * Math.cos(2 * Math.PI * u / BEAT)); }
  waves(hb + 2, wa); paintM(rib, {});
  // cuts: the mouthpiece on a wedge; later the whole tube lengthwise
  const M0 = wp(N, 0, 0, 0), wo = eo(seg(t, 13.0, 13.9)) * (1 - eio(seg(t, 17.4, 18.2)));
  if (t < 20) { if (wo > .001) { cutMp.wedge(M0, V(1, 0, 0), V(0, .5, .87), deg(150) * wo); cutMp.hatch(.2); } }
  else if (t > 24.6) { const h = 9 * (1 - eo(seg(t, 24.7, 25.3))) + 9 * eio(seg(t, 41.9, 42.45)); for (const cs of [cutA, cutMp]) { cs.plane(V(0, -1, 0), V(0, M0.y + h, 0)); cs.hatch(.95); } }
  // camera
  const Mw = wp(N, 4.6, 0, 0), bell = nPos(LN - 6).p;
  const cam = kf(t, [
    [0, { el: 5, az: 0, d: 472, y: -8 }], [3.3, { el: 5, az: 0, d: 472, y: -8 }], [6.7, { el: 12, az: 14, d: 300 }],
    [8.6, { el: 14, az: 20, d: 222, ox: -350, oy: 20 }], [12.5, { el: 16, az: 38, d: 214, ox: -350, oy: 20 }, lin],
    [14.0, { el: 17, az: -32, d: 31, x: Mw.x, y: Mw.y, z: Mw.z, ox: -250, oy: 10 }], [17.5, { el: 16, az: -24, d: 28.5, x: Mw.x, y: Mw.y, z: Mw.z, ox: -250, oy: 10 }, lin],
    [19.3, { el: 13, az: -6, d: 128, x: Mw.x + 20, y: Mw.y - 3, z: Mw.z, ox: -60 }], [22.5, { el: 11, az: 28, d: 168, x: bell.x - 14, y: bell.y - 2, z: bell.z }, lin], [23.0, { el: 11, az: 29, d: 170, x: bell.x - 14, y: bell.y - 2, z: bell.z }, lin],
    [25.0, { el: 89.9, az: 0, d: 476, ox: 190, oy: 70 }], [42.5, { el: 89.9, az: 0, d: 476, ox: 190, oy: 70 }],
  ]);
  if (t > 17.5 && t < 22.5) { const tr = nPos(clamp(front - 7, 4, LN - 6)).p, w = .6 * ss(seg(t, 17.5, 18.5)) * (1 - ss(seg(t, 21.5, 22.5))); cam.x = lerp(cam.x, tr.x, w); cam.y = lerp(cam.y, tr.y, w); cam.z = lerp(cam.z, tr.z, w); }
  eng.setCam(cam);
  const gy = low - 4;
  shadow(0, 0, t < 7 || t > 23 ? 150 : 62, t > 23 ? lerp(gy, -16, seg(t, 23, 25)) : gy, 1); SH.blur = t > 24 ? 7 : t < 7 ? 1.6 : 2.2;

  // text
  ov.fig('FIG. 1 · NATURAL TRUMPET IN D · c. 1700', fade(t, .4, 12.3));
  ov.fig('FIG. 2 · MOUTHPIECE, CUT OPEN · SLOWED ×138', fade(t, 12.9, 17.5));
  ov.fig('FIG. 3 · THE AIR COLUMN', fade(t, 18.1, 24.6));
  ov.fig('FIG. 4 · STANDING WAVES, SIMPLIFIED · TUBE DRAWN THICKER', fade(t, 25.2, 42.3));
  { const a = fade(t, .8, 3.9, .35), y = wp(N, 0, -15, 0).y, x0 = wp(N, 0, 0, 0).x, A = P(V(x0, y, 0)), B = P(V(x0 + LN, y, 0)), g = eo(seg(t, .8, 1.9));
    if (a > 0 && A && B) {
      const xe = lerp(A[0], B[0], g); ov.seg('sb', A[0], A[1], xe, A[1], a, { w: 1.6 });
      for (let i = 0; i <= 4; i++) { const xx = lerp(A[0], B[0], i * 50 / LN); if (xx <= xe + 1) ov.seg('sb' + i, xx, A[1] - 7, xx, A[1] + 7, a, { w: 1.6 }); }
      ov.seg('sbe', B[0], A[1] - 7, B[0], A[1] + 7, a * seg(g, .98, 1), { w: 1.6 });
      ov.tag('sbt', '2.1 m OF TUBE', (A[0] + B[0]) / 2, A[1] + 22, a * seg(t, .9, 1.3), { cls: 'big', center: true }); ov.tag('sbz', '0', A[0], A[1] + 22, a, { center: true }); } }
  ov.head('title', 'One Tube,\nEvery Note', 112, 388, fade(t, 7.9, 12.35, .45));
  ov.head2('title2', 'THE BRASS FAMILY, AND HOW IT GOT ITS NOTES', 116, 548, fade(t, 8.1, 12.35, .3));
  if (t > 13 && t < 17.8) ov.label('lips', P(wp(N, -.7, 1.2, .9)), [560, 330], 'Lips', 'buzzing in the mouthpiece cup', 'energy', seg(t, 13.3, 13.9), { a: 1 - seg(t, 17.25, 17.5), right: true });
  if (t > 19 && t < 23.2) ov.label('tube', P(nPos(clamp(front - 16, 10, LN - 30)).p), [1290, 250], 'Tube', 'the air inside it rings', 'trans', seg(t, 19.2, 19.9), { a: 1 - seg(t, 22.7, 23.0) });
  if (t > 24.9) {
    const la = fade(t, 25.0, 42.3, .4);
    ladder(50, 20, false, i => { const k = HARM.indexOf(i); if (k >= 0) { const t0 = bar(11 + k); return { st: 1, k: seg(t, t0, t0 + .3), hot: fade(t, t0, t0 + BAR, .12) * (t < bar(16) ? 1 : 0) }; }
      const j = [...Array(i)].filter((_, q) => !HARM.includes(q)).length; return { st: 0, hot: t > 38.1 + j * .11 ? 1 : 0 }; }, { a: la });
    if (hb >= 0 && t < bar(16)) ov.tag('harm', 'HARMONIC ' + (hb + 2), 116, 640, fade(t, bar(11 + hb) + .02, bar(12 + hb) - .02, .12), { cls: 'big' });
    ov.num('miss', '15 of 20', 108, 610, fade(t, 38.4, 42.3, .35), 'HALF STEPS THIS TUBE CANNOT SOUND');
  }
}

// ── 0:42.5–0:57.5 · the slide ────────────────────────────────────────────────────────────────────────────────────────
const SLT = n => bar(20) + (n - 2) * 2 * BEAT;                                   // position n (2…7) is reached on this beat
function slidePos(t) { let p = 1; for (let n = 2; n <= 7; n++) p += eio(seg(t, SLT(n) - .5, SLT(n))); return p - 6 * eio(seg(t, 56.3, 57.3)); }
function seqB(t) {
  const u = seg(t, bar(18), bar(19)), pos = slidePos(t), x = SB.xOf(pos);
  if (SB.x !== x) SB.setSlide(x); SB.main._f = FRAME;
  place(SB, -24, 0, 0, { show: u >= 1 });
  if (u < 1) { placeN(0, 6); N.root.visible = false; doMorph(N.path, N.samp, SB.path, SB.samp, u, { cA: 0, fatA: 6 }); }
  const moving = t > SLT(2) - .6 && t < 56.3;
  paint(SB, { acc: eio(seg(t, SLT(2) - 1.1, SLT(2) - .6)) * (1 - seg(t, 56.2, 56.8)) }); pulse(SB.main, .5, 30 * t, 9);
  const bow = tw(SB.main, SB.slideS[0] + 71.7 + x).p;
  eng.setCam(kf(t, [[bar(18), { el: 89.9, az: 0, d: 476, ox: 190, oy: 70 }], [bar(19), { el: 9, az: -6, d: 318, x: -8, y: -4, ox: 170, oy: 10 }], [SLT(2) - .5, { el: 9, az: -8, d: 322, x: -6, y: -4, ox: 170, oy: 10 }, lin], [SLT(7), { el: 9, az: -12, d: 372, x: 12, y: -4, ox: 170, oy: 10 }, lin], [57.5, { el: 9, az: -14, d: 372, x: 12, y: -4, ox: 170, oy: 10 }, lin]]));
  shadow(10, 0, 130, lerp(-16, wp(SB, 0, SB.box.min.y, 0).y - 5, u), 1); SH.blur = lerp(7, 2.6, u);
  ov.fig('FIG. 5 · SACKBUT, THE EARLY TROMBONE · c. 1450', fade(t, 45.2, 57.3));
  if (t > 45.2) {
    const pb = P(bow), n = Math.round(pos), dL = 2 * x;
    ov.label('slide', pb, [pb[0] - 40, pb[1] + 150], 'Slide', 'longer tube, lower note', moving ? 'accent' : 'control', seg(t, 45.6, 46.3), { a: 1 - seg(t, 56.9, 57.2), right: true });
    const ta = fade(t, SLT(2) - .7, 56.9, .25);
    ov.tag('pos', 'POSITION ' + n, pb[0] - 66, pb[1] + 232, ta, { cls: 'big', right: true, pass: n < 7 });
    ov.tag('len', 'TUBE ' + ((LEN.sackbut + dL) / 100).toFixed(2) + ' m · ' + (n - 1) + ' HALF STEP' + (n === 2 ? '' : 'S') + ' LOWER', pb[0] - 66, pb[1] + 262, ta, { right: true, pass: true });
  }
  // E2 … F4: the tube's own notes, and the ones the slide adds under each
  const OWN = [6, 13, 18, 22, 25], la = fade(t, bar(18) + .2, 57.3, .4);
  ladder(40, 26, true, i => { if (OWN.includes(i)) return { st: 1, k: seg(t, bar(19) - .5 + OWN.indexOf(i) * .1, bar(19) + OWN.indexOf(i) * .1) };
    const d = Math.min(...OWN.filter(o => o > i).map(o => o - i)); return d <= 6 ? { st: 2, k: seg(t, SLT(d + 1) - .12, SLT(d + 1) + .12), hot: fade(t, SLT(d + 1) - .1, SLT(d + 1) + .6, .1) } : { st: 0 }; }, { a: la, pitch: 21 });
}

// ── 0:57.5–1:10 · crooks ─────────────────────────────────────────────────────────────────────────────────────────────
const PARK = V(66, 23, 0);                                                         // where the crook that was taken out is put down
function crookAt(tube, off) { tube.mesh.matrix.makeTranslation(off.x, off.y, off.z).multiply(tube.base); tube.mesh.matrixWorldNeedsUpdate = true; }
function seqC(t) {
  const u = seg(t, bar(24), bar(25));
  const out = eio(seg(t, bar(25), bar(25) + 1.1)), park = eio(seg(t, bar(25) + .9, bar(25) + 2.1)), inn = eo(seg(t, bar(26, 3) - 1.15, bar(26, 3)));
  crookAt(NH.crookF, V(PARK.x * park, PARK.y * park, 20 * out + (PARK.z - 20) * park)); crookAt(NH.crookD, V(-52 * (1 - inn), 30 * (1 - inn), 30 * (1 - inn)));
  NH.crookF.mesh.visible = true; NH.crookD.mesh.visible = t > bar(26, 3) - 1.15;
  place(NH, -8, 0, 0, { show: u >= 1 });
  if (u < 1) { if (SB.x !== 0) SB.setSlide(0); place(SB, -24, 0, 0, { show: false }); doMorph(SB.path, SB.samp, [NH.crookF, NH.body], NH.samp, u); }
  paint(NH, {}); paintM(NH.crookF.mesh, { acc: out * (1 - park), grey: park }); paintM(NH.crookD.mesh, { acc: 1 - seg(t, bar(26, 3), bar(26, 3) + .5) });
  const sounding = t < bar(25) ? 1 : t > bar(26, 3) ? seg(t, bar(26, 3), bar(26, 3) + .2) : 0;
  pulse(NH.body, .5 * sounding, 30 * t, 9); pulse(NH.crookF, .5 * (t < bar(25) ? 1 : 0), 30 * t, 9); pulse(NH.crookD, .5 * sounding, 30 * t, 9);
  eng.setCam(kf(t, [[bar(24), { el: 9, az: -14, d: 372, x: 12, y: -4, ox: 170, oy: 10 }], [bar(25), { el: 13, az: -26, d: 300, x: -6, y: 0, ox: 170, oy: 0 }], [bar(29), { el: 14, az: -4, d: 292, x: -6, y: 0, ox: 170, oy: 0 }, lin]]));
  shadow(0, 0, 110, wp(NH, 0, NH.box.min.y, 0).y - 5, 1); SH.blur = 2.8;
  ov.fig('FIG. 6 · NATURAL HORN WITH CROOKS · c. 1700', fade(t, bar(25) + .1, 69.8));
  const cF = tw(NH.crookF, NH.crookF.L * .45).p, cD = tw(NH.crookD, NH.crookD.L * .5).p;
  if (t > bar(25) - .6 && t < bar(26, 3) + .1) { const q = P(cF); ov.label('crF', q, [q[0] - 90, Math.max(q[1] - 150, 150)], 'Crook in F', '3.7 m of tube', out > .02 && park < .5 ? 'accent' : 'control', seg(t, bar(25) - .5, bar(25) + .1), { a: 1 - seg(t, bar(26, 3) - .2, bar(26, 3) + .1), right: true, sec: park > .6 }); }
  if (t > bar(26, 3)) { const q = P(cD); ov.label('crD', q, [q[0] - 90, q[1] - 170], 'Crook in D', '4.4 m of tube', 'control', seg(t, bar(26, 3) + .05, bar(26, 3) + .65), { a: 1 - seg(t, 69.5, 69.8), right: true }); }
  // D3 … C5: harmonics 4…12 of the F horn, then the same ladder three half steps lower
  const OWN = [3, 7, 10, 13, 15, 17, 19, 22], sh = eio(seg(t, bar(27), bar(27) + .9)), la = fade(t, bar(24) + .2, 69.8, .4);
  const ySh = 3 * sh, pitch = 22, n = 23, rungs = [];
  for (let i = 0; i < n; i++) rungs.push({ name: '', st: 0 });
  ov.ladder({ x: LADX, y: 540 - ((n - 1) * pitch + 8) / 2, rungs, pitch, a: la, title: 'NOTES', cap: 'ONE RUNG = A HALF STEP' });
  OWN.forEach((i, k) => { const yy = 540 - ((n - 1) * pitch + 8) / 2 + (n - 1 - i + ySh) * pitch, g = eo(seg(t, bar(25) - .6 + k * .06, bar(25) - .3 + k * .06));
    ov.seg('hr' + k, LADX, yy + 4, LADX + 64 * (.25 + .75 * g), yy + 4, la * seg(g, 0, .2), { color: PAL.trans, w: 8 });
    ov.tag('hn' + k, nn(50 + i - (sh > .5 ? 3 : 0), sh <= .5), LADX - 26, yy - 5, la * g * (1 - fade(t, bar(27) - .1, bar(27) + 1.0, .1)), { right: true, pass: true, cls: 'nt' }); });
  ov.tag('gaps', 'NEW KEY · SAME GAPS', LADX - 14, 540 + ((n - 1) * pitch + 8) / 2 + 52, fade(t, bar(27) + .9, 69.8), { cls: 'ink' });
}

// ── 1:10–1:32.5 · finger holes and keys ──────────────────────────────────────────────────────────────────────────────
const D2 = .94 * fitD(64 + (SE.size.x + OP.size.x) / 2, Math.max(SE.size.y, OP.size.y), .56, .74);
const SEY = -(OP.size.y - SE.size.y) / 2;                                         // the serpent stands on the ophicleide's ground
const CAM2 = d => ({ el: 11, az: 4, d, x: 2, y: 0, z: 0, ox: 150, oy: 30 });
const HOT = i => bar(30, 2) + i * BEAT;                                           // the i-th hole to open (0…5), from the bell end
function seqD(t) {
  const u = seg(t, bar(29), bar(30) - .1), rise = eo(seg(t, bar(33), bar(33) + 1.6)), grey = eio(seg(t, bar(36), bar(36) + .9));
  const two = eio(seg(t, bar(33) - .4, bar(33) + 1.4)); place(SE, -30 * two, SEY * two, 0, { show: u >= 1 });
  if (u < 1) { crookAt(NH.crookF, PARK); crookAt(NH.crookD, V()); place(NH, -8, 0, 0, { show: false }); doMorph([NH.crookD, NH.body], NH.sampD, SE.path, SE.samp, u); }
  let stop = 1e9, open = 0;
  for (let i = 0; i < 6; i++) { const h = 5 - i, k = eo(seg(t, HOT(i) - .2, HOT(i))) * (1 - eio(seg(t, bar(36), bar(36) + .6))); SE.openHole(h, k); if (t >= HOT(i) - .05 && t < bar(36)) { stop = SE.holeS[h] + 1; open = i + 1; } }
  ctlK(SE, eo(seg(t, bar(30) - .25, bar(30) + .15)));
  paint(SE, { stop, grey }); pulse(SE.main, .5 * (1 - grey), 30 * t, 9, -1e9, stop);
  for (let i = 0; i < 6; i++) paintM(SE.holes[5 - i], { acc: fade(t, HOT(i) - .2, HOT(i) + .5, .15), grey });
  place(OP, 34, lerp(-175, 0, rise), 0, { show: t > bar(33) - .01 });
  const kt = t - bar(34);
  for (let i = 0; i < 9; i++) OP.openHole(8 - i, fade(kt, i * .16, i * .16 + .7, .16));
  paint(OP, { grey }); for (let i = 0; i < 9; i++) paintM(OP.holes[8 - i], { acc: fade(kt, i * .16, i * .16 + .7, .16), grey });
  pulse(OP.main, .5 * (1 - grey) * rise, 30 * t, 9);
  const d1 = .84 * fitD(SE.size.x, SE.size.y, .5, .74), d2 = D2;
  eng.setCam(kf(t, [[bar(29), { el: 14, az: -4, d: 292, x: -6, y: 0, ox: 170, oy: 0 }], [bar(30), { el: 24, az: 16, d: d1 * 1.04, x: 0, y: 0, ox: 150, oy: 30 }], [bar(33) - .4, { el: 14, az: 6, d: d1, x: 0, y: 0, ox: 150, oy: 30 }, lin], [bar(33) + 1.6, CAM2(d2)], [bar(38), { ...CAM2(d2), az: -2 }, lin]]));
  shadow(0, 0, 130, lerp(-SE.size.y / 2, -OP.size.y / 2, two) - 5, 1); SH.blur = 3;
  ov.fig('FIG. 7 · SERPENT · C. 1590 · FINGERING SIMPLIFIED', fade(t, bar(30), bar(33) - .2));
  ov.fig('FIG. 7 · SERPENT, C. 1590 · OPHICLEIDE, 1817', fade(t, bar(33) + .2, 92.3));
  if (t > bar(30) && t < bar(33)) { const h = SE.holes[open ? 6 - open : 5], q = P(h.getWorldPosition(V())); ov.label('holes', q, [560, 400], 'Finger holes', 'an open hole ends the tube early', 'control', seg(t, bar(30) + .3, bar(30) + 1.0), { a: 1 - seg(t, bar(33) - .5, bar(33) - .2), right: true }); }
  if (t > bar(33) + 1.2) {
    const a = 1 - seg(t, 92.0, 92.3), q1 = P(tw(SE.main, SE.main.L * .93).p), q2 = P(wp(OP, OP.box.max.x - 3, OP.box.min.y + 40, 0));
    ov.label('ser', q1, [q1[0] - 110, q1[1] - 30], 'Serpent', 'c. 1590', 'neutral', seg(t, bar(33) + 1.3, bar(33) + 1.9), { a, right: true, sec: true });
    ov.label('oph', q2, [q2[0] + 90, q2[1] + 60], 'Ophicleide', 'the same idea, with keys', grey > .5 ? 'neutral' : 'control', seg(t, bar(33) + 1.7, bar(33) + 2.4), { a, sec: grey > .5 });
  }
  // C3 … C4
  const la = fade(t, bar(29) + .2, 92.3, .4);
  ladder(48, 13, false, i => { if ([0, 7, 12].includes(i)) return { st: 1, k: seg(t, bar(30) - .5, bar(30)) }; const k = i < 7 ? i : i - 7; return k <= 6 && (i < 7 || k <= 4) ? { st: 3, k: seg(t, HOT(k - 1) - .1, HOT(k - 1) + .15), hot: fade(t, HOT(k - 1) - .1, HOT(k - 1) + .5, .1) } : { st: 0 }; }, { a: la, pitch: 26 });
  ov.tag('weak', 'EVERY NOTE · UNEVEN TONE', LADX - 14, 540 + (12 * 26 + 8) / 2 + 52, fade(t, bar(36) + .4, 92.3), { cls: 'ink' });
}

// ── 1:32.5–2:00 · the valve ──────────────────────────────────────────────────────────────────────────────────────────
const COMBO = [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]];   // 0…6 half steps lower
const CT = k => bar(46) + k * BEAT, TUNE = [[0, 0, 0], [1, 0, 1], [1, 1, 0], [1, 0, 0], [0, 0, 0]], TT = j => bar(48) + j * BEAT / 2;
function valveState(t) {
  const v = [0, 0, 0];
  if (t < bar(45)) { v[1] = eio(seg(t, bar(41) + .6, bar(42))) * (1 - eio(seg(t, 108.6, 109.2))); return v; }
  let prev = [0, 0, 0], cur = [0, 0, 0], e = 0;
  for (let k = 0; k < 7; k++) if (t >= CT(k) - .12) { prev = k ? COMBO[k - 1] : [0, 0, 0]; cur = COMBO[k]; e = seg(t, CT(k) - .12, CT(k)); }
  if (t >= bar(47, 4) - .12) { prev = COMBO[6]; cur = [0, 0, 0]; e = seg(t, bar(47, 4) - .12, bar(47, 4)); }
  for (let j = 0; j < 5; j++) if (t >= TT(j) - .1) { prev = j ? TUNE[j - 1] : [0, 0, 0]; cur = TUNE[j]; e = seg(t, TT(j) - .1, TT(j)); }
  for (let i = 0; i < 3; i++) v[i] = lerp(prev[i], cur[i], eio(e)); return v;
}
function seqE(t) {
  const u = seg(t, bar(38), bar(39)), land = eo(seg(t, bar(39) - .55, bar(39)));
  place(TR, 0, 0, 0, { show: u >= 1 }); const off = eio(seg(t, bar(49) - .5, bar(49) - .05)); ctlK(TR, t < bar(39) - .55 ? 0 : (.3 + .7 * land) * (1 - off), 14 * (1 - land) + 10 * off);
  if (u < 1) { place(SE, -30, SEY, 0, { show: false }); for (let i = 0; i < 6; i++) SE.openHole(i, 0); doMorph(SE.path, SE.samp, TR.path, TR.samp, u, { grey: 1 - eio(seg(t, bar(38) + .9, bar(38) + 2.0)) }); place(OP, 34, -175 * ei(seg(t, bar(38), bar(38) + 1.1)), 0, { show: t < bar(38) + 1.1 }); paint(OP, { grey: 1 }); }
  const v = valveState(t); for (let n = 1; n <= 3; n++) TR.press(n, v[n - 1]);
  paint(TR, {}); pulse(TR.main, .55, 30 * t, 9);
  for (let n = 1; n <= 3; n++) { const lp = TR.loops[n], on = v[n - 1] > .97, prog = t < bar(45) ? seg(t, bar(42), bar(42) + 1.0) : 1; paintM(lp.mesh, { acc: t < bar(45) && n === 2 ? v[1] : 0 }); pulse(lp, on ? .6 : 0, 30 * t, 9, -1e9, lp.sOff + lp.dL * prog + 1); for (const m of TR.valves[n].parts) paintM(m, { acc: t < bar(45) ? (n === 2 ? seg(t, bar(41), bar(41) + .5) : 0) : v[n - 1] }); }
  const vc = wp(TR, 0, 1.6, .5), cl = eo(seg(t, 98.4, 99.5)) * (1 - eio(seg(t, 109.0, 109.9)));
  if (cl > .001) { cutV.wedge(wp(TR, 0, 0, 0), V(0, 1, 0), V(.42, 0, .9), deg(150) * cl); cutV.hatch(.17); }
  const wide = { el: 15, az: 22, d: 152, ox: 0, oy: 0 }, close = { el: 13, az: 27, d: 31, x: vc.x - .4, y: vc.y - 1.5, z: vc.z, ox: -230, oy: 0 }, cmp = { el: 15, az: 24, d: 150, x: 0, y: 0, z: 0, ox: -250, oy: -30 };
  eng.setCam(kf(t, [[bar(38), { ...CAM2(D2), az: -2 }], [bar(39), wide], [bar(40), { ...wide, az: 25, d: 146 }, lin], [bar(40) + 2.1, close], [103.6, { ...close, az: 31 }, lin], [104.9, cmp], [109.0, { ...cmp, az: 21 }, lin], [bar(45) + .4, { el: 14, az: 18, d: 172, ox: 170, oy: 0 }], [bar(49), { el: 14, az: 12, d: 168, ox: 170, oy: 0 }, lin]]));
  shadow(0, 0, 70, wp(TR, 0, TR.box.min.y, 0).y - 5, 1); SH.blur = 2.2;
  ov.fig('FIG. 8 · THE VALVE · 1818', fade(t, bar(39) + .1, 99.4));
  ov.fig('FIG. 9 · PISTON VALVE, CUT OPEN · SLOW MOTION · PORTS SIMPLIFIED', fade(t, 99.7, 109.8));
  ov.fig('FIG. 10 · THREE VALVES, SEVEN LENGTHS', fade(t, bar(45) + .3, 119.7));
  if (t > bar(39) && t < 99.2) { const q = P(wp(TR, 0, 8.9, 0)); ov.label('valve', q, [q[0] + 120, q[1] - 150], 'Valve', 'Prussia, 1818', 'control', seg(t, bar(39) + .1, bar(39) + .7), { a: 1 - seg(t, 98.7, 99.0) }); }
  if (t > 99.5 && t < 104.2) { const q = P(wp(TR, -.45, -.68 - 1.2 * v[1], .72)); ov.label('piston', q, [770, 772], 'Piston', 'lines its ports up with the loop', 'accent', seg(t, 99.6, 100.2), { a: 1 - seg(t, 103.6, 103.9), right: true }); }
  if (t > 104 && t < 110) {
    const a = fade(t, 104.9, 109.5, .35), q1 = P(tw(TR.loops[2], TR.loops[2].L * .5).p), q2 = P(wp(TR, 9, 6.2, -1.9));
    ov.num('six', '+5.9 %', 108, 330, a, 'LOOP 8.8 cm ÷ TUBE 148 cm');
    ov.label('loop', q1, [q1[0] + 150, q1[1] + 150], 'Loop', '8.8 cm', 'accent', seg(t, 105.0, 105.6), { a, sec: true });
    ov.label('main', q2, [q2[0] + 70, q2[1] - 150], 'Main tube', '148 cm', 'trans', seg(t, 105.2, 105.8), { a, sec: true });
  }
  if (t > bar(45)) {
    // E3 … B♭4
    const OWN = [6, 13, 18], la = fade(t, bar(45) + .3, 119.7, .4), hotN = [6, 8, 10, 11, 13];
    ladder(52, 19, true, i => { const tn = hotN.indexOf(i), th = tn >= 0 ? fade(t, TT(tn), tn < 4 ? TT(tn + 1) : TT(tn) + 1.2, .05) : 0;
      if (OWN.includes(i)) return { st: 1, k: seg(t, bar(45) + .5, bar(45) + .9), hot: Math.max(th, fade(t, CT(0) - .05, CT(1) - .05, .05)) };
      const d = Math.min(...OWN.filter(o => o > i).map(o => o - i)); return { st: 2, k: seg(t, CT(d) - .1, CT(d) + .12), hot: Math.max(th, fade(t, CT(d) - .05, d < 6 ? CT(d + 1) - .05 : CT(d) + .6, .05)) }; }, { a: la, pitch: 24 });
    let k = -1; for (let i = 0; i < 7; i++) if (t >= CT(i) - .05) k = i;
    if (k >= 0 && t < bar(47, 4)) { const c = COMBO[k].map((on, i) => on ? i + 1 : 0).filter(Boolean); ov.tag('combo', (c.length > 1 ? 'VALVES ' + c.join(' + ') : c.length ? 'VALVE ' + c[0] : 'NO VALVE') + ' · ' + k + ' HALF STEP' + (k === 1 ? '' : 'S') + ' LOWER', 116, 250, 1, { cls: 'big', pass: true }); }
    ov.tag('seven', 'SEVEN LENGTHS · EVERY NOTE', 116, 250, seg(t, bar(47, 4), bar(47, 4) + .15), { cls: 'big' });
  }
}

// ── 2:00–2:10 · the rotary valve ─────────────────────────────────────────────────────────────────────────────────────
function seqF(t) {
  // the trumpet re-bends into the horn; at the end the horn re-bends into the trumpet that opens the line-up
  const u = seg(t, 120, 121.3), land = eo(seg(t, 121.2, 121.65)), u2 = seg(t, 128.9, 130), e2 = eio(u2);
  place(HN, 0, 0, 0, { show: u >= 1 && u2 <= 0 });
  ctlK(HN, t < 121.2 ? 0 : (.3 + .7 * land) * (1 - eio(seg(t, 128.45, 128.9))), 14 * (1 - land)); paint(HN, {});
  if (u < 1) { place(TR, 0, 0, 0, { show: false }); doMorph(TR.path, TR.samp, HN.path, HN.samp, u); }
  if (u2 > 0) { place(TR, LX[0], TR.size.y / 2, 0, { show: false }); doMorph(HN.path, HN.samp, TR.path, TR.samp, u2); }
  const v2 = HN.valves[2], lift = eo(seg(t, 122.3, 123.0)), away = eio(seg(t, 122.8, 123.6)) * (1 - eio(seg(t, 127.6, 128.3)));
  const q = eio(seg(t, 123.9, bar(50, 4))) - eio(seg(t, 125.2, bar(51, 2))) + eio(seg(t, 126.45, bar(51, 4))) - eio(seg(t, 127.2, 127.6));
  for (let n = 1; n <= 3; n++) { HN.valves[n].set(n === 2 ? q : 0); HN.valves[n].lid.position.set(0, 0, 0); }
  v2.lid.position.set(0, 13 * away, 3.4 * lift * (1 - eio(seg(t, 128.1, 128.45))));
  paintM(v2.rotor, { acc: seg(t, 123.2, 123.6) * (1 - seg(t, 127.6, 128.0)) });
  pulse(HN.main, .55, 30 * t, 9); pulse(HN.loops[2], q > .97 ? .6 : 0, 30 * t, 9);
  const c = v2.g.getWorldPosition(V()), close = { el: 5, az: 2, d: 50, x: c.x, y: c.y, z: c.z, ox: -110, oy: 0 };
  eng.setCam(kf(t, [[120, { el: 14, az: 12, d: 168, ox: 170, oy: 0 }], [121.3, { el: 9, az: 4, d: 270, y: -3, ox: 0, oy: 0 }], [122.7, close], [127.6, { ...close, el: 7, az: -4, d: 46 }, lin],
    [128.9, { el: 8, az: -10, d: 250, ox: 0, oy: 0 }], [130, { el: 7, az: -10, d: 190, x: LX[0] - 4, y: 9, ox: 0 }]]));
  const gH = -HN.size.y / 2 - 5, gy = u < 1 ? lerp(-TR.size.y / 2 - 5, gH, eio(u)) : lerp(gH, -5, e2);
  shadow(LX[0] * e2, 0, lerp(80, 110, e2), gy, 1); SH.blur = lerp(2.6, 4, e2);
  if (t < 120.5) ov.tag('seven', 'SEVEN LENGTHS · EVERY NOTE', 116, 250, 1 - seg(t, 120.2, 120.45), { cls: 'big' });   // held over the re-bend
  ov.fig('FIG. 11 · ROTARY VALVE, LID OFF · SIMPLIFIED', fade(t, 122.8, 128.2));
  if (t > 123.4 && t < 128.4) { const p = P(V(c.x + .9, c.y + .2, c.z + 1)), far = tw(HN.loops[2], HN.loops[2].L * .5).p, m = P(V().lerpVectors(c, far, .6)); ov.label('rot', p, [m[0] - 152, m[1] - 4], 'Rotary valve', 'Vienna, 1835 · a quarter turn', 'accent', seg(t, 123.5, 124.1), { a: 1 - seg(t, 127.9, 128.2) }); }
}

// ── 2:10–3:00 · one idea at four sizes ───────────────────────────────────────────────────────────────────────────────
const FAM = [TR, TB, HN, TU], FNAME = ['Trumpet', 'Trombone', 'Horn', 'Tuba'], FLEN = [LEN.trumpet, LEN.trombone, LEN.hornF, LEN.tuba];
const GAP = 30, ROWW = FAM.reduce((a, I) => a + I.size.x, 0) + GAP * 3, LX = []; { let x = -ROWW / 2; for (const I of FAM) { LX.push(x + I.size.x / 2); x += I.size.x + GAP; } }
const ROWY = [196, 136, 76, 16], X0 = -286, FATC = 9, UD = 1.7, UT = i => bar(60) + i * 2 * BEAT;      // the chart: row heights, left edge, when each unrolls
const FX = [-159, -46, 63, 196], OLD = [N, SB, NH, SE, OP], OX = [-159, -46, 66, 136, 322], BZ = -170;   // the last picture: each ancestor behind its descendant
function seqG(t) {
  const chartCam = { el: 3, az: 0, d: 1240, x: -6, y: 104, z: 0, ox: 0, oy: -30 };
  const roll = i => eio(seg(t, bar(66) + (3 - i) * .3, bar(66) + (3 - i) * .3 + 1.5));          // the largest first                 // back from the chart to the section
  const backK = eio(seg(t, bar(67) - .2, bar(67) + .7));
  FAM.forEach((I, i) => {
    const un = eio(seg(t, UT(i), UT(i) + UD)) * (1 - roll(i)), fat = FATC * ss(seg(t, UT(i) + .4, UT(i) + UD)) * (1 - roll(i));
    for (const tb of I.path) shape(tb, 1 - un, fat);
    const st = I.main.tt.start.elements, sp = V(st[12], st[13], st[14]);              // where the tube starts, in the instrument's own frame
    const home = V(t < bar(62) ? LX[i] : FX[i], I.size.y / 2, 0), row = V(X0, ROWY[i], 0).sub(sp).add(I.ctr);
    home.lerp(row, un); place(I, home.x, home.y, home.z);
    const ld = i === 0 ? eo(seg(t, 130, 130.45)) : 1;                               // the trumpet has just re-bent out of the horn: its valves land
    ctlK(I, t < 131 ? .3 + .7 * ld : t < bar(66) ? 1 - eio(seg(t, bar(58) + .1, bar(58) + 1.3)) : backK, t < 131 ? 14 * (1 - ld) : 0); if (I.hand) I.hand.visible = (t < bar(66) ? t < bar(58) + .7 : backK > .5);
    paint(I, {}); const snd = t < bar(58) ? .35 + .4 * fade(t, bar(54 + i) - BEAT, bar(54 + i) + 1.6, .25) : .4; pulse(I.main, snd, 30 * t, 9 + 3 * i);
    if (I.loops) for (const lp of I.loops) if (lp) pulse(lp, 0, 0);
    if (I.valves) for (const v of I.valves) if (v) { v.set(0); if (v.lid) v.lid.position.set(0, 0, 0); }
  });
  // the ancestors take their places behind
  OLD.forEach((I, i) => { const k = eo(seg(t, bar(67) + i * .22, bar(67) + 1.5 + i * .22)); if (I === NH) { crookAt(NH.crookF, V()); crookAt(NH.crookD, V()); NH.crookD.mesh.visible = false; }
    if (I === SB && SB.x !== 0) SB.setSlide(0); if (I.holes) for (let h = 0; h < I.holes.length; h++) I.openHole(h, 0);
    if (I === N) { shape(N.main, 1, 0); shape(N.mp, 1, 0); for (const m of lips) m.visible = false; rib.visible = false; }
    place(I, OX[i] + 640 * (1 - k), I.size.y / 2 + (I.size.y < 30 ? 10 : 2), BZ, { show: t > bar(67) }); paint(I, { grey: 1 }); });
  const c0 = LX[0], c1 = (LX[0] + LX[1]) / 2, c2 = (LX[0] + LX[2]) / 2 + 20;
  eng.setCam(kf(t, [[130, { el: 7, az: -10, d: 190, x: c0 - 4, y: 9, ox: 0 }], [bar(54), { el: 7, az: -8, d: 215, x: c0 + 4, y: 9, ox: 60 }, lin], [bar(55), { el: 7, az: -5, d: 470, x: c1, y: 20, ox: 0 }], [bar(56), { el: 7, az: -3, d: 640, x: c2, y: 36, ox: 0 }], [bar(57), { el: 7, az: 0, d: 700, x: 0, y: 44, ox: 0, oy: -20 }], [bar(58), { el: 7, az: 0, d: 712, x: 0, y: 44, ox: 0, oy: -20 }, lin], [bar(59) + 1.2, chartCam], [bar(66), chartCam],
    [bar(67) + 1, { el: 17, az: -5, d: 940, x: 62, y: 40, z: -60, ox: 0, oy: 30 }], [180, { el: 18, az: -2, d: 970, x: 62, y: 40, z: -60, ox: 0, oy: 30 }, lin]]));
  const chart = seg(t, bar(58), bar(59)) * (1 - seg(t, bar(66), bar(66) + 1));
  shadow(30, -70, 360, lerp(-5, -60, chart), 1 - .55 * chart); SH.blur = lerp(4, 16, chart);

  ov.fig('FIG. 12 · THE FAMILY TODAY', fade(t, 130.4, bar(58)));
  ov.fig('FIG. 13 · LENGTHS TO SCALE · TUBES DRAWN THICKER', fade(t, bar(59) + .6, bar(66)));
  ov.fig('FIG. 14 · THE BRASS FAMILY, WITH ITS ANCESTORS BEHIND', fade(t, bar(67) + 1.2, 180.1));
  FAM.forEach((I, i) => {
    const t0 = bar(54 + i) - .3, top = P(wp(I, I.ctr.x, I.box.max.y, I.ctr.z)); if (t < t0 || t > bar(58) + .4) return;
    ov.label('fam' + i, top, [top[0] + 54, top[1] - 86], FNAME[i], '', i === 0 ? 'trans' : 'trans', seg(t, t0, t0 + .6), { a: 1 - seg(t, bar(58), bar(58) + .3), sec: t > bar(55 + i) - .3 });
  });
  if (t > bar(59) && t < bar(66) + .4) {
    const a0 = 1 - seg(t, bar(66) - .1, bar(66) + .3);
    FAM.forEach((I, i) => {
      const a = a0 * seg(t, UT(i) + UD * .6, UT(i) + UD * .85), A = P(V(X0, ROWY[i], 0)), B = P(V(X0 + FLEN[i], ROWY[i], 0)); if (a <= 0) return;
      ov.tag('cn' + i, FNAME[i].toUpperCase(), A[0], A[1] - 58, a, { cls: 'big' });
      ov.head('cl' + i, (FLEN[i] / 100).toFixed(2) + ' m', B[0] + (i === 3 ? 96 : i === 2 ? 76 : 54), A[1] - 21, a, { size: 34 });
    });
    const ya = P(V(X0, -28, 0)), ra = a0 * seg(t, bar(59) + .2, bar(59) + .8);
    for (let m = 0; m <= 6; m++) { const q = P(V(X0 + m * 100, -28, 0)); ov.seg('rt' + m, q[0], q[1] - 6, q[0], q[1] + 6, ra, { w: 1.4, color: '#6F6A62' }); ov.tag('rl' + m, m + (m === 6 ? ' m' : ''), q[0], q[1] + 14, ra, { center: true, pass: true }); if (m === 6) ov.seg('rule', ya[0], ya[1], q[0], q[1], ra, { w: 1.4, color: '#6F6A62' }); }
    const xa = fade(t, bar(63), bar(66) - .1, .35), e1 = P(V(X0 + FLEN[1] - 2, ROWY[1] + 13, 0)), e3 = P(V(X0 + FLEN[3] - 30, ROWY[3] + 26, 0));
    if (xa > 0) { ov.num('x2', '×2', 1250, 150, xa, 'TWICE THE TUBE · ONE OCTAVE LOWER'); ov.seg('x2a', e1[0], e1[1], 1238, 234, xa, { w: 1.3 }); ov.dot('x2ad', e1[0], e1[1], 3.2, xa); ov.seg('x2b', e3[0], e3[1], 1328, 322, xa, { w: 1.3 }); ov.dot('x2bd', e3[0], e3[1], 3.2, xa); }
  }
  if (t > bar(67)) {
    const la = t0 => fade(t, t0, bar(70) - .2, .3);
    [['energy', 'A BUZZ'], ['trans', 'A TUBE'], ['control', 'A WAY TO CHANGE ITS LENGTH']].forEach(([c, s], i) => { const a = la(bar(67) + .3 + i * .55); ov.dot('lg' + i, 122, 162 + i * 40, 8, a, { fill: PAL[c] }); ov.tag('lgt' + i, s, 144, 152 + i * 40, a, { cls: 'big' }); });
    ov.block(seg(t, bar(70), bar(70) + .6), { rows: [[['TITLE', 'One Tube, Every Note', 't']], [['SUBJECT', 'The brass family'], ['LENGTHS', 'Nominal, to scale']], FAM.map((I, i) => [FNAME[i].toUpperCase(), (FLEN[i] / 100).toFixed(2) + ' m'])] });
  }
}

// ── the frame ────────────────────────────────────────────────────────────────────────────────────────────────────────
const SEQ = [[0, seqA], [bar(18), seqB], [bar(24), seqC], [bar(29), seqD], [bar(38), seqE], [bar(49), seqF], [bar(53), seqG]];
function frame(t) {
  FRAME++; t = clamp(t, 0, DUR - 1e-4);
  for (const I of ALL) { I.root.visible = false; if (I !== TR && I !== HN && I !== TU && I !== TB) ctlK(I, 1); }
  morphMesh.visible = false; cutA.off(); cutMp.off(); cutV.off(); SH.on = false; SH.blur = 3; rib.visible = false; for (const m of lips) m.visible = false;
  ov.begin();
  let f = SEQ[0][1]; for (const [t0, fn] of SEQ) if (t >= t0) f = fn; f(t);
  for (const I of ALL) if (I.root.visible) for (const tb of I.tubes) if (tb._f !== FRAME) shape(tb, 1, 0);
  for (const c of CUES) if (t >= c.t0 && t < c.t1) ov.sub(c.text, fade(t, c.t0, c.t1, .1));
  ov.end(); shadowPass(); eng.render();
}
window.DUR = DUR; window.render = frame; window.TEXTS = () => ov.texts();
window.EV = [];
if (Q.get('dbg')) window.DBG = () => ({ size: ALL.map(I => [I.size.x, I.size.y, I.size.z].map(v => +v.toFixed(1))), LX: LX.map(v => +v.toFixed(1)), ROWW });
await document.fonts.ready; frame(0);
window.READY = true;
