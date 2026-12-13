"""Foley and the horns' own notes for The French Horn, driven by the page's event list (events.json), so every sound sits on
its frame. Sounds from the mechanism (STYLE.md §7): metal ticks of three micro-clicks, brass clacks for landings, air for lifts,
a fine pen for drawn lines; plus the film's own: the raw lip buzz, the hand sliding into the bell, the hand-closed note bending
down (one horn note resampled along the pitch curve, darkening as the hand closes), veiled hand notes, rotor clicks (a dry
quarter turn) and the heavier thumb rotor, and the horn notes (sampled French horn)."""
import numpy as np
from scipy.signal import butter, sosfilt
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add
from core.audio import sampler as S

rng = np.random.default_rng(17)


def micro(f, d=.012, tau=.0025, v=1.0):
    tt = t_(d); x = hp(noise(d), 2500) * env_exp(d, tau * .5)
    x = x + sum(a * np.sin(2 * np.pi * f * m * tt + rng.random() * 6) * env_exp(d, tau * k) for m, a, k in [(1, .8, 1.6), (1.62, .5, 1.1), (2.41, .3, .8)])
    return norm(x) * v


def tick(v=1.0, pitch=1.0):
    """metal tick: unlock, impulse, drop"""
    out = np.zeros(int(.07 * SR))
    for dt, f, a in [(0, 3800, .35), (.011, 2600, 1.0), (.034, 4400, .45)]:
        x = micro(f * pitch, v=a); s = int(dt * SR); out[s:s + len(x)] += x
    return out * v


def clack(v=1.0, pitch=1.0, d=.35):
    """brass part landing: hard transient, inharmonic metal partials, a little low body"""
    tt = t_(d); p = pitch * (.95 + rng.random() * .1)
    x = hp(noise(d), 1500) * env_exp(d, .003) * .8
    x = x + sum(a * np.sin(2 * np.pi * f * p * tt + rng.random() * 6) * env_exp(d, tau)
                for f, a, tau in [(740, .55, .09), (1912, .45, .06), (3340, .3, .04), (5210, .18, .025)])
    x = x + np.sin(2 * np.pi * 120 * tt) * env_exp(d, .03) * .6
    return norm(x) * v


def air(d, v=1.0, lo=500, hi=2500, shape=2.0):
    """breath of air: band noise, swelling and fading"""
    tt = t_(d); e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** shape
    return norm(bp(noise(d), lo, hi) * e) * v


def creak_metal(d, v=1.0, density=14):
    """a tube bending: soft groan + sparse metal micro-ticks"""
    tt = t_(d); out = bp(noise(d), 250, 900) * (np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 2) * (.6 + .4 * np.sin(2 * np.pi * 3.1 * tt)) * .35
    for _ in range(int(density * d)):
        s = int(rng.random() * (len(out) - 1200)); x = micro(1800 + rng.random() * 2600, v=.2 + .5 * rng.random()); out[s:s + len(x)] += x
    return out * v


def pen(d=.45, v=1.0):
    """a drawn line (outlines, dimension lines, the strip): a fine nib on paper"""
    tt = t_(d); grain = (1 + .5 * np.sign(np.sin(2 * np.pi * 37 * tt + rng.random())))
    x = bp(noise(d), 2500, 7000) * grain * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .7
    return norm(x) * v


def lip_buzz(t0, t1, f_steps, fade_out):
    """the raw lip buzz, real time: a pulse train of lip openings, dry, rough"""
    d = t1 - t0; n = int(d * SR); tt = np.arange(n) / SR + t0
    f = np.full(n, f_steps[0][1])
    for ts, fs in f_steps: f[tt >= ts] = fs
    jit = 1 + .006 * np.sin(2 * np.pi * 5.3 * tt) + .004 * lp(rng.standard_normal(n), 30) * 8
    ph = np.cumsum(2 * np.pi * f * jit / SR)
    opening = np.maximum(0, np.sin(ph)) ** 1.6
    flow = opening - lp(opening, 40)
    breath = bp(rng.standard_normal(n), 800, 5000) * opening * .18
    x = hp(lp(flow, 4200), 140) + breath
    x = x * (1 + .12 * lp(rng.standard_normal(n), 12) * 6)
    e = np.clip((tt - t0) / .03, 0, 1) * (1 - np.clip((tt - fade_out[0]) / (fade_out[1] - fade_out[0]), 0, 1))
    return norm(x * e).astype(np.float32)


