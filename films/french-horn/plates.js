// The period plates behind the horns: 2D engravings in screen space (1920×1080), drawn with the library's engraving
// engine (copied into eng/). Each plate draws the sheet the compositor reads (post.js): paper, plate tone and ink.
// A plate engraves itself over its reveal (Ink.schedule), then is served from a cache.
import * as B from './eng/burin.js';
import { drawSheet, paperTexture, engraveText, writeScript, measure, PAL as EPAL } from './eng/plate.js';
import { clamp, lerp, mulberry } from '/core/lib.js';

export const W = 1920, H = 1080, PI = Math.PI;
export const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

export const SHEET = { plate: [56, 34, 1864, 1046], border: [84, 60, 1836, 1020] };
export const BODONI = '"Bodoni Moda"', PINYON = '"Pinyon Script"';
let PAPER = null;
export function paperCanvas() {
  if (PAPER) return PAPER;
  const [c, g] = canvas(); g.fillStyle = EPAL.paper; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.drawImage(paperTexture(W, H), 0, 0); PAPER = c; return c;
}
// a blank sheet (paper and plate tone): cartouches over busy plates are cut back to it
let CLEAN = null;
export function cleanSheet() { if (!CLEAN) { const [c, g] = canvas(); sheetBase(g); CLEAN = c; } return CLEAN; }
function sheetBase(g) { drawSheet(g, { plate: SHEET.plate }); }
// a ruled border (heavy + hairline): the same on every sheet
function rule(g, [x0, y0, x1, y1]) {
  g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = 2.4; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = .8; g.strokeRect(x0 + 9, y0 + 9, x1 - x0 - 18, y1 - y0 - 18); g.restore();
}
const plateNo = (g, n) => engraveText(g, `Pl. ${n}`, SHEET.border[2] - 24, SHEET.border[1] + 40, { size: 20, italic: true, align: 'right', p: 1 });
// words printed on a sheet (they arrive with it): the film reports them for TEXTS
export const PRINTED = {};
function printed(g, key, id, str, x, y, o) {
  engraveText(g, str, x, y, { p: 1, ...o });
  const { tw } = measure(g, str, o), size = o.size ?? 40, al = o.align ?? 'center';
  const x0 = al === 'center' ? x - tw / 2 : al === 'right' ? x - tw : x;
  (PRINTED[key] = PRINTED[key] || []).push({ id, text: str, x0, y0: y - size * .75, x1: x0 + tw, y1: y + size * .25 });
}
function hairline(g, x0, x1, y, w = 1) { g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore(); }

