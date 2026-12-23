#!/usr/bin/env python3
"""Rendert alle Kill-Clips der Reihe nach (wichtigste zuerst) und packt sie nach videos/.

  BRAINROT_ASSETS=... python3 render_all.py <frame-ordner> [parallel=2]
Fertige Clips werden übersprungen, abgebrochene an der richtigen Stelle fortgesetzt.
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'videos')
NAME = dict(p='pawn', r='rook', n='knight', b='bishop', q='queen', k='king')

def jobs():
    for a, v in (('w', 'b'), ('b', 'w')):
        for t in 'rnqpbk': yield NAME[t], a + t, v + 'p'
        yield 'enpassant', a + 'p', v + 'p'
        yield 'mate', 'xx', v + 'k'
        yield 'promote', a + 'p', a + 'q'
    for v in 'nbqr':                       # weitere Opfer
        for t in 'pnbrqk':
            for a, b in (('w', 'b'), ('b', 'w')): yield NAME[t], a + t, b + v

def index():
    n = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.mp4'))
    json.dump(n, open(os.path.join(OUT, 'index.json'), 'w'), indent=0)

def blend(d):
    from PIL import Image
    n = sorted(int(f[:4]) for f in os.listdir(d) if f.endswith('.jpg'))
    for f in range(1, n[-1]):
        if f not in n: Image.blend(Image.open(f'{d}/{f-1:04d}.jpg'), Image.open(f'{d}/{f+1:04d}.jpg'), .5).save(f'{d}/{f:04d}.jpg', quality=95)

def run(j):
    s, a, v = j; n = f'{s}_{a}x{v}'; mp4 = os.path.join(OUT, n + '.mp4'); fr = os.path.join(sys.argv[1], n)
    if os.path.exists(mp4): return
    with open(fr + '.log', 'w') as log:
        r = subprocess.run(['nice', '-n', '12', sys.executable, os.path.join(HERE, 'kills.py'), s, a, v, fr], stdout=log, stderr=log)
    if r.returncode and not os.path.exists(fr): return print('FEHLER', n, flush=True)
    blend(fr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', fr + '/%04d.jpg', '-vf', 'noise=alls=5:allf=t', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4 + '.tmp.mp4'], check=True)
    os.rename(mp4 + '.tmp.mp4', mp4); index(); print('FERTIG', n, os.path.getsize(mp4) // 1024, 'KB', flush=True)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); os.makedirs(sys.argv[1], exist_ok=True)
    with ThreadPoolExecutor(int(sys.argv[2]) if len(sys.argv) > 2 else 2) as ex: list(ex.map(run, jobs()))
