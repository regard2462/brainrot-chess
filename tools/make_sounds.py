#!/usr/bin/env python3
"""Erzeugt das eigene Soundset (sounds/*.mp3) komplett synthetisch.

Braucht: numpy, scipy, ffmpeg, espeak-ng, flite, pico2wave.
Aufruf:  python3 tools/make_sounds.py [name ...]
"""
import os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sounds')
rng = np.random.default_rng(69420)


def t(d): return np.arange(int(SR * d)) / SR
def sweep(f): return 2 * np.pi * np.cumsum(f) / SR
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def lp(x, f): return filt(x, 'low', f)
def hp(x, f): return filt(x, 'high', f)
def bp(x, a, b): return filt(x, 'band', [a, b])
def dist(x, g): return np.tanh(x * g)
def norm(x, p=.95): return x / (np.max(np.abs(x)) + 1e-9) * p
def saw(ph): return 2 * ((ph / (2 * np.pi)) % 1) - 1
def sq(ph): return np.sign(np.sin(ph))


def fade(x, a=.004, r=.03):
    x = x.copy(); n = int(a * SR); m = int(r * SR)
    x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m)
    return x


def reverb(x, d=1.2, mix=.35, bright=5000):
    ir = lp(noise(d) * np.exp(-t(d) * 5 / d), bright)
    ir /= np.sqrt(np.sum(ir ** 2))
    w = fftconvolve(np.concatenate([x, np.zeros(int(SR * d * .8))]), ir)[:len(x) + int(SR * d * .8)]
    dry = np.concatenate([x, np.zeros(len(w) - len(x))])
    return norm(dry) * (1 - mix) + norm(w) * mix


def mix(*parts):
    """parts: (signal, start in s, gain)"""
    n = max(int(s * SR) + len(x) for x, s, g in parts)
    o = np.zeros(n)
    for x, s, g in parts:
        i = int(s * SR); o[i:i + len(x)] += x * g
    return o


def pitch(x, r):
    """Tonband-Pitch: r > 1 = höher und schneller."""
    n = int(len(x) / r)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def say(text, engine='pico', lang='en-US', speed=100, voice='rms', stretch=1.0, shift=1.0):
    with tempfile.TemporaryDirectory() as d:
        a, b = d + '/a.wav', d + '/b.wav'
        if engine == 'pico':
            subprocess.run(['pico2wave', '-l', lang, '-w', a, f'<speed level="{speed}">{text}</speed>'], check=True)
        elif engine == 'flite':
            subprocess.run(['flite', '-voice', voice, '-t', text, '-o', a], check=True)
        else:
            subprocess.run(['espeak-ng', '-v', lang, '-s', str(speed), '-w', a, text], check=True)
        # shift = Tonhöhe, stretch = Länge
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-af',
                        f'aresample={SR},rubberband=tempo={1/stretch}:pitch={shift}', '-ac', '1', '-ar', str(SR), b], check=True)
        _, x = wavfile.read(b)
    x = x.astype(float) / 32768
    k = np.where(np.abs(x) > .01)[0]
    return norm(x[k[0]:k[-1] + 1])


def scream(x, gain=5, rev=1.4, m=.35):
    """Mikro übersteuert, im leeren Schwimmbad aufgenommen."""
    return reverb(dist(bp(x, 180, 7000), gain), rev, m)


# ---------- Effekte ----------
def boom():
    d = 1.7; T = t(d)
    body = np.sin(sweep(38 + 75 * np.exp(-T * 16))) * np.exp(-T * 2.6)
    thud = lp(noise(d), 420) * np.exp(-T * 24) * 3
    return dist(reverb(dist(body * 1.6 + thud, 2.2), 1.6, .4, 900), 1.6)

def explosion():
    d = 1.8; T = t(d)
    x = noise(d) * np.exp(-T * 3.2)
    x = lp(x, 1500) * 2.2 + np.sin(sweep(30 + 90 * np.exp(-T * 9))) * np.exp(-T * 2.5)
    crack = hp(noise(d), 2500) * np.exp(-T * 40)
    return dist(reverb(x + crack * .6, 1.5, .3, 2200), 3)

def nuke():
    d = 3.6; T = t(d)
    x = lp(noise(d), 700) * np.minimum(T * 14, 1) * np.exp(-T * 1.1) * 4
    x += np.sin(sweep(24 + 50 * np.exp(-T * 3))) * np.exp(-T * 1) * 1.2
    return dist(x, 3)