// smooth closed outline through points (Catmull–Rom)
function smooth(P, n = 6, closed = true) {
  const out = [], N = P.length;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const p0 = P[(i - 1 + N) % N], p1 = P[i], p2 = P[(i + 1) % N], p3 = P[(i + 2) % N];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  if (!closed) out.push(P[N - 1]);
  return out;
}
// a limb as a closed outline: joints [x, y, width] → both sides, rounded ends
function limb(J) {
  const L = [], R = [];
  for (let i = 0; i < J.length; i++) {
    const a = J[Math.max(0, i - 1)], b = J[Math.min(J.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, w = J[i][2] / 2;
    L.push([J[i][0] + nx * w, J[i][1] + ny * w]); R.push([J[i][0] - nx * w, J[i][1] - ny * w]);
  }
  return smooth([...L, ...R.reverse()], 4);
}

// ───────────────────────── Plate I · the hunt: a ride through a French forest; a rider, the horn over his shoulder ─────────────────────────
// Wide (it pans a little with the camera's orbit). The ride runs back to a vanishing point near the centre: light there
// (sky and distance, behind the horn), the forest darker toward the edges; the rider in the ride, lower right.
export const HUNT = { w: 2240, vp: [1240, 586] };
let HU = null;
// a crown of leaves: a lumpy round outline
function crown(cx, cy, r, seed) {
  const P = [], n = 90, R = mulberry(seed), ph = R() * 6, lobes = 7 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI, bump = Math.pow(Math.abs(Math.sin(a * lobes / 2 + ph)), .5);
    const rr = r * (.86 + .14 * bump + .05 * B.noise1(a * 3 + seed, seed));
    P.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a) * .92]);
  }
  return P;
}
// the rider: a horse at a trot facing left, the rider in a tricorne, the horn round his body, its bell behind him
function riderShapes(ox, oy, s) {
  const T = ([x, y]) => [ox + x * s, oy + y * s], TT = P => P.map(T);
  const body = TT(smooth([[-34, -152], [-26, -165], [-4, -186], [6, -198], [9, -214], [15, -199], [34, -190], [52, -170], [64, -154], [92, -147], [122, -149],
    [148, -152], [166, -142], [174, -126], [170, -106], [160, -92], [138, -86], [100, -82], [66, -86], [50, -92], [34, -104], [24, -122], [14, -142], [6, -158], [-4, -158], [-18, -150], [-30, -146]], 5));
  const legs = [
    { J: [[60, -94, 22], [58, -50, 12], [62, -14, 9], [60, 0, 11]], far: 1 },
    { J: [[140, -98, 28], [150, -56, 12], [136, -34, 9], [130, -28, 11]], far: 1 },
    { J: [[48, -96, 24], [30, -66, 14], [36, -40, 9], [30, -33, 11]], far: 0 },
    { J: [[150, -100, 30], [172, -54, 13], [176, -14, 9], [180, 0, 11]], far: 0 },
  ].map(o => ({ P: TT(limb(o.J)), far: o.far }));
  const tail = TT(smooth([[164, -146], [180, -130], [188, -96], [184, -68], [175, -70], [176, -100], [166, -128]], 4));
  const coat = TT(smooth([[84, -158], [80, -184], [78, -206], [70, -210], [64, -196], [66, -172], [72, -156], [100, -150], [108, -142], [96, -152]], 4));
  const leg = TT(limb([[84, -156, 15], [62, -136, 12], [66, -110, 9], [58, -104, 9]]));
  const arm = TT(limb([[74, -202, 10], [62, -180, 8], [48, -170, 7]]));
  const head = TT(B.ellipsePts(72, -222, 8.5, 10.5, 0, 24));
  const hat = TT(smooth([[56, -228], [72, -244], [90, -230], [74, -226]], 4));
  const hoop = r => TT(B.ellipsePts(78, -184, 21 + r, 27 + r, -.35, 48));
  const bell = TT([[94, -206], [110, -222], [116, -208], [97, -200]]);
  const reins = [T([48, -170]), T([10, -164]), T([-24, -150])];
  const hull = TT([[-44, -150], [-30, -170], [4, -222], [60, -252], [96, -236], [124, -224], [176, -150], [194, -96], [190, 4], [24, 4], [20, -40], [-10, -120]]);
  const mane = TT([[10, -206], [22, -196], [38, -186], [54, -168], [68, -156], [62, -150], [48, -160], [32, -176], [18, -188], [8, -198]]);
  const eye = TT(B.ellipsePts(-1, -180, 3.2, 2.2, -.4, 12)), nostril = [T([-27, -157]), T([-22, -160])], mouth = [T([-33, -148]), T([-20, -147])];
  return { body, legs, tail, coat, leg, arm, head, hat, hoop, bell, reins, hull, mane, eye, nostril, mouth, T, TT };
}
function buildHunt() {
  const ink = new B.Ink(), Wd = HUNT.w, [vx, vy] = HUNT.vp;
  const L = [-.6, -.75];
  const RD = riderShapes(1640, 930, 1.45);
  // the trees: two rows along the ride, in perspective (f = scale: 1 near … small far). Near trees are drawn first and
  // hide the farther ones (each later crown and trunk is cut where a nearer one stands)
  const trees = [];
  for (const side of [-1, 1]) for (let k = 0; k < 16; k++) {
    const f = .98 * Math.pow(.83, k), x = vx + side * (90 + 1060 * f), yb = vy + f * (460), r = 205 * f, cy = yb - 760 * f;
    if (x < 40 || x > Wd - 40) continue;
    trees.push({ f, side, x, yb, r, cy, seed: 100 + k * 7 + (side > 0 ? 3 : 0) });
  }
  trees.sort((a, b) => b.f - a.f);
  const crowns = [];
  ink.group('trees');
  const near = [RD.hull];
  for (const tr of trees) {
    const C = crown(tr.x, tr.cy, tr.r, tr.seed), w = Math.max(3, 30 * tr.f);
    const P = [[tr.x - w / 2, tr.yb], [tr.x - w * .38, tr.cy + tr.r * .4], [tr.x + w * .38, tr.cy + tr.r * .4], [tr.x + w / 2, tr.yb]];
    const ex = near.slice();
    // the crown: outline, leaves as short curling strokes (denser in the shade, lower right), a mid-tone hatch under it
    const tone = B.addT(B.sphereTone(tr.x, tr.cy, tr.r, tr.r * .92, { base: .05, k: .95, L: { x: -.55, y: -.6, z: .58 } }), .12 * (1 - tr.f));
    B.outline(ink, C, { w: .7 + 1.0 * tr.f, light: L, run: 80, excl: ex, seed: tr.seed });
    B.fur(ink, [C], { density: .016 / Math.max(.35, tr.f), len: 4 + 10 * tr.f, dir: (x, y) => { const a = B.noise2(x * .03, y * .03, tr.seed) * 7; return [Math.cos(a), Math.sin(a)]; }, w: .55 + .45 * tr.f, seed: tr.seed, tone, curl: 2.2, excl: ex });
    B.hatch(ink, [C], { angle: -.6, spacing: Math.max(2.2, 4 * tr.f + 1.6), tone: (x, y) => tone(x, y) - .1, thr: .45, wMax: .5 + .6 * tr.f, seed: tr.seed + 1, excl: ex });
    // the trunk, lit from the left, under the crown
    B.outline(ink, P, { w: .5 + 1.0 * tr.f, light: L, run: 0, excl: [...ex, C] });
    B.hatch(ink, [P], { angle: PI / 2, spacing: Math.max(1.6, 3.2 * tr.f), tone: x => clamp(.2 + .8 * Math.pow((x - (tr.x - w / 2)) / w, 1.3)), thr: .25, wMax: .5 + .8 * tr.f, seed: tr.seed + 2, excl: [...ex, C] });
    near.push(C, P); crowns.push(C);
  }
  // ── sky: fine horizontal rules, denser toward the top, where no crown stands
  ink.group('sky');
  B.hatch(ink, [[[96, 66], [Wd - 96, 66], [Wd - 96, vy], [96, vy]]], { angle: 0, spacing: 5.2, tone: (x, y) => .18 + .5 * Math.pow(clamp(1 - (y - 66) / (vy - 66)), 2), thr: .1, wMin: .2, wMax: .85, taper: 30, wobble: .2, seed: 3, excl: crowns });
  // ── the ride: its floor lighter toward the distance, wheel ruts running back to the vanishing point, grass at the edges
  ink.group('ground');
  const floor = [[96, 1020], [Wd - 96, 1020], [Wd - 96, vy + 40], [vx, vy], [96, vy + 40]];
  B.hatch(ink, [floor], { angle: 0, spacing: 4.4, tone: (x, y) => .1 + .34 * clamp((y - vy) / (1020 - vy)), thr: .12, wMax: .8, seed: 5, wobble: .5, excl: [RD.hull, ...near.slice(1)] });
  for (const f of [-.2, -.09, .09, .2]) B.stroke(ink, [[vx + f * 2400, 1080], [vx + f * 60, vy + 10]], .9, { taper: 60, excl: [RD.hull] });
  for (const side of [-1, 1]) {
    const verge = []; for (let i = 0; i <= 40; i++) { const f = 1.05 * Math.pow(.92, i); verge.push([vx + side * (40 + 860 * f), vy + f * 460]); }
    B.fur(ink, [[...verge, ...verge.slice().reverse().map(([x, y]) => [x + side * 140 * (y - vy) / 460, y + 22 * (y - vy) / 460])]], { density: .02, len: 12, dir: () => [0, -1], w: .8, seed: 70 + side, tone: () => .7, curl: .2, excl: [RD.hull] });
  }
  // ── the rider: far legs first, then the body, near legs, tail, the rider and his horn
  ink.group('rider');
  for (const l of RD.legs.filter(l => l.far)) { B.outline(ink, l.P, { w: 1.0, light: L, run: 0 }); B.hatch(ink, [l.P], { angle: PI / 2 - .3, spacing: 2.0, tone: () => .9, thr: .1, wMax: 1.1, seed: 81 }); }
  const bt = B.formTone([RD.body], { light: L, base: .32, k: .85 });
  B.outline(ink, RD.body, { w: 1.7, light: L, run: 70 });
  B.engraveTone(ink, [RD.body], { angle: -.2, spacing: 2.6, tone: bt, wMax: 1.3, seed: 82, t2: .55, t3: .8 });
  B.fur(ink, [RD.mane], { density: .09, len: 13, dir: () => [.55, .85], w: .9, seed: 92, tone: () => .9, curl: .5 });
  B.outline(ink, RD.eye, { w: 1.2, light: L, run: 0 }); B.stroke(ink, RD.nostril, 1.1, { taper: 3 }); B.stroke(ink, RD.mouth, .9, { taper: 3 });
  for (const l of RD.legs.filter(l => !l.far)) { B.outline(ink, l.P, { w: 1.3, light: L, run: 0 }); B.hatch(ink, [l.P], { angle: PI / 2 - .2, spacing: 2.3, tone: () => .6, thr: .1, wMax: 1.0, seed: 83 }); }
  B.outline(ink, RD.tail, { w: 1.1, light: L, run: 0 }); B.hatch(ink, [RD.tail], { angle: 1.2, spacing: 1.9, tone: () => .85, thr: .1, wMax: 1.0, seed: 84 });
  B.outline(ink, RD.coat, { w: 1.3, light: L, run: 0 }); B.hatch(ink, [RD.coat], { angle: -1.1, spacing: 2.1, tone: () => .8, thr: .1, wMax: 1.05, seed: 85 });
  B.outline(ink, RD.leg, { w: 1.1, light: L, run: 0 }); B.hatch(ink, [RD.leg], { angle: .3, spacing: 2.0, tone: () => .85, thr: .1, wMax: 1.0, seed: 86 });
  B.outline(ink, RD.arm, { w: 1.0, light: L, run: 0 }); B.hatch(ink, [RD.arm], { angle: -.6, spacing: 2.0, tone: () => .75, thr: .1, wMax: .95, seed: 87 });
  B.outline(ink, RD.head, { w: 1.0, light: L, run: 0 }); B.hatch(ink, [RD.head], { angle: PI / 2, spacing: 2.1, tone: x => clamp((x - RD.head[0][0] + 14) / 18), thr: .35, wMax: .7, seed: 88 });
  B.outline(ink, RD.hat, { w: 1.1, light: L, run: 0 }); B.hatch(ink, [RD.hat], { angle: .2, spacing: 1.6, tone: () => .95, thr: .1, wMax: 1.0, seed: 89 });
  B.outline(ink, RD.hoop(2.4), { w: 1.2, light: L, run: 0 }); B.outline(ink, RD.hoop(-.9), { w: .9, light: L, run: 0 });
  B.outline(ink, RD.bell, { w: 1.2, light: L, run: 0 }); B.hatch(ink, [RD.bell], { angle: .6, spacing: 2.0, tone: () => .6, thr: .1, wMax: .85, seed: 90 });
  B.stroke(ink, RD.reins, .75, { taper: 6 });
  B.hatch(ink, [RD.TT(B.ellipsePts(76, 2, 112, 8, 0, 30))], { angle: 0, spacing: 2.0, tone: () => .65, thr: .1, wMax: .85, seed: 91 });
  ink.schedule('sky', 0, 1.6, { conc: 50 }); ink.schedule('trees', .2, 4.8, { conc: 120 });
  ink.schedule('ground', 1.0, 4.2, { conc: 40 }); ink.schedule('rider', 2.6, 6.2, { conc: 14 });
  ink.build();
  return { ink };
}
// pan: sheet x at the frame's left edge (0 … HUNT.w − W)
export function drawHunt(g, t, pan) {
  const K = HU || (HU = buildHunt());
  sheetBase(g);
  const [x0, y0, x1, y1] = SHEET.border;
  g.save(); g.beginPath(); g.rect(x0 + 12, y0 + 12, x1 - x0 - 24, y1 - y0 - 24); g.clip();
  g.translate(-pan, 0); K.ink.draw(g, t, { view: [pan - 20, 0, pan + W + 20, H] });
  g.restore();
  rule(g, SHEET.border);
}

