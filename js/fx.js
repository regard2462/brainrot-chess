// Effects: particles, shaking, shouting, filters, close-ups.
const $ = s => document.querySelector(s);
export const fxState = { calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
const app = $('#app'), shouts = $('#shouts'), cv = $('#fx'), g = cv.getContext('2d');
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const anim = (el, kf, o = {}) => el.animate(kf, { duration: 500, easing: 'ease-in-out', ...o }).finished.catch(() => {});

let W = 0, H = 0, D = 1;
function size() { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; }
addEventListener('resize', size); size();

let P = [], run = false, t0 = 0;
function loop(t) {
  const dt = Math.min((t - t0) / 1000, .04); t0 = t; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
  P = P.filter(p => (p.t += dt) < p.life);
  for (const p of P) {
    if (p.t < 0) continue;
    p.vy += p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -.45; p.vx *= .6; }
    const k = p.t / p.life; DRAW[p.k](p, k);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (P.length) requestAnimationFrame(loop); else { run = false; g.clearRect(0, 0, W, H); }
}
function add(p) { if (P.length > 900) return; P.push({ t: 0, r: rnd(0, 6), vr: 0, g: 0, drag: 0, vx: 0, vy: 0, s: 10, life: 1, ...p }); if (!run) { run = true; t0 = performance.now(); requestAnimationFrame(loop); } }
const DRAW = {
  dot(p, k) { g.globalAlpha = 1 - k; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s * (1 - k * .6), 0, 7); g.fill(); },
  smoke(p, k) { g.globalAlpha = (1 - k) * .75; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s * (.5 + k * 1.6), 0, 7); g.fill(); g.globalAlpha *= .5; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x - p.s * .2, p.y - p.s * .3, p.s * (.3 + k), 0, 7); g.fill(); },
  fire(p, k) { g.globalAlpha = 1 - k; g.fillStyle = k < .25 ? '#fff6b0' : k < .5 ? '#ffd21f' : k < .75 ? '#ff7a18' : '#6b2a1a'; g.beginPath(); g.arc(p.x, p.y, p.s * (1 - k * .5), 0, 7); g.fill(); },
  shard(p, k) { g.save(); g.globalAlpha = k > .8 ? (1 - k) * 5 : 1; g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.strokeStyle = '#120a20'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-p.s, -p.s * .4); g.lineTo(p.s * .3, -p.s); g.lineTo(p.s, p.s * .5); g.lineTo(-p.s * .4, p.s); g.closePath(); g.fill(); g.stroke(); g.restore(); },
  conf(p, k) { g.save(); g.globalAlpha = k > .85 ? (1 - k) * 6 : 1; g.translate(p.x, p.y); g.rotate(p.r); g.scale(Math.cos(p.t * 9 + p.r), 1); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); },
  star(p, k) { g.save(); g.globalAlpha = 1 - k; g.translate(p.x, p.y); g.rotate(p.r); g.scale(p.s * (1 - k * .4), p.s * (1 - k * .4)); g.fillStyle = p.c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? .32 : 1; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); },
  text(p, k) { g.save(); g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.translate(p.x, p.y); g.rotate(p.r); g.font = `${p.s}px Anton, Impact, sans-serif`; g.textAlign = 'center'; g.lineWidth = p.s * .16; g.lineJoin = 'round'; g.strokeStyle = '#120a20'; g.strokeText(p.txt, 0, 0); g.fillStyle = p.c; g.fillText(p.txt, 0, 0); g.restore(); },
  hit(p, k) { g.save(); g.globalAlpha = 1 - k; g.translate(p.x, p.y); g.strokeStyle = '#fff'; g.lineWidth = 6; for (const a of [.785, 2.356, 3.927, 5.498]) { g.beginPath(); g.moveTo(Math.cos(a) * p.s * .4, Math.sin(a) * p.s * .4); g.lineTo(Math.cos(a) * p.s, Math.sin(a) * p.s); g.stroke(); } g.restore(); },
  ring(p, k) { g.globalAlpha = 1 - k; g.strokeStyle = p.c; g.lineWidth = p.w * (1 - k); g.beginPath(); g.ellipse(p.x, p.y, p.s * (.2 + k * 1.6), p.s * (.2 + k * 1.6) * .55, 0, 0, 7); g.stroke(); },
};
const RAIN = ['#ff3d6e', '#ff9b2f', '#ffe600', '#35ff7a', '#20c7f5', '#9a5bff'];

