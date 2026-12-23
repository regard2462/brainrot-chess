import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess, legalMoves, epForced, findMove, hangs } from '../js/rules.js';
import { bestMove } from '../js/engine.js';

const play = (...m) => { const c = new Chess(); m.forEach(x => c.move(x)); return c; };

test('Startstellung hat 20 Züge und keinen Zwang', () => { const c = new Chess(); assert.equal(legalMoves(c).length, 20); assert.equal(epForced(c), false); });
test('En passant ist Pflicht und verdrängt alle anderen Züge', () => {
  const c = play('e4', 'a6', 'e5', 'd5'), m = legalMoves(c);
  assert.deepEqual(m.map(x => x.san), ['exd6']); assert.ok(epForced(c)); assert.equal(findMove(c, 'g1', 'f3'), null);
});
test('Zwei mögliche En passants: man darf sich eins aussuchen', () => {
  const c = play('e4', 'a6', 'e5', 'a5', 'c4', 'a4', 'c5', 'd5'); assert.deepEqual(legalMoves(c).map(x => x.san).sort(), ['cxd6', 'exd6']);
});
test('Gefesselter Bauer: illegales En passant wird nicht erzwungen', () => {
  const c = new Chess('4k3/8/8/KPp4r/8/8/8/8 w - c6 0 2'); assert.ok(!legalMoves(c).some(m => m.flags.includes('e'))); assert.ok(legalMoves(c).length > 0);
});
test('Bot hält sich auf jeder Stufe an die Pflicht', () => {
  const c = play('e4', 'a6', 'e5', 'd5'); for (const l of ['npc', 'mid', 'sigma']) assert.deepEqual([bestMove(c.fen(), l).from, bestMove(c.fen(), l).to], ['e5', 'd6']);
});
test('Sigma findet Matt in 1', () => { const c = new Chess('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'); const m = bestMove(c.fen(), 'sigma'); c.move(m); assert.ok(c.isCheckmate()); });
test('Sigma nimmt eine hängende Dame', () => { const m = bestMove('4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1', 'sigma'); assert.equal(m.to, 'd5'); });
test('hangs erkennt eingestellte Figuren', () => { const c = play('e4', 'e5', 'Qh5', 'Nf6', 'a3', 'Nxh5'); assert.equal(hangs(play('e4', 'e5', 'Qh5', 'a6', 'Qxf7+'), 'f7'), true); assert.equal(hangs(play('e4', 'e5', 'Nf3'), 'f3'), false); });
test('Umwandlung wählt die gewünschte Figur', () => { const c = new Chess('8/P6k/8/8/8/8/8/K7 w - - 0 1'); assert.equal(findMove(c, 'a7', 'a8', 'n').promotion, 'n'); assert.equal(findMove(c, 'a7', 'a8').promotion, 'q'); });
test('Bot-Partien laufen immer regelkonform zu Ende', () => {
  let s = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let g = 0; g < 4; g++) { const c = new Chess(); let n = 0;
    while (!c.isGameOver() && n++ < 160) { const m = bestMove(c.fen(), 'npc', rnd); assert.ok(findMove(c, m.from, m.to, m.promotion), `${c.fen()} ${JSON.stringify(m)}`); c.move(m); } }
});
