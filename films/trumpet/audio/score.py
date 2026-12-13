"""The Trumpet: original score. 100 bpm, 4/4; beat 0.6 s, bar 2.4 s; 38 bars.
Each era sounds like its own picture (TREATMENT.md §0): the present day on the series ensemble (marimba, vibraphone, harp,
glockenspiel, cello and double-bass pizzicato); the engraved plates (Egypt; the Baroque to 1818) on harp or harpsichord over a
string quartet; the woodcut 1400s on low pizzicato strings and frame drum over a drone.
The opening figure is a bugle call: the notes of the ladder only (rungs 2 to 6, gaps between them). E♭ under Tutankhamun's
trumpet (its ladder is on E♭), D for the natural and keyed trumpets, a bass that steps down with each valve, and at the end
the same figure in D major with the gaps filled in. The music thins to a drone under each test scale, so the trumpet is heard.
The trumpets themselves sound only as the film's subject (notes on the picture's events, see foley.py)."""

BEAT, BAR = 0.6, 2.4
def bt(bar, beat=1.0): return (bar - 1) * BAR + (beat - 1) * BEAT     # bar 1 beat 1 = 0.0 s

CH = {
    'D': ([62, 66, 69], 38), 'G': ([62, 67, 71], 43), 'A': ([61, 64, 69], 45), 'A7': ([61, 67, 69], 45),
    'Bm': ([62, 66, 71], 47), 'Eb': ([63, 67, 70], 39), 'Bb': ([62, 65, 70], 34), 'Ab': ([63, 68, 72], 44),
    'Em': ([64, 67, 71], 40),
}
CALL = [0, 7, 12, 16, 19, 16, 12, 7]            # the bugle call: rungs 2–6 of a ladder on D
FILLED = [19, 17, 16, 14, 12, 11, 9, 7]          # the same descent, every step of D major


