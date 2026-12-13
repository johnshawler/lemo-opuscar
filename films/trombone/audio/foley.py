"""Foley and the trombones' own notes for The Trombone, driven by the page's event list (events.json), so every sound sits on
its frame. Sounds from the mechanism (STYLE.md §7): metal ticks of three micro-clicks, brass clacks for landings, air for lifts,
a fine pen for drawn lines; plus the film's own: the raw lip buzz, the slide, the rotor, and the glissando (a sampled trombone
note resampled along the slide's pitch curve)."""
import numpy as np
from scipy.signal import butter, sosfilt
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, add, whoosh
from core.audio import sampler as S

rng = np.random.default_rng(11)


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


def swish_metal(d, v=1.0):
    """thin metallic swish: the section plane passing through metal"""
    tt = t_(d); e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.5
    x = hp(noise(d), 4500) * e
    ring = sum(np.sin(2 * np.pi * f * tt + rng.random() * 6) * a for f, a in [(6240, .3), (8130, .2), (9870, .12)]) * e * (.4 + .6 * tt / d)
    return norm(x + ring * .25) * v


def creak_metal(d, v=1.0, density=14):
    """a tube bending: soft groan + sparse metal micro-ticks"""
    tt = t_(d); out = bp(noise(d), 250, 900) * (np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 2) * (.6 + .4 * np.sin(2 * np.pi * 3.1 * tt)) * .35
    k = int(density * d)
    for _ in range(k):
        s = int(rng.random() * (len(out) - 1200)); x = micro(1800 + rng.random() * 2600, v=.2 + .5 * rng.random()); out[s:s + len(x)] += x
    return out * v


def thock(v=1.0, big=False):
    """valve piston going down: click + body + a puff of air"""
    d = .28; tt = t_(d)
    body = np.sin(2 * np.pi * 205 * tt * (1 - .25 * tt)) * env_exp(d, .028) + .45 * np.sin(2 * np.pi * 431 * tt) * env_exp(d, .018)
    x = body.copy(); c = micro(3100, v=.6); x[:len(c)] += c
    puff = air(.16, .45 if big else .25, 900, 4000); s = int(.008 * SR); x[s:s + len(puff)] += puff
    return norm(x) * v


def valve_up(v=1.0):
    x = tick(.7, 1.25); sp = air(.08, .2, 1500, 5000); y = np.zeros(max(len(x), len(sp))); y[:len(x)] += x; y[:len(sp)] += sp
    return y * v


def slide_swish(d, v=1.0):
    """trombone slide: filtered noise following its speed, a faint metal shimmer"""
    tt = t_(d); e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.2
    x = bp(noise(d), 700, 2600) * e + hp(noise(d), 5500) * e * .25
    return norm(x) * v


def pen(d=.45, v=1.0):
    """a drawn line (dimension lines, ladder): a fine nib on paper"""
    tt = t_(d); grain = (1 + .5 * np.sign(np.sin(2 * np.pi * 37 * tt + rng.random())))
    x = bp(noise(d), 2500, 7000) * grain * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .7
    return norm(x) * v


def lip_buzz(t0, t1, f_steps, fade_out=(24.4, 25.1)):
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
    x = x * (1 + .12 * lp(rng.standard_normal(n), 12) * 6)                       # uneven, human
    e = np.clip((tt - t0) / .03, 0, 1) * (1 - np.clip((tt - fade_out[0]) / (fade_out[1] - fade_out[0]), 0, 1))
    return norm(x * e).astype(np.float32)


def add_pan(buf, x, at, p0, p1, gain=1.0):
    s = int(at * SR); e = min(len(buf), s + len(x)); x = x[:e - s]
    p = np.linspace(p0, p1, len(x)); l, r = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)
    buf[s:e, 0] += x * gain * l * 1.414; buf[s:e, 1] += x * gain * r * 1.414



