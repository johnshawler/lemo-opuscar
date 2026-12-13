// The period plates behind the trumpets: 2D scenes in screen space (1920×1080), drawn with the library's woodcut (wc/)
// and engraving (eng/) engines. Each plate draws into the canvases the compositor reads (post.js): woodcut → mask A
// (black wood, white cuts) + colour plate B (alpha); engraving → sheet A (paper + ink) and paper P. A plate carves or
// engraves itself over its reveal, then is served from a cache.
import * as WC from './wc/index.js';
import * as B from './eng/burin.js';
import { drawSheet, paperTexture, PAL as EPAL } from './eng/plate.js';
import { clamp, lerp, mulberry } from '/core/lib.js';

export const W = 1920, H = 1080, PI = Math.PI;
export const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ───────────────────────── woodcut ─────────────────────────
export const WOOD = { block: [40, 30, 1880, 918], ink: '#14110d', paper: '#efe8d8', ochre: '#c9952e' };
export const FELL = '"IM Fell English"', FELLSC = '"IM Fell English SC"';

// a carved tablet: white (cut away) with a black keep-line and black letters standing; returns its text box
function tablet(m, text, cx, cy, { size = 30, font = FELLSC, pad = 22, track = 1.5 } = {}) {
  m.save(); m.font = `${size}px ${font}`; m.letterSpacing = track + 'px';
  const w = m.measureText(text).width, x0 = cx - w / 2 - pad, x1 = cx + w / 2 + pad, y0 = cy - size * .78 - pad * .55, y1 = cy + size * .32 + pad * .55;
  m.fillStyle = '#fff'; m.fillRect(x0, y0, x1 - x0, y1 - y0);
  m.strokeStyle = '#000'; m.lineWidth = 4; m.strokeRect(x0 + 6, y0 + 6, x1 - x0 - 12, y1 - y0 - 12);
  m.fillStyle = '#000'; m.textAlign = 'center'; m.textBaseline = 'alphabetic'; m.fillText(text, cx, cy);
  m.restore();
  return { text, x0: cx - w / 2, y0: cy - size * .72, x1: cx + w / 2, y1: cy + size * .25 };
}
function block(m) {
  const [x0, y0, x1, y1] = WOOD.block;
  m.fillStyle = '#fff'; m.fillRect(0, 0, W, H);
  m.fillStyle = '#000'; m.fillRect(x0, y0, x1 - x0, y1 - y0);
}
const clipIn = (m, inset = 12) => { const [x0, y0, x1, y1] = WOOD.block; m.save(); m.beginPath(); m.rect(x0 + inset, y0 + inset, x1 - x0 - 2 * inset, y1 - y0 - 2 * inset); m.clip(); };

