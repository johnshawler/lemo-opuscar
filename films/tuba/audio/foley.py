"""Foley and the instruments' own notes for The Tuba, driven by the page's event list (events.json), so every sound sits on
its frame. Sounds from the mechanism (STYLE.md §7): metal ticks of three micro-clicks, brass clacks for landings, air for lifts,
a fine pen for drawn lines; plus the film's own: the raw lip buzz, fingertips on the serpent's holes (a soft wooden pok),
the ophicleide's keys (a padded clack), the tuba's pistons (a heavy thock down, a lighter return), the period plates'
own sounds (knife and chips on the woodblock, the press, the proof peeling off, a fresh sheet laid on the bed, the burin
in copper), and the notes. All the notes are sampled tuba: the serpent's darkened, with an uneven tuning and level from note to note (a serpent's holes
are a compromise); the ophicleide's softened; the tuba's as they are."""
import numpy as np
from scipy.signal import butter, sosfilt
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add
from core.audio import sampler as S

rng = np.random.default_rng(23)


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


def thud(v=1.0, f=70, d=.5):
    """a heavy instrument settling on the table: a low body under the clack"""
    tt = t_(d); x = np.sin(2 * np.pi * f * tt * (1 - .15 * tt)) * env_exp(d, .07) + lp(noise(d), 300) * env_exp(d, .02) * .5
    return norm(x) * v


def air(d, v=1.0, lo=500, hi=2500, shape=2.0):
    """breath of air: band noise, swelling and fading"""
    tt = t_(d); e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** shape
    return norm(bp(noise(d), lo, hi) * e) * v


def pen(d=.45, v=1.0):
    """a drawn line (outlines, the ruler, the rows): a fine nib on paper"""
    tt = t_(d); grain = (1 + .5 * np.sign(np.sin(2 * np.pi * 37 * tt + rng.random())))
    x = bp(noise(d), 2500, 7000) * grain * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .7
    return norm(x) * v


def lip_buzz(t0, t1, f_steps, fade_out):
    """the raw lip buzz, real time: a pulse train of lip openings, dry, rough"""
    d = t1 - t0; n = int(d * SR); tt = np.arange(n) / SR + t0
    f = np.full(n, f_steps[0][1])
    for ts, fs in f_steps: f[tt >= ts] = fs
    jit = 1 + .008 * np.sin(2 * np.pi * 4.7 * tt) + .005 * lp(rng.standard_normal(n), 30) * 8
    ph = np.cumsum(2 * np.pi * f * jit / SR)
    opening = np.maximum(0, np.sin(ph)) ** 1.4
    flow = opening - lp(opening, 25)
    breath = bp(rng.standard_normal(n), 600, 4000) * opening * .2
    x = hp(lp(flow, 3200), 50) + breath
    x = x * (1 + .14 * lp(rng.standard_normal(n), 12) * 6)
    e = np.clip((tt - t0) / .03, 0, 1) * (1 - np.clip((tt - fade_out[0]) / (fade_out[1] - fade_out[0]), 0, 1))
    return norm(x * e).astype(np.float32)


def add_pan(buf, x, at, p0, p1, gain=1.0):
    s = int(at * SR); e = min(len(buf), s + len(x)); x = x[:e - s]
    p = np.linspace(p0, p1, len(x)); l, r = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)
    buf[s:e, 0] += x * gain * l * 1.414; buf[s:e, 1] += x * gain * r * 1.414


def finger(v=1.0):
    """a fingertip lifting off, or closing, a hole in a wooden tube: a soft hollow pok"""
    d = .09; tt = t_(d); f = 520 + rng.random() * 140
    x = np.sin(2 * np.pi * f * tt) * env_exp(d, .012) + bp(noise(d), 300, 1800) * env_exp(d, .006) * .6
    return norm(x) * v


def key(v=1.0, up=False):
    """an ophicleide key: up, a click and a little ring of the lever; down, a leather pad on the hole's rim, and the click"""
    d = .14; tt = t_(d); x = np.zeros(len(tt))
    c = micro(3100 if up else 2400, v=.6); x[:len(c)] += c
    if up: x += sum(a * np.sin(2 * np.pi * f * tt) for f, a in [(1650, .18), (2780, .1)]) * env_exp(d, .03)
    else: x += (np.sin(2 * np.pi * 240 * tt) * .6 + lp(noise(d), 900) * .5) * env_exp(d, .012)
    return norm(x) * v


def piston(v=1.0, up=False, n=1):
    """a tuba piston: down, a heavy thock (felt, then the casing's body); up, the spring's lighter return. n valves at once,
    a few milliseconds apart"""
    d = .22; out = np.zeros(int((d + .03 * n) * SR))
    for i in range(n):
        tt = t_(d); f = (300 if up else 170) * (1 + .06 * i)
        x = np.sin(2 * np.pi * f * tt * (1 - .25 * tt)) * env_exp(d, .018 if up else .03) * (.6 if up else 1.0)
        x += lp(noise(d), 1400) * env_exp(d, .004) * .5
        c = micro(2300 if up else 1700, v=.35); x[:len(c)] += c
        s = int(i * .012 * SR); out[s:s + len(x)] += x
    return norm(out) * v


def lowpassed(x, fc):
    return sosfilt(butter(2, fc, 'low', fs=SR, output='sos'), x, axis=0).astype(np.float32)


def detuned(x, cents):
    """a note slightly out of tune: varispeed resampling"""
    r = 2 ** (cents / 1200); m = x.mean(1) if x.ndim > 1 else x
    pos = np.arange(0, len(m) - 1, r); return np.interp(pos, np.arange(len(m)), m).astype(np.float32)


