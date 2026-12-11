# Museum measurements redraw the brass family

No maker publishes a dimensioned drawing of any instrument in this set. Bach, Conn and Yamaha specification pages stop at bore, bell diameter and weight class, and no published source gives bend radii, brace positions or rotor sizes. The geometry a code-drawn model needs comes from five other kinds of source:
- museum catalogue records: Edinburgh's St Cecilia's Hall, the Metropolitan Museum's open API, Birmingham Conservatoire, and the Bate and Horniman collections;
- two acoustics papers with usable bore profiles;
- patents that fix layouts;
- Yamaha's educational guide;
- high-resolution museum and press photographs, which can be scaled from the bell rim.

Together these settle the headline numbers. A B♭ tenor trombone is about **2.70 m of tube folded into about 1.18 m**, and a B♭ trumpet about **1.48 m folded into about 48 cm**. A double horn has **3.7 m on the F side, with 2.45 m shared with the B♭ side**. A BB♭ tuba is about **5.5 m of tube standing about 1.02 m tall**. A church serpent is about **2.2 m folded into 0.84 m**, and a C ophicleide about **2.44 m bent into a U about 1.02 m tall**. The sources also settle the layout details that models most often get wrong:
- trumpet air enters **valve 3 first**;
- the Kruspe horn's change valve sits **nearest the player's face**, while the Geyer's sits **past valve 3**;
- a tuba's **bell side flips with its valve action**;
- an ophicleide's largest key is its **only open-standing key**.

Where measurements are missing, the equal-tempered rule ΔL = L·(2^(n/12) − 1) reproduces measured trombone slide positions to within 3 mm. Valve loops and slide stops can therefore be calculated from the total tube length instead of guessed.

## Museum records, patents and scaled photos replace maker drawings