def add_pan(buf, x, at, p0, p1, gain=1.0):
    s = int(at * SR); e = min(len(buf), s + len(x)); x = x[:e - s]
    p = np.linspace(p0, p1, len(x)); l, r = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)
    buf[s:e, 0] += x * gain * l * 1.414; buf[s:e, 1] += x * gain * r * 1.414


def run(up=True, v=1.0):
    """the ladder moving on the strip: four quick glockenspiel notes, up or down"""
    ps = [86, 88, 90, 93] if up else [93, 90, 88, 86]
    out = np.zeros(int(.6 * SR), np.float32)
    for k, p in enumerate(ps):
        x = S.note('glockenspiel', p, .25, .32 + .05 * k, release=.2); s = int(k * .055 * SR)
        e = min(len(out), s + len(x)); out[s:e] += x[:e - s, 0] if x.ndim > 1 else x[:e - s]
    return out * v




def rotor_click(v=1.0, up=False, heavy=False):
    """a rotary valve turning a quarter: a dry click, a short body thunk; the thumb rotor heavier"""
    d = .16; tt = t_(d); x = np.zeros(len(tt))
    c = micro(2600 if up else 2100, v=.7); x[:len(c)] += c
    f = 190 if heavy else 260
    body = np.sin(2 * np.pi * f * tt * (1 - .2 * tt)) * env_exp(d, .02 if heavy else .014) * (.8 if heavy else .5)
    s = int(.006 * SR); x[s:] += body[:len(x) - s]
    if not up: c2 = micro(3400, v=.3); s2 = int(.03 * SR); x[s2:s2 + len(c2)] += c2
    return norm(x) * v


def hand_slide(d, v=1.0):
    """the hand sliding into the bell: a soft cloth-on-metal swish and a faint ring of the bell"""
    tt = t_(d); e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.5
    x = bp(noise(d), 600, 3500) * e * .7
    ring = sum(a * np.sin(2 * np.pi * f * tt) for f, a in [(880, .12), (1320, .07), (2210, .04)]) * e
    return norm(x + ring) * v


def lowpassed(x, fc):
    return sosfilt(butter(2, fc, 'low', fs=SR, output='sos'), x, axis=0).astype(np.float32)


def bend_note(inst, p, d, v, b0, b1, semi):
    """one note whose pitch slides by `semi` semitones between b0 and b1 (s from its onset): varispeed resampling,
    darkened and a little quieter as the hand closes"""
    x = S.note(inst, p, d + 1.0, v, release=.45)
    x = x.mean(1) if x.ndim > 1 else x
    n = int((d + .45) * SR); tt = np.arange(n) / SR
    u = np.clip((tt - b0) / (b1 - b0), 0, 1); u = u * u * (3 - 2 * u)
    rate = 2 ** (semi * u / 12)
    pos = np.cumsum(rate); pos = np.minimum(pos, len(x) - 2)
    y = np.interp(pos, np.arange(len(x)), x).astype(np.float32)
    dark = lowpassed(y, 1300)
    y = y * (1 - .75 * u) + dark * (.75 * u)
    y *= (10 ** (-3 * u / 20)).astype(np.float32)
    rel = np.clip((tt - d) / .45, 0, 1); y *= (1 - rel).astype(np.float32)
    return y


# ── the period plates (as in the trombone film): a print peeled off the day, a new sheet laid on the bed, the burin
def _fit(x, m):
    x = np.asarray(x); return x[:m] if len(x) >= m else np.pad(x, (0, m - len(x)))


def peel(d, v=1.0):
    """a proof lifted off the block: paper unsticking (a rising crackle), then the sheet's own air"""
    tt = t_(d); n = len(tt); u = np.clip(tt / d, 0, 1)
    body = _fit(bp(noise(d), 900, 6000), n) * np.sin(np.pi * u) ** 1.2 * (.4 + .6 * u)
    out = body * .5
    for _ in range(int(70 * d)):
        q = rng.random() ** .7; s = int(q * (n - 600)); c = micro(2000 + 4000 * rng.random(), d=.008, v=.1 + .35 * q); out[s:s + len(c)] += c
    out += _fit(air(d, .35, 300, 1600, 1.5), n)
    return norm(out) * v


def sheet(d, v=1.0):
    """a fresh sheet slid onto the bed: a soft paper swish, then it settles"""
    tt = t_(d + .25); u = np.clip(tt / d, 0, 1)
    sw = _fit(hp(lp(noise(d + .25), 6500), 350), len(tt)) * (np.sin(np.pi * u) ** 1.4) * (tt < d)
    s = int(d * SR); x = sw.copy()
    t2 = t_(.12); m2 = len(t2)
    tap = np.sin(2 * np.pi * 210 * t2) * _fit(env_exp(.12, .02), m2) * .5 + _fit(bp(noise(.12), 300, 2500), m2) * _fit(env_exp(.12, .015), m2) * .6
    x[s:s + len(tap)] += tap[:len(x) - s]
    return norm(x) * v


