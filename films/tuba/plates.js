// The period plates behind the tuba film's instruments: 2D scenes in screen space (1920×1080), drawn with the library's
// woodcut (wc/) and engraving (eng/) engines. Each plate draws into the canvases the compositor reads (post.js):
// woodcut → mask A (black wood, white cuts) + colour plate B (alpha); engraving → sheet A (paper + ink) and paper P.
// A plate carves or engraves itself over its reveal, then is served from its cache.
import * as WC from './wc/index.js';
import * as B from './eng/burin.js';
import { drawSheet, paperTexture, PAL as EPAL } from './eng/plate.js';
import { clamp, lerp, mulberry } from '/core/lib.js';

export const W = 1920, H = 1080, PI = Math.PI;
export const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ───────────────────────── woodcut ─────────────────────────
// the serpent is wood, not brass: its one colour plate is a warm umber
export const WOOD = { block: [40, 30, 1880, 918], ink: '#14110d', paper: '#efe8d8', umber: '#9a6236' };
export const FELL = '"IM Fell English"', FELLSC = '"IM Fell English SC"';
const LWIN = WC.light(-.62, -.55, .56);           // the window, upper left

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
function pointedArch(a, b, ys, rk = .62, n = 22) {
  const w = b - a, r = w * rk, ca = (w / 2 - r) / r, pa = Math.acos(ca), pts = [];
  for (let i = 0; i <= n; i++) { const f = PI - (PI - pa) * i / n; pts.push([a + r + r * Math.cos(f), ys - r * Math.sin(f)]); }
  for (let i = 1; i <= n; i++) { const f = (PI - pa) * (1 - i / n); pts.push([b - r + r * Math.cos(f), ys - r * Math.sin(f)]); }
  return { pts, apex: [(a + b) / 2, ys - r * Math.sin(pa)] };
}

// The church floor is laid out from the film's camera (film.js fills FLOOR before the first frame): the joints between
// the flagstones are the projections of a 0.5 m grid on the ground the serpent lies on, so the model sits on the floor.
export const FLOOR = { base: 360, joints: [] };

