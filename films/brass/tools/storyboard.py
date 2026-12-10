"""Storyboard sheet: key frames with shot number, framing, duration and line under each.
python3 films/brass/tools/storyboard.py <frames dir> <out.jpg>      (frames: t_<time>.jpg from core/render/still.mjs)"""
import sys, os, textwrap
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FONTS = os.path.join(HERE, '..', 'fonts')
src, out = sys.argv[1], sys.argv[2]
SHOTS = [
    ('2.5',   'SHOT 1 · 0:00 · 7.5 s',        'Wide profile, locked. A straight tube; it then folds into a natural trumpet.', '“This is a trumpet from the year seventeen hundred.”'),
    ('15',    'SHOT 3 · 0:12.5 · 5 s',        'Push-in to the mouthpiece, wedge cut. Lips buzz, slowed and stated.', '“The sound starts at the lips. They buzz in the mouthpiece, hundreds of times a second.”'),
    ('33.5',  'SHOT 5 · 0:25 · 12.5 s',       'Locked elevation. The tube unrolled and cut lengthwise; one harmonic a bar.', '“Tighten the lips, and the note jumps up a ladder. But down low, the rungs are far apart.”'),
    ('55',    'SHOT 7 · 0:42.5 · 15 s',       'Full side view. The sackbut’s slide through seven positions; the rungs fill.', '“The oldest answer is a slide. Pull it out, the tube grows, and every note sinks.”'),
    ('64.5',  'SHOT 8 · 0:57.5 · 12.5 s',     'Three-quarter, slow orbit. One crook lifts out, a longer one lands; the ladder shifts.', '“Horn players carried spare coils called crooks, and swapped one in for each new key.”'),
    ('84',    'SHOTS 9–10 · 1:10 · 22.5 s',   'Serpent, then a two-shot with the ophicleide. The dye stops at the first open hole.', '“But a note that leaves through a hole never reaches the bell, and the tone turns uneven from note to note.”'),
    ('102.6', 'SHOT 12 · 1:37.5 · 12.5 s · THE PEAK', 'Crane into a wedge cut on the second valve, slow motion. The air detours through the loop.', '“Press it, and the air takes a detour through an extra loop.”'),
    ('158.5', 'SHOT 16 · 2:22.5 · 20 s · SIGNATURE', 'Locked elevation. The four modern tubes unrolled to scale.', '“Double the tube, and every note drops an octave.”'),
    ('176',   'SHOT 17 · 2:42.5 · 17.5 s',    'Rising pull-out. The family rolled back up, each ancestor behind its descendant. Title block.', '“A buzz, a tube, and a way to change its length. That is the whole brass family.”'),
]
COLS, W, H, PAD, CAP = 3, 960, 540, 28, 178
def font(name, size, wght=None):
    f = ImageFont.truetype(os.path.join(FONTS, name), size)
    if wght:                                                   # Inter is a variable font: set the weight, leave the other axes at their defaults
        axes = f.get_variation_axes()
        f.set_variation_by_axes([wght if (ax.get('name') in ('Weight', b'Weight') or ax.get('minimum') == 100) else ax['default'] for ax in axes])
    return f
mono, body, line = font('IBMPlexMono-Medium.ttf', 19), font('Inter-VF.ttf', 22, 450), font('Inter-VF.ttf', 24, 600)
rows = (len(SHOTS) + COLS - 1) // COLS
S = Image.new('RGB', (COLS * W + (COLS + 1) * PAD, rows * (H + CAP) + (rows + 1) * PAD), '#F3F0EA'); d = ImageDraw.Draw(S)
def wrap(text, f, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]
for k, (t, head, framing, said) in enumerate(SHOTS):
    x, y = PAD + (k % COLS) * (W + PAD), PAD + (k // COLS) * (H + CAP + PAD)
    im = Image.open(os.path.join(src, f't_{t}.jpg')).convert('RGB').resize((W, H), Image.LANCZOS)
    S.paste(im, (x, y)); d.rectangle([x, y, x + W - 1, y + H - 1], outline='#B9B3A8')
    yy = y + H + 16; d.text((x, yy), head, font=mono, fill='#25282D'); yy += 32
    for ln in wrap(framing, body, W): d.text((x, yy), ln, font=body, fill='#6F6A62'); yy += 29
    yy += 4
    for ln in wrap(said, line, W): d.text((x, yy), ln, font=line, fill='#25282D'); yy += 31
S.save(out, quality=90); print(out, S.size)
