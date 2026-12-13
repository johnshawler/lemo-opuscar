// The period plates behind the instruments: 2D scenes in screen space (1920×1080), drawn with the library's woodcut
// (wc/), engraving (eng/) and Art Deco (deco/) engines. Each plate draws into the canvases the compositor reads
// (post.js): woodcut → mask A (black wood, white cuts) + colour plate B (alpha); engraving → sheet A (paper + ink) and
// paper P; deco → colour A. A plate carves or engraves itself over its reveal, then is served from a cache.
import * as WC from './wc/index.js';
import * as B from './eng/burin.js';
import { drawSheet, paperTexture, engraveText, writeScript, PAL as EPAL } from './eng/plate.js';
import * as D from './deco/deco.js';
import { clamp, lerp, mulberry } from '/core/lib.js';

export const W = 1920, H = 1080, PI = Math.PI;
export const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ───────────────────────── woodcut ─────────────────────────
export const WOOD = { block: [40, 30, 1880, 918], ink: '#14110d', paper: '#efe8d8', ochre: '#c9952e' };
export const FELL = '"IM Fell English"', FELLSC = '"IM Fell English SC"';
const LWIN = WC.light(-.62, -.55, .56);           // the workshop window, upper left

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
// the block: paper round it, the wood's edge as a black rule
function block(m) {
  const [x0, y0, x1, y1] = WOOD.block;
  m.fillStyle = '#fff'; m.fillRect(0, 0, W, H);
  m.fillStyle = '#000'; m.fillRect(x0, y0, x1 - x0, y1 - y0);
}
const clipIn = (m, inset = 12) => { const [x0, y0, x1, y1] = WOOD.block; m.save(); m.beginPath(); m.rect(x0 + inset, y0 + inset, x1 - x0 - 2 * inset, y1 - y0 - 2 * inset); m.clip(); };

// Plate I · a brass-maker's workshop, Nuremberg (the sackbut lies on the bench)
function buildWorkshop() {
  const K = {}, R = { t0: 0, t1: 1.6 };
  // window (upper left): round-headed, leaded in lozenges
  const wx = 150, wy = 64, ww = 300, wh = 330;
  K.win = [[wx, wy + wh], [wx, wy + ww / 2], ...Array.from({ length: 21 }, (_, i) => { const a = PI + i / 20 * PI; return [wx + ww / 2 + Math.cos(a) * ww / 2, wy + ww / 2 + Math.sin(a) * ww / 2]; }), [wx + ww, wy + wh]];
  K.wc = [wx + ww / 2, wy + wh * .55];
  // light falling from the window across wall and bench: carved rays
  K.rays = WC.rays(K.wc[0], K.wc[1], { n: 16, r0: 190, r1: [620, 1120], a0: .38, a1: 1.08, w: 26, jit: .5, kind: 'u', seed: 21, reveal: { t0: 0, t1: .8 } });
  // back wall: vertical planks, lit toward the window
  const wall = new WC.Region([WC.rect(40, 30, 1840, 470)], { res: 4 });
  K.wall = WC.hatch(wall, { dir: WC.dirAngle(PI / 2), tone: (x, y) => clamp(.78 - Math.hypot(x - 300, y - 260) / 1500 - .12 * (Math.sin(x * .047) > .93 ? 1 : 0)), sp: 11, lo: .3, hi: 1, seed: 31, seg: [60, 220], gap: [6, 30], jit: .03, reveal: { ...R, key: (x) => x / 1900 } });
  K.beam = WC.shape([WC.rect(40, 26, 1840, 34)], { light: WC.light(0, 1, .3), R: 12, sp: 5, dir: 0, halo: 4, seed: 40, lo: .35, seg: [40, 160] });
  // the tool rail (right): pegs, a hammer, a mandrel, tongs, a coil of tubing, dividers
  K.rail = WC.shape([WC.rect(1180, 118, 640, 18)], { light: LWIN, R: 6, sp: 4, dir: 0, halo: 4, seed: 44 });
  const tools = [];
  tools.push([WC.rect(1240, 136, 14, 190), WC.rect(1214, 316, 66, 30)]);                                   // hammer
  tools.push([[[1322, 136], [1336, 136], [1352, 420], [1306, 420]]]);                                       // mandrel (taper)
  tools.push([WC.rect(1404, 136, 9, 220), WC.rect(1428, 136, 9, 220), WC.rect(1398, 340, 45, 16)]);       // tongs
  tools.push([WC.ellipse(1560, 230, 74, 74, 40), WC.ellipse(1560, 230, 56, 56, 40)]);                       // a coil of tube (ring)
  tools.push([[[1690, 136], [1700, 136], [1730, 380], [1722, 382]], [[[1700, 136], [1710, 136], [1680, 382], [1672, 380]]][0]]); // dividers
  K.tools = tools.map((p, i) => WC.shape(p, { light: LWIN, R: 8, sp: 4, dir: PI / 2, halo: 5, seed: 50 + i, lo: .45, reveal: { t0: .5 + i * .08, t1: 1.3 + i * .08, key: (x, y) => y / 500 } }));
  // the bench top: planks running across, lit from the window; the front edge in shadow
  const top = [[40, 520], [1880, 488], [1880, 846], [40, 846]];
  K.top = WC.shape([top], { tone: () => (x, y) => clamp(.86 - Math.hypot(x - 420, y - 560) / 1900 - (y - 500) / 1600), dir: -.017, sp: 9, lo: .28, hi: .95, seed: 60, seg: [80, 320], gap: [3, 14], halo: 0, jit: .02, reveal: { ...R, key: x => x / 1900 } });
  K.edge = WC.shape([[[40, 846], [1880, 846], [1880, 918], [40, 918]]], { tone: () => () => .32, dir: 0, sp: 7, lo: .25, seed: 61, seg: [30, 110], halo: 0 });
  K.edgeLine = WC.cutAlong([[52, 850], [1868, 850]], { w: 5, kind: 'u', seg: [260, 600], gap: [2, 6], seed: 62 });
  // on the bench: a burnisher and a planishing hammer (left), a bell stake (right), clear of the sackbut
  K.bench = [
    WC.shape([[[90, 760], [300, 728], [304, 742], [94, 776]], WC.rect(296, 722, 46, 26)], { light: LWIN, R: 8, sp: 4, dir: -.15, halo: 5, seed: 70 }),
    WC.shape([[[1580, 800], [1600, 610], [1640, 560], [1700, 548], [1760, 560], [1800, 610], [1820, 800]]], { light: LWIN, R: 60, sp: 6, dir: WC.dirRing(1700, 830, 1.3), halo: 6, seed: 72, lo: .3, seg: [20, 70] }),
  ];
  K.benchPlate = [[[1580, 800], [1600, 610], [1640, 560], [1700, 548], [1760, 560], [1800, 610], [1820, 800]]];
  return K;
}
let WS = null;
export function drawWorkshop(m, c, t, title = true) {
  const K = WS || (WS = buildWorkshop()), tb = [];
  block(m); clipIn(m);
  WC.drawStrokes(m, K.wall, { t });
  K.beam.draw(m, t); K.rail.draw(m, t);
  // window: the opening carved out first, the leading left standing
  const k = clamp(t / .5);
  if (k > 0) {
    m.save(); m.beginPath(); WC.pathOf(m, K.win); m.clip();
    m.fillStyle = '#fff'; m.globalAlpha = k; m.fillRect(100, 40, 400, 400); m.globalAlpha = 1;
    m.strokeStyle = '#000'; m.lineWidth = 5;
    for (let i = -8; i <= 8; i++) { m.beginPath(); m.moveTo(150 + i * 46, 64); m.lineTo(150 + i * 46 + 330, 394); m.stroke(); m.beginPath(); m.moveTo(450 - i * 46, 64); m.lineTo(450 - i * 46 - 330, 394); m.stroke(); }
    m.lineWidth = 14; m.beginPath(); m.moveTo(300, 64); m.lineTo(300, 394); m.moveTo(150, 250); m.lineTo(450, 250); m.stroke();
    m.restore();
    m.lineWidth = 16; m.strokeStyle = '#000'; m.beginPath(); WC.pathOf(m, K.win); m.stroke();
  }
  for (const x of K.tools) x.draw(m, t);
  K.top.draw(m, t); K.edge.draw(m, t); WC.drawStrokes(m, K.edgeLine, { t: t - .8 });
  WC.drawStrokes(m, K.rays, { t });
  for (const x of K.bench) x.draw(m, t - .9);
  if (t > 1.1) WC.plate(c, K.benchPlate, .55 * clamp((t - 1.1) / .3));
  m.restore();
  if (title && t > 1.2) tb.push(tablet(m, 'I · A Brass-Maker’s Workshop, Nuremberg', 960, 92, { size: 30 }));
  return tb;
}

