"""The Trombone: original score. 96 bpm, 4/4; beat 0.625 s, bar 2.5 s; 36 bars.
Series ensemble (STYLE.md §7): marimba, vibraphone, harp, glockenspiel, cello and double-bass pizzicato.
The music moves through the eras: D Dorian open fifths for the sackbut, B♭ for the ladder, a chromatic slide, classical C major
for 1808, a B♭ drone under the valve, swing for jazz, and the opening figure back in B♭ major for the ending.
The trombones themselves sound only as the film's subject (notes on the picture's events, see foley.py)."""

BEAT, BAR = 0.625, 2.5
def bt(bar, beat=1.0): return (bar - 1) * BAR + (beat - 1) * BEAT     # bar 1 beat 1 = 0.0 s

# chords: (triad in octave 3–4, bass root)
CH = {
    'Dm': ([62, 65, 69], 38), 'C': ([60, 64, 67], 36), 'F': ([60, 65, 69], 41), 'Bb': ([58, 62, 65], 34),
    'G': ([59, 62, 67], 43), 'G7': ([59, 65, 67], 43), 'Eb': ([58, 63, 67], 39), 'Bb7': ([56, 62, 65], 34),
    'Eb7': ([55, 61, 63], 39), 'F7': ([57, 63, 65], 41), 'Am': ([57, 60, 64], 45),
}
# the opening figure: two bars of quarter notes, intervals above the tonic (Dorian, then major at the end)
FIG_DOR = [0, 7, 10, 7, 9, 7, 3, 0]
FIG_MAJ = [0, 7, 11, 7, 9, 7, 4, 0]


