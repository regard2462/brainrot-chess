// Dinge, die nach einem Zug einfach passieren. Keins davon verändert die Partie.
import { fx, fxState, anim, rnd, pick, sleep } from './fx.js';
import { play, say, meme } from './audio.js';
import { pieceSVG } from './pieces.js';
import { line } from './chat.js';
import * as runner from './runner.js';
const $ = s => document.querySelector(s), pops = $('#popups');

const DUCK = `<svg viewBox="0 0 100 90" class="fig"><g stroke="#120a20" stroke-width="3.500" stroke-linejoin="round"><path d="M12 58q-4-14 10-12 14 4 26-2-9-8-7-22Q45 5 61 5t19 18q0 14-7 21 14 10 12 26-4 16-36 16T12 58z" fill="#ffd21f"/><path d="M30 60q14 10 28-2-2 18-18 16-10-2-10-14z" fill="#f2a900"/><path d="M78 20l18-3q3 9-6 13l-13 1z" fill="#ff7a18"/><circle cx="66" cy="20" r="6" fill="#fff"/><circle cx="68" cy="20" r="2.600" fill="#120a20"/></g></svg>`;
const PIPE = `<svg viewBox="0 0 400 60"><rect x="4" y="12" width="392" height="36" rx="6" fill="#8d97a8" stroke="#120a20" stroke-width="5"/><rect x="8" y="17" width="384" height="8" fill="#dfe6ee"/><rect x="2" y="5" width="34" height="50" rx="5" fill="#6b7586" stroke="#120a20" stroke-width="5"/><rect x="364" y="5" width="34" height="50" rx="5" fill="#6b7586" stroke="#120a20" stroke-width="5"/></svg>`;
export const BRICK = `<svg viewBox="0 0 200 110"><path d="M8 30L40 6h152v66l-32 32H8z" fill="#8e2f1c" stroke="#120a20" stroke-width="6" stroke-linejoin="round"/><path d="M8 30h152v74H8z" fill="#c4482b" stroke="#120a20" stroke-width="5"/><path d="M160 30l32-24" stroke="#120a20" stroke-width="5"/><text x="84" y="62" text-anchor="middle" font-family="Anton,Impact" font-size="25" fill="#4a1408">EN PASSANT</text><text x="84" y="90" text-anchor="middle" font-family="Anton,Impact" font-size="21" fill="#4a1408">IST PFLICHT</text></svg>`;

export function sprite(html, w) { const e = document.createElement('div'); e.className = 'walker'; e.style.width = w + 'px'; e.innerHTML = html; fx.layer.append(e); return e; }

