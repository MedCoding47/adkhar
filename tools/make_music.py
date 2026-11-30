"""Generate original, copyright-free ambient beds for the reels.

Soft evolving pads on a Hijaz-flavoured scale (D, Eb, F#, G, A, Bb, C), slow
attacks, gentle shimmer, light reverb. No samples, no recordings: everything is
synthesized here, so the result belongs to you.

Usage: python -I -X utf8 tools/make_music.py   -> assets/music/bed_1..3.wav (75 s each)
"""
import pathlib, subprocess, wave

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "music"
OUT.mkdir(parents=True, exist_ok=True)
SR = 44100
DUR = 75.0

D3 = 146.83
SCALE = [0, 1, 4, 5, 7, 8, 10]  # D Hijaz: D Eb F# G A Bb C (semitones)
PROGS = [
    [[0, 4, 7], [5, 8, 12], [7, 10, 14], [0, 4, 7]],  # i  iv  v  i
    [[0, 7, 12], [-2, 5, 10], [5, 8, 12], [0, 4, 7]],
    [[0, 4, 7], [1, 5, 8], [0, 4, 7], [-5, 0, 4]],
]


def tone(f, n, rng):
    t = np.arange(n) / SR
    det = 1 + rng.uniform(-0.002, 0.002)
    w = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * det * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t))
    w *= 1 + 0.15 * np.sin(2 * np.pi * rng.uniform(0.08, 0.2) * t)  # slow breathing
    return w


def env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na) ** 2
    e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e


def bed(seed):
    rng = np.random.default_rng(seed)
    N = int(DUR * SR)
    out = np.zeros(N)
    prog = PROGS[seed % len(PROGS)]
    chord_len = DUR / 8
    for k in range(8):
        chord = prog[k % len(prog)]
        s0 = int(k * chord_len * SR)
        n = int((chord_len + 3.0) * SR)  # overlap for smooth crossfades
        seg = np.zeros(n)
        for st in chord:
            seg += tone(D3 * 2 ** (st / 12), n, rng) * 0.22
        seg += tone(D3 / 2 * 2 ** (chord[0] / 12), n, rng) * 0.18  # low root
        seg *= env(n, 2.5, 3.0)
        end = min(N, s0 + n)
        out[s0:end] += seg[: end - s0]
    # sparse shimmer notes from the scale, high and soft
    t = np.arange(N) / SR
    for _ in range(26):
        st = SCALE[rng.integers(len(SCALE))] + 24
        f = D3 * 2 ** (st / 12)
        c = rng.uniform(2, DUR - 4)
        g = np.exp(-((t - c) ** 2) / (2 * 0.9 ** 2))
        out += 0.05 * np.sin(2 * np.pi * f * t) * g
    out *= env(N, 3.0, 4.0)
    out /= np.max(np.abs(out)) + 1e-9
    return (out * 0.8).astype(np.float32)


for i in range(1, 4):
    raw = OUT / f"_raw_{i}.wav"
    pcm = (bed(i) * 32767).astype(np.int16)
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    # warm low-pass, gentle stereo reverb, normalise to a quiet bed level
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af",
                    "lowpass=f=3800,aecho=0.8:0.7:120|260:0.35|0.25,stereotools=mlev=1,"
                    "extrastereo=m=1.6,loudnorm=I=-24:TP=-3:LRA=7", "-ar", "48000", "-ac", "2",
                    str(OUT / f"bed_{i}.wav")], check=True)
    raw.unlink()
    print("made", OUT / f"bed_{i}.wav")
