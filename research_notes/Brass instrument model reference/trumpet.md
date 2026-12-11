# Trumpet: modern B♭ (Bach 180S37 / Yamaha YTR-8335, YTR-2330) and natural/baroque trumpet: geometry for code-drawn 3D models

Conventions in these notes: lengths in mm unless stated. **EST** = my estimate (method stated), not a published figure. "Side view" = bell pointing right, valve buttons up. In that view the camera sees the instrument's **right-hand side**: with forward = +x and up = +y, the instrument's left is up × forward = −z, which points into the screen. That is geometry, not a source.

## Q1. Modern B♭ trumpet: overall size, total tubing, bell, bore, leadpipe taper

### Takeaway
A modern B♭ trumpet has about 1.4–1.48 m of tubing and a cylindrical main bore of 11.65–11.66 mm (.459", "ML"). The bell is 122–123 mm across. The bell section is about 479 mm from rim to bow. The instrument is about 48 cm long without the mouthpiece and about 54 cm with it, about 14–17 cm tall and about 12–13 cm thick. The bell sets the thickness. The leadpipe tapers over roughly its first 24 cm. The bore then stays cylindrical to about 102 cm from the mouthpiece, where the bell flare begins.

### Cited Findings
**Total tubing length**
- The B♭ trumpet has "a tubing length of about 1.48 m (4 ft 10 in)" — [Wikipedia, Trumpet](https://en.wikipedia.org/wiki/Trumpet).
- HyperPhysics bases its valve calculations on a 148 cm tube — [HyperPhysics, The Trumpet](https://hyperphysics.gsu.edu/hbase/music/trumpet.html).
- An FEA study gives the B♭ trumpet's tube length as 1.4 m. The trumpet, cornet and flugelhorn in that study have "the same tubing length" — [Acoustics 2012 Fremantle, paper p60 (PDF)](https://www.acoustics.asn.au/conference_proceedings/AAS2012/papers/p60.pdf).
- A low-quality general site says the tubing is "near 54 inches" (1.37 m). It cites no method — [ofstandard.com](https://ofstandard.com/general/standard-dimensions-of-trumpet). This conflicts slightly with 1.48 m; see Inferences.

**Bore**
- Bach 180S37 bore: .459" (11.66 mm) — [Bach/Conn-Selmer 180S37 page](https://bachbrass.com/trumpets/bach-stradivarius-trumpet-in-bb-180s37); [Gear4music listing](https://www.gear4music.com/us/en/Woodwind-Brass-Strings/Bach-Stradivarius-180S37-Trumpet-Silver/5KH1).
- Bach bore designations: ML = 0.459", Large (e.g. "LV" Vindabona) = .462" (11.73 mm) — [BachLoyalist, Bach trumpet models](https://bachloyalist.com/vincent-bach-trumpet-models/).
- Yamaha YTR-8335S bore: "ML 11.65mm (0.459")"; YTR-2330 bore: "ML 11.65mm (0.459")" — [Yamaha USA YTR-8335S specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335s/specs.html); [Yamaha USA YTR-2330 specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-2330/specs.html).
- Measured inside diameter of a trumpet's tubular section: 11.66 mm, "constant throughout the whole tubular section". The cornet in the same study measured 11.68 mm and the flugelhorn 10.50 mm — [Acoustics 2012, p60](https://www.acoustics.asn.au/conference_proceedings/AAS2012/papers/p60.pdf).
- Schilke: the bore "taper enters the valve casing at .460". This is a forum quote of Schilke's literature, so it is second-hand — [Trumpet Herald, "Schilke bore design"](https://www.trumpetherald.com/forum/viewtopic.php?t=70990).

**Leadpipe taper and where the flare starts** (measured on a Barcelona BTR-200LQ student B♭; Resch et al., arXiv 1611.01025)
- "the radius of the trumpet bore from the mouthpiece varies for approximately 24 cm".
- "Then, the tube seems to remain cylindrical until it begins to widen again 102 cm from the mouthpiece."
- "The mouthpiece throat radius is approximately 0.4× the shank radius; and the radius of the trumpet bore 20 cm from the shank is approximately 1.42× the shank radius."
- They traced the bell flare from a photograph to model it — [arXiv:1611.01025 (PDF)](https://arxiv.org/pdf/1611.01025).

**Bell diameter**
- Bach 180S37 (#37 bell): 4.8" one-piece, hand-hammered — [Gear4music](https://www.gear4music.com/us/en/Woodwind-Brass-Strings/Bach-Stradivarius-180S37-Trumpet-Silver/5KH1). Thomann gives Ø 122.24 mm — [Thomann, Bach 180-37 listing](https://ae.thomann.de/bach_180_37s_ml_trumpet_w._gigbag.htm). BachLoyalist gives the LR180 bell as "4 13/16″" (122.2 mm) — [BachLoyalist](https://bachloyalist.com/vincent-bach-trumpet-models/).
- Yamaha YTR-8335S: 123 mm (4-7/8"), one-piece yellow brass — [Yamaha USA specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335s/specs.html).
- Yamaha YTR-2330: 123 mm (4-7/8"), two-piece yellow brass — [Yamaha USA specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-2330/specs.html).
- Other members of the YTR-8335 family: 8335RC 123 mm; 8335RS 25th 127 mm (5") — [Yamaha AU 8335RC specs](https://au.yamaha.com/en/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335rc/specs.html); [Yamaha USA 8335RS25th specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335rs25th/specs.html).
- Sales listings also give Yamaha weight classes ("Heavy" for the 8335S, "Medium" for the 2330) but no grams — [Yamaha USA specs](https://usa.yamaha.com/products/musical_instruments/winds/trumpets/bb_trumpets/ytr-8335s/specs.html).

**Bell section as a part (useful for bell length and bow position)**
- Votaw Tool one-piece B♭ trumpet bell blank: "Bore: 0.460" (11.68mm)", "Bell rim diameter: 4.75" (120mm)", "Overall length (bell rim to bow): 18.875" (479mm)" — [Votaw Tool, Trumpet Bell](https://votawtool.com/products/trumpet-bell).

**Overall instrument dimensions (museum-measured)**. The Met's dimension order varies from record to record; the values are quoted as listed ([Met Open Access API](https://collectionapi.metmuseum.org/public/collection/v1/objects/849821)):
- Davis Shuman trumpet, ca. 1950 (Met 2021.346.3a–c): "Length (with mouthpiece): 21.25 in" (54.0 cm); "Width: 5.5 in" (14.0 cm); "Depth: 5 in" (12.7 cm) — [Met 849821](https://www.metmuseum.org/art/collection/search/849821).
- E.A. Couturier Co. trumpet, ca. 1920 (Met 2013.1136): Length 45.7 cm; Width 15.2 cm; Depth 12.7 cm — [Met 631248](https://www.metmuseum.org/art/collection/search/631248).
- Anton Riedl B♭ trumpet, ca. 1930 (Met 2016.720.1): 15 × 55 × 12 cm — [Met 742529](https://www.metmuseum.org/art/collection/search/742529).
- Conn B♭ trumpet, ca. 1934 (Met 2016.720.2a): 15 × 59 × 12 cm — [Met 742533](https://www.metmuseum.org/art/collection/search/742533).
- Martin B♭ trumpet, 1959 (Met 2016.206a–f): "48 × 42 × 12 cm". The 42 cm figure is odd for a trumpet; the record may include accessories — [Met 706020](https://www.metmuseum.org/art/collection/search/706020).
- General site: most B♭ trumpets are "about 19 inches (48 cm) assembled", with bells 4.5–5 in. Low-quality source — [ofstandard.com](https://ofstandard.com/general/standard-dimensions-of-trumpet).
- Cases for B♭ trumpets measure about 55–56 cm long outside: Gator Adagio Pro 22 × 9 × 9 in; Thomann Fibertech 55 × 25 × 20 cm. This is consistent with a 48–50 cm instrument — [Thomann Fibertech case](https://www.thomann.co.uk/thomann_fibertech_trumpet_blue.htm); [B&H Gator GL-Trumpet](https://www.bhphotovideo.com/c/product/1893931-REG/gator_gl_trumpet_pro_adagio_pro_series_lightweight.html).

### Inferences
- **EST: photo-scaled side elevation of a Yamaha YTR-8335LA.**
  - Method: the photo is the Wikipedia infobox image [Yamaha_Trumpet_YTR-8335LA_crop.jpg](https://upload.wikimedia.org/wikipedia/commons/1/12/Yamaha_Trumpet_YTR-8335LA_crop.jpg) (1800 × 982), downscaled to 1000 px wide. The bell rim spans 208 px vertically; taking it as 123 mm gives 0.59 mm/px.
  - Cross-check: the bell rim to the outer edge of the bell bow spans 794 px, which is about 470 mm. That is within 2% of Votaw's 479 mm rim-to-bow, so the photo is close to orthographic and undistorted. I used 0.595 mm/px.
  - Accuracy: about ±5% on long dimensions and ±20% on small features.
  - Not verified: that the 8335LA's bell is 123 mm. The 8335S and 8335RC are; the 8335RS25th is 127 mm.
  - Origin of the coordinates: x = 0 at the rear face of the mouthpiece receiver, +x toward the bell; y = 0 on the leadpipe axis, +y up.

  | Feature | x (mm) | y (mm) | Notes |
  |---|---|---|---|
  | Mouthpiece rim (tip) | −61 | 0 | mouthpiece projects ~61 mm behind the receiver |
  | Receiver sleeve | 0 → 45 | 0 | larger-OD sleeve, ~45 mm long |
  | Bell bow, outermost point | +5 to +9 | — | the bow sits level with, or slightly ahead of, the receiver |
  | Bell pipe axis at bow top / beside valves | — | +13 | runs slightly above the leadpipe and on the far (left) side of the casings |
  | Bell tail axis (lower leg of the bell bow) | 5 → ~147 | −54 | runs forward from the bow to valve 1 |
  | Bell bow, leg spacing (centre to centre) | — | 67 | centreline bend radius ≈ 34 mm (a U slightly elongated into the bell pipe) |
  | Valve casing 1 / 2 / 3 axes | 147 / 170 / 194 | — | centre-to-centre ≈ 23.5 mm |
  | Valve casing OD | — | — | ≈ 18.4 mm (cf. Bach piston OD 16.84 mm, Q3) |
  | Casing top cap / bottom of bottom cap | — | +22 / −89 | casing plus caps ≈ 111 mm tall |
  | Finger-button tops (at rest) | — | +41 | button Ø ≈ 15.5 mm |
  | First slide (U opens forward to valve 1; bow toward the player) | bow at +68; legs to ~147 | legs −46 and −62 | leg spacing ≈ 15 mm; legs ≈ 62 mm long; loop ≈ 150 mm plus valve passages (Yamaha's figure is 160 mm) |
  | First-slide thumb saddle | ≈ +120 | top ≈ −17 | U-shaped saddle rising above the first slide |
  | Second slide | ≈ +165 (between casings 1 and 2) | ≈ −55 | short U projecting sideways, toward the camera, i.e. the instrument's right; seen end-on |
  | Third slide (U from valve 3 forward; bow toward the bell) | legs from ~194; bow at +334 | legs ≈ −37 and −48 | legs ≈ 130 mm; loop ≈ 270–280 mm (Yamaha 270, HyperPhysics 278) |
  | Third-slide finger ring | +236 | −23 | OD ≈ 18 mm |
  | Finger hook (on the leadpipe, just past valve 3) | +217 | top ≈ +31 | |
  | Leadpipe to main-slide joint | +331 | 0 | **leadpipe including receiver ≈ 330 mm** |
  | Main tuning slide, bow outermost | +370 | 0 / −54 | legs ≈ 52–54 mm apart (centre to centre); centreline bend radius ≈ 27 mm |
  | Main-slide lower leg returning to valve 3 | +370 → ~194 | −54 | enters casing 3 low down |
  | Water keys | main-slide bow ≈ +376; third-slide bow ≈ +340 | −40 to −60 | |
  | Vertical rod brace | +330 | +5 → −50 | bell pipe to main-slide lower leg |
  | Flat or diagonal brace, bell pipe to leadpipe | +52 → +99 | +13 → 0 | |
  | Bell rim plane | **+481** | axis +18 | rim Ø 123 mm, spanning y = +79 to −43 |

  - Overall from this table: **481 mm long without the mouthpiece, ≈ 542 mm with it** (the Met's Shuman trumpet measures 54.0 cm with mouthpiece). Height from bell top to valve bottom caps is ≈ 168 mm; the Met's older trumpets measure 14–15 cm. Thickness is ≈ the bell diameter, 120–127 mm.
- **EST: lateral (z) layout.** The bell pipe passes along the far side of the valve casings at the height of the top caps. The leadpipe passes along the near side, crossing in front of the casings in the photo. So in plan view the two parallel pipes straddle the valve block, about (casing OD/2 + tube OD/2) ≈ 14–16 mm either side of the casing-axis plane. That puts leadpipe and bell pipe **≈ 30 mm apart** (centre to centre) in plan and **≈ 13 mm apart** vertically. The bell axis is therefore offset about 15 mm to the left of the valve-axis plane.
- **EST: tubing budget**, summed from the table along the centrelines. The sum is about 1.38–1.40 m without the mouthpiece:

  | Section | Length (mm) |
  |---|---|
  | Receiver + leadpipe | ≈ 330 |
  | Main slide (upper leg + bow + return to valve 3) | ≈ 270 |
  | Open-valve passages through 3 casings | ≈ 80–120 |
  | Bell tail | ≈ 130 |
  | Bell bow | ≈ 105 |
  | Bell pipe from bow to rim | ≈ 450 |

  Adding a mouthpiece of about 60–90 mm reaches about 1.45–1.48 m. This may explain why sources quote anything from 1.37 m to 1.48 m: some include the mouthpiece and some don't.
- The bell blank's .460" tail and the .459–.462" bore are effectively one diameter. For modelling, use a cylinder of Ø 11.66 mm internal and about 12.5–13 mm outside (EST: typical brass tube wall of about 0.4–0.5 mm) for everything between the end of the leadpipe taper and the start of the bell taper.

### Gaps
- Overall dimensions were not found on any Bach or Yamaha spec page; Yamaha lists only key, bell, bore, weight class and finish. Published values for leadpipe length, main-slide width and bell-bow radius were not found. The table above is a photo estimate.
- A full measured bore profile for a Bach 180S37 or a Yamaha 8335 (BIAS / Edinburgh-style) was not found in open sources. A WVU dissertation with component measurements ("Selected Manufacturer's Professional Trumpet Component...") exists but returned 403 — [WVU research repository](https://researchrepository.wvu.edu/cgi/viewcontent.cgi?article=7457&context=etd).
- ofstandard.com's "leadpipe 16.75–18 in" (425–457 mm) conflicts with the photo estimate of about 330 mm. It probably counts the main-slide legs too. It is unsourced; do not use it.

## Q2. Modern B♭ trumpet: order of the air path through the valves, and the wrap

### Takeaway
On a standard Bach- or Yamaha-style trumpet the air path is:

mouthpiece → receiver → leadpipe (forward, upper level) → main tuning slide (U at the front, below the bell) → return tube (lower level, back toward the player) → **valve 3 first** → valve 2 → valve 1 → bell tail (lower level, back toward the player) → bell bow (the big U next to the mouthpiece receiver) → bell pipe (upper level, forward, on the far side of the valve block) → bell flare.

Valve 1 is the casing nearest the player and valve 3 the farthest.

### Cited Findings
- The main tuning slide "fits into the leadpipe at one end and into the tube leading to the third valve at the other" — [Hello Music Theory, Parts of the trumpet](https://hellomusictheory.com/learn/parts-of-the-trumpet/).
- Water keys are "most often ... located on the Main Tuning Slide and Third Valve Slide... because these are the first two bends in the tubing of the trumpet" — [Hello Music Theory](https://hellomusictheory.com/learn/parts-of-the-trumpet/).
- Forum: "The tuning slide puts the air into the third valve first". Repairers check alignment in the order valve 3, then 2, then 1 — [Trumpet Herald forum, "Valves not numbered?"](https://www.trumpetherald.com/forum/viewtopic.php?p=1027260). Informal source.
- Clark E. Acheson's patent US1724632 (filed 30 Nov 1927, granted 13 Aug 1929) says: "It has been the prior practice in constructing trumpets to pass the air to the third valve first, and then through the second and first." His invention instead wanted air to "pass ... directly from the mouthpiece into the first valve", with the bell pipe "on the opposite side of the valve assembly" — [Google Patents US1724632](https://patents.google.com/patent/US1724632A/en). Drawing: [US1724632 drawings page 1](https://patentimages.storage.googleapis.com/8f/f3/9a/5d8ace01a0b291/US1724632-drawings-page-1.png); [full PDF](https://patentimages.storage.googleapis.com/f9/8c/44/3eb4c15e83e198/US1724632.pdf).
- Yamaha: "The pistons in Yamaha trumpets are numbered in order of distance from the trumpeter ... with numerals 1, 2, and 3." The first slide is moved with the left thumb and the third slide with the left ring finger — [Yamaha Musical Instrument Guide, piston vs rotary](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism004.html); [Yamaha Guide, how the trumpet generates sound](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism002.html).
- "The First Valve Slide is fitted to the valve nearest the player". The third slide is "the longest valve slide", with a ring for the left little or ring finger — [Hello Music Theory](https://hellomusictheory.com/learn/parts-of-the-trumpet/).
- Patent layouts are not uniform. US1003931 routes air from the mouthpiece through valve casings 1 → 2 → 3. US676029 feeds valve 2 first, with the tuning slide between valves 1 and 3. These are historic alternatives, not modern practice — [US1003931](https://patents.google.com/patent/US1003931); [US676029](https://patents.google.com/patent/US676029).
- Yamaha's labelled parts photos of the YTR-8335 show:
  - the mouth pipe running from the receiver to a "Main slide" U at the front, below the bell;
  - the "First slide" bow pointing back toward the player, with the "First trigger" saddle;
  - the "Third slide" bow pointing forward toward the bell, with the "Third trigger" ring;
  - the "Second slide" short, under the middle valve;
  - the bell bow as the large U behind the valves, next to the mouthpiece receiver.

  Sources: [Yamaha parts photo p01_01](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p01_01.jpg); [Yamaha parts photo p04_01](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p04_01.jpg); [parts page](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/).

### Inferences
- **Wrap in plain steps, for a path spline.** Coordinates are from the Q1 table.
  1. Receiver (x 0) → leadpipe forward along y = 0, on the near/right side of the valve block, to x ≈ 331.
  2. Main-slide U at the front (outermost x ≈ 370): drop 54 mm in a near-vertical plane.
  3. Return backward along y ≈ −54 into **casing 3** (x ≈ 194, low on the casing).
  4. Through ports to casing 2 (x ≈ 170), then casing 1 (x ≈ 147). Valve loops branch off when pressed: slide 3 forward, slide 2 sideways, slide 1 backward.
  5. Exit casing 1 into the bell tail, backward along y ≈ −54 to the bell bow at x ≈ 5.
  6. The bow rises 67 mm to y ≈ +13.
  7. The bell pipe runs forward on the far/left side of the casings, at top-cap height, expanding into the flare. The rim is at x ≈ 481.

  Where the bell tail leaves casing 1 is inferred from the photos (the bow's lower leg runs straight to the valve-1 end of the block) and from Acheson's "third ... then through the second and first". I found no published modern statement of "exits valve 1 to the bell".
- **Handedness.** In the Yamaha and Wikipedia side photos (bell right, buttons up = the instrument's right side), the leadpipe, first and third slides, saddle, ring and second-slide crook all face the camera; the bell pipe is behind the top of the casings. This places the leadpipe and slides on the player's right and the bell pipe on the left. That fits the usual grip: right thumb under the leadpipe, right little finger in the finger hook on the leadpipe. No source states the side explicitly, so mirror only if a reference photo shows otherwise.
- The main slide and the bell bow are drawn as U-bends in roughly vertical planes, offset laterally from each other by about 30 mm: the main slide on the leadpipe side, the bell bow on the bell side.

### Gaps
- No current maker document (Bach, Yamaha or Schilke service drawing) states the port order 3 → 2 → 1 or the bell take-off at valve 1. The evidence is a 1929 patent's "prior practice", a forum post, a parts guide and photos. Some makers (e.g. Schilke and custom builders) use other orders.
- The exact port geometry inside the pistons (which knuckles connect which casings) was not found as a drawing for a Bach or a Yamaha.

## Q3. Modern B♭ trumpet: valve block, valve slides, braces, fittings

### Takeaway
The valve block has three casings about 18–19 mm outside diameter at about 23.5 mm centre-to-centre (EST). Each holds a piston of about 16.8 mm (Bach), with about 16 mm of stroke. The valve loops add about 160–181 mm (valve 1, whole tone), 70–88 mm (valve 2, semitone) and 270–280 mm (valve 3, minor third):
- the first slide bow points back toward the player and carries the thumb saddle or trigger;
- the third slide bow points forward toward the bell and carries the finger ring and a water key;
- the second slide is a short U sticking out sideways under the middle valve.

### Cited Findings
- Yamaha: "The first valve lengthens the trumpet's tube by 160 mm, the second by 70 mm, and the third by 270 mm" — [Yamaha Guide, mechanism002](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism002.html).
- HyperPhysics, for a 148 cm tube: "valve 1 would have to add 17.9cm, valve 2 8.6 cm, and valve 3 would need to add 27.8 cm". Valves 1 + 2 together add 26.5 cm, which is too short for a minor third — [HyperPhysics](https://hyperphysics.gsu.edu/hbase/music/trumpet.html).
- Each half step down needs about a 6% longer tube. Makers compromise slide lengths so that combinations are more in tune — [JMU Brass Pedagogy](https://sites.lib.jmu.edu/brasspedagogy/?p=2503).
- Bach B♭ trumpet piston: "finished diameter of 0.663 inches" (16.84 mm). The figure is given for a Bach one-valve bugle whose piston matches the B♭ trumpet's (Bach type E valve) — [Taps Bugler, Bach one-valve field tenor bugle](https://www.tapsbugler.com/bach-one-valve-field-tenor-bugle/).
- Valve stroke: Bach "pretty much standard at 5/8" (roughly between 15.5 and 16 mm)". This is a forum recollection — [Trumpet Herald, "Valve stroke length?"](https://www.trumpetherald.com/forum/viewtopic.php?p=1287876).
- Schilke: a forum poster cites a Schilke chart giving the valve casing bore as .463" for L-bore B♭ models — [Trumpet Herald, "bore-size"](https://www.trumpetherald.com/forum/viewtopic.php?t=94191).
- Slide hardware:
  - First slide: "Many trumpet models will have a U-shaped thumb rest, to allow the left thumb to move the slide outwards."
  - Third slide: moved by "a ring fitted to the slide ... little or ring finger of the left hand".
  - Leadpipe: has a "pinky ring" for the right little finger.
  - Source: [Hello Music Theory](https://hellomusictheory.com/learn/parts-of-the-trumpet/).
- Yamaha's parts photos label the "First trigger", "Third trigger", "Finger hook", "Water key" (on the main slide and third slide), "Valve casings", and the first, second, third and main slides — [Yamaha p01_01](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p01_01.jpg).
- Yamaha's exploded-parts photo shows every tube, crook, brace and knuckle laid out separately:
  - one-piece bell section with bow and tail;
  - leadpipe pieces;
  - main-slide crook;
  - valve slide crooks;
  - valve block with knuckles;
  - pistons and springs;
  - caps, saddle, ring and braces.

  Source: [Yamaha mechanism_main.jpg](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_main.jpg).
- Wikimedia Commons, Bb_trumpet_in_parts.jpg ("B♭ trumpet, disassembled"), used on Wikipedia's Trumpet page — [Commons file page](https://commons.wikimedia.org/wiki/File:Bb_trumpet_in_parts.jpg) (direct: https://upload.wikimedia.org/wikipedia/commons/3/34/Bb_trumpet_in_parts.jpg).

### Inferences
- **Equal-tempered added lengths** for L0 = 1480 mm, using ΔL = L0·(2^(n/12) − 1):

  | Valve(s) | Interval | Added length (mm) |
  |---|---|---|
  | 2 | semitone | 88.0 |
  | 1 | whole tone | 181.2 |
  | 3 | minor third | 280.0 |
  | 2 + 3 | 4 semitones (needs) | 384.7 |
  | 1 + 3 | 5 semitones (needs) | 495.6 |
  | 1 + 2 + 3 | 6 semitones (needs) | 613.0 |

  For a model, take the **visible slide loop ≈ added length − the extra piston passage (EST about 20–30 mm per valve)**. Yamaha's 160 / 70 / 270 mm match the visible loops measured in the photo (Q1 table): about 150 mm, short, and about 270–280 mm.
- **EST slide geometry** (photo, ±20%):

  | Slide | Leg length | Leg spacing (centre to centre) | Bow position |
  |---|---|---|---|
  | First | ≈ 62 mm | ≈ 15 mm | ≈ 80 mm behind casing 1 |
  | Third | ≈ 130 mm | ≈ 10–15 mm (foreshortened) | ≈ 140 mm ahead of casing 3 |
  | Second | ≈ 25–35 mm | — | sideways, toward the instrument's right, angled slightly down, under casings 1–2 |
  | Main tuning | upper leg short; lower return leg ≈ 175 mm back to casing 3 | ≈ 52–54 mm | bend radius ≈ 27 mm |

  Both the first and third slides sit 46–62 mm and 37–48 mm below the leadpipe axis respectively, i.e. in the lower tier. The second slide's whole loop must be about 70–88 mm including its passage.
- **EST valve block** (photo):
  - casings ≈ Ø 18.4 mm outside, centres 23.5 mm apart;
  - casing body ≈ 80 mm, plus top and bottom caps, ≈ 111 mm overall;
  - finger buttons ≈ Ø 15.5 mm, sitting ≈ 19 mm above the top caps at rest;
  - stroke ≈ 16 mm (forum).

  The leadpipe crosses the casings about 22 mm below the top caps. The lower tier of tubes (bell tail, main-slide return, slide legs) is about 37–62 mm below the leadpipe, attached to the casings through short "knuckle" tubes.
- **Braces (EST, from the photos):**
  - a flat or diagonal brace from bell pipe to leadpipe between the bell bow and valve 1 (x ≈ 52–99 mm);
  - a finger hook rising from the leadpipe just ahead of valve 3;
  - a vertical rod brace at x ≈ 330 mm linking the bell pipe to the main slide's lower leg;
  - a small flat brace near x ≈ 300–340 mm between the bell pipe and the main-slide region.
- If cutaway views are not used, the port geometry only matters for which casing each tube enters, and at what height. Main-slide return and bell tail enter low; the slides enter at mid and low levels.

### Gaps
- No published centre-to-centre spacing or casing diameter was found for Bach or Yamaha valve blocks (forum: "manufacturers generally set valve bore centers around the largest planned port diameter").
- No measured lengths of individual slide legs were found from a maker. Yamaha's 160 / 70 / 270 mm figures are round numbers from an educational page, and it is unclear whether they include the piston passages.

## Q4. Natural (baroque) trumpet: dimensions, wrap, ball, garland, block, cord, vent holes

### Takeaway
Measured Nuremberg trumpets of about 1666–1795 have:
- tube 2.02–2.39 m: 2.08–2.24 m in D, 2.02 m in E♭, 2.39 m in C;
- overall length ("height") 606–755 mm;
- bell 102–113 mm;
- bore 10.6–11.9 mm at the mouthpipe, narrowing to 10.0–10.8 mm.

The tube is folded once into a long flat loop of three parallel "yards" joined by two "bows":

receiver → first yard → first bow (at the bell end) → second yard → second bow (at the mouthpiece end) → bell yard → ball → bell → garland.

The first yard and the bell yard are held apart by a wooden block bound with cord. Vent holes are a 20th-century addition on reproductions.

### Cited Findings
**Tube sequence and fittings**
- "Receiver, first yard, first bow, second yard, second bow, bellpipe, ball, bell, garland, bezel". Sections are joined by ferrules; "a wood block separates the bellpipe and first yard", with a cord binding over it — [Wikipedia, Natural trumpet](https://en.wikipedia.org/wiki/Natural_trumpet).

**Measured specimens, National Music Museum (Vermillion, SD)**

| Maker, date, key | Height (mm) | Tube length (mm) | Bore, initial / min (mm) | Bell (mm) | Source |
|---|---|---|---|---|---|
| Johann Wilhelm Haas, c. 1690–1705, D | 686 (restored) | 2079 (restored) | 11.6 / 10.8 | 108 | [NMM 7180](https://emuseum.nmmusd.org/objects/7180/natural-trumpet-d) |
| Haas, c. 1710–1720, D | — | 2076 | — | 111 | [NMM 7436](https://emuseum.nmmusd.org/objects/7436/natural-trumpet-d) |
| J. L. Ehe III (attrib.), D | 738 | 2207 | 11.9 / 10.8 | 106 | NMM eMuseum |
| J. L. Ehe II, D | 747 | 2236 | 11.9 / 10.5 | 111 | NMM eMuseum |
| Wolf Magnus Ehe I, c. 1720, E♭ | 670 | 2019 | 11.7 / 10.6 | 108 | NMM eMuseum |
| Cornelius Steinmetz, c. 1750, D | 749 | 2242 | 10.6 / 10.0 | 109 | NMM eMuseum |
| Christian Wittmann, c. 1795, C | 755 | 2386 | 11.5 / 10.7 | 108 | NMM eMuseum |
| Paul Hainlein, 1666, D | 606 | 2077 | — | 102 | NMM eMuseum |

- The Wolf Magnus Ehe I garland is engraved "MACHT = WOLF = MAGNUS = EHE / IN - NURNB". The Hainlein was assembled from the remains of three instruments.
- The NMM figures were read from search-engine extracts of the NMM records. The site returned 403 to direct fetches, so the record ID for the Ehe, Steinmetz, Wittmann and Hainlein rows was not confirmed. Candidate record URLs: [9125](https://emuseum.nmmusd.org/objects/9125/natural-trumpet-d), [9212](https://emuseum.nmmusd.org/objects/9212/natural-trumpet-d), [7624](https://emuseum.nmmusd.org/objects/7624/natural-trumpet-d), [10638](https://emuseum.nmmusd.org/objects/10638/natural-trumpet-d), [13884 (C)](https://emuseum.nmmusd.org/objects/13884/natural-trumpet-c), [14192 (E♭)](https://emuseum.nmmusd.org/objects/14192/natural-trumpet-eflat).

**Metropolitan Museum** (via the Met Open Access API)
- Johann Wilhelm Haas, Nürnberg, late 17th c., brass (89.4.2375): "Depth (Without crook or mouthpiece): 25 11/16 in. (65.3 cm)"; "Diameter (Of bell): 4 7/16 in. (11.3 cm)". Image: [DP220760.jpg](https://images.metmuseum.org/CRDImages/mi/original/DP220760.jpg) — [Met 503971](https://www.metmuseum.org/art/collection/search/503971).
- Johann Wilhelm Haas, Nürnberg, ca. 1700, **silver** (54.32.1): 70.8 × 12.7 × 11.7 cm. The image shows the cord binding with tassels and the cord-wrapped block between bellpipe and first yard: [DP341872.jpg](https://images.metmuseum.org/CRDImages/mi/original/DP341872.jpg) — [Met 503968](https://www.metmuseum.org/art/collection/search/503968).
- Andreas Naeplaesnigg, Jettingen, 1790, natural trumpet in D (89.4.1097): "Height (Perpendicular to bell): 26 7/16 in. (67.2 cm)"; bell 11.7 cm. Image: [DP220756.jpg](https://images.metmuseum.org/CRDImages/mi/original/DP220756.jpg) — [Met 501675](https://www.metmuseum.org/art/collection/search/501675).
- Anton Kerner, Vienna, 1765 (54.32.2a-c): 15.2 × 74.3 × 11.1 cm — [Met 503969](https://www.metmuseum.org/art/collection/search/503969).

**Vent holes (not original)**
- Wikipedia: the instrument "was originally a holeless instrument". Otto Steinkopf is credited with finding holes on "a few museum originals". Modern replicas usually have nodal vent holes, "located at the top of the second yard, and possibly on the second bow". The article also has an unsourced line dating vent holes to 1950, which is internally inconsistent — [Wikipedia, Natural trumpet](https://en.wikipedia.org/wiki/Natural_trumpet).
- Finke/Steinkopf vented instrument (early 1960s): three holes, two in front and one behind. Wikipedia's Baroque trumpet article adds that British players prefer three- or four-hole instruments — [Wikipedia, Baroque trumpet](https://en.wikipedia.org/wiki/Baroque_trumpet); [NMM 10428, vented baroque trumpet (Finke)](https://emuseum.nmmusd.org/objects/10428/vented-baroque-trumpet-d-c).
- "Modell Tarr" (1967 copy; vented version 1970 by Meinl & Lauber): four holes, with "only one of the four holes ... in use at any given time" and the others closed with rubber stoppers. This came from a search extract of the Basel Historisches Museum e-guide — [HMB Basel e-guide, clarine trumpet in E-flat](https://www.hmb.ch/en/museums/eguides/a/e/clarine-trumpet-in-e-flat-1/).
- Acoustics papers: "Acoustical behavior of 'baroque' trumpets with vent holes" (JASA, doi 10.1121/10.0026976) and "Acoustics and the vented trumpet" (Edinburgh) — [Edinburgh Research Explorer](https://www.research.ed.ac.uk/en/publications/acoustical-behavior-of-baroque-trumpets-with-vent-holes/); [Edinburgh, Acoustics and the vented trumpet](https://www.research.ed.ac.uk/en/publications/acoustics-and-the-vented-trumpet/).
- Makers: Anton Schnitzer of Nuremberg (surviving examples from the 1580s); the Hainlein, Haas and Ehe families of Nuremberg; William Bull of London — [Wikipedia, Natural trumpet](https://en.wikipedia.org/wiki/Natural_trumpet).
- A London E♭ attributed to John Nichols has a "massive ball" that holds the oblique first yard, a feature of the English tradition — NMM, via search extract.

### Inferences
- **EST build numbers for a Haas-type D trumpet** (a' ≈ 415 Hz):
  - tube 2.08–2.24 m; overall length 680–750 mm (receiver to rim, without mouthpiece);
  - bell Ø 108–111 mm; bore 11.6 mm at the receiver, narrowing to about 10.8 mm in the yards;
  - three yards about 600–680 mm long each, plus two 180° bows.

  Check: 3 × 650 mm + 2 bows of about 80 mm ≈ 2.11 m, plus bell flare.
- **EST from the Met's Naeplaesnigg photo DP220756** (a three-quarter view, so expect ±15%; the 11.7 cm bell is about 118 px, ≈ 1 mm/px):
  - ball (boss) about Ø 5 cm, centred about 31 cm from the bell rim and about 38 cm from the second bow's apex;
  - bows ≈ 5–6 cm across between the outer yards, i.e. centreline radius ≈ 2.5–3 cm;
  - the first bow sits beside the bell flare, near the rim end;
  - the mouthpiece and receiver stick out ≈ 10 cm beyond the second bow (≈ 6–7 cm without the mouthpiece);
  - ferrules are short decorated sleeves at each joint and on both ends of each bow.
- **EST stacking.** The first yard and the bell yard are bound tightly together over the wooden block; the gap is about one tube diameter, ≈ 1–2 cm. The second yard is the separate outer tube. All three lie roughly in one plane, so the instrument is a flat loop about 12–13 cm wide at the bell. The Met's silver Haas measures 12.7 × 11.7 cm in cross-section.
- Garland: a wide decorated band on the outside of the bell rim, carrying the maker's engraving. On Ehe instruments the maker's name is engraved on the garland.

### Gaps
- No published ball diameter, yard spacing, bow radius or block dimensions were found. The values above are photo estimates.
- No full bore profile for the bell flare was found.
- MIMEd (Edinburgh), the Bate Collection and the Germanisches Nationalmuseum were not fetched within the time available. The NMM pages could not be opened directly (403).

## Q5. Diagrams, images, patents and papers to model from

### Takeaway
The best wrap references are three images:
- Yamaha's labelled side photos and its exploded-parts photo (every tube and crook separately);
- the Wikipedia/Commons YTR-8335LA side photo (good for photo-scaling);
- the Met's natural-trumpet photos (DP220756 standing, DP341872 with cord and block).

For valves, use the Commons Périnet bypass diagram and Acheson's 1929 patent drawing.

### Cited Findings
**Modern trumpet layout**
- Yamaha's labelled parts photos: [mechanism_p01_01.jpg](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p01_01.jpg) (gold) and [mechanism_p04_01.jpg](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_p04_01.jpg) (silver). Both are side views with labels for mouth pipe, first/second/third pistons and slides, first and third triggers, finger hook, water key, main slide and bell.
- Yamaha exploded parts: [mechanism_main.jpg](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/mechanism_main.jpg).
- Yamaha guide pages: [parts](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/), [sound and valve lengths](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism002.html), [piston vs rotary](https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism004.html). The site also has "Manufacturing the valve casings / pistons / mouth pipe" pages in the same guide.
- Wikipedia infobox photo, used for the Q1 photo-scaling: [Yamaha_Trumpet_YTR-8335LA_crop.jpg](https://upload.wikimedia.org/wikipedia/commons/1/12/Yamaha_Trumpet_YTR-8335LA_crop.jpg) — [Wikipedia, Trumpet](https://en.wikipedia.org/wiki/Trumpet).
- [Bb_trumpet_in_parts.jpg](https://commons.wikimedia.org/wiki/File:Bb_trumpet_in_parts.jpg) (disassembled) — [Wikipedia, Trumpet](https://en.wikipedia.org/wiki/Trumpet).

**Valves (piston diagrams and history)**
- [Trumpet_valve_bypass.svg](https://commons.wikimedia.org/wiki/File:Trumpet_valve_bypass.svg), captioned "Périnet valve; when depressed, the airway is diverted through an extra loop of tubing" (author WarX) — [Wikipedia, Brass instrument valve](https://en.wikipedia.org/wiki/Brass_instrument_valve).
- The same page's photo of piston valves: [Brass-instrument-keys-2759.jpg](https://commons.wikimedia.org/wiki/File:Brass-instrument-keys-2759.jpg); also [Trumpet_mouthpiece_scheme.svg](https://commons.wikimedia.org/wiki/File:Trumpet_mouthpiece_scheme.svg) — [Wikipedia, Brass instrument valve](https://en.wikipedia.org/wiki/Brass_instrument_valve).
- Stölzel valve:
  - first applied to the horn by Heinrich Stölzel in 1814;
  - air "enters through the bottom of the casing, rises through the hollow bottom end of the piston", goes into the loop, then through an oblique port, and leaves through the bottom;
  - its 90° turns caused back-pressure.

  Source: [Wikipedia, Brass instrument valve](https://en.wikipedia.org/wiki/Brass_instrument_valve).
- "In 1818, Friedrich Blühmel and Heinrich Stölzel registered a patent for their two-valve chromatic horn." Sattler extended the design to three valves in 1819 — [Wikipedia, Friedrich Blühmel](https://en.wikipedia.org/wiki/Friedrich_Bl%C3%BChmel).
- Vienna (double-piston) valve: first reported in 1821 on a Sattler trumpet; patented in 1823 by Riedl and Kail — [Wikipedia, Brass instrument valve](https://en.wikipedia.org/wiki/Brass_instrument_valve).
- Berliner Pumpe: Wieprecht's patent application, 1833 — same source.
- Périnet valve: "patented in 1839". Air is "diverted obliquely through ports in the valve stock"; the cylindrical stock moves inside a larger cylindrical casing — same source. Many secondary sources give 1838; the 1838/1839 difference is likely filing vs grant, but this is unverified.
- Patent drawing showing a piston-valve trumpet layout and the air order: [US1724632 drawings](https://patentimages.storage.googleapis.com/8f/f3/9a/5d8ace01a0b291/US1724632-drawings-page-1.png) — [Google Patents US1724632](https://patents.google.com/patent/US1724632A/en).

**Natural trumpet images**
- Met DP220756 (Naeplaesnigg 1790, standing, shows ball, bows and ferrules): [image](https://images.metmuseum.org/CRDImages/mi/original/DP220756.jpg) — [Met 501675](https://www.metmuseum.org/art/collection/search/501675).
- Met DP220760 (Haas, brass): [image](https://images.metmuseum.org/CRDImages/mi/original/DP220760.jpg) — [Met 503971](https://www.metmuseum.org/art/collection/search/503971).
- Met DP341872 (Haas, silver, with cord, tassels and wrapped block): [image](https://images.metmuseum.org/CRDImages/mi/original/DP341872.jpg) — [Met 503968](https://www.metmuseum.org/art/collection/search/503968).
- Wikipedia's natural-trumpet image: Natural_Trumpet_in_D_MET_DP-12679-012.jpg ("Natural trumpet in D, Germany 1790") — [Wikipedia, Natural trumpet](https://en.wikipedia.org/wiki/Natural_trumpet); [Commons file page](https://commons.wikimedia.org/wiki/File:Natural_Trumpet_in_D_MET_DP-12679-012.jpg).

**Measurement papers**
- Resch et al., 3-D trumpet with measured shank and leadpipe geometry — [arXiv:1611.01025](https://arxiv.org/pdf/1611.01025).
- Measured bell profiles of trumpet, cornet and flugelhorn ("Figure 2. Measured bell profiles") — [Acoustics 2012 p60](https://www.acoustics.asn.au/conference_proceedings/AAS2012/papers/p60.pdf).

### Inferences
- Direct upload.wikimedia.org paths follow the MD5 rule (/x/xy/Name): Trumpet_valve_bypass.svg → https://upload.wikimedia.org/wikipedia/commons/f/fa/Trumpet_valve_bypass.svg; Bb_trumpet_in_parts.jpg → …/3/34/…; Natural_Trumpet_in_D_MET_DP-12679-012.jpg → …/9/92/…; Brass-instrument-keys-2759.jpg → …/8/85/…. Only the YTR-8335LA image was confirmed to load (HTTP 200). The others returned 429 (rate-limited) during this session, so use the Commons file pages if a direct link fails.
- Met image URLs DP220756, DP220760 and DP341872 were confirmed to load (HTTP 200).

### Gaps
- No original Périnet (1838/39) or Stölzel/Blühmel (1818) patent drawings were found online; French and Prussian patents of that period are not on Google Patents.
- No clean labelled SVG of a whole trumpet was found on Commons (searched: "SVG musical instrument schemes", "Category:SVG diagrams of musical instruments").
- No maker CAD or technical drawing with dimensions was found for any modern B♭ trumpet.