Maker data is thinner than it looks. Yamaha's trumpet specification pages list only key, bell, bore, weight class and finish ([Yamaha USA YTR-8335S specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335s/specs.html)). For the trombone, no maker publishes an assembled length, a bell-section length or a gooseneck radius. The closest thing to engineering geometry is a student CAD model of a Conn 44H built from physical measurements at TCU, which this research did not open ([TCU student research PDF](https://srs.tcu.edu/media/uploads/2026/ENGR2026CUNNINGHAM22686.pdf)). Package dimensions on maker pages can be mistaken for instrument dimensions: Conn-Selmer's "40 × 12 × 15 cm" for a Bach 42BO is the box ([Conn-Selmer EU 42BO](https://www.connselmer.eu/instruments/brass-instruments/trombones/42bo)).

**Museum records** are the backbone. Edinburgh's St Cecilia's Hall catalogue gives overall size, sounding length and bore diameters at stated points. Examples are the 1594 Schnitzer sackbut ([record 95933](https://collections.ed.ac.uk/stcecilias/record/95933)), a mid-century Piering B♭/F trombone ([record 96095](https://collections.ed.ac.uk/stcecilias/record/96095)) and a Baudouin serpent ([record 99182](https://collections.ed.ac.uk/stcecilias/record/99182)). The Met's Collection API returns measured dimensions and links to public-domain original-resolution photographs ([Met Collection API](https://collectionapi.metmuseum.org/public/collection/v1/objects/503607)). Birmingham Conservatoire publishes sounding lengths and nine-view photo sets. The Bate Collection's serpent and ophicleide catalogue lists maximum height, tube length and bore range for about twenty instruments ([Bate PDF](https://bate.web.ox.ac.uk/files/serpentspdf-0)).

Two **acoustics papers** give profiles that can be lathed directly:
- a 37-point bore of a 1794 Vienna trombone ([Campbell, Chick & Myers, HBSJ 2014](https://www.historicbrass.org/images/hbj/hbj-2014/HBSJ_2014_JL01_005_Myers.pdf));
- averaged ophicleide bores ([Heyde, HBSJ 2017](https://www.historicbrass.org/images/hbj/hbj-2017/HBSJ_2017_JL01_002_Heyde.pdf)).

Several **patents** fix layouts:
- Acheson's 1929 trumpet patent states the valve order ([US1724632](https://patents.google.com/patent/US1724632A/en));
- Thayer's 1978 axial-flow valve patent places the trombone F valve ([US4112806](https://patents.google.com/patent/US4112806));
- a tuba patent draws a 216-inch BB♭ air path ([US7161077](https://patents.google.com/patent/US7161077B1/en)).

Photographs are accurate enough to measure from. Scaling Wikipedia's side photo of a Yamaha YTR-8335LA to its 123 mm bell puts the distance from bell rim to bell bow at about **470 mm**. A one-piece trumpet bell blank sold as a part measures **479 mm** rim to bow, a 2% difference ([Votaw Tool](https://votawtool.com/products/trumpet-bell)). Good catalogue photos are therefore close enough to orthographic to give long dimensions within about ±5%. Throughout this report, figures labelled *derived* or *photo estimate* are calculations or measurements of that kind, not published values.

Some source sites could not be read directly, so a few figures rest on search-engine extracts and are flagged where used:
- the National Music Museum in Vermillion returned 403;
- Edinburgh's MIMEd records returned 503;
- direct Wikimedia file links were rate-limited, so the Commons File: pages are the reliable links.

| Instrument | Tube length | Overall size | Bell Ø | Bore | Best measured record |
|---|---|---|---|---|---|
| B♭ tenor trombone (B♭/F) | 2.70 m physical, 2.97 m acoustic | ≈1.18 m, slide closed | 190–222 mm | 12.7–13.9 mm; F loop 14.3 mm | [Edinburgh 96095](https://collections.ed.ac.uk/stcecilias/record/96095) |
| Tenor sackbut (Nuremberg) | 2.58–2.61 m | 1080–1090 mm | 97–105 mm | 8.9–10.5 mm | [Edinburgh 95933](https://collections.ed.ac.uk/stcecilias/record/95933) |
| B♭ trumpet | ≈1.48 m | 54.0 cm with mouthpiece | 122–123 mm | 11.65–11.66 mm | [Met 849821](https://www.metmuseum.org/art/collection/search/849821) |
| Natural trumpet in D | 2.08–2.24 m | 606–755 mm | 102–113 mm | 10.0–11.9 mm | [NMM 7180](https://emuseum.nmmusd.org/objects/7180/natural-trumpet-d) |
| Trompe d'Orléans (D) | 4.545 m | hoop 35 cm inside; ≈51 cm perpendicular to bell | ≈27 cm | — | [Met 503506](https://www.metmuseum.org/art/collection/search/503506) |
| Hand horn | body + crook (F ≈ 3.75 m) | hoop 25–28 cm; 43–46 cm perpendicular to bell | 26.5–29 cm | — | [V&A O157258](https://collections.vam.ac.uk/item/O157258/french-horn-raoux-marcel-auguste/) |
| Double horn F/B♭ | F 3.6–3.7 m, B♭ 2.7–2.75 m | coil ≈32.5 cm; ≈42 cm perpendicular to bell | 30.5–31.4 cm | 11.9–12.0 mm | [Met 503607](https://www.metmuseum.org/art/collection/search/503607) |
| BB♭ tuba | ≈5.49 m (216 in) | ≈1018 mm tall | 419–483 mm | 18.5–20.6 mm | [Musicorp YBB-321](https://www.musicorp.com.au/band-orchestral/yamaha-ybb-321-tuba/1023123-6619867/) |
| Wieprecht–Moritz F tuba | 12 ft (≈3.66 m) | not measured; tall oval about 3:1 | ≈0.21 × height (photo estimate) | "relatively narrow" | [SMB 4456](https://search.smb.museum/object/obj-1107508) |
| Church serpent in C | 2.14–2.21 m sounding | 805–850 mm tall | 103–117 mm inside | 11.7 → ≈105 mm | [Edinburgh 99182](https://collections.ed.ac.uk/stcecilias/record/99182) |
| Ophicleide in C | 2.44–2.54 m | 975–1095 mm tall | 190–245 mm (mean 219) | 12.1 → 51.9 mm at the knee | [BCU 8.1](https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/serpents-ophicleids-bass-horns/8-1) |

## A tenor trombone folds 2.7 m of tube into 1.18 m

Straightened, a typical tenor trombone is **270 cm from mouthpiece to bell**, and about 380 cm with the slide out ([Yamaha guide](https://www.yamaha.com/en/musical_instrument_guide/trombone/mechanism/mechanism006.html)). The Vienna Symphonic Library gives 269 cm ([VSL](https://www.vsl.co.at/academy/brass/tenor-trombone)). The acoustic "equivalent cone length" for B♭ is **2969 mm** ([HBSJ 2014](https://www.historicbrass.org/images/hbj/hbj-2014/HBSJ_2014_JL01_005_Myers.pdf)). Model the physical tube at 2.70 m and keep 2.97 m for calculating slide positions.

Common slide bores are **0.500–0.547 in (12.7–13.9 mm)**; 0.547 in is the large orchestral bore, and an F attachment is typically 0.562 in (14.3 mm). Tenor bells are mostly **7½–8½ in (19–22 cm)** ([Wikipedia: Trombone](https://en.wikipedia.org/wiki/Trombone)). Named models agree:
- Yamaha YSL-882: 13.89 mm bore, 220 mm bell ([Yamaha DK specs](https://dk.yamaha.com/da/products/musical_instruments/winds/trombones/ysl-882/specs.html));
- Bach 42: 0.547 in bore, 8.5 in one-piece bell ([Virtuosity Boston](https://www.virtuosityboston.com/vincent-bach-model-42-centennial-trombone.html));
- Conn 88H: 0.547 in, 0.562 in through the F loop, 8½ in rose-brass bell, closed wrap ([Conn-Selmer 88H](https://connselmer.com/instruments/trombones/conn-symphony-tenor-trombone-in-bb-88h-with-f-attachment));
- Conn 88HCL: the same bores in an open wrap with the CL2000 rotor ([Conn-Selmer 88HCL](https://connselmer.com/instruments/trombones/conn-symphony-tenor-trombone-in-bb-88hcl-with-cl2000-rotor)).

The only measured assembled length is from a museum. The Piering B♭/F tenor-bass in Edinburgh is **1178 mm overall** with a 237 mm bell ([St Cecilia's Hall 96095](https://collections.ed.ac.uk/stcecilias/record/96095)). A Hawkes & Son tenor of c.1890–1900 splits into a **778 mm slide and a 699 mm bell section**, with a 150 mm bell ([BCU HIC 7-4](https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/trombones/7-4)). A modern large-bore tenor with the slide closed should therefore span about 1.15–1.19 m from the back of the bell bow to the slide bumper (derived).

### Measured slides put seventh position 613 mm out

Slide-case makers measured complete hand slides down to the bottom of the bumper: King 3B **31½ in (800 mm)**, Yamaha 882 **32 in (813 mm)**, Bach 42 **33 in (838 mm)**. A standard Bach outer tube is 26¾ in (679 mm). Seventh position on a B♭ tenor is an extension of **613 mm**, and a normal slide can over-extend to about 620 mm ([TromboneChat, "Handslide length"](https://trombonechat.com/viewtopic.php?t=31742)). The same community measured slide widths across the outside of the tubes:
- **about 68 mm** on a King 3B;
- **78–79 mm** on a Conn 88H or Yamaha 882O;
- **88 mm** on a Bach 42 (one poster reported 93).

To convert to centre-to-centre spacing, add one tube diameter to the brace length measured between the tubes ([TromboneChat, "Slide widths"](https://trombonechat.com/viewtopic.php?t=18492)). The crook is then a U-bend of radius equal to half that spacing.

Positions follow d(p) = (L/2)·(2^((p−1)/12) − 1). The slide doubles back, so each millimetre of extension adds two millimetres of tube. With L = 2969 mm, positions 1–7 fall at **0, 88, 182, 281, 386, 497 and 615 mm** (derived). That matches the measured 613 mm for seventh. With the F valve engaged, L = 3963 mm and sixth position falls at 664 mm, against a measured 661 mm. A seventh F position would be about 821 mm out, past the end of the slide ([TromboneChat](https://trombonechat.com/viewtopic.php?t=31742)). That is why the F side has only six positions ([Yamaha guide](https://www.yamaha.com/en/musical_instrument_guide/trombone/play/play003.html)). An animated slide can use these stops exactly.

### The bell section is a tapering U set just under 90° to the slide

The slide joins the bell section through the neckpipe with a threaded collar. The neckpipe runs into a U-bend called the bell bow or back bow, where the main tuning slide normally sits; the "tuning in the slide" variant moves it to the hand slide ([Wikipedia: Trombone](https://en.wikipedia.org/wiki/Trombone)). Assembled, slide and bell section sit at "slightly less than 90 degrees" to each other ([Brass Techniques and Pedagogy](https://pressbooks.palni.org/brasstechniquesandpedagogy/chapter/the-trombone/)). The bow tubing is conical, not cylindrical. On the Piering the main tuning slide widens from **15.6 to 21.7 mm** ([Edinburgh 96095](https://collections.ed.ac.uk/stcecilias/record/96095)).

For the flare, the 1794 Huschauer tenor in HBSJ 2014 is the only complete published profile. The table gives its diameters at distances measured from the mouthpiece receiver, slide closed ([HBSJ 2014 appendix](https://www.historicbrass.org/images/hbj/hbj-2014/HBSJ_2014_JL01_005_Myers.pdf)). Scale the flare to a 216–220 mm rim for a modern tenor.

| Zone | Distance from receiver (mm) : bore Ø (mm) |
|---|---|
| Inner slide, first leg | 0 : 11.9 · 22.5 : 11.0 · 684 : 11.0 |
| Crook zone and second leg | 684–900 : 11.6 · 900–1534 : 11.0 |
| Joint | 1626 : 11.2 → 12.8 |
| Neck and bow | 1680 : 11.3 · 1908 : 11.4 · 2109 : 12.2 · 2239 : 13.8 |
| Bell tail and flare | 2365 : 16.7 · 2457 : 22.2 · 2536 : 30.0 · 2607 : 40.5 · 2649.5 : 54.6 · 2679 : 73.7 · 2701.5 : 99.5 · 2711 : 115.0 |

By these figures (derived), the slide holds about 1534 mm of tube and the bell section about 1177 mm. The final 470 mm from the end of the bow is the bell tail and flare, and the diameter doubles in the last 60 mm. No source gives the bell-bow radius, the bell-tail length, the brace positions or the sideways offset between slide and bell. Those have to be traced from photographs.

### The F attachment hangs 0.9 m of tube behind the slide receiver

The F attachment adds **about 3 ft (0.9 m)** of tubing, lengthening the instrument by about a third. It is worked by the left thumb through a lever, and its tuning slide can be pulled far enough to reach E for the missing low B♮ ([Wikipedia: Trombone](https://en.wikipedia.org/wiki/Trombone)). The equal-tempered fourth, (2^(5/12) − 1) × 2.70 m = 0.90 m, gives the same figure (derived).

The two wraps look very different:
- A **closed or traditional wrap** coils the loop tightly inside the bell section. Yamaha's photo caption describes "the coil-like tubing on the inside" as the F attachment ([Yamaha guide](https://www.yamaha.com/en/musical_instrument_guide/trombone/mechanism/mechanism003.html)).
- An **open wrap** is a single loop with no tight bends. It appeared on some 19th- and early-20th-century instruments and was revived in the early 1980s by Larry Minick ([Wikipedia](https://en.wikipedia.org/wiki/Trombone)). Open wraps stick out the back of the bell bow, which is why they dent more easily ([TromboneChat](https://trombonechat.com/viewtopic.php?t=410)).

Thayer's patent places the valve between the lead pipe on the slide side and the main bore of the bell section, with the thumb lever on the lead pipe. One end of the single loop runs to the valve's secondary inlet and the other to its secondary outlet ([US4112806](https://patents.google.com/patent/US4112806); Fig. 10 shows a whole B♭ trombone with the valve).

Valve types on tenors are standard rotary, Thayer axial-flow and Hagmann ([Wikipedia](https://en.wikipedia.org/wiki/Trombone)). Air through a Thayer valve turns by at most about 25–28° ([Wikipedia: Axial flow valve](https://en.wikipedia.org/wiki/Axial_flow_valve)). No source gives the diameter or height of a trombone rotor casing.

### Sackbuts have short bells, narrow bores and plain joints

The best-documented sackbut is Anton Schnitzer II's tenor, Nuremberg 1594 ([St Cecilia's Hall 95933](https://collections.ed.ac.uk/stcecilias/record/95933)):
- **1080 mm overall**, with a **490 mm bell section** and a **102–105 mm bell**;
- sounding length about **2583 mm**;
- a **628 mm slide**, giving almost 1256 mm of extra air column;
- bore **8.9 mm** at its narrowest, 9.6–9.8 mm in the slide;
- a flat bell stay, loosely pinned at the bell-pipe end;
- a garland at the bell rim engraved "MACHT ANTONI SCHNITZE MDLXXXXIII".

From these numbers, the rim of the 490 mm bell section sits roughly level with the back end of the 628 mm outer slide (derived). On a modern tenor the bell reaches much further forward along the slide.

The older Neuschel tenor of 1557 measures **1090 × 180 × 190 mm**. It has thicker walls than later trombones, and its parts are joined by "simple socket joints" ([KHM Vienna](https://www.khm.at/en/artworks/sackbut-tenor-85248)). Period details to model:
- bells rarely wider than 10.5 cm;
- flat, hinged bell stays;
- slide stays that became tubular only from about 1660;
- no tuning slide in the bell bow until the very late 18th century; tuning was done with crooks instead.

Replica makers' figures cover the range: a 1631 Hainlein tenor has a 98 mm bell, and a 1612 Ehe bass has a 124 mm bell with an 11.5/12.0 mm bore ([Wikipedia: Sackbut](https://en.wikipedia.org/wiki/Sackbut)). Nuremberg tenor slide bores run 9.2–10.4 mm ([HBSJ 2014](https://www.historicbrass.org/images/hbj/hbj-2014/HBSJ_2014_JL01_005_Myers.pdf)).

### Reference images for the trombone and sackbut

| What it shows | Link |
|---|---|
| Labelled tenor diagram (tuning slide, braces, slide lock) | [Trombone.svg](https://upload.wikimedia.org/wikipedia/commons/4/40/Trombone.svg) ([Commons page](https://commons.wikimedia.org/wiki/File:Trombone.svg)) |
| Open wrap and traditional wrap side by side | [Yamaha open vs traditional wrap](https://commons.wikimedia.org/wiki/File:Yamaha_Trombone_comparison_of_open_and_traditional_wrap.jpg) |
| Valve close-ups (rotary, axial-flow, Hagmann) | [Rotary](https://commons.wikimedia.org/wiki/File:Rotary_valve_on_tenor_trombone.jpg), [axial](https://commons.wikimedia.org/wiki/File:Axial_flow_valve_on_tenor_trombone.jpg), [Hagmann](https://commons.wikimedia.org/wiki/File:Hagmann_valve_on_tenor_trombone.jpg) |
| CL2000-type valve airflow diagram | [Christian Lindberg valve SVG](https://upload.wikimedia.org/wikipedia/commons/3/32/Christian_Lindberg_trombone_valve_diagram.svg) |
| Yamaha labelled parts, F-attachment photo, slide-position diagram | [parts](https://www.yamaha.com/en/musical_instrument_guide/common/images/trombone/mechanism_main.jpg), [F attachment](https://www.yamaha.com/en/musical_instrument_guide/common/images/trombone/mechanism_p03_01.jpg), [positions](https://www.yamaha.com/en/musical_instrument_guide/common/images/trombone/mechanism_a04_02.gif) |
| Thayer patent drawings (trombone with valve, valve plan and section) | [page 2](https://patentimages.storage.googleapis.com/5a/91/ab/bda277413598a8/US4112806-drawings-page-2.png), [page 3](https://patentimages.storage.googleapis.com/53/f0/11/8da011a9a3a6aa/US4112806-drawings-page-3.png) |
| Schnitzer 1594 sackbut (Edinburgh IIIF) | [image 1](https://images.is.ed.ac.uk/luna/servlet/iiif/UoEart~2~2~29432~105110/full/full/0/default.jpg), [image 2](https://images.is.ed.ac.uk/luna/servlet/iiif/UoEart~2~2~29432~102722/full/full/0/default.jpg) |
| Neuschel 1557 sackbut | [KHM image](https://www.khm.at/typo3temp/assets/_processed_/f/0/csm_SAM_706_cc489fd18c.webp) |
| Hawkes tenor c.1890 (multi-view) | [BCU photo](https://img.bcu.ac.uk/_bcuimages/hic_7-4_hawkes_tenor_trombone00.jpg?w=1024&org_if_sml=1) |
| Period drawings (Mersenne 1636 disassembly, Praetorius 1619) | [Mersenne](https://commons.wikimedia.org/wiki/File:Mersenne_harmonie_universelle_1636_trombone.png), [Praetorius](https://commons.wikimedia.org/wiki/File:Praetorius_Trombones_1614-1620_Syntagma_Musicum.png) |

## A B♭ trumpet sends 1.48 m of tube through valve 3 first

A B♭ trumpet has **about 1.48 m** of tubing ([Wikipedia: Trumpet](https://en.wikipedia.org/wiki/Trumpet); [HyperPhysics](https://hyperphysics.gsu.edu/hbase/music/trumpet.html)). A finite-element study used 1.4 m ([Acoustics 2012, p60](https://www.acoustics.asn.au/conference_proceedings/AAS2012/papers/p60.pdf)). The gap is likely the mouthpiece: summing a photo-measured centreline gives about 1.38–1.40 m without it and 1.45–1.48 m with it (derived).

The bore is **0.459 in (11.65–11.66 mm)** on both the Bach 180S37 and the Yamaha YTR-8335S and YTR-2330 ([Bach 180S37](https://bachbrass.com/trumpets/bach-stradivarius-trumpet-in-bb-180s37); [Yamaha YTR-8335S specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335s/specs.html)). Bells are **122.2 mm** on the Bach #37 ([Thomann](https://ae.thomann.de/bach_180_37s_ml_trumpet_w._gigbag.htm)) and **123 mm** on the Yamahas.

A measured student trumpet shows where the bore changes ([Resch et al., arXiv 1611.01025](https://arxiv.org/pdf/1611.01025)):
- the leadpipe tapers over its first **≈24 cm**;
- the bore stays cylindrical to **102 cm** from the mouthpiece;
- the bell flare starts there.

Museum trumpets give the outer envelope. A Shuman trumpet of c.1950 is **54.0 cm long with mouthpiece, 14.0 cm high and 12.7 cm deep** ([Met 849821](https://www.metmuseum.org/art/collection/search/849821)). A Riedl of c.1930 is 15 × 55 × 12 cm ([Met 742529](https://www.metmuseum.org/art/collection/search/742529)).

### The air path runs forward, back through the valves, back again, then forward to the bell

Acheson's 1929 patent describes "prior practice" as passing "the air to the third valve first, and then through the second and first" ([US1724632](https://patents.google.com/patent/US1724632A/en)). A parts guide confirms that the main tuning slide fits the leadpipe at one end and "the tube leading to the third valve" at the other. It adds that water keys sit on the main slide and the third slide because "these are the first two bends" ([Hello Music Theory](https://hellomusictheory.com/learn/parts-of-the-trumpet/)). Yamaha numbers the pistons by distance from the player, with valve 1 nearest ([Yamaha guide](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism004.html)).

The path to model is:
1. mouthpiece → leadpipe, running forward;
2. main tuning slide, a U at the front below the bell;
3. return tube, running back into **valve 3, then valve 2, then valve 1**;
4. bell tail, running back to the bell bow beside the mouthpiece receiver;
5. bell pipe, running forward past the valve block into the flare.

That the bell tail leaves from valve 1 is read from photographs. No current maker document states it. Yamaha's labelled photos show the slide directions ([Yamaha parts photo](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p01_01.jpg)):
- the **first slide** bow points back toward the player and carries the thumb saddle;
- the **third slide** bow points forward toward the bell and carries the finger ring and a water key;
- the **second slide** is a short U under the middle valve.

In side photos the leadpipe, slides, saddle and ring all face the camera when the buttons are up and the bell points right. That puts them on the player's right, with the bell pipe on the left behind the valve tops (photo reading).

Scaling the Wikipedia YTR-8335LA photo to its 123 mm bell gives the coordinates below ([Yamaha_Trumpet_YTR-8335LA_crop.jpg](https://upload.wikimedia.org/wikipedia/commons/1/12/Yamaha_Trumpet_YTR-8335LA_crop.jpg)). The origin is the rear face of the mouthpiece receiver, with x forward toward the bell and y up from the leadpipe axis. They are photo estimates, accurate to about ±5% on long dimensions and ±20% on small parts.

| Feature | x (mm) | y (mm) |
|---|---|---|
| Mouthpiece rim | −61 | 0 |
| Bell bow, rear edge (level with the receiver) | +5 to +9 | legs at +13 and −54, so 67 mm apart |
| First-slide bow (points back) | +68 | legs at −46 and −62 |
| Valve casings 1 / 2 / 3 (OD ≈18.4 mm, 23.5 mm apart) | 147 / 170 / 194 | caps +22 to −89; button tops +41 |
| Finger hook on the leadpipe | +217 | top +31 |
| Third-slide bow (points forward) | +334 | legs at −37 and −48 |
| Leadpipe meets main slide (leadpipe ≈330 mm) | +331 | 0 |
| Main tuning slide bow (legs 52–54 mm apart) | +370 | legs at 0 and −54 |
| Bell rim plane | +481 | rim from +79 to −43 |

That makes the instrument **≈481 mm long without the mouthpiece and ≈542 mm with it**. This matches the Met's 54.0 cm.

The leadpipe and the bell pipe straddle the valve block, about 30 mm apart in plan view (photo estimate). The main slide sits on the leadpipe side and the bell bow on the bell side. Since the series avoids cutaways, the inside of the pistons matters only for which casing each tube enters and at what height.

### Valve loops of 160, 70 and 270 mm fit the equal-tempered budget

Yamaha says the valves add **160 mm (first), 70 mm (second) and 270 mm (third)** ([Yamaha guide](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism002.html)). HyperPhysics computes 17.9, 8.6 and 27.8 cm for a 148 cm tube ([HyperPhysics](https://hyperphysics.gsu.edu/hbase/music/trumpet.html)). Equal temperament on 1480 mm gives 181, 88 and 280 mm (derived). The visible loops in the photo measure about 150 mm, short, and 270–280 mm. Each piston passage adds a little more.

Combinations fall short: valves 1 and 3 together give 461 mm against the 496 mm needed. That is why the first and third slides are movable. A Bach trumpet piston is **0.663 in (16.84 mm)** across ([Taps Bugler](https://www.tapsbugler.com/bach-one-valve-field-tenor-bugle/)). Its stroke is about 5/8 in, which is a forum recollection ([Trumpet Herald](https://www.trumpetherald.com/forum/viewtopic.php?p=1287876)).

For an explainer's history sequence, the valve chronology is:
- the Stölzel valve, first applied to the horn in 1814;
- the Blühmel–Stölzel patent of 1818;
- the Vienna double piston, reported in 1821 and patented in 1823;
- Wieprecht's Berliner Pumpe, 1833;
- the Périnet piston, patented in 1839.

Sources: [Wikipedia: Brass instrument valve](https://en.wikipedia.org/wiki/Brass_instrument_valve); [Wikipedia: Friedrich Blühmel](https://en.wikipedia.org/wiki/Friedrich_Bl%C3%BChmel).

### The natural trumpet is three yards, two bows, a ball and a bound block

The tube sequence is fixed: "receiver, first yard, first bow, second yard, second bow, bellpipe, ball, bell, garland, bezel." A wooden block separates the bellpipe from the first yard, and a cord binding is wrapped over it ([Wikipedia: Natural trumpet](https://en.wikipedia.org/wiki/Natural_trumpet)).

Measured Nuremberg trumpets in Vermillion, c.1666–1795, have:
- **2.02–2.39 m** of tube (2.08–2.24 m in D);
- heights of **606–755 mm**;
- bells of **102–111 mm**;
- bores of 10.0–11.9 mm.

A Haas in D of c.1700 is 686 mm high, with 2079 mm of tube, an 11.6/10.8 mm bore and a 108 mm bell ([NMM 7180](https://emuseum.nmmusd.org/objects/7180/natural-trumpet-d)). Only the two Haas records were confirmed. The other NMM rows were read from search extracts because the site blocked direct access. The Met's figures are firmer:
- a brass Haas is **65.3 cm** long with an **11.3 cm** bell ([Met 503971](https://www.metmuseum.org/art/collection/search/503971));
- a silver Haas is **70.8 × 12.7 × 11.7 cm** ([Met 503968](https://www.metmuseum.org/art/collection/search/503968));
- a 1790 Naeplaesnigg is 67.2 cm with an 11.7 cm bell ([Met 501675](https://www.metmuseum.org/art/collection/search/501675)).

Measured on the Naeplaesnigg photo (photo estimates, about ±15%):
- the ball is about 5 cm across and sits about 31 cm from the bell rim;
- the bows have a centreline radius of about 2.5–3 cm;
- the first bow sits beside the bell flare.

The 12.7 × 11.7 cm section of the silver Haas shows that all three yards lie in roughly one plane. Vent holes do not belong on a period model. The instrument was "originally a holeless instrument". Vented copies date from the Finke/Steinkopf three-hole design of the early 1960s and the four-hole "Modell Tarr" of 1967–70 ([Wikipedia: Natural trumpet](https://en.wikipedia.org/wiki/Natural_trumpet); [Wikipedia: Baroque trumpet](https://en.wikipedia.org/wiki/Baroque_trumpet)).

### Reference images for the trumpet

| What it shows | Link |
|---|---|
| Labelled side views (all slides, triggers, hook, water keys) | [Yamaha gold](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p01_01.jpg), [Yamaha silver](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p04_01.jpg) |
| Every tube, crook and brace laid out separately | [Yamaha exploded parts](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_main.jpg) |
| Side photo used for the coordinate table | [YTR-8335LA](https://upload.wikimedia.org/wikipedia/commons/1/12/Yamaha_Trumpet_YTR-8335LA_crop.jpg) |
| Disassembled B♭ trumpet | [Bb_trumpet_in_parts.jpg](https://commons.wikimedia.org/wiki/File:Bb_trumpet_in_parts.jpg) |
| Périnet valve air diversion | [Trumpet_valve_bypass.svg](https://commons.wikimedia.org/wiki/File:Trumpet_valve_bypass.svg) |
| 1929 patent drawing of a piston-trumpet layout | [US1724632 drawings](https://patentimages.storage.googleapis.com/8f/f3/9a/5d8ace01a0b291/US1724632-drawings-page-1.png) |
| Natural trumpets: ball, bows, ferrules; cord and block | [Met DP220756](https://images.metmuseum.org/CRDImages/mi/original/DP220756.jpg), [Met DP220760](https://images.metmuseum.org/CRDImages/mi/original/DP220760.jpg), [Met DP341872](https://images.metmuseum.org/CRDImages/mi/original/DP341872.jpg) |
| Measured bell profiles of trumpet, cornet and flugelhorn | [Acoustics 2012 p60, Fig. 2](https://www.acoustics.asn.au/conference_proceedings/AAS2012/papers/p60.pdf) |

## Horns trade hoop diameter against turns, crooks and a second set of loops

### Trompes keep 4.545 m of tube and change only the hoop

Every trompe de chasse in D has **4.545 m** of tube. The historical models differ in how that length is coiled ([fr.wikipedia: Trompe de chasse](https://fr.wikipedia.org/wiki/Trompe_de_chasse)). A modern maker's catalogue adds inner hoop diameters and explains why the Vénerie model is 40 cm across: it can be worn over the shoulder on horseback without removing one's cap, and it does not swivel on the shoulders ([Périnet catalogue](https://perinet.fr/wp-content/uploads/2025/05/Catalogue-Perinet-WEB.pdf)).

| Model | Tube | Turns | Hoop Ø | Bell Ø |
|---|---|---|---|---|
| 1680 model (in C) | 2.27 m | 1½ | ≈0.48 m | 14.5 cm |
| Dampierre (1723) | 4.05 m | 1½ | ≈0.72 m | — |
| Dauphine (1729) | 4.545 m | 2½ | ≈0.60 m historic; 48 cm inside (Périnet) | — |
| d'Orléans (1831, today's standard) | 4.545 m | 3½ | 35 cm inside (Périnet) | 27 cm |
| La Vénerie (Périnet) | 4.545 m | — | 40 cm inside | — |
| Maricourt | 4.545 m | 6–9½ (Périnet: 6½) | smaller | 24.6 cm |

The hoops add up: tube in the coils is about π × D × turns, plus about 0.7 m of mouthpipe and bell branch. That gives 4.55 m for the Orléans, 4.47 m for the Dauphine and 4.09 m for the Dampierre (derived). So D_hoop ≈ (L − 0.7 m)/(π × turns) is a safe generator. Measured Met trompes confirm the envelope: a Pettex-Muffat in D stands **51.6 cm perpendicular to the bell** with a 27.3 cm bell ([Met 503506](https://www.metmuseum.org/art/collection/search/503506)), and an 1865–80 horn has a **coil about 40 cm across** ([Met 501694](https://www.metmuseum.org/art/collection/search/501694)).

The Met's Cretien "Dauphine" is listed as 3½ turns with a 50 cm inside diameter ([Met 824256](https://www.metmuseum.org/art/collection/search/824256)). That would be about 5.5 m of tube, too long for D, so treat 2½ turns on a 48–60 cm hoop as the canonical Dauphine. A French training text says the trompe is normally held in the right hand at the stays, with the bell horizontal ([culture.gouv.fr](https://www.culture.gouv.fr/Media/Thematiques/Patrimoine-culturel-immateriel/Files/Fiches-inventaire-du-PCI/L-art-des-sonneurs-de-trompe), via search extract). No source measures where the bell points in playing, so that pose should come from period paintings.

### Hand horns carry 25–28 cm hoops and swap crooks

Measured orchestral hand horns cluster tightly:
- a Raoux of 1826–27 has a **28 cm hoop and a 28 cm bell**, with medial crooks for D, E♭, E, F and G. It was built for a player who put his left hand in the bell ([V&A O157258](https://collections.vam.ac.uk/item/O157258/french-horn-raoux-marcel-auguste/));
- an Invention Horn has a loop **about 25 cm** inside and a 26.5 cm bell ([Met 504876](https://www.metmuseum.org/art/collection/search/504876));
- a Tabard of 1830–40 is **458 mm perpendicular to the bell**, with a 290 mm bell ([Met 501687](https://www.metmuseum.org/art/collection/search/501687));
- a c.1830 horn measures 43.2 × 57.2 × 28.3 cm ([Met 501686](https://www.metmuseum.org/art/collection/search/501686)).

Crook lengths, crook only, are tabulated on [Wikipedia: Natural horn](https://en.wikipedia.org/wiki/Natural_horn):

| Crook | B♭ alto | A | A♭ | G | F | E | E♭ | D | C basso | B♭ basso |
|---|---|---|---|---|---|---|---|---|---|---|
| inches | 16 | 22.5 | 29.5 | 36.75 | 52.5 | 61 | 70.25 | 80 | 101 | 125 |
| cm | 41 | 57 | 75 | 93 | 133 | 155 | 178 | 203 | 257 | 318 |

Against a whole F horn of about 3.75 m ([Horn Matters](https://www.hornmatters.com/?p=45836)), the fixed body is about 2.4 m (derived). That is about 2.8 turns of a 27 cm hoop including the bell branch. A crook then adds 1–3 windings of similar diameter, which matches modern makers counting crooks by windings ([Egger](https://eggerinstruments.ch/en/?p=32918)).

There are two crook systems. **Terminal crooks** fit between the mouthpiece and the body. **Central crooks** belong to the Inventionshorn developed by Hampel and Werner in 1753: they slot into a slide in the middle of the hoop, so the mouthpipe stays fixed ([Wikipedia: Natural horn](https://en.wikipedia.org/wiki/Natural_horn)).

### A double horn shares 2.45 m between its F and B♭ sides

Yamaha's guide gives the branch lengths ([Yamaha: Structure of the horn](https://www.yamaha.com/en/musical_instrument_guide/horn/mechanism/mechanism003.html)). Low B♭ needs **275 cm** of tube and low F **370 cm**. In a full double the **B♭ branch is 30 cm**, which leaves **245 cm** of shared tube, so the **F branch is 125 cm**. In a semi-double the F branch is 95 cm and is added to the whole 275 cm B♭ horn. The same page also gives 360 and 270 cm as "effective" lengths, probably acoustic against physical. It notes that Kruspe and Alexander built the first doubles around 1900, with valves in "two tiers".

Yamaha's factory names for two drain slides are worth keeping for an explainer: the convoluted tube on the right is "the stomach" and the protruding tube on the left "the boot". Weights are 2.0 kg for a single, 2.3 kg for a semi-double and 2.5 kg for a full double ([Yamaha p.2](https://www.yamaha.com/en/musical_instrument_guide/horn/mechanism/mechanism002.html)). The same page fixes the pose: the left hand's index, middle and ring fingers work the levers, the left little finger sits in the hook, the right hand goes in the bell, and the bell "faces towards the rear of the player".

Envelope figures:
- body coil about **32.5 cm** across; bell **30.5–31 cm** ([Thomann](https://www.thomann.de/be/onlineexpert_page_french_horns_construction_and_features.html));
- Conn 8D: **0.468 in (11.89 mm)** bore, **12¼ in (31.1 cm)** nickel-silver bell ([Conn-Selmer 8D](https://connselmer.com/instruments/horns/conn-connstellation-double-horn-in-f-bb-8d));
- Holton H179 Farkas: the same bore and bell in a Kruspe-style wrap, not a Geyer ([Conn-Selmer H179](https://www.connselmer.com/instruments/horns/holton-farkas-double-horn-in-f-bb-h179));
- an early Kruspe double: a **31.4 cm bell** and a **height of 41.9 cm** ([Met 503607](https://www.metmuseum.org/art/collection/search/503607)).

Equal-tempered valve loops come to:
- F side (3.70 m): **0.22, 0.45 and 0.70 m** for valves 2, 1 and 3;
- B♭ side (2.75 m): 0.16, 0.34 and 0.52 m.

The F third-valve loop is therefore the largest U on the instrument (derived).

### Kruspe and Geyer differ in where the change valve sits

| Feature | Kruspe | Geyer / Knopf |
|---|---|---|
| Change (thumb) rotor | nearest the player's face, ahead of rotors 1-2-3; Lawson puts it above them | on the far side, past rotor 3, with a longer lever |
| Leadpipe | 3–5 in (7.5–12.5 cm) shorter, faster taper | longer |
| Bends | more small bends | fewer; Geyer tube runs straight across from valve 1, Knopf leaves it at an angle |
| Classic metal and throat | nickel silver, large throat | brass, smaller throat |
| Extra tuning slides | Conn 8D: two F slides, no B♭ slide; Holton: small B♭ slide by the change valve | usually no B♭ slide; one extra slide on the back for the F side only |

Sources: [Horn Matters: Kruspe or Geyer](https://www.hornmatters.com/2011/06/from-the-mailbag-kruspe-or-geyer-which-is-better/); [horn list archive](https://www.mail-archive.com/horn@music.memphis.edu/msg04236.html); [Horn Matters: Knopf or Geyer](https://hornmatters.com/?p=33873); [Horn Matters: B♭ tuning slide](https://hornmatters.com/?p=15088).

A weaker source says Geyer air runs from valve 3 to valve 1, the reverse of a Kruspe ([Scribd tuning guide](https://www.scribd.com/document/390358199/horn-performance-1)). The registration history comes from R. J. Martz ([rjmartz.com](https://www.rjmartz.com/horns/drgm232038/)):
- **DRGM 84240 (1897)**, Fritz Kruspe and Edmund Gumpert's first double, used two change rotors linked by a rod to the thumb lever;
- **DRGM 232038 (1904)** replaced them with a single two-level, six-port change rotor;
- on most Kruspe wraps the primary F slide sits to the right of the main slide.

Paxman's Geyer-style Model 23 adds a "Merewether system" that sends the air the same way through the valve block on both sides ([Paxman](https://paxman.co.uk/our-horns/paxman-model-23)).

### Rotary valves turn a quarter-turn, but no source gives their size

A rotary valve is a short rotor with two curved passages, turning **90°** inside a cylindrical casing with four ports. The change rotor on a double horn has six ports on two levels. Bearing plates and a screw cap close the ends, and cork or neoprene stops set the alignment ([Wikipedia: Rotary valve](https://en.wikipedia.org/wiki/Rotary_valve); [US6018114](https://patents.google.com/patent/US6018114)).

Nathan Adams applied rotary valves to the horn in 1824, and Joseph Riedl patented them in 1835 ([Wikipedia](https://en.wikipedia.org/wiki/Rotary_valve)). Yamaha uses hollow phosphor-bronze rotors in nickel-silver casings ([Yamaha YHR-891/892 specs](https://usa.yamaha.com/products/musical_instruments/winds/frenchhorns/yhr-892_891/specs.html)). Linkage is either string or mechanical, for example Paxman's Minibal ([Paxman](https://paxman.co.uk/our-horns/paxman-model-23)).

No maker, patent summary or repair source found gives rotor or casing diameters in millimetres. The working assumption is two 12 mm passages in a rotor of about 24–28 mm and a casing of 30–34 mm, but it should be checked against the Met Kruspe photo, using its 31.4 cm bell as the scale.

### Reference images for the horn family

| What it shows | Link |
|---|---|
| Early Kruspe double (bell 31.4 cm, for scaling) | [Met DP-12679-153](https://images.metmuseum.org/CRDImages/mi/original/DP-12679-153.jpg) |
| Trompes (Dauphine, Courtois, Pettex-Muffat, coil ≈40 cm) | [DP-18692-001](https://images.metmuseum.org/CRDImages/mi/original/DP-18692-001.jpg), [DP-12679-152](https://images.metmuseum.org/CRDImages/mi/original/DP-12679-152.jpg), [DP-12679-213](https://images.metmuseum.org/CRDImages/mi/original/DP-12679-213.jpg), [DP-12679-021](https://images.metmuseum.org/CRDImages/mi/original/DP-12679-021.jpg) |
| Hand horns (Tabard, c.1830) | [MUS402A](https://images.metmuseum.org/CRDImages/mi/original/MUS402A.jpg), [DP-12679-015](https://images.metmuseum.org/CRDImages/mi/original/DP-12679-015.jpg) |
| Kruspe-wrap Conn 8D; Geyer and Knopf doubles | [8D](https://i0.wp.com/hornmatters.com/wp-content/uploads/2011/06/n739871348_1240638_3517.jpg), [Geyer](https://www.horn-u-copia.net/instruments/Geyer/Geyer-double-horn.jpg), [Knopf c.1960](https://www.horn-u-copia.net/instruments/Knopf/Knopf-fr-horn-c1960.jpg), [Paxman 23](https://images.squarespace-cdn.com/content/v1/5f8069ce4d97616b1ad3464c/91d8c356-205c-45d6-9c15-675224e90f49/Paxman+Model+23+Horn+R.jpg) |
| Yamaha horn structure images (lengths and parts; which image shows what was not checked) | [p03_01](https://www.yamaha.com/en/musical_instrument_guide/common/images/horn/mechanism_p03_01.jpg) to [p03_06](https://www.yamaha.com/en/musical_instrument_guide/common/images/horn/mechanism_p03_06.jpg), [parts viewer](https://www.yamaha.com/en/musical_instrument_guide/common/images/horn/parts_viewer01.jpg) |
| Rotary valve diagrams | [Brass_instrument_rotary_valve_diagram.svg](https://commons.wikimedia.org/wiki/File:Brass_instrument_rotary_valve_diagram.svg), [Rotor_valve.svg](https://commons.wikimedia.org/wiki/File:Rotor_valve.svg) |
| Holding and hand in the bell | [Thomann photo](https://thumbs.static-thomann.de/thumb//thumb580x/pics/cms/image/guide/en/hoerner/0024_hornist.jpg) |

## Tubas stand about a metre, and the valve action decides the bell side

Tuba pitches are named by open-tube length: **12-ft F, 13-ft E♭, 16-ft C and 18-ft B♭** ([Wikipedia: Tuba](https://en.wikipedia.org/wiki/Tuba)). A tuba patent gives the main path of a BB♭ as **about 216 in (5.49 m)**. Its Fig. 11B draws a BB♭ rotary tuba with the valve tubing removed to show that path. It also gives a rare bell-profile point: on a Miraphone 186, the bell measures about 7 in across 10 in back from its end ([US7161077](https://patents.google.com/patent/US7161077B1/en)).

Measured specifications:

| Model | Valves | Bore | Bell | Height / weight |
|---|---|---|---|---|
| Yamaha YBB-321 BB♭ | 4 top-action pistons | 18.5–19.5 mm | 443 mm | 1018 mm ([Musicorp](https://www.musicorp.com.au/band-orchestral/yamaha-ybb-321-tuba/1023123-6619867/)) |
| Yamaha YBB-641 BB♭ | 4 front rotary | 20.6 mm | 419 mm | 1018 mm ([Musicorp](https://www.musicorp.com.au/band-orchestral/yamaha-ybb-641-/1023125-6619869/)) |
| Besson BE994 BB♭ | 3+1 compensating | 18.54 mm | 483 mm | 11.8 kg ([Thomann](https://www.thomannmusic.com/besson_be994_1_sovereign_bb_tuba.htm)) |
| Miraphone 186-4U BB♭ | 4 front rotary | 19.6 mm | ≈450 mm | — ([Music & Arts](https://www.musicarts.com/miraphone-186-4u-series-4-valve-4-4-bbb-tuba-main0024927)) |
| Meinl Weston 5450 CC (5/4) | 4 pistons + 5th rotary | 20–20.5 mm | 48 cm | 98.5 cm ([WWBW](https://www.wwbw.com/the-music-room/meinl-weston-thor-series-tuba-spotlight)) |

The two Yamahas share an identical 1018 mm height, which may have been copied from one listing to the other, so treat it as ±50 mm.

Every layout's bell points straight up, but its side depends on the valves. Yamaha's guide says top-action pistons put the bell on the player's **right**, while front-action pistons and rotary valves put it on the player's **left** ([Yamaha guide](https://www.yamaha.com/en/musical_instrument_guide/tuba/mechanism/mechanism003.html), read through search snippets). Wikipedia's comparison photo of the YBB-641 and YBB-321 shows the same split ([Wikipedia: Tuba](https://en.wikipedia.org/wiki/Tuba)). Valve travel is **12 mm for rotary and 22 mm for piston** ([Thomann](https://www.thomann.co.uk/onlineexpert_page_tubas_valve_is_this_where_the_air_goes.html)).

The wrap vocabulary is consistent across sources. The lead pipe is the first tube and feeds the main tuning slide ([Sweetwater](https://www.sweetwater.com/sweetcare/articles/tuba-quickstart-guide/)). Branches link the valves to the rest of the bore. The bottom bow takes the instrument's weight and dents easily ([TapThePart](https://tapthepart.com/music/parts-of-a-tuba/)). The air then rises through the bell branch to the bell. No source gives per-section lengths or bend radii for any modern tuba.

Measured on the Commons YBB-321 photo, as fractions of the height (photo estimates):
- the bell is 41–43% of the height across;
- the body is about 0.56 × height wide;
- the valve buttons sit 34% down from the top;
- the valve slides hang as nested U's to 70% down;
- the bottom bow fills the lowest 10–12%.

### A 1.84 m fourth-valve loop has to wrap, and compensation adds knuckles

Valves 1–4 lower the pitch by 2, 1, 3 and 5 semitones ([Wikipedia: Tuba](https://en.wikipedia.org/wiki/Tuba)). On 5.486 m the equal-tempered loops are **0.67, 0.33, 1.04 and 1.84 m** (derived). A single straight U with about 38 mm between its legs would need to be about 0.9 m deep to hold 1.84 m, so the fourth loop must be drawn as a double wrap or follow an inner bow.

Valve combinations run short: 1+3 by 12.7 cm, 1+4 by 22.5 cm and 3+4 by 34.8 cm (derived). Blaikley's compensating system, patented in 1878, corrects this by routing the fourth-valve tubing back through the other three valves ([Wikipedia: Tuba](https://en.wikipedia.org/wiki/Tuba)). Physically, it shows up as small "knuckle" loops on the back of the valve block ([Normans](https://www.normans.co.uk/blog/2013/10/compensating/)) and taller pistons with two sets of ports. The Besson BE994 is the 3+1 example: three top valves plus a fourth on the side, worked by the left hand ([Besson](https://besson.com/en/instruments/tubas/sovereign-be994), via search; [Wikipedia](https://en.wikipedia.org/wiki/Tuba)).

### The 1835 Wieprecht–Moritz F tuba survives only as a photograph

Wieprecht and Moritz were granted Prussian patent 9121 on **12 September 1835** for a *chromatische Baß-Tuba* in 12-ft F with **five Berliner Pumpen** ([Wikipedia: Tuba](https://en.wikipedia.org/wiki/Tuba)). The valve intervals were ([VSL: Bass tuba](https://www.vsl.co.at/academy/brass/bass-tuba)):
- valve 1, a whole tone;
- valve 2, a semitone;
- valve 3, a fourth (F down to C);
- valves 4 and 5, a whole tone and a semitone below the C length.

The five intervals add up to 11 semitones, so with every valve down the fundamental reaches G♭0, as Bevan-derived sources claim (derived). Those sources place the two left-hand valves above the three right-hand ones ([Palton, History of the tuba](http://www.georgepalton.com/uploads/9/3/4/8/9348446/the_history_of_the_tuba.pdf), via search). The Berlin valve's loop inlets sat at the side, at the same height as the main-tube inlets ([de.wikipedia: Ventil](https://de.wikipedia.org/wiki/Ventil_(Blasinstrument))). That is the visual difference from the Stölzel valve, where air entered through the bottom.

The oldest survivor is Moritz's own **1839 Baßtuba in F, Berlin inventory 4456**. It is brass with a garland and engraved plates, German-silver ferrules and five Berliner Pumpventile, and the catalogue calls it the oldest tuba to survive from the instrument's inventor. The record gives **no measurements** ([SMB obj. 1107508](https://search.smb.museum/object/obj-1107508)).

Its Commons photo shows (photo estimates):
- a tall, narrow upright oval about 3:1;
- the bell, about 0.21 × height across, at top left;
- the bell tube tapering down the left side into a deep bottom bow;
- the five valves in one vertical column, caps at about 36% and 40% down for the upper two and 62–71% down for the lower three.

The equal-tempered loops on 3.658 m are 0.45, 0.22 and 1.23 m for valves 1–3, and 0.60 and 0.29 m for valves 4–5 (derived). The only size clue for the type is a Met C. W. Moritz tuba of c.1855 with five Berlin valves, listed at 80 × 20.3 × 40.6 cm ([Met 631124](https://www.metmuseum.org/art/collection/search/631124)). That figure comes from a search extract and is unverified.

### Reference images for the tuba

| What it shows | Link |
|---|---|
| Top-action BB♭ press photo (scalable to 1018 mm) | [YBB-321 JPEG](https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Yamaha_Contrabass_tuba_YBB-321.tif/lossy-page1-500px-Yamaha_Contrabass_tuba_YBB-321.tif.jpg) ([Commons](https://commons.wikimedia.org/wiki/File:Yamaha_Contrabass_tuba_YBB-321.tif)) |
| Moritz 1839 F tuba, SMB 4456 | [Commons photo](https://upload.wikimedia.org/wikipedia/commons/f/f2/Musikinstrumenten-Museum_Berlin_-_Ba%C3%9Ftuba_in_F_-_1107508_%28rot1%29.jpg), [SIMPK photo](https://www.simpk.de/fileadmin/user_upload_sim/Bilder/Museum/Sonderausstellung/Tuba_2024/m4456_01.jpg) |
| Instrument captioned "Wieprecht and Moritz original Tuba (1835)" | [Flickr image](https://live.staticflickr.com/65535/48841555428_3460617936_o.jpg) ([Oscar Abella](https://www.oscarabella.com/instruments/first-tubas.html)) |
| Labelled five-rotary C tuba (paddles, thumb ring, slides) | Tuba_diagram_with_five_rotary_valves.png on [Wikipedia: Tuba](https://en.wikipedia.org/wiki/Tuba) |
| Patent drawings: BB♭ main path; compensating valves | [US7161077 PDF](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7161077), [US5052261 PDF](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5052261) |
| Yamaha labelled parts PDF | [parts.pdf](https://www.yamaha.com/en/musical_instrument_guide/common/images/tuba/parts.pdf) |
| Tuba valve illustration | [Thomann](https://thumbs.static-thomann.de/thumb//thumb580x/pics/cms/image/guide/en/tuben/0175_ventile.jpg) |

## Serpent and ophicleide geometry lives in museum catalogues

### The serpent is 2.2 m of widening wood in a double S

Edinburgh's keyless Baudouin of c.1820 is the most complete measured serpent ([St Cecilia's Hall 99182](https://collections.ed.ac.uk/stcecilias/record/99182)):
- **843 mm tall**, with a **2207 mm** sounding length: a **1942 mm** wooden body plus a **335 mm** brass crook;
- bore **11.7 mm** at the mouthpiece end, widening to 20.3 mm at the end of the crook, 43.0 mm at 1104 mm from the bell, 60.8 mm at 557 mm and **103–106 mm** at the bell;
- outside diameter 41–43 mm at the crook end and 112–113 mm at the bell.

The bore is a steady cone with almost no flare. Two other measured specimens give finger-hole positions from the mouthpiece, with diameters ([Berlioz Historical Brass: Baudouin](http://www.berliozhistoricalbrass.org/serpent-baudouin.htm); [Forveille](https://berliozhistoricalbrass.org/serpent-by_forveille.htm)).

| Feature | Baudouin, from mouthpiece (mm) | Forveille 1821, from mouthpiece (mm) | Edinburgh 3606, from bell (mm) |
|---|---|---|---|
| Holes 1 / 2 / 3 | 1168 / 1207 / 1245 (Ø 14.7, 13.9, 13.5) | 1194 / 1232 / 1275 (Ø 13) | 1219 / 1179 / 1134 |
| Holes 4 / 5 / 6 | 1588 / 1629 / 1670 (Ø 14.7, 13.9, 14.3) | 1608 / 1654 / 1699 (Ø 14) | 811 / 766 / 726 |
| Sounding length | 2140 | 2140 | 2207 |
| Bell, inside | 114 | 117 | 103–106 |

Within each group of three the holes are **38–46 mm apart**, and the gap between hole 3 and hole 4 is **323–343 mm** (derived). The Berlioz instruments put hole 1 at about 55% of the sounding length. Edinburgh's figures put it nearer 45%, so pick one specimen and stay consistent.

The holes lie on the front: the first group sits "immediately before the third bend" and the second "at the start of the fourth bend". Keys, when present, follow that layout:
- the B key is on the rear, before hole 1, for the left thumb;
- the F♯ key is at the end of bend 3;
- the C♯ key is in the middle of bend 4.

The mouthpiece is bound on with string, and the crook has no tuning slide; the player tunes by how far it is pushed into the body. Source for these three paragraphs: [Adler-McKean, Playing Techniques of the Serpent](https://static1.squarespace.com/static/58dcdd4c17bffc5c456c969b/t/6630db987e3a3f23e89a3225/1714477977419/The+Playing+Techniques+of+the+Serpent+(v1.1).pdf).

French serpents are carved as two double-S halves, each from a single piece of wood. English ones are built from many short curved segments ([Wikipedia: Serpent](https://en.wikipedia.org/wiki/Serpent_(instrument))). Finished walls are about **7 mm**, under leather shrunk to fit ([Serpent Website](http://www.serpentwebsite.com/made.htm)). The Bate's French church serpents stand **805–835 mm**, and its English military ones are about 725–735 mm ([Bate PDF](https://bate.web.ox.ac.uk/files/serpentspdf-0)).

A measured mouthpiece is 49 mm long, with a 27.3 mm rim and an 18 mm cup ([BCU HIC 13.4](https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/mouthpieces/13-4)). No source gives bend radii or centreline coordinates. The fastest accurate route is to trace the Met's Baudouin photo, scaled to 832 mm tall ([Met 506816](https://www.metmuseum.org/art/collection/search/506816)).

### The ophicleide is a brass U with one open key

Halary patented the ophicleide in 1821 with 9 keys. Most survivors have 9 or 11 ([Wikipedia: Ophicleide](https://en.wikipedia.org/wiki/Ophicleide)). The body is a single U or V bend, soldered as one piece, with the bell pointing up ([Adler-McKean, Ophicleide](https://static1.squarespace.com/static/58dcdd4c17bffc5c456c969b/t/6630dbc6f40a542a91bac691/1714478023826/The+Playing+Techniques+of+the+Ophicleide+and+other+Bass+Horns+(v1.0).pdf)). Heyde's averages over 16 ophicleides in C and B♭ give the profile ([HBSJ 2017, Table I](https://www.historicbrass.org/images/hbj/hbj-2017/HBSJ_2017_JL01_002_Heyde.pdf)):
- **12.1 mm** at the narrowest point in the bocal;
- **51.9 mm** at the knee;
- **103.8 mm** at one bell-diameter from the end;
- **219.2 mm** bell.

The ophicleide is a near-linear cone to the knee, a steeper cone up the bell branch, and a short flare that doubles the diameter in the last 22 cm.

Measured C instruments:
- Courtois c.1870: **1024 mm tall**, with **2440 mm** sounding length ([BCU 8.1](https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/serpents-ophicleids-bass-horns/8-1));
- probably Gautrot: 1055 mm tall and 2535 mm sounding, with a 33.5 mm crook socket ([BCU 8.2](https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/serpents-ophicleids-bass-horns/8-2));
- Horniman ophicleide: 1060 × 340 mm with a 245 mm bell ([Horniman 14.5.47/106](https://www.horniman.ac.uk/object/14.5.47/106));
- Distin c.1850: 975 mm tall with a 223 mm bell. Its tone holes are "raised up to 18 mm above the main tube", and one key covers two holes 85 mm apart ([Horniman 2004.1137](https://www.horniman.ac.uk/object/2004.1137)).

B♭ instruments run about 60–100 mm taller, for example 1135 mm ([Met 501671](https://www.metmuseum.org/art/collection/search/501671)). Crooks vary. Spiral bocals, common in C, have no tuning slide. Rounded-rectangular bocals, more common in B♭, have one built in ([Adler-McKean](https://static1.squarespace.com/static/58dcdd4c17bffc5c456c969b/t/6630dbc6f40a542a91bac691/1714478023826/The+Playing+Techniques+of+the+Ophicleide+and+other+Bass+Horns+(v1.0).pdf)). Museum crooks range from once-coiled to double-looped ([Bate PDF](https://bate.web.ox.ac.uk/files/serpentspdf-0)).

Key 1 is the largest key, just below the bell, and it is **open-standing**: it acts as the acoustic bell, and closing it lowers the pitch a semitone. Every other key is closed-standing and raises the pitch a semitone when opened ([Adler-McKean](https://static1.squarespace.com/static/58dcdd4c17bffc5c456c969b/t/6630dbc6f40a542a91bac691/1714478023826/The+Playing+Techniques+of+the+Ophicleide+and+other+Bass+Horns+(v1.0).pdf); [Wikipedia](https://en.wikipedia.org/wiki/Ophicleide)). Adler-McKean tabulates the side and finger for each of the 11 keys. No source gives measured hole positions or diameters, so the positions below are ideal equal-tempered placeholders for a 2440 mm C instrument, L × 2^(−n/12), with no end correction (derived).

| Key | Hole side | Finger | Estimated distance from mouthpiece end (mm) |
|---|---|---|---|
| 1 (open) | front | left index | ≈2303 (≈137 below the rim) |
| 2 | front | left middle | ≈2174 |
| 3 | rear | left thumb | ≈2052 |
| 4 | front | left ring | ≈1937 |
| 5 | rear | right thumb | ≈1828 |
| 6 | side | right little | ≈1725 |
| 7 | front | right little | ≈1629 |
| 8 | front | right ring | ≈1537 |
| 9 | side | right ring | ≈1451 |
| 10 | side | right middle | ≈1370 |
| 11 | front | right index or left palm | ≈1293 |

All eleven positions fall on the wide bell branch and around the bottom bow. Keys 1–4 sit high for the left hand and 5–11 low for the right. Birmingham's finger map gives the same split: the left hand covers B/C to E♭ and the right hand E to B♭ ([BCU 8.1](https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/serpents-ophicleids-bass-horns/8-1)).

### Reference images for the serpent and ophicleide

| What it shows | Link |
|---|---|
| Baudouin serpent (trace for the centreline) | [Met DP331223](https://images.metmuseum.org/CRDImages/mi/original/DP331223.jpg) |
| Other serpents (Key, Schmidt, Forveille, upright) | [DP249360](https://images.metmuseum.org/CRDImages/mi/original/DP249360.jpg), [DP259148](https://images.metmuseum.org/CRDImages/mi/original/DP259148.jpg), [DP261545](https://images.metmuseum.org/CRDImages/mi/original/DP261545.jpg), [DP261546](https://images.metmuseum.org/CRDImages/mi/original/DP261546.jpg) |
| Edinburgh Baudouin serpent, IIIF set | [manifest](https://id.collections.ed.ac.uk/ark:83794/me38537ce99984f84bb0b4f91b9f5978c/manifest) |
| Ophicleides in C and B♭ | [DP249364](https://images.metmuseum.org/CRDImages/mi/original/DP249364.jpg), [DP249519](https://images.metmuseum.org/CRDImages/mi/original/DP249519.jpg), [DP-12679-101](https://images.metmuseum.org/CRDImages/mi/original/DP-12679-101.jpg) |
| Courtois ophicleide, nine views (change 01 to 09) | [BCU 8.1 view 01](https://img.bcu.ac.uk/_bcuimages/hic_8-1_courtois_ophicleide01.jpg?w=1024&org_if_sml=1) |
| Martin ophicleide, keywork detail | [Robb Stewart main photo](https://images.squarespace-cdn.com/content/v1/585eae64cd0f68c6c06ab86e/cfa21ccb-0209-4000-b656-adef5fe0a6af/MartinOphi4+%283%29.jpg) |
| Commons files (Gautrot ophicleide; ophicleide family) | [MIMEd 4287](https://commons.wikimedia.org/wiki/File:MIMEd_4287._Gautrot_Ophicleide_in_C.png), [bass, alto, soprano](https://commons.wikimedia.org/wiki/File:Ophicleide_instruments,_bass_alto_and_soprano.png) |
| Fingering charts and bore-profile plots (Figs. 18, 19, 22) | [Heyde, HBSJ 2017](https://www.historicbrass.org/images/hbj/hbj-2017/HBSJ_2017_JL01_002_Heyde.pdf) |

## Conclusion

The research changes the modelling problem from finding drawings to combining three kinds of evidence that check each other: measured envelopes, layout from texts and patents, and loop lengths from a formula. Two calibrations make the method reliable. First, the bell rim works as a scale bar in any catalogue photo: scaling the trumpet photo from its bell reproduced a separately published part length to within 2%. Second, the equal-tempered rule matched measured trombone slide stops to within 3 mm, so valve loops, slide positions, compensating knuckles and ophicleide key positions can all be generated in code from a single tube length. The errors most likely to be noticed are not millimetres but topology and orientation:
- which valve the trumpet's air enters first;
- which side of the valve cluster carries the horn's change rotor;
- which side of the player a tuba's bell sits on;
- that the trombone slide and bell sit just under 90° apart;
- that only one ophicleide key stands open.

Because the series shows instruments whole, without cutaways, the unmeasured internals (rotor diameters, piston port geometry) matter far less than these exterior facts.

The real gaps are narrow and named:
- bell-bow and crook bend radii, and brace positions, on every modern instrument;
- rotor casing sizes;
- ophicleide hole positions and diameters;
- serpent bend centrelines;
- any measurement of the 1835/1839 Moritz tuba.

Each has a likely source that was blocked or offline during this research:
- Edinburgh's MIMEd records, which were down;
- the TCU Conn 44H CAD project;
- the Morehead State thesis on the Wieprecht–Moritz tuba ([PDF](https://scholarworks.moreheadstate.edu/cgi/viewcontent.cgi?article=1786&context=msu_theses_dissertations));
- Bevan's *The Tuba Family*;
- the 1976 Galpin Society Journal note on serpent structure.

Until those are checked, tracing the linked museum photographs at their measured scale is the most accurate route, and every traced value should be marked as an estimate in the film's FACTS file.
