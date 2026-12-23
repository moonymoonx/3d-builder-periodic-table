#!/usr/bin/env python3
"""Minimal launch soundtrack: felt-piano / marimba plucks, soft pulse, transition foley."""
from pathlib import Path
import numpy as np
import wave

SR = 48000
DUR = 41.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)

def env_exp(n, attack, decay):
    e = np.ones(n)
    a = max(1, int(attack * SR))
    e[:a] = np.linspace(0, 1, a)
    tau = max(1, int(decay * SR))
    e[a:] *= np.exp(-np.arange(n - a) / tau)
    return e

def pluck(freq, dur=1.6, amp=0.18, brightness=0.35):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    # warm harmonic stack, slight inharmonicity like a struck bar / felt piano
    sig = (
        1.00 * np.sin(2 * np.pi * freq * tt)
        + 0.42 * np.sin(2 * np.pi * freq * 2.003 * tt)
        + 0.18 * np.sin(2 * np.pi * freq * 3.01 * tt)
        + brightness * 0.10 * np.sin(2 * np.pi * freq * 4.02 * tt)
    )
    # gentle felt damping
    sig *= env_exp(n, 0.006, 0.42 + 0.15 * (220 / max(freq, 80)))
    # tiny hammer noise
    noise = rng.normal(0, 1, n) * env_exp(n, 0.001, 0.018) * 0.04
    return amp * (sig + noise)

def place(buf, start, sig):
    i = int(start * SR)
    j = min(N, i + len(sig))
    if i >= N:
        return
    buf[i:j] += sig[: j - i]

def click(amp=0.07):
    n = int(0.045 * SR)
    tt = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    tone = np.sin(2 * np.pi * 1850 * tt) * 0.35
    return amp * (noise * 0.55 + tone) * env_exp(n, 0.0008, 0.012)

def whoosh(dur=0.38, amp=0.045):
    n = int(dur * SR)
    noise = rng.normal(0, 1, n)
    # crude bandpass via moving average difference
    k = 24
    kernel = np.ones(k) / k
    smooth = np.convolve(noise, kernel, mode="same")
    air = noise - smooth
    tt = np.linspace(0, 1, n)
    env = np.sin(np.pi * tt) ** 1.4
    sweep = np.sin(2 * np.pi * (420 + 980 * tt) * np.arange(n) / SR) * 0.15
    return amp * (air * 0.85 + sweep) * env

# Harmonic bed: C major / A minor calm, pentatonic-friendly
# Frequencies
C3, E3, G3, A3 = 130.81, 164.81, 196.00, 220.00
C4, D4, E4, G4, A4, B4 = 261.63, 293.66, 329.63, 392.00, 440.00, 493.88
C5, D5, E5, G5 = 523.25, 587.33, 659.25, 783.99

L = np.zeros(N)
R = np.zeros(N)

# Soft pulse: muted kick-like thump every beat at 92 BPM, very quiet
bpm = 92
beat = 60 / bpm
pulse = np.zeros(N)
for i, bt in enumerate(np.arange(0.0, DUR, beat)):
    n = int(0.18 * SR)
    tt = np.arange(n) / SR
    freq = 62 if i % 4 == 0 else 74
    thump = np.sin(2 * np.pi * freq * tt) * env_exp(n, 0.004, 0.07)
    place(pulse, bt, 0.045 * thump)

# Chordal plucks on a slow lattice
progression = [
    (0.00, [C3, G3, E4], 0.16),
    (1.30, [A3, E4, C5], 0.13),
    (2.60, [G3, D4, B4], 0.13),
    (3.90, [C3, G3, E4, G4], 0.15),
    (5.20, [A3, C4, E4], 0.12),
    (6.50, [G3, B4, D5], 0.12),
    (7.80, [C3, E4, G4, C5], 0.15),
    (9.10, [A3, E4, A4], 0.12),
    (10.40, [G3, D4, G4], 0.12),
    (11.70, [C3, G3, C4, E4], 0.15),
    (13.00, [A3, C4, E4, A4], 0.13),
    (14.30, [G3, D4, B4], 0.12),
    (15.60, [C3, G3, E4], 0.14),
    (16.90, [E3, B4, E5], 0.12),
    (18.20, [A3, E4, C5], 0.13),
    (19.50, [G3, D4, G4, B4], 0.13),
    (20.80, [C3, G3, C5], 0.15),  # atom cut
    (22.10, [A3, E4, A4], 0.12),
    (23.40, [G3, B4, D5], 0.12),
    (24.70, [C4, E4, G4, C5], 0.14),
    (26.00, [A3, C4, E5], 0.12),
    (27.30, [G3, D4, B4], 0.12),
    (28.60, [C3, G3, E4, G4], 0.15),
    (29.90, [A3, E4, C5], 0.12),
    (31.20, [G3, D4, G4], 0.12),
    (32.50, [C3, E4, G4], 0.14),
    (33.80, [A3, C4, E4], 0.12),
    (35.10, [C3, G3, C4, E4, G4], 0.16),  # lockup
    (36.60, [A3, E4, A4, C5], 0.12),
    (38.00, [C3, G3, E4, C5], 0.15),
    (39.40, [C3, G3, C4], 0.12),
]

music = np.zeros(N)
for start, chord, amp in progression:
    for k, f in enumerate(chord):
        sig = pluck(f, dur=2.1, amp=amp * (0.92 ** k), brightness=0.28)
        # slight stereo spread
        place(L, start + 0.012 * k, sig * (0.92 if k % 2 else 1.0))
        place(R, start + 0.018 * k, sig * (1.0 if k % 2 else 0.92))
        place(music, start, sig * 0.0)  # keep music unused; stereo handled

# High sparkle notes on key story beats
sparkles = [
    (0.18, E5, 0.07),
    (1.55, G5, 0.06),
    (4.05, C5, 0.07),
    (12.15, G4, 0.06),
    (16.40, E5, 0.07),
    (21.05, G5, 0.08),
    (24.90, E5, 0.07),
    (29.20, C5, 0.06),
    (35.20, G5, 0.08),
    (37.40, E5, 0.06),
]
for start, f, amp in sparkles:
    sig = pluck(f, dur=1.4, amp=amp, brightness=0.45)
    place(L, start, sig * 0.85)
    place(R, start, sig)

# Foley: clicks and whooshes aligned to planned cuts
cuts = [1.80, 6.00, 12.00, 12.90, 21.20, 29.00, 31.10, 32.90, 34.60, 36.40]
for c in cuts:
    w = whoosh(0.34, 0.038)
    place(L, c, w)
    place(R, c + 0.01, w * 0.92)
    ck = click(0.055)
    place(L, c + 0.02, ck)
    place(R, c + 0.02, ck * 0.9)

# Extra UI clicks
for c in [5.4, 6.9, 9.6, 13.8, 18.8, 22.4, 26.1, 32.0]:
    ck = click(0.04)
    place(L, c, ck)
    place(R, c, ck)

# Mix
L = L + pulse * 0.95
R = R + pulse * 0.95

# Gentle high-shelf tame via simple smoothing blend
def soften(x):
    k = 5
    ker = np.ones(k) / k
    sm = np.convolve(x, ker, mode="same")
    return 0.82 * x + 0.18 * sm

L = soften(L)
R = soften(R)

# Fade in/out
fade_in = int(0.18 * SR)
fade_out = int(1.15 * SR)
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
