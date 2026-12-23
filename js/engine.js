// Small alpha-beta search. Uses the fast internal moves of chess.js (the version is vendored, so this is stable).
import { Chess } from './rules.js';

const EP = 8, VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const PST = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
};
const name = i => 'abcdefgh'[i & 15] + (8 - (i >> 4));

function gen(c) {
  const m = c._moves({ legal: true }), ep = m.filter(x => x.flags & EP);
  return ep.length ? ep : m;
}
function evaluate(c) {
  let s = 0;
  for (let i = 0; i < 128; i++) {
    if (i & 0x88) { i += 7; continue; }
    const p = c._board[i]; if (!p) continue;
    const r = i >> 4, f = i & 7, v = VAL[p.type] + PST[p.type][(p.color === 'w' ? r : 7 - r) * 8 + f];
    s += p.color === c._turn ? v : -v;
  }
  return s;
}
const score = m => (m.captured ? 10 * VAL[m.captured] - VAL[m.piece] + 1000 : 0) + (m.promotion ? VAL[m.promotion] : 0);
let deadline = 0; const TIMEOUT = {};

function quiesce(c, a, b, d) {
  const e = evaluate(c); if (e >= b || d === 0) return e; if (e > a) a = e;
  for (const m of gen(c).filter(x => x.captured || x.promotion).sort((x, y) => score(y) - score(x))) {
    c._makeMove(m); const s = -quiesce(c, -b, -a, d - 1); c._undoMove();
    if (s >= b) return s; if (s > a) a = s;
  }
  return a;
}
function search(c, d, a, b, ply) {
  if (Date.now() > deadline) throw TIMEOUT;
  if (d === 0) return quiesce(c, a, b, 3);
  const ms = gen(c);
  if (!ms.length) return c.isCheck() ? -100000 + ply : 0;
  for (const m of ms.sort((x, y) => score(y) - score(x))) {
    c._makeMove(m); let s; try { s = -search(c, d - 1, -b, -a, ply + 1); } finally { c._undoMove(); }
    if (s >= b) return s; if (s > a) a = s;
  }
  return a;
}

export const LEVELS = {
  npc: { depth: 1, blunder: .45, noise: 120, ms: 400 },
  mid: { depth: 2, blunder: .08, noise: 30, ms: 900 },
  sigma: { depth: 5, blunder: 0, noise: 4, ms: 1800 },
};

export function bestMove(fen, level = 'mid', rnd = Math.random) {
  const L = LEVELS[level], c = new Chess(fen), ms = gen(c);
  if (!ms.length) return null;
  const out = m => ({ from: name(m.from), to: name(m.to), promotion: m.promotion });
  if (rnd() < L.blunder) return out(ms[Math.floor(rnd() * ms.length)]);
  deadline = Date.now() + L.ms;
  let order = ms.map(m => ({ m, s: score(m) })).sort((x, y) => y.s - x.s), best = order[0].m;
  for (let d = 1; d <= L.depth; d++) {
    try {
      const res = []; let a = -Infinity;
      for (const { m } of order) {
        c._makeMove(m); let s; try { s = -search(c, d - 1, -Infinity, -(a - L.noise), 1); } finally { c._undoMove(); }
        res.push({ m, s, n: s + rnd() * L.noise }); if (s > a) a = s;
      }
      order = res.sort((x, y) => y.n - x.n); best = order[0].m;
      if (order[0].s > 90000) break;
    } catch (e) { if (e !== TIMEOUT) throw e; break; }
  }
  return out(best);
}
