// The Trombone (90 s), second of the brass series. One timeline (timeline.js) drives picture, sound events and subtitles.
// A 16th-century sackbut assembles itself and takes its colours; a slide trumpet shows where the U-slide came from; the lips
// buzz and one tube rings on one ladder of notes; seven slide positions drop the ladder a semitone each and fill the scale;
// a floor timeline runs to 1808 (three trombones) and 1839 (the F attachment); bell and bore grow; jazz plays the notes in
// between; the old and the new lie side by side: everything changed but the slide.
import * as THREE from 'three';
import { makePost } from './post.js';
import { makeMat } from './mat.js';
import { ellipsoid } from './geo.js';
import { PAL, sackbut, tenor, alto, bass, slideTrumpet, travel, bellAt, boreAt } from './trombones.js';
import { FULL, VO, CUE, SLOW, BEAT, GLISS1, GLISS2 } from './timeline.js';

THREE.ColorManagement.enabled = false;
const QS = new URLSearchParams(location.search);
const NOSUBS = QS.has('nosubs');
const W = 1920, H = 1080, PI = Math.PI;
const deg = d => d * PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eo = u => 1 - Math.pow(1 - u, 3);
const ei = u => u * u * u;
const lerp = (a, b, k) => a + (b - a) * k;
const C = h => new THREE.Color(h);
const COL = { neutral: C(PAL.neutral), energy: C(PAL.energy), trans: C(PAL.trans), ctrl: C(PAL.ctrl), accent: C(PAL.accent) };
const lerpC = (a, b, k) => a.clone().lerp(b, k);

// ───────────────────────── renderer ─────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(C(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, .01, 40);
const post = makePost(renderer, scene, camera, W, H, PAL, 2);

// ───────────────────────── instruments ─────────────────────────
const OLD = sackbut(), NEW = tenor(), ALT = alto(), BAS = bass(), SLT = slideTrumpet();
SLT.c0 = { cx: SLT.bbox.cx, cz: SLT.bbox.cz };
const ALL = [OLD, NEW, ALT, BAS, SLT];
for (const i of ALL) scene.add(i.group);
const L0 = 2.70;                                   // tenor tube at position 1
const TL = y => (y - 1550) * .01;                  // the floor timeline: 1 m per century, the sackbut's 1550 at x = 0
const TLZ = .42, TLY = -.108;
const Z = { alt: .05, new: -.5, bas: -1.08, oldEnd: -1.08 };
const SLT_C = [SLT.c0.cx - OLD.c0.cx, .47];        // slide trumpet in front, mouthpieces in line
// place an instrument by the centre of its d = 0 outline
function put(ins, cx, cz, y = 0) { ins.inner.position.set(-ins.c0.cx, 0, -ins.c0.cz); ins.group.position.set(cx, y, cz); }
function shadowA(ins, y, a = 1) { ins.ribMesh.material.uniforms.a.value = .16 * a * (1 - clamp(y / .35)); }

// lips (energy), on the sackbut's mouthpiece
const lipG = ellipsoid(.0092, .0084, .021, 32, 16);
const LIPU = new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .003 }));
const LIPL = new THREE.Mesh(lipG, makeMat({ colA: PAL.neutral, colB: PAL.energy, edge: .003 }));
OLD.inner.add(LIPU, LIPL); LIPU.visible = LIPL.visible = false;

const setDye = (m, front, colB, back = 0) => { const u = m.material.uniforms; u.front.value = front; if (colB) u.colB.value.copy(colB); u.back.value = back; };
// fully coloured by system; acc = accent on the slide (the acting part)
function dyeAll(ins, acc = 0) {
  const sc = lerpC(COL.ctrl, COL.accent, acc);
  setDye(ins.mpMesh, 99, COL.energy);
  setDye(ins.mesh, 99, COL.trans); ins.mat.uniforms.colR.value.copy(sc);
  for (const m of ins.sleeves || [ins.sleeve]) setDye(m, 99, sc);
  if (ins.stayIn) { setDye(ins.stayIn, 99, COL.trans); setDye(ins.stayOut, 99, sc); for (const m of ins.bellParts) setDye(m, 99, COL.trans); }
  for (const m of ins.slideParts || []) setDye(m, 99, sc);
}
// the slide's velocity → accent (with a short tail, so that a hold between two moves stays lit)
const accOf = (fd, t) => clamp((Math.abs(fd(t) - fd(t - .3)) + Math.abs(fd(t + .05) - fd(t))) / .006);

// ───────────────────────── slide positions over time ─────────────────────────
const POS_T = [0, 0, CUE.pos2, ...[3, 4, 5, 6, 7].map(n => CUE.posRun + (n - 3) * BEAT)];   // arrival time of position n
const posD = (L, p) => travel(L, p);                       // fractional positions are fine: travel is smooth in p
const out4 = (t, a, b, c, d) => 3 * (ss(seg(t, a, b)) - ss(seg(t, c, d)));
function oldPos(t) {
  if (t >= 78) return 1 + out4(t, CUE.sameSlide[0], CUE.sameSlide[0] + .8, CUE.sameSlide[1] - .8, CUE.sameSlide[1]);
  if (t >= CUE.posBack[0]) return lerp(7, 1, eio(seg(t, CUE.posBack[0], CUE.posBack[1])));
  let p = 1;
  for (let n = 2; n <= 7; n++) { const tn = POS_T[n]; if (t >= tn - .36) p = n - 1 + ss(seg(t, tn - .36, tn)); }
  return p;
}
function oldD(t) {
  if (t < 28) return .20 * (ss(seg(t, CUE.sbSlide[0], CUE.sbSlide[0] + .9)) - ss(seg(t, CUE.sbSlide[1] - .9, CUE.sbSlide[1])));
  return posD(L0, oldPos(t));
}
const posNow = t => { let n = 1; for (let k = 2; k <= 7; k++) if (t >= POS_T[k]) n = k; return t >= CUE.posBack[0] ? 1 : n; };
function glissPos(t, g, t0) {
  const u = t - t0; if (u <= g[0][0]) return g[0][1];
  for (let i = 0; i < g.length - 1; i++) if (u <= g[i + 1][0]) return lerp(g[i][1], g[i + 1][1], ss((u - g[i][0]) / (g[i + 1][0] - g[i][0])));
  return g[g.length - 1][1];
}
const TRIO_OUT = [50.55, 51.0, 52.9, 53.4];               // alto and tenor to position 4 for the chord, then back
function newPos(t) {
  if (t < 60) return 1 + out4(t, ...TRIO_OUT);
  if (t < CUE.gliss1[0]) return 1 + 5 * ss(seg(t, 70.6, 71.4));
  if (t < CUE.gliss2[0]) return glissPos(t, GLISS1, CUE.gliss1[0]);
  if (t < 78.5) return glissPos(t, GLISS2, CUE.gliss2[0]);
  if (t < 83) return lerp(GLISS2[GLISS2.length - 1][1], 1, eio(seg(t, 78.6, 79.4)));
  return 1 + out4(t, CUE.sameSlide[0], CUE.sameSlide[0] + .8, CUE.sameSlide[1] - .8, CUE.sameSlide[1]);
}
const newD = t => posD(L0, newPos(t));
const altD = t => posD(ALT.L0, 1 + out4(t, ...TRIO_OUT));
// the glissando's pitch: partial 4 of the tube (B♭3 at position 1)
const F1 = 58.27;
const glissOn = t => (t >= CUE.gliss1[0] && t < CUE.gliss1[1]) || (t >= CUE.gliss2[0] && t < CUE.gliss2[1]);
const glissF = t => glissOn(t) ? 4 * F1 * Math.pow(2, -(newPos(t) - 1) / 12) : 0;
const glissAmp = t => Math.max(ss(seg(t, CUE.gliss1[0], CUE.gliss1[0] + .12)) * (1 - ss(seg(t, CUE.gliss1[1] - .15, CUE.gliss1[1]))),
  ss(seg(t, CUE.gliss2[0], CUE.gliss2[0] + .12)) * (1 - ss(seg(t, CUE.gliss2[1] - .15, CUE.gliss2[1]))));