// Plate I · a Gothic church at Auxerre: the floor of the choir, piers and a blind arcade, a lancet window whose light
// is carved across the floor, and a lectern with a great choir book. The serpent lies on the floor (the 3D model).
function buildChurch() {
  const K = {}, R = { t0: 0, t1: 1.6 }, base = FLOOR.base;
  // back wall: coursed stone, lit toward the window
  const wall = new WC.Region([WC.rect(40, 30, 1840, base - 30)], { res: 4 });
  K.wall = WC.hatch(wall, { dir: WC.dirAngle(0), tone: (x, y) => clamp(.66 - Math.hypot(x - 280, y - 200) / 1700 + .06 * Math.sin(y * .11)), sp: 11, lo: .3, hi: 1, seed: 31, seg: [50, 180], gap: [8, 26], jit: .02, reveal: { ...R, key: x => x / 1900 } });
  // blind arcade between the piers: pointed recesses, darker
  K.arcade = [];
  for (const [a, b] of [[640, 900], [960, 1220], [1500, 1760]]) {
    const A = pointedArch(a, b, 190), P = [[a, base - 18], ...A.pts, [b, base - 18]];
    K.arcade.push({ P, cut: WC.cutAlong(WC.offsetPoly(P, -7), { closed: true, w: 5, kind: 'u', seg: [200, 500], gap: [1, 3], seed: 60 + a, reveal: { t0: .5, t1: 1.1 } }) });
  }
  // piers: clustered shafts rising out of the frame, with a moulded base on the floor line
  K.piers = [560, 1300].map((x, i) => WC.shape([WC.rect(x - 42, 30, 84, base - 20), WC.rect(x - 58, base - 46, 116, 40)], { light: LWIN, R: 22, sp: 5, dir: PI / 2, halo: 6, seed: 33 + i, lo: .3, reveal: { t0: .3, t1: 1.0, key: (x, y) => y / 800 } }));
  K.shafts = [560, 1300].flatMap((x, i) => [-18, 0, 18].flatMap((d, j) => WC.cutAlong([[x + d, 40], [x + d, base - 50]], { w: 3, kind: 'k', seg: [120, 300], seed: 36 + i * 3 + j })));
  // the lancet window (upper left): a pointed opening carved white, leaded in lozenges, a mullion
  const wx0 = 170, wx1 = 410, ws = 190, A = pointedArch(wx0, wx1, ws, .62, 26);
  K.win = [[wx0, base - 40], ...A.pts, [wx1, base - 40]];
  K.wc = [(wx0 + wx1) / 2, (ws + base) / 2];
  // its light, carved in rays across the floor toward the lower right (the side the 3D light comes from)
  K.rays = WC.rays(K.wc[0], base - 60, { n: 15, r0: 120, r1: [520, 1150], a0: .22, a1: .95, w: 13, jit: .5, kind: 'u', seed: 21, reveal: { t0: .1, t1: .9 } });
  // the floor: flagstones, a mid tone, brighter where the window's light falls
  const floorP = [[40, base], [1880, base], [1880, 918], [40, 918]];
  const fl = new WC.Region([floorP], { res: 4 });
  K.floor = WC.hatch(fl, { dir: WC.dirAngle(-.03), tone: (x, y) => clamp(.42 + .3 * Math.exp(-(((x - 700 - (y - base) * .6) / 520) ** 2)) - .1 * (918 - y) / 600), sp: 9, lo: .26, hi: .92, seed: 60, seg: [60, 260], gap: [3, 14], jit: .02, reveal: { ...R, key: x => x / 1900 } });
  K.joints = FLOOR.joints.flatMap((seg, i) => WC.cutAlong(seg, { w: 4, kind: 'u', seg: [200, 600], gap: [1, 4], seed: 80 + i, reveal: { t0: .6, t1: 1.3 } }));
  K.baseLine = WC.cutAlong([[52, base + 2], [1868, base + 2]], { w: 6, kind: 'u', seg: [300, 700], gap: [2, 6], seed: 62 });
  // the lectern (right): a desk on a turned post with a trefoil foot; on it the great choir book, open
  const lx = 1640;
  K.post = WC.shape([[[lx - 16, 528], [lx + 16, 528], [lx + 20, 600], [lx + 13, 640], [lx + 22, 700], [lx + 14, 760], [lx + 24, 830], [lx - 24, 830], [lx - 14, 760], [lx - 22, 700], [lx - 13, 640], [lx - 20, 600]]], { light: LWIN, R: 14, sp: 4, dir: PI / 2, halo: 5, seed: 70, lo: .35 });
  K.foot = WC.shape([[[lx - 120, 878], [lx - 90, 840], [lx - 26, 824], [lx + 26, 824], [lx + 90, 840], [lx + 120, 878], [lx + 40, 868], [lx, 884], [lx - 40, 868]]], { light: LWIN, R: 18, sp: 5, dir: 0, halo: 6, seed: 71, lo: .3 });
  K.desk = [[lx - 200, 470], [lx + 200, 470], [lx + 186, 530], [lx - 186, 530]];
  K.deskS = WC.shape([K.desk], { light: LWIN, R: 10, sp: 5, dir: 0, halo: 6, seed: 72, lo: .3 });
  // the book: two pages (cut white), four-line staves and square notes standing black, the gutter
  K.pages = [[[lx - 186, 392], [lx - 4, 404], [lx - 4, 478], [lx - 196, 470]], [[lx + 4, 404], [lx + 186, 392], [lx + 196, 470], [lx + 4, 478]]];
  const rnd = mulberry(17), notes = [];
  for (const [p, sx] of [[0, -1], [1, 1]]) for (let r = 0; r < 2; r++) {
    const y0 = 414 + r * 30;
    for (let k = 0; k < 7; k++) { const x = lx + sx * (24 + k * 22) - (sx < 0 ? 8 : 0); notes.push([x, y0 + Math.floor(rnd() * 4) * 4 - 2]); }
  }
  K.notes = notes;
  return K;
}
let CH = null;
export function drawChurch(m, c, t, { title = true, tag = -1 } = {}) {
  const K = CH || (CH = buildChurch()), tb = [], base = FLOOR.base;
  block(m); clipIn(m);
  WC.drawStrokes(m, K.wall, { t });
  for (const a of K.arcade) { if (t > .45) { m.save(); m.globalAlpha = clamp((t - .45) / .3); WC.fillPoly(m, [a.P], '#000'); m.restore(); } WC.drawStrokes(m, a.cut, { t }); }
  for (const p of K.piers) p.draw(m, t);
  WC.drawStrokes(m, K.shafts, { t: t - .7 });
  // the window: its opening carved out first, the leading left standing
  const k = clamp(t / .5);
  if (k > 0) {
    m.save(); m.beginPath(); WC.pathOf(m, K.win); m.clip();
    m.fillStyle = '#fff'; m.globalAlpha = k; m.fillRect(150, 40, 300, base); m.globalAlpha = 1;
    m.strokeStyle = '#000'; m.lineWidth = 5;
    for (let i = -8; i <= 8; i++) { m.beginPath(); m.moveTo(170 + i * 40, 60); m.lineTo(170 + i * 40 + 300, 360); m.stroke(); m.beginPath(); m.moveTo(410 - i * 40, 60); m.lineTo(410 - i * 40 - 300, 360); m.stroke(); }
    m.lineWidth = 14; m.beginPath(); m.moveTo(290, 60); m.lineTo(290, base); m.stroke();
    m.restore();
    m.lineWidth = 16; m.strokeStyle = '#000'; m.beginPath(); WC.pathOf(m, K.win); m.stroke();
  }
  WC.drawStrokes(m, K.floor, { t });
  WC.drawStrokes(m, K.joints, { t });
  WC.drawStrokes(m, K.baseLine, { t: t - .5 });
  WC.drawStrokes(m, K.rays, { t });
  // the lectern and its book (cut after the room)
  const tl = t - .8;
  if (tl > 0) {
    K.foot.draw(m, tl); K.post.draw(m, tl); K.deskS.draw(m, tl);
    const kb = clamp(tl / .4);
    m.save(); m.globalAlpha = kb; WC.fillPoly(m, K.pages, '#fff', 'nonzero'); m.restore();
    if (kb >= 1) {
      m.strokeStyle = '#000'; m.lineWidth = 1.6;
      for (const sx of [-1, 1]) for (let r = 0; r < 2; r++) for (let l = 0; l < 4; l++) {
        const y = 408 + r * 30 + l * 5; m.beginPath(); m.moveTo(1640 + sx * 14, y + 2); m.lineTo(1640 + sx * 180, y - 4); m.stroke();
      }
      m.fillStyle = '#000'; for (const [x, y] of K.notes) m.fillRect(x, y, 8, 7);
      m.lineWidth = 4; m.beginPath(); m.moveTo(1640, 402); m.lineTo(1640, 480); m.stroke();
    }
    // the colour plate prints the lectern's wood and the book's binding
    if (tl > .3) { const a = .5 * clamp((tl - .3) / .3); WC.plate(c, [K.desk], a); WC.plate(c, K.foot.polys, a); WC.plate(c, K.post.polys, a); }
  }
  m.restore();
  if (title && t > 1.2) tb.push(tablet(m, 'I · The Serpent, Auxerre, Late 1500s', 960, 92, { size: 30 }));
  return tb;
}
// the serpent's measure, carved on its own tablet in the block's lower margin
export function serpentTablet(m, t) {
  if (t <= 0) return [];
  return [tablet(m, '2.2 m · Six Finger Holes', 1130, 872, { size: 30 })];
}

