"""The Tuba: original score. 3/4 at 120 beats a minute; a beat is 0.5 s, a bar 1.5 s.
Series ensemble (STYLE.md §7): marimba, vibraphone, harp, glockenspiel, cello and double-bass pizzicato. A waltz.
The serpent's section is a chant in D on open fifths; under the lips and the serpent's scale only a drone; the ophicleide's
section turns to D minor and holds still under the Dies irae; the bass tuba's section is in F and empties out for its valves;
today's tuba brings a B♭ waltz, steps aside for the pedal, doubles the run down the bottom octave high on the marimba (so
the low notes can be followed on small speakers), and lands on B♭ when the octave is whole; the ending waltzes in B♭.
The instruments themselves sound only as the film's subject (see foley.py)."""

BEAT, BAR = 0.5, 1.5
def bt(bar, beat=1.0): return (bar - 1) * BAR + (beat - 1) * BEAT     # bar 1 beat 1 = 0.0 s

CH = {
    'D5': ([62, 69, 74], 38), 'Dm': ([62, 65, 69], 38), 'C': ([60, 64, 67], 36), 'G7': ([59, 65, 67], 43), 'Am': ([60, 64, 69], 45),
    'Gm': ([62, 67, 70], 43), 'A7': ([61, 67, 69], 45), 'F': ([60, 65, 69], 41), 'C7': ([58, 64, 67], 36), 'Bb': ([62, 65, 70], 34),
    'Eb': ([63, 67, 70], 39), 'F7': ([60, 63, 69], 41), 'Cm': ([60, 63, 67], 36),
}


