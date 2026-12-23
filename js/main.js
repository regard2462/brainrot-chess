import { Chess, legalMoves, epForced, findMove, hangs, VALUE } from './rules.js';
import { think } from './bot.js';
import { pieceSVG, pieceName, KIND } from './pieces.js';
import * as A from './audio.js';
import { fx, fxState, anim, pick, sleep, rnd } from './fx.js';
import { moveFigure, moveCrate, yeetVictim } from './movers.js';
import * as chat from './chat.js';
import * as cine from './cine.js';
import * as runner from './runner.js';
import { random as randomEvent, sprite, BRICK, EVENTS } from './events.js';
import { MEMES, LABELS } from '../sounds/memes/list.js';

const $ = s => document.querySelector(s), board = $('#board'), stage = $('#stage'), statusEl = $('#status');
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, NUM = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
const STAGES = [[110, 'Serious club chess'], [80, 'IT BEGINS'], [45, 'BRAIN: LEAVING SOON'], [10, 'FULLY COOKED'], [-1e9, 'ONLY OHIO LEFT']];

let chess, map, hist, flip, busy = false, over = true, picked = null, mode = 'npc', me = 'w', iq = 130, rot = 0, aura = { w: 0, b: 0 }, gone = { w: [], b: [] }, gen = 0, epWarned = 0;
const opts = { cine: 'all', calm: fxState.calm, badges: false, sound: true, music: true, mode: 'npc', side: 'w' };
try { Object.assign(opts, JSON.parse(localStorage.getItem('brainrot-chess') || '{}')); } catch {}
const saveOpts = () => { try { localStorage.setItem('brainrot-chess', JSON.stringify(opts)); } catch {} };

// A running game survives a reload. It is saved after every finished move.
const KEEP = 'brainrot-game';
try { const old = localStorage.getItem('brainrot-partie'); if (old) { localStorage.setItem(KEEP, old); localStorage.removeItem('brainrot-partie'); } } catch {}   // key used by early versions
function keep() { try { if (over || !hist.length) localStorage.removeItem(KEEP); else localStorage.setItem(KEEP, JSON.stringify({ mode, me, hist, now: snap() })); } catch {} }
function kept() { try { const k = JSON.parse(localStorage.getItem(KEEP)); return k?.hist?.length ? k : null; } catch { return null; } }

// ---------- Board ----------
const FILES = 'abcdefgh', sqAt = (r, c) => flip ? FILES[7 - c] + (r + 1) : FILES[c] + (8 - r);
const posOf = s => { const f = FILES.indexOf(s[0]), r = 8 - s[1]; return flip ? [7 - r, 7 - f] : [r, f]; };
const sqEl = s => board.querySelector(`[data-sq="${s}"]`);

function drawBoard() {
  board.querySelectorAll('.sq').forEach(e => e.remove());
  const f = document.createDocumentFragment();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const b = document.createElement('button'), s = sqAt(r, c); b.className = 'sq' + ((r + c) % 2 ? ' d' : ''); b.dataset.sq = s; b.tabIndex = r === 7 && c === 0 ? 0 : -1; b.setAttribute('role', 'gridcell');
    if (c === 0) b.insertAdjacentHTML('beforeend', `<i class="r">${s[1]}</i>`); if (r === 7) b.insertAdjacentHTML('beforeend', `<i class="f">${s[0]}</i>`); f.append(b);
  }
  board.prepend(f); label();
}
function label() { board.querySelectorAll('.sq').forEach(b => { const p = map?.get(b.dataset.sq); b.setAttribute('aria-label', b.dataset.sq + (p ? `, ${KIND[p.type]} ${p.color === 'w' ? 'White' : 'Black'}, ${pieceName(p.color, p.type, p.v)}` : ', empty')); }); }
function place(p, s) { const [r, c] = posOf(s); p.el.style.left = c * 12.5 + '%'; p.el.style.top = r * 12.5 + '%'; }
function make(color, type, v) {
  const el = document.createElement('div'); el.className = 'piece idle ' + color; el.innerHTML = `<div class="body">${pieceSVG(color, type, v)}</div><span class="badge">${GLYPH[type]}</span>`;
  el.firstChild.style.animationDelay = -rnd(0, 3) + 's'; return { el, body: el.firstChild, color, type, v };
}
function setup(list) {
  board.querySelectorAll('.piece').forEach(e => e.remove()); map = new Map();
  for (const [s, color, type, v] of list) { const p = make(color, type, v); map.set(s, p); place(p, s); board.append(p.el); }
}
const startList = () => chess.board().flat().filter(Boolean).map(p => [p.square, p.color, p.type, FILES.indexOf(p.square[0])]);
const snap = () => ({ list: [...map].map(([s, p]) => [s, p.color, p.type, p.v]), iq, aura: { ...aura }, gone: { w: [...gone.w], b: [...gone.b] } });

