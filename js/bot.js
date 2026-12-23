// Runs the bot in a worker, falling back to the main thread if workers are blocked.
import { bestMove } from './engine.js';
let w = null, n = 0; const wait = new Map();
function kill() { try { w?.terminate(); } catch {} w = null; for (const f of wait.values()) f.fail(); wait.clear(); }
try {
  w = new Worker(new URL('./bot-worker.js', import.meta.url), { type: 'module' });
  w.onmessage = e => { wait.get(e.data.id)?.ok(e.data.move); wait.delete(e.data.id); };
  w.onerror = kill;
} catch { w = null; }
export function think(fen, level) {
  const local = () => new Promise(r => setTimeout(() => r(bestMove(fen, level)), 30));
  if (!w) return local();
  return new Promise(res => {
    const id = ++n, t = setTimeout(() => { if (wait.has(id)) kill(); }, 9000);
    wait.set(id, { ok: m => { clearTimeout(t); res(m); }, fail: () => { clearTimeout(t); res(local()); } });
    w.postMessage({ id, fen, level });
  });
}