// Plate II · a castle gate in the 1400s: two round towers, a crenellated curtain wall, the gate arch with its portcullis,
// heralds' banners hung from the wall; a carved sky; the road in front
function crenels(x0, x1, y, h = 38, w = 46, gap = 30) {
  const P = [[x0, y + 200], [x0, y]];
  for (let x = x0; x < x1 - 1;) { const xa = Math.min(x1, x + w); P.push([x, y - h], [xa, y - h], [xa, y]); x = xa + gap; if (x < x1) P.push([x, y]); }
  P.push([x1, y], [x1, y + 200]);
  return P;
}
function buildGate() {
  const K = {}, LG = WC.light(-.65, -.45, .55);
  // sky: long horizontal cuts, wider toward the horizon (the light low behind the wall)
  const sky = new WC.Region([WC.rect(40, 30, 1840, 330)], { res: 4 });
  K.sky = WC.hatch(sky, { dir: WC.dirAngle(0), tone: (x, y) => clamp(.42 + (y - 30) / 520 + .06 * Math.sin(x * .003)), sp: 12, lo: .25, hi: 1, seed: 5, seg: [120, 420], gap: [10, 50], jit: .03 });
  // curtain wall: stone courses, lit from the left; the gate's arch cut through it
  const wy = 330, gx0 = 790, gx1 = 1130, spring = 560, r = (gx1 - gx0) / 2;
  const arch = [[gx0, 830], [gx0, spring], ...Array.from({ length: 25 }, (_, i) => { const a = PI + i / 24 * PI; return [(gx0 + gx1) / 2 + Math.cos(a) * r, spring + Math.sin(a) * r * 1.1]; }), [gx1, spring], [gx1, 830]];
  K.arch = arch;
  const wall = crenels(330, 1590, wy);
  K.wall = WC.shape([wall.map(([x, y]) => [x, Math.min(y, 830)]), arch], { tone: () => (x, y) => clamp(.62 - (x - 330) / 4200 - (y - wy) / 2600), dir: 0, sp: 9, lo: .3, hi: .95, seed: 12, seg: [60, 200], gap: [4, 14], halo: 0, jit: .02 });
  K.courses = [];
  for (let y = wy + 40; y < 820; y += 46) {
    for (const [a, b] of [[340, gx0 - 12], [gx1 + 12, 1580]]) K.courses.push(...WC.cutAlong([[a, y], [b, y]], { w: 3, kind: 'k', seg: [160, 420], gap: [6, 30], seed: 20 + y }));
  }
  // the voussoirs round the arch, and the portcullis standing in the dark opening
  K.vous = WC.cutAlong(WC.offsetPoly(arch, -14).slice(1, -1), { w: 6, kind: 'u', seg: [300, 700], gap: [1, 3], seed: 31 });
  K.vjoints = [];
  for (let i = 1; i < 12; i++) { const a = PI + i / 12 * PI, cx = (gx0 + gx1) / 2; K.vjoints.push(...WC.cutAlong([[cx + Math.cos(a) * (r + 2), spring + Math.sin(a) * (r + 2) * 1.1], [cx + Math.cos(a) * (r + 40), spring + Math.sin(a) * (r + 40) * 1.1]], { w: 3, kind: 'k', seg: [100, 200], seed: 40 + i })); }
  K.port = [];
  for (let x = gx0 + 30; x < gx1 - 10; x += 38) K.port.push(...WC.cutAlong([[x, spring - r * .9], [x, 780]], { w: 4, kind: 'k', seg: [200, 500], seed: 50 + x }));
  for (let y = spring - 40; y < 780; y += 52) K.port.push(...WC.cutAlong([[gx0 + 10, y], [gx1 - 10, y]], { w: 3.5, kind: 'k', seg: [200, 500], seed: 60 + y }));
  // two round towers with conical roofs: shaded as cylinders, arrow slits, the roofs' tiles in short cuts
  K.towers = [[60, 340], [1580, 1860]].map(([a, b], i) => {
    const top = 250, c = (a + b) / 2, rr = (b - a) / 2;
    const body = WC.shape([crenels(a, b, top, 34, 40, 26).map(([x, y]) => [x, Math.min(y, 830)])], { tone: () => (x, y) => clamp(.9 - Math.pow(Math.abs((x - (c - rr * .4)) / (rr * 1.3)), 1.4) * .75), dir: PI / 2, sp: 8, lo: .25, hi: .95, seed: 70 + i, seg: [40, 140], halo: 0 });
    const roof = [[a - 14, top - 34], [c, 46], [b + 14, top - 34]];
    const rf = WC.shape([roof], { tone: () => x => clamp(.85 - (x - (a - 14)) / (b - a + 28) * .65), dir: -.35 * (i ? -1 : 1), sp: 7, lo: .25, hi: .95, seed: 80 + i, seg: [20, 60], gap: [4, 10], halo: 4 });
    const slits = [[c - 8, 380, 16, 70], [c - 8, 600, 16, 70]].map(([x, y, w, h]) => WC.rect(x, y, w, h));
    return { body, rf, slits, c, top, a, b };
  });
  // heralds' banners hung from the wall: a long swallowtailed field, white, with a black charge (a chevron, a cross)
  K.banners = [[470, 610, 'chevron'], [1310, 1450, 'cross']].map(([x0, x1, ch]) => {
    const y0 = wy + 4, y1 = 690, mx = (x0 + x1) / 2;
    return { field: [[x0, y0], [x1, y0], [x1, y1], [mx, y1 - 60], [x0, y1]], x0, x1, y0, y1, ch };
  });
  // the road: cobbles as small carved ovals, a kerb line
  const R = mulberry(9); K.cobbles = [];
  for (let y = 846; y < 912; y += 20) for (let x = 50 + (y % 40); x < 1870; x += 34 + R() * 10) K.cobbles.push(WC.ellipse(x, y, 12 + R() * 4, 6 + R() * 2, 12));
  K.kerb = WC.cutAlong([[52, 832], [1868, 832]], { w: 6, kind: 'u', seg: [400, 900], seed: 90 });
  return K;
}
function charge(m, b) {
  m.fillStyle = '#000';
  const cx = (b.x0 + b.x1) / 2, w = b.x1 - b.x0;
  if (b.ch === 'chevron') { m.beginPath(); m.moveTo(b.x0 + 10, b.y0 + 250); m.lineTo(cx, b.y0 + 120); m.lineTo(b.x1 - 10, b.y0 + 250); m.lineTo(b.x1 - 10, b.y0 + 290); m.lineTo(cx, b.y0 + 160); m.lineTo(b.x0 + 10, b.y0 + 290); m.closePath(); m.fill(); }
  else { m.fillRect(cx - 14, b.y0 + 40, 28, 260); m.fillRect(b.x0 + 14, b.y0 + 130, w - 28, 28); }
}
let GT = null;
export function drawGate(m, c, t, title = true) {
  const K = GT || (GT = buildGate()), tb = [];
  block(m); clipIn(m);
  WC.drawStrokes(m, K.sky, { t });
  K.wall.draw(m, t);
  WC.drawStrokes(m, K.courses, { t });
  // the gate's opening: black, the portcullis's bars cut white
  m.fillStyle = '#000'; m.beginPath(); WC.pathOf(m, K.arch); m.fill();
  WC.drawStrokes(m, K.port, { t }); WC.drawStrokes(m, K.vous, { t }); WC.drawStrokes(m, K.vjoints, { t });
  for (const T of K.towers) {
    T.body.draw(m, t); T.rf.draw(m, t);
    WC.fillPoly(m, T.slits, '#000');
    m.fillStyle = '#000'; m.fillRect(T.c - 3, 20, 6, 30);                       // the finial
  }
  for (const b of K.banners) {
    m.save(); m.beginPath(); WC.pathOf(m, b.field); m.clip(); m.fillStyle = '#fff'; m.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); charge(m, b); m.restore();
    m.lineWidth = 6; m.strokeStyle = '#000'; m.beginPath(); WC.pathOf(m, b.field); m.stroke();
    m.fillStyle = '#000'; m.fillRect(b.x0 - 8, b.y0 - 8, b.x1 - b.x0 + 16, 12);
  }
  m.fillStyle = '#000'; m.fillRect(40, 832, 1840, 90);
  WC.fillPoly(m, K.cobbles, '#fff', 'nonzero'); WC.drawStrokes(m, K.kerb, { t });
  m.restore();
  if (title) tb.push(tablet(m, 'II · Trumpets at the Castle Gate, 1400s', 960, 96, { size: 30 }));
  return tb;
}