// ───────────────────────── acoustic clock (picture slowed ×1/SLOW) ─────────────────────────
function trombN(t) { let n = 2; CUE.rungs.forEach((tt, k) => { if (t >= tt) n = k + 2; }); return n; }
const DT = .002, NPH = Math.ceil(FULL / DT) + 2, PH = new Float64Array(NPH), PHG = new Float64Array(NPH);
for (let i = 1; i < NPH; i++) {
  PH[i] = PH[i - 1] + 2 * PI * (trombN(i * DT) * F1 / SLOW) * DT;
  PHG[i] = PHG[i - 1] + 2 * PI * (glissF(i * DT) / SLOW) * DT;
}
const phaseOf = (A, t) => { const x = clamp(t / DT, 0, NPH - 2), i = Math.floor(x); return A[i] + (A[i + 1] - A[i]) * (x - i); };
const phaseT = t => phaseOf(PH, t);
const buzzAmp = t => seg(t, CUE.buzz - .05, CUE.buzz + .25) * (1 - seg(t, CUE.lipsOut[0] - .1, CUE.lipsOut[0] + .3));
const waveAmpT = t => ss(seg(t, CUE.ring - .2, CUE.ring + .5)) * (1 - ss(seg(t, CUE.lipsOut[0], CUE.silence1[0])));
// the 1808 chord: each trombone on one of its own harmonics (bass C3 n=3, tenor G3 n=4 at position 4, alto E4 n=5 at position 4)
const TRIO = { alto: { n: 5, f: 329.63 }, tenor: { n: 4, f: 196.0 }, bass: { n: 3, f: 130.81 } };
const trioAmp = t => ss(seg(t, CUE.trioChord - .05, CUE.trioChord + .35)) * (1 - ss(seg(t, 52.5, 53.0)));

// ───────────────────────── assembly (shot 1) ─────────────────────────
const sl = OLD.sl, Rc = OLD.Rc;
const PARTS = [
  { m: () => [OLD.mesh2, ...OLD.bellParts], off: [0, .36, -.22], tag: 'BELL SECTION', anchor: () => { const a = OLD.at(OLD.L - .34); return [a.x, a.y + .03, a.z]; } },
  { m: () => [OLD.mesh], off: [-.05, .22, .12], tag: 'INNER SLIDE', anchor: () => { const a = OLD.at(.36); return [a.x, a.y, a.z]; } },
  { m: () => [OLD.mesh3, ...OLD.sleeves], off: [.36, .10, .05], tag: 'OUTER SLIDE', anchor: () => { const a = OLD.at(sl + PI * Rc / 2); return [a.x + .01, a.y, a.z]; } },
  { m: () => [OLD.mpMesh], off: [-.34, .05, .02], tag: 'MOUTHPIECE', anchor: () => [-OLD.mpLen * .6, 0, .012] },
  { m: () => [OLD.stayIn, OLD.stayOut], off: [0, .32, .16], tag: 'STAYS', anchor: () => [OLD.stayIn.position.x, .004, OLD.stayIn.position.z] },
];
const ASSEMBLED = CUE.parts[4][1];
function split(on) {
  const u1 = OLD.mat.uniforms, u2 = OLD.mat2.uniforms, u3 = OLD.mat3.uniforms;
  if (on) {
    u1.vis.value.set(-1, OLD.sBellSec); u1.hide.value.set(sl, sl + PI * Rc);
    u2.vis.value.set(OLD.sBellSec, 99); u3.vis.value.set(sl - .0005, sl + PI * Rc + .0005);
  } else { u1.vis.value.set(-1e9, 1e9); u1.hide.value.set(1e9, 1e9); u2.vis.value.set(1e9, 1e9); u3.vis.value.set(1e9, 1e9); }
}

// ───────────────────────── reference points ─────────────────────────
put(OLD, 0, 0); OLD.update(1, { d: 0 }); OLD.group.updateMatrixWorld(true);
const RIM = OLD.world(-OLD.mpLen, 0, 0);
put(NEW, TL(1839), Z.new); NEW.update(1, { d: 0 }); NEW.group.updateMatrixWorld(true);
const ROT = NEW.world(...NEW.tp(NEW.valveX, 0, NEW.valveZ));
NEW.update(1, { d: 0, m: 1 }); put(NEW, TL(2000), Z.new); NEW.group.updateMatrixWorld(true);
const BELL = (() => { const a = NEW.at(NEW.L); return NEW.world(a.x, a.y, a.z); })();
NEW.update(1, { d: 0, m: 0 });

// ───────────────────────── camera ─────────────────────────
const K = (t, el, az, d, x, y, z) => ({ t, el, az, d, x, y, z });
const CAMS = [
  [ // shot 1: the parts fly together (slow orbit); shot 2: the slide trumpet lands in front, slow push
    K(0, 34, 18, 3.0, .08, .10, -.02), K(4.2, 31, 13, 2.45, .03, 0, 0), K(8.0, 29, 8, 2.35, .03, 0, .02),
    K(9.6, 26, 4, 2.3, .16, 0, .24), K(14.0, 25, 2, 2.2, .18, 0, .24), K(17.4, 24, -1, 2.15, .15, 0, .2), K(21.4, 24, -3, 2.1, .15, 0, .2),
  ],
  [ // shot 3: close on the lips, then pull out to the whole tube beside its ladder
    K(21.4, 36, -24, .54, RIM.x + .08, 0, RIM.z + .025), K(22.8, 36, -26, .5, RIM.x + .075, 0, RIM.z + .025),
    K(24.4, 20, -6, 1.05, RIM.x + .42, 0, RIM.z - .1), K(26.0, 30, 8, 2.45, .38, 0, .0), K(28.75, 31, 10, 2.55, .4, 0, 0),
  ],
  [ // shot 4: locked overhead, the instrument low left, the pitch grid top right
    K(28.75, 84, 0, 3.73, .728, 0, -.31), K(38.75, 84, 0, 3.73, .728, 0, -.31), K(42.5, 82, 0, 3.62, .74, 0, -.31),
  ],
  [ // shot 5: low, tracking along the floor timeline to 1808; rise to the trio; shot 6: push in to the valve
    K(42.5, 16, -14, 2.2, -.2, 0, .22), K(43.0, 16, -14, 2.2, -.2, 0, .22), K(47.6, 17, -10, 2.4, 2.3, 0, .2),
    K(49.2, 30, -6, 3.4, TL(1808) + .04, 0, -.53), K(53.75, 31, -4, 3.3, TL(1808) + .06, 0, -.53),
    K(55.2, 50, 8, 1.5, ROT.x + .13, 0, ROT.z - .09), K(59.0, 51, 8, 1.42, ROT.x + .13, 0, ROT.z - .09), K(64.4, 52, 9, 1.38, ROT.x + .13, 0, ROT.z - .09),
  ],
  [ // shot 7: low three-quarter on the bell as it grows
    K(64.4, 13, 142, 1.5, BELL.x - .16, 0, BELL.z - .02), K(68.8, 14, 136, 1.42, BELL.x - .16, 0, BELL.z - .02),
  ],
  [ // shot 8: slow orbit for the glissando; shot 9: rise to the overhead comparison
    K(68.8, 28, -18, 2.55, TL(2000) + .16, 0, Z.new + .06), K(78.75, 30, 12, 2.45, TL(2000) + .2, 0, Z.new + .06),
    K(80.6, 72, 0, 4.0, TL(2000) - .45, 0, -.57), K(86.25, 73, 0, 4.0, TL(2000) - .45, 0, -.57), K(90.5, 74, 0, 4.05, TL(2000) - .45, 0, -.57),
  ],
];
const CAM_CUTS = [21.4, 28.75, 42.5, 64.4, 68.8];
const CAMKEYS = ['el', 'az', 'd', 'x', 'y', 'z'];
function hermite(keys, t) {
  const n = keys.length; let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], u = clamp((t - a.t) / (b.t - a.t)), h = b.t - a.t;
  const tan = (j, f) => {          // monotone (PCHIP) tangents: holds stay still, no overshoot
    if (j === 0 || j === n - 1) return 0;
    const h0 = keys[j].t - keys[j - 1].t, h1 = keys[j + 1].t - keys[j].t;
    const d0 = (keys[j][f] - keys[j - 1][f]) / h0, d1 = (keys[j + 1][f] - keys[j][f]) / h1;
    if (d0 * d1 <= 0) return 0;
    return 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  };
  const u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const o = {}; for (const f of CAMKEYS) o[f] = h00 * a[f] + h10 * h * tan(i, f) + h01 * b[f] + h11 * h * tan(i + 1, f);
  return o;
}
function camAt(t) {
  let si = 0; while (si < CAM_CUTS.length && t >= CAM_CUTS[si]) si++;
  let c = hermite(CAMS[si], t); STATE.camX = c.x;
  if (QS.has('cam')) { const v = QS.get('cam').split(',').map(Number); c = { el: v[0], az: v[1], d: v[2], x: v[3], y: v[4], z: v[5] }; }
  const el = deg(c.el), az = deg(c.az);
  camera.position.set(c.x + c.d * Math.cos(el) * Math.sin(az), c.y + c.d * Math.sin(el), c.z + c.d * Math.cos(el) * Math.cos(az));
  camera.lookAt(c.x, c.y, c.z);
  camera.near = Math.max(.005, c.d * .05); camera.far = c.d * 6 + 8;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  return c;
}
const V3 = new THREE.Vector3();
const scr = (x, y, z) => { V3.set(x, y, z).project(camera); return [(V3.x + 1) / 2 * W, (1 - V3.y) / 2 * H, V3.z]; };
const scrV = v => scr(v.x, v.y, v.z);

