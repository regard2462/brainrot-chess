// Jede Figur zieht auf ihre eigene, unnötige Art.
// c: { el, body, dx, dy, s, color, type, svg, hit } – dx/dy = Versatz vom Ziel zurück zum Start, s = Feldgröße, hit() = Moment des Einschlags
import { fx, anim, rnd, pick, sleep } from './fx.js';
import { play, say, meme } from './audio.js';

const at = c => { const p = fx.center(c.el); return { ...p, y: p.y + c.s * .3 }; };
/** Läuft neben der Animation her und ruft fn mit der aktuellen Bildschirmposition. */
function trail(c, fn, every = 34) { let on = true; const h = setInterval(() => { if (on) { const r = c.body.getBoundingClientRect(); fn(r.left + r.width / 2, r.top + r.height / 2); } }, every); return () => { on = false; clearInterval(h); }; }
const T = (x, y, extra = '') => `translate(${x}px,${y}px) ${extra}`;
const fromTo = (c, o) => anim(c.el, [{ transform: T(c.dx, c.dy) }, { transform: 'none' }], o);
async function land(c, p = 9) { const q = at(c); fx.smoke(q.x, q.y, 9); fx.shake(p, 260); await anim(c.body, [{ transform: 'scale(1.5,.5)' }, { transform: 'scale(.8,1.25)' }, { transform: 'scale(1.1,.92)' }, { transform: 'none' }], { duration: 330 }); }

const PAWN = {
  async hopsen(c) {
    const n = 3, k = [], b = [];
    for (let i = 0; i <= n; i++) k.push({ transform: T(c.dx * (1 - i / n), c.dy * (1 - i / n)) });
    for (let i = 0; i < n; i++) { b.push({ transform: 'scale(1.35,.65)' }, { transform: 'translateY(-85%) scale(.8,1.3) rotate(9deg)' }); play('boing', { delay: i * .22, rate: 1 + i * .25, vol: .7 }); }
    b.push({ transform: 'scale(1.35,.65)' });
    await Promise.all([anim(c.el, k, { duration: 680, easing: 'linear' }), anim(c.body, b, { duration: 680 })]); await c.hit(); await land(c, 5);
  },
  async bauchlandung(c) {
    play('slidedown'); const d = c.dx > 0 ? -1 : 1, stop = trail(c, (x, y) => fx.smoke(x, y + c.s * .3, 2, '#fff', .8));
    await Promise.all([fromTo(c, { duration: 620, easing: 'cubic-bezier(.5,0,.9,.6)' }), anim(c.body, [{ transform: 'none' }, { transform: `rotate(${90 * d}deg) scale(1.1)`, offset: .2 }, { transform: `rotate(${90 * d}deg) scale(1.2,.9)` }], { duration: 620, fill: 'forwards' })]);
    stop(); play('bonk'); meme('bonk', { bus: 'fx' }); await c.hit(); c.body.getAnimations().forEach(a => a.cancel()); await land(c, 7);
  },
  async yeet(c) {
    play('slideup'); fx.shout('YEET', { size: 13, hold: 420, color: '#35ff7a' });
    await Promise.all([fromTo(c, { duration: 760, easing: 'linear' }), anim(c.body, [{ transform: 'none' }, { transform: `translateY(-${c.s * 2.6}px) rotate(720deg) scale(2.2)`, easing: 'ease-in' }, { transform: 'rotate(1440deg)' }], { duration: 760, easing: 'ease-out' })]);
    play('explosion', { vol: .5 }); await c.hit(); await land(c, 12);
  },
  async furzantrieb(c) {
    pick([() => play('fart3'), () => play('fart'), () => meme('fart', { bus: 'fx' })])(); const stop = trail(c, (x, y) => fx.smoke(x, y + c.s * .35, 3, '#a6d63f', 1.1, c.dx * 1.4, c.dy * 1.4), 40);
    await anim(c.body, [{ transform: 'none' }, { transform: 'scale(1.35,.7)' }, { transform: 'scale(1.4,.66) rotate(4deg)' }], { duration: 260 });
    await Promise.all([fromTo(c, { duration: 480, easing: 'cubic-bezier(.7,0,.2,1)' }), anim(c.body, [{ transform: 'rotate(-14deg) scale(.8,1.3)' }, { transform: 'rotate(16deg) scale(.75,1.4)' }, { transform: 'none' }], { duration: 480 })]); stop(); await c.hit(); await land(c, 6);
  },
  async laggt(c) {
    play('error', { vol: .7 }); fx.text(...Object.values(at(c)).slice(0, 2), '999 ms', '#ff1744', 34);
    const k = [0, .1, .1, .55, .3, .3, .85, .7, 1].map(v => ({ transform: T(c.dx * (1 - v), c.dy * (1 - v)), easing: 'steps(1,end)' }));
    await anim(c.el, k, { duration: 900 }); play('pop'); await c.hit(); await land(c, 4);
  },
};