// ---------- Display ----------
const human = c => mode === 'two' || c === me;
const BOT = { npc: 'NPC bot', mid: 'Mid bot', sigma: 'Sigma bot' };
function hud() {
  const top = flip ? 'w' : 'b', bot = flip ? 'b' : 'w', turn = chess?.turn();
  for (const [id, c] of [['#pTop', top], ['#pBottom', bot]]) {
    const e = $(id); e.querySelector('.who').textContent = (c === 'w' ? 'White' : 'Black') + (mode === 'two' ? '' : c === me ? ' (you)' : ` (${BOT[mode]})`); e.classList.toggle('on', !over && turn === c);
    e.querySelector('.aura b').textContent = aura[c].toLocaleString('en-US'); const d = e.querySelector('.dead'); if (d.childElementCount !== gone[c].length) d.innerHTML = gone[c].map(([k, t, v]) => `<span title="${pieceName(k, t, v)}">${pieceSVG(k, t, v)}</span>`).join('');
  }
  $('#iqNum').textContent = iq; $('#iqFill').style.width = Math.max(0, Math.min(100, iq / 1.3)) + '%';
  board.querySelectorAll('.last,.chk,.ep').forEach(e => e.classList.remove('last', 'chk', 'ep'));
  const l = hist?.at(-1)?.move; if (l) { sqEl(l.from)?.classList.add('last'); sqEl(l.to)?.classList.add('last'); }
  if (chess && !over) {
    if (chess.isCheck()) for (const [s, p] of map) if (p.type === 'k' && p.color === turn) sqEl(s).classList.add('chk');
    if (epForced(chess)) legalMoves(chess).forEach(m => { sqEl(m.from).classList.add('ep'); sqEl(m.to).classList.add('ep'); });
  }
  $('#moveList').innerHTML = ''; for (let i = 0; i < (hist?.length || 0); i += 2) { const li = document.createElement('li'); li.textContent = hist[i].move.san + (hist[i + 1] ? '  ' + hist[i + 1].move.san : ''); $('#moveList').append(li); } $('#moveList').scrollTop = 1e6;
  $('#btnUndo').disabled = busy || !hist?.length; label();
}
function status(t, warn = false) { statusEl.textContent = t; statusEl.classList.toggle('warn', warn); }
function turnText() {
  if (over) return; const w = chess.turn() === 'w' ? 'White' : 'Black';
  if (epForced(chess)) return status(human(chess.turn()) ? 'EN PASSANT IS FORCED. You have no choice.' : 'En passant is forced. For bots, too.', true);
  if (!human(chess.turn())) return status(pick(rot ? ['Bot is cooking …', 'Bot is asking its mom …', 'Bot is loading (3 brain cells active) …'] : ['Your opponent is thinking.']));
  status(chess.isCheck() ? `${w} is in check. Do something.` : rot ? `${w} is up. No pressure.` : `${w} to move.`);
}
function give(c, n) { aura[c] += n; const e = (c === (flip ? 'w' : 'b') ? $('#pTop') : $('#pBottom')).querySelector('.aura').getBoundingClientRect(); fx.text(e.left + 20, e.top, (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('en-US') + ' AURA', n > 0 ? '#35ff7a' : '#ff1744', 30); }
async function dumber(n) {
  iq -= n; const s = STAGES.findIndex(([m]) => iq >= m); if (s === rot) return; const up = s > rot; rot = s; document.body.dataset.rot = s; if (s) runner.start(); A.setMusic(s >= 2 ? 'phonk' : null); $('#chatTitle').textContent = ['Audience', 'Audience?', 'Live chat', 'LIVE CHAT', 'CHAT IS COOKED'][s];
  if (!up) return; fx.flash('#fff', 350); fx.shake(24, 700); A.play('levelup', { rate: 1.2 - s * .15 }); A.play('glass'); await fx.shout(STAGES[s][1], { size: 13, hold: 1200, sub: `Room IQ: ${iq}`, color: ['#fff', '#ffe600', '#35ff7a', '#ff62c8', '#ff9b2f'][s] });
}

// ---------- Input ----------
function unpick() { picked = null; board.querySelectorAll('.can,.cap,.sel').forEach(e => e.classList.remove('can', 'cap', 'sel')); board.querySelectorAll('.picked').forEach(e => e.classList.remove('picked')); }
function select(s) {
  unpick(); const p = map.get(s); picked = s; sqEl(s).classList.add('sel'); p.el.classList.add('picked'); A.play('pop', { rate: 1.1 + NUM[p.type] * .1 });
  for (const m of legalMoves(chess).filter(m => m.from === s)) { const e = sqEl(m.to); e.classList.add('can'); if (m.captured) { e.classList.add('cap'); if (opts.cine !== 'none') cine.prefetch(cine.nameFor(m)); } if (m.promotion === 'q') cine.prefetch(`promote_${m.color}px${m.color}q`); }
  if (p.type === 'r') A.warmMeme('rook');
}
/** Whoever declines en passant gets a brick. */
async function brick(s) {
  busy = true; unpick(); const c = fx.center(sqEl(s)), e = sprite(BRICK, c.s * 2.1), y = c.y - c.s * .6, x = c.x - c.s * 1.05; const p = map.get(s); epWarned++;
  A.play('slidedown', { rate: 1.5, vol: .6 }); await anim(e, [{ transform: `translate(${x}px,-200px) rotate(-60deg)` }, { transform: `translate(${x}px,${y}px) rotate(4deg)` }], { duration: 380, easing: 'cubic-bezier(.6,0,1,.7)', fill: 'forwards' });
  A.play('brick'); A.play('boom', { vol: .7 }); fx.shake(26, 520); fx.smoke(c.x, c.y + c.s * .3, 14, '#c98a72', 1.5); if (p) anim(p.body, [{ transform: 'scale(1.7,.15)' }, { transform: 'scale(1.6,.2)', offset: .7 }, { transform: 'none' }], { duration: 1200 });
  if (epWarned % 3 === 2) { A.say('v_google'); fx.shout('GOOGLE EN PASSANT', { size: 11, hold: 1100, color: '#ff1744' }); } else { A.say('v_forced'); fx.shout('NO.', { size: 18, hold: 1100, sub: 'En passant is forced', color: '#ff1744' }); }
  give(chess.turn(), -1000); chat.say('epHint', 3, rot); hud(); await sleep(900); await anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 }); e.remove(); busy = false; hud(); turnText();
}
function tap(s) {
  if (busy || over || !human(chess.turn())) return; const p = map.get(s), mine = p?.color === chess.turn();
  if (picked && picked !== s) { const cand = legalMoves(chess).filter(m => m.from === picked && m.to === s); if (cand.length) return attempt(picked, s, cand); }
  if (picked === s) return unpick();
  if (mine) {
    if (epForced(chess) && !legalMoves(chess).some(m => m.from === s)) return brick(s);
    if (!legalMoves(chess).some(m => m.from === s)) { A.meme('nope', { bus: 'fx' }); const q = map.get(s); anim(q.body, [{ transform: 'none' }, { transform: 'translateX(-9%)' }, { transform: 'translateX(9%)' }, { transform: 'none' }], { duration: 220 }); return status(chess.isCheck() ? 'Check! That one can\'t help.' : 'That one can\'t move right now.'); }
    return select(s);
  }
  if (picked) { A.meme(rot ? 'huh' : 'nope', { bus: 'fx' }); unpick(); }
}
async function attempt(from, to, cand) { let promo; if (cand[0].promotion) { promo = await choose(cand[0].color); if (!promo) return unpick(); } const m = findMove(chess, from, to, promo); unpick(); if (m) turn(m); }
function choose(color) {
  busy = true; const d = $('#promo'); d.hidden = false; A.play('levelup'); d.innerHTML = `<p class="big">Career move. What do you want to be?</p><div class="opts">${['q', 'r', 'b', 'n'].map(t => `<button data-t="${t}">${pieceSVG(color, t)}${KIND[t]}</button>`).join('')}</div>`; d.querySelector('button').focus();
  return new Promise(r => { const end = t => { d.hidden = true; busy = false; removeEventListener('keydown', k); r(t); }, k = e => { if (e.key === 'Escape') end(null); }; addEventListener('keydown', k); d.onclick = e => { const b = e.target.closest('[data-t]'); if (b) end(b.dataset.t); }; });
}

