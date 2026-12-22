"""Music for the Tokens launch film, synthesised here so it is ours to publish:
no samples, no licence. Slow (72 bpm), one soft note a beat over a warm pad, a
high note and a breath of air on every cut, and a note on the click that copies
a swatch. The chords change on the film's cuts (src/films/TokensLaunch.tsx).
Standard library only.  python3 capture/tokens-music.py
Writes public/audio/tokens-bgm.wav (48 kHz stereo).
"""
import math, os, random, struct, wave
from array import array

SR = 48000
FPS = 60
OVERLAP = 12
LAG = 0.1                        # a cut's crossfade is centred 6 frames after it
LENS = [200, 210, 230, 260, 250, 190, 260, 300, 200, 250]   # scene lengths, as in the film
BEAT = 60 / 72
starts_f = [0]
for n in LENS[1:]:
    starts_f.append(starts_f[-1] + LENS[len(starts_f) - 1] - OVERLAP)
TOTAL = starts_f[-1] + LENS[-1]
CLICK = starts_f[2] + 108        # film frame the swatch is copied
DUR = TOTAL / FPS
N = int(DUR * SR)
random.seed(11)

hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
# One chord per scene: (bass note, voicing). A minor, open.
Am9 = (33, [57, 60, 64, 67])
Fmaj9 = (29, [57, 60, 64, 67])
Cmaj9 = (36, [59, 62, 64, 67])
Gsus = (31, [62, 64, 67, 69])
Dm9 = (38, [60, 64, 65, 69])
CHORDS = [Am9, Fmaj9, Cmaj9, Gsus, Am9, Fmaj9, Dm9, Gsus, Cmaj9, Am9]

def buf():
    return array("d", bytes(8 * N))

L, R = buf(), buf()              # dry
SL, SR_ = buf(), buf()           # sent to the room

def add(i, v, pan, send):
    l, r = v * math.cos(pan * math.pi / 2), v * math.sin(pan * math.pi / 2)
    L[i] += l; R[i] += r
    if send:
        SL[i] += l * send; SR_[i] += r * send

def pad(t0, t1, note, gain, pan):
    """Two slightly detuned voices with a few soft harmonics, slow in and out."""
    att, rel = 0.9, 1.4
    a, b = int(t0 * SR), min(N, int((t1 + rel) * SR))
    f = hz(note)
    w1, w2 = 2 * math.pi * f * 0.9975 / SR, 2 * math.pi * f * 1.0025 / SR
    p1, p2 = random.random() * 6.28, random.random() * 6.28
    sin = math.sin
    for i in range(a, b):
        t = i / SR
        env = min(1.0, (t - t0) / att) if t < t1 else max(0.0, 1 - (t - t1) / rel)
        env = env * env * (3 - 2 * env)
        x1, x2 = w1 * i + p1, w2 * i + p2
        v = sin(x1) + sin(x2) + 0.22 * sin(2 * x1) + 0.08 * sin(3 * x2)
        add(i, v * env * gain, pan, 0.5)

def pluck(t, note, gain, pan, decay=0.32, send=0.55):
    """A soft mallet: a sine with a short FM bite."""
    a, b = int(t * SR), min(N, int((t + decay * 5) * SR))
    w = 2 * math.pi * hz(note) / SR
    for i in range(a, b):
        s = (i - a) / SR
        env = min(1.0, s / 0.004) * math.exp(-s / decay)
        k = w * (i - a)
        v = math.sin(k + 1.4 * math.exp(-s / 0.05) * math.sin(2 * k))
        add(i, v * env * gain, pan, send)

def bass(t0, t1, note, gain):
    a, b = int(t0 * SR), min(N, int(t1 * SR))
    w = 2 * math.pi * hz(note) / SR
    for i in range(a, b):
        s, left = (i - a) / SR, (b - i) / SR
        env = min(1.0, s / 0.02) * min(1.0, left / 0.08) * (0.7 + 0.3 * math.exp(-s / 0.5))
        add(i, (math.sin(w * i) + 0.12 * math.sin(2 * w * i)) * env * gain, 0.5, 0)

def kick(t, gain):
    a, b = int(t * SR), min(N, int((t + 0.28) * SR))
    ph = 0.0
    for i in range(a, b):
        s = (i - a) / SR
        ph += 2 * math.pi * (46 + 60 * math.exp(-s / 0.03)) / SR
        add(i, math.sin(ph) * min(1.0, s / 0.003) * math.exp(-s / 0.09) * gain, 0.5, 0)