function popup({ title, svg, text, btn, ad, x, y, onBtn }) {
  const e = document.createElement('div'); e.className = 'pop' + (ad ? ' ad' : ''); e.innerHTML = `<header><span></span><button aria-label="Schließen">X</button></header><main><div></div><div><p></p><button></button></div></main>`;
  e.querySelector('header span').textContent = title; e.querySelector('main>div').innerHTML = svg; e.querySelector('p').textContent = text; const b = e.querySelector('main button'); b.textContent = btn;
  const { W, H } = fx.dims(); e.style.left = (x ?? rnd(8, Math.max(9, W - 310))) + 'px'; e.style.top = (y ?? rnd(60, Math.max(61, H - 220))) + 'px'; pops.append(e); anim(e, [{ transform: 'scale(0)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 200 });
  const close = () => { play('pop'); e.remove(); }; e.querySelector('header button').onclick = close; b.onclick = () => { close(); onBtn?.(); }; setTimeout(() => e.remove(), 9000); while (pops.children.length > 7) pops.firstChild.remove(); return e;
}
const ADS = [
  ['Heiße Türme in deiner Nähe', 'wr', 'Turm (32, geradlinig) ist nur 3 Felder entfernt.', 'Hallo sagen'],
  ['GRATIS ELO', 'wk', 'Ärzte hassen diesen König! 400 Elo in 2 Minuten.', 'Elo abholen'],
  ['Ihr Springer hat Viren', 'wn', '37 Viren gefunden. Er sieht auch so aus.', 'Pferd scannen'],
  ['RAID: Schatten-Schach', 'bk', 'Dieser Zug wird Ihnen präsentiert von niemandem.', 'Code KEVIN einlösen'],
  ['Glückwunsch!', 'bq', 'Sie sind der 1.000.000. Zug! Gewinn: nichts.', 'Nichts abholen'],
  ['Cookie-Hinweis', 'bb', 'Dieses Krokodil möchte Ihre Cookies. Alle.', 'Alle füttern'],
];
const ad = o => { const [title, p, text, btn] = pick(ADS); return popup({ title, svg: pieceSVG(p[0], p[1]), text, btn, ad: true, onBtn: () => { play('airhorn', { vol: .4 }); fx.confetti(60); if (Math.random() < .6) ad(); }, ...o }); };

const EV = {
  async australien() { say('v_australia'); fx.shout('AUSTRALIEN', { size: 13, hold: 900, color: '#35ff7a' }); await fx.mode('flip', 2200); },
  async frittiert() { meme('vine', { bus: 'fx' }); play('boom'); fx.shake(18, 900); fx.shout('FRITTIERT', { size: 14, hold: 800, color: '#ff9b2f' }); await fx.mode('fried', 1300); },
  async werbung() { play('error'); ad(); await sleep(250); if (Math.random() < .5) ad(); },
  async rohr() {
    const { W, H } = fx.dims(), e = sprite(PIPE, Math.min(520, W * .8)); play('slidedown', { vol: .5 });
    await anim(e, [{ transform: `translate(${W * .15}px,-120px) rotate(-30deg)` }, { transform: `translate(${W * .12}px,${H * .72}px) rotate(8deg)` }], { duration: 430, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'forwards' }); meme('pipe', { bus: 'fx' }); fx.shake(30, 700); fx.flash('#fff', 120, .6); fx.shout('*metal pipe*', { size: 8, hold: 1000 });
    await anim(e, [{ transform: `translate(${W * .12}px,${H * .72}px) rotate(8deg)` }, { transform: `translate(${W * .18}px,${H * .5}px) rotate(-14deg)` }, { transform: `translate(${W * .22}px,${H * .76}px) rotate(3deg)` }, { transform: `translate(${W * .25}px,${H * .7}px) rotate(-3deg)` }, { transform: `translate(${W * .3}px,${H * 1.2}px) rotate(20deg)` }], { duration: 1300 }); e.remove();
  },
  async ente() {
    const { W, H } = fx.dims(), s = Math.min(230, W * .4), e = sprite(DUCK, s), k = []; for (let i = 0; i <= 14; i++) { k.push({ transform: `translate(${-s + (W + s * 2) * i / 14}px,${H * .62 - (i % 2 ? 46 : 0)}px) rotate(${i % 2 ? 11 : -11}deg)` }); if (i % 3 === 0) meme('quack', { bus: 'fx', delay: i * .17, vol: .9 }); }
    line('Ente', 'quack'); await anim(e, k, { duration: 2500, easing: 'linear' }); e.remove();
  },
  async party() { document.querySelectorAll('.piece').forEach(p => p.classList.add('dance')); meme(Math.random() < .5 ? 'coffin' : 'phonk'); fx.confetti(120); fx.shout('PAUSENDISCO', { size: 12, hold: 1100, color: '#ff62c8' }); await sleep(3300); document.querySelectorAll('.piece').forEach(p => p.classList.remove('dance')); },
  async schwerkraft() {
    play('slideup', { rate: .8 }); fx.shout('SCHWERKRAFT AUS', { size: 9, hold: 700 }); const l = [...document.querySelectorAll('.piece .body')];
    await Promise.all(l.map(b => anim(b, [{ transform: 'none' }, { transform: `translate(${rnd(-90, 90)}%,${rnd(-260, -60)}%) rotate(${rnd(-240, 240)}deg)` }, { transform: `translate(${rnd(-90, 90)}%,${rnd(-260, -60)}%) rotate(${rnd(-300, 300)}deg)` }, { transform: 'none', easing: 'ease-in' }], { duration: 1500 }))); play('brick'); play('boom', { vol: .6 }); fx.shake(22, 500);
  },
  async lag() { const e = document.createElement('div'); e.className = 'wait'; e.innerHTML = '<div class="spin"></div>Verbindung zum Gehirn wird wiederhergestellt …'; fx.layer.append(e); say('v_lag'); fx.mode('lag', 1500); await sleep(1500); e.remove(); play('pop'); },
  async zucker() { const s = $('#stage'); play('boing', { rate: .6 }); await anim(s, [{ scale: '1 1' }, { scale: '1.18 .8' }, { scale: '.82 1.18' }, { scale: '1.12 .9' }, { scale: '.94 1.07' }, { scale: '1 1' }], { duration: 1000 }); },
  async fehler() { for (let i = 0; i < 6; i++) { meme('winerror', { bus: 'fx', vol: .7 }); popup({ title: 'schach.exe', svg: pieceSVG('w', 'p', i), text: pick(['Denken nicht gefunden.', 'Zug war erfolgreich dumm.', 'Bauer reagiert nicht.', 'Nicht genug Aura.', 'Gehirn (0 KB frei)']), btn: 'OK', x: 40 + i * 34, y: 90 + i * 34 }); await sleep(130); } setTimeout(() => { pops.textContent = ''; }, 3500); },
  async chad() { const c = pick(['wr', 'bk', 'br']), { W, H } = fx.dims(), e = sprite(pieceSVG(c[0], c[1]), Math.min(420, H * .6)); meme('eyebrow'); await anim(e, [{ transform: `translate(${W}px,${H * .35}px) rotate(-12deg)` }, { transform: `translate(${W - Math.min(330, H * .47)}px,${H * .35}px) rotate(-16deg)`, offset: .2 }, { transform: `translate(${W - Math.min(340, H * .48)}px,${H * .34}px) rotate(-18deg)`, offset: .8 }, { transform: `translate(${W}px,${H * .35}px) rotate(-12deg)` }], { duration: 2100 }); e.remove(); },
  async sus() { meme('sus'); await fx.closeup(pieceSVG('b', 'p', 1), { c1: '#000', c2: '#7a0014', ms: 1500 }); line('System', 'Schatten-Ronny war nicht der Verräter. 1 Verräter verbleibt.'); },
  async fbi() { meme('fbi'); let i = 0; const h = setInterval(() => { if (!fxState.calm) fx.flash(i++ % 2 ? '#ff0033' : '#0044ff', 330, .38); }, 380); fx.shout('FBI AUFMACHEN', { size: 12, hold: 1300 }); await sleep(1700); clearInterval(h); },
  async sechssieben() { meme('sixseven'); fx.rain(['6', '7', '67'], 46, 60); await sleep(900); },
  async aufmerksamkeit() { const b = $('#runnerBox'); runner.boost(); play('levelup'); fx.shout('AUFMERKSAMKEIT VERLOREN', { size: 8, hold: 1000 }); await anim(b, [{ scale: 1, rotate: '0deg' }, { scale: 1.25, rotate: '-5deg' }, { scale: 1.22, rotate: '5deg' }, { scale: 1, rotate: '0deg' }], { duration: 1700 }); },
  async tung() { meme('tungtung'); for (let i = 0; i < 5; i++) { fx.shout('TUNG', { size: 9 + i * 2, hold: 150 }); fx.shake(8 + i * 4, 180); await sleep(290); } fx.shout('SAHUR', { size: 18, hold: 600, color: '#ff9b2f' }); },
  async rizz() { meme('rizz'); fx.rain(['RIZZ', '+100', 'W'], 26, 40); await sleep(800); },
  async jockey() { meme('jockey'); fx.shout('CHICKEN JOCKEY', { size: 11, hold: 1100, color: '#ffe600' }); fx.rain(['HUHN'], 14, 40); await sleep(1000); },
};
const SMALL = ['werbung', 'zucker', 'sechssieben', 'rizz', 'ente'], MEDIUM = ['rohr', 'lag', 'chad', 'schwerkraft', 'aufmerksamkeit', 'jockey', 'fehler', 'tung'], BIG = ['australien', 'frittiert', 'party', 'sus', 'fbi'];
let bag = [];
export const EVENTS = EV;
/** Zieht aus einem Beutel, damit sich nichts sofort wiederholt. Mit sinkendem IQ kommen größere Brocken dazu. */
export async function random(stage) {
  const pool = stage < 2 ? [...SMALL, 'rohr', 'lag'] : stage < 3 ? [...SMALL, ...MEDIUM] : [...SMALL, ...MEDIUM, ...BIG]; bag = bag.filter(x => pool.includes(x)); if (!bag.length) bag = pool.sort(() => Math.random() - .5);
  const n = bag.pop(); await EV[n](); return n;
}
