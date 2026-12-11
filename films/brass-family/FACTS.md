# Facts and numbers on screen

| Claim in the film | Value used | Source / derivation |
|---|---|---|
| A B♭ trumpet is 1.48 m of tube | 1.48 m (about 4 ft 10 in, not counting valve slides) | [Wikipedia, Trumpet](https://en.wikipedia.org/wiki/Trumpet); [Wikipedia, Pitch of brass instruments](https://en.wikipedia.org/wiki/Pitch_of_brass_instruments) |
| Tenor trombone: double the length, one octave lower | 2.70 m (9 ft), fundamental B♭1 | [Pitch of brass instruments](https://en.wikipedia.org/wiki/Pitch_of_brass_instruments) (table: B♭2 harmonic series, 9 ft / 2.7 m) |
| Horn in F: 3.7 m, coiled | 3.70 m (12 ft) | [Pitch of brass instruments](https://en.wikipedia.org/wiki/Pitch_of_brass_instruments); [JMU brass pedagogy](https://sites.lib.jmu.edu/brasspedagogy/?p=2465) (main tubing of an F horn ≈ 12–13 ft) |
| Tuba: 5.5 m | 5.50 m (18 ft): the B♭ (BB♭, contrabass) tuba | [Pitch of brass instruments](https://en.wikipedia.org/wiki/Pitch_of_brass_instruments) (B♭ contrabass tuba, 18 ft / 5.5 m). Smaller bass tubas in F/E♭ are shorter. |
| Lips buzz 233 times a second | B♭3 = 233.08 Hz, the trumpet's 2nd harmonic | 2 × 116.54 Hz (B♭2); equal temperament, A4 = 440 Hz |
| The air column rings only at certain pitches (the ladder) | n × 116.54 Hz: 233, 350, 466, 583, 699 Hz for n = 2…6 | harmonic series of the trumpet's pedal B♭2 |
| A semitone is 6 % more tube | 2^(1/12) − 1 = 5.95 % | equal temperament |
| Valve 2 adds 8.8 cm | 1.48 m × 5.95 % = 8.8 cm | derivation |
| Valve 2 = 1 semitone, valve 1 = 2, valve 3 = 3; seven lengths | combinations open, 2, 1, 1+2, 2+3, 1+3, 1+2+3 | [Wikipedia, Trumpet](https://en.wikipedia.org/wiki/Trumpet) (eight combinations, seven distinct lengths); [Yamaha, The structure of the trumpet](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism002.html) |
| Trombone: seven positions, a semitone apart | position n: slide out 2.97 m × (2^((n−1)/12) − 1) / 2, from the B♭ tenor's acoustic length; position 7: slide out 61.5 cm, +1.23 m of tube | acoustic length 2969 mm: Campbell, Chick & Myers, [HBSJ 2014](https://www.historicbrass.org/images/hbj/hbj-2014/HBSJ_2014_JL01_005_Myers.pdf); 7th position measured at 613 mm: [TromboneChat, Handslide length](https://trombonechat.com/viewtopic.php?t=31742); the slide adds twice its travel |
| The chord | tuba B♭1 (n = 2), trombone D4 (n = 5), horn F4 (n = 8), trumpet B♭4 (n = 4) | each tube's own harmonic series |

Simplifications: the "added tube" column adds the loop lengths; real valve combinations play slightly flat, because
the combined loop is a little short of what the longer tube needs ([Acoustics Today, 2016](https://acousticstoday.org/issues/2016AT/2016Winter/files/basic-html/page38.html)),
which players correct with slides. The acoustic picture (lip motion, standing waves) is slowed ×1/200, as stated on screen.
Bore profiles (mouthpiece, cylindrical and conical parts, bell flare) are drawn from typical shapes, not one maker's drawings.

Proportions and layouts, from measured instruments (sources in `reports/Brass instrument model reference.md` of the series):
- Trumpet: laid out from a side elevation of a Yamaha YTR-8335, checked against Yamaha's labelled parts photo and an exploded parts diagram, as in the trumpet film. The 1.48 m counts the 8.8 cm mouthpiece (the dimension lines start at its rim), so the tube from the receiver is 1.39 m and runs 50 cm to the bell rim; a 12.3 cm bell ([Yamaha YTR-8335S](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335s/specs.html)). Seen from the player's right: leadpipe in front of the casings → main tuning slide under the bell → valves 3, 2, 1 → bell bow beside the receiver → bell pipe on top. Slide 1 points back toward the player, slide 3 forward, slide 2 is the short U on valve 2; each is its ideal length.
- Trombone: laid out after a labelled side view of a modern tenor (Adam Weiss, *Parts of the Trombone*, adamweiss.net), 1.11 m long with the slide closed. That is a little shorter than the Piering B♭/F tenor-bass ([St Cecilia's Hall 96095](https://collections.ed.ac.uk/stcecilias/record/96095), 1178 mm). Its slide tubes are 6.8 cm apart; a gooseneck steps the neckpipe to the bell side, and the bell bow is 10.4 cm across. A real bell section stands at slightly less than 90° to the slide; here it lies flat beside it.
- Tuba: a B♭ tuba about 1.06 m from the bottom bow to a 44 cm bell, the four pistons parallel to the bell branch, in front of the wraps (Yamaha YBB-321 layout). The valve loops are drawn shorter than their real lengths.
- Horn: a single horn in F, laid out after Kanstul's parts drawing of its CFH285 F horn (Kanstul Musical Instruments parts catalog, *F French Horn CFH285*, sheet 1, 2002) and drawn in the pose of a labelled photo of a modern horn: mouthpiece at the top left, rotors inside the hoop, bell to the right. Wraps 27 to 31.4 cm across at the tube's centre, bell 30.4 cm; the valve slides are drawn shorter than real.