def airhorn():
    def hit(d):
        T = t(d); f = 466 * (1 + .02 * np.exp(-T * 30))
        x = sum(saw(sweep(f * k)) for k in (1, 1.007, 1.26, 1.498)) / 4
        return fade(bp(dist(x, 3), 350, 6500), .006, .05)
    return mix((hit(.13), 0, 1), (hit(.13), .17, 1), (hit(.13), .34, 1), (hit(.95), .51, 1))

def siren():
    T = t(1.9); f = 760 + 420 * np.sign(np.sin(2 * np.pi * 2.6 * T))
    return fade(bp(dist(saw(sweep(f)) + .5 * sq(sweep(f * .5)), 2), 300, 5000), .01, .2)

def fart(d=.55, f0=95, wob=26):
    T = t(d)
    f = f0 * (1 + .25 * np.sin(2 * np.pi * 5 * T)) * np.linspace(1.15, .7, len(T)) + lp(noise(d), 40) * 90
    x = saw(sweep(f)) * (.55 + .45 * np.sign(np.sin(sweep(f * .5 + wob))))
    return fade(dist(bp(x, 70, 1300) * 4 + lp(noise(d), 900) * .25, 2), .01, .12)

def fart_long(): return np.concatenate([fart(.5, 80), fart(.3, 120), fart(.95, 70, 14)])

def boing():
    T = t(.85); f = 190 + 260 * np.exp(-T * 3) * (1 + .5 * np.sin(2 * np.pi * (16 - 7 * T) * T))
    return fade((np.sin(sweep(f)) + .35 * np.sin(sweep(f * 2.01))) * np.exp(-T * 3.4))

def slide(up=True):
    T = t(.75); f = np.geomspace(320, 1500, len(T)); f = f if up else f[::-1]
    f = f * (1 + .018 * np.sin(2 * np.pi * 7 * T))
    return fade(np.sin(sweep(f)) + .12 * np.sin(sweep(f * 3)) + bp(noise(.75), 1200, 4000) * .06, .03, .08)

def flush():
    d = 2.3; T = t(d); env = np.minimum(T * 6, 1) * np.exp(-np.maximum(T - .9, 0) * 1.8)
    x = bp(noise(d), 280, 2600) * env * (1 + .4 * np.sin(2 * np.pi * (5 + 5 * T) * T))
    for _ in range(38):
        s = rng.uniform(.5, 2.0); n = int(.07 * SR); i = int(s * SR); q = t(.07)[:n]
        x[i:i + n] += np.sin(sweep(np.linspace(260, 720, n) * rng.uniform(.6, 1.3))) * np.sin(np.pi * q / .07) * .35
    return fade(x, .02, .3)

def pipe():
    d = 2.6; T = t(d); o = np.zeros(len(T))
    for s, g in ((0, 1), (.23, .6), (.40, .45), (.52, .33), (.61, .25), (.68, .2)):
        i = int(s * SR); u = T[:len(T) - i]; y = np.zeros(len(u))
        for f, a, k in ((412, .6, 2), (873, 1, 2.2), (1394, .9, 2.8), (2141, .8, 3.4), (3170, .65, 4.5), (4420, .5, 6), (6015, .4, 8)):
            y += a * np.sin(2 * np.pi * f * (1 + rng.uniform(-.004, .004)) * u + rng.uniform(0, 6)) * np.exp(-u * k)
        y += hp(noise(len(u) / SR + .001)[:len(u)], 3000) * np.exp(-u * 90)
        o[i:] += y * g
    return reverb(dist(o, 1.1), 1.4, .28, 8000)

def bonk():
    T = t(.5)
    x = np.sin(sweep(310 + 240 * np.exp(-T * 45))) * np.exp(-T * 17) + .5 * np.sin(2 * np.pi * 905 * T) * np.exp(-T * 28)
    return reverb(dist(x * 2, 1.6), .5, .2)

def brick():
    d = .8; T = t(d)
    x = lp(noise(d), 900) * np.exp(-T * 22) * 3 + np.sin(sweep(60 + 130 * np.exp(-T * 30))) * np.exp(-T * 10)
    for _ in range(14):
        i = int(rng.uniform(.08, .6) * SR); n = int(.03 * SR)
        x[i:i + n] += bp(noise(.03), 900, 5000)[:n] * np.exp(-t(.03) * 120)[:n] * rng.uniform(.3, .8)
    return dist(x, 2)

def hitmarker():
    T = t(.09)
    c = bp(noise(.09), 1800, 7500) * np.exp(-T * 75) + .4 * np.sin(2 * np.pi * 2300 * T) * np.exp(-T * 80)
    return mix((norm(c), 0, 1), (norm(c), .055, .8))