// ───────────────────────── one frame: state ─────────────────────────
const STATE = {};
function sceneAt(t) {
  const st = { t };
  // ── the sackbut
  const oldVis = t < 48.0 || t >= CUE.oldGlide[0];
  OLD.group.visible = oldVis;
  if (oldVis) {
    OLD.update(1, { d: oldD(t) });
    if (t < CUE.low) put(OLD, 0, 0);
    else if (t < 78) {               // the sackbut rides the floor timeline through three centuries, then leaves for 1808
      const y = .8 * ei(seg(t, 47.4, 48.0));
      put(OLD, Math.max(0, hermite(CAMS[3], t).x + .2), 0, y); shadowA(OLD, y);
    }
    else put(OLD, lerp(TL(2000) - 2.4, TL(2000), eo(seg(t, CUE.oldGlide[0], CUE.oldGlide[1]))), Z.oldEnd);
    // assembly: each part flies in along its offset; the tube is drawn as three pieces until it is whole
    for (const m of [OLD.mesh, OLD.mesh2, OLD.mesh3, OLD.mpMesh]) m.position.set(0, 0, 0);
    split(t < ASSEMBLED);
    if (t < ASSEMBLED) {
      PARTS.forEach((p, i) => {
        const k = eo(seg(t, ...CUE.parts[i])), o = p.off;
        for (const m of p.m()) if (m) { m.position.x += o[0] * (1 - k); m.position.y += o[1] * (1 - k); m.position.z += o[2] * (1 - k); }
      });
    }
    if (t < CUE.low || t >= 78) shadowA(OLD, 0, t < 78 ? ss(seg(t, 3.0, 4.4)) : ss(seg(t, CUE.oldGlide[0] + .6, CUE.oldGlide[1])));
    // colour by system: mouthpiece (energy) → tube (transmission) → slide (control)
    if (t < 30) {
      const acc = accOf(oldD, t);
      setDye(OLD.mpMesh, t < CUE.dyeE ? -1 : .13 * eo(seg(t, CUE.dyeE, CUE.dyeE + .5)), COL.energy);
      setDye(OLD.mesh, t < CUE.dyeT[0] ? -1 : (OLD.L + .1) * seg(t, ...CUE.dyeT), COL.trans);
      OLD.mat.uniforms.colR.value.copy(lerpC(COL.ctrl, COL.accent, acc));
      const tf = t < CUE.dyeT[1] ? -1 : 99;
      for (const m of [OLD.stayIn, ...OLD.bellParts]) setDye(m, tf, COL.trans);
      const sc = lerpC(COL.ctrl, COL.accent, acc), cf = t < CUE.dyeC ? -1 : sl * eo(seg(t, CUE.dyeC, CUE.dyeC + .5));
      for (const m of OLD.sleeves) setDye(m, cf, sc);
      setDye(OLD.stayOut, t < CUE.dyeC ? -1 : 99, sc);
    } else dyeAll(OLD, accOf(oldD, t) * (t < 42 || t > 82 ? 1 : 0));
    // lips: in, buzz (slowed), out
    const lipsVis = t >= CUE.lipsIn[0] && t < CUE.lipsOut[1];
    LIPU.visible = LIPL.visible = lipsVis;
    if (lipsVis) {
      const inK = eo(seg(t, ...CUE.lipsIn)), outK = ei(seg(t, ...CUE.lipsOut));
      const n = trombN(t), ph = phaseT(t);
      const gap = .0042 * buzzAmp(t) * (1 - (n - 2) * .08) * Math.pow(Math.max(0, Math.sin(ph)), .8);
      const x = -OLD.mpLen - .0075 - .06 * (1 - inK) - .09 * outK;
      LIPU.position.set(x, .0084 + gap / 2, 0); LIPL.position.set(x, -.0084 - gap / 2, 0);
      const lf = lerp(-.01, .01, eo(seg(t, CUE.lipsIn[1], CUE.lipsIn[1] + .5)));
      setDye(LIPU, lf, COL.energy); setDye(LIPL, lf, COL.energy);
      st.gap = gap;
    }
    // the standing wave in the sackbut's tube
    const u = OLD.mat.uniforms, a = t < 30 ? waveAmpT(t) : 0;
    u.waveAmp.value = a * .85; u.waveN.value = trombN(t); u.wavePh.value = phaseT(t); u.waveL.value = OLD.L; u.waveS0.value = 0;
    st.waveT = a;
  }

  // ── the slide trumpet
  const sltVis = t >= CUE.sltLand[0] && t < CUE.sltOff[1];
  SLT.group.visible = sltVis;
  if (sltVis) {
    const sd = t => .20 * (ss(seg(t, CUE.sltSlide[0], CUE.sltSlide[0] + .9)) - ss(seg(t, CUE.sltSlide[1] - .9, CUE.sltSlide[1])));
    SLT.update(1, { d: sd(t) });
    const y = .65 * (1 - ei(seg(t, ...CUE.sltLand))) + .8 * ei(seg(t, ...CUE.sltOff));
    put(SLT, SLT_C[0], SLT_C[1], y); shadowA(SLT, y);
    dyeAll(SLT, accOf(sd, t));
  }

  // ── the trio (1808): alto, tenor, bass land together; alto and bass leave for the valve
  const trioY = .7 * (1 - ei(seg(t, ...CUE.trioLand)));
  for (const [ins, z, fd] of [[ALT, Z.alt, altD], [BAS, Z.bas, () => 0]]) {
    const vis = t >= CUE.trioLand[0] && t < CUE.trioOff[1];
    ins.group.visible = vis; if (!vis) continue;
    ins.update(1, { d: fd(t) });
    const y = trioY + .9 * ei(seg(t, ...CUE.trioOff));
    put(ins, TL(1808), z, y); shadowA(ins, y);
    dyeAll(ins, accOf(fd, t));
  }
  // ── the modern trombone: 1808 → 1839 (valve) → today (bell and bore grow) → jazz → the ending
  const newVis = t >= CUE.trioLand[0];
  NEW.group.visible = newVis;
  if (newVis) {
    const m = eio(seg(t, ...CUE.bell));
    NEW.update(1, { d: newD(t), m });
    const x = t < CUE.toValve[0] ? TL(1808) : t < CAM_CUTS[3] ? lerp(TL(1808), TL(1839), eio(seg(t, ...CUE.toValve))) : TL(2000);
    put(NEW, x, Z.new, trioY); shadowA(NEW, trioY);
    dyeAll(NEW, accOf(newD, t) * (t > 68 ? 1 : 0));
    st.m = m;
    // the F attachment: rotor and trigger come down, the loop draws on; the thumb turns the rotor, air goes the long way
    const ex = t >= CUE.valveGrow[0];
    NEW.extras.visible = ex;
    if (ex) {
      const vg = CUE.valveGrow[0];
      NEW.rotor.position.y += .22 * (1 - ei(seg(t, vg, vg + .5)));
      NEW.trigger.position.y += .22 * (1 - ei(seg(t, vg + .9, vg + 1.4)));
      const lu = NEW.loopMat.uniforms;
      lu.vis.value.set(-1, -.01 + 1.0 * eo(seg(t, vg + .4, vg + 1.4)));
      const pk = ss(seg(t, CUE.press - .05, CUE.press + .12)) * (1 - ss(seg(t, CUE.release, CUE.release + .3)));
      NEW.trigger.position.y -= .005 * pk;
      NEW.rotor.rotation.y = PI / 2 * (ss(seg(t, CUE.press, CUE.press + .6)) * (1 - ss(seg(t, CUE.release, CUE.release + .4))));
      const landed = seg(t, vg + .5, vg + 1.0), dc = lerpC(COL.ctrl, COL.accent, pk);
      setDye(NEW.rotor.children[0], landed > 0 ? 99 : -1, dc); setDye(NEW.rotor.children[1], landed > 0 ? 99 : -1, dc);
      for (const c of NEW.trigger.children) setDye(c, t >= vg + 1.4 ? 99 : -1, dc);
      lu.colA.value.copy(lerpC(COL.neutral, COL.ctrl, ss(seg(t, vg + 1.2, vg + 1.6))));
      const fr = t < CUE.loopAir[0] ? -1 : t < CUE.release ? (NEW.loopLen + .02) * seg(t, ...CUE.loopAir) : (NEW.loopLen + .02) * (1 - seg(t, CUE.release, CUE.release + .6));
      setDye(NEW.loop, fr, COL.trans);
      st.pk = pk;
    }
    // the glissando: partial 4 standing in the changing tube (slowed)
    const u = NEW.mat.uniforms, ga = glissAmp(t);
    u.waveAmp.value = ga * .8; u.waveN.value = 4; u.wavePh.value = phaseOf(PHG, t); u.waveL.value = NEW.L; u.waveS0.value = 0;
  }
  // 1808 chord waves
  const ta = t >= CUE.trioChord - .1 && t < 53.2 ? trioAmp(t) : 0;
  for (const ins of [ALT, NEW, BAS]) {
    if (t > 60) break;
    const c = TRIO[ins.name], u = ins.mat.uniforms;
    u.waveAmp.value = ta * .85; u.waveN.value = c.n; u.waveL.value = ins.L; u.waveS0.value = 0;
    u.wavePh.value = 2 * PI * c.f / SLOW * (t - CUE.trioChord);
  }
  st.trio = ta;
  scene.updateMatrixWorld(true);
  Object.assign(STATE, st);
  return st;
}