def score():
    E = []
    def n(t, inst, p, d, v, pan=0.0, g=1.0, **kw): E.append(dict(t=round(t, 4), inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=g, **kw))

    def bass(bar, ch, beats=(1, 3), v=.44, walk=None):
        r = CH[ch][1]
        for i, b in enumerate(beats):
            p = r if walk is None else walk[i]
            n(bt(bar, b), 'cellos_pizz', p + 12 if p < 40 else p, .9, v, .1)
            n(bt(bar, b), 'contrabass_pizz', p if p >= 31 else p + 12, .9, v * .8, .1)

    def ostinato(bar, ch, v=.22, beats=(1, 2, 3, 4), eighths=False, pan=-.2):
        tri = CH[ch][0]; pat = [tri[0], tri[2], tri[1], tri[2]]
        for b in beats:
            for h in ((0, .5) if eighths else (0,)):
                k = int((b - 1) * 2 + h * 2) % 4
                n(bt(bar, b + h), 'marimba', pat[k], .28, v * (1.1 if (b == 1 and h == 0) else (.88 if h else 1.0)), pan)

    def pad(t, ch, d, v=.15, up=12, pan=.25):
        for p in CH[ch][0]: n(t, 'vibraphone', p + up, d, v, pan)

    def drone(t0, t1, root=38, v=.20):              # under a test scale: a held low D and its fifth, nothing melodic
        t = t0
        while t < t1 - .2:
            d = min(2.4, t1 - t)
            n(t, 'contrabass_pizz', root, d, v, .1); n(t, 'vibraphone', root + 19, d + .3, .05, -.2)
            t += 2.4

    def quartet(t, ch, d, v=.15):
        """string quartet, sustained: cello on the root, viola and two violins on the triad"""
        tri, r = CH[ch]
        for inst, p, pan in [('cellos', r + 12 if r < 40 else r, .15), ('violas', tri[0], .05), ('violin', tri[2], -.1), ('violin', tri[1] + 12, -.25)]:
            n(t, inst, p, d, v, pan, attack=.18, release=.7)

    def drum(bar, v=.36):
        """frame drum: the low stroke on one, the rim on three, a hand stroke before the bar line"""
        n(bt(bar), 'frame_drum', 'large', None, v, -.15); n(bt(bar, 3), 'frame_drum', 'small', None, v * .62, -.15)
        n(bt(bar, 4.5), 'frame_drum', 'hand', None, v * .4, -.15)

    def held(t0, t1, notes=((38, .14, .15), (57, .09, -.05)), inst='cellos'):   # a sustained string drone (under a test scale)
        for p, v, pan in notes: n(t0, inst if p < 55 else 'violas', p, t1 - t0, v, pan, attack=.4, release=.8)

    # ── PLATE I, bars 1–4 (0–9.6): the engraved tomb. The bugle call on harp over open fifths held in the strings
    for t0, d in [(0, 5.0), (4.8, 5.2)]:
        n(t0, 'cellos', 38, d, .14, -.1, attack=1.0, release=1.2); n(t0, 'violas', 57, d, .08, .1, attack=1.0, release=1.2)
    for half, steps in ((1, CALL), (3, CALL[:4] + [12, 7, 0, 7])):
        for k, s in enumerate(steps):
            n(bt(half, 1 + k), 'harp', 62 + s, 1.1, .27 * (1.12 if k % 4 == 0 else 1.0), -.25)
    # ── LADDER, bars 5–9 (9.6–21.6): E♭, the key of the silver trumpet's ladder; thin under the buzz, the three rungs
    pad(bt(5), 'Eb', 4.6, .10, up=0)
    n(bt(5), 'contrabass_pizz', 39, 2.0, .30, .1)
    for bar in (7, 8):
        bass(bar, 'Eb', v=.36); ostinato(bar, 'Eb', .17, beats=(1, 2, 3, 4) if bar == 7 else (1, 2, 3))
    pad(bt(8), 'Eb', 2.4, .12)
    n(bt(9), 'contrabass_pizz', 39, 2.4, .30, .1); n(bt(9), 'vibraphone', 58, 2.6, .10, .2)
    # ── CLIMB, bars 10–17 (21.6–40.8): to D; the long tube draws on and folds; drones under both test scales
    # bars 10–11 (21.6–26.4): plate II, the woodcut 1400s — a drone on D–A, the call on low pizzicato strings, frame drum
    n(21.6, 'cellos', 38, 4.9, .15, -.1, attack=.6, release=1.0); n(21.6, 'cellos', 45, 4.9, .13, .1, attack=.6, release=1.0)
    for k, s in enumerate(CALL): n(bt(10, 1 + k), 'cellos_pizz', 50 + s, 1.0, .36 * (1.12 if k % 4 == 0 else 1.0), -.2)
    drum(10, .30); drum(11, .34)
    n(bt(12), 'contrabass_pizz', 45, 1.2, .30, .1)
    ostinato(12, 'D', .19, beats=(1, 2, 3, 4)); n(26.4, 'glockenspiel', 86, .8, .14, .45)
    drone(bt(13), bt(15))                                             # low test scale, 28.8–33.0
    bass(15, 'D', v=.34); ostinato(15, 'D', .16, beats=(1, 2, 3, 4))
    drone(bt(16), 38.6)                                               # high test scale, 36.0–40.2: present day to 38.6,
    held(38.6, bt(17, 4) + .4)                                        # then plate III (the Baroque) in the strings
    # bar 17 beat 4 – bar 18 (40.8–43.2): Bach and Handel — a Baroque cadence, harpsichord in sixteenths over the quartet
    seq = [74, 73, 74, 76, 78, 76, 74, 73, 71, 69, 71, 73, 74, 73, 74, 69]
    for k, p in enumerate(seq[:4]): n(bt(17, 4) + k * .15, 'harpsichord', p, .4, .26, -.25)
    for k, p in enumerate(seq[4:]): n(bt(18) + k * .15, 'harpsichord', p, .4, .28 * (1.1 if k % 4 == 0 else 1), -.25)
    quartet(bt(18), 'G', 1.2, .12); quartet(bt(18, 3), 'A7', 1.1, .12)
    bass(18, 'G', beats=(1, 2, 3, 4), v=.30, walk=[43, 45, 45, 38])
    # ── PLATE IV, bars 19–24 (43.2–57.6): classical D (Haydn): Alberti harpsichord and the quartet under the keys landing;
    # thin when key 1 opens
    for bar, ch in [(19, 'D'), (20, 'A7')]:
        tri = CH[ch][0]; alb = [tri[0], tri[2], tri[1], tri[2]]
        for k in range(8): n(bt(bar, 1 + k * .5), 'harpsichord', alb[k % 4], .45, .28 * (1.1 if k == 0 else 1), -.25)
        quartet(bt(bar), ch, 2.45, .12)
        r = CH[ch][1]; bass(bar, ch, beats=(1, 3), v=.28, walk=[r, r + 7])
    quartet(bt(21), 'D', 2.4, .09)                                    # key 1 opens (48.0), the puff
    n(bt(21), 'harpsichord', 50, 1.0, .24, -.1)
    quartet(bt(22), 'A', 2.4, .09); n(bt(22), 'harpsichord', 45, 1.0, .22, -.1)
    held(bt(23), bt(24, 4) + .6)                                      # keyed test scale, 52.8–57.0
    # ── PLATE V, bars 25–26 (57.6–61.7): the valve, 1818 — the modern trumpet lands, in B♭; the quartet, harpsichord strokes
    n(58.4, 'cellos', 46, 2.0, .15, .15, attack=.12, release=.6); n(58.4, 'harpsichord', 46, 1.0, .30, -.1)
    quartet(58.4, 'Bb', 1.6, .11)
    for k, p in enumerate([58, 62, 65]): n(bt(26, 1 + k), 'harpsichord', p, .5, .24, -.25)
    quartet(bt(26), 'Bb', 1.7, .10)
    # 61.75–62.4: silence (the mix gates the music). Then each valve: the ladder's root, one semitone lower each time
    for t, p in [(64.0, 33), (66.5, 32), (68.3, 31)]:
        n(t, 'contrabass_pizz', p, 1.8, .42, .1); n(t, 'cellos_pizz', p + 12, 1.6, .24, .1)
        n(t + .05, 'vibraphone', p + 36, 1.2, .07, .3)
    # ── WHOLE, bars 30–33 (69.6–79.2): D major, marimba eighths; a drone under the fast scale; the fanfare over D
    bass(30, 'D', v=.40); ostinato(30, 'D', .20, eighths=True)
    bass(31, 'D', beats=(1,), v=.38); ostinato(31, 'D', .18, beats=(1, 2), eighths=True)
    drone(73.2, 75.6, v=.18)
    n(75.6, 'contrabass_pizz', 38, 1.2, .44, .1); n(75.6, 'cellos_pizz', 50, 1.2, .30, .1); pad(75.6, 'D', 1.4, .11)
    n(76.8, 'contrabass_pizz', 45, .9, .40, .1); pad(76.8, 'A', .9, .10)
    n(77.7, 'contrabass_pizz', 38, 1.5, .46, .1); n(77.7, 'cellos_pizz', 50, 1.5, .32, .1)
    for k, p in enumerate([50, 57, 62, 66, 69]): n(77.7 + k * .05, 'harp', p, 1.6, .18, -.2 + k * .1)
    # ── ENDING, bars 34–38 (79.2–90): the call again, its gaps filled; the cadence under the title block
    for k, s in enumerate(CALL[:4]):
        n(bt(34, 1 + k), 'harp', 62 + s, 1.0, .25 * (1.12 if k == 0 else 1), -.2)
    n(bt(34), 'glockenspiel', 86, .5, .13, .45)
    for k, s in enumerate(FILLED): n(bt(35, 1 + k * .5), 'harp', 62 + s, .6, .22 * (1.1 if k % 2 == 0 else .95), -.2)
    for k, s in enumerate([5, 4, 2, 4]): n(bt(36, 1 + k), 'harp', 62 + s, 1.0, .23, -.2)
    bass(34, 'D', v=.36); bass(35, 'G', beats=(1,), v=.34); bass(35, 'A', beats=(3,), v=.34)
    bass(36, 'Em', beats=(1,), v=.34); bass(36, 'A7', beats=(3,), v=.36)
    pad(bt(34), 'D', 2.4, .10); pad(bt(36, 3), 'A7', 1.2, .10)
    # 86.4: the final chord, D major (the title block draws on from 85.2)
    n(86.4, 'contrabass_pizz', 38, 2.0, .44, 0); n(86.4, 'cellos_pizz', 50, 2.0, .38, 0)
    for k, p in enumerate([50, 57, 62, 66, 69, 74]): n(86.4 + k * .07, 'harp', p, 4.0, .25, -.2 + k * .08)
    for p in (66, 69, 74): n(86.4, 'vibraphone', p, 3.4, .16, .2)
    n(87.6, 'glockenspiel', 86, 1.4, .13, .45)
    return E


SCORE_INSTRUMENTS = ['marimba', 'vibraphone', 'harp', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz', 'cellos', 'violas',
                     'violin', 'harpsichord', 'frame_drum']
