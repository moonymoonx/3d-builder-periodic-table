#!/usr/bin/env python3
"""55-second launch soundtrack for the full-bleed periodic table film."""
from pathlib import Path
import numpy as np
import wave

SR = 48000
DUR = 55.0
N = int(SR * DUR)
rng = np.random.default_rng(11)

def env_exp(n, attack, decay):
    e = np.ones(n)
    a = max(1, int(attack * SR))
    e[:a] = np.linspace(0, 1, a)
    tau = max(1, int(decay * SR))
    e[a:] *= np.exp(-np.arange(n - a) / tau)
    return e

def pluck(freq, dur=1.8, amp=0.16, brightness=0.32):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    sig = (
        1.00 * np.sin(2 * np.pi * freq * tt)
        + 0.40 * np.sin(2 * np.pi * freq * 2.003 * tt)
        + 0.16 * np.sin(2 * np.pi * freq * 3.01 * tt)
        + brightness * 0.10 * np.sin(2 * np.pi * freq * 4.02 * tt)
    )
    sig *= env_exp(n, 0.006, 0.46 + 0.16 * (220 / max(freq, 80)))
    noise = rng.normal(0, 1, n) * env_exp(n, 0.001, 0.018) * 0.035
    return amp * (sig + noise)

def place(buf, start, sig):
    i = int(start * SR)
    j = min(N, i + len(sig))
    if i >= N:
        return
    buf[i:j] += sig[: j - i]

def click(amp=0.06):
    n = int(0.045 * SR)
    tt = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    tone = np.sin(2 * np.pi * 1760 * tt) * 0.32
    return amp * (noise * 0.5 + tone) * env_exp(n, 0.0008, 0.012)

def whoosh(dur=0.42, amp=0.04):
    n = int(dur * SR)
    noise = rng.normal(0, 1, n)
    k = 28
    kernel = np.ones(k) / k
    smooth = np.convolve(noise, kernel, mode="same")
    air = noise - smooth
    tt = np.linspace(0, 1, n)
    env = np.sin(np.pi * tt) ** 1.35
    sweep = np.sin(2 * np.pi * (380 + 860 * tt) * np.arange(n) / SR) * 0.12
    return amp * (air * 0.85 + sweep) * env

def swell(dur=1.6, amp=0.05, freq=110):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(tt / dur, 0, 1)) ** 1.2
    sig = np.sin(2 * np.pi * freq * tt) + 0.35 * np.sin(2 * np.pi * freq * 2 * tt)
    return amp * sig * env

C3, E3, G3, A3, B3 = 130.81, 164.81, 196.00, 220.00, 246.94
C4, D4, E4, G4, A4, B4 = 261.63, 293.66, 329.63, 392.00, 440.00, 493.88
C5, D5, E5, G5, A5 = 523.25, 587.33, 659.25, 783.99, 880.00

L = np.zeros(N)
R = np.zeros(N)

bpm = 88
beat = 60 / bpm
for i, bt in enumerate(np.arange(0.0, DUR, beat)):
    n = int(0.18 * SR)
    tt = np.arange(n) / SR
    freq = 58 if i % 4 == 0 else 70
    thump = np.sin(2 * np.pi * freq * tt) * env_exp(n, 0.004, 0.07)
    place(L, bt, 0.038 * thump)
    place(R, bt, 0.038 * thump)

