"""Synthesizes the launch video's soundtrack into work/music.wav.

The game's own music, sped up for a trailer: a low drone on D, a lyre in D Phrygian and a frame drum playing the
game's 3-3-2 pattern. 120 BPM, so a beat is 0.5 s and a bar is 2 s. The hook (0-3 s) is only the drone, a heartbeat
and footsteps; the drop at 3.0 s lands on Dm with a gong, and the bars run Dm Eb Dm C Dm Eb Bb C Dm from there,
resolving to D major for the outro at 21 s. Drums, bass, lyre and every sound effect sit on that one grid, counted
from the first frame, and the effects are tuned to the key.

The effects that follow what's on screen (taps, typing, footsteps, turns, the win) come from work/cues.json, which
render.mjs --cues writes from video.html's own timeline, so picture and sound can't drift apart.

    uv run --with numpy python docs/brag/music.py
"""
import json
import os
import wave

import numpy as np

SR = 48000
DUR = 25.0
BEAT = 0.5
N = int(SR * DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "work", "music.wav")
CUES = os.path.join(HERE, "work", "cues.json")
rng = np.random.default_rng(11)

dry = np.zeros((N, 2))
wet = np.zeros((N, 2))  # reverb send: a stone hall


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def place(buf, t, sig, pan=0.0, gain=1.0):
    i = int(round(t * SR))
    if i >= N:
        return
    sig = sig[: N - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i : i + len(sig), 0] += sig * l * 1.414
    buf[i : i + len(sig), 1] += sig * r * 1.414


def both(t, sig, pan=0.0, gain=1.0, send=0.6):
    place(dry, t, sig, pan, gain)
    place(wet, t, sig, pan, gain * send)


def tt(d):
    return np.arange(int(d * SR)) / SR


def lowpass(x, cutoff):
    """One-pole low-pass."""
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def noise(d):
    return rng.standard_normal(int(d * SR))


# ---- instruments ----

def drum(accent=True):
    """The game's frame drum: a sine dropping to 50 Hz, plus a skin slap."""
    t = tt(0.45)
    f = 50 + (45 if accent else 70) * np.exp(-t * 18)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * (7 if accent else 10))
    s += 0.25 * lowpass(noise(0.45), 1800) * np.exp(-t * 60)
    return s


def slap():
    t = tt(0.2)
    s = lowpass(np.diff(noise(0.2), prepend=0), 2600) * np.exp(-t * 28)
    s += 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    return s


def shaker(d=0.06):
    t = tt(d)
    return lowpass(np.diff(noise(d), prepend=0), 7000) * np.exp(-t * 70) * 0.5


def lyre(m, d=1.6, vel=1.0):
    """The game's lyre: triangle fundamental with two sine partials, a fast pluck and a long ring."""
    t = tt(d)
    f = hz(m)
    tri = 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * t))
    s = 0.5 * tri + 0.18 * np.sin(2 * np.pi * 2 * f * t) + 0.06 * np.sin(2 * np.pi * 3 * f * t)
    env = np.minimum(1, t * 120) * np.exp(-t * 2.6)
    return s * env * vel


def drone(d, notes=(38, 45, 50), cutoff=380):
    t = tt(d)
    s = np.zeros(len(t))
    for k, m in enumerate(notes):
        f = hz(m) * 2 ** ((k - 1) * 4 / 1200)
        ph = 2 * np.pi * f * t
        s += (2 / np.pi * np.arcsin(np.sin(ph))) if k == 2 else ((ph / np.pi) % 2 - 1)
    env = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.4)
    return lowpass(s * env, cutoff) / len(notes)


def pad(notes, d):
    t = tt(d)
    s = np.zeros(len(t))
    for m in notes:
        for det in (-0.07, 0.07):
            f = hz(m + det)
            s += sum(np.sin(2 * np.pi * f * k * t + k) / k for k in range(1, 4))
    env = np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.3)
    return lowpass(s * env, 1200) / len(notes)


def bass(m, d):
    t = tt(d)
    f = hz(m)
    s = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 5))
    env = np.minimum(1, t * 200) * np.exp(-t * 4) * np.minimum(1, (d - t) * 60)
    return lowpass(s * env, 500)


def gong(m=50, d=4.0):
    t = tt(d)
    f = hz(m)
    s = np.zeros(len(t))
    for ratio, g, dec in ((1, 1, 0.9), (1.47, 0.6, 1.3), (2.09, 0.45, 1.6), (2.56, 0.35, 2.2), (3.9, 0.2, 3)):
        s += g * np.sin(2 * np.pi * f * ratio * t + ratio) * np.exp(-t * dec)
    return s * np.minimum(1, t * 200)