// ───────────────────────── engraving ─────────────────────────
export const SHEET = { plate: [56, 34, 1864, 1046], border: [84, 60, 1836, 1020] };
let PAPER = null;
export function paperCanvas() {
  if (PAPER) return PAPER;
  const [c, g] = canvas(); g.fillStyle = EPAL.paper; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.drawImage(paperTexture(W, H), 0, 0); PAPER = c; return c;
}
let CLEAN = null;
export function cleanSheet() { if (!CLEAN) { const [c, g] = canvas(); sheetBase(g); CLEAN = c; } return CLEAN; }
function sheetBase(g) { drawSheet(g, { plate: SHEET.plate }); }
function rule(g, [x0, y0, x1, y1]) {
  g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = 2.4; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = .8; g.strokeRect(x0 + 9, y0 + 9, x1 - x0 - 18, y1 - y0 - 18); g.restore();
}

// Plate I · an antiquities plate: the trumpet as a measured figure above; below it, an inset view of the Valley of the
// Kings at Thebes: limestone cliffs under the pyramid-shaped peak (el-Qurn), the valley floor, a rock-cut tomb's entrance
export const VALLEY = { inset: [330, 616, 1590, 862] };
let VL = null;
function buildValley() {
  const ink = new B.Ink(), [x0, y0, x1, y1] = VALLEY.inset, w = x1 - x0, R = mulberry(23);
  const hz = y0 + 150;                                  // where the cliffs meet the valley floor (far side)
  ink.group('sky');
  for (let y = y0 + 8; y < y0 + 128; y += 4.6) {
    const k = 1 - (y - y0) / 128, pts = [], ws = [];
    for (let x = x0 + 8; x <= x1 - 8; x += 6) { pts.push([x, y]); ws.push(.2 + .55 * k * (.85 + .3 * B.noise1(x * .01 + y, 3))); }
    ink.add(pts, ws);
  }
  ink.group('cliff');
  // the ridge: el-Qurn's peak left of centre, a long broken skyline falling to both sides
  const peak = x0 + w * .36, ridge = [];
  for (let x = x0; x <= x1; x += 8) {
    const d = (x - peak) / w, base = y0 + 34 + Math.abs(d) * 150 + (x > peak ? 18 : 0);
    ridge.push([x, Math.min(hz - 20, base + 10 * B.noise1(x * .02, 4) + (Math.abs(d) > .1 ? 14 * Math.round(B.noise1(x * .006, 7) * 3) / 3 : 0))]);
  }
  B.outline(ink, ridge, { closed: false, w: 1.3, light: [-.3, -1], run: 120 });
  const face = [...ridge, [x1, hz], [x0, hz]];
  // strata: horizontal courses of the limestone, broken; buttresses shaded on their right flanks (light from the left)
  B.hatch(ink, [face], { angle: 0, spacing: 3.4, tone: (x, y) => clamp(.32 + .3 * B.noise1(x * .012, 11) + .2 * Math.max(0, Math.sin((x - x0) * .028)) + (y - y0) / 900), thr: .14, wMax: 1.1, seed: 31 });
  for (let k = 0; k < 14; k++) {
    const x = x0 + 40 + k * (w - 80) / 13 + R() * 30, top = ridge[Math.min(ridge.length - 1, Math.round((x - x0) / 8))][1] + 6;
    const P = [[x, top], [x + 26 + R() * 20, top + 10], [x + 30 + R() * 20, hz], [x + 4, hz]];
    B.hatch(ink, [P], { angle: PI / 2 - .2, spacing: 2.6, tone: () => .78, thr: .1, wMax: 1.1, seed: 40 + k });
  }
  // scree fans at the foot of the cliffs
  ink.group('floor');
  for (let k = 0; k < 9; k++) {
    const cx = x0 + 60 + k * (w - 120) / 8 + R() * 40, P = [[cx - 70, hz + 26], [cx, hz - 6], [cx + 70, hz + 26]];
    B.hatch(ink, [P], { angle: .5, spacing: 3.2, tone: () => .45, thr: .1, wMax: .8, seed: 60 + k });
  }
  // the valley floor: sand in short broken strokes, the path winding toward the tomb
  B.stipple(ink, [[[x0 + 6, hz + 10], [x1 - 6, hz + 10], [x1 - 6, y1 - 6], [x0 + 6, y1 - 6]]], { density: .012, tone: (x, y) => .35 + .3 * (y - hz) / (y1 - hz), r: .8, seed: 70 });
  const path = []; for (let i = 0; i <= 40; i++) { const u = i / 40; path.push([lerp(x0 + 120, x0 + w * .63, u) + 30 * Math.sin(u * 5), lerp(y1 - 10, hz + 50, u)]); }
  B.stroke(ink, path, 1.0, { taper: 40 }); B.stroke(ink, path.map(([x, y]) => [x + 22 - 14 * (1 - (y - hz) / (y1 - hz)), y]), .9, { taper: 40 });
  // the tomb's entrance: a stepped cutting in the valley floor, a low retaining wall, the doorway in shadow
  const tx = x0 + w * .63, ty = hz + 58;
  B.outline(ink, [[tx - 70, ty - 16], [tx + 70, ty - 16], [tx + 54, ty + 34], [tx - 54, ty + 34]], { w: 1.4, light: [-.6, -.8], run: 0 });
  for (let s = 0; s < 6; s++) B.stroke(ink, [[tx - 62 + s * 2.6, ty - 8 + s * 7], [tx + 62 - s * 2.6, ty - 8 + s * 7]], .9, { taper: 4 });
  B.hatch(ink, [[[tx - 18, ty + 6], [tx + 18, ty + 6], [tx + 18, ty + 34], [tx - 18, ty + 34]]], { angle: .3, spacing: 1.5, tone: () => .95, thr: .1, wMax: 1.2, seed: 81 });
  ink.schedule('sky', 0, .9, { conc: 40 }); ink.schedule('cliff', .2, 1.9, { conc: 60 }); ink.schedule('floor', .8, 2.2, { conc: 40 });
  ink.build();
  return { ink };
}
export function drawValley(g, t) {
  const K = VL || (VL = buildValley()), [x0, y0, x1, y1] = VALLEY.inset;
  sheetBase(g);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); K.ink.draw(g, t); g.restore();
  const k = clamp(t / .5);
  g.save(); g.strokeStyle = EPAL.ink; g.globalAlpha = k; g.lineWidth = 1.6; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = .6; g.strokeRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12); g.restore();
  rule(g, SHEET.border);
  return [];
}