export const fx = {
  center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width }; },
  explode(x, y, z = 1, cols = ['#fff6e0', '#5a4684', '#cda86d']) {
    const n = fxState.calm ? .4 : 1;
    for (let i = 0; i < 26 * n; i++) { const a = rnd(0, 7), v = rnd(60, 420) * z; add({ k: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rnd(14, 40) * z, life: rnd(.3, .75), drag: 3 }); }
    for (let i = 0; i < 12 * n; i++) { const a = rnd(0, 7), v = rnd(30, 200) * z; add({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, s: rnd(20, 46) * z, c: pick(['#5b5468', '#8d86a0', '#3a3446']), life: rnd(.7, 1.5), drag: 2, t: -.12 }); }
    for (let i = 0; i < 26 * n; i++) { const a = rnd(0, 7), v = rnd(250, 900) * z; add({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, g: 1500, s: rnd(5, 17) * z, c: pick(cols), life: rnd(.9, 1.7), vr: rnd(-14, 14) }); }
    add({ k: 'ring', x, y, s: 170 * z, w: 26, c: '#fff', life: .5 });
  },
  smoke(x, y, n = 8, c = '#e8e2d2', z = 1, vx = 0, vy = 0) { for (let i = 0; i < n; i++) add({ k: 'smoke', x: x + rnd(-14, 14), y: y + rnd(-6, 6), vx: vx + rnd(-130, 130) * z, vy: vy + rnd(-70, 10) * z, s: rnd(9, 24) * z, c, life: rnd(.4, .9), drag: 2 }); },
  fire(x, y, n = 6, z = 1, vx = 0, vy = 0) { for (let i = 0; i < n; i++) add({ k: 'fire', x: x + rnd(-9, 9), y: y + rnd(-9, 9), vx: vx + rnd(-60, 60), vy: vy + rnd(-110, 0), s: rnd(8, 22) * z, life: rnd(.25, .6) }); },
  stars(x, y, n = 24, z = 1, cols = ['#ffe600', '#fff', '#ff9ed2']) { for (let i = 0; i < n; i++) { const a = rnd(0, 7), v = rnd(60, 480) * z; add({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rnd(6, 22), c: pick(cols), life: rnd(.5, 1.2), drag: 2, vr: rnd(-5, 5) }); } },
  splash(x, y, c = '#6b4226', n = 34, z = 1) { for (let i = 0; i < n; i++) { const a = rnd(-2.8, -.3), v = rnd(200, 750) * z; add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1700, s: rnd(4, 14), c, life: rnd(.6, 1.1) }); } },
  confetti(n = 220) { for (let i = 0; i < n; i++) add({ k: 'conf', x: rnd(0, W), y: rnd(-H * .6, -10), vx: rnd(-60, 60), vy: rnd(120, 380), g: 60, s: rnd(10, 24), c: pick(RAIN), life: rnd(2.6, 4.6), vr: rnd(-6, 6) }); },
  rain(txts, n = 40, s = 44) { for (let i = 0; i < n; i++) add({ k: 'text', txt: pick(txts), x: rnd(0, W), y: -60, vy: rnd(250, 700), vx: rnd(-30, 30), s: rnd(s * .6, s * 1.4), c: pick(['#fff', ...RAIN]), life: 2.6, t: -rnd(0, 1.2), vr: rnd(-1.6, 1.6), r: rnd(-.6, .6) }); },
  text(x, y, txt, c = '#fff', s = 40) { const half = Math.min(innerWidth / 2, txt.length * s * .27 + 14); x = Math.max(half, Math.min(innerWidth - half, x)); add({ k: 'text', txt, x, y, vy: -120, vx: rnd(-20, 20), s, c, life: 1.3, r: rnd(-.2, .2), vr: 0 }); },
  hit(x, y, s = 44) { add({ k: 'hit', x, y, s, life: .3, r: 0 }); },
  rainbow(x, y, w) { RAIN.forEach((c, i) => add({ k: 'dot', x, y: y + (i - 2.5) * w / 8, s: w / 11, c, life: .75 })); },
  drip(x, y, c) { add({ k: 'dot', x, y, vy: rnd(30, 90), s: rnd(3, 8), c, life: .6, g: 500 }); },

  shake(p = 10, ms = 420) {
    if (fxState.calm) { p *= .2; }
    const n = Math.max(4, Math.round(ms / 34)), k = [];
    for (let i = 0; i <= n; i++) { const d = p * (1 - i / n); k.push({ translate: `${rnd(-d, d)}px ${rnd(-d, d)}px`, rotate: `${rnd(-d, d) * .05}deg` }); }
    app.animate(k, { duration: ms });
  },
  flash(c = '#fff', ms = 220, o = .85) { if (fxState.calm) return; const e = document.createElement('div'); e.className = 'flash'; e.style.background = c; shouts.append(e); anim(e, [{ opacity: o }, { opacity: 0 }], { duration: ms }).then(() => e.remove()); },
  /** Giant text. hold in ms. */
  shout(txt, { size: s = 15, sub = '', color = '#fff', hold = 900, into = shouts, style = 'slam', y = 0 } = {}) {
    const e = document.createElement('div'); e.className = 'shout'; e.style.color = color; if (y) e.style.setProperty('--y', y + '%');
    const vw = Math.min(W, 1300) / 100, longest = Math.max(...txt.split(' ').map(w => w.length)), fit = Math.min(s * vw, W * .94 / (longest * .5), H * .3);
    e.style.setProperty('--fs', Math.round(Math.max(30, fit)) + 'px');
    const chars = [...txt].map(c => { const q = document.createElement('span'); q.textContent = c; return q; });
    // keep words together
    let w = document.createElement('span'); for (const c of chars) { if (c.textContent === ' ') { e.append(w, ' '); w = document.createElement('span'); } else w.append(c); } e.append(w);
    if (sub) { const q = document.createElement('small'); q.textContent = sub; e.append(q); }
    into.append(e); const tilt = rnd(-6, 6);
    if (style === 'slam') chars.forEach((c, i) => c.animate([{ transform: 'scale(4) rotate(20deg)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 230, delay: i * 22, fill: 'backwards' }));
    // Jitter in em: fixed pixels push small letters over each other on phones (THE ROOOOK turned into THE FOOOOK).
    if (style === 'grow') e.classList.add('grow');
    if (style === 'grow') chars.forEach((c, i) => c.animate([{ transform: `translate(${rnd(-.03, .03)}em,${rnd(-.04, .04)}em)` }, { transform: `translate(${rnd(-.03, .03)}em,${rnd(-.05, .05)}em) scale(1.03)` }], { duration: 70, iterations: Math.ceil(hold / 70), direction: 'alternate' }));
    const a = e.animate(style === 'grow'
      ? [{ transform: `scale(.35) rotate(${tilt}deg)`, opacity: 1 }, { transform: `scale(1.18) rotate(${tilt * .5}deg)`, opacity: 1, offset: .86 }, { transform: `scale(2.2) rotate(${tilt}deg)`, opacity: 0 }]
      : [{ transform: `rotate(${tilt}deg)`, opacity: 1 }, { transform: `rotate(${tilt}deg) scale(1.07)`, opacity: 1, offset: .82 }, { transform: `rotate(${tilt}deg) scale(1.5)`, opacity: 0 }], { duration: hold + 350 });
    return a.finished.catch(() => {}).then(() => e.remove());
  },
  /** A piece filling the whole screen. */
  async closeup(svg, { c1 = '#ff2e4d', c2 = '#ffd21f', ms = 900 } = {}) {
    const e = document.createElement('div'); e.className = 'closeup'; e.innerHTML = `<div class="rays"></div>${svg}`; e.style.setProperty('--c1', c1); e.style.setProperty('--c2', c2);
    shouts.prepend(e); const f = e.querySelector('.fig');
    e.querySelector('.rays').animate([{ transform: 'rotate(0)' }, { transform: `rotate(${fxState.calm ? 4 : 30}deg)` }], { duration: ms });
    f.animate([{ transform: 'translateY(90%) scale(.6)' }, { transform: 'translateY(4%) scale(1.02)', offset: .2, easing: 'linear' }, { transform: 'translateY(0) scale(1.22)' }], { duration: ms, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    await anim(e, [{ clipPath: 'inset(48% 0)' }, { clipPath: 'inset(0)', offset: .14 }, { clipPath: 'inset(0)', offset: .88 }, { clipPath: 'inset(50% 0)' }], { duration: ms, easing: 'linear' }); e.remove();
  },
  async mode(c, ms) { if (fxState.calm && c !== 'grey' && c !== 'lag') return; document.body.classList.add(c); await sleep(ms); document.body.classList.remove(c); },
  layer: shouts, dims: () => ({ W, H }),
};