let drag = null;
board.addEventListener('pointerdown', e => {
  const b = e.target.closest('.sq'); if (!b || e.button) return; A.unlock(); const s = b.dataset.sq, was = picked; tap(s);
  if (picked === s && was !== s) { drag = { s, x: e.clientX, y: e.clientY, on: false, p: map.get(s) }; try { board.setPointerCapture(e.pointerId); } catch {} } b.focus({ preventScroll: true });
});
board.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on && Math.hypot(dx, dy) < 7) return; drag.on = true; drag.p.el.classList.add('top'); drag.p.el.style.transform = `translate(${dx}px,${dy}px) scale(1.25)`; });
const drop = e => {
  if (!drag) return; const d = drag; drag = null; d.p.el.style.transform = ''; d.p.el.classList.remove('top'); if (!d.on) return;
  const t = e.type === 'pointerup' && document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains('sq')); if (t && t.dataset.sq !== d.s && picked === d.s) { const c = legalMoves(chess).filter(m => m.from === d.s && m.to === t.dataset.sq); if (c.length) return attempt(d.s, t.dataset.sq, c); A.meme('nope', { bus: 'fx' }); } unpick();
};
board.addEventListener('pointerup', drop); board.addEventListener('pointercancel', drop);
board.addEventListener('click', e => { if (e.detail === 0) { const b = e.target.closest('.sq'); if (b) { A.unlock(); tap(b.dataset.sq); } } });   // keyboard
board.addEventListener('keydown', e => {
  const D = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (e.key === 'Escape') return unpick(); const b = e.target.closest('.sq'); if (!D || !b) return; e.preventDefault();
  const [r, c] = posOf(b.dataset.sq), n = sqEl(sqAt(Math.max(0, Math.min(7, r + D[0])), Math.max(0, Math.min(7, c + D[1])))); b.tabIndex = -1; n.tabIndex = 0; n.focus();
});