def bell(m, d=1.2):
    t = tt(d)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 7)
    return s * np.minimum(1, t * 800)


def wood(m, d=0.15):
    t = tt(d)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 40) + 0.3 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 90)
    return s * np.minimum(1, t * 900)


def heartbeat():
    out = np.zeros(int(0.5 * SR))
    for dt, g in ((0.0, 1.0), (0.17, 0.7)):
        t = tt(0.25)
        s = np.sin(2 * np.pi * (38 + 30 * np.exp(-t * 30)) * t) * np.exp(-t * 16) * g
        i = int(dt * SR)
        out[i : i + len(s)] += s
    return out


def footstep():
    """Heel and toe on stone, as in the game (two thumps, 0.19 s apart)."""
    out = np.zeros(int(0.4 * SR))
    for dt, cut, g in ((0.0, 380, 0.9), (0.19, 650, 0.5)):
        t = tt(0.15)
        s = lowpass(noise(0.15), cut) * np.exp(-t * 30) * 3 + 0.4 * np.sin(2 * np.pi * (95 if dt == 0 else 140) * np.exp(-t * 8) * t) * np.exp(-t * 25)
        i = int(dt * SR)
        out[i : i + len(s)] += s * g
    return out


def whoosh(d=0.5, cutoff=1500, rise=True):
    t = tt(d)
    env = (t / d) ** 2.5 if rise else np.sin(np.pi * t / d) ** 2
    return lowpass(np.diff(noise(d), prepend=0), cutoff) * env * 0.6


def growl(d=1.0):
    """The Minotaur: a low sawtooth snarl with breath noise."""
    t = tt(d)
    f = 55 * (1 + 0.04 * np.sin(2 * np.pi * 7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = ((ph / np.pi) % 2 - 1) + 0.6 * ((ph * 1.5 / np.pi) % 2 - 1)
    s = lowpass(s, 420) + 0.5 * lowpass(noise(d), 600)
    env = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.35)
    return s * env


def impact():
    t = tt(1.6)
    f = 32 + 60 * np.exp(-t * 10)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.5)
    s += 0.6 * lowpass(noise(1.6), 900) * np.exp(-t * 5)
    return s


def rumble(d):
    t = tt(d)
    s = lowpass(lowpass(noise(d), 160), 160) * 6
    env = np.minimum(1, t / 0.08) * np.exp(-t * 1.4) * (1 + 0.5 * np.sin(2 * np.pi * 11 * t))
    return s * env


def rattle(d=1.0):
    """The die tumbling: wooden knocks that slow down and soften."""
    out = np.zeros(int((d + 0.2) * SR))
    tk, k = 0.0, 0
    while tk < d:
        s = wood([74, 77, 81, 79, 75, 72][k % 6], 0.1) * (1 - tk / d * 0.8)
        i = int(tk * SR)
        out[i : i + len(s)] += s
        tk += 0.06 + 0.12 * (tk / d) ** 1.5
        k += 1
    return out


# ---- the score ----

DM, EB, C, BB, DMAJ = [62, 65, 69], [63, 67, 70], [60, 64, 67], [58, 62, 65], [62, 66, 69]
ROOT = {id(DM): 38, id(EB): 39, id(C): 36, id(BB): 34, id(DMAJ): 38}
BARS = [(3, DM), (5, EB), (7, DM), (9, C), (11, DM), (13, EB), (15, BB), (17, C), (19, DM), (21, DMAJ)]


def chord_at(t):
    return [c for s, c in BARS if s <= t][-1] if t >= 3 else DM


# Hook: the drone, a heartbeat that speeds up as the Minotaur comes into view, a riser into the flash.
both(0.0, drone(3.0), gain=0.55, send=0.4)
for t in (0.0, 1.0, 1.5, 2.0):
    place(dry, t, heartbeat(), gain=0.55)
both(1.25, lyre(51, 1.4, 0.9), gain=0.35, send=0.8)  # Eb against the D drone: the Minotaur
both(1.25, lyre(50, 1.4, 0.7), gain=0.25, send=0.8)
both(1.3, growl(1.2), gain=0.32, send=0.5)
both(2.0, whoosh(0.5, 2200), gain=0.3)
both(2.5, impact(), gain=0.55, send=0.7)  # the red flash

# The drop at 3.0: a gong and the drum. The drone runs on under everything.
both(3.0, gong(50, 4.5), gain=0.22, send=1.0)
both(3.0, drone(18.0), gain=0.32, send=0.3)
both(21.0, drone(4.0, (38, 45, 50, 54), 500), gain=0.3, send=0.4)
for s, c in BARS:
    d = min(2.0, DUR - s) if s < 21 else DUR - s
    both(s, pad(c, d), gain=0.05 if s < 21 else 0.07, send=0.6)