const MOVERS = {
  async p(c) { await PAWN[c.forceStyle || pick(Object.keys(PAWN))](c); },

  async wr(c) {                                              // THE ROOOOK
    play('boom'); meme('vine', { bus: 'fx' }); meme('rook'); fx.flash();
    fx.shout('THE ROOOOOK', { size: 17, hold: 1250, style: 'grow', color: '#ffe600', y: 80 });
    await fx.closeup(c.svg, { ms: 950 });
    await anim(c.body, [{ transform: 'none' }, { transform: 'scale(1.3,.75) translateY(4%)' }, { transform: 'scale(1.35,.7) translateY(4%)' }], { duration: 200 });
    const stop = trail(c, (x, y) => fx.fire(x, y + c.s * .3, 7, 1.3, c.dx * .8, c.dy * .8), 18);
    play('plane', { rate: 1.6, vol: .6 }); fx.shake(12, 420);
    await Promise.all([fromTo(c, { duration: 380, easing: 'cubic-bezier(.8,0,1,.6)' }), anim(c.body, [{ transform: 'none' }, { transform: `skewX(${Math.sign(c.dx) * 18 || 0}deg) scale(1.15)` }], { duration: 380 })]); stop();
    play('explosion'); const p = at(c); fx.explode(p.x, p.y, .8, ['#fff6e0', '#cda86d', '#ffc928']); fx.shake(26, 520); await c.hit(); await land(c, 14);
  },
  async br(c) {                                              // Moai: verschwindet im Himmel, kommt als Problem zurück
    meme('moai'); play('slideup', { rate: .7, vol: .5 }); await fx.closeup(c.svg, { c1: '#2b3040', c2: '#6d7488', ms: 750 });
    fx.shout('THE ROCK', { size: 15, hold: 700, sub: 'er ist aus Stein', y: 78 });
    await anim(c.el, [{ transform: T(c.dx, c.dy) }, { transform: T(c.dx, c.dy - innerHeight) }], { duration: 330, easing: 'cubic-bezier(.7,0,1,.5)' });
    c.el.style.opacity = 0; const p = fx.center(c.el), sh = document.createElement('div'); Object.assign(sh.style, { position: 'absolute', left: p.x + 'px', top: p.y + c.s * .3 + 'px', width: c.s + 'px', height: c.s * .4 + 'px', translate: '-50% -50%', borderRadius: '50%', background: '#000' }); fx.layer.append(sh);
    await anim(sh, [{ transform: 'scale(.1)', opacity: .1 }, { transform: 'scale(1.3)', opacity: .6 }], { duration: 420, easing: 'ease-in' }); c.el.style.opacity = 1;
    await anim(c.el, [{ transform: T(0, -innerHeight) }, { transform: 'none' }], { duration: 170, easing: 'ease-in' }); sh.remove();
    meme('vine', { bus: 'fx' }); play('boom'); play('brick'); fx.shake(34, 700); fx.flash('#fff', 160); const q = at(c); fx.smoke(q.x, q.y, 30, '#b9b2c4', 2); fx.explode(q.x, q.y, .5, ['#6d7488', '#4b5166']); await c.hit(); await land(c, 10);
  },
  async wn(c) {                                              // Sprung aus dem Bild
    play('gallop', { vol: .8 }); meme('neigh');
    await anim(c.body, [{ transform: 'none' }, { transform: 'rotate(-32deg)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(-28deg)' }, { transform: 'scale(1.3,.7)' }], { duration: 520 }); play('boing', { rate: .7 });
    await Promise.all([fromTo(c, { duration: 900, easing: 'linear' }), anim(c.body, [{ transform: 'none' }, { transform: `translateY(-${c.s * 3}px) rotate(-360deg) scale(4.4)`, easing: 'cubic-bezier(.6,0,1,.6)' }, { transform: 'rotate(-720deg)' }], { duration: 900, easing: 'cubic-bezier(0,.5,.4,1)' })]);
    play('boom', { vol: .7 }); fx.shake(20, 450); await c.hit(); await land(c, 12); fx.stars(at(c).x, at(c).y, 14);
  },
  async bn(c) {                                              // Hai in Turnschuhen, schwimmt durchs Brett
    meme('tralala'); fx.shout('TRALALERO TRALALA', { size: 11, hold: 1100, color: '#20c7f5' }); const L = Math.hypot(c.dx, c.dy) || 1, nx = -c.dy / L, ny = c.dx / L, k = [], b = [];
    for (let i = 0; i <= 10; i++) { const t = 1 - i / 10, w = Math.sin(i / 10 * Math.PI * 3) * c.s * .55 * (i % 10 ? 1 : 0); k.push({ transform: T(c.dx * t + nx * w, c.dy * t + ny * w) }); b.push({ transform: `rotate(${i % 2 ? 24 : -24}deg) scale(1.35)` }); play('tick', { delay: i * .1, rate: 1.6, vol: .6 }); } b.push({ transform: 'none' });
    const stop = trail(c, (x, y) => fx.splash(x, y + c.s * .2, '#20c7f5', 5, .5), 60); await Promise.all([anim(c.el, k, { duration: 1100, easing: 'linear' }), anim(c.body, b, { duration: 1100 })]); stop();
    const p = at(c); fx.splash(p.x, p.y, '#20c7f5', 40, 1.1); play('flush', { rate: 2, vol: .4 }); fx.shake(9, 300); await c.hit(); await land(c, 7);
  },
  async wb(c) {                                              // OIIA OIIA
    meme('oiia').then(d => { if (!d) say('oiia'); }); fx.shout('OIIA OIIA', { size: 12, hold: 1300, style: 'grow', color: '#ff9ed2' }); const stop = trail(c, (x, y) => fx.rainbow(x, y, c.s * .8), 22), n = 12, k = [];
    for (let i = 0; i <= n * 2; i++) k.push({ transform: `scaleX(${i % 2 ? -1 : 1}) scale(${1 + Math.sin(i / n / 2 * Math.PI) * .9}) rotate(${i * 9}deg)` }); k.push({ transform: 'none' });
    await Promise.all([fromTo(c, { duration: 1500, easing: 'cubic-bezier(.45,0,.55,1)' }), anim(c.body, k, { duration: 1500, easing: 'linear' })]); stop(); fx.stars(at(c).x, at(c).y, 30); play('sparkle'); await c.hit(); await land(c, 6);
  },
  async bb(c) {                                              // Bombenabwurf auf der Diagonale
    meme('bombardiro'); play('plane', { vol: .8 }); fx.shout('BOMBARDIRO', { size: 12, hold: 900, sub: 'bishopilo', color: '#8dff3a' }); let i = 0;
    const bomb = trail(c, (x, y) => { const q = i++; if (q < 2) return; play('explosion', { vol: .45, rate: rnd(.9, 1.5) }); fx.explode(x + rnd(-20, 20), y + c.s * .5, .42, ['#3f8558', '#20242e']); fx.shake(9, 180); }, 170);
    await Promise.all([fromTo(c, { duration: 1300, easing: 'cubic-bezier(.4,0,.4,1)' }), anim(c.body, [{ transform: 'none' }, { transform: 'translateY(-60%) scale(1.9) rotate(-14deg)', offset: .3 }, { transform: 'translateY(-60%) scale(1.9) rotate(12deg)', offset: .75 }, { transform: 'none' }], { duration: 1300 })]); bomb(); play('boom'); await c.hit(); await land(c, 12);
  },
  async wq(c) {                                              // Pirouette mit Verschütten
    meme(Math.random() < .5 ? 'queen' : 'cappuccina'); fx.shout('THE QUEEEEN', { size: 13, hold: 900, color: '#ff9ed2' }); const k = []; for (let i = 0; i <= 16; i++) k.push({ transform: `translateY(${-30 * Math.sin(i / 16 * Math.PI)}%) scale(${1 + .5 * Math.sin(i / 16 * Math.PI)}) scaleX(${Math.cos(i * Math.PI / 2 * 1.0) * .9 + .1})` }); k.push({ transform: 'none' });
    const stop = trail(c, (x, y) => { fx.splash(x, y - c.s * .3, '#8b5a33', 5, .7); fx.stars(x, y, 2, .5); }, 45); await Promise.all([fromTo(c, { duration: 1150 }), anim(c.body, k, { duration: 1150, easing: 'linear' })]); stop();
    const p = at(c); fx.splash(p.x, p.y, '#8b5a33', 60, 1.2); play('glass', { vol: .5 }); play('sparkle'); fx.shake(10, 300); await c.hit(); await land(c, 8);
  },
  async bq(c) {                                              // Laufsteg
    say('v_slay'); play('camera'); fx.closeup(c.svg, { c1: '#c4156f', c2: '#17102a', ms: 800 }); await sleep(500); fx.shout('SLAAAAY', { y: 78, size: 16, hold: 900, style: 'grow', color: '#ff62c8' }); const n = 8, k = [], b = [];
    for (let i = 0; i <= n; i++) { k.push({ transform: T(c.dx * (1 - i / n), c.dy * (1 - i / n)) }); b.push({ transform: `rotate(${i % 2 ? 15 : -15}deg) scale(1.4)` }); } b.push({ transform: 'none' });
    const stop = trail(c, () => { const { W, H } = fx.dims(); play('camera', { vol: .4 }); fx.stars(rnd(0, W), rnd(0, H), 6, .3, ['#fff']); }, 190); await Promise.all([anim(c.el, k, { duration: 1200, easing: 'linear' }), anim(c.body, b, { duration: 1200 })]); stop(); play('laser'); fx.flash('#ff62c8', 180, .5); fx.stars(at(c).x, at(c).y, 40, 1.3, ['#ff62c8', '#ffc928', '#fff']); await c.hit(); await land(c, 9);
  },
  async wk(c) {                                              // Rohrpost
    play('flush'); meme('skibidi'); fx.shout('SKIBIDI SCHACH', { size: 11, hold: 1000, color: '#20c7f5' }); const s = { x: at(c).x + c.dx, y: at(c).y + c.dy }; const st = setInterval(() => fx.splash(s.x, s.y, '#7fd8ff', 7, .7), 70);
    await anim(c.body, [{ transform: 'none' }, { transform: 'rotate(720deg) scale(.7)' }, { transform: 'rotate(1800deg) scale(0)' }], { duration: 850, easing: 'ease-in' }).then(() => { c.el.style.opacity = 0; }); clearInterval(st); await sleep(140);
    c.el.getAnimations().forEach(a => a.cancel()); c.el.style.opacity = 1; const p = at(c); fx.splash(p.x, p.y, '#7fd8ff', 60, 1.3); play('pop', { rate: .6 }); play('boing', { rate: .8 }); fx.shake(10, 300);
    await anim(c.body, [{ transform: 'scale(0)' }, { transform: 'translateY(-110%) scale(1.5) rotate(20deg)', offset: .5 }, { transform: 'none' }], { duration: 480 }); await c.hit(); await land(c, 9);
  },
  async bk(c) {                                              // Sigma-Gang
    meme('chad'); fx.mode('grey', 1500); fx.closeup(c.svg, { c1: '#111', c2: '#444', ms: 1000 }); await sleep(620); fx.shout('SIGMA', { size: 18, hold: 900, sub: 'ein Feld. langsam.', y: 74 });
    await Promise.all([fromTo(c, { duration: 950, easing: 'linear' }), anim(c.body, [{ transform: 'none' }, { transform: 'scale(1.7)', offset: .3 }, { transform: 'scale(1.7)', offset: .8 }, { transform: 'none' }], { duration: 950 })]); meme('vine', { bus: 'fx' }); await c.hit(); await land(c, 18);
  },
};