// ---------- One move ----------
async function turn(m) {
  busy = true; const g = gen, alive = () => g === gen, before = snap(), enemy = m.color === 'w' ? 'b' : 'w', isEp = m.flags.includes('e'), castle = /[kq]/.test(m.flags) && m.piece === 'k';
  status(rot ? pick(['Careful, something is happening.', 'Oh no.', 'Hold on.']) : 'Move in progress.'); $('#btnUndo').disabled = true;
  chess.move({ from: m.from, to: m.to, promotion: m.promotion }); hist.push({ move: m, before });
  const p = map.get(m.from), vs = isEp ? m.to[0] + m.from[1] : m.to, victim = m.captured ? map.get(vs) : null; map.delete(m.from); if (victim) map.delete(vs); map.set(m.to, p);
  const [r0, c0] = posOf(m.from), [r1, c1] = posOf(m.to), s = board.clientWidth / 8; place(p, m.to);
  const clip = m.captured && cine.nameFor(m), wantCine = clip && cine.has(clip) && opts.cine !== 'none' && (opts.cine === 'all' || isEp || !cine.seen.has(clip) || Math.random() < .3); if (wantCine) cine.prefetch(clip);

  const hit = async () => {
    if (!victim || !alive()) return; if (wantCine) await cine.roll(clip); if (!alive()) return;
    const q = fx.center(victim.el); A.play('explosion', { vol: .7 }); fx.explode(q.x, q.y, .8, victim.color === 'w' ? ['#fff6e0', '#f0d9ae', '#cda86d'] : ['#5a4684', '#3b2b60', '#241842']); fx.shake(20, 480);
    if (!wantCine) A.meme(m.captured === 'r' ? 'rooksac' : pick(['wilhelm', 'fah', 'damage', 'bruh', 'getout', 'wasted']));
    fx.shout(isEp ? 'HOLY HELL' : m.captured === 'r' ? 'THE ROOK IS DEAD' : pick(['DELETED', 'YEETED', 'COOKED', 'RIP ' + pieceName(victim.color, victim.type, victim.v).split(' ').at(-1), 'EMOTIONAL DAMAGE', 'GOODBYE']), { size: 13, hold: 750, color: pick(['#ff1744', '#ffe600', '#35ff7a']) });
    yeetVictim(victim.el, victim.body).then(() => victim.el.remove());
  };
  await moveFigure({ el: p.el, body: p.body, dx: (c0 - c1) * s, dy: (r0 - r1) * s, s, color: p.color, type: p.type, svg: pieceSVG(p.color, p.type, p.v), hit }); if (!alive()) return;
  if (victim) gone[m.color].push([victim.color, victim.type, victim.v]);
  if (castle) { const k = m.flags.includes('k'), rf = (k ? 'h' : 'a') + m.from[1], rt = (k ? 'f' : 'd') + m.from[1], rook = map.get(rf); map.delete(rf); map.set(rt, rook); place(rook, rt); const a = posOf(rf), b = posOf(rt); chat.say('castle', 2, rot); await moveCrate({ el: rook.el, body: rook.body, dx: (a[1] - b[1]) * s, dy: (a[0] - b[0]) * s, s }); if (!alive()) return; }
  if (m.promotion) {
    if (m.promotion === 'q' && opts.cine !== 'none') await cine.roll(`promote_${m.color}px${m.color}q`); if (!alive()) return;
    const n = make(m.color, m.promotion, p.v); p.el.remove(); map.set(m.to, n); place(n, m.to); board.append(n.el); const q = fx.center(n.el); fx.stars(q.x, q.y, 60, 1.4); fx.flash('#ffe600'); A.play('levelup'); A.say('v_zombie'); fx.shout('PROMOTED', { size: 13, hold: 900, sub: `${pieceName('w', 'p', p.v)} is now a ${KIND[m.promotion]}` }); chat.say('promo', 3, rot); await anim(n.body, [{ transform: 'scale(0) rotate(-720deg)' }, { transform: 'scale(2.4)' }, { transform: 'none' }], { duration: 800 }); if (!alive()) return;
  }

  // aura, chat, IQ
  let bonus = 10 + Math.floor(Math.random() * 60); if (m.captured) bonus += VALUE[m.captured] * 1000; if (isEp) bonus += 9000; if (m.promotion) bonus += 5000; if (chess.isCheck()) bonus += 500; give(m.color, bonus); hud();
  chat.say(isEp ? 'ep' : m.captured === 'r' ? 'rooksac' : m.captured ? 'capture' : m.piece === 'r' ? 'rook' : 'move', isEp ? 7 : rot ? 2 + (rot > 2) : 1, rot);
  if (!alive()) return; await dumber(5 + (m.captured ? 7 : 0) + (chess.isCheck() ? 6 : 0) + (isEp ? 25 : 0) + Math.floor(rnd(0, 3))); if (!alive()) return; hud();
  if (chess.isGameOver()) return finish(m.color);
  if (chess.isCheck()) { A.play('siren', { vol: .6 }); A.say('v_check'); fx.flash('#ff0033', 300, .5); fx.shake(16, 500); chat.say('check', 3, rot); await fx.shout('CHECK!', { size: 18, hold: 900, color: '#ff1744', style: 'grow' }); }
  else if (hangs(chess, m.to)) { const good = VALUE[m.piece] >= 5 && Math.random() < .3; chat.say(good ? 'brilliant' : 'blunder', 4, rot); if (good) { A.meme('brilliant'); fx.stars(...Object.values(fx.center(p.el)).slice(0, 2), 40, 1.3, ['#20c7f5', '#fff']); await fx.shout('BRILLIANT!!', { size: 13, hold: 1000, color: '#20c7f5', sub: 'or an accident' }); } else { A.meme(pick(['confused', 'violin', 'bruh', 'ohio'])); give(m.color, -500); await fx.shout('BLUNDER ??', { size: 13, hold: 1000, color: '#ff1744', sub: `that ${KIND[m.piece]} is free` }); } }
  else if (Math.random() < [.4, .5, .55, .65, .75][rot]) await randomEvent(rot);
  if (!alive()) return; if (epForced(chess)) { A.say('v_enpassant'); chat.say('epHint', 4, rot); fx.shout('EN PASSANT!', { size: 15, hold: 1000, sub: 'is forced', color: '#ff1744' }); }
  busy = false; keep(); hud(); turnText(); next();
}
async function next() {
  if (over || busy || human(chess.turn())) return; busy = true; hud(); const g = gen, t = performance.now(), r = await think(chess.fen(), mode); await sleep(Math.max(0, 650 - (performance.now() - t))); if (g !== gen || over) return;
  const m = r && findMove(chess, r.from, r.to, r.promotion) || pick(legalMoves(chess)); turn(m);
}

