// 3D-Killcam: vorgerenderte Blender-Clips, Ton wird live dazugemischt.
import { fx, anim, sleep } from './fx.js';
import { play, meme, say, hush, warm, warmMeme } from './audio.js';
const box = document.querySelector('#cine'), v = document.querySelector('#cineV'), txt = document.querySelector('#cineText'), rec = box.querySelector('.rec'), btn = document.querySelector('#cineSkip');
const SCENE = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
let have = new Set(); const ahead = new Map(); export const seen = new Set();
export const ready = fetch(new URL('../videos/index.json', import.meta.url)).then(r => r.json()).then(l => { have = new Set(l); }).catch(() => {});

export const nameFor = m => m.flags.includes('e') ? `enpassant_${m.color}px${m.color === 'w' ? 'b' : 'w'}p` : `${SCENE[m.piece]}_${m.color}${m.piece}x${m.color === 'w' ? 'b' : 'w'}${m.captured}`;
export const has = n => have.has(n);
const url = n => new URL(`../videos/${n}.mp4`, import.meta.url).href;
export function prefetch(n) { if (have.has(n) && !ahead.has(n)) { if (ahead.size > 14) ahead.delete(ahead.keys().next().value); ahead.set(n, fetch(url(n)).then(r => r.ok ? r.blob() : null).then(b => b && URL.createObjectURL(b)).catch(() => null)); } }

// [Sekunde, Aktion]
const S = (n, o) => () => play(n, o), M = (n, o) => () => meme(n, o), X = (t, o) => () => fx.shout(t, { into: txt, size: 9, hold: 1100, ...o });
const CUES = {
  rook: ['TURM AUS DEM ORBIT', [[.35, S('slidedown', { rate: .7 })], [.75, S('plane', { rate: 1.4 })], [1.08, S('boom')], [1.08, S('explosion')], [1.1, S('glass')], [1.12, M('vine', { bus: 'fx' })], [1.2, M('rook')], [1.25, X('THE ROOOOOK', { color: '#ffe600', hold: 1700, style: 'grow' })], [3.1, S('tick')]]],
  knight: ['ROUNDHOUSE', [[0, S('gallop')], [.45, M('neigh')], [.95, S('whoosh', { rate: .7 })], [1.48, S('bonk')], [1.48, S('glass')], [1.5, S('explosion', { vol: .7 })], [1.55, M('wilhelm')], [1.65, X('PFERDETRITT', { color: '#ff9b2f' })], [3.2, S('gallop', { rate: 1.3 })]]],
  bishop: ['EIN SCHNITT', [[.2, X('*teleportiert sich hinter dich*', { size: 5, hold: 700 })], [.85, S('laser', { rate: 2.2 })], [1, S('whoosh', { rate: 1.7 })], [1, S('pipe', { rate: 2, vol: .35 })], [2.1, S('pop')], [2.3, S('pop', { rate: .8 })], [2.4, M('bruh')], [2.5, X('NICHTS PERSÖNLICHES, KLEINER', { size: 6, hold: 1000 })], [3.3, S('glass', { vol: .7 })], [3.4, S('brick', { rate: 1.3 })]]],
  queen: ['TELEKINESE', [[.2, S('sparkle', { rate: .6 })], [.5, S('slideup', { rate: .5, vol: .5 })], [1.55, S('glass')], [1.9, S('siren', { rate: .5, vol: .25 })], [2.55, S('whoosh', { rate: .6 })], [2.9, S('nuke')], [2.9, S('boom')], [3, () => say('v_slay')], [3.05, X('GELÖSCHT', { color: '#ff62c8' })]]],
  king: ['BONK', [[.2, () => meme('chad')], [1.05, S('whoosh', { rate: .7 })], [1.32, S('bonk')], [1.32, S('boom')], [1.33, M('bonk', { bus: 'fx' })], [1.34, S('glass')], [1.36, S('explosion', { vol: .7 })], [1.45, X('BONK', { size: 16, color: '#ffe600' })], [2.1, M('fah')]]],
  pawn: ['KEVIN HAT EINE KANONE', [[0, S('gallop', { rate: .6, vol: .5 })], [.3, M('cook')], [.35, S('laser', { rate: .3, vol: .2 })], [1.4, S('explosion')], [1.4, S('boom')], [1.5, S('glass')], [1.52, S('nuke', { vol: .6, rate: 1.4 })], [1.6, M('yeehaw')], [1.7, X('SCHÖNE GRÜSSE', { color: '#ff9b2f' })]]],
  enpassant: ['PFLICHT IST PFLICHT', [[.4, S('slidedown', { rate: .8 })], [1.15, S('brick')], [1.15, S('boom')], [1.17, S('explosion', { vol: .7 })], [1.2, S('glass')], [1.35, M('holyhell')], [1.4, X('HOLY HELL', { size: 14, color: '#ff1744', hold: 1500 })], [2.8, S('boing')], [3.42, S('bonk')], [3.45, M('yippee')], [3.45, X('GOOGLE EN PASSANT', { size: 8, hold: 500 })]]],
  mate: ['DIE ENTE RICHTET', [[.1, M('nuke', { vol: .5 })], [.7, S('slidedown', { rate: .55 })], [1.56, S('boom')], [1.56, S('nuke')], [1.58, S('glass')], [1.6, S('quack', { rate: .45, vol: 1.3 })], [1.75, X('SCHACHMATT', { size: 13, color: '#ffe600', hold: 1900 })], [1.9, M('mate')], [4, S('quack', { rate: .6 })]]],
  promote: ['GLOW UP', [[.2, S('sparkle', { rate: .7 })], [.5, S('slideup', { rate: .42 })], [1.9, S('explosion')], [1.92, S('levelup')], [1.95, M('queen')], [2, X('GLOW UP', { size: 14, color: '#ffe600' })], [2.75, S('boom')], [2.8, M('yippee')]]],
};
const VOX = { rook: ['rook'], knight: ['neigh', 'wilhelm'], bishop: ['bruh'], king: ['chad', 'fah'], pawn: ['cook', 'yeehaw'], enpassant: ['holyhell', 'yippee'], mate: ['nuke', 'mate'], promote: ['queen', 'yippee'] };