def score():
    E = []
    def n(t, inst, p, d, v, pan=0.0, g=1.0, **kw): E.append(dict(t=round(t, 4), inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=g, **kw))

    def figure(bar, tonic, steps, v=.30, inst='harp', pan=-.25, glock=True):
        for k, s in enumerate(steps):
            n(bt(bar, 1 + k), inst, tonic + s, 1.1, v * (1.12 if k % 4 == 0 else 1.0), pan)
            if glock and k % 4 == 0: n(bt(bar, 1 + k), 'glockenspiel', tonic + s + 24, .5, v * .5, .45)

    def bass(bar, ch, beats=(1, 3), v=.48, walk=None):
        r = CH[ch][1]
        for i, b in enumerate(beats):
            p = r if walk is None else walk[i]
            n(bt(bar, b), 'cellos_pizz', p + 12 if p < 40 else p, .9, v, .1)
            n(bt(bar, b), 'contrabass_pizz', p if p >= 33 else p + 12, .9, v * .8, .1)

    def ostinato(bar, ch, v=.26, beats=(1, 2, 3, 4), eighths=False, pan=-.2):
        tri = CH[ch][0]; pat = [tri[0], tri[2], tri[1], tri[2]]
        for b in beats:
            for h in ((0, .5) if eighths else (0,)):
                k = int((b - 1) * 2 + h * 2) % 4
                n(bt(bar, b + h), 'marimba', pat[k], .28, v * (1.1 if (b == 1 and h == 0) else (.9 if h else 1.0)), pan)

    def pad(t, ch, d, v=.18, up=12, pan=.25):
        for p in CH[ch][0]: n(t, 'vibraphone', p + up, d, v, pan)

    # ── ASSEMBLE, bars 1–4 (0–10): the figure on harp in D Dorian over open fifths; clacks fall on the beats (foley)
    for bar in (1, 3): n(bt(bar), 'harp', 50, 4.4, .26, -.1); n(bt(bar), 'harp', 57, 4.4, .24, .1)
    figure(1, 62, FIG_DOR, .28); figure(3, 62, FIG_DOR[:6] + [5, 2], .26)
    # ── ORIGIN, bars 5–8 (10–20): pizzicato bass enters; the harp turns to arpeggios
    for bar, ch in [(5, 'Dm'), (6, 'C'), (7, 'F'), (8, 'C')]:
        bass(bar, ch, v=.40)
        tri = CH[ch][0]
        for k, p in enumerate([tri[0], tri[1], tri[2], tri[1]]): n(bt(bar, 1 + k), 'harp', p + 12, .9, .22, -.25)
    n(bt(7), 'glockenspiel', 89, .6, .16, .45)                      # the U-slide forms
    # ── LADDER, bars 9–12 (20–30): B♭; thins for the buzz; the trombone's harmonics are the melody (foley)
    pad(bt(9), 'Bb', 2.4, .16)
    for bar, p in [(10, 86), (11, 82)]: n(bt(bar), 'harp', p, 2.0, .22, .35)
    for bar in (11, 12):
        ostinato(bar, 'Bb', .20, beats=(1, 2, 3, 4) if bar == 11 else (1, 2, 3))
        n(bt(bar), 'contrabass_pizz', 34 + 12, 1.2, .34, .1)
    pad(bt(11), 'Bb', 3.0, .14)
    # 28.75–30.0: silence. 30.0: the slide's first move (foley)
    # ── POSITIONS, bars 13–18 (30–45): F under position 2; a pedal under the chromatic descent; the union as a harp run
    for bar in (13, 14):
        ostinato(bar, 'F', .18, beats=(1, 2, 3, 4) if bar == 14 else (2, 3, 4))
        n(bt(bar), 'contrabass_pizz', 41, 1.4, .36, .1)
    for bar in (15, 16): n(bt(bar), 'contrabass_pizz', 41, 1.8, .38, .1); n(bt(bar), 'cellos_pizz', 53, 1.8, .26, .1)
    n(bt(15), 'vibraphone', 77, 2.4, .14, .3)
    for k, p in enumerate(range(52, 78)): n(38.75 + k * .026, 'harp', p, .9, .16 + .002 * k, -.3 + k * .02)
    n(38.75 + 26 * .026, 'glockenspiel', 89, 1.0, .18, .4)
    # bars 17–18: resolve to B♭, then step up to C for the history
    bass(17, 'Bb', v=.42); ostinato(17, 'Bb', .22, eighths=True)
    pad(bt(17), 'Bb', 2.4, .16)
    # ── HISTORY, bars 18–22 (42.5–55): classical C major — harp Alberti eighths, walking pizzicato
    for bar, ch in [(18, 'C'), (19, 'G'), (20, 'C')]:
        tri = CH[ch][0]; alb = [tri[0], tri[2], tri[1], tri[2]]
        for k in range(8): n(bt(bar, 1 + k * .5), 'harp', alb[k % 4] + 12, .5, .19 * (1.1 if k == 0 else 1), -.25)
        r = CH[ch][1]
        bass(bar, ch, beats=(1, 2, 3, 4), v=.36, walk=[r, r + 7, r + 4, r + 7])
    # bar 21 (50–52.5): the music clears for the three trombones (51.25): one low C, held
    n(bt(21), 'contrabass_pizz', 36, 2.0, .40, .1); n(bt(21), 'harp', 48, 3.0, .20, -.1)
    # bar 22: G7, the turn toward the valve
    bass(22, 'G7', beats=(1, 3), v=.34); pad(bt(22), 'G7', 2.0, .13)
    # ── VALVE, bars 23–26 (55–65): a B♭ drone; F under "a fourth lower"; back to B♭ on the release
    for bar in (23, 24, 25):
        n(bt(bar), 'contrabass_pizz', 34, 2.2, .36, .1)
        n(bt(bar), 'vibraphone', 58, 2.5, .12, -.2); n(bt(bar), 'vibraphone', 65, 2.5, .10, .2)
    n(bt(25, 4), 'contrabass_pizz', 29 + 12, 1.6, .40, .1); n(bt(25, 4), 'vibraphone', 57, 1.6, .11, .2)
    n(bt(26), 'contrabass_pizz', 34, 2.2, .34, .1); pad(bt(26, 2), 'Bb', 1.8, .12)
    # ── BELL, bars 27–28 (65–68.75): the bell grows — rising harp arpeggios, crescendo
    for k, p in enumerate([46, 50, 53, 58, 62, 65, 70, 74, 77, 82]): n(65.5 + k * .23, 'harp', p, 1.0, .14 + .016 * k, -.3 + k * .06)
    n(bt(27), 'contrabass_pizz', 39, 1.8, .34, .1); n(bt(28), 'contrabass_pizz', 41, 1.2, .38, .1)
    pad(bt(28), 'F', 1.2, .14)
    # ── JAZZ (68.75–80): swung marimba comping, a walking bass; silence 71.6–72.5; the glissandos are the trombone's (foley)
    SW = 2 / 3                                                      # swung eighth: the "and" falls two thirds into the beat
    def comp(bar, ch, beats=(2, 4), v=.20):
        for b in beats:
            for p in CH[ch][0]: n(bt(bar, b - 1 + SW) if b > 1 else bt(bar, b), 'marimba', p, .22, v, -.2)
    def walk(bar, notes, v=.42):
        for k, p in enumerate(notes): n(bt(bar, 1 + k), 'contrabass_pizz', p, .55, v, .1); n(bt(bar, 1 + k), 'cellos_pizz', p + 12, .5, v * .5, .1)
    for b, p in [(3, 34), (4, 38)]: n(bt(28, b), 'contrabass_pizz', p, .55, .42, .1)
    comp(28, 'Bb7', beats=(4,))
    walk(29, [41, 43]); comp(29, 'Bb7', beats=(2,))
    n(bt(29, 3), 'contrabass_pizz', 44, .3, .40, .1)                # a short pickup, then silence at 71.6
    walk(30, [34, 38, 41, 43]); comp(30, 'Bb7')
    walk(31, [39, 43, 46, 44]); comp(31, 'Eb7')
    walk(32, [34, 38, 41, 40]); comp(32, 'F7', beats=(2,)); comp(32, 'F7', beats=(4,), v=.16)
    n(bt(30, 1 + SW), 'glockenspiel', 94, .3, .12, .45)
    # ── ENDING, bars 33–36 (80–90): the opening figure in B♭ major; the cadence under the title block
    figure(33, 58, FIG_MAJ, .26, pan=-.2)
    bass(33, 'Bb', v=.38); bass(34, 'Eb', beats=(1,), v=.36); bass(34, 'F', beats=(3,), v=.36)
    pad(bt(33), 'Bb', 2.4, .12)
    # 86.25: the title block; final chord
    n(86.25, 'contrabass_pizz', 34, 2.0, .46, 0); n(86.25, 'cellos_pizz', 46, 2.0, .40, 0)
    for k, p in enumerate([46, 53, 58, 62, 65, 70]): n(86.25 + k * .07, 'harp', p, 4.0, .26, -.2 + k * .08)
    for p in (62, 65, 70): n(86.25, 'vibraphone', p, 3.6, .18, .2)
    n(87.5, 'glockenspiel', 94, 1.4, .14, .45)
    return E


SCORE_INSTRUMENTS = ['marimba', 'vibraphone', 'harp', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz']