progression = [
    (0.00, [C3, G3, E4], 0.15),
    (1.50, [A3, E4, C5], 0.12),
    (3.00, [G3, D4, B4], 0.12),
    (4.50, [C3, G3, E4, G4], 0.14),
    (6.00, [A3, C4, E4], 0.12),
    (7.40, [C3, E4, G4], 0.13),
    (8.90, [A3, E4, A4], 0.12),
    (10.40, [G3, D4, G4], 0.12),
    (12.00, [C4, E4, G4, C5], 0.14),
    (13.60, [A3, E4, A4], 0.12),
    (15.50, [C4, E4, G4, C5], 0.16),  # uranium lift
    (17.10, [E4, G4, B4, E5], 0.15),
    (18.70, [A3, E4, A4, C5], 0.14),
    (20.30, [E3, G3, B3], 0.10),  # neon dark room
    (21.90, [A3, C4, E4], 0.11),
    (23.50, [G3, B3, D4], 0.11),
    (25.10, [C3, G3, E4], 0.13),
    (26.70, [A3, E4, C5], 0.12),
    (28.10, [G3, D4, B4], 0.12),
    (29.60, [C3, E4, G4], 0.13),
    (31.00, [E3, G3, B3], 0.11),  # forge enters
    (32.60, [G3, B3, D4], 0.12),
    (34.40, [A3, C4, E4, A4], 0.14),  # kiln
    (36.20, [C3, G3, C4, E4], 0.15),
    (38.10, [A3, E4, A4], 0.12),
    (39.70, [G3, D4, G4], 0.12),
    (41.10, [C3, G3, E4], 0.13),
    (42.70, [A3, C4, E4], 0.12),
    (44.00, [G3, B4, D5], 0.12),
    (45.50, [C3, G3, E4, G4], 0.14),
    (46.70, [A3, E4, C5], 0.12),
    (48.20, [G3, D4, B4], 0.12),
    (49.50, [C3, E4, G4], 0.13),
    (51.50, [C3, G3, C4, E4, G4], 0.17),  # end card
    (53.10, [A3, E4, A4, C5], 0.13),
    (54.20, [C3, G3, C4], 0.12),
]

for start, chord, amp in progression:
    for k, f in enumerate(chord):
        sig = pluck(f, dur=2.2, amp=amp * (0.92 ** k), brightness=0.28)
        place(L, start + 0.012 * k, sig * (0.92 if k % 2 else 1.0))
        place(R, start + 0.018 * k, sig * (1.0 if k % 2 else 0.92))

# Uranium harmonic lift
for start, f, amp in [(15.65, E5, 0.08), (16.9, G5, 0.07), (18.3, A5, 0.08), (19.6, E5, 0.06)]:
    sig = pluck(f, dur=1.6, amp=amp, brightness=0.5)
    place(L, start, sig * 0.86)
    place(R, start, sig)

# Dark-room and kiln swells
for start, freq, amp in [(20.25, 82, 0.055), (34.2, 73, 0.06)]:
    s = swell(1.8, amp, freq)
    place(L, start, s)
    place(R, start, s * 0.96)

cuts = [2.80, 6.80, 9.20, 10.50, 15.50, 20.30, 25.10, 28.10, 31.00, 38.10, 41.10, 44.00, 46.70, 49.50, 51.50]
for c in cuts:
    w = whoosh(0.40, 0.034)
    place(L, c, w)
    place(R, c + 0.012, w * 0.92)
    ck = click(0.048)
    place(L, c + 0.02, ck)
    place(R, c + 0.02, ck * 0.9)

for c in [4.6, 6.9, 9.3, 12.0, 20.7, 25.4, 28.4, 33.2, 36.6, 39.4, 42.4, 50.1]:
    ck = click(0.034)
    place(L, c, ck)
    place(R, c, ck)

def soften(x):
    k = 5
    ker = np.ones(k) / k
    sm = np.convolve(x, ker, mode="same")
    return 0.84 * x + 0.16 * sm

L = soften(L)
R = soften(R)

fade_in = int(0.16 * SR)
fade_out = int(1.3 * SR)
L[:fade_in] *= np.linspace(0, 1, fade_in)
R[:fade_in] *= np.linspace(0, 1, fade_in)
L[-fade_out:] *= np.linspace(1, 0, fade_out)
R[-fade_out:] *= np.linspace(1, 0, fade_out)

stereo = np.stack([L, R], axis=1)
peak = np.max(np.abs(stereo))
if peak > 0:
    stereo *= 0.89 / peak

out = Path(__file__).resolve().parent / "soundtrack.wav"
pcm = np.clip(stereo, -1, 1)
pcm_i16 = (pcm * 32767).astype(np.int16)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm_i16.tobytes())
print(f"wrote {out} peak={peak:.3f}")