/** Spielt den Clip. Liefert true, wenn er lief. */
export async function roll(n) {
  if (!have.has(n)) return false; prefetch(n); const k = n.split('_')[0]; seen.add(n); warm('glass', 'nuke', 'brick', 'plane', 'gallop', 'laser', 'levelup', 'quack', 'pipe'); VOX[k]?.forEach(warmMeme);
  const src = await Promise.race([ahead.get(n), sleep(4500)]) || (ahead.delete(n), null); if (!src) return false;
  v.src = src; v.playbackRate = 1; const timers = []; let stop; const end = new Promise(r => { stop = r; });
  const ok = await new Promise(r => { v.oncanplay = () => r(true); v.onerror = () => r(false); setTimeout(() => r(v.readyState >= 2), 2500); }); v.oncanplay = null; if (!ok) return false;
  rec.textContent = 'KILLCAM: ' + CUES[k][0]; txt.textContent = ''; box.hidden = false; anim(box, [{ clipPath: 'inset(50% 0)' }, { clipPath: 'inset(0)' }], { duration: 160 });
  const skip = () => stop('skip'), key = e => { if (['Escape', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); skip(); } };
  box.onclick = skip; addEventListener('keydown', key, true); v.onended = () => stop('end'); v.onerror = () => stop('err');
  try { await v.play(); } catch { stop('err'); }
  // Ton hängt an der Videozeit, nicht an der Uhr. Ruckelt das Video, wartet der Ton.
  const cues = [...CUES[k][1]]; let guard = performance.now(); const tick = setInterval(() => { while (cues.length && v.currentTime >= cues[0][0]) cues.shift()[1](); if (performance.now() - guard > 12000) stop('zeit'); }, 16);
  const why = await end; clearInterval(tick); removeEventListener('keydown', key, true); v.pause(); if (why === 'skip') hush();
  await anim(box, [{ opacity: 1 }, { opacity: 0 }], { duration: 140 }); box.hidden = true; txt.textContent = ''; v.removeAttribute('src'); v.load(); return true;
}