def rotor(v=1.0, up=False):
    """the F attachment's rotor: a dry mechanical click, a short low knock, air diverted"""
    d = .22; tt = t_(d)
    body = np.sin(2 * np.pi * (260 if up else 180) * tt) * env_exp(d, .02) * .7
    x = body.copy(); c = micro(2600 if up else 2100, v=.8); x[:len(c)] += c
    if not up: c2 = micro(3400, v=.4); s = int(.018 * SR); x[s:s + len(c2)] += c2
    return norm(x) * v


def gliss(t0, t1, curve, vel=.78):
    """a trombone glissando: one sustained sample, resampled sample by sample along the pitch curve (Hz)"""
    p0 = 55; f0 = S.hz(p0)
    d = t1 - t0
    src = S.note('trombone', p0, d * 1.6 + .6, vel, release=.35, attack=.02)
    ct = np.array([c[0] for c in curve]) - t0; cf = np.array([c[1] if c[1] > 0 else np.nan for c in curve])
    ok = ~np.isnan(cf); cf = np.interp(ct, ct[ok], cf[ok])
    n = int((d + .35) * SR); tt = np.arange(n) / SR
    r = np.interp(tt, ct, cf) / f0
    pos = np.cumsum(r); pos = pos[pos < len(src) - 2]
    y = np.interp(pos, np.arange(len(src)), src)
    e = np.clip(tt[:len(y)] / .02, 0, 1) * np.clip((d + .05 - tt[:len(y)]) / .12, 0, 1)
    return (y * e).astype(np.float32)


# ── the period plates' own sounds (TREATMENT.md §0): knife and chips on the woodblock, the press, the proof peeling off,
# a fresh sheet laid on the bed, the burin in copper, lacquer doors; and brushes for the jazz age's rhythm section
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


def doors(d, v=1.0, close=False):
    """two lacquered panels gliding on their track, then meeting (close) or stopping (open)"""
    tt = t_(d); u = np.clip(tt / d, 0, 1)
    m = len(tt)
    glide = _fit(bp(noise(d), 90, 420), m) * np.sin(np.pi * u) ** .9 * .9 + _fit(bp(noise(d), 1500, 5000), m) * np.sin(np.pi * u) ** 2 * .15
    x = np.concatenate([glide, np.zeros(int(.4 * SR))])
    k = clack(.9 if close else .45, .55, .3)
    t3 = t_(.3); stop = np.sin(2 * np.pi * 95 * t3) * _fit(env_exp(.3, .05), len(t3)) * (1.0 if close else .5)
    s = int((d - .02) * SR); x[s:s + len(k)] += k * .5; x[s:s + len(stop)] += stop
    return norm(x) * v


def brushes(t0, t1, beat, gaps=(), dur=None, v=.3):
    """brushes on a snare: a stirring sweep a beat long, taps on two and four (swung); stereo, at SR"""
    n = int((dur or t1 + 1) * SR); out = np.zeros(n)
    tt = np.arange(n) / SR
    m = (tt >= t0) & (tt < t1)
    for g0, g1 in gaps: m &= ~((tt >= g0 - .05) & (tt < g1))
    sweep = bp(rng.standard_normal(n), 2200, 9000) * (.55 + .45 * np.sin(2 * np.pi * (tt - t0) / beat) ** 2)
    out += sweep * m * .35
    for k in range(int((t1 - t0) / beat) + 1):
        tb = t0 + k * beat
        if k % 2 == 1 and m[min(n - 1, int(tb * SR))]:
            tap = _fit(bp(noise(.18), 1500, 8000), int(.18 * SR)) * _fit(env_exp(.18, .035), int(.18 * SR))
            s = int(tb * SR); out[s:s + len(tap)] += tap[:n - s] * 1.2
    out = norm(out) * v
    return np.stack([out * .9, out * 1.1], 1).astype(np.float32)


