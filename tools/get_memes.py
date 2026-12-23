#!/usr/bin/env python3
"""Holt die echten Meme-Clips von myinstants.com, schneidet sie zu und gleicht die Lautstärke an.
Schreibt sounds/memes/*.mp3, list.js und QUELLEN.md.   Aufruf: python3 tools/get_memes.py [cache-ordner]"""
import os, subprocess, sys
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/brainrot-clips'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sounds', 'memes')
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36'
# gruppe: [(name, quelldatei, start, dauer, beschreibung)]
M = {
 'rook': [('rook1', 'the-roooook', .2, 2.6, 'Levy Rozman (GothamChess): THE ROOOOK'), ('rook2', 'the-roooooook', 0, 3.3, 'Levy Rozman: THE ROOOOOOOK'), ('rook3', 'the-rookk', 0, 3.3, 'Levy Rozman: THE ROOKK'),
          ('rook4', 'the-roooooooookkkk', 0, 3.2, 'Levy Rozman: THE ROOOOOOOOOOKKKK'), ('rook5', 'sacrifices-the-rook', 0, 1.64, 'Levy Rozman: ... THE ROOK')],
 'rooksac': [('rooksac', 'he-sacrifices-the-rook', 0, 6.5, 'Levy Rozman: He sacrifices THE ROOK')],
 'brilliant': [('brilliant', 'brilliant-gothamchess', 0, 1.6, 'Levy Rozman: Brilliant!'), ('yes', 'chess-brilliant', 0, 1.69, 'Brilliant-Move-Jubel')],
 'mate': [('mated', 'gotham-chess-mate', 0, 11.6, "Levy Rozman: It's over. He got mated")],
 'confused': [('confused', 'levy-confusion', 0, 4.9, 'Levy Rozman: No. Yes. No. Yes. What?')],
 'queen': [('queen', 'the-queen', 0, 1.48, 'THE QUEEN')],
 'holyhell': [('holyhell', 'holy-hell', 0, 1.82, 'Holy hell!')],
 'vine': [('vine', 'vine-boom', 0, 1.3, 'Vine Boom')],
 'bruh': [('bruh', 'bruh-sound-effect_WstdzdM', 0, .86, 'Bruh')],
 'pipe': [('pipe', 'metal-pipe-clang', 0, 2.8, 'Metal Pipe Falling')],
 'oiia': [('oiia', 'oiia-oiia-sound', .3, 2.2, 'OIIA-Katze')],
 'tralala': [('tralala1', 'tralalero-tra-la-la', 0, 1.56, 'Tralalero Tralala'), ('tralala2', 'tralalero-tralala-meme_R8mqoQo', 0, 1.63, 'Tralalero Tralala')],
 'bombardiro': [('bombardiro', 'bombardiro-crocodilo-short_tTRuHCY', 0, 2.35, 'Bombardiro Crocodilo')],
 'cappuccina': [('cappuccina', 'ballerina-cappuccina', 0, 4.8, 'Ballerina Cappuccina')],
 'tungtung': [('tungtung', 'tung-tung-sahur', .1, 3.0, 'Tung Tung Tung Sahur')],
 'skibidi': [('skibidi', 'skibidi-toilet', .3, 2.8, 'Skibidi Toilet')],
 'damage': [('damage', 'emotional-damage-meme', 0, 3.3, 'Emotional Damage')],
 'sigma': [('whatsigma', 'erm-what-the-sigma_su7GnzC', 0, 1.44, 'Erm, what the sigma')],
 'chad': [('chad', 'gigachad-theme-music', 0, 4.2, 'Gigachad-Thema')],
 'sus': [('sus', 'among-us-role-reveal-sound', 0, 4.4, 'Among Us Role Reveal')],
 'airhorn': [('airhorn', 'mlg-airhorn', 0, 2.6, 'MLG Airhorn')],
 'fah': [('fah', 'original-fah', 0, 1.96, 'FAHHH')],
 'violin': [('sadviolin', 'meme-violin-sad-violin', 0, 4.6, 'Sad Violin')],
 'winerror': [('winerror', 'windows-error-sound_9PcNR0C', 0, 1.0, 'Windows Error')],
 'wilhelm': [('wilhelm', 'wilhelmscream', 0, 1.07, 'Wilhelmsschrei')],
 'fart': [('fart', 'fart-meme-sound', 0, 1.95, 'Fart')],
 'cook': [('cook', 'let-him-cook-now', 0, 3.4, 'Let him cook')],
 'ohio': [('ohio', 'only-in-ohio', 0, 4.2, 'Only in Ohio')],
 'neigh': [('neigh', 'e-animal-horse-neigh-short', 0, 2.2, 'Wiehern')],
 'eyebrow': [('eyebrow', 'vine-boom-meme-the-rock-eyebrow', 0, 3.0, 'Augenbraue mit Boom')],
 'getout': [('getout', 'get-out-meme', 0, 1.03, 'GET OUT')],
 'tbc': [('tbc', 'to-be-continued-meme', 0, 7.5, 'To be continued')],
 'fbi': [('fbi', 'fbi-open-up-sfx', 0, 2.0, 'FBI open up')],
 'nope': [('nope', 'tf2-engineer-nope_tLeT7tF', 0, .41, 'Nope')],
 'bonk': [('bonk', 'bonk-meme', 0, .47, 'Bonk')],
 'hit': [('hit', 'hitmarker_2', 0, .1, 'Hitmarker')],
 'yippee': [('yippee', 'yippee-tbh', 0, 1.0, 'Yippee')],
 'bell': [('bell', 'taco-bell-bong-meme-mp3', 0, 1.9, 'Taco-Bell-Bong')],
 'nuke': [('nukealarm', 'nuke-alarm', 0, 4.0, 'Nuklearalarm')],
 'quack': [('quack', 'duck-sound-meme', 0, .2, 'Quack')],
 'moai': [('moai', 'moai', 0, 3.0, 'Moai')],
 'huh': [('huh', 'huh-cat-meme', 0, .33, 'Huh?')],
 'wasted': [('wasted', 'gta-v-death-sound-effect-102', 0, 5.5, 'Wasted')],
 'directed': [('directed', 'directed-by-robert-b_voI2Z4T', 0, 7.0, 'Directed by')],
 'jockey': [('jockey', 'chicken-jockey', 0, 2.3, 'Chicken Jockey')],
 'flush': [('flush', 'toilet_flush', 0, 3.2, 'Klospülung')],
 'yeehaw': [('yeehaw', 'nuagghhhh-scream_H3TDo14', 0, 3.4, 'Schrei')],
 'rizz': [('rizz', 'rizz-sound-effect', 0, 1.93, 'Rizz')],
 'sixseven': [('sixseven', 'brain-rot-67', 0, 1.03, '6 7')],
 'coffin': [('coffin', 'astronomia_hBO3e8P', 0, 8.0, 'Coffin Dance')],
 'phonk': [('memephonk', 'loud-trollface-phonk_YUYnsos', 0, 13.7, 'Trollface-Phonk')],
}
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
src = ['# Quellen der Meme-Clips', '', 'Alle Clips stammen von myinstants.com. Die Rechte liegen bei den jeweiligen Urhebern.', '', '| Datei | Clip | Quelle |', '|---|---|---|']
for g, l in M.items():
    for name, f, a, d, desc in l:
        raw = f'{CACHE}/{f}.mp3'; url = f'https://www.myinstants.com/media/sounds/{f}.mp3'
        if not os.path.exists(raw): subprocess.run(['curl', '-sf', '-A', UA, '-m', '40', '-o', raw, url], check=True)
        fade = min(.12, d / 4)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(d), '-i', raw, '-ac', '1', '-ar', '44100', '-map_metadata', '-1', '-af',
                        f'silenceremove=start_periods=1:start_threshold=-45dB,dynaudnorm=p=0.9:m=8:g=5,volume=-1.5dB,areverse,afade=t=in:d={fade},areverse', '-b:a', '96k', f'{OUT}/{name}.mp3'], check=True)
        src.append(f'| {name}.mp3 | {desc} | {url} |')
js = '// Erzeugt von tools/get_memes.py\nexport const MEMES = {\n' + ''.join(f"  {g}: [{', '.join(repr(x[0]) for x in l)}],\n" for g, l in M.items()) + '};\nexport const LABELS = {\n' + ''.join(f'  {x[0]}: {x[4]!r},\n' for l in M.values() for x in l) + '};\n'
open(f'{OUT}/list.js', 'w').write(js); open(f'{OUT}/QUELLEN.md', 'w').write('\n'.join(src) + '\n')
print(sum(len(l) for l in M.values()), 'Clips')
