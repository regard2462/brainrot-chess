#!/usr/bin/env python3
"""Rendert alle Kill-Clips der Reihe nach (wichtigste zuerst) und packt sie nach videos/.

  BRAINROT_ASSETS=... python3 render_all.py <frame-ordner> [parallel=2]
Fertige Clips werden übersprungen, abgebrochene an der richtigen Stelle fortgesetzt.
"""
import json, os, shutil, subprocess, sys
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

def between(a, b):
    """Bild zwischen a und b: beide entlang des optischen Flusses halb aufeinander zu schieben."""
    import cv2, numpy as np
    ga, gb = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), cv2.cvtColor(b, cv2.COLOR_BGR2GRAY)
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); h, w = ga.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    m = [cv2.remap(i, x - f[..., 0] / 2, y - f[..., 1] / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for i, f in ((a, d.calc(ga, gb, None)), (b, d.calc(gb, ga, None)))]
    return cv2.addWeighted(m[0], .5, m[1], .5, 0)

def fill(d, out):
    """Kopiert alle Bilder nach out und ergänzt die ausgelassenen. Der Render-Ordner bleibt unverändert."""
    import cv2
    shutil.rmtree(out, ignore_errors=True); os.makedirs(out); n = sorted(int(f[:4]) for f in os.listdir(d) if f.endswith('.jpg'))
    for f in range(1, n[-1] + 1):
        if f in n: shutil.copy(f'{d}/{f:04d}.jpg', out)
        else: cv2.imwrite(f'{out}/{f:04d}.jpg', between(cv2.imread(f'{d}/{f-1:04d}.jpg'), cv2.imread(f'{d}/{f+1:04d}.jpg')), [cv2.IMWRITE_JPEG_QUALITY, 95])

def run(j):
    s, a, v = j; n = f'{s}_{a}x{v}'; mp4 = os.path.join(OUT, n + '.mp4'); fr = os.path.join(sys.argv[1], n)
    if os.path.exists(mp4): return
    with open(fr + '.log', 'w') as log:
        r = subprocess.run(['nice', '-n', '12', sys.executable, os.path.join(HERE, 'kills.py'), s, a, v, fr], stdout=log, stderr=log)
    if r.returncode and not os.path.exists(fr): return print('FEHLER', n, flush=True)
    if r.returncode: return print('ABGEBROCHEN', n, flush=True)
    fill(fr, fr + '.voll')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', fr + '.voll/%04d.jpg', '-vf', 'noise=alls=5:allf=t', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4 + '.tmp.mp4'], check=True)
    os.rename(mp4 + '.tmp.mp4', mp4); index(); shutil.rmtree(fr + '.voll'); print('FERTIG', n, os.path.getsize(mp4) // 1024, 'KB', flush=True)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); os.makedirs(sys.argv[1], exist_ok=True)
    with ThreadPoolExecutor(int(sys.argv[2]) if len(sys.argv) > 2 else 2) as ex: list(ex.map(run, jobs()))
