"""Soundtrack for the NORIA demo video, synthesised from out/events.json (no external samples).

- ambient pad (slow chord progression, one chord per scene pair)
- whoosh on every whip pan, peaking on the cut (= peak camera speed), panned left → right like the camera
- soft clicks on "Approuver", a light "send" on each question, a chime on the logo
Writes out/soundtrack.wav (48 kHz, stereo, 16-bit).
"""
import json
import wave
from pathlib import Path

import numpy as np

SR = 48_000
here = Path(__file__).parent
ev = json.loads((here / "out" / "events.json").read_text())
T = ev["total"]
n = int(T * SR)
t = np.arange(n) / SR
L = np.zeros(n)
R = np.zeros(n)
rng = np.random.default_rng(7)


def add(sig, start, pan=0.0, gain=1.0):
    """Mix a mono signal at `start` seconds, constant-power pan (-1 left … 1 right)."""
    i = int(start * SR)
    if i >= n:
        return
    sig = sig[: n - i] * gain
    a = (pan + 1) * np.pi / 4
    L[i : i + len(sig)] += sig * np.cos(a)
    R[i : i + len(sig)] += sig * np.sin(a)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# ---------- pad ----------
chords = [[45, 52, 57, 59, 64], [41, 48, 53, 57, 64], [48, 55, 60, 62, 67], [43, 50, 55, 59, 62]]  # Am9 Fmaj9 Cadd9 G6
bounds = [0.0] + ev["cuts"] + [T]
pad = np.zeros(n)
for k in range(len(bounds) - 1):
    a, b = bounds[k], bounds[k + 1]
    chord = chords[(k // 2) % len(chords)]
    i0, i1 = int(max(0, a - 0.8) * SR), int(min(T, b + 0.8) * SR)
    tt = t[i0:i1]
    seg = np.zeros_like(tt)
    for m in chord:
        f = midi(m)
        seg += np.sin(2 * np.pi * f * tt) + 0.6 * np.sin(2 * np.pi * (f * 1.002) * tt) + 0.15 * np.sin(2 * np.pi * 2 * f * tt)
    # 0.8 s crossfades between chords
    env = np.clip((tt - (a - 0.8)) / 1.6, 0, 1) * np.clip(((b + 0.8) - tt) / 1.6, 0, 1)
    pad[i0:i1] += seg * env
pad /= np.abs(pad).max()
master = np.clip(t / 2.5, 0, 1) * np.clip((T - t) / 3.0, 0, 1)
L += pad * 0.10 * master
R += pad * 0.10 * master

# ---------- whooshes ----------
def whoosh(dur=0.9, peak=0.55):
    m = int(dur * SR)
    x = np.arange(m) / SR
    noise = rng.standard_normal(m)
    # time-varying one-pole low-pass: cutoff sweeps up to the peak then back down
    prog = np.where(x < peak, (x / peak) ** 2, np.exp(-(x - peak) / 0.12))
    fc = 250 + 7000 * prog
    alpha = 1 - np.exp(-2 * np.pi * fc / SR)
    y = np.zeros(m)
    acc = 0.0
    for i in range(m):
        acc += alpha[i] * (noise[i] - acc)
        y[i] = acc
    env = np.where(x < peak, (x / peak) ** 3, np.exp(-(x - peak) / 0.16))
    return y * env / (np.abs(y * env).max() + 1e-9)


for c in ev["cuts"]:
    w = whoosh()
    half = len(w) // 2
    add(w[:half], c - 0.55, pan=-0.6, gain=0.42)
    add(w[half:], c - 0.55 + half / SR, pan=0.6, gain=0.42)

# ---------- UI sounds ----------
def blip(f, dur=0.12, decay=0.03):
    x = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * f * x) * np.exp(-x / decay) * np.clip(x / 0.002, 0, 1)


for c in ev["clicks"]:
    add(blip(2200, 0.06, 0.008) + 0.5 * blip(1100, 0.06, 0.012), c, pan=0.25, gain=0.25)
for s in ev["sends"]:
    add(blip(880, 0.25, 0.05) * 0.6 + blip(1320, 0.25, 0.06) * 0.4, s, pan=0.2, gain=0.22)
for a in ev["answers"]:
    add(blip(1760, 0.5, 0.12) * 0.5 + blip(2637, 0.5, 0.15) * 0.3, a, pan=-0.1, gain=0.12)


def chime(start, base=880, gain=0.2):
    x = np.arange(int(2.6 * SR)) / SR
    sig = sum(a * np.sin(2 * np.pi * base * r * x) * np.exp(-x / d) for r, a, d in [(1, 1, 0.9), (1.5, 0.5, 0.7), (2, 0.35, 0.5), (3, 0.15, 0.3)])
    add(sig * np.clip(x / 0.01, 0, 1) / 2, start, gain=gain)


chime(ev["spark"], 880, 0.22)
chime(ev["outro"] + 0.25, 660, 0.24)
# low swell under the logo reveal and the outro
for s0 in (0.2, ev["outro"]):
    x = np.arange(int(2.5 * SR)) / SR
    add(np.sin(2 * np.pi * 55 * x) * np.sin(np.pi * np.clip(x / 2.5, 0, 1)), s0, gain=0.18)

# ---------- master ----------
mix = np.stack([L, R], axis=1)
mix *= 0.89 / np.abs(mix).max()  # normalise: peak ≈ -1 dBFS
pcm = (mix * 32767).astype(np.int16)
with wave.open(str(here / "out" / "soundtrack.wav"), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("soundtrack.wav", f"{T:.1f}s")
