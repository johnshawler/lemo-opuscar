"""Mix and master. Run from the library root:  .venv/bin/python films/trombone/audio/mix.py
Voice (compressed, ~10 dB over the music by RMS) + score (ducked under the voice, carved in 300 Hz–4 kHz) + foley + the trombone
notes + room tone → mastered to −14 LUFS integrated, true peak ≤ −1.8 dBTP, 48 kHz stereo → films/trombone/audio/mix.wav"""
import json, os, re, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt, sosfiltfilt, lfilter
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__)); FILM = os.path.dirname(HERE)
sys.path.insert(0, os.path.dirname(os.path.dirname(FILM))); sys.path.insert(0, HERE)
from core.audio.sfx import SR, add, brown, lp, hp, compress
from core.audio import sampler as S
from score import score, SCORE_INSTRUMENTS
from foley import foley, BRASS

S.seed(5)
EV = json.load(open(os.path.join(FILM, 'events.json')))
DUR = EV['dur'] + .0
N = int(DUR * SR)

# ── voice: line starts from timeline.js, WAVs from voice/
tl = open(os.path.join(FILM, 'timeline.js')).read()
VO = [(m.group(1), float(m.group(2))) for m in re.finditer(r"\{ id: '(v\d+)', t: ([\d.]+) \}", tl)]
voice = np.zeros(N, np.float32); vmask = np.zeros(N, np.float32)
for vid, t in VO:
    x, sr = sf.read(os.path.join(FILM, 'voice', vid + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR, 'HQ')
    s = int(t * SR); e = min(N, s + len(x)); voice[s:e] += x[:e - s]; vmask[s:e] = 1
voice = hp(voice, 80).astype(np.float32)
voice = compress(voice / (np.abs(voice).max() + 1e-9) * .9, thr=.22, ratio=3.0, att=.003, rel=.09).astype(np.float32)
voice = compress(voice, thr=.45, ratio=8, att=.0008, rel=.05).astype(np.float32)          # catch the peaks

def rms(x, m=None):
    x = x if m is None else x[m > .5]
    return float(np.sqrt(np.mean(np.square(x)))) if len(x) else 0.0

# ── score, foley, brass
music = S.render(score(), dur=DUR, master=False)
# the jazz age's brushes (bars 28–32), quiet in the silence before the glissando
from foley import brushes
sil = [(e['t'], e['t1']) for e in EV['ev'] if e['type'] == 'silence' and e['t'] > 60]
music += brushes(68.75, 78.75, .625, gaps=sil, dur=DUR)[:len(music)] * np.abs(music).max() * .9
music = S.room(music, size=.42, mix=.20)
F, B, Z = foley(EV['ev'], DUR)
F = S.room(F, size=.25, mix=.10)
B = S.room(B, size=.45, mix=.22)
room = np.stack([lp(brown(DUR), 500), lp(brown(DUR), 500)], 1)[:N].astype(np.float32)

# ── ducking: the music gives way under the voice (and a little under the key foley), more in 300 Hz–4 kHz
def smooth_env(m, att=.12, rel=.45):
    out = np.zeros_like(m); a, r = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR)); e = 0.0
    # vectorised enough for 94 s: run on a 1 kHz control rate then upsample
    step = SR // 1000; mm = m[::step]; o = np.zeros_like(mm)
    a, r = np.exp(-1 / (att * 1000)), np.exp(-1 / (rel * 1000))
    for i, v in enumerate(mm): e = (a * e + (1 - a) * v) if v > e else (r * e + (1 - r) * v); o[i] = e
    return np.interp(np.arange(len(m)), np.arange(len(o)) * step, o).astype(np.float32)

vd = smooth_env(vmask)
g_all = 10 ** (-5.0 * vd / 20); g_band = 10 ** (-5.0 * vd / 20)                  # −5 dB overall, −10 dB in the voice band
band = sosfiltfilt(butter(2, [300, 4000], 'band', fs=SR, output='sos'), music, axis=0).astype(np.float32)
music_d = (music - band) * g_all[:, None] + band * (g_all * g_band)[:, None]
# real silences before the slide's first move and before the glissando: the music (with its reverb tails) is gated shut
gate = np.ones(N, np.float32); tt = np.arange(N) / SR
for e in EV['ev']:
    if e['type'] == 'silence':
        t0, t1 = e['t'], e['t1']
        gate *= 1 - np.clip((tt - (t0 - .18)) / .18, 0, 1) * (tt < t1)