def sparkle():
    o = [(np.sin(2 * np.pi * f * t(.5)) * np.exp(-t(.5) * 9), i * .055, .5)
         for i, f in enumerate((1319, 1568, 1976, 2637, 3136, 3951, 5274))]
    return reverb(mix(*o), 1, .35, 9000)

def quack():
    def q(d, f):
        T = t(d); return fade(bp(dist(saw(sweep(f * (1.1 - .3 * T / d))), 3), 700, 2600) * np.sin(np.pi * T / d) ** .4)
    return mix((q(.17, 330), 0, 1), (q(.22, 300), .22, 1))

def neigh():
    d = 1.5; T = t(d)
    f = (480 + 650 * np.sin(np.pi * np.minimum(T / .5, 1) * .5)) * np.where(T > .35, np.exp(-(T - .35) * .75), 1)
    f = f * (1 + .13 * np.sin(2 * np.pi * 12.5 * T) * np.minimum(T * 3, 1))
    x = saw(sweep(f)) + .5 * saw(sweep(f * 1.5)) + noise(d) * .35
    x = bp(x, 650, 3800) * (.62 + .38 * np.sin(2 * np.pi * 12.5 * T)) * np.minimum(T * 14, 1) * np.exp(-T * .9)
    snort = bp(noise(.4), 300, 1700) * np.sin(np.pi * t(.4) / .4) * (.6 + .4 * np.sin(2 * np.pi * 27 * t(.4)))
    return reverb(mix((norm(dist(x, 4)), 0, 1), (norm(snort), 1.4, .55)), .5, .15)

def gallop():
    o = []
    for k in range(4):
        for j, g in ((0, .8), (.075, .6), (.16, 1)):
            T = t(.09); c = np.sin(sweep(520 * np.exp(-T * 30) + 240)) * np.exp(-T * 55) + bp(noise(.09), 700, 2600) * np.exp(-T * 90)
            o.append((norm(c), k * .3 + j, g))
    return mix(*o)

def plane():
    d = 1.9; T = t(d); f = np.linspace(150, 78, len(T))
    x = bp(dist(saw(sweep(f)) + saw(sweep(f * 1.013)) + saw(sweep(f * 2.02)) * .5, 2), 90, 2400)
    return fade(x * (.7 + .3 * np.sin(2 * np.pi * 21 * T)) * np.sin(np.pi * T / d) ** .6)

def laser():
    T = t(.4); return fade(sq(sweep(180 + 2600 * np.exp(-T * 11))) * np.exp(-T * 6))

def error():
    def n(f, d): return sum(np.sin(2 * np.pi * f * k * t(d)) / k for k in (1, 2, 3)) * np.exp(-t(d) * 6)
    return reverb(mix((n(622, .5), 0, 1), (n(311, .6), .11, 1), (n(466, .6), .11, .8)), .4, .2)

def trombone():
    o = []
    for i, (f, d) in enumerate(((311, .34), (293, .34), (277, .34), (261, 1.25))):
        T = t(d); v = 1 + (.035 * np.sin(2 * np.pi * 5.5 * T) if i == 3 else 0) * np.minimum(T * 3, 1)
        x = lp(dist(saw(sweep(f * v * np.ones(len(T)))), 2), 1700) * (.75 + .25 * np.cos(2 * np.pi * 3.2 * T))
        o.append((fade(x, .03, .08), i * .38, 1))
    return reverb(mix(*o), .8, .2)

def violin():
    o = []; s = 0
    for f, d in ((659, .42), (622, .42), (587, .42), (554, .42), (523, 1.5)):
        T = t(d); x = saw(sweep(f * (1 + .012 * np.sin(2 * np.pi * 6 * T))))
        o.append((fade(bp(x, 500, 4500), .07, .12), s, 1)); s += d * .95
    return reverb(mix(*o), 1.2, .35)

def fanfare():
    o = []
    for s, f, d in ((0, 392, .13), (.14, 392, .13), (.28, 392, .13), (.42, 523, .4), (.84, 466, .3), (1.16, 523, .13), (1.3, 659, 1.1)):
        T = t(d)
        for k in (1, 1.26, 1.5): o.append((fade(lp(dist(saw(sweep(f * k * np.ones(len(T)))), 2), 3200), .01, .06), s, .4))
    return reverb(mix(*o), 1.1, .28)