# Drums, bass and lyre from 3.0 s; the lyre arpeggio and shaker join at 7.0 s, the shaker doubles for the race.
ARP = [0, 1, 2, 3, 2, 1, 2, 3]  # chord tones, then the octave
for e in range(6 * 2, 42 * 2):  # eighth notes from 3.0 to 21.0
    t = e * BEAT / 2
    i = (e - 6) % 8  # position in the bar
    c = chord_at(t)
    if i in (0, 3, 6):
        place(dry, t, drum(i == 0), gain=0.55 if i == 0 else 0.4)
    if t >= 7.0 and i in (2, 6):
        both(t, slap(), gain=0.13, send=0.5)
    if t >= 7.0:
        place(dry, t, shaker(), pan=0.35, gain=0.07 if i % 2 == 0 else 0.04)
    if t >= 15.5:
        place(dry, t + BEAT / 4, shaker(0.04), pan=-0.35, gain=0.035)
    place(dry, t, bass(ROOT[id(c)] + (12 if i % 2 else 0), 0.22), gain=0.2)
    notes = c + [c[0] + 12]
    if t >= 7.0:
        both(t, lyre(notes[ARP[i]] + 12, 0.9, 0.8), pan=-0.25, gain=0.07, send=0.7)
    elif i in (0, 4):
        both(t, lyre(notes[0 if i == 0 else 2] + 12, 1.8), pan=-0.2, gain=0.11, send=0.9)
# The title lands: a slow lyre line over the reveal.
for t, m in ((3.0, 74), (4.0, 75), (4.5, 77), (5.0, 75), (6.0, 74)):
    both(t, lyre(m, 1.8, 1.0), pan=0.2, gain=0.13, send=0.9)

# Cuts: a short whoosh that peaks on each cut.
for cut in (7.0, 10.5, 15.5, 21.0):
    both(cut - 0.5, whoosh(0.5), gain=0.14)

# Scene sounds that aren't driven by a cue: the order being drawn, the right answer, Poseidon, the die.
both(11.5, bell(81, 1.2), gain=0.09)  # right answer: A and D
both(11.625, bell(86, 1.2), gain=0.08)
for k, m in enumerate((62, 65, 69, 74, 77)):  # Poseidon: magic rising, then the earthquake
    both(13.25 + k * 0.0625, bell(m + 12, 0.8), gain=0.05)
both(13.3, rumble(1.8), gain=0.5, send=0.3)
both(15.5, rattle(1.1), gain=0.16, send=0.4)
both(16.75, wood(74, 0.3), gain=0.12)  # the die settles
# Outro: a gong and the ringing D major chord.
both(21.0, gong(50, 4.0), gain=0.2, send=1.0)
for m in (38, 50, 62, 66, 69, 74):
    both(21.0, lyre(m, 3.8, 0.7), gain=0.08, send=1.0)
both(21.0, bass(38, 3.0), gain=0.25)

# Cues from video.html: what the viewer sees being tapped, typed and walked.
with open(CUES) as f:
    cues = json.load(f)
for t, kind in cues:
    if kind == "tap":
        both(t, wood(86, 0.2), gain=0.12, send=0.3)
    elif kind == "type":
        both(t, wood(93, 0.08), gain=0.05, send=0.2)
    elif kind == "step":
        both(t, footstep(), gain=0.3, send=0.3)
    elif kind == "turn":
        both(t, whoosh(0.3, 1200, rise=False), gain=0.12)
    elif kind == "win":  # the gold flash and the game's fanfare, resolved to D major
        both(t, bell(86, 1.5), gain=0.1)
        for k, m in enumerate((62, 66, 69, 74, 69, 74)):
            both(t + k * 0.125, lyre(m + 12, 1.2 if k == 5 else 0.5), gain=0.13, send=0.8)

# Reverb: convolve the send with a decaying stereo noise tail (a stone hall, as the game's echo).
ir_t = tt(1.8)
for ch in range(2):
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 3.0)
    ir = lowpass(ir, 4000)
    ir /= np.sqrt(np.sum(ir**2))
    L = 1 << int(np.ceil(np.log2(N + len(ir))))
    rev = np.fft.irfft(np.fft.rfft(wet[:, ch], L) * np.fft.rfft(ir, L), L)[:N]
    dry[:, ch] += rev * 0.4

mix = dry
mix *= np.minimum(1, (DUR - np.arange(N) / SR) / 1.2)[:, None]  # fade the last moments
mix = np.tanh(mix * 1.2) / np.tanh(1.2)
mix *= 0.89 / np.max(np.abs(mix))  # -1 dBFS peak

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print("wrote", OUT)
