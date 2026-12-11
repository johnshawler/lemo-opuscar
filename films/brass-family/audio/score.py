"""The Brass Family: original score. 100 bpm, 4/4, B♭ major; beat 0.6 s, bar 2.4 s.
Palette (STYLE.md §7): marimba, vibraphone, harp, glockenspiel, cello and double-bass pizzicato.
The brass instruments themselves sound only as the film's subject (notes on the picture's events, see foley.py)."""

BEAT, BAR = 0.6, 2.4
def bt(bar, beat=1.0): return (bar - 1) * BAR + (beat - 1) * BEAT     # bar 1 beat 1 = 0.0 s

# chord voicings (MIDI): marimba triad in octave 3–4, bass root
CH = {
    'Bb': dict(tri=[58, 62, 65], root=46), 'Eb': dict(tri=[55, 58, 63], root=39), 'F': dict(tri=[57, 60, 65], root=41),
    'Gm': dict(tri=[55, 58, 62], root=43), 'Fsus': dict(tri=[58, 60, 65], root=41), 'Cm': dict(tri=[55, 60, 63], root=48),
    'Bb/F': dict(tri=[58, 62, 65], root=41), 'Eb/Bb': dict(tri=[58, 63, 67], root=46),
}


def score():
    E = []
    def n(t, inst, p, d, v, pan=0.0, g=1.0, **kw): E.append(dict(t=round(t, 4), inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=g, **kw))

    def ostinato(bar, ch, v=.40, eighths=True, beats=(1, 2, 3, 4), pan=-.25):
        tri = CH[ch]['tri']; pat = [tri[0], tri[2], tri[1], tri[2]]
        for b in beats:
            for h in ((0, .5) if eighths else (0,)):
                k = int(((b - 1) * 2 + h * 2)) % 4
                acc = 1.12 if (b == 1 and h == 0) else (.92 if h else 1.0)
                n(bt(bar, b + h), 'marimba', pat[k], .28, v * acc, pan)

    def bass(bar, ch, beats=(1, 3), v=.55, deep=True):
        r = CH[ch]['root']
        for b in beats:
            n(bt(bar, b), 'cellos_pizz', r + 12 if r < 43 else r, .9, v, .1)
            if deep: n(bt(bar, b), 'contrabass_pizz', r if r >= 39 else r + 12, .9, v * .8, .1)

    # ── UNWOUND, bars 1–3 (0–7.2): marimba ostinato, soft pizz bass on 1
    for bar, ch in [(1, 'Bb'), (2, 'Eb/Bb'), (3, 'Fsus')]:
        ostinato(bar, ch, .36); bass(bar, ch, beats=(1,), v=.45)
    # ── CUP, bars 4–5 (7.2–11.4): marimba thins to quarter notes; a vibraphone pad note; dye of the lips = one note, panned left
    ostinato(4, 'Bb', .32, eighths=False); bass(4, 'Bb', beats=(1,), v=.40)
    n(bt(4), 'vibraphone', 74, 4.0, .30, .15)
    n(9.0, 'vibraphone', 77, 2.2, .42, -.45)                       # the lips take their colour (energy)
    ostinato(5, 'Gm', .28, eighths=False, beats=(1, 2, 3)); bass(5, 'Gm', beats=(1,), v=.36)
    # 11.4–12.0: silence. 12.0: the buzz (foley) is the first sound.
    # ── BUZZ, bars 6–9: only high harp notes on the downbeats under the buzz (from the second bar)
    for bar, p in [(7, 77), (8, 74), (9, 70)]: n(bt(bar), 'harp', p, 2.0, .30, .35)
    # ── RING, bars 10–15 (21.6–36.0): pizz bass enters, marimba returns; the trumpet's notes are the melody (foley)
    for bar, ch in [(10, 'Bb'), (11, 'Bb'), (12, 'Eb/Bb'), (13, 'Bb'), (14, 'Bb'), (15, 'Bb')]:
        ostinato(bar, ch, .26, eighths=(bar >= 13)); bass(bar, ch, v=.42 if bar > 10 else .34)
    n(bt(11), 'vibraphone', 70, 3.0, .26, .3)
    # ── VALVES tension, bars 16–18 (36.0–43.2): bass pedal F, glockenspiel on the offbeats
    for bar in (16, 17, 18):
        bass(bar, 'F', v=.42)
        for b in (1.5, 2.5, 3.5, 4.5):
            if bar == 18 and b > 2.5: break                     # clears for the landing and the silence before the piston
            n(bt(bar, b), 'glockenspiel', 89 if b in (1.5, 3.5) else 84, .3, .20, .4)
    n(bt(16), 'vibraphone', 72, 3.5, .24, -.2)
    # 43.2–43.8: silence; 43.8: the piston (foley)
    # bars 19–21 (45.0–50.4): F pedal returns, quieter
    for bar in (19, 20, 21):
        bass(bar, 'F', beats=(3,) if bar == 19 else (1, 3), v=.36)
        for b in (1.5, 3.5):
            if bar == 19 and b < 3: continue
            n(bt(bar, b), 'glockenspiel', 89, .3, .16, .4)
    # bars 22–23 (50.4–55.2): seven lengths, chromatic descent on the trumpet (foley); pedal under it
    for bar in (22, 23): bass(bar, 'F', v=.40)
    # ── SLIDE, bars 24–27 (55.2–64.8): resolve to B♭; the trombone descends (foley), harp doubles it two octaves up
    bass(24, 'Bb', v=.48); ostinato(24, 'Bb', .30)
    n(bt(24), 'vibraphone', 74, 2.4, .26, .2)
    bass(25, 'Gm', v=.42); ostinato(25, 'Gm', .26, eighths=False, beats=(1, 2, 3))
    for k in range(7): n(59.4 + k * BEAT, 'harp', 77 - k, .8, .20 + .02 * (k == 0), .45)
    bass(26, 'F', v=.40); bass(27, 'F', beats=(1,), v=.40)
    # ── FAMILY, bars 28–35 (64.8–83.2): fuller — vibraphone chords, marimba, double-bass
    fam = [(28, 'Bb'), (29, 'Eb'), (30, 'Bb'), (31, 'F'), (32, 'Gm'), (33, 'Eb'), (34, 'Bb/F'), (35, 'Fsus')]
    for bar, ch in fam:
        last = bar == 35                                          # clears for the silence at 83.2
        ostinato(bar, ch, .30, eighths=True, beats=(1, 2, 3, 4) if not last else (1, 2))
        bass(bar, ch, beats=(1, 3) if not last else (1,), v=.48)
        tri = CH[ch]['tri']
        for p in tri: n(bt(bar), 'vibraphone', p + 12, 2.2 if not last else 1.2, .20, .25)
    for t, p in [(bt(28), 94), (bt(30), 89), (bt(32), 91), (bt(33, 2.5), 94)]: n(t, 'glockenspiel', p, .5, .17, .45)
    # 83.2–84.0: silence. 84.0: the brass chord (foley).
    # ── CHORD / TITLE (84.0–94.0): one vibraphone tail, then the cadence under the title block
    n(85.2, 'vibraphone', 82, 3.5, .24, .3)
    n(86.4, 'vibraphone', 77, 3.0, .20, -.2)
    n(88.4, 'contrabass_pizz', 46, 2.0, .50, 0); n(88.4, 'cellos_pizz', 46, 2.0, .45, 0)
    for k, p in enumerate([46, 53, 58, 62, 65, 70]): n(88.4 + k * .07, 'harp', p, 4.5, .29, -.2 + k * .08)
    for p in (62, 65, 70): n(88.4, 'vibraphone', p, 5.0, .22, .2)
    n(89.6, 'glockenspiel', 94, 1.5, .16, .45)
    n(90.8, 'marimba', 70, .6, .24, -.25); n(91.4, 'marimba', 77, .6, .20, -.25); n(92.0, 'marimba', 82, 1.2, .18, -.25)
    return E


SCORE_INSTRUMENTS = ['marimba', 'vibraphone', 'harp', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz']
