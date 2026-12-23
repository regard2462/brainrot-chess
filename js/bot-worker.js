import { bestMove } from './engine.js';
onmessage = e => { const { id, fen, level } = e.data; postMessage({ id, move: bestMove(fen, level) }); };