def score():
    N = []
    def n(t, inst, p, d, v, pan=0.0): N.append(dict(t=round(t, 4), inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=1.0))

    def waltz(bar, ch, v=.15, inst='marimba', bv=.34, pan=-.2):     # oom-pah-pah: the root, then the chord twice
        tri, r = CH[ch]
        n(bt(bar), 'contrabass_pizz', r if r >= 31 else r + 12, .9, bv, .1); n(bt(bar), 'cellos_pizz', r + 12, .9, bv * .7, .1)
        for b in (2, 3):
            for p in tri: n(bt(bar, b), inst, p, .35, v * (1.0 if b == 2 else .85), pan)

    def pad(t, ch, d, v=.10, up=12, pan=.25):
        for p in CH[ch][0]: n(t, 'vibraphone', p + up, d, v, pan)

    def drone(t0, t1, root, v=.16, fifth=True):     # under an instrument's notes: a held low root (and its fifth, high), nothing melodic
        t = t0
        while t < t1 - .2:
            d = min(1.5, t1 - t)
            n(t, 'contrabass_pizz', root, d, v, .1)
            if fifth: n(t, 'vibraphone', root + 31, d + .3, .045, -.2)
            t += 1.5

    # ── SERPENT, bars 1–9 (0–13.5): open fifths in D on the harp; a chant on the vibraphone; the glockenspiel as it draws
    for bar in (1, 3, 5, 7): n(bt(bar), 'harp', 38, 3.2, .24, -.1); n(bt(bar), 'harp', 45, 3.2, .22, .1)
    n(.3, 'glockenspiel', 86, .6, .10, .45)
    chant = [(62, 1), (64, 1), (65, 1), (67, 2), (65, 1), (64, 1), (62, 2), (60, 1), (62, 2)]      # D Dorian, in beats
    t = bt(2)
    for k, (p, l) in enumerate(chant): n(t, 'vibraphone', p, l * BEAT + .4, .14 * (1.1 if k in (0, 3, 6) else 1), .2); t += l * BEAT
    for bar in (5, 6): n(bt(bar, 2), 'marimba', 69, .3, .12, -.2); n(bt(bar, 3), 'marimba', 74, .3, .11, -.2)
    n(bt(6), 'harp', 57, 1.2, .14, .2)
    for bar, ch in [(7, 'D5'), (8, 'C'), (9, 'D5')]:                    # under v02: a quiet waltz in D
        tri, r = CH[ch]; n(bt(bar), 'cellos_pizz', r + 12, .9, .26, .1)
        for b in (2, 3): n(bt(bar, b), 'harp', tri[1], .4, .12, -.2); n(bt(bar, b), 'harp', tri[2], .4, .10, .2)
    n(11.3, 'glockenspiel', 86, .5, .09, .45)
    # ── HOLES, bars 10–18 (13.5–27.0): a C drone under the buzz and the scale; a small waltz in C under v06
    drone(13.6, 18.2, 36, .13)
    n(18.4, 'harp', 48, 1.0, .16, -.1); n(18.4, 'harp', 55, 1.0, .14, .1)
    drone(19.3, 23.1, 36, .11, fifth=False)                              # the scale C2 … B2, 19.5–23.0
    n(23.2, 'glockenspiel', 84, .5, .10, .45)
    for bar, ch in [(17, 'C'), (18, 'G7')]: waltz(bar, ch, .12, inst='harp', bv=.26)
    # ── KEYS, bars 19–31 (27.0–46.0): D minor; still under the key demo and the Dies irae
    n(28.4, 'contrabass_pizz', 38, 1.4, .40, .1); n(28.4, 'cellos_pizz', 50, 1.4, .28, .1); pad(28.4, 'Dm', 1.4, .10)
    for bar, ch in [(21, 'Dm'), (22, 'Gm'), (23, 'A7')]: waltz(bar, ch, .14)
    n(bt(24), 'contrabass_pizz', 38, 1.5, .32, .1); pad(bt(24), 'Dm', 1.5, .09)
    for k in range(9): n(32.4 + k * .11, 'glockenspiel', [86, 89, 93, 86, 89, 93, 86, 89, 93][k] - 12, .3, .05, .4)   # the keys take their colour
    drone(34.2, 37.4, 38, .13)                                           # the key demo: C3, E3
    n(38.3, 'glockenspiel', 86, .6, .12, .45); pad(38.3, 'Dm', 3.0, .09)  # Berlioz
    for bar, ch in [(27, 'Dm'), (28, 'A7')]:
        tri, r = CH[ch]; n(bt(bar), 'contrabass_pizz', r, .9, .30, .1)
        for b in (2, 3): n(bt(bar, b), 'harp', tri[0], .35, .12, -.2); n(bt(bar, b), 'harp', tri[2], .35, .10, .2)
    drone(41.3, 46.0, 38, .17)                                           # the Dies irae, 41.5–46.0: a held D minor, nothing else
    pad(41.3, 'Dm', 4.5, .06, up=0)
    # ── VALVES (46.0–58.0): F major under v10; empty for the open note and the valves
    n(46.8, 'contrabass_pizz', 41, 1.5, .40, .1); n(46.8, 'cellos_pizz', 53, 1.5, .28, .1); pad(46.8, 'F', 1.5, .10)
    for bar, ch in [(33, 'F'), (34, 'C7'), (35, 'F')]: waltz(bar, ch, .13)
    for k in range(5): n(51.6 + k * .16, 'glockenspiel', 84 + 2 * k, .3, .06, .4)    # the valves take their colour
    drone(52.4, 53.8, 41, .12, fifth=False)                              # F2 open, 53.0; silence 53.9–54.45; E2, E♭2: alone
    n(57.4, 'harp', 46, .5, .14, -.2); n(57.7, 'harp', 50, .5, .14, 0); n(57.85, 'harp', 53, .6, .15, .2)   # pickup to B♭
    # ── BOTTOM (58.0–80.5): a B♭ waltz; silence before the pedal; the run doubled high; B♭ when the octave is whole
    n(58.9, 'contrabass_pizz', 34, 1.4, .42, .1); n(58.9, 'cellos_pizz', 46, 1.4, .30, .1); pad(58.9, 'Bb', 1.4, .11)
    for bar, ch in [(41, 'Bb'), (42, 'Eb'), (43, 'F7'), (44, 'Bb')]: waltz(bar, ch, .14)
    n(61.2, 'glockenspiel', 82, .5, .08, .45)
    # 65.9–66.5: silence (the mix gates the music); the pedal alone, 66.5–67.9
    for bar, ch in [(47, 'Bb'), (48, 'Gm')]: waltz(bar, ch, .11, inst='harp', bv=.24)      # the rows draw in, 69.0–70.6
    pad(71.6, 'Bb', 8.0, .05, up=12)                                     # an open B♭ held high under the run
    for k, p in enumerate([34, 33, 32, 31, 30, 29, 28]): n(72.0 + k * .5, 'marimba', p + 36, .4, .13, -.25)
    n(75.4, 'glockenspiel', 76, .5, .07, .45)                            # out of reach
    n(76.5, 'glockenspiel', 82, .6, .11, .45)                            # the fourth valve
    for j, p in enumerate([27, 26, 25, 24, 23]): n(77.0 + j * .5, 'marimba', p + 36, .4, .13, -.25)
    # 79.5: the pedal again, and B♭: the octave is whole
    n(79.5, 'cellos_pizz', 46, 1.2, .30, .1)
    for k, p in enumerate([58, 62, 65, 70]): n(79.5 + k * .05, 'harp', p, 1.2, .18, -.2 + k * .12)
    n(79.55, 'glockenspiel', 82, .8, .12, .45)
    # ── ENDING (80.5–90.0): the waltz in B♭ under the narration; the final chord at 88.0 (the title block draws on from 86.0)
    for bar, ch in [(55, 'Bb'), (56, 'Eb'), (57, 'F7'), (58, 'Bb')]: waltz(bar, ch, .13, bv=.30)
    n(bt(59), 'contrabass_pizz', 39, .9, .28, .1); pad(bt(59), 'Eb', .9, .08)
    n(bt(59, 3), 'harp', 65, .4, .12, -.1); n(87.6, 'harp', 69, .4, .12, .1)
    n(88.0, 'contrabass_pizz', 34, 2.0, .44, 0); n(88.0, 'cellos_pizz', 46, 2.0, .36, 0)
    for k, p in enumerate([46, 53, 58, 62, 65, 70]): n(88.0 + k * .06, 'harp', p, 2.0, .24, -.2 + k * .08)
    for p in (62, 65, 70): n(88.0, 'vibraphone', p, 2.0, .14, .2)
    n(88.8, 'glockenspiel', 82, 1.1, .12, .45)
    return N


SCORE_INSTRUMENTS = ['marimba', 'vibraphone', 'harp', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz']