// ---------- Game over ----------
async function finish(winner) {
  over = true; keep(); const g = gen, mate = chess.isCheckmate(), loser = winner === 'w' ? 'b' : 'w'; hud(); A.setMusic(null);
  if (mate) {
    status('Checkmate. Go touch grass.', true); const clip = `mate_xxx${loser}k`, saw = opts.cine !== 'none' && await cine.roll(clip); if (g !== gen) return; if (!saw) { A.play('nuke'); A.meme('mate'); }
    const k = [...map.values()].find(p => p.type === 'k' && p.color === loser); if (k) { const q = fx.center(k.el); fx.explode(q.x, q.y, 2); yeetVictim(k.el, k.body).then(() => { k.el.style.opacity = 0; }); }
    A.play('airhorn'); A.play('fanfare', { delay: .8 }); fx.confetti(320); fx.shake(34, 1100); fx.rain(['GG', 'EZ', 'L', 'MATE'], 26, 54); chat.say('mate', 12, 4); document.querySelectorAll(`.piece.${winner}`).forEach(p => p.classList.add('dance')); await fx.shout('CHECKMATE', { size: 15, hold: 1700, color: '#ffe600' });
  } else { status('Draw. Everybody lost.', true); A.say('v_stalemate'); A.play('trombone', { delay: .5 }); chat.say('draw', 6, 4); fx.mode('grey', 2500); await fx.shout('DRAW', { size: 18, hold: 1500, sub: 'bruh' }); }
  if (g !== gen) return; const why = mate ? `${winner === 'w' ? 'White' : 'Black'} wins. ${mode !== 'two' ? (winner === me ? 'You beat a bot with three brain cells. Impressive.' : 'You lost to a bot with three brain cells.') : 'The other one is traumatised now.'}` : chess.isStalemate() ? 'Stalemate. Nobody can move, everybody is ashamed.' : chess.isThreefoldRepetition() ? 'Same position three times. NPC behaviour.' : chess.isInsufficientMaterial() ? 'Not enough pieces left for drama.' : 'The fifty-move rule has spoken.';
  const e = $('#ended'); e.innerHTML = `<div><h2>${mate ? 'Checkmate' : 'Draw'}</h2><div class="face">${mate ? pieceSVG(winner, 'k') : pieceSVG('w', 'p', 4)}</div><p></p><dl><dt>White's aura</dt><dd>${aura.w.toLocaleString('en-US')}</dd><dt>Black's aura</dt><dd>${aura.b.toLocaleString('en-US')}</dd><dt>Room IQ</dt><dd>${iq}</dd><dt>Moves</dt><dd>${Math.ceil(hist.length / 2)}</dd></dl><button class="go">Again, but dumber</button><button class="look">Look at the board</button></div>`; e.querySelector('p').textContent = why; e.hidden = false; e.querySelector('.go').onclick = () => { e.hidden = true; menu(); }; e.querySelector('.look').onclick = () => { e.hidden = true; }; e.querySelector('.go').focus(); busy = false; if (mate) setTimeout(() => { if (g === gen) A.meme('directed'); }, 1500);
}

