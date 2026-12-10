// The text layer: figure line, headline, labels that grow out of a part, tags, the big comparison number, the note ladder,
// subtitles and the title block. Immediate mode: the film calls these every frame; whatever was not called is hidden.
import { PAL } from './engine.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = u => u * u * (3 - 2 * u), eo = u => 1 - Math.pow(1 - u, 3);
export const COL = { neutral: '#B9B3A8', energy: PAL.energy, trans: PAL.trans, control: PAL.control, accent: PAL.accent, ink: PAL.ink, grey: '#6F6A62' };

export function makeOverlay() {
  const root = document.getElementById('ov'), svg = document.getElementById('lines');
  const pool = new Map(), used = new Set(); let texts = [];
  const html = (id, cls) => { let e = pool.get(id); if (!e) { e = document.createElement('div'); root.appendChild(e); pool.set(id, e); e._t = null; } if (e._c !== cls) { e.className = cls; e._c = cls; } used.add(id); if (e._d !== '') { e.style.display = ''; e._d = ''; } return e; };
  const shape = (id, tag) => { let e = pool.get(id); if (!e) { e = document.createElementNS(NS, tag); svg.appendChild(e); pool.set(id, e); } used.add(id); if (e._d !== '') { e.style.display = ''; e._d = ''; } return e; };
  const set = (e, text) => { if (e._t !== text) { e.textContent = text; e._t = text; } };
  const at = (e, x, y, a) => { e.style.left = x.toFixed(2) + 'px'; e.style.top = y.toFixed(2) + 'px'; e.style.opacity = a.toFixed(3); };
  const say = (id, text, e, a, pass) => { if (a >= .5 && text) texts.push({ id, text, e, pass }); };
  const attr = (e, o) => { for (const k in o) e.setAttribute(k, o[k]); };

  const O = {
    begin() { used.clear(); texts = []; },
    end() { for (const [id, e] of pool) if (!used.has(id) && e._d !== 'none') { e.style.display = 'none'; e._d = 'none'; } },
    texts() { return texts.map(({ id, text, e, pass }) => { const b = e.getBoundingClientRect(); return { id, text, x0: b.left, y0: b.top, x1: b.right, y1: b.bottom, ...(pass ? { pass: true } : {}) }; }); },

    fig(text, a = 1) { if (a <= .003) return; const e = html('fig', 'fig'); set(e, text); e.style.opacity = a.toFixed(3); say('fig', text, e, a); },
    head(id, text, x, y, a = 1, o = {}) {
      if (a <= .003) return; const e = html(id, 'head'); set(e, text); at(e, x, y + (1 - eo(clamp(a))) * 14, a); e.style.fontSize = (o.size || 62) + 'px'; say(id, text.replace(/\n/g, ' '), e, a, o.pass);
    },
    head2(id, text, x, y, a = 1) { if (a <= .003) return; const e = html(id, 'head2'); set(e, text); at(e, x, y, a); say(id, text, e, a); },
    tag(id, text, x, y, a = 1, o = {}) {
      if (a <= .003) return; const e = html(id, 'tag' + (o.cls ? ' ' + o.cls : '')); set(e, text);
      e.style.transform = o.right ? 'translateX(-100%)' : o.center ? 'translateX(-50%)' : ''; at(e, x, y, a); if (o.color) e.style.color = o.color; say(id, text, e, a, o.pass);
    },
    // a label that grows from the part: the leader draws from a dot on the part, the colour dot pops, the text slides in.
    // p: 0…1 growth · anchor [x, y] on the part · pos [x, y] the text's corner (left edge, or right edge with o.right)
    label(id, anchor, pos, name, line, col, p = 1, o = {}) {
      if (p <= .003 || !anchor) return;
      const a = clamp(o.a ?? 1), right = !!o.right, sec = !!o.sec, pl = eo(clamp(p / .55)), pt = ss(clamp((p - .4) / .6));
      const e = html(id, 'lab' + (sec ? ' sec' : '') + (right ? ' r' : ''));
      const key = name + '\u0001' + (line || '');
      if (e._t !== key) { e.innerHTML = ''; const n = document.createElement('div'); n.className = 'n'; n.textContent = name; e.appendChild(n); if (line) { const l = document.createElement('div'); l.className = 'l'; l.textContent = line; e.appendChild(l); } e._t = key; }
      e.style.transform = right ? 'translateX(-100%)' : ''; at(e, pos[0] + (right ? -1 : 1) * (26 + (1 - pt) * 12), pos[1] - (sec ? 14 : 19), pt * a);
      // leader: from the anchor to an elbow level with the text, then along to the dot
      const ex = pos[0], ey = pos[1], kx = ex + (right ? 1 : -1) * Math.min(70, Math.abs(ex - anchor[0]) * .35);
      const pts = [[anchor[0], anchor[1]], [kx, ey], [ex, ey]];
      const len = [Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1])], tot = len[0] + len[1];
      const ln = shape(id + '~l', 'polyline');
      attr(ln, { points: pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '), fill: 'none', stroke: sec ? '#9A958C' : PAL.ink, 'stroke-width': sec ? 1.2 : 1.6, 'stroke-dasharray': tot.toFixed(1), 'stroke-dashoffset': (tot * (1 - pl)).toFixed(1), opacity: a.toFixed(3) });
      const d0 = shape(id + '~a', 'circle'); attr(d0, { cx: anchor[0].toFixed(1), cy: anchor[1].toFixed(1), r: 3.2 * eo(clamp(p / .2)), fill: sec ? '#9A958C' : PAL.ink, opacity: a.toFixed(3) });
      const d1 = shape(id + '~d', 'circle'); const pop = clamp((p - .45) / .2), sc = pop < 1 ? eo(pop) * (1 + .35 * Math.sin(pop * Math.PI)) : 1;
      attr(d1, { cx: (ex + (right ? -10 : 10)).toFixed(1), cy: ey.toFixed(1), r: (sec ? 5 : 7) * sc, fill: sec ? '#B9B3A8' : (COL[col] || col), opacity: a.toFixed(3) });
      say(id, name + (line ? ' ' + line : ''), e, pt * a, o.pass);
    },
    seg(id, x0, y0, x1, y1, a = 1, o = {}) { if (a <= .003) return; const e = shape(id, 'line'); attr(e, { x1: x0.toFixed(1), y1: y0.toFixed(1), x2: x1.toFixed(1), y2: y1.toFixed(1), stroke: o.color || PAL.ink, 'stroke-width': o.w || 1.5, opacity: a.toFixed(3), 'stroke-dasharray': o.dash || '' }); },
    dot(id, x, y, r, a = 1, o = {}) { if (a <= .003) return; const e = shape(id, 'circle'); attr(e, { cx: x.toFixed(1), cy: y.toFixed(1), r, fill: o.fill || PAL.ink, stroke: o.stroke || 'none', 'stroke-width': o.w || 0, opacity: a.toFixed(3) }); },
    // the comparison: the number is the primary; a mono caption under it
    num(id, text, x, y, a = 1, cap = '', o = {}) {
      if (a <= .003) return; const e = html(id, 'num'); set(e, text); at(e, x, y + (1 - eo(clamp(a))) * 18, a); if (o.color) e.style.color = o.color; say(id, text, e, a);
      if (cap) { const c = html(id + '~c', 'numc'); set(c, cap); at(c, x + 6, y + 142, a); say(id + '~c', cap, c, a); }
    },
    sub(text, a = 1) { if (a <= .003 || !text) return; const e = html('subs', 'subs'); set(e, text); e.style.opacity = a.toFixed(3); },
    // the note ladder: one rung per half step, lowest at the bottom.
    // rungs: [{name, st: 0 empty | 1 the tube's own note | 2 gained by the control | 3 gained, but weak, hot: 0…1, k: 0…1 growth}]
    ladder(o) {
      const a = clamp(o.a ?? 1); if (a <= .003) return;
      const { x, y, rungs } = o, pitch = o.pitch || 22, w = o.w || 64, h = 8, n = rungs.length, shift = (o.shift || 0) * pitch;
      const rail = shape('lad~r', 'line'); attr(rail, { x1: x - 14, y1: y - 12, x2: x - 14, y2: y + (n - 1) * pitch + h + 12, stroke: '#B9B3A8', 'stroke-width': 1.2, opacity: a.toFixed(3) });
      for (let i = 0; i < n; i++) {
        const r = rungs[n - 1 - i], yy = y + i * pitch + (r.own ? shift : 0), k = clamp(r.k ?? 1), hot = clamp(r.hot || 0);
        const e = shape('lad~' + i, 'rect'), st = k > 0 ? r.st : 0, grow = st ? eo(k) : 1;
        const fill = st === 1 ? PAL.trans : st === 2 ? PAL.control : 'none', stroke = st === 1 ? '#5E9282' : st === 2 ? '#6C79B8' : st === 3 ? '#6C79B8' : '#C9C3B8';
        attr(e, { x: x.toFixed(1), y: yy.toFixed(1), width: (w * (st ? .25 + .75 * grow : 1)).toFixed(1), height: h, rx: 1.5, fill: hot > .01 && st && st !== 3 ? PAL.accent : fill, stroke: hot > .01 ? (st && st !== 3 ? '#B93A22' : PAL.accent) : stroke, 'stroke-width': st === 3 || (hot > .01 && !st) ? 2 : 1.3, opacity: a.toFixed(3) });
        if (r.name && st) { const t = html('lad~n' + i, 'rn' + (hot > .01 ? ' hot' : '')); set(t, r.name); at(t, x - 70, yy - 5, a * clamp(k * 2)); if (o.names) say('lad~n' + i, r.name, t, a * clamp(k * 2), true); }
      }
      if (o.title) O.tag('lad~t', o.title, x - 14, y - 46, a, { cls: 'ink' });
      if (o.cap) O.tag('lad~c', o.cap, x - 14, y + (n - 1) * pitch + h + 26, a);
    },
    block(a, d) {
      if (a <= .003) return; const e = html('tb', 'tb'); const key = JSON.stringify(d);
      if (e._t !== key) {
        e._t = key; e.innerHTML = '';
        for (const row of d.rows) { const r = document.createElement('div'); r.className = 'row'; for (const [k, v, cls, flex] of row) { const c = document.createElement('div'); c.className = 'c'; if (flex) c.style.flex = flex; c.innerHTML = `<div class="k"></div><div class="v ${cls || ''}"></div>`; c.children[0].textContent = k; c.children[1].textContent = v; r.appendChild(c); } e.appendChild(r); }
      }
      e.style.opacity = a.toFixed(3); e.style.transform = `translateY(${((1 - eo(clamp(a))) * 16).toFixed(1)}px)`;
      d.rows.forEach((row, i) => row.forEach(([k, v, , , pass], j) => { const c = e.children[i].children[j]; say('tb' + i + j, k + ' ' + v, c, a, pass); }));
    },
  };
  return O;
}