def swell(t, gain):
    """A breath of filtered noise rising into a cut."""
    a, b = int((t - 0.7) * SR), int(t * SR)
    low = 0.0
    for i in range(max(0, a), min(N, int((t + 0.25) * SR))):
        k = (i - a) / (b - a)
        env = k ** 3 if i < b else math.exp(-(i - b) / SR / 0.07)
        low += (random.uniform(-1, 1) - low) * (0.04 + 0.12 * min(1, k))
        add(i, low * env * gain, 0.5, 0.5)


starts = [f / FPS + (LAG if f else 0) for f in starts_f]
ends = starts[1:] + [DUR - 1.4]
ARP = [0, 2, 1, 3, 2, 1, 3, 2]

for n, (t0, t1, (root, notes)) in enumerate(zip(starts, ends, CHORDS)):
    last = n == len(starts) - 1
    for j, note in enumerate(notes):
        pad(t0, t1, note, 0.030, 0.25 + 0.17 * j)
    pad(t0, t1, root + 12, 0.026, 0.5)
    beats = int((t1 - t0) / BEAT)

    # A single high note and a breath mark each cut
    if n:
        swell(t0, 0.05)
        pluck(t0, notes[-1] + 12, 0.095, 0.5, decay=0.9, send=0.9)

    if n == 0:
        # Opening: sparse notes, one for each line of the card
        for k, note in enumerate([69, 72, 76]):
            pluck(0.9 + k * 28 / FPS, note + 12, 0.085, 0.35 + 0.15 * k, decay=0.9, send=0.9)
    elif not last:
        # One soft note a beat
        for k in range(beats):
            pluck(t0 + k * BEAT, notes[ARP[k % 8]] + 12, 0.062, 0.3 if k % 2 == 0 else 0.7, decay=0.45)
        bass(t0, min(t1, t0 + 2.2), root, 0.11)

    if last:
        bass(t0, DUR - 0.8, root, 0.11)
        kick(t0, 0.2)
        for k, note in enumerate([57, 64, 69, 72, 76]):
            pluck(t0 + k * 0.11, note, 0.085, 0.3 + 0.1 * k, decay=1.5, send=0.9)

# The swatch is copied: a clear, short note
pluck(CLICK / FPS, 88, 0.11, 0.62, decay=0.5, send=0.8)

def comb(x, delay, fb, damp):
    out, line, j, low = buf(), array("d", bytes(8 * delay)), 0, 0.0
    for i in range(N):
        y = line[j]
        out[i] = y
        low += (y - low) * damp
        line[j] = x[i] + low * fb
        j += 1
        if j == delay:
            j = 0
    return out

def allpass(x, delay, g=0.5):
    line, j = array("d", bytes(8 * delay)), 0
    for i in range(N):
        d, v = line[j], x[i]
        x[i] = d - v * g
        line[j] = v + d * g
        j += 1
        if j == delay:
            j = 0

def room(send, offset):
    combs = [comb(send, d + offset, 0.82, 0.35) for d in (1687, 1949, 2213, 2503)]
    wet = array("d", (sum(v) * 0.25 for v in zip(*combs)))
    for d in (601, 197):
        allpass(wet, d + offset // 3)
    return wet

for dry, wet in ((L, room(SL, 0)), (R, room(SR_, 61))):
    low = 0.0
    for i in range(N):
        v = dry[i] + wet[i] * 0.55
        low += (v - low) * 0.004          # take out rumble below ~30 Hz
        dry[i] = v - low

peak = max(max(map(abs, L)), max(map(abs, R)))
# Lift the whole thing and round off the few tall peaks (the drop) softly
ceiling = 10 ** (-1.5 / 20)
drive = 1.7 / peak
knee = lambda v: ceiling * math.tanh(v * drive)
fade_in, fade_out = int(0.6 * SR), int(2.2 * SR)
out = array("h", bytes(4 * N))
for i in range(N):
    f = min(1.0, i / fade_in, (N - 1 - i) / fade_out)
    out[2 * i] = int(knee(L[i]) * f * 32767)
    out[2 * i + 1] = int(knee(R[i]) * f * 32767)

os.makedirs("public/audio", exist_ok=True)
with wave.open("public/audio/tokens-bgm.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(out.tobytes())
rms = math.sqrt(sum(v * v for v in out) / len(out)) / 32767
print(f"peak {20 * math.log10(max(map(abs, out)) / 32767):.1f}")
print(f"{DUR:.1f}s  ceiling -1.5 dBFS  rms {20 * math.log10(rms):.1f} dBFS")
