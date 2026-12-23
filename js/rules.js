// Standard chess rules plus one sacred extra: en passant is forced.
import { Chess } from '../vendor/chess.js';
export { Chess };

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Legal moves. If en passant is possible, ONLY en passant is legal. */
export function legalMoves(chess) {
  const all = chess.moves({ verbose: true });
  const ep = all.filter(m => m.flags.includes('e'));
  return ep.length ? ep : all;
}

export const epForced = chess => legalMoves(chess).some(m => m.flags.includes('e'));

export function findMove(chess, from, to, promotion) {
  const c = legalMoves(chess).filter(m => m.from === from && m.to === to);
  return c.find(m => !m.promotion || m.promotion === (promotion || 'q')) || null;
}

/** Is the piece on this square just standing there, free to take? */
export function hangs(chess, square) {
  const p = chess.get(square);
  if (!p || p.type === 'k' || VALUE[p.type] < 3) return false;
  const att = legalMoves(chess).filter(m => m.to === square && m.captured);
  if (!att.length) return false;
  if (!chess.isAttacked(square, p.color)) return true;
  return Math.min(...att.map(m => VALUE[m.piece] || 99)) < VALUE[p.type] - 1;
}