// ───────────────────────── engraving ─────────────────────────
export const SHEET = { plate: [56, 34, 1864, 1046], border: [84, 60, 1836, 1020] };
let PAPER = null;
export function paperCanvas() {
  if (PAPER) return PAPER;
  const [c, g] = canvas(); g.fillStyle = EPAL.paper; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.drawImage(paperTexture(W, H), 0, 0); PAPER = c; return c;
}
// a blank sheet (paper and plate tone): cartouches over busy plates are cut back to it
let CLEAN = null;
export function cleanSheet() { if (!CLEAN) { const [c, g] = canvas(); sheetBase(g); CLEAN = c; } return CLEAN; }
function sheetBase(g) { drawSheet(g, { plate: SHEET.plate }); }
function rule(g, [x0, y0, x1, y1]) {
  g.save(); g.strokeStyle = EPAL.ink; g.lineWidth = 2.4; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = .8; g.strokeRect(x0 + 9, y0 + 9, x1 - x0 - 18, y1 - y0 - 18); g.restore();
}
// the detail figures of the two patent sheets, in a ruled panel at the lower right
export const DETAIL = [1236, 598, 1790, 902];
function panel(ink, [x0, y0, x1, y1]) {
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 1.1, run: 0, vary: .2 });
}
// Fig. 2 of the ophicleide patent: a length of the body in section, a wide hole with its raised rim, the key's pad lifted
// off it on a lever that turns on a pillar; the air leaves through the hole (dotted)
let FIGK = null;
function buildKeyFig() {
  const ink = new B.Ink(), [x0, y0, x1, y1] = DETAIL;
  ink.group('a');
  panel(ink, DETAIL);
  const top = 780, bot = 858, xa = x0 + 40, xb = x1 - 40, hx0 = 1500, hx1 = 1572;
  // the walls of the tube, cut through: two thin strips, hatched across (the section)
  for (const [ya, yb] of [[top - 8, top], [bot, bot + 8]]) {
    const L = [[xa, ya], [hx0, ya], [hx0, yb], [xa, yb]], Rr = [[hx1, ya], [xb, ya], [xb, yb], [hx1, yb]];
    for (const P of ya < top + 1 ? [L, Rr] : [[[xa, ya], [xb, ya], [xb, yb], [xa, yb]]]) { B.outline(ink, P, { w: 1.1, run: 0, vary: .3 }); B.hatch(ink, [P], { angle: -.8, spacing: 2.6, tone: () => .8, thr: .1, wMax: 1, seed: 4 + ya }); }
  }
  // the bore: fine horizontal lines, lighter toward the middle
  B.hatch(ink, [[[xa, top + 2], [xb, top + 2], [xb, bot - 2], [xa, bot - 2]]], { angle: 0, spacing: 3.4, tone: (x, y) => .2 + .5 * Math.abs(y - (top + bot) / 2) / ((bot - top) / 2), thr: .15, wMax: .8, seed: 7 });
  // the hole's raised rim (the chimney)
  for (const x of [hx0, hx1]) { const P = [[x - 6, top - 26], [x, top - 26], [x, top], [x - 6, top]].map(([px, py]) => [x === hx1 ? px + 6 : px, py]); B.outline(ink, P, { w: 1.1, run: 0 }); B.hatch(ink, [P], { angle: -.8, spacing: 2.4, tone: () => .85, thr: .1, wMax: 1, seed: 11 + x }); }
  ink.group('b');
  // the pillar, the lever and the pad (lifted 14°)
  const px = 1330, py = top - 8;
  const pil = [[px - 7, py], [px - 7, py - 54], [px + 7, py - 54], [px + 7, py]];
  B.outline(ink, pil, { w: 1.2, run: 0 }); B.hatch(ink, [pil], { angle: PI / 2, spacing: 2.2, tone: x => clamp(.2 + .8 * (x - px + 7) / 14), thr: .2, wMax: 1, seed: 13 });
  B.outline(ink, B.ellipsePts(px, py - 50, 6, 6, 0, 24), { w: 1, run: 0 });
  const a = -.24, ca = Math.cos(a), sa = Math.sin(a), rot = ([x, y]) => [px + x * ca - y * sa, py - 50 + x * sa + y * ca];
  const lever = [[-40, -4], [250, -4], [250, 4], [-40, 4]].map(rot);
  B.outline(ink, lever, { w: 1.2, run: 0 }); B.hatch(ink, [lever], { angle: a, spacing: 2, tone: () => .6, thr: .1, wMax: .9, seed: 15 });
  const pad = [[150, 4], [250, 4], [246, 26], [154, 26]].map(rot);
  B.outline(ink, pad, { w: 1.4, run: 0 }); B.hatch(ink, [pad], { angle: a + PI / 2, spacing: 2.2, tone: () => .7, thr: .1, wMax: 1.1, seed: 16 });
  // the spring under the lever's tail
  const sp = []; for (let i = 0; i <= 24; i++) sp.push([px - 30 + Math.sin(i * 1.3) * 5, py - 10 - i * 1.2]); B.stroke(ink, sp, .9);
  // the air leaving through the open hole: a dotted path
  ink.group('c');
  for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(1420, 1536, u), y = lerp((top + bot) / 2, top - 40 - 40 * u * u, u); ink.dot(x + (u > .55 ? 22 * (u - .55) : 0), y, 1.6); }
  ink.schedule('a', 0, .7, { conc: 30 }); ink.schedule('b', .4, 1.0, { conc: 20 }); ink.schedule('c', .9, 1.2, { conc: 9 }); ink.build();
  return { ink };
}
// Fig. 2 of the Berlin patent: one valve in elevation, the piston pressed, the air turned through its loop (dotted)
let FIGV = null;
function buildValveFig() {
  const ink = new B.Ink(), [x0, y0, x1, y1] = DETAIL;
  ink.group('a');
  panel(ink, DETAIL);
  const cx = 1400, cy0 = 680, cy1 = 820, r = 34;
  // the casing: a short, wide cylinder, shaded round
  const cas = [[cx - r, cy0], [cx + r, cy0], [cx + r, cy1], [cx - r, cy1]];
  B.outline(ink, cas, { w: 1.4, run: 0 }); B.hatch(ink, [cas], { angle: PI / 2, spacing: 2.4, tone: x => clamp(.08 + .9 * Math.pow((x - cx + r) / (2 * r), 1.5)), thr: .15, wMax: 1.3, seed: 21 });
  for (const y of [cy0 + 10, cy1 - 10]) B.stroke(ink, [[cx - r, y], [cx + r, y]], 1, { taper: 4 });
  // the stem and the button, pressed
  const st = [[cx - 5, cy0 - 26], [cx + 5, cy0 - 26], [cx + 5, cy0], [cx - 5, cy0]];
  B.outline(ink, st, { w: 1, run: 0 });
  const bt = B.ellipsePts(cx, cy0 - 30, 22, 7, 0, 36); B.outline(ink, bt, { w: 1.3, run: 0 }); B.hatch(ink, [bt], { angle: 0, spacing: 2, tone: () => .5, thr: .1, wMax: .9, seed: 22 });
  // the main tube in and out at the sides
  const ty = 742, tr = 12;
  for (const [a, b] of [[x0 + 30, cx - r], [cx + r, x1 - 210]]) { const P = [[a, ty - tr], [b, ty - tr], [b, ty + tr], [a, ty + tr]]; B.outline(ink, P, { w: 1.1, run: 0 }); B.hatch(ink, [P], { angle: 0, spacing: 2.2, tone: (x, y) => clamp(.1 + .8 * (y - ty + tr) / (2 * tr)), thr: .2, wMax: 1, seed: 23 + a }); }
  ink.group('b');
  // the loop: out of the casing to the right, round, and back (two legs and a bend)
  const lx0 = cx + r, lx1 = 1690, lyA = 704, lyB = 800, rr = (lyB - lyA) / 2;
  const leg = (y, s) => { const P = [[lx0, y - 10], [lx1, y - 10], [lx1, y + 10], [lx0, y + 10]]; B.outline(ink, P, { w: 1.1, run: 0 }); B.hatch(ink, [P], { angle: 0, spacing: 2.2, tone: (x, yy) => clamp(.1 + .8 * (yy - y + 10) / 20), thr: .2, wMax: 1, seed: s }); };
  leg(lyA, 31); leg(lyB, 32);
  const arcO = B.ellipsePts(lx1, (lyA + lyB) / 2, rr + 10, rr + 10, 0, 40, -PI / 2, PI / 2), arcI = B.ellipsePts(lx1, (lyA + lyB) / 2, rr - 10, rr - 10, 0, 40, -PI / 2, PI / 2);
  B.stroke(ink, arcO, 1.2, { taper: 4 }); B.stroke(ink, arcI, 1.1, { taper: 4 });
  ink.group('c');
  // the air's path: in from the left, down through the pressed piston, round the loop, out to the right
  const path = [[x0 + 50, ty], [cx - 10, ty], [cx, lyA + 6], [lx1, lyA], [lx1 + rr, (lyA + lyB) / 2], [lx1, lyB], [cx + 4, lyB], [cx + 14, ty + 4], [x1 - 220, ty]];
  const pts = B.resample(path, 14); pts.forEach(([x, y]) => ink.dot(x, y, 1.5));
  ink.schedule('a', 0, .7, { conc: 30 }); ink.schedule('b', .4, 1.0, { conc: 20 }); ink.schedule('c', .9, 1.3, { conc: 12 }); ink.build();
  return { ink };
}
// Plate II · a Paris patent sheet for the ophicleide (Fig. 1 is the model; Fig. 2 a key over its hole)
export function drawPatentOph(g, t) {
  sheetBase(g); rule(g, SHEET.border);
  const K = FIGK || (FIGK = buildKeyFig());
  K.ink.draw(g, t - .6);
  return [];
}
// Plate IV · the Berlin patent sheet for the bass tuba in F (Fig. 2: a valve and its loop)
export function drawPatentBerlin(g, t) {
  sheetBase(g); rule(g, SHEET.border);
  const K = FIGV || (FIGV = buildValveFig());
  K.ink.draw(g, t - .6);
  return [];
}
// Plate III · an engraved music page: one staff in the bass clef, the ophicleide's line; the notes are cut as they sound
export const MUSIC = { x0: 1236, x1: 1790, gap: 20, y: 600 };
export const staffY = line => MUSIC.y - (line - 1) * MUSIC.gap;          // line 1 = bottom … 5 = top
export function drawMusic(g, t) {
  sheetBase(g);
  const k = clamp(t / .8), x1 = lerp(MUSIC.x0, MUSIC.x1, k);
  g.save(); g.strokeStyle = EPAL.ink; g.fillStyle = EPAL.ink;
  if (k > 0) { g.lineWidth = 1.1; for (let l = 1; l <= 5; l++) { const y = staffY(l); g.beginPath(); g.moveTo(MUSIC.x0, y); g.lineTo(x1, y); g.stroke(); } }
  if (k >= 1) {
    g.lineWidth = 1.4; for (const x of [MUSIC.x0, MUSIC.x1]) { g.beginPath(); g.moveTo(x, staffY(1)); g.lineTo(x, staffY(5)); g.stroke(); }
    g.font = `${MUSIC.gap * 4}px "Noto Music"`; g.textBaseline = 'alphabetic';
    g.fillText('\u{1D122}', MUSIC.x0 + 16, staffY(4) + MUSIC.gap);       // the bass clef, on the F line
  }
  g.restore();
  rule(g, SHEET.border);
  return [];
}
// a whole note at staff position p (0 = bottom line, 1 = first space, …), cut in as it sounds (a: 0…1)
export function wholeNote(g, x, p, a = 1) {
  const y = MUSIC.y - p * MUSIC.gap / 2, r = MUSIC.gap * .62;
  g.save(); g.globalAlpha = a; g.fillStyle = EPAL.ink; g.strokeStyle = EPAL.ink;
  g.beginPath(); g.ellipse(x, y, r * 1.35, r * .9, 0, 0, 7); g.fill();
  g.fillStyle = EPAL.paper; g.beginPath(); g.ellipse(x + 1, y, r * .62, r * .5, -.75, 0, 7); g.fill();
  g.restore();
}
