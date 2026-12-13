"""The Tuba: original score. 3/4 at 120 beats a minute; a beat is 0.5 s, a bar 1.5 s. A waltz.
Each era sounds like its own picture (TREATMENT.md §0): the woodcut church of the late 1500s on low pizzicato strings and
a frame drum over a held drone; the present day on the series ensemble (STYLE.md §7: marimba, vibraphone, harp,
glockenspiel, cello and double-bass pizzicato); the engraved plates of 1821–1835 on harpsichord and a string quartet.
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
    def n(t, inst, p, d, v, pan=0.0, **kw): N.append(dict(t=round(t, 4), inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=1.0, **kw))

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

    # ── the period ensembles
    def quartet(t, ch, d, v=.12):
        """string quartet, sustained: cello on the root, viola and two violins on the triad"""
        tri, r = CH[ch]
        for inst, p, pan in [('cellos', r + 12 if r < 40 else r, .15), ('violas', tri[0], .05), ('violin', tri[2], -.1), ('violin', tri[1] + 12, -.25)]:
            n(t, inst, p, d, v, pan, attack=.18, release=.7)

    def hwaltz(bar, ch, v=.22, qv=.08):            # the engraved plates' waltz: harpsichord oom-pah-pah over the quartet
        tri, r = CH[ch]
        n(bt(bar), 'harpsichord', r + 12 if r < 40 else r, .6, v * 1.4, -.2)
        for b in (2, 3):
            for p in tri: n(bt(bar, b), 'harpsichord', p, .35, v * (1.0 if b == 2 else .85), -.25)
        quartet(bt(bar), ch, 1.45, qv)

    def sdrone(t0, t1, root, v=.12, fifth=True):     # the plates' drone: a held cello root (and the violas' fifth)
        n(t0, 'cellos', root if root >= 36 else root + 12, t1 - t0, v, .15, attack=.25, release=.6)
        if fifth: n(t0, 'violas', root + 19, t1 - t0, v * .6, -.05, attack=.25, release=.6)

    def drum(bar, v=.30):
        """frame drum in 3/4: the low stroke on one, the hand before three, the rim on three"""
        n(bt(bar), 'frame_drum', 'large', None, v, -.15); n(bt(bar, 2.5), 'frame_drum', 'hand', None, v * .4, -.15)
        n(bt(bar, 3), 'frame_drum', 'small', None, v * .6, -.15)

    # ── WOODCUT, bars 1–9 (0–13.5): the serpent in the church. A held drone on D–A in the cellos; the chant plucked low in
    # D Dorian; a frame drum from bar 2
    for t0, d in [(0, 7.2), (6.8, 6.9)]:
        n(t0, 'cellos', 38, d, .15, -.1, attack=1.2, release=1.4); n(t0, 'cellos', 45, d, .13, .1, attack=1.2, release=1.4)
    for bar in (1, 3, 5, 7): n(bt(bar), 'contrabass_pizz', 38, 1.2, .30, .1)
    chant = [(62, 1), (64, 1), (65, 1), (67, 2), (65, 1), (64, 1), (62, 2), (60, 1), (62, 2)]      # D Dorian, in beats
    t = bt(2)
    for k, (p, l) in enumerate(chant): n(t, 'cellos_pizz', p - 12, l * BEAT + .3, .40 * (1.1 if k in (0, 3, 6) else 1), -.2); t += l * BEAT
    for bar in range(2, 10): drum(bar, .26 if bar < 5 else .32)
    for bar in (5, 6): n(bt(bar, 2), 'violas_pizz', 57, .4, .26, .25); n(bt(bar, 3), 'violas_pizz', 62, .4, .24, .25)
    for bar, ch in [(7, 'D5'), (8, 'C'), (9, 'D5')]:                    # under v02: a quiet waltz in D, plucked
        tri, r = CH[ch]; n(bt(bar), 'cellos_pizz', r + 12, .9, .36, .1)
        for b in (2, 3): n(bt(bar, b), 'violas_pizz', tri[1], .4, .24, -.2); n(bt(bar, b), 'violas_pizz', tri[2], .4, .20, .2)
    n(11.3, 'violas_pizz', 74, .5, .22, .35)                             # the six holes
    # ── HOLES, bars 10–18 (13.5–27.0): a C drone under the buzz and the scale; a small waltz in C under v06
    drone(13.6, 18.2, 36, .13)
    n(18.4, 'harp', 48, 1.0, .16, -.1); n(18.4, 'harp', 55, 1.0, .14, .1)
    drone(19.3, 23.1, 36, .11, fifth=False)                              # the scale C2 … B2, 19.5–23.0
    n(23.2, 'glockenspiel', 84, .5, .10, .45)
    for bar, ch in [(17, 'C'), (18, 'G7')]: waltz(bar, ch, .12, inst='harp', bv=.26)
    # ── KEYS, bars 19–31 (27.5–46.0), the engraved plates: harpsichord and string quartet. D minor; still under the key demo
    # and the Dies irae
    n(28.4, 'harpsichord', 50, 1.0, .34, -.2); n(28.4, 'harpsichord', 38, 1.0, .28, -.1); quartet(28.4, 'Dm', 1.4, .12)
    for bar, ch in [(21, 'Dm'), (22, 'Gm'), (23, 'A7')]: hwaltz(bar, ch)
    n(bt(24), 'harpsichord', 50, .8, .28, -.2); quartet(bt(24), 'Dm', 1.5, .10)
    for k, p in enumerate([62, 65, 69, 74, 77, 81, 74, 77, 81]): n(32.4 + k * .11, 'harpsichord', p, .3, .16, .3)   # the keys take their colour
    sdrone(34.2, 37.4, 38, .11)                                          # the key demo: C3, E3
    n(38.3, 'harpsichord', 74, .6, .24, .3); quartet(38.3, 'Dm', 3.0, .09)  # Berlioz
    for bar, ch in [(27, 'Dm'), (28, 'A7')]:
        tri, r = CH[ch]; n(bt(bar), 'harpsichord', r + 12, .6, .28, -.2)
        for b in (2, 3): n(bt(bar, b), 'harpsichord', tri[0], .35, .20, -.25); n(bt(bar, b), 'harpsichord', tri[2], .35, .18, -.15)
    sdrone(41.3, 46.0, 38, .13)                                          # the Dies irae, 41.5–46.0: a held D minor, nothing else
    n(41.3, 'violin', 65, 4.7, .06, -.2, attack=.4, release=.8)
    # ── VALVES (46.0–58.0): F major under v10; empty for the open note and the valves
    n(46.8, 'harpsichord', 53, 1.0, .34, -.2); n(46.8, 'harpsichord', 41, 1.0, .28, -.1); quartet(46.8, 'F', 1.5, .12)
    for bar, ch in [(33, 'F'), (34, 'C7'), (35, 'F')]: hwaltz(bar, ch, .20)
    for k in range(5): n(51.6 + k * .16, 'harpsichord', 72 + 2 * k, .3, .16, .3)    # the valves take their colour
    sdrone(52.4, 53.8, 41, .10, fifth=False)                             # F2 open, 53.0; silence 53.9–54.45; E2, E♭2: alone
    n(57.4, 'harpsichord', 46, .5, .26, -.2); n(57.7, 'harpsichord', 50, .5, .26, 0); n(57.85, 'harpsichord', 53, .6, .28, .2)   # pickup to B♭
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


SCORE_INSTRUMENTS = ['marimba', 'vibraphone', 'harp', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz', 'cellos', 'violas_pizz', 'frame_drum',
                     'harpsichord', 'violin', 'violas']