music_d *= gate[:, None]
# the lip buzz: present on its own, well under the narration
Z_d = Z * (10 ** (-18 / 20) * 10 ** (-6.0 * vd / 20))[:, None]
# the brass notes are the film's subject: duck them less
bd = 10 ** (-3.0 * vd / 20); B_d = B * bd[:, None]

# ── balance by RMS: voice ~10 dB over the music where the voice speaks
voice_rms = rms(voice, vmask)
mus_rms_v = rms(music_d.mean(1), vmask)
k_mus = (voice_rms / 10 ** (10 / 20)) / max(mus_rms_v, 1e-9)
music_d *= k_mus
print(f'voice rms {20*np.log10(voice_rms):.1f} dBFS; music under voice {20*np.log10(rms(music_d.mean(1), vmask)):.1f} dBFS '
      f'(gap {20*np.log10(voice_rms/rms(music_d.mean(1), vmask)):.1f} dB); music gain {20*np.log10(k_mus):+.1f} dB')

FOLEY_GAIN, BRASS_GAIN, ROOM_GAIN = .62, 1.5, 10 ** (-47 / 20)
mix = np.stack([voice, voice], 1) + music_d + F * FOLEY_GAIN + Z_d + B_d * BRASS_GAIN + room * ROOM_GAIN
mix = mix.astype(np.float32)

# ── master: BS.1770-4 integrated loudness → −14 LUFS; true peak (4× oversampled) ≤ −1.8 dBTP
def k_weight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]
    b2, a2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)

def lufs(x):
    y = k_weight(x.astype(np.float64)); blk, hop = int(.4 * SR), int(.1 * SR)
    z = np.array([np.sum(np.mean(y[i:i + blk] ** 2, axis=0)) for i in range(0, len(y) - blk, hop)])
    l = -.691 + 10 * np.log10(z + 1e-12)
    g1 = z[l > -70]; lr = -.691 + 10 * np.log10(g1.mean()) - 10
    g2 = z[(l > -70) & (l > lr)]
    return -.691 + 10 * np.log10(g2.mean())

def true_peak(x):
    up = soxr.resample(x.astype(np.float32), SR, SR * 4, 'HQ'); return float(np.abs(up).max())

def limiter(x, ceil, look=.004, rel=.06):
    n = int(look * SR)
    up = np.abs(soxr.resample(x, SR, SR * 4, 'HQ')).max(1)
    pk = up.reshape(-1, 4).max(1) if len(up) % 4 == 0 else np.pad(up, (0, 4 - len(up) % 4)).reshape(-1, 4).max(1)
    pk = pk[:len(x)]; pk = np.pad(pk, (0, len(x) - len(pk)))
    m = maximum_filter1d(pk, size=2 * n + 1)
    g = np.minimum(1, ceil / np.maximum(m, 1e-9))
    g = np.minimum(g, uniform_filter1d(g, size=n)); g = uniform_filter1d(g, size=n)
    return (x * g[:, None]).astype(np.float32)

target, ceil = -14.0, 10 ** (-1.8 / 20)
for it in range(4):
    L = lufs(mix); mix = (mix * 10 ** ((target - L) / 20)).astype(np.float32)
    mix = limiter(mix, ceil)
L, TP = lufs(mix), 20 * np.log10(true_peak(mix))
print(f'master: {L:.2f} LUFS integrated, true peak {TP:.2f} dBTP')

os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'mix.wav'), mix, SR, subtype='PCM_24')
for name, x in [("voice", np.stack([voice, voice], 1)), ('music', music_d), ('foley', F * FOLEY_GAIN + Z_d), ('brass', B_d * BRASS_GAIN)]:
    sf.write(os.path.join(HERE, 'stems', name + '.wav'), np.clip(x, -1, 1).astype(np.float32), SR, subtype='PCM_16')

# band energy check (TECHNIQUE.md §5): 20–120 Hz should sit ~3 dB under the rest
def band_db(x, lo, hi):
    y = sosfilt(butter(4, [lo, hi], 'band', fs=SR, output='sos'), x.mean(1)); return 10 * np.log10(np.mean(y ** 2) + 1e-12)
lo_db, mid_db = band_db(mix, 20, 120), band_db(mix, 120, 8000)
print(f'low band 20–120 Hz {lo_db - mid_db:+.1f} dB relative to 120 Hz–8 kHz')
print('instruments:', ', '.join(SCORE_INSTRUMENTS + BRASS))