// Plate III · a Baroque music page: one treble staff in D major, the clarino register (the top of the natural trumpet's
// ladder) written high on it
export const MUSIC = { x0: 520, x1: 1400, gap: 17, y: 650 };            // y: the bottom line
export const staffY = line => MUSIC.y - (line - 1) * MUSIC.gap;            // line 1 = bottom … 5 = top
export function drawMusic(g, t) {
  sheetBase(g);
  const k = clamp(t / .7), x1 = lerp(MUSIC.x0, MUSIC.x1, k), G = MUSIC.gap;
  g.save(); g.strokeStyle = EPAL.ink; g.fillStyle = EPAL.ink;
  g.lineWidth = 1.1; for (let l = 1; l <= 5; l++) { const y = staffY(l); g.beginPath(); g.moveTo(MUSIC.x0, y); g.lineTo(x1, y); g.stroke(); }
  if (k >= 1) {
    g.lineWidth = 1.4; g.beginPath(); g.moveTo(MUSIC.x0, staffY(1)); g.lineTo(MUSIC.x0, staffY(5)); g.stroke();
    g.lineWidth = 1.4; g.beginPath(); g.moveTo(MUSIC.x1 - 10, staffY(1)); g.lineTo(MUSIC.x1 - 10, staffY(5)); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(MUSIC.x1 - 3, staffY(1)); g.lineTo(MUSIC.x1 - 3, staffY(5)); g.stroke();
    g.font = `${G * 4}px "Noto Music"`; g.textBaseline = 'alphabetic';
    g.fillText('\u{1D11E}', MUSIC.x0 + 12, staffY(2) + G * .02);                  // treble clef on line 2
    g.fillText('♯', MUSIC.x0 + 82, staffY(5) + G * .55);                      // F♯ (top line)
    g.fillText('♯', MUSIC.x0 + 104, staffY(3) + G * 1.05);                    // C♯ (third space)
    g.fillText('\u{1D134}', MUSIC.x0 + 140, staffY(3) + G);                        // common time
  }
  g.restore();
  rule(g, SHEET.border);
  return [];
}
// a quarter note (head, stem down above the middle line) at staff step p (0 = bottom line E4, 1 = F4 space, …)
export function quarter(g, x, p, a = 1) {
  const G = MUSIC.gap, y = MUSIC.y - p * G / 2, r = G * .58;
  g.save(); g.globalAlpha = a; g.fillStyle = EPAL.ink; g.strokeStyle = EPAL.ink;
  g.save(); g.translate(x, y); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, r * 1.22, r * .82, 0, 0, 7); g.fill(); g.restore();
  g.lineWidth = 1.5; const up = p < 4, sx = up ? x + r * 1.1 : x - r * 1.1;
  g.beginPath(); g.moveTo(sx, y + (up ? -2 : 2)); g.lineTo(sx, y + (up ? -3.4 : 3.4) * G); g.stroke();
  g.lineWidth = 1.2;
  for (let q = 10; q <= p; q += 2) { g.beginPath(); g.moveTo(x - r * 2, MUSIC.y - q * G / 2); g.lineTo(x + r * 2, MUSIC.y - q * G / 2); g.stroke(); }
  g.restore();
}

// Plate IV · a Viennese maker's sheet (the film draws the roundel, the keys' letters and the ladder on it)
export function drawMaker(g) { sheetBase(g); rule(g, SHEET.border); return []; }
// Plate V · a patent drawing: a single ruled frame and a sheet number; the film draws the figure's numbers and leaders
export function drawPatent(g) {
  sheetBase(g); rule(g, SHEET.border);
  g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = .7; g.setLineDash([2, 5]);
  const [x0, y0, x1, y1] = SHEET.border; g.strokeRect(x0 + 40, y0 + 160, x1 - x0 - 80, y1 - y0 - 260);
  g.restore();
  return [];
}