// ───────────────────────── overlay (2D) ─────────────────────────
const ov = document.getElementById('ov'), g = ov.getContext('2d');
let TX = [];
const F = {
  head: '650 64px Inter', big: '640 132px Inter', bigU: '400 92px Inter', name: '600 30px Inter', line: '400 18px Inter',
  sec: '600 22px Inter', mono: '500 19px "Plex Mono"', fig: '500 15px "Plex Mono"', sub: '450 34px Inter', small: '500 15px "Plex Mono"',
  val: '500 26px Inter',
};
function txt(id, s, x, y, font, col, { align = 'left', ls = 0, alpha = 1, pass = false } = {}) {
  g.save(); g.font = font; g.fillStyle = col; g.globalAlpha = alpha; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.letterSpacing = ls + 'px';
  g.fillText(s, x, y);
  const m = g.measureText(s), w = m.width, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  g.restore();
  if (alpha > .5) TX.push({ id, text: s, x0, y0: y - a, x1: x0 + w, y1: y + d, pass });
  return w;
}
function tw(s, font, ls = 0) { g.save(); g.font = font; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.restore(); return w; }
function dot(x, y, col, r = 9, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill();
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(37,40,45,.5)'; g.stroke(); g.restore();
}
function line(pts, col, w = 1.4, alpha = 1, dash = null) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash);
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
}
// a label growing out of a part: leader from a dot on the part (anchor, world), colour dot, name + one line
function label(id, t, t0, t1, anchor, to, name, sub, col, { secondary = false, align = 'left' } = {}) {
  if (t < t0 || t > t1 + .4) return;
  const out = 1 - ss(seg(t, t1, t1 + .4));
  const a = scrV(anchor), b = to;
  const lk = eo(seg(t, t0, t0 + .3));
  const ex = [a[0] + (b[0] - a[0]) * lk, a[1] + (b[1] - a[1]) * lk];
  line([a, ex], PAL.ink, 1.3, out * (secondary ? .45 : .85));
  g.save(); g.globalAlpha = out; g.fillStyle = PAL.ink; g.beginPath(); g.arc(a[0], a[1], 3.2, 0, 7); g.fill(); g.restore();
  if (lk < 1) return;
  const tk = ss(seg(t, t0 + .3, t0 + .65));
  const dx = align === 'left' ? 1 : -1;
  dot(b[0] + dx * 14, b[1], col, 9 * Math.min(1, tk * 1.4), out * (secondary ? .5 : 1));
  const tx = b[0] + dx * (36 - 12 * (1 - tk));
  txt(id + '.n', name, tx, b[1] + 10, secondary ? F.sec : F.name, secondary ? PAL.grey : PAL.ink, { align, alpha: tk * out, ls: -.3 });
  if (sub) txt(id + '.l', sub, tx, b[1] + 38, F.line, secondary ? PAL.grey : PAL.mid, { align, alpha: tk * out * (secondary ? .8 : 1) });
}
function fig(t, t0, t1, s) {
  if (t < t0 || t > t1) return;
  const a = ss(seg(t, t0, t0 + .4)) * (1 - ss(seg(t, t1 - .4, t1)));
  txt('fig', s, 112, 84, F.fig, PAL.grey, { alpha: a, ls: 2.2 });
}
function bigNum(id, t, t0, t1, x, y, num, unit, sub, pass = false) {
  if (t < t0 || t > t1 + .4) return;
  const k = ss(seg(t, t0, t0 + .35)) * (1 - ss(seg(t, t1, t1 + .4)));
  const w = tw(num, F.big, -4);
  txt(id + '.n', num, x, y, F.big, PAL.ink, { alpha: k, ls: -4, pass });
  txt(id + '.u', unit, x + w + 10, y, F.bigU, PAL.grey, { alpha: k });
  if (sub) txt(id + '.s', sub, x + 4, y + 50, F.line, PAL.mid, { alpha: k });
}
// dimension along the slide: world x from xa to xb at one (local) z of an instrument
function dimX(id, t, t0, t1, ins, xa, xb, z, lab, side) {
  if (t < t0 || t > t1 + .4) return;
  const k = eo(seg(t, t0, t0 + .45)), out = 1 - ss(seg(t, t1, t1 + .4));
  const A = scrV(ins.world(xa, 0, z)), B = scrV(ins.world(xb, 0, z)), Bx = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
  line([A, Bx], PAL.ink, 1.4, out);
  const tick = p => line([[p[0] - 5, p[1] + 8], [p[0] + 5, p[1] - 8]], PAL.ink, 1.6, out);
  tick(A); if (k > .99) tick(B);
  if (k > .99) txt(id, lab, B[0] + 12, B[1] + side * 22 + 6, F.mono, PAL.ink, { alpha: out * ss(seg(t, t0 + .45, t0 + .75)) });
}

// subtitles
let SUBS = [];
function subs(t) {
  if (NOSUBS) return;
  for (const s of SUBS) if (t >= s.t0 && t < s.t1) txt('sub.' + s.id, s.text, 112, H - 64, F.sub, PAL.ink, { ls: -.2, pass: true });
}

// part tags during the assembly
function partTags(t) {
  if (t > 4.4) return;
  PARTS.forEach((p, i) => {
    const [t0, t1] = CUE.parts[i];
    const a = ss(seg(t, .1 + i * .1, .5 + i * .1)) * (1 - ss(seg(t, 3.9, 4.3)));
    if (a < .02) return;
    const k = eo(seg(t, t0, t1)), q = p.anchor(), o = p.off;
    const s = scrV(OLD.world(q[0] + o[0] * (1 - k), q[1] + o[1] * (1 - k), q[2] + o[2] * (1 - k)));
    line([[s[0], s[1]], [s[0] + 16, s[1] - 16]], PAL.ink, 1, a * .55);
    g.save(); g.globalAlpha = a; g.fillStyle = PAL.ink; g.beginPath(); g.arc(s[0], s[1], 2.6, 0, 7); g.fill(); g.restore();
    txt('part.' + i, p.tag, s[0] + 20, s[1] - 20, F.small, PAL.mid, { alpha: a, ls: 1.6 });
  });
}

