// Sound: our own synth set in sounds/, real meme clips in sounds/memes/.
// play('boom') plays exactly one sound, meme('rook') picks a random real clip from the group.
import { MEMES } from '../sounds/memes/list.js';

let ctx = null, master, fxBus, voiceBus, musicBus, music = null, voice = null;
const buf = new Map(), last = {};
const LOUD = .55, DUCKED = .22;                  // music level, and while a voice is talking
export const state = { sound: true, music: true };

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .15;
    master = ctx.createGain(); fxBus = ctx.createGain(); voiceBus = ctx.createGain(); musicBus = ctx.createGain();
    fxBus.gain.value = .75; voiceBus.gain.value = 1; musicBus.gain.value = LOUD;
    fxBus.connect(master); voiceBus.connect(master); musicBus.connect(master); master.connect(lim); lim.connect(ctx.destination);
    master.gain.value = state.sound ? 1 : 0;
    ['boom', 'tick', 'pop', 'whoosh', 'hitmarker', 'explosion', 'boing', 'bonk', 'slideup', 'fart', 'sparkle'].forEach(load);
    MEMES.rook.forEach(f => load('memes/' + f));
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function load(n) {
  if (!buf.has(n)) buf.set(n, fetch(new URL(`../sounds/${n}.mp3`, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
    .then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no)))
    .catch(() => { buf.delete(n); return null; }));
  return buf.get(n);
}

export function setSound(on) { state.sound = on; if (master) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .02); }

export async function play(n, { vol = 1, rate = 1, delay = 0, bus = 'fx', jitter = .06 } = {}) {
  if (!ctx || !state.sound) return 0;
  const at = ctx.currentTime + delay, b = await load(n); if (!b) return 0;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - .5) * 2 * (bus === 'fx' ? jitter : 0)); g.gain.value = vol;
  s.connect(g); g.connect(bus === 'voice' ? voiceBus : fxBus); s.start(Math.max(at, ctx.currentTime));
  if (bus === 'voice') {                         // only one voice at a time
    if (voice) { const v = voice; v.g.gain.setTargetAtTime(0, ctx.currentTime, .05); try { v.s.stop(ctx.currentTime + .3); } catch {} }
    voice = { s, g }; s.onended = () => { if (voice?.s === s) voice = null; };
    musicBus.gain.setTargetAtTime(DUCKED, ctx.currentTime, .05); musicBus.gain.setTargetAtTime(LOUD, ctx.currentTime + b.duration, .3);
  }
  return b.duration / rate;
}
export const say = (n, o) => play(n, { ...o, bus: 'voice' });

/** A real meme clip from a group, never the same one twice in a row. */
export function meme(group, o = {}) {
  const l = MEMES[group]; if (!l?.length) return Promise.resolve(0);
  let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === last[group]) i = (i + 1) % l.length;
  last[group] = i;
  return play('memes/' + l[i], { ...o, bus: o.bus || 'voice' });
}
export const warm = (...n) => { if (ctx) n.forEach(load); };
export const warmMeme = g => { if (ctx) MEMES[g]?.forEach(f => load('memes/' + f)); };
export function hush() { if (voice) { voice.g.gain.setTargetAtTime(0, ctx.currentTime, .04); voice = null; } }

let want = null;
export async function setMusic(n) {
  want = n; if (!ctx) return;
  if (music?.n === n) return;
  if (music) { const m = music; m.g.gain.setTargetAtTime(0, ctx.currentTime, .3); try { m.s.stop(ctx.currentTime + 1.5); } catch {} music = null; }
  if (!n || !state.music) return;
  const b = await load(n); if (!b || want !== n || music || !state.music) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true;
  // MP3 pads the start and end with silence. The synth loop is exactly 7.5 s long.
  if (n === 'phonk') { const d = b.getChannelData(0); let i = 0; while (i < 4000 && Math.abs(d[i]) < .004) i++; s.loopStart = i / b.sampleRate; s.loopEnd = Math.min(s.loopStart + 7.5, b.duration); }
  g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, .1); s.connect(g); g.connect(musicBus); s.start(0, s.loopStart || 0); music = { n, s, g };
}
export function toggleMusic(on) { state.music = on; const n = want; if (!on) { setMusic(null); want = n; } else setMusic(n); }
// Browsers keep sound off until the first tap. Phones may also pause it after a tab switch or a call,
// and the track may fail to load, so every tap makes sure that sound and music are running.
for (const t of ['pointerup', 'keydown']) document.addEventListener(t, () => { if (!ctx) return; if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (want && !music) setMusic(want); }, true);
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