def burin(d, v=1.0, script=False):
    """a burin ploughing copper: a fine high hiss with a metal grain; script turns and lifts more often"""
    tt = t_(d); n = len(tt)
    gr = lp(rng.standard_normal(n), 140 if not script else 60) * 14
    lifts = .55 + .45 * np.sign(np.sin(2 * np.pi * (2.2 if not script else 3.6) * tt + rng.random() * 6))
    x = _fit(bp(noise(d), 3200, 9500), n) * (1 + .6 * gr) * lifts
    ring = np.sin(2 * np.pi * (7300 + 300 * np.sin(2 * np.pi * .7 * tt)) * tt) * .08
    e = np.clip(tt / .03, 0, 1) * np.clip((d - tt) / .05, 0, 1)
    return norm((x + ring) * e) * v


def foley(ev, dur):
    """returns (foley, horn notes, lip buzz), stereo at SR"""
    F = np.zeros((int(dur * SR), 2), np.float32)
    B = np.zeros_like(F); Z = np.zeros_like(F)
    for e in ev:
        t, ty = e['t'], e['type']
        if ty == 'clack': add(F, clack(.30 if e.get('soft') else .42), t, 1.0, .1)
        elif ty == 'lift': add(F, air(.5, .2 if e.get('soft') else .3, 600, 3200), t, 1.0, .1)
        elif ty == 'draw':
            d = e.get('d', .5); add(F, pen(min(d, 2.2), .10 if e.get('long') else .14), t, 1.0, .2)
        elif ty == 'tick': add(F, tick(.22 if e.get('soft') else .34), t, 1.0, .25)
        elif ty == 'slidein': add(F, air(.6, .18, 300, 1500), t, 1.0, -.4)
        elif ty == 'press': add(F, clack(.16, .6, .2), t, 1.0, -.4)
        elif ty == 'air':
            d = e['d']; x = air(d, .16 if e.get('soft') else .24, 400, 2200, 1.4)
            add_pan(F, x, t, -.6, .6)
        elif ty == 'descend': add(F, air(.6, .16 if e.get('soft') else .22, 400, 2200), t - (0 if e.get('soft') else .1), 1.0, 0)
        elif ty == 'land': add(F, clack(.55 if e.get('big') else (.22 if e.get('soft') else .45), .8 if e.get('big') else 1.25), t, 1.0, .15)
        elif ty == 'run': add(F, run(not e.get('down'), .45), t, 1.0, .35)
        elif ty == 'handin': add(F, hand_slide(e['d'], .2), t, 1.0, -.2)
        elif ty == 'rotor': add(F, rotor_click(.30 if e.get('up') else .40, e.get('up', False)), t, 1.0, -.1)
        elif ty == 'thumb': add(F, rotor_click(.36 if e.get('up') else .5, e.get('up', False), heavy=True), t, 1.0, -.15)
        elif ty == 'cut': add(F, air(.35, .08, 1200, 5000), t - .1, 1.0, 0)
        elif ty == 'peel': add(F, peel(e['d'], .30), t, 1.0, .1)
        elif ty == 'sheet': add(F, sheet(e['d'], .24), t, 1.0, .35)
        elif ty == 'burin': add(F, burin(e['d'], .07 if e.get('long') else (.10 if e.get('script') else .13), bool(e.get('script'))), t, 1.0, .05)
        elif ty == 'buzz': add(Z, lip_buzz(t, e['t1'], e['f'], (e['t1'] - .4, e['t1'])), t, 1.0, -.3)
        elif ty == 'bend':
            add(B, bend_note(e['inst'], e['p'], e['d'], .74, e['b0'], e['b1'], e['semi']), t, .9, 0)
        elif ty == 'note':
            x = S.note(e['inst'], e['p'], e['d'], e.get('v', .74), release=.12 if e.get('rip') else .4)
            vv = e.get('veiled', 0)
            if vv: x = (x * (1 - .8 * vv) + lowpassed(x, 1300) * (.8 * vv)) * 10 ** (-3 * vv / 20)
            add(B, x.astype(np.float32), t, .9 * e.get('g', 1.0), 0)
    return F, B, Z


BRASS = ['horn', 'horn_stac']