// Plate II · the court of Burgundy: a minstrels' gallery, Gothic arcade, banners with the ragged saltire over the parapet
function pointedArch(a, b, ys, rk = .62, n = 22) {
  const w = b - a, r = w * rk, ca = (w / 2 - r) / r, pa = Math.acos(ca), pts = [];
  for (let i = 0; i <= n; i++) { const f = PI - (PI - pa) * i / n; pts.push([a + r + r * Math.cos(f), ys - r * Math.sin(f)]); }
  for (let i = 1; i <= n; i++) { const f = (PI - pa) * (1 - i / n); pts.push([b - r + r * Math.cos(f), ys - r * Math.sin(f)]); }
  return { pts: [[a, ys + 400], ...pts, [b, ys + 400]], apex: [(a + b) / 2, ys - r * Math.sin(pa)] };
}
function buildGallery() {
  const K = {}, LG = WC.light(-.7, -.4, .55);
  // far wall seen through the arches: dark, with faint courses
  const far = new WC.Region([WC.rect(40, 30, 1840, 740)], { res: 4 });
  K.far = WC.hatch(far, { dir: WC.dirAngle(0), tone: (x, y) => clamp(.58 - (y - 30) / 2400 + .08 * Math.sin(x * .004)), sp: 13, lo: .3, hi: 1, seed: 11, seg: [90, 300], gap: [10, 40], jit: .02, reveal: { t0: 0, t1: 1.0, key: x => x / 1900 } });
  // three bays: pointed arches springing at y 250 on two piers and the side walls
  const bays = [[52, 640], [640, 1280], [1280, 1868]];
  K.arches = bays.map(([a, b]) => pointedArch(a + 36, b - 36, 380));
  // the stone round each arch: spandrels as one shape with the arch openings cut out, hatched from the light
  const span = [WC.rect(40, 30, 1840, 720), ...K.arches.map(A => A.pts)];
  K.span = WC.shape(span, { light: LG, R: 30, sp: 6, dir: PI / 2, halo: 0, seed: 14, lo: .35, seg: [20, 80], reveal: { t0: .2, t1: 1.2, key: x => x / 1900 } });
  K.mould = K.arches.map((A, i) => WC.cutAlong(WC.offsetPoly(A.pts, -8).slice(1, -1), { w: 5, kind: 'u', seg: [200, 500], gap: [1, 3], seed: 15 + i, reveal: { t0: .5, t1: 1.1 } }));
  // tracery: a cusped trefoil in each arch head
  K.tref = K.arches.map((A, i) => { const [cx, cy] = [A.apex[0], A.apex[1] + 110], r = 40; const out = []; for (let k = 0; k < 3; k++) { const a = -PI / 2 + k * 2 * PI / 3; out.push(...WC.cutAlong(WC.ellipse(cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62, r * .5, r * .5, 28), { closed: true, w: 4, kind: 'u', seg: [400, 800], seed: 20 + i * 3 + k, reveal: { t0: .9, t1: 1.3 } })); } out.push(...WC.cutAlong(WC.ellipse(cx, cy, r * 1.3, r * 1.3, 36), { closed: true, w: 3.5, kind: 'u', seg: [400, 900], seed: 29 + i, reveal: { t0: .9, t1: 1.3 } })); return out; });
  // piers: clustered shafts, lit from the left
  K.piers = [640, 1280].map((x, i) => WC.shape([WC.rect(x - 34, 330, 68, 420)], { light: LG, R: 20, sp: 5, dir: PI / 2, halo: 6, seed: 33 + i, lo: .3, reveal: { t0: .3, t1: 1.0, key: (x, y) => y / 800 } }));
  K.shafts = [640, 1280].flatMap((x, i) => [-14, 14].flatMap((d, j) => WC.cutAlong([[x + d, 340], [x + d, 748]], { w: 3, kind: "k", seg: [120, 300], seed: 36 + i * 2 + j })));
  // the parapet: a rail and a row of quatrefoils
  K.par = WC.shape([WC.rect(40, 740, 1840, 178)], { light: LG, R: 16, sp: 6, dir: 0, halo: 0, seed: 40, lo: .35, seg: [40, 160], reveal: { t0: .3, t1: 1.1, key: x => x / 1900 } });
  K.rail = WC.cutAlong([[52, 760], [1868, 760]], { w: 7, kind: 'u', seg: [300, 700], seed: 41 });
  K.quat = [];
  for (let x = 140; x < 1860; x += 150) {
    const cx = x, cy = 840, r = 30;
    for (let k = 0; k < 4; k++) { const a = k * PI / 2; K.quat.push(WC.ellipse(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, r * .52, r * .52, 22)); }
  }
  // banners hung over the parapet: white field, the ragged saltire standing black, a swallowtail
  K.banners = [[150, 360], [1560, 1770]].map(([x0, x1]) => {
    const y0 = 752, y1 = 912, mx = (x0 + x1) / 2;
    return { field: [[x0, y0], [x1, y0], [x1, y1], [mx, y1 - 40], [x0, y1]], x0, x1, y0, y1 };
  });
  return K;
}
function raggedSaltire(m, x0, y0, x1, y1, seed) {
  // two crossed knotted staves: a thick bar each with stubs (the cut-off branches)
  const r = mulberry(seed), w = 20;
  for (const [a, b] of [[[x0 + 14, y0 + 12], [x1 - 14, y1 - 16]], [[x1 - 14, y0 + 12], [x0 + 14, y1 - 16]]]) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    m.save(); m.translate(a[0], a[1]); m.rotate(Math.atan2(dy, dx)); m.fillStyle = '#000'; m.fillRect(0, -w / 2, L, w);
    for (let s = 18; s < L - 12; s += 26 + r() * 8) { const side = r() < .5 ? -1 : 1; m.fillRect(s, side * w / 2 - (side < 0 ? 9 : 0), 10, 9); }
    m.restore();
  }
}
let GA = null;
export function drawGallery(m, c, t, title = true) {
  const K = GA || (GA = buildGallery()), tb = [];
  block(m); clipIn(m);
  WC.drawStrokes(m, K.far, { t });
  K.span.draw(m, t);
  K.mould.forEach(s => WC.drawStrokes(m, s, { t }));
  K.tref.forEach(s => WC.drawStrokes(m, s, { t }));
  K.par.draw(m, t); WC.drawStrokes(m, K.rail, { t: t - .6 });
  if (t > .8) { m.save(); m.globalAlpha = clamp((t - .8) / .3); WC.fillPoly(m, K.quat, '#fff', 'nonzero'); m.restore(); }
  for (const p of K.piers) p.draw(m, t);
  WC.drawStrokes(m, K.shafts, { t: t - .7 });
  if (t > 1.0) for (const [i, b] of K.banners.entries()) {
    const k = clamp((t - 1.0 - i * .1) / .3);
    m.save(); m.beginPath(); WC.pathOf(m, b.field); m.clip(); m.fillStyle = '#fff'; m.fillRect(b.x0, b.y0, (b.x1 - b.x0) * k, b.y1 - b.y0);
    if (k >= 1) raggedSaltire(m, b.x0, b.y0, b.x1, b.y1 - 20, 7 + i);
    m.restore();
    m.lineWidth = 6; m.strokeStyle = '#000'; m.beginPath(); WC.pathOf(m, b.field); m.stroke();
    m.fillStyle = '#000'; m.fillRect(b.x0 - 6, b.y0 - 8, b.x1 - b.x0 + 12, 12);
  }
  m.restore();
  if (title && t > 1.1) tb.push(tablet(m, 'II · The Court of Burgundy, 1400s', 960, 92, { size: 30 }));
  return tb;
}