def glass():
    d = 1.1; o = np.zeros(int(SR * d))
    for _ in range(60):
        s = rng.exponential(.14); n = int(.25 * SR); i = int(s * SR)
        if i + n >= len(o): continue
        o[i:i + n] += np.sin(2 * np.pi * rng.uniform(2300, 9000) * t(.25)[:n]) * np.exp(-t(.25)[:n] * rng.uniform(18, 60)) * rng.uniform(.2, 1)
    return norm(o) + .5 * hp(noise(d), 4000) * np.exp(-t(d) * 25)

def camera():
    T = t(.12); c = bp(noise(.12), 1500, 8000) * np.exp(-T * 60)
    return mix((c, 0, 1), (c, .075, .8), (c, .21, 1), (c, .285, .8))

def pop():
    T = t(.12); return fade(np.sin(sweep(300 + 900 * T / .12)) * np.exp(-T * 22), .002, .02)

def tick():
    T = t(.07); return norm(lp(noise(.07), 2500) * np.exp(-T * 90)) + np.sin(2 * np.pi * 240 * T) * np.exp(-T * 60)

def whoosh():
    d = .5; T = t(d); x = noise(d); e = np.sin(np.pi * T / d) ** 2
    return bp(x, 500, 2500) * e + hp(x, 3500) * e ** 3 * .6

def levelup():
    return reverb(mix(*[(fade(sq(2 * np.pi * f * t(.09)) * .6, .002, .02), i * .075, 1) for i, f in enumerate((523, 659, 784, 1047, 1319, 1568, 2093))]), .5, .2)

def oiia():
    """Die Katze dreht sich. Formant-Synth statt Sprachausgabe."""
    vow = {'o': (430, 820), 'i': (290, 2350), 'a': (820, 1350), 'u': (320, 750)}
    o = []; s = 0
    for k, v in enumerate('oiiaioiiiaioiia'):
        d = .115; T = t(d); f = (440, 523, 587, 659, 523)[k % 5] * (1 + .03 * np.sin(2 * np.pi * 9 * T))
        src = saw(sweep(f)); a, b = vow[v]
        o.append((fade(norm(bp(src, a * .8, a * 1.25) * 1.2 + bp(src, b * .85, b * 1.15)), .008, .02), s, 1)); s += .125
    return mix(*o)


# ---------- Phonk-Loop: 128 BPM, 4 Takte, läuft nahtlos ----------
def phonk():
    bpm = 128; beat = 60 / bpm; bars = 4; n = int(round(SR * beat * 4 * bars)); o = np.zeros(n)
    def put(x, b, g):
        i = int(b * beat * SR) % n; m = min(len(x), n - i); o[i:i + m] += x[:m] * g
        if m < len(x): r = x[m:][:i]; o[:len(r)] += r * g
    def cow(f):
        T = t(.26); return bp(sq(2 * np.pi * f * T) + sq(2 * np.pi * f * 1.482 * T), 450, 6000) * np.exp(-T * 13)
    def kick():
        T = t(.4); return dist(np.sin(sweep(46 + 170 * np.exp(-T * 32))) * np.exp(-T * 7) * 2, 2)
    def bass(f, d):
        T = t(d); return fade(dist(np.sin(sweep(f * (1 + .6 * np.exp(-T * 30)))) * 3, 2.4), .005, .06)
    def clap():
        T = t(.2); return bp(noise(.2), 900, 5000) * np.exp(-T * 24)
    def hat(): return hp(noise(.05), 7000) * np.exp(-t(.05) * 80)
    mel = [(0, 554), (.75, 554), (1.5, 659), (2, 554), (2.75, 494), (3.25, 440), (3.5, 494),
           (4, 554), (4.75, 554), (5.5, 740), (6, 659), (6.75, 554), (7.25, 494), (7.5, 415)]
    for rep in (0, 8):
        for b, f in mel: put(cow(f), rep + b, .42)
    for bar in range(bars):
        b = bar * 4
        for k in (0, .75, 1.5, 2.5, 3.25): put(kick(), b + k, .8)
        for k in (1, 3): put(clap(), b + k, .8)
        for k in np.arange(0, 4, .5): put(hat(), b + k + .25, .22)
        r = (69.3, 69.3, 55, 61.7)[bar]
        put(bass(r, beat * 1.4), b, .42); put(bass(r, beat * .7), b + 1.5, .42); put(bass(r * 1.122, beat * 1.2), b + 2.5, .42)
    return dist(o, 1.15)


