"""Compose a background bed in code: a soft, warm pad (slow chords, gentle
movement), so the film has no licensed music. Same output every run.
Usage: python3 scripts/make-pad.py OUT.wav SECONDS   (about 50 s of CPU for 11 minutes; cache the result)"""
import sys
import numpy as np

SR = 48000
out, secs = sys.argv[1], float(sys.argv[2])
n = int(SR * secs)
t = np.arange(n) / SR
rng = np.random.default_rng(11)

# Warm, hopeful progression in D major, 8 s per chord: Dmaj9, Bm7, Gmaj7, A6sus.
chords = [[50, 57, 61, 64, 66], [47, 54, 57, 62, 66], [43, 55, 59, 62, 66], [45, 52, 57, 59, 64]]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CH = 8.0
L = np.zeros(n); R = np.zeros(n)
for c in range(int(secs // CH) + 2):
    start = c * CH - 2.0
    notes = chords[c % len(chords)]
    i0, i1 = max(0, int(start * SR)), min(n, int((start + CH + 4.0) * SR))
    if i0 >= i1:
        continue
    tt = t[i0:i1] - start
    env = np.clip(tt / 3.0, 0, 1) * np.clip((CH + 4.0 - tt) / 3.0, 0, 1)  # 3 s swell in and out
    env = env ** 1.5
    for k, m in enumerate(notes):
        f = hz(m) * (1 + rng.uniform(-0.0015, 0.0015))
        tone = np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt + 0.3) + 0.08 * np.sin(2 * np.pi * 3 * f * tt)
        vib = 1 + 0.12 * np.sin(2 * np.pi * (0.13 + 0.03 * k) * tt + k)
        pan = 0.3 + 0.4 * (k / (len(notes) - 1))
        sig = tone * env * vib * (0.9 if k == 0 else 0.55)
        L[i0:i1] += sig * (1 - pan); R[i0:i1] += sig * pan

# Soft high shimmer: a slow arpeggio of bell-like notes, very quiet.
for j in range(int(secs / 2.0)):
    m = chords[(j // 4) % len(chords)][1:][j % 4] + 12
    st = j * 2.0 + 0.7
    i0, i1 = int(st * SR), min(n, int((st + 3.0) * SR))
    if i0 >= n:
        break
    tt = t[i0:i1] - st
    bell = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 1.6) * 0.12
    p = 0.25 if j % 2 else 0.75
    L[i0:i1] += bell * (1 - p); R[i0:i1] += bell * p

# (Apply a low-pass around 2.4 kHz in the mix to keep it warm.)
fade = np.clip(t / 4.0, 0, 1) * np.clip((secs - t) / 5.0, 0, 1)
st = np.stack([L * fade, R * fade], 1)
st = st / np.max(np.abs(st)) * 0.5
import wave
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print(f"{secs:.1f}s bed -> {out}")