// Plate III · a woodcut map of western Europe: land left white with a black coast, the sea in carved lines
let EU = null, MAPK = null;
export const MAPP = { lon0: -9.2, lat0: 57.5, sx: 33.5, sy: 44 };        // equirectangular, about 47° N
export const mapXY = (lon, lat) => [60 + (lon - MAPP.lon0) * MAPP.sx, 50 + (MAPP.lat0 - lat) * MAPP.sy];
export async function loadMap(url = 'europe.json') { if (!EU) EU = await fetch(url).then(r => r.json()); return EU; }
function buildMap() {
  const K = {};
  K.land = EU.map(r => r.map(([lo, la]) => mapXY(lo, la)));
  const sea = new WC.Region(c => { c.rect(40, 30, 1840, 888); for (const P of K.land) { c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); } }, { res: 4, bbox: [40, 30, 1880, 918] });
  // the sea: wavy carved lines, denser off the coast
  K.sea = WC.hatch(sea, { dir: (x, y) => .06 * Math.sin(x * .02 + y * .05), tone: (x, y) => clamp(.62 - .5 * sm(10, 70, sea.dist(x, y)) * .5), sp: 10, lo: .25, hi: .95, seed: 5, seg: [60, 260], gap: [6, 24], jit: .05, reveal: { t0: 0, t1: .9, key: x => x / 1900 } });
  K.coast = K.land.flatMap((P, i) => WC.cutAlong(WC.offsetPoly(P, -5), { closed: true, w: 4, kind: 'u', seg: [200, 600], gap: [0, 2], seed: 30 + i }));
  // mountains: little molehills along the Alps and the Pyrenees
  const hills = [[6.5, 45.6], [7.6, 46.1], [8.8, 46.4], [10.1, 46.5], [11.4, 46.7], [12.7, 46.9], [14.0, 47.0], [-1.2, 42.9], [.6, 42.7], [2.0, 42.6], [-4, 40.4], [-3, 40.6], [13.5, 42.3], [15.2, 40.9]];
  K.hills = hills.map(([lo, la]) => mapXY(lo, la));
  // towns: Nuremberg, London, Venice, Dijon (Burgundy)
  K.towns = [['Nuremberg', 11.08, 49.45], ['London', -.12, 51.5], ['Venice', 12.33, 45.44], ['Dijon', 5.04, 47.32]].map(([n, lo, la]) => [n, ...mapXY(lo, la)]);
  K.rose = WC.rays(1700, 190, { n: 16, r0: 10, r1: [60, 96], w: 7, jit: .2, kind: 'k', seed: 9 });
  return K;
}
export function drawMap(m, c, t, title = true) {
  const K = MAPK || (MAPK = buildMap()), tb = [];
  block(m); clipIn(m);
  m.fillStyle = '#fff'; m.beginPath(); for (const P of K.land) WC.pathOf(m, P); m.fill('nonzero');
  c.save(); c.beginPath(); c.rect(52, 42, 1816, 864); c.clip(); WC.plate(c, K.land, .22); c.restore();
  WC.drawStrokes(m, K.sea, { t });
  m.lineWidth = 7; m.strokeStyle = '#000'; m.beginPath(); for (const P of K.land) WC.pathOf(m, P); m.stroke();
  m.lineWidth = 3; m.strokeStyle = '#000';
  for (const [x, y] of K.hills) { m.beginPath(); m.moveTo(x - 16, y + 6); m.quadraticCurveTo(x, y - 18, x + 16, y + 6); m.stroke(); m.beginPath(); m.moveTo(x - 2, y - 4); m.lineTo(x + 6, y + 4); m.stroke(); }
  for (const [, x, y] of K.towns) { m.fillStyle = '#000'; m.beginPath(); m.arc(x, y, 7, 0, 7); m.fill(); m.fillStyle = '#fff'; m.beginPath(); m.arc(x, y, 3, 0, 7); m.fill(); }
  WC.drawStrokes(m, K.rose, { t: t - .6 });
  m.restore();
  if (title && t > .9) tb.push(tablet(m, 'III · Sackbut and Trombone', 960, 92, { size: 30 }));
  return tb;
}
export function mapLabels(m, t) {
  const tb = [];
  if (t > .4) tb.push(tablet(m, 'England · Sackbut', 330, 150, { size: 34 }));
  if (t > 1.4) tb.push(tablet(m, 'Italy · Trombone', 1180, 860, { size: 34 }));
  return tb;
}