export async function moveFigure(c) {
  // bis zum Start sichtbar am alten Feld bleiben, auch wenn vorher eine Nahaufnahme läuft
  const hold = c.el.animate([{ transform: T(c.dx, c.dy) }, { transform: T(c.dx, c.dy) }], { duration: 1e6 });
  c.el.classList.add('top'); let done = false; const h = c.hit; c.hit = async () => { if (!done) { done = true; await h(); } };
  try { await (MOVERS[c.color + c.type] || MOVERS[c.type])(c); } finally { hold.cancel(); c.el.style.opacity = ''; c.el.classList.remove('top'); }
  await c.hit();
}

/** Umzug: der Turm bei der Rochade. */
export async function moveCrate(c) {
  say('v_castle'); fx.shout('UMZUG!', { size: 15, hold: 800, color: '#ff9b2f', sub: 'Rochade' }); c.el.classList.add('top');
  await Promise.all([fromTo(c, { duration: 900, easing: 'cubic-bezier(.6,-.4,.3,1.3)' }), anim(c.body, [{ transform: 'none' }, { transform: `translateY(-${c.s * 1.4}px) rotate(360deg) scale(1.6)` }, { transform: 'rotate(720deg)' }], { duration: 900 })]); c.el.classList.remove('top'); play('brick'); await land(c, 14);
}

/** Geschlagene Figur verlässt das Brett auf die harte Tour. */
export async function yeetVictim(el, body) {
  const p = fx.center(el), a = rnd(-2.6, -.5), d = Math.max(innerWidth, innerHeight) * .9; el.classList.add('top');
  fx.hit(p.x, p.y, 60); play('hitmarker'); meme('hit', { bus: 'fx' });
  await anim(el, [{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(${rnd(-1500, 1500)}deg) scale(2.6)`, opacity: 1 }], { duration: 720, easing: 'cubic-bezier(.1,.6,.5,1)' });
}