// ── the pitch grid: one column per slide position, rungs at the tube's harmonics n = 2…6; E2 (MIDI 40) at the bottom
const GR = { x: 1180, y0: 640, px: 18, cw: 62, rw: 40 };
const NN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const NOTE = m => NN[m % 12] + (Math.floor(m / 12) - 1);
const gy = m => GR.y0 - (m - 40) * GR.px;
const LAD = [2, 3, 4, 5, 6].map(n => ({ n, m: 46 + Math.round(12 * Math.log2(n / 2)), hz: Math.round(n * F1) }));
const colX = p => GR.x + (p - 1) * GR.cw;
const UX = GR.x + 7 * GR.cw + 24;
function pitchGrid(t) {
  if (t < CUE.ring || t > CUE.posBack[1] + .7) return;
  const a = ss(seg(t, CUE.ring, CUE.ring + .5)) * (1 - ss(seg(t, CUE.posBack[1], CUE.posBack[1] + .6)));
  const s4 = t >= CUE.silence1[0];
  // header
  if (!s4) txt('gr.h1', 'ONE TUBE · ONE LADDER OF NOTES', GR.x, gy(65) - 40, F.small, PAL.grey, { alpha: a * (1 - ss(seg(t, 28.4, 28.75))), ls: 1.8 });
  else txt('gr.h2', 'SLIDE POSITION', GR.x, gy(65) - 40, F.small, PAL.grey, { alpha: a * ss(seg(t, 29.0, 29.4)), ls: 1.8 });
  // axis (left) in shot 4
  const axA = a * ss(seg(t, 29.0, 29.5));
  if (axA > .01) {
    line([[GR.x - 12, gy(40) + 10], [GR.x - 12, gy(65) - 10]], PAL.ink, 1.1, axA * .5);
    for (const m of [40, 46, 53, 58, 62, 65]) txt('gr.ax' + m, NOTE(m), GR.x - 22, gy(m) + 6, F.small, PAL.grey, { align: 'right', alpha: axA });
  }
  // column 1 (shot 3: rung by rung, with its numbers)
  const nNow = trombN(t), ringOn = t >= CUE.ring && t < CUE.lipsOut[0] + .2;
  const pn = posNow(t);
  for (const r of LAD) {
    const show = CUE.rungs[r.n - 2];
    if (t < show) continue;
    const k = eo(seg(t, show, show + .3)), y = gy(r.m);
    const act = (ringOn && r.n === nNow && t >= CUE.rungs[0]);
    const cur = s4 && pn === 1 && t < CUE.union;
    line([[GR.x, y], [GR.x + GR.rw * k, y]], act ? PAL.trans : (s4 && !cur && t < CUE.union ? PAL.grey : PAL.ink), act ? 4.5 : 2.2, a);
    const la = a * k * (1 - ss(seg(t, 29.4, 29.9)));
    if (la > .01) {
      txt('gr.n' + r.n, `n = ${r.n}`, GR.x + GR.rw + 18, y + 6, F.mono, act ? PAL.ink : PAL.mid, { alpha: la });
      txt('gr.hz' + r.n, `${NOTE(r.m).padEnd(4)} ${r.hz} Hz`, GR.x + GR.rw + 110, y + 6, F.mono, PAL.grey, { alpha: la });
    }
  }
  if (!s4) return;
  // columns 2…7: each drops in from the column before, a semitone lower
  for (let p = 1; p <= 7; p++) {
    const tp = p === 1 ? CUE.silence1[0] : POS_T[p];
    if (t < tp) continue;
    const k = p === 1 ? 1 : eo(seg(t, tp, tp + .35));
    const cur = pn === p && t < CUE.union;
    const col = t >= CUE.union ? PAL.ink : cur ? PAL.ink : PAL.grey;
    if (p > 1) for (const r of LAD) {
      const y = lerp(gy(r.m - (p - 2)), gy(r.m - (p - 1)), k), x = lerp(colX(p - 1), colX(p), k);
      const act = cur && r.n === 4 && t < tp + .6;
      line([[x, y], [x + GR.rw, y]], act ? PAL.trans : col, act ? 4.5 : 2.2, a);
    }
    txt('gr.p' + p, String(p), colX(p) + GR.rw / 2, GR.y0 + 34, F.mono, cur ? PAL.ink : PAL.grey, { align: 'center', alpha: a * (p === 1 ? ss(seg(t, 29.0, 29.4)) : k) });
  }
  // the union: every semitone from E2 to F4
  if (t >= CUE.union) {
    for (let m = 40; m <= 65; m++) {
      const k = eo(seg(t, CUE.union + (m - 40) * .018, CUE.union + (m - 40) * .018 + .2));
      line([[UX, gy(m)], [UX + GR.rw * k, gy(m)]], PAL.ink, 2.2, a);
    }
    const bk = ss(seg(t, CUE.union + .5, CUE.union + .9));
    line([[UX + GR.rw + 10, gy(40)], [UX + GR.rw + 16, gy(40)], [UX + GR.rw + 16, gy(65)], [UX + GR.rw + 10, gy(65)]], PAL.ink, 1.6, a * bk);
    txt('gr.u', 'ALL', UX + GR.rw / 2, GR.y0 + 34, F.mono, PAL.ink, { align: 'center', alpha: a * bk });
    txt('gr.u1', 'every', UX + GR.rw + 26, (gy(40) + gy(65)) / 2 - 4, F.line, PAL.ink, { alpha: a * bk });
    txt('gr.u2', 'semitone', UX + GR.rw + 26, (gy(40) + gy(65)) / 2 + 20, F.line, PAL.ink, { alpha: a * bk });
  }
}

// the lips' readout: slowed clock and a scrolling trace of the opening
function lipReadout(t) {
  if (t < CUE.buzz - .3 || t > CUE.lipsOut[1] + .4) return;
  const a = ss(seg(t, CUE.buzz - .3, CUE.buzz + .1)) * (1 - ss(seg(t, CUE.lipsOut[0], CUE.lipsOut[1] + .3)));
  const x0 = 1236, x1 = 1676, yb = 900, h = 44, pps = 150;
  txt('slow', `SLOWED ×1/${SLOW}`, x0, 772, F.mono, PAL.ink, { alpha: a, ls: 1.5 });
  txt('rate', `${Math.round(trombN(t) * F1)} OPENINGS PER SECOND`, x0, 804, F.mono, PAL.mid, { alpha: a, ls: 1.5, pass: true });
  g.save(); g.globalAlpha = a;
  g.strokeStyle = 'rgba(37,40,45,.28)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, yb + .5); g.lineTo(x1, yb + .5); g.stroke();
  g.strokeStyle = '#B98E2A'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath();
  for (let px = x0; px <= x1; px += 2) {
    const tau = t - (x1 - px) / pps;
    const o = tau < CUE.buzz - .05 ? 0 : buzzAmp(tau) * Math.pow(Math.max(0, Math.sin(phaseT(tau))), .8);
    const y = yb - o * h; px === x0 ? g.moveTo(px, y) : g.lineTo(px, y);
  }
  g.stroke(); g.restore();
  const oNow = buzzAmp(t) * Math.pow(Math.max(0, Math.sin(phaseT(t))), .8);
  dot(x1, yb - oNow * h, PAL.energy, 6, a);
  txt('trace', 'LIP OPENING', x0, yb + 26, F.mono, PAL.mid, { alpha: a, ls: 1.5, pass: true });
}

