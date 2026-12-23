// Normale Schachregeln plus eine heilige Zusatzregel: En passant ist Pflicht.
import { Chess } from '../vendor/chess.js';
export { Chess };

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Erlaubte Züge. Ist En passant möglich, ist NUR En passant erlaubt. */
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

/** Figur steht nach dem Zug einfach so zum Mitnehmen rum? */
export function hangs(chess, square) {
  const p = chess.get(square);
  if (!p || p.type === 'k' || VALUE[p.type] < 3) return false;
  const att = legalMoves(chess).filter(m => m.to === square && m.captured);
  if (!att.length) return false;
  if (!chess.isAttacked(square, p.color)) return true;
  return Math.min(...att.map(m => VALUE[m.piece] || 99)) < VALUE[p.type] - 1;
}