# ---------- Stimmen ----------
def v_rook():
    a = say('the', 'flite', voice='rms', shift=.8, stretch=1.3)
    b = say('rook', 'flite', voice='rms', shift=.78, stretch=5.5)
    T = np.arange(len(b)) / SR; b = b * (1 + .18 * np.sin(2 * np.pi * 7 * T))
    return scream(mix((a, 0, .8), (norm(b), len(a) / SR + .03, 1)), 7, 1.8, .38)

def v(text, gain=3, rev=.7, m=.2, **k): return lambda: scream(say(text, **k), gain, rev, m)

SOUNDS = dict(
    boom=boom, explosion=explosion, nuke=nuke, airhorn=airhorn, siren=siren, fart=fart, fart2=lambda: fart(.28, 150), fart3=fart_long,
    boing=boing, slideup=slide, slidedown=lambda: slide(False), flush=flush, pipe=pipe, bonk=bonk, brick=brick, hitmarker=hitmarker,
    sparkle=sparkle, quack=quack, neigh=neigh, gallop=gallop, plane=plane, laser=laser, error=error, trombone=trombone, violin=violin,
    fanfare=fanfare, glass=glass, camera=camera, pop=pop, tick=tick, whoosh=whoosh, levelup=levelup, oiia=oiia, phonk=phonk,
    v_rook=v_rook,
    v_moai=v('rook', 4, 2.4, .5, engine='flite', voice='rms', shift=.5, stretch=2.6),
    v_bruh=v('bruh', 3, .5, .15, engine='flite', voice='rms', shift=.68, stretch=1.7),
    v_enpassant=v('en passant!', 6, 1.5, .35, lang='fr-FR', speed=80, shift=1.05, stretch=1.35),
    v_forced=v('Nein! En passant ist Pflicht!', 5, .8, .2, lang='de-DE', speed=105, shift=.9),
    v_holyhell=v('holy hell!', 6, 1.4, .35, engine='flite', voice='rms', shift=1.1, stretch=1.35),
    v_google=v('google en passant', 2, .4, .1, speed=95),
    v_skibidi=v('skibbidy dop dop dop, yes yes', 4, .6, .2, speed=135, shift=1.35),
    v_sigma=v('sigma', 5, 1.8, .4, engine='flite', voice='rms', shift=.62, stretch=1.6),
    v_slay=v('slaaaay!', 4, 1.2, .3, speed=60, shift=1.3, stretch=1.4),
    v_capu=v('ballerina cappuccina, mi mi mi mi', 3, .7, .2, lang='it-IT', speed=125, shift=1.2),
    v_bombardiro=v('bombardiro bishopilo!', 5, 1.2, .3, lang='it-IT', speed=110, shift=.72),
    v_tralala=v('tralalero tralala', 4, .9, .25, lang='it-IT', speed=125, shift=.9),
    v_damage=v('emotional damage!', 6, 1.3, .32, engine='flite', voice='awb', shift=1.1, stretch=1.15),
    v_schach=v('Schach!', 6, 1.2, .32, lang='de-DE', speed=75, shift=.82, stretch=1.3),
    v_matt=v('Schach matt! Geh Gras anfassen.', 5, 1.6, .3, lang='de-DE', speed=95, shift=.8),
    v_ohio=v('only in Ohio', 4, 1.6, .4, engine='flite', voice='rms', shift=.7, stretch=1.2),
    v_aura=v('minus tausend Aura', 4, .7, .2, lang='de-DE', speed=100, shift=.85),
    v_cooking=v('let him cook', 4, .9, .25, engine='flite', voice='awb', shift=.9),
    v_castle=v('Umzug!', 6, 1, .3, lang='de-DE', speed=80, shift=1.1, stretch=1.3),
    v_zombie=v('actual zombie', 5, 1.6, .4, engine='flite', voice='rms', shift=.75, stretch=1.2),
    v_lag=v('Verbindung unterbrochen', 2, .3, .1, lang='de-DE', speed=95),
    v_australia=v('Australien!', 5, 1, .3, lang='de-DE', speed=80, shift=1.15),
    v_patt=v('Patt. Bruder, was war das.', 3, .6, .2, lang='de-DE', speed=90, shift=.85),
)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[1:] or SOUNDS:
        x = norm(np.nan_to_num(SOUNDS[name]()))
        with tempfile.NamedTemporaryFile(suffix='.wav') as f:
            wavfile.write(f.name, SR, (x * 32767).astype(np.int16))
            # der Loop bleibt WAV-genau lang: ogg/mp3-Padding schneidet audio.js weg
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-ac', '1', '-b:a', '96k', f'{OUT}/{name}.mp3'], check=True)
        print(f'{name:14s} {len(x)/SR:5.2f}s')