// the floor timeline: a ruled line in front of the instruments, a tick every 50 years
function timeline(t) {
  if (t < 42.6 || t > 49.0) return;
  const xs = TL(1480), xe = clamp(STATE.camX + .75, xs, TL(1830)) * ss(seg(t, 42.6, 43.2)) + xs * (1 - ss(seg(t, 42.6, 43.2)));
  const P = x => scr(x, TLY, TLZ);
  // the line's lowest point on screen: everything hung from it fades before it nears the subtitle bar
  const L0 = P(xs), L1 = P(xe), yAt = X => L0[1] + (L1[1] - L0[1]) * (X - L0[0]) / ((L1[0] - L0[0]) || 1);
  const yLow = Math.max(yAt(clamp(L0[0], 0, W)), yAt(clamp(L1[0], 0, W)));
  const clear = bottom => 1 - ss(seg(bottom, 945, 985));
  const a = (1 - ss(seg(t, 48.3, 48.9))) * clear(yLow + 40);
  line([P(xs), P(xe)], PAL.ink, 1.4, a * .8);
  for (let y = 1500; y <= 1850; y += 50) {
    const x = TL(y); if (x > xe) break;
    const p = P(x), big = y % 100 === 0;
    line([[p[0], p[1] - (big ? 9 : 5)], [p[0], p[1] + (big ? 9 : 5)]], PAL.ink, 1.4, a * .8);
    if (big) txt('tl.' + y, String(y), p[0], p[1] + 34, F.mono, PAL.mid, { align: 'center', alpha: a * ss(seg(xe - x, 0, .3)), pass: true });
  }
  // 1808: an event tick
  if (t >= CUE.trioLand[1]) {
    const p = P(TL(1808)), k = ss(seg(t, CUE.trioLand[1], CUE.trioLand[1] + .4));
    line([[p[0], p[1] - 14], [p[0], p[1] + 14]], PAL.ink, 2.4, a * k);
    txt('tl.1808', '1808', p[0], p[1] - 22, F.mono, PAL.ink, { align: 'center', alpha: a * k });
  }
  // three centuries of church and town bands: a bracket above the line (below it would run into the subtitles), drawn as the camera travels
  if (t >= 43.2 && t < 48.6) {
    const b0 = TL(1550), b1 = lerp(b0, TL(1800), eio(seg(t, 43.4, 47.4)));
    const A = P(b0), B = P(b1), dy = -30;
    const ba = ss(seg(t, 43.2, 43.6)) * (1 - ss(seg(t, 47.9, 48.5)));
    line([[A[0], A[1] + dy + 8], [A[0], A[1] + dy], [B[0], B[1] + dy], [B[0], B[1] + dy + 8]], PAL.ink, 1.4, a * ba);
    const s = '1500s–1800 · churches and town bands', w = tw(s, F.sec);
    const tx = clamp(Math.max(A[0], 140), 140, Math.max(140, B[0] - w));
    const yB = x => A[1] + (B[1] - A[1]) * clamp((x - A[0]) / ((B[0] - A[0]) || 1), 0, 1);   // the bracket's height at screen x
    txt('tl.br', s, tx, Math.min(yB(tx), yB(tx + w)) + dy - 14, F.sec, PAL.ink, { alpha: a * ba });   // clear of the bracket all along the label
  }
}

// gliss panel: pitch against time, semitone lines; the slide's path is continuous, a valve's would step
const GP = { x0: 1040, x1: 1740, yTop: 178, px: 26, mTop: 59, mBot: 51, pps: 165 };
const gpy = m => GP.yTop + (GP.mTop - m) * GP.px;
const midiOf = f => 69 + 12 * Math.log2(f / 440);
function glissPanel(t) {
  if (t < 69.2 || t > 79.1) return;
  const a = ss(seg(t, 69.2, 69.8)) * (1 - ss(seg(t, 78.6, 79.1)));
  txt('gp.h', 'PITCH · ONE LINE PER SEMITONE', GP.x0, GP.yTop - 36, F.small, PAL.grey, { alpha: a, ls: 1.8 });
  for (let m = GP.mBot; m <= GP.mTop; m++) {
    const y = gpy(m); line([[GP.x0, y], [GP.x1, y]], PAL.ink, 1, a * .22);
    txt('gp.m' + m, NOTE(m), GP.x1 + 14, y + 5, F.small, PAL.grey, { alpha: a, pass: true });
  }
  const step = [], cont = [];
  const flush = (arr, col, w, dash) => { if (arr.length > 1) line(arr, col, w, a, dash); arr.length = 0; };
  for (let px = GP.x0; px <= GP.x1; px += 2) {
    const tau = t - (GP.x1 - px) / GP.pps, f = glissF(tau);
    if (!f) { flush(step, PAL.grey, 1.6, [5, 5]); flush(cont, PAL.accent, 3); continue; }
    const m = midiOf(f);
    cont.push([px, gpy(m)]); step.push([px, gpy(Math.round(m))]);
  }
  flush(step, PAL.grey, 1.6, [5, 5]); flush(cont, PAL.accent, 3);
  const fN = glissF(t);
  if (fN) { const y = gpy(midiOf(fN)); dot(GP.x1, y, PAL.accent, 6, a); txt('gp.hz', `${Math.round(fN)} Hz`, GP.x1 - 14, y - 16, F.mono, PAL.ink, { align: 'right', alpha: a, pass: true }); }
  // key
  const ky = GP.yTop + (GP.mTop - GP.mBot) * GP.px + 44;
  line([[GP.x0, ky - 6], [GP.x0 + 34, ky - 6]], PAL.accent, 3, a);
  txt('gp.k1', 'slide: continuous', GP.x0 + 46, ky, F.small, PAL.mid, { alpha: a, ls: 1 });
  line([[GP.x0 + 270, ky - 6], [GP.x0 + 304, ky - 6]], PAL.grey, 1.6, a, [5, 5]);
  txt('gp.k2', 'valves: semitone steps', GP.x0 + 316, ky, F.small, PAL.mid, { alpha: a, ls: 1 });
}

// the ending: one table, both instruments at one scale
const CMP = [['BELL', '10.0 cm', '21.6 cm', 80.2], ['BORE', '10.0 mm', '13.9 mm', 81.05], ['VALVE', '—', 'F attachment', 81.75], ['SLIDE', '7 positions', '7 positions', 83.3]];
function compare(t) {
  if (t < CMP[0][3] - .3) return;
  const x = 112, xa = 300, xb = 520, y0 = 200, rh = 58, w = 640;
  const ha = ss(seg(t, CMP[0][3] - .3, CMP[0][3] + .1));
  txt('cmp.ha', '1500s', xa, y0, F.small, PAL.grey, { alpha: ha, ls: 2 });
  txt('cmp.hb', 'TODAY', xb, y0, F.small, PAL.grey, { alpha: ha, ls: 2 });
  CMP.forEach(([k, va, vb, t0], i) => {
    if (t < t0) return;
    const kk = ss(seg(t, t0, t0 + .35)), y = y0 + 18 + i * rh;
    line([[x, y], [x + w * eo(seg(t, t0, t0 + .4)), y]], PAL.ink, 1.1, .7);
    txt('cmp.k' + i, k, x, y + 38, F.small, PAL.grey, { alpha: kk, ls: 2 });
    txt('cmp.a' + i, va, xa, y + 40, F.val, PAL.mid, { alpha: kk });
    txt('cmp.b' + i, vb, xb, y + 40, F.val, PAL.ink, { alpha: kk });
  });
  if (t >= 84.3) txt('cmp.same', '= unchanged', xb + 170, y0 + 18 + 3 * rh + 40, F.val, PAL.ink, { alpha: ss(seg(t, 84.3, 84.7)) });
  line([[x, y0 + 18 + 4 * rh], [x + w * eo(seg(t, CMP[3][3], CMP[3][3] + .4)), y0 + 18 + 4 * rh]], PAL.ink, 1.1, t >= CMP[3][3] ? .7 : 0);
}

// title block (the credit)
function titleBlock(t) {
  if (t < CUE.title) return;
  const k = seg(t, CUE.title, CUE.title + 1.2), x = 112, yb = H - 134, w = 660;
  const rows = [['TITLE', 'The Trombone', '600 28px Inter', PAL.ink], ['SHEET', '2 of the brass series · one slide, five centuries', '400 22px Inter', PAL.mid],
    ['SCALE', 'both instruments to one scale', '400 22px Inter', PAL.mid], ['SYSTEMS', 'energy · transmission · control', '400 22px Inter', PAL.mid]];
  const rh = 54, y0 = yb - rows.length * rh;
  rows.forEach((r, i) => {
    const kk = ss(clamp(k * 4 - i * .7)), y = y0 + i * rh;
    line([[x, y], [x + w * kk, y]], PAL.ink, 1.3, 1);
    if (kk > .6) {
      txt('tb.k' + i, r[0], x, y + 34, F.small, PAL.grey, { ls: 2.4, alpha: ss(seg(kk, .6, 1)) });
      txt('tb.v' + i, r[1], x + 140, y + 36, r[2], r[3], { alpha: ss(seg(kk, .6, 1)) });
    }
  });
  line([[x, yb], [x + w * ss(clamp(k * 4 - 2.8)), yb]], PAL.ink, 1.3, 1);
}