// ───────────────────────── engraving ─────────────────────────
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
function sheetBase(g, { ox = 0 } = {}) {
  drawSheet(g, { plate: SHEET.plate });
}
// a ruled border (heavy + hairline) as plain strokes: it is the same on every sheet
function rule(g, [x0, y0, x1, y1]) {
  g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = 2.4; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = .8; g.strokeRect(x0 + 9, y0 + 9, x1 - x0 - 18, y1 - y0 - 18); g.restore();
}

// buildings for a town prospect: gabled houses, towers with spires, a church with a long roof
function house(ink, x, base, w, h, roofH, seed, light = [-.7, -.5]) {
  const R = mulberry(seed), wall = [[x, base], [x, base - h], [x + w / 2, base - h - roofH], [x + w, base - h], [x + w, base]];
  B.outline(ink, wall, { w: 1.3, light, run: 80 });
  // shaded flank: vertical hatch on the right half when the light comes from the left
  B.hatch(ink, [[[x + w * .55, base], [x + w * .55, base - h], [x + w, base - h], [x + w, base]]], { angle: PI / 2, spacing: 3.0, tone: () => .7, thr: .1, wMax: 1.3, seed });
  B.hatch(ink, [wall], { angle: 0, spacing: 4.2, tone: () => .3, thr: .1, wMax: .7, seed: seed + 9 });
  // roof: diagonal lines
  B.hatch(ink, [[[x, base - h], [x + w / 2, base - h - roofH], [x + w, base - h]]], { angle: -.9, spacing: 2.8, tone: () => .75, thr: .1, wMax: 1.2, seed: seed + 3 });
  // windows: small dark squares in rows
  const rows = Math.max(1, Math.floor(h / 34)), cols = Math.max(1, Math.floor(w / 26));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    if (R() < .25) continue;
    const wx = x + (j + .5) * w / cols - 4, wy = base - h + 12 + i * (h - 18) / rows;
    B.hatch(ink, [[[wx, wy], [wx + 8, wy], [wx + 8, wy + 12], [wx, wy + 12]]], { angle: .3, spacing: 1.6, tone: () => .9, thr: .1, wMax: 1, seed: seed + i * 7 + j });
  }
}
function tower(ink, x, base, w, h, spireH, seed, light = [-.7, -.5]) {
  B.outline(ink, [[x, base], [x, base - h], [x + w, base - h], [x + w, base]], { w: 1.4, light, run: 90 });
  B.hatch(ink, [[[x + w * .5, base], [x + w * .5, base - h], [x + w, base - h], [x + w, base]]], { angle: PI / 2, spacing: 2.8, tone: () => .75, thr: .1, wMax: 1.3, seed });
  B.hatch(ink, [[[x, base], [x, base - h], [x + w, base - h], [x + w, base]]], { angle: 0, spacing: 4, tone: () => .3, thr: .1, wMax: .7, seed: seed + 4 });
  const sp = [[x - 3, base - h], [x + w / 2, base - h - spireH], [x + w + 3, base - h]];
  B.outline(ink, sp, { w: 1.3, light, run: 60 });
  B.hatch(ink, [[[x + w / 2, base - h - spireH], [x + w + 3, base - h], [x + w / 2, base - h]]], { angle: PI / 2 - .12, spacing: 2.6, tone: () => .75, thr: .1, wMax: .9, seed: seed + 1 });
  // belfry openings
  for (let k = 0; k < 2; k++) { const ox = x + w * (.25 + k * .38), oy = base - h + 16; B.hatch(ink, [[[ox, oy], [ox + w * .18, oy], [ox + w * .18, oy + 26], [ox, oy + 26]]], { angle: .2, spacing: 1.6, tone: () => .95, thr: .1, wMax: 1.1, seed: seed + 5 + k }); }
  B.stroke(ink, [[x + w / 2, base - h - spireH], [x + w / 2, base - h - spireH - 22]], 1.1);
  B.stroke(ink, [[x + w / 2 - 7, base - h - spireH - 14], [x + w / 2 + 7, base - h - spireH - 14]], 1.0);
}
// Plate IV · a town prospect with churches (wide: it pans), and a dated scale in the bottom border
export const PROSPECT = { w: 3600, horizon: 640 };
let PR = null;
function buildProspect() {
  const ink = new B.Ink(), Wd = PROSPECT.w, hz = PROSPECT.horizon, R = mulberry(77);
  ink.group('sky');
  // sky: fine horizontal rules, denser toward the top, broken where clouds lie
  const clouds = [[500, 210, 260, 60], [1350, 160, 320, 70], [2300, 230, 280, 60], [3100, 170, 300, 70]];
  const inCloud = (x, y) => clouds.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1);
  for (let y = 76; y < hz - 70; y += 5.2) {
    const k = 1 - (y - 76) / (hz - 146), wv = .25 + .75 * k * k;
    const pts = [], ws = [];
    for (let x = 96; x <= Wd - 96; x += 6) { pts.push([x, y + Math.sin(x * .003 + y) * .4]); ws.push(inCloud(x, y) ? 0 : wv * (.85 + .3 * B.noise1(x * .01 + y, 3))); }
    ink.add(pts, ws);
  }
  for (const [cx, cy, rx, ry] of clouds) B.outline(ink, B.ellipsePts(cx, cy, rx, ry * .8, 0, 60).map(([x, y]) => [x, y + Math.sin(x * .05) * 6]), { w: .9, vary: .6, light: [-.3, -1] });
  ink.group('town');
  // far hills
  const hill = []; for (let x = 96; x <= Wd - 96; x += 12) hill.push([x, hz - 150 - 40 * B.noise1(x * .004, 9) - 30 * Math.sin(x * .0016)]);
  B.stroke(ink, hill, .9, { taper: 40 });
  B.hatch(ink, [[...hill, [Wd - 96, hz], [96, hz]]], { angle: .05, spacing: 3.6, tone: () => .3, thr: .1, wMax: .6, seed: 12 });
  // rows of houses with churches between them
  const churches = [420, 1180, 2620, 3250];
  let x = 110;
  while (x < Wd - 160) {
    const ch = churches.find(c => Math.abs(c - x) < 90);
    if (ch) { tower(ink, ch - 30, hz, 60, 190 + R() * 60, 120 + R() * 50, 300 + ch); x = ch + 95; continue; }
    if (Math.abs(x - 1900) < 140) {   // the great church: nave with a long roof, two west towers
      const cx0 = 1780; house(ink, cx0 + 70, hz, 230, 150, 70, 1901);
      tower(ink, cx0, hz, 70, 290, 150, 1902); tower(ink, cx0 + 300, hz, 70, 290, 150, 1903);
      x = cx0 + 390; continue;
    }
    const w = 44 + R() * 40, h = 50 + R() * 60, rh = 26 + R() * 22;
    house(ink, x, hz, w, h, rh, Math.floor(x));
    x += w + 2 + R() * 6;
  }
  // the town wall in front, then the river
  ink.group('front');
  B.outline(ink, [[96, hz], [Wd - 96, hz], [Wd - 96, hz + 30], [96, hz + 30]], { w: 1.4, light: [-.3, -1] });
  B.hatch(ink, [[[96, hz], [Wd - 96, hz], [Wd - 96, hz + 30], [96, hz + 30]]], { angle: 0, spacing: 3.2, tone: () => .45, thr: .1, wMax: .9, seed: 41 });
  for (let y = hz + 44; y < 900; y += 7) {
    const pts = [], ws = [];
    for (let xx = 96; xx <= Wd - 96; xx += 8) { pts.push([xx, y + Math.sin(xx * .02 + y * .3) * 1.2]); ws.push(B.noise1(xx * .012 + y * .7, 5) < .42 ? 0 : .55 + .5 * (y - hz) / 300); }
    ink.add(pts, ws);
  }
  ink.schedule('sky', 0, .9, { conc: 40 }); ink.schedule('town', .2, 1.5, { conc: 60 }); ink.schedule('front', .6, 1.4, { conc: 30 });
  ink.build();
  return { ink };
}
// pan: sheet x of the frame's left edge (0 … PROSPECT.w − W)
export function drawProspect(g, t, pan, { title = true } = {}) {
  const K = PR || (PR = buildProspect()), tb = [];
  sheetBase(g);
  g.save(); g.beginPath(); g.rect(SHEET.border[0] + 12, SHEET.border[1] + 12, SHEET.border[2] - SHEET.border[0] - 24, 900 - SHEET.border[1] - 12); g.clip();
  g.translate(-pan, 0); K.ink.draw(g, t, { view: [pan - 20, 0, pan + W + 20, H] });
  g.restore();
  rule(g, SHEET.border);
  g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(SHEET.border[0] + 9, 900); g.lineTo(SHEET.border[2] - 9, 900); g.stroke(); g.restore();
  return tb;
}

