"""The French Horn: original score. 6/8 at 75 dotted-quarter beats a minute; a beat is 0.8 s, a bar 1.6 s, an eighth 0.267 s.
Series ensemble (STYLE.md §7): marimba, vibraphone, harp, glockenspiel, cello and double-bass pizzicato. The hunt's lilt.
The opening figure is the hunting call the horn plays later (A A D A F♯ A D: rungs of the D horn's ladder), first on the harp
in D; the hand horn's section is in F, gentle and classical; under the rotors a low pedal that steps down a semitone with
each turn; the double horn's section warms through B♭ and F; at the end the call returns in F, now on the horn itself.
The ensemble thins under every horn phrase. The horns themselves sound only as the film's subject (see foley.py).
The engraved plates (0–11.2, 28.8–53.8, 65.25–69.8) are the 1700s–1800s: there the same parts are played on harpsichord
and a string quartet (bowed cellos for the held bass, the quartet's chords for the pads); the present day keeps the series
ensemble."""

BEAT, BAR, E = 0.8, 1.6, 0.8 / 3
def bt(bar, beat=1.0): return (bar - 1) * BAR + (beat - 1) * BEAT     # bar 1 beat 1 = 0.0 s
def e8(bar, k): return (bar - 1) * BAR + k * E                       # bar, eighth 0..5

CH = {
    'D': ([62, 66, 69], 38), 'A': ([61, 64, 69], 45), 'G': ([62, 67, 71], 43), 'A7': ([61, 67, 69], 45),
    'F': ([60, 65, 69], 41), 'C': ([60, 64, 67], 36), 'C7': ([58, 64, 67], 36), 'Bb': ([62, 65, 70], 34),
    'Dm': ([62, 65, 69], 38), 'Gm': ([62, 67, 70], 43), 'Eb': ([63, 67, 70], 39),
}
CALL = [(9, 2), (9, 1), (14, 2), (9, 1), (6, 2), (9, 1), (2, 3)]       # semitones over the tonic's octave, eighths


ENG = [(0, 11.2), (28.8, 53.8), (65.25, 69.8)]                         # the engraved plates (film.js SEC)
def eng(t): return any(a <= t < b for a, b in ENG)


