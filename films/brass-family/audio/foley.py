"""Foley and the instruments' own notes, driven by the page's event list (events.json), so every sound sits on its frame.
Sounds from the mechanism (STYLE.md §7): metal ticks of three micro-clicks, a thin metallic swish for a section cut,
brass clacks for landings, air for lifts; plus the film's own: the raw lip buzz, valve pistons, the trombone slide."""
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


def lip_buzz(t0, t1, f_steps, fade_out=(23.5, 24.2)):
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


PAN = {'trumpet': -.15, 'trumpet_stac': -.05, 'trombone': .0, 'horn': .2, 'tuba': .35}


def foley(ev, dur):
    """returns (foley, brass notes, lip buzz), stereo at SR"""
    F = np.zeros((int(dur * SR), 2), np.float32)
    B = np.zeros_like(F); Z = np.zeros_like(F)
    for e in ev:
        t, ty = e['t'], e['type']
        if ty == 'lift': add(F, air(.5, .22 if e.get('soft') else .32, 600, 3200), t, 1.0, .1)
        elif ty == 'unwind':
            d = e['d']; big = e.get('big'); soft = e.get('soft')
            add(F, creak_metal(d, .55 if big else (.35 if soft else .45), 18 if big else 12), t, 1.0, 0)
            add(F, whoosh(d * .9, .5 if big else .32), t + d * .05, 1.0, -.1)
            if big: add(F, air(d, .25, 200, 900), t, 1.0, .1)
        elif ty == 'draw': add(F, pen(.5, .14), t, 1.0, .2)
        elif ty == 'tick': add(F, tick(.38), t, 1.0, .25)
        elif ty == 'cut': add(F, swish_metal(e.get('d', 1.0), .30), t, 1.0, 0)
        elif ty == 'slidein': add(F, air(.6, .18, 300, 1500), t, 1.0, -.4)
        elif ty == 'press': add(F, clack(.18, .6, .2), t, 1.0, -.4)
        elif ty == 'air':
            d = e['d']; x = air(d, .16 if e.get('soft') else .26, 400, 2200, 1.4)
            add_pan(F, x, t, -.6, .6)                    # the air travels from the mouthpiece to the bell
        elif ty == 'descend': add(F, air(.6, .22, 400, 2200), t, 1.0, 0)
        elif ty == 'land': add(F, clack(.55 if e.get('big') else .45, .8 if e.get('big') else 1.0), t, 1.0, 0)
        elif ty == 'valve':
            if e.get('big'): add(F, thock(.75, True), t, 1.0, -.15)
            else:
                for k in range(max(1, e.get('n', 1))): add(F, thock(.42), t + k * .009, 1.0, -.1)
        elif ty == 'valveup': add(F, valve_up(.35), t, 1.0, -.1)
        elif ty == 'slide': add(F, air(e.get('d', 1.0), .25, 500, 2600), t, 1.0, -.5)
        elif ty == 'slidemove': add(F, slide_swish(e['d'] + .1, .22 if not e.get('back') else .3), t, 1.0, .2)
        elif ty == 'buzz': add(Z, lip_buzz(t, min(e['t1'], 24.3), e['f']), t, 1.0, -.3)
        elif ty == 'note':
            inst, p, d = e['inst'], e['p'], e['d']
            vel = .72 if inst != 'trumpet_stac' else .82
            x = S.note(inst, p, d, vel, release=.5 if inst != 'trumpet_stac' else .25)
            add(B, x, t, .9 if inst != 'trumpet_stac' else 1.5, PAN.get(inst, 0))
        elif ty == 'chord':
            for inst, p, pan, g in [('tuba', 34, .35, .85), ('trombone', 62, .05, .65), ('horn', 65, .2, .7), ('trumpet', 70, -.25, .6)]:
                x = S.note(inst, p, 3.3, .7, release=1.2, attack=.04)
                add(B, x, t, g, pan)
    return F, B, Z


BRASS = ['trumpet', 'trumpet_stac', 'trombone', 'horn', 'tuba']