# ── the period plates' own sounds (TREATMENT.md §0): knife and chips on the woodblock, the press, the proof peeling off,
# a fresh sheet laid on the bed, and the burin in copper
def _fit(x, m):
    x = np.asarray(x); return x[:m] if len(x) >= m else np.pad(x, (0, m - len(x)))


def carve(d, v=1.0):
    """a knife and gouge in a woodblock: short rough strokes, each ending in a chip"""
    n = int(d * SR); out = np.zeros(n)
    t = 0.0
    while t < d - .08:
        L = .1 + .14 * rng.random(); tt = t_(L); m = len(tt)
        e = np.sin(np.pi * np.clip(tt / L, 0, 1)) ** .8
        grain = 1 + .9 * (lp(rng.standard_normal(m), 90) * 10)
        x = _fit(bp(noise(L), 500 + 400 * rng.random(), 3200), m) * e * grain
        s = int(t * SR); k = min(n - s, m); out[s:s + k] += x[:k] * (.6 + .4 * rng.random())
        c = micro(3200 + 2200 * rng.random(), d=.018, v=.5 + .4 * rng.random()); cs = s + m - len(c)
        if cs + len(c) < n: out[cs:cs + len(c)] += c
        t += L * (.8 + .5 * rng.random())
    return norm(out) * v


def impress(v=1.0):
    """the press comes down on a new impression: a soft low thump, the paper crackles off the block"""
    d = .5; tt = t_(d)
    E = lambda tau: _fit(env_exp(d, tau), len(tt))
    thump = np.sin(2 * np.pi * 78 * tt * (1 - .18 * tt)) * E(.07) + .4 * np.sin(2 * np.pi * 160 * tt) * E(.03)
    crack = _fit(hp(noise(d), 1800), len(tt)) * _fit(env_exp(d, .05), len(tt)) * .5
    crackle = np.zeros(len(tt))
    for _ in range(18):
        s = int((.05 + .3 * rng.random()) * SR); c = micro(2500 + 3000 * rng.random(), d=.01, v=.15 + .25 * rng.random()); crackle[s:s + len(c)] += c
    return norm(thump + crack + crackle) * v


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
    """returns (foley, instrument notes, lip buzz), stereo at SR"""
    F = np.zeros((int(dur * SR), 2), np.float32)
    B = np.zeros_like(F); Z = np.zeros_like(F)
    for e in ev:
        t, ty = e['t'], e['type']
        if ty == 'lift': add(F, air(.5, .2 if e.get('soft') else .3, 600, 3200), t, 1.0, .1)
        elif ty == 'draw':
            d = e.get('d', .5); add(F, pen(min(d, 2.2), .10 if e.get('long') else .14), t, 1.0, .2)
        elif ty == 'tick': add(F, tick(.22 if e.get('soft') else .34), t, 1.0, .25)
        elif ty == 'slidein': add(F, air(.6, .18, 300, 1500), t, 1.0, -.4)
        elif ty == 'press': add(F, clack(.16, .6, .2), t, 1.0, -.4)
        elif ty == 'air':
            d = e['d']; x = air(d, .16 if e.get('soft') else .24, 400, 2200, 1.4)
            add_pan(F, x, t, -.6, .6)
        elif ty == 'descend': add(F, air(.6, .16 if e.get('soft') else .22, 400, 2200), t - .1, 1.0, 0)
        elif ty == 'land':
            add(F, clack(.55 if e.get('big') else .45, .7 if e.get('heavy') else .85), t, 1.0, .15)
            add(F, thud(.5 if e.get('heavy') else .35, 60 if e.get('heavy') else 80), t, 1.0, 0)
        elif ty == 'finger':
            for i in range(e.get('n', 1)): add(F, finger(.30), t + i * .06, 1.0, -.2 + .08 * i)
        elif ty == 'key': add(F, key(.32 if e.get('up') else .38, bool(e.get('up'))), t, 1.0, .15)
        elif ty == 'piston': add(F, piston(.22 if e.get('up') else .32, bool(e.get('up')), e.get('n', 1)), t, 1.0, -.1)
        elif ty == 'cut': add(F, air(.35, .08, 1200, 5000), t - .1, 1.0, 0)
        elif ty == 'carve': add(F, carve(e['d'], .16 if e.get('soft') else .26), t, 1.0, -.1)
        elif ty == 'impress': add(F, impress(.34), t, 1.0, 0)
        elif ty == 'peel': add(F, peel(e['d'], .30), t, 1.0, .1)
        elif ty == 'sheet': add(F, sheet(e['d'], .24), t, 1.0, .35)
        elif ty == 'burin': add(F, burin(e['d'], .10 if e.get('script') else .13, bool(e.get('script'))), t, 1.0, .05)
        elif ty == 'buzz': add(Z, lip_buzz(t, e['t1'], e['f'], (e['t1'] - .4, e['t1'])), t, 1.0, -.3)
        elif ty == 'note':
            stac = e['inst'].endswith('stac')
            x = S.note(e['inst'], e['p'], e['d'], e.get('v', .74), release=.5 if e.get('pedal') else (.15 if stac else .35))
            if e.get('serpent'):          # wood and leather: darker, a little uneven in tuning and level
                x = lowpassed(x, 700) * .8 + x * .2
                x = detuned(x, [6, -14, 10, -8, 16, -11, 4][e.get('i', 0) % 7]) * (1 + .12 * np.sin(e.get('i', 0) * 2.3))
            elif e.get('oph'): x = lowpassed(x, 1500) * .55 + x * .45
            add(B, x.astype(np.float32), t, .9 * e.get('g', 1.0), 0)
    return F, B, Z


BRASS = ['tuba', 'tuba_stac']