def score():
    N = []
    def put(t, inst, p, d, v, pan=0.0, **kw): N.append(dict(t=round(t, 4), inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=1.0, **kw))

    def n(t, inst, p, d, v, pan=0.0):
        """the series ensemble today; on the engraved plates its parts go to the period band"""
        if not eng(t): return put(t, inst, p, d, v, pan)
        if inst in ('harp', 'marimba'): return put(t, 'harpsichord', p, max(d, .35), v * 1.15, pan)
        if inst == 'glockenspiel': return put(t, 'harpsichord', p - 12, .5, v * 1.3, pan)
        if inst == 'contrabass_pizz': return put(t, 'cellos', p if p >= 36 else p + 12, d, v * .42, pan, attack=.12, release=.6)
        if inst == 'vibraphone': return                                  # the pads: the quartet plays them (quartet())
        put(t, inst, p, d, v, pan)

    def quartet(t, ch, d, v=.12):
        """string quartet, sustained: cello on the root, viola and two violins on the triad"""
        tri, r = CH[ch]
        for inst, p, pan in [('cellos', r + 12 if r < 40 else r, .15), ('violas', tri[0], .05), ('violin', tri[2], -.1), ('violin', tri[1] + 12, -.25)]:
            put(t, inst, p, d, v, pan, attack=.18, release=.7)

    def bass(bar, ch, beats=(1, 2), v=.40, walk=None):
        r = CH[ch][1]
        for i, b in enumerate(beats):
            p = r if walk is None else walk[i]
            n(bt(bar, b), 'cellos_pizz', p + 12 if p < 40 else p, .7, v, .1)
            n(bt(bar, b), 'contrabass_pizz', p if p >= 31 else p + 12, .7, v * .8, .1)

    def lilt(bar, ch, v=.18, ks=range(6), pan=-.2, inst='marimba'):     # 6/8: root, fifth, third, fifth, third, fifth
        tri = CH[ch][0]; pat = [tri[0], tri[2], tri[1], tri[2], tri[1], tri[2]]
        for k in ks: n(e8(bar, k), inst, pat[k], .25, v * (1.15 if k in (0, 3) else .9), pan)

    def pad(t, ch, d, v=.12, up=12, pan=.25):
        for p in CH[ch][0]: n(t, 'vibraphone', p + up, d, v, pan)

    def call(t0, tonic, inst='harp', v=.24, glock=False, pan=-.25):
        t = t0
        for k, (s, l) in enumerate(CALL):
            n(t, inst, tonic + s, l * E + .3, v * (1.12 if k in (0, 2, 4) else 1.0), pan)
            if glock and k in (0, 2, 6): n(t, 'glockenspiel', tonic + s + 24, .5, .12, .45)
            t += l * E

    def drone(t0, t1, root, v=.18):                 # under a horn note: a held low root and its fifth, nothing melodic
        t = t0
        while t < t1 - .2:
            d = min(1.6, t1 - t)
            n(t, 'contrabass_pizz', root, d, v, .1); n(t, 'vibraphone', root + 19, d + .3, .05, -.2)
            t += 1.6

    # ── HUNT, bars 1–7 (0–11.2): open fifths in D on the harp; the call, foreshadowed; glockenspiel on its accents
    for bar in (1, 3, 5): n(bt(bar), 'harp', 38, 3.4, .24, -.1); n(bt(bar), 'harp', 45, 3.4, .22, .1)
    call(bt(2), 62, v=.25, glock=True)
    lilt(4, 'D', .14, ks=(0, 3)); lilt(5, 'G', .15, ks=(0, 2, 3, 5)); lilt(6, 'A', .15, ks=(0, 2, 3, 5))
    call(bt(5, 2), 62, v=.22)                                           # 7.2: the bell points back
    pad(bt(6), 'A7', 1.6, .10); n(bt(7), 'harp', 38, 1.8, .22, -.1); n(bt(7), 'harp', 57, 1.8, .18, .1)
    # ── LADDER, bars 8–18 (11.2–28.8): thin under the buzz; marimba as the spiral draws; out of the way for the rungs
    n(bt(8), 'contrabass_pizz', 38, 1.6, .30, .1); pad(bt(8), 'D', 3.2, .08, up=0)
    lilt(9, 'D', .12, ks=(0, 3))
    for k, p in enumerate([50, 57, 62, 66, 69, 74, 78, 81]): n(15.2 + k * .2, 'harp', p, 1.0, .12 + .008 * k, -.3 + k * .08)   # the spiral draws
    n(bt(11), 'contrabass_pizz', 38, 1.6, .28, .1); lilt(11, 'D', .12, ks=(0, 3))
    drone(bt(12), bt(14), 38, .16)                                      # the low rungs, 18.9–20.0
    n(bt(14), 'glockenspiel', 86, .6, .10, .45); drone(bt(14), bt(15, 2), 38, .14)   # the rip, 21.6–23.1
    bass(16, 'A', beats=(1,), v=.32); lilt(16, 'A7', .14, ks=(0, 2, 3, 5))
    drone(bt(17), bt(19), 38, .15)                                      # the call, 25.6–28.8
    # ── HAND, bars 19–30 (28.8–48.0): F major, gentle; silence before the hand closes; a classical cadence under Mozart
    n(bt(19), 'contrabass_pizz', 41, 1.6, .40, .1); n(bt(19), 'cellos_pizz', 53, 1.6, .28, .1); pad(bt(19), 'F', 1.6, .11)
    for bar, ch in [(20, 'F'), (21, 'C7')]:
        lilt(bar, ch, .15, inst='harp'); bass(bar, ch, beats=(1,), v=.32)
    n(bt(22), 'contrabass_pizz', 41, 1.2, .28, .1); lilt(22, 'F', .12, ks=(0, 3), inst='harp')
    # 33.6–34.4: silence (the mix gates the music); the bend note 34.4–38.4 over a soft F drone
    drone(bt(22, 2) + .8, bt(25), 41, .14)
    for bar, ch in [(25, 'C7'), (26, 'F')]:
        lilt(bar, ch, .14, inst='harp'); bass(bar, ch, beats=(1,), v=.30)
    n(bt(27), 'contrabass_pizz', 41, 1.6, .30, .1); n(bt(28), 'contrabass_pizz', 36, .8, .30, .1); n(bt(28, 2), 'contrabass_pizz', 41, 1.4, .30, .1)
    # bars 29–30: Mozart — Alberti harp in F, a cadence to C
    alb = {'F': [53, 60, 57, 60, 57, 60], 'Bb': [58, 62, 65, 62, 65, 62], 'C7': [48, 58, 52, 58, 52, 58], 'C': [48, 55, 52, 55, 52, 55]}
    for bar, chs in [(29, ['F', 'Bb']), (30, ['C7', 'C'])]:
        for h, ch in enumerate(chs):
            for k in range(3): n(e8(bar, 3 * h + k), 'harp', alb[ch][3 * h + k] + 12, .4, .16 * (1.1 if k == 0 else 1), -.25)
        bass(bar, chs[0], beats=(1,), v=.30); bass(bar, chs[1], beats=(2,), v=.30)
    n(bt(30, 2), 'glockenspiel', 84, .6, .10, .45)
    # ── ROTOR, bars 31–40 (48.0–64.0): a low F pedal; silence before the first turn; the bass steps down with each rotor
    n(bt(31), 'contrabass_pizz', 41, 1.6, .44, .1); n(bt(31), 'cellos_pizz', 53, 1.6, .30, .1); pad(bt(31), 'F', 1.6, .12)
    lilt(32, 'F', .14); lilt(33, 'F', .13, ks=(0, 2, 3, 5)); n(bt(32), 'contrabass_pizz', 41, 1.6, .30, .1)
    drone(bt(34) - .2, 53.5, 41, .15)                                   # the open note, 52.6–53.5; 53.6–54.5 silence
    pad(54.6, 'F', 2.4, .08); n(54.6, 'contrabass_pizz', 41, 2.4, .26, .1)   # rotor 2 turns: the air takes its loop
    n(bt(36), 'contrabass_pizz', 41, 1.2, .24, .1)
    for t, p in [(58.4, 40), (60.9, 39), (62.5, 38)]:                   # the ladder turns: E, E♭, D
        n(t, 'contrabass_pizz', p, 1.4, .42, .1); n(t, 'cellos_pizz', p + 12, 1.2, .24, .1)
        n(t + .05, 'vibraphone', p + 36, 1.0, .07, .3)
    # ── DOUBLE, bars 41–49 (64.0–78.4): warmer, the ensemble back: B♭ and F; thin under the two F5s
    n(bt(41), 'contrabass_pizz', 34, 1.6, .44, .1); n(bt(41), 'cellos_pizz', 46, 1.6, .32, .1); pad(bt(41), 'Bb', 1.6, .12)
    for bar, ch in [(42, 'Bb'), (43, 'F'), (44, 'Gm')]:
        lilt(bar, ch, .16); bass(bar, ch, v=.32)
    n(bt(44, 2), 'harp', 74, .8, .14, -.2)
    # 70.4: the thumb — a chord change to B♭ on the downbeat
    n(bt(45), 'contrabass_pizz', 34, 1.6, .42, .1); pad(bt(45), 'Bb', 1.6, .12); n(bt(45), 'glockenspiel', 82, .6, .12, .45)
    lilt(46, 'Bb', .14, ks=(0, 2, 3, 5)); bass(46, 'Bb', beats=(1,), v=.30)
    drone(bt(47) - .1, bt(48, 2), 41, .14)                              # F5 on the F side, 74.5
    n(bt(48, 2), 'contrabass_pizz', 34, .8, .28, .1)
    drone(76.4, bt(50), 34, .14)                                        # F5 on the B♭ side, 76.5
    pad(bt(49, 2), 'C7', .8, .10)
    # ── ENDING, bars 50–56 (78.4–90): the call in F on the harp, under the narration; the horn plays it (84.8); final chord
    n(bt(50), 'contrabass_pizz', 41, 1.6, .40, .1); n(bt(50), 'cellos_pizz', 53, 1.6, .30, .1)
    n(79.2, 'glockenspiel', 89, .6, .12, .45)
    call(bt(51), 65, v=.20)
    for bar, ch in [(51, 'F'), (52, 'Bb'), (53, 'C7')]:
        bass(bar, ch, beats=(1,), v=.30); lilt(bar, ch, .11, ks=(0, 3), inst='vibraphone', pan=.25)
    pad(bt(53, 2), 'C7', .8, .09)
    for bar, ch in [(54, 'F'), (55, 'C7')]:                             # under the horn's call: chords on the beats only
        for b in (1, 2): n(bt(bar, b), 'harp', CH[ch][1] + 12, .7, .18, -.15); n(bt(bar, b), 'harp', CH[ch][0][1], .7, .13, .15)
        bass(bar, ch, beats=(1,), v=.30)
    # 88.0: the final chord, F major (the title block draws on from 85.6)
    n(88.0, 'contrabass_pizz', 41, 2.0, .44, 0); n(88.0, 'cellos_pizz', 53, 2.0, .36, 0)
    for k, p in enumerate([53, 60, 65, 69, 72, 77]): n(88.0 + k * .06, 'harp', p, 2.0, .24, -.2 + k * .08)
    for p in (69, 72, 77): n(88.0, 'vibraphone', p, 2.0, .15, .2)
    n(88.8, 'glockenspiel', 89, 1.1, .12, .45)
    # ── the quartet under the plates: chords on the bar lines (the pads' places), thinner under the horn's phrases
    for bar, ch, d, v in [(1, 'D', 3.2, .10), (3, 'D', 3.2, .10), (5, 'G', 1.6, .10), (6, 'A7', 1.6, .10), (7, 'D', 1.8, .11)]: quartet(bt(bar), ch, d, v)
    for bar, ch, d, v in [(19, 'F', 1.6, .11), (20, 'F', 1.6, .10), (21, 'C7', 1.6, .10), (22, 'F', .8, .09),
                          (25, 'C7', 1.6, .09), (26, 'F', 1.6, .09), (27, 'F', 1.6, .09), (28, 'C7', 1.6, .09)]: quartet(bt(bar), ch, d, v)
    for t, ch in [(bt(29), 'F'), (bt(29, 2), 'Bb'), (bt(30), 'C7'), (bt(30, 2), 'C')]: quartet(t, ch, .8, .10)       # Mozart
    for bar, ch, d, v in [(31, 'F', 1.6, .11), (32, 'F', 1.6, .10), (33, 'F', 1.6, .09)]: quartet(bt(bar), ch, d, v)
    for bar, ch in [(42, 'Bb'), (43, 'F'), (44, 'Gm')]: quartet(bt(bar), ch, 1.6, .10)                           # the catalogue
    return N


SCORE_INSTRUMENTS = ['marimba', 'vibraphone', 'harp', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz', 'harpsichord', 'cellos', 'violas', 'violin']