// Plate V · an engraved music page: three staves, alto, tenor and bass clefs, the chord
export const MUSIC = { x0: 1330, x1: 1786, gap: 17, staves: [{ y: 268, clef: 'bass' }, { y: 548, clef: 'tenor' }, { y: 828, clef: 'alto' }] };
export const staffY = (s, line) => s.y - (line - 1) * MUSIC.gap;            // line 1 = bottom … 5 = top
export function drawMusic(g, t, o = {}) {
  sheetBase(g);
  const k = clamp(t / .9);
  g.save(); g.strokeStyle = EPAL.ink; g.fillStyle = EPAL.ink;
  for (const [i, s] of MUSIC.staves.entries()) {
    const kk = clamp(k * 1.6 - i * .3), x1 = lerp(MUSIC.x0, MUSIC.x1, kk);
    if (kk <= 0) continue;
    g.lineWidth = 1.1; for (let l = 1; l <= 5; l++) { const y = staffY(s, l); g.beginPath(); g.moveTo(MUSIC.x0, y); g.lineTo(x1, y); g.stroke(); }
    if (kk >= 1) {
      g.lineWidth = 1.4; for (const x of [MUSIC.x0, MUSIC.x1]) { g.beginPath(); g.moveTo(x, staffY(s, 1)); g.lineTo(x, staffY(s, 5)); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(MUSIC.x1 - 4, staffY(s, 1)); g.lineTo(MUSIC.x1 - 4, staffY(s, 5)); g.stroke();
      g.font = `${MUSIC.gap * 4}px "Noto Music"`; g.textBaseline = 'alphabetic';
      // bass clef on line 4; C clef centred on line 3 (alto) or line 4 (tenor)
      if (s.clef === 'bass') g.fillText('\u{1D122}', MUSIC.x0 + 16, staffY(s, 4) + MUSIC.gap);
      else g.fillText('\u{1D121}', MUSIC.x0 + 16, staffY(s, s.clef === 'alto' ? 3 : 4) + MUSIC.gap * 2);
      // C major: no key signature; common time
      g.fillText('\u{1D134}', MUSIC.x0 + 100, staffY(s, 3) + MUSIC.gap);
    }
  }
  g.restore();
  rule(g, SHEET.border);
  return [];
}
// a whole note at staff position p (0 = bottom line, 1 = first space, …); ledger lines drawn as needed
export function wholeNote(g, s, x, p, a = 1) {
  const y = s.y - p * MUSIC.gap / 2, r = MUSIC.gap * .62;
  g.save(); g.globalAlpha = a; g.fillStyle = EPAL.ink; g.strokeStyle = EPAL.ink;
  g.beginPath(); g.ellipse(x, y, r * 1.35, r * .9, 0, 0, 7); g.fill();
  g.fillStyle = EPAL.paper; g.beginPath(); g.ellipse(x + 1, y, r * .62, r * .5, -.75, 0, 7); g.fill();
  g.lineWidth = 1.2;
  for (let q = -2; q >= p; q -= 2) { g.beginPath(); g.moveTo(x - r * 2.1, s.y - q * MUSIC.gap / 2); g.lineTo(x + r * 2.1, s.y - q * MUSIC.gap / 2); g.stroke(); }
  for (let q = 10; q <= p; q += 2) { g.beginPath(); g.moveTo(x - r * 2.1, s.y - q * MUSIC.gap / 2); g.lineTo(x + r * 2.1, s.y - q * MUSIC.gap / 2); g.stroke(); }
  g.restore();
}

// Plate VI · a maker's plate: border, a cartouche with the maker's name; the roundel is drawn by the film over the valve
export function drawMaker(g, t) {
  sheetBase(g); rule(g, SHEET.border);
  return [];
}

// Plate VII · a concert hall: coffered ceiling, columns in perspective, the organ at the far end
let HALL = null;
function buildHall() {
  const ink = new B.Ink(), E = [990, 250, 1590, 660], F = [84, 60, 1836, 1020];
  // a point on the hall's box: depth u (0 front … 1 end wall), side (-1 left, 1 right), height v (0 floor … 1 ceiling)
  const P = (u, side, v) => { const x0 = side < 0 ? lerp(F[0], E[0], u) : lerp(F[2], E[2], u), yb = lerp(F[3], E[3], u), yt = lerp(F[1], E[1], u); return [x0, lerp(yb, yt, v)]; };
  const U = k => 1 - Math.pow(.72, k);                     // depth of the k-th bay (perspective spacing)
  ink.group('a');
  // ceiling: coffers (ribs across, ribs along), mid tone
  const ceil = [[F[0], F[1]], [F[2], F[1]], [E[2], E[1]], [E[0], E[1]]];
  B.hatch(ink, [ceil], { angle: 0, spacing: 4.6, tone: (x, y) => .5 + .2 * (1 - (y - F[1]) / (E[1] - F[1])), thr: .15, wMax: 1.0, seed: 3 });
  for (let k = 0; k <= 8; k++) { const u = U(k * .7); B.stroke(ink, [P(u, -1, 1), P(u, 1, 1)], 1.6, { taper: 30 }); }
  for (let i = 0; i <= 8; i++) { const a = [lerp(F[0], F[2], i / 8), F[1]], b = [lerp(E[0], E[2], i / 8), E[1]]; B.stroke(ink, [a, b], 1.4, { taper: 30 }); }
  // floor: boards converging, darker toward the front
  const floor = [[F[0], F[3]], [F[2], F[3]], [E[2], E[3]], [E[0], E[3]]];
  B.hatch(ink, [floor], { angle: 0, spacing: 4.2, tone: (x, y) => .25 + .45 * (y - E[3]) / (F[3] - E[3]), thr: .2, wMax: 1.1, seed: 5 });
  for (let i = 0; i <= 16; i++) B.stroke(ink, [[lerp(E[0], E[2], i / 16), E[3]], [lerp(F[0] - 400, F[2] + 400, i / 16), F[3]]], .8, { taper: 40 });
  // side walls: dark between the columns, two tiers of arched openings (balcony and windows above)
  for (const side of [-1, 1]) {
    const wall = [P(0, side, 0), P(0, side, 1), P(1, side, 1), P(1, side, 0)];
    B.hatch(ink, [wall], { angle: PI / 2, spacing: 4, tone: () => .62, thr: .1, wMax: 1.2, seed: side > 0 ? 7 : 8 });
    // balcony front: a pale band at v ≈ .42 with a dark underside
    const bal = [P(0, side, .40), P(0, side, .47), P(1, side, .47), P(1, side, .40)];
    B.outline(ink, bal, { w: 1.2, run: 0 });
    B.hatch(ink, [[P(0, side, .37), P(0, side, .40), P(1, side, .40), P(1, side, .37)]], { angle: 0, spacing: 2.6, tone: () => .9, thr: .1, wMax: 1.3, seed: 11 });
    // columns in front of the wall: round shafts, lit from the left
    for (let k = 0; k < 7; k++) {
      const u = U(k + .3), [xb, yb] = P(u, side, 0), [, yt] = P(u, side, 1), w = 64 * (1 - u * .85);
      const x = xb + side * -w * .2, Pc = [[x - w / 2, yb], [x - w / 2, yt], [x + w / 2, yt], [x + w / 2, yb]];
      // knock the wall back where the column stands
      B.outline(ink, Pc, { w: 1.6 * (1 - u * .6), light: [-.7, -.4], run: 0 });
      B.hatch(ink, [Pc], { angle: PI / 2, spacing: Math.max(2, 3.6 * (1 - u * .6)), tone: xx => clamp(.12 + .85 * Math.pow((xx - (x - w / 2)) / w, 1.4)), thr: .18, wMax: 1.5 * (1 - u * .5), seed: 90 + k * 2 + (side > 0 ? 1 : 0) });
      B.outline(ink, [[x - w * .62, yt], [x + w * .62, yt], [x + w * .62, yt + w * .3], [x - w * .62, yt + w * .3]], { w: 1.2, run: 0 });
      B.outline(ink, [[x - w * .62, yb - w * .3], [x + w * .62, yb - w * .3], [x + w * .62, yb], [x - w * .62, yb]], { w: 1.2, run: 0 });
    }
  }
  ink.group('b');
  // the end wall, mid tone, with the organ's case left pale and its pipes shaded as cylinders
  B.hatch(ink, [[[E[0], E[1]], [E[2], E[1]], [E[2], E[3]], [E[0], E[3]]]], { angle: .1, spacing: 3.6, tone: () => .55, thr: .1, wMax: 1, seed: 21, excl: [[[1100, 300], [1480, 300], [1480, 640], [1100, 640]]] });
  const ox = (E[0] + E[2]) / 2, oy = 620, n = 23;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(i - (n - 1) / 2), h = 290 - d * 13 + (i % 2 ? -18 : 0), x = ox + (i - (n - 1) / 2) * 15, w = 12;
    const Pp = [[x - w / 2, oy], [x - w / 2, oy - h], [x + w / 2, oy - h], [x + w / 2, oy]];
    B.outline(ink, Pp, { w: .9, light: [-.7, -.4], run: 0 });
    B.hatch(ink, [Pp], { angle: PI / 2, spacing: 2.1, tone: xx => clamp(.1 + .9 * (xx - (x - w / 2)) / w), thr: .35, wMax: .9, seed: 200 + i });
    B.stroke(ink, [[x - w / 2, oy - 18], [x, oy - 27], [x + w / 2, oy - 18]], .9);
  }
  B.outline(ink, [[1100, 640], [1100, 300], [1480, 300], [1480, 640]], { w: 1.4, run: 0 });
  ink.schedule('a', 0, 1.0, { conc: 60 }); ink.schedule('b', .4, 1.3, { conc: 40 }); ink.build();
  return { ink };
}
export function drawHall(g, t) {
  const K = HALL || (HALL = buildHall());
  sheetBase(g);
  g.save(); g.beginPath(); g.rect(SHEET.border[0] + 12, SHEET.border[1] + 12, SHEET.border[2] - SHEET.border[0] - 24, SHEET.border[3] - SHEET.border[1] - 24); g.clip();
  K.ink.draw(g, t); g.restore();
  rule(g, SHEET.border);
  return [];
}