def foley(ev, dur):
    """returns (foley, trombone notes, lip buzz), stereo at SR"""
    F = np.zeros((int(dur * SR), 2), np.float32)
    B = np.zeros_like(F); Z = np.zeros_like(F)
    for e in ev:
        t, ty = e['t'], e['type']
        if ty == 'clack': add(F, clack(.30 if e.get('soft') else .42, 1.0 + .06 * e.get('k', 0)), t, 1.0, -.2 + .1 * e.get('k', 0))
        elif ty == 'seat':
            add(F, slide_swish(.5, .22), t - .45, 1.0, .3); add(F, clack(.36, 1.15, .25), t, 1.0, .3)
        elif ty == 'lift': add(F, air(.5, .2 if e.get('soft') else .3, 600, 3200), t, 1.0, .1)
        elif ty == 'draw':
            d = e.get('d', .5); add(F, pen(d, .10 if e.get('long') else .14), t, 1.0, .2)
        elif ty == 'tick': add(F, tick(.24 if e.get('soft') else .36), t, 1.0, .25)
        elif ty == 'slidein': add(F, air(.6, .18, 300, 1500), t, 1.0, -.4)
        elif ty == 'press': add(F, clack(.16, .6, .2), t, 1.0, -.4)
        elif ty == 'air':
            d = e['d']; x = air(d, .16 if e.get('soft') else .24, 400, 2200, 1.4)
            add_pan(F, x, t, -.6, .6)
        elif ty == 'descend': add(F, air(.6, .16 if e.get('soft') else .22, 400, 2200), t, 1.0, 0)
        elif ty == 'land': add(F, clack(.55 if e.get('big') else (.30 if e.get('soft') else .45), .8 if e.get('big') else 1.0), t, 1.0, 0)
        elif ty == 'whoosh': add(F, whoosh(e.get('d', 1.0), .22), t, 1.0, -.2)
        elif ty == 'slidemove':
            v = .12 if e.get('soft') else (.26 if e.get('back') else .2)
            add(F, slide_swish(e['d'] + .1, v * (1.3 if e.get('two') else 1)), t, 1.0, .25)
        elif ty == 'rotor': add(F, rotor(.42 if not e.get('up') else .3, e.get('up', False)), t, 1.0, -.1)
        elif ty == 'stretch': add(F, creak_metal(e['d'], .22, 8), t, 1.0, .1)
        elif ty == 'buzz': add(Z, lip_buzz(t, min(e['t1'], 25.2), e['f']), t, 1.0, -.3)
        elif ty == 'note':
            x = S.note(e['inst'], e['p'], e['d'], .74, release=.45)
            if e.get('two'):
                add(B, x, t, .75, -.25); add(B, S.note(e['inst'], e['p'], e['d'], .70, release=.45), t + .014, .75, .25)
            else: add(B, x, t, .9, 0)
        elif ty == 'chord':
            for k, c in enumerate(e['notes']):
                x = S.note(c['inst'], c['p'], e['d'], .7, release=.8, attack=.03)
                add(B, x, t + .01 * k, .7, [-.3, 0, .3][k % 3])
        elif ty == 'gliss': add(B, gliss(t, e['t1'], e['f']), t, .95, .1)
        elif ty == 'carve': add(F, carve(e['d'], .16 if e.get('soft') else .26), t, 1.0, -.1)
        elif ty == 'impress': add(F, impress(.34), t, 1.0, 0)
        elif ty == 'peel': add(F, peel(e['d'], .30), t, 1.0, .1)
        elif ty == 'sheet': add(F, sheet(e['d'], .24), t, 1.0, .35)
        elif ty == 'burin': add(F, burin(e['d'], .10 if e.get('script') else .13, bool(e.get('script'))), t, 1.0, .05)
        elif ty == 'doors': add(F, doors(e['d'], .34, bool(e.get('close'))), t, 1.0, 0)
    return F, B, Z


BRASS = ['trombone']