// ───────────────────────── Plate II · Dresden: a treatise sheet; the octave spiral is engraved on it by the film ─────────────────────────
export function drawTreatise(g) { sheetBase(g); rule(g, SHEET.border); plateNo(g, 'II'); }

// ───────────────────────── Plate III · Mozart's four concertos: an index page, printed (it arrives with its sheet) ─────────────────────────
export const MOZ = { x: 1490 };
export function drawMozart(g) {
  sheetBase(g); rule(g, SHEET.border); plateNo(g, 'III');
  PRINTED.mozart = [];
  const x = MOZ.x;
  printed(g, 'mozart', 'm.t', 'III · MOZART', x, 180, { size: 34, track: .2 });
  writeScript(g, 'four concertos, 1783–91', x, 238, { size: 42 });
  g.save(); g.font = `42px ${PINYON}`; const sw = g.measureText('four concertos, 1783–91').width; g.restore();
  (PRINTED.mozart).push({ id: 'm.s', text: 'four concertos, 1783–91', x0: x - sw / 2, y0: 206, x1: x + sw / 2, y1: 250 });
  hairline(g, x - 250, x + 250, 290, 1.4); hairline(g, x - 250, x + 250, 296, .6);
  const C = [['CONCERTO I', 'in D major · K. 412'], ['CONCERTO II', 'in E♭ major · K. 417'], ['CONCERTO III', 'in E♭ major · K. 447'], ['CONCERTO IV', 'in E♭ major · K. 495']];
  C.forEach(([a, b], i) => {
    const y = 372 + i * 150;
    printed(g, 'mozart', 'm.c' + i, a, x, y, { size: 24, track: .22 });
    printed(g, 'mozart', 'm.k' + i, b, x, y + 42, { size: 27, italic: true });
    if (i < 3) hairline(g, x - 60, x + 60, y + 86, .8);
  });
}

// ───────────────────────── Plate IV · a patent drawing: thin border, the figure's number; the film letters the valves ─────────────────────────
export function drawPatent(g) { sheetBase(g); rule(g, SHEET.border); plateNo(g, 'IV'); }

// ───────────────────────── Plate V · a maker's catalogue page, Erfurt: the firm's name in a ruled band ─────────────────────────
export function drawCatalogue(g) {
  sheetBase(g); rule(g, SHEET.border);
  PRINTED.cat = [];
  const x = 1440;
  hairline(g, x - 300, x + 300, 92, 1.6); hairline(g, x - 300, x + 300, 98, .6);
  printed(g, 'cat', 'k.n', 'ED. KRUSPE', x, 150, { size: 44, track: .34, weight: 600 });
  printed(g, 'cat', 'k.e', 'ERFURT', x, 192, { size: 22, track: .5 });
  hairline(g, x - 300, x + 300, 214, .6); hairline(g, x - 300, x + 300, 220, 1.6);
}