function overlay(t, st) {
  g.clearRect(0, 0, W, H); TX = [];
  fig(t, .3, 8.2, 'FIG. 1 · TENOR SACKBUT, 16TH CENTURY');
  fig(t, 8.6, 21.2, 'FIG. 2 · FROM ONE SLIDE TO TWO');
  fig(t, 21.6, 28.6, 'FIG. 3 · LIPS AND ONE TUBE OF AIR');
  fig(t, 29.0, 42.3, 'FIG. 4 · SEVEN POSITIONS, SEVEN LADDERS');
  fig(t, 42.7, 53.6, 'FIG. 5 · 1550 TO 1808');
  fig(t, 55.0, 64.2, 'FIG. 6 · THE F ATTACHMENT, 1839');
  fig(t, 64.6, 68.6, 'FIG. 7 · BELL AND BORE');
  fig(t, 69.0, 78.6, 'FIG. 8 · THE GLISSANDO');
  fig(t, 79.0, 86.0, 'FIG. 9 · 1500s AND TODAY, ONE SCALE');

  // shot 1: the parts, then the three systems
  partTags(t);
  if (t >= 4.1 && t < 9.7) {
    label('sys.e', t, 4.15, 9.3, OLD.world(-OLD.mpLen * .55, 0, .014), [300, 790], 'Mouthpiece', 'energy: the buzz starts here', PAL.energy);
    const b = OLD.at(OLD.L - .45);
    label('sys.t', t, 4.75, 9.3, OLD.world(b.x, b.y + .012, b.z), [700, 210], 'Tube', 'transmission: carries the air', PAL.trans);
    const c = OLD.at(sl + PI * Rc / 2);
    label('sys.c', t, 5.95, 9.3, OLD.world(c.x, .01, c.z), [1380, 780], 'Slide', 'control: sets the length', PAL.ctrl);
  }
  // shot 2: one slide, then two; the names
  if (t >= 9.6 && t < 15.2) {
    const a = SLT.at(.42 + SLT.params.d - .16);
    label('slt', t, 9.8, 14.6, SLT.world(a.x, .008, a.z), [1330, 860], 'Slide trumpet, c. 1400', 'one slide: the whole trumpet moves', PAL.ctrl);
  }
  if (t >= 14.6 && t < 21.0) {
    const c = OLD.at(sl + OLD.params.d + PI * Rc / 2);
    label('ush', t, 14.8, 20.4, OLD.world(c.x, .01, c.z), [1330, 250], 'U-slide, 15th century', 'two tubes gliding over two', PAL.ctrl);
  }
  if (t >= CUE.names && t < 21.4) {
    const a = ss(seg(t, CUE.names, CUE.names + .4)) * (1 - ss(seg(t, 21.0, 21.4))), a2 = ss(seg(t, CUE.names + 1.0, CUE.names + 1.4)) * (1 - ss(seg(t, 21.0, 21.4)));
    txt('nm.k1', 'ENGLAND', 112, 182, F.small, PAL.grey, { alpha: a, ls: 2 });
    txt('nm.v1', 'sackbut', 250, 186, F.name, PAL.ink, { alpha: a });
    txt('nm.k2', 'ITALY', 112, 232, F.small, PAL.grey, { alpha: a2, ls: 2 });
    const w = txt('nm.v2', 'trombone', 250, 236, F.name, PAL.ink, { alpha: a2 });
    txt('nm.v3', '“big trumpet”', 250 + w + 16, 236, F.line, PAL.mid, { alpha: a2 });
  }
  // shot 3: lips, the air column, the ladder
  if (t >= 21.9 && t < 26.2) label('lips', t, 22.0, 25.7, OLD.world(-OLD.mpLen - .0075, .012, .004), [820, 760], 'Lips', 'energy: they buzz against the rim', PAL.energy);
  if (t >= 24.4 && t < 29.0) { const b = OLD.at(OLD.L * .64); label('air', t, 24.6, 28.5, OLD.world(b.x, b.y + .01, b.z), [560, 210], 'Air column', 'transmission: rings at set pitches', PAL.trans); }
  lipReadout(t);
  pitchGrid(t);
  // shot 4: the slide moves out by d, the tube grows by 2d
  if (t >= CUE.pos2 && t < CUE.posBack[1]) {
    const pn = posNow(t), c = OLD.at(sl + OLD.params.d + Rc), cp = scrV(OLD.world(c.x, 0, c.z - Rc));
    const pa = ss(seg(t, CUE.pos2, CUE.pos2 + .3)) * (1 - ss(seg(t, CUE.posBack[0], CUE.posBack[0] + .3)));
    txt('pos', `POSITION ${pn}`, cp[0] + 36, cp[1] + 8, F.mono, PAL.ink, { alpha: pa, ls: 1.5, pass: true });
  }
  if (t >= CUE.dims - .1 && t < 34.6) {
    const d2 = travel(L0, 2), x0 = sl + Rc, x1 = sl + Rc + d2;
    dimX('dim.a', t, CUE.dims, 33.9, OLD, x0, x1, .045, '+8.8 cm', 1);
    dimX('dim.b', t, CUE.dims + .35, 33.9, OLD, x0, x1, -2 * Rc - .045, '+8.8 cm', -1);
    const k = ss(seg(t, 31.5, 31.9)) * (1 - ss(seg(t, 34.1, 34.5)));
    txt('dim.s1', 'slide moves 8.8 cm', 112, 540, F.mono, PAL.mid, { alpha: k, ls: 1 });
    txt('dim.s2', 'tube grows 17.6 cm', 112, 580, F.name, PAL.ink, { alpha: k });
  }
  // shot 5: the timeline; 1808
  timeline(t);
  if (t >= 49.0 && t < 54.0) {
    const a = ss(seg(t, 49.0, 49.4)) * (1 - ss(seg(t, 53.4, 53.9)));
    txt('trio.h', '1808 · Beethoven, Symphony No. 5, finale', 112, 170, F.name, PAL.ink, { alpha: a });
    const b = ss(seg(t, 49.2, 49.6)) * (1 - ss(seg(t, 53.4, 53.9)));
    txt('trio.s', `THREE TROMBONES · C MAJOR · SLOWED ×1/${SLOW}`, 112, 206, F.small, PAL.mid, { alpha: b, ls: 1.6 });
    for (const [ins, nm, sub, t0] of [[ALT, 'Alto', 'in E♭ · 2.02 m of tube', 49.3], [NEW, 'Tenor', 'in B♭ · 2.70 m', 49.55], [BAS, 'Bass', 'in F · 3.60 m', 49.8]]) {
      const c = ins.at(ins.sl + ins.params.d + ins.Rc * 1.2), p = ins.world(c.x, .01, c.z - ins.Rc);
      const s = scrV(p);
      label('trio.' + ins.name, t, t0, 53.3, p, [Math.max(s[0] + 90, 1450), s[1]], nm, sub, PAL.trans);
    }
  }
  // shot 6: the F attachment
  if (t >= 55.6 && t < 64.4) {
    label('fatt', t, 56.0, 63.9, NEW.world(...NEW.tp(NEW.valveX, .017, NEW.valveZ)), [1300, 160], 'F attachment', 'C. F. Sattler, Leipzig, 1839', PAL.ctrl, { secondary: t > 59.2 && t < 62.9 });
    label('trig', t, 58.9, 62.9, NEW.world(...NEW.tp(NEW.valveX + .10, .021, NEW.valveZ + .014)), [1600, 560], 'Thumb trigger', 'turns the rotor', PAL.accent);
  }
  bigNum('n90', t, 60.1, 63.9, 150, 214, '+0.90', 'm', 'of tube in the loop');
  if (t >= 61.2 && t < 64.4) txt('fourth', 'B♭ → F · A FOURTH LOWER', 154, 318, F.mono, PAL.ink, { alpha: ss(seg(t, 61.3, 61.6)) * (1 - ss(seg(t, 64.0, 64.4))), ls: 1.5 });
  // shot 7: bell and bore, live
  if (t >= 64.4 && t < 68.9) {
    const m = st.m ?? 0;
    bigNum('bell', t, 64.6, 68.4, 150, 760, (bellAt(m) * 100).toFixed(1), 'cm', 'across the bell', m < .999);
    const a = ss(seg(t, 64.6, 64.9)) * (1 - ss(seg(t, 68.5, 68.8)));
    txt('bore', `BORE ${(boreAt(m) * 1000).toFixed(1)} mm`, 154, 872, F.mono, PAL.ink, { alpha: a, ls: 1.5, pass: (boreAt(m) * 1000).toFixed(1) !== '13.9' });
    txt('ref', '1500s SACKBUT: BELL 10.0 cm · BORE 10.0 mm', 154, 906, F.small, PAL.grey, { alpha: a, ls: 1.5 });
  }
  // shot 8: the glissando
  if (t >= 71.2 && t < 78.9) {
    const c = NEW.at(NEW.sl + NEW.params.d + NEW.Rc);
    label('gl', t, 71.4, 78.4, NEW.world(c.x, .01, c.z - NEW.Rc), [1240, 840], 'Slide', 'control: every pitch in between', PAL.accent);
  }
  glissPanel(t);
  // shot 9: the comparison
  compare(t);
  if (t >= 80.4) {
    const a = ss(seg(t, 80.4, 80.8));
    for (const [ins, s] of [[OLD, '1500s'], [NEW, 'TODAY']]) {
      const e = ins.at(ins.L), p = scrV(ins.world(e.x, e.y, e.z));
      txt('tag.' + s, s, p[0] + 34, p[1] + 6, F.mono, PAL.ink, { alpha: a, ls: 1.5 });
    }
  }
  if (t >= CUE.sameSlide[0] + .2) {
    const k = ss(seg(t, CUE.sameSlide[0] + .2, CUE.sameSlide[0] + .7));
    const ends = [OLD, NEW].map(ins => { const c = ins.at(ins.sl + ins.params.d + ins.Rc); return [scrV(ins.world(c.x + .03, 0, c.z)), scrV(ins.world(c.x + .03, 0, c.z - 2 * ins.Rc))]; });
    const xr = Math.max(...ends.flat().map(p => p[0])) + 22, y0 = Math.min(...ends.flat().map(p => p[1])), y1 = Math.max(...ends.flat().map(p => p[1]));
    line([[xr - 8, y0], [xr, y0], [xr, y1], [xr - 8, y1]], PAL.ink, 1.6, k);
    txt('same', 'same slide', Math.min(xr + 14, W - 60 - tw('same slide', F.name)), (y0 + y1) / 2 + 9, F.name, PAL.ink, { alpha: k });
  }
  titleBlock(t);
  subs(t);
}