// ───────────────────────── art deco ─────────────────────────
export const DECO = { ...D.C, accent: '#c23a4e' };
let SKY = null;
function skyline() {
  if (SKY) return SKY;
  const R = mulberry(19), out = [];
  for (const side of [-1, 1]) {
    let x = side < 0 ? -20 : 1940;
    for (let i = 0; i < 5; i++) {
      const w = 120 + R() * 80, h = 230 + R() * 240 * (1 - i * .12), steps = 2 + Math.floor(R() * 2);
      const x0 = side < 0 ? x : x - w, base = 1080;
      let xl = x0, xr = x0 + w, y = base - h;
      const Lp = [[xl, base], [xl, y]], Rp = [[xr, base], [xr, y]];
      for (let s = 0; s < steps; s++) { const sw = (xr - xl) * .17, sh = 30 + R() * 34; xl += sw; xr -= sw; Lp.push([xl, y], [xl, y - sh]); Rp.push([xr, y], [xr, y - sh]); y -= sh; }
      const mid = (xl + xr) / 2;
      if (R() < .5) Lp.push([mid, y - 50 - R() * 40]);
      out.push({ pts: [...Lp, ...Rp.reverse()], x0, w, top: y });
      x += side * w * (.72 + R() * .2);
    }
  }
  out.sort((a, b) => a.top - b.top);
  return SKY = out;
}
// the poster: lacquer black, a gold sunburst from the centre, setback towers at the sides, a double keyline frame
export function drawDeco(g, t, { cx = 960, cy = 560, sheen = .4 } = {}) {
  const k = clamp(t / 1.2);
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 1200); gr.addColorStop(0, '#1b140d'); gr.addColorStop(.55, D.C.black); gr.addColorStop(1, D.C.ink);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  D.sunburst(g, cx, cy, { rays: 64, r0: 150, r1: 1250 * D.eo(k), mode: 'both', w: 2.2, alpha: .55, colorA: 'rgba(201,162,75,.06)', sheen });
  for (const b of skyline()) {
    D.airbrush(g, b.pts, { base: '#1d1712', dark: '#070504', light: '#3a2c1d', dir: -2.3, rim: 1.5, rimColor: D.C.gold1 });
    // window slits
    g.save(); g.fillStyle = 'rgba(243,217,139,.16)';
    for (let y = b.top + 30; y < 1060; y += 34) for (let x = b.x0 + 16; x < b.x0 + b.w - 16; x += 22) if (D.hash(x * 3.1 + y) > .55) g.fillRect(x, y, 6, 14);
    g.restore();
  }
  // frame: a double gold keyline with stepped corners
  const f = [[40, 30], [1880, 30], [1880, 1050], [40, 1050]];
  D.gline(g, f, { w: 2.4, closed: true, part: D.eo(clamp(t / .9)), sheen });
  D.gline(g, [[54, 44], [1866, 44], [1866, 1036], [54, 1036]], { w: 1, closed: true, part: D.eo(clamp((t - .2) / .9)), sheen: sheen + .2 });
  return [];
}