// ---------- Shell ----------
function menu() { $('#btnResume').hidden = !kept(); gen++; over = true; busy = false; unpick(); $('#promo').hidden = true; $('#ended').hidden = true; $('#start').hidden = false; A.hush(); status('Please take your seats.'); }
function begin() {
  A.unlock(); gen++; mode = document.querySelector('[name=mode]:checked').value; me = document.querySelector('[name=side]:checked').value; opts.mode = mode; opts.side = me; saveOpts(); chess = new Chess(); hist = []; over = false; busy = false; iq = 130; rot = 0; epWarned = 0; aura = { w: 0, b: 0 }; gone = { w: [], b: [] }; document.body.dataset.rot = 0; runner.stop(); A.setMusic(null); flip = mode !== 'two' && me === 'b'; document.querySelectorAll('#shouts>*,#popups>*').forEach(e => e.remove());
  drawBoard(); setup(startList()); chat.clear(); $('#chatTitle').textContent = 'Audience'; chat.line('Club Committee', 'Welcome to Thursday night chess. Quiet, please.'); $('#start').hidden = true; A.meme('vine', { bus: 'fx' }); A.play('tick'); cine.seen.clear(); hud(); turnText(); sqEl('e2')?.focus({ preventScroll: true }); next();
  [...map.values()].forEach((p, i) => anim(p.body, [{ transform: 'translateY(-300%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: i * 14, fill: 'backwards', easing: 'cubic-bezier(.4,0,.6,1.5)' }));
}
function resume() {
  const k = kept(), c = new Chess(); try { for (const { move: m } of k.hist) c.move({ from: m.from, to: m.to, promotion: m.promotion }); } catch { try { localStorage.removeItem(KEEP); } catch {} $('#btnResume').hidden = true; return; }
  A.unlock(); gen++; ({ mode, me, hist } = k); opts.mode = mode; opts.side = me; saveOpts(); apply(); sideRow(); chess = c; over = false; busy = false; epWarned = 0; ({ iq, aura, gone } = k.now); rot = 0; document.body.dataset.rot = 0; runner.stop(); A.setMusic(null); flip = mode !== 'two' && me === 'b';
  drawBoard(); setup(k.now.list); $('#start').hidden = true; chat.line('Club Committee', 'Oh. You are back.'); dumber(0); hud(); turnText(); next();
}
function undo() {
  if (busy || !hist?.length) return; A.unlock(); gen++; let n = mode === 'two' ? 1 : chess.turn() === me || over ? (hist.at(-1).move.color === me ? 1 : 2) : 1; n = Math.min(n, hist.length); let b; const who = hist.at(-n).move.color; while (n--) { b = hist.pop().before; chess.undo(); }
  over = false; const dumb = iq; ({ aura, gone } = { aura: b.aura, gone: b.gone }); iq = dumb; $('#ended').hidden = true; setup(b.list); unpick(); give(who, -1000); A.say('v_aura'); fx.shout('SKILL ISSUE', { size: 13, hold: 800, color: '#ff1744', sub: '−1000 aura' }); chat.say('undo', 3, rot); keep(); hud(); turnText(); next();
}
$('#btnStart').onclick = begin; $('#btnResume').onclick = resume; $('#btnNew').onclick = menu; $('#btnUndo').onclick = undo;
$('#btnFlip').onclick = () => { if (busy) return; flip = !flip; drawBoard(); for (const [s, p] of map) place(p, s); unpick(); A.play('whoosh'); hud(); };
const btnS = $('#btnSound'), btnM = $('#btnMusic');
const sound = on => { opts.sound = on; A.setSound(on); btnS.textContent = on ? 'Sound on' : 'Sound off'; btnS.setAttribute('aria-pressed', on); saveOpts(); }, music = on => { opts.music = on; A.toggleMusic(on); btnM.textContent = on ? 'Music on' : 'Music off'; btnM.setAttribute('aria-pressed', on); saveOpts(); };
btnS.onclick = () => { A.unlock(); sound(!opts.sound); }; btnM.onclick = () => { A.unlock(); music(!opts.music); };
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) btnS.click(); });
const set = $('#settings'); $('#btnSettings').onclick = () => { set.hidden = false; set.querySelector('input:checked').focus(); }; set.onclick = e => { if (e.target === set) set.hidden = true; }; set.querySelector('form').onsubmit = e => { e.preventDefault(); set.hidden = true; }; addEventListener('keydown', e => { if (e.key === 'Escape') set.hidden = true; });
function apply() { fxState.calm = opts.calm; document.body.classList.toggle('calm', opts.calm); document.body.classList.toggle('badges', opts.badges); $('#calm').checked = opts.calm; $('#badges').checked = opts.badges; for (const [n, v] of [['cine', opts.cine], ['mode', opts.mode], ['side', opts.side]]) { const i = document.querySelector(`[name=${n}][value=${v}]`); if (i) i.checked = true; } }
set.addEventListener('change', () => { opts.calm = $('#calm').checked; opts.badges = $('#badges').checked; opts.cine = document.querySelector('[name=cine]:checked').value; apply(); saveOpts(); });
const sideRow = () => { $('#fSide').hidden = document.querySelector('[name=mode]:checked').value === 'two'; }; $('#fMode').addEventListener('change', sideRow);

$('#soundboard').innerHTML = Object.values(MEMES).flat().map(f => `<button data-f="${f}"></button>`).join(''); $('#soundboard').querySelectorAll('button').forEach(b => { b.textContent = LABELS[b.dataset.f].replace('Levy Rozman (GothamChess): ', 'Levy: ').replace('Levy Rozman: ', 'Levy: '); });
$('#soundboard').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { A.unlock(); A.say('memes/' + b.dataset.f); } };

apply(); sound(opts.sound); music(opts.music); sideRow(); $('#cast').innerHTML = ['wr', 'bn', 'wk', 'bb', 'wq', 'br'].map(c => `<span>${pieceSVG(c[0], c[1])}</span>`).join('');
chess = new Chess(); hist = []; flip = false; drawBoard(); setup(startList()); hud(); chat.line('Club Committee', 'Welcome to Thursday night chess. Quiet, please.'); chat.line('Dr. Pemberton', 'I look forward to a civilised game.'); $('#btnResume').hidden = !kept(); $(kept() ? '#btnResume' : '#btnStart').focus({ preventScroll: true });

// For tests and the curious: brainrot.event('pipe'), brainrot.load(fen)
window.brainrot = { get fen() { return chess.fen(); }, get busy() { return busy; }, get over() { return over; }, get iq() { return iq; }, get rot() { return rot; }, opts, events: EVENTS, event: n => EVENTS[n](), roll: cine.roll, dumber, tap, moves: () => legalMoves(chess).map(m => m.san),
  load(fen) { gen++; chess = new Chess(fen); hist = []; over = false; busy = false; setup(startList()); unpick(); hud(); turnText(); } };