// ───────────────────────── render ─────────────────────────
function renderAt(t) {
  const st = sceneAt(t);
  camAt(t);
  post.render();
  overlay(t, st);
}

const durs = await fetch('voice/dur.json').then(r => r.json());
const lines = await fetch('voice/lines.json').then(r => r.json());
SUBS = VO.map((v, i) => {
  const L = lines.find(l => l.id === v.id), end = v.t + durs[v.id], nxt = VO[i + 1] ? VO[i + 1].t - .15 : FULL;
  return { id: v.id, t0: v.t, t1: Math.min(nxt, Math.max(v.t + 1.8, end + .6, v.t + L.sub.replace(/\s/g, '').length / 15 + 1.5)), text: L.sub, vEnd: end };
});

window.DUR = FULL;
window.render = t => renderAt(t);
window.TEXTS = t => { renderAt(t); return TX; };

// ───────────────────────── sound / cue events ─────────────────────────
{
  const ev = [];
  const at = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  // assembly
  CUE.parts.forEach(([, t1], i) => at(t1, i === 2 ? 'seat' : 'clack', { k: i }));
  at(CUE.dyeE, 'dye', { sys: 'energy' }); at(CUE.dyeT[0], 'dye', { sys: 'trans' }); at(CUE.dyeC, 'dye', { sys: 'ctrl' });
  // origin
  at(CUE.sltLand[0], 'descend'); at(CUE.sltLand[1], 'land');
  at(CUE.sltSlide[0], 'slidemove', { d: .9 }); at(CUE.sltSlide[1] - .9, 'slidemove', { d: .9, back: 1 });
  at(CUE.sbSlide[0], 'slidemove', { d: .9 }); at(CUE.sbSlide[1] - .9, 'slidemove', { d: .9, back: 1 });
  at(CUE.names, 'tick'); at(CUE.names + 1.6, 'tick');
  at(CUE.sltOff[0], 'lift');
  // the ladder
  at(CUE.lipsIn[0], 'slidein'); at(CUE.lipsIn[1], 'press');
  at(CUE.buzz, 'buzz', { t1: CUE.lipsOut[0] + .2, f: CUE.rungs.reduce((a, tt, k) => (a.push([tt, (k + 2) * F1]), a), [[CUE.buzz, 2 * F1]]) });
  at(CUE.dyeAir[0], 'air', { d: 1.3 });
  CUE.rungs.forEach((tt, k) => at(tt, 'note', { inst: 'trombone', p: LAD[k].m, d: k === 4 ? 1.2 : .56 }));
  at(CUE.ring, 'draw');
  at(CUE.lipsOut[0], 'lift', { soft: 1 });
  at(CUE.silence1[0], 'silence', { t1: CUE.silence1[1] });
  // positions: the slide moves in 0.36 s, arriving on the beat; partial 4 at each position
  for (let n = 2; n <= 7; n++) { const tn = POS_T[n]; at(tn - .36, 'slidemove', { d: .36 }); at(tn, 'note', { inst: 'trombone', p: 58 - (n - 1), d: n === 7 ? 1.3 : (n === 2 ? 1.0 : .5) }); at(tn, 'tick', { soft: 1 }); }
  at(CUE.dims, 'draw', { d: .45 }); at(CUE.dims + .35, 'draw', { d: .45 });
  at(CUE.union, 'run');
  at(CUE.posBack[0], 'slidemove', { d: .65, back: 1 });
  // history
  at(42.6, 'draw', { d: 5.6, long: 1 });
  for (let y = 1600; y <= 1800; y += 100) at(42.6 + 5.6 * ((TL(y) - TL(1480)) / (TL(1860) - TL(1480))), 'tick', { soft: 1 });
  at(CUE.trioLand[0], 'descend'); at(CUE.trioLand[1], 'land', { big: 1 });
  at(TRIO_OUT[0], 'slidemove', { d: .45 });
  at(CUE.trioChord, 'chord', { notes: [{ inst: 'trombone', p: 48 }, { inst: 'trombone', p: 55 }, { inst: 'trombone', p: 64 }], d: 1.7 });
  at(TRIO_OUT[2], 'slidemove', { d: .5, back: 1 });
  at(CUE.trioOff[0], 'lift'); at(CUE.toValve[0], 'whoosh', { d: CUE.toValve[1] - CUE.toValve[0] });
  at(CUE.valveGrow[0], 'descend', { soft: 1 }); at(CUE.valveGrow[0] + .5, 'land', { soft: 1 }); at(CUE.valveGrow[0] + .4, 'draw', { d: 1.0 }); at(CUE.valveGrow[0] + 1.4, 'clack', { soft: 1 });
  at(58.8, 'note', { inst: 'trombone', p: 46, d: 1.15 });
  at(CUE.press, 'rotor'); at(CUE.loopAir[0], 'air', { d: 1.3, soft: 1 });
  at(CUE.fourth, 'note', { inst: 'trombone', p: 41, d: 1.6 });
  at(CUE.release, 'rotor', { up: 1 });
  at(CAM_CUTS[3], 'cut');
  at(CUE.bell[0], 'stretch', { d: CUE.bell[1] - CUE.bell[0] });
  // jazz
  at(70.6, 'slidemove', { d: .8 });
  at(CUE.silence2[0], 'silence', { t1: CUE.silence2[1] });
  for (const [g0, g1] of [CUE.gliss1, CUE.gliss2]) {
    const f = []; for (let tt = g0; tt <= g1 + 1e-6; tt += .01) f.push([+tt.toFixed(3), +glissF(Math.min(tt, g1 - 1e-4)).toFixed(2)]);
    at(g0, 'gliss', { t1: g1, f });
    at(g0, 'slidemove', { d: g1 - g0, soft: 1 });
  }
  at(78.6, 'slidemove', { d: .8, back: 1 });
  // ending
  at(CUE.oldGlide[0], 'whoosh', { d: CUE.oldGlide[1] - CUE.oldGlide[0] });
  for (const r of CMP) at(r[3], 'tick');
  at(CUE.sameSlide[0], 'slidemove', { d: .8, two: 1 }); at(CUE.sameSlide[0] + .8, 'note', { inst: 'trombone', p: 55, d: 1.0, two: 1 });
  at(CUE.sameSlide[1] - .8, 'slidemove', { d: .8, back: 1, two: 1 });
  at(CUE.title, 'draw');
  for (const s of SUBS) ev.push({ t: s.t0, type: 'sub', id: s.id, t1: +s.t1.toFixed(3), vEnd: +s.vEnd.toFixed(3), text: s.text });
  ev.sort((a, b) => a.t - b.t);
  window.EV = ev;
}
await document.fonts.load('600 30px Inter'); await document.fonts.load('500 19px "Plex Mono"');
await document.fonts.ready;
window.READY = true;
