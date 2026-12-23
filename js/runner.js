// Der Endlos-Läufer neben dem Brett. Spielt sich selbst, damit niemand nachdenken muss. Tippen = springen.
const cv = document.querySelector('#runner'), g = cv.getContext('2d');
let W = 0, H = 0, run = false, last = 0, t = 0, lane = 1, x = 1, jump = 0, vj = 0, score = 0, speed = 9, things = [], next = 0, crash = 0, combo = 0;
const COL = ['#ff3d6e', '#ff9b2f', '#9a5bff', '#1fa2ff'];
new ResizeObserver(() => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }).observe(cv);
cv.addEventListener('pointerdown', () => { if (!jump) vj = 7.5; });

// z: 0 = Kamera, groß = Horizont.  l: Spur 0..2
const P = (l, z, y = 0) => { const k = 1 / (1 + z * .16), hy = H * .36; return { x: W / 2 + (l - 1) * W * .36 * k, y: hy + (H * .9 - hy) * k - y * H * .16 * k, k }; };
const quad = (a, b, c, d, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.fill(); };

function step(dt) {
  t += dt; speed = Math.min(20, speed + dt * .12); score += dt * speed * 7; next -= dt * speed;
  if (next < 0) { const free = Math.floor(Math.random() * 3); for (let l = 0; l < 3; l++) if (l !== free && Math.random() < .7) things.push({ l, z: 48, k: Math.random() < .55 ? 'zug' : 'zaun', c: COL[Math.floor(Math.random() * 4)], len: 7 }); for (let i = 0; i < 5; i++) things.push({ l: free, z: 46 + i * 2, k: 'coin' }); next = 13; }
  for (const o of things) o.z -= speed * dt;
  const near = things.filter(o => o.k !== 'coin' && o.z > -1 && o.z < 9), hot = l => near.some(o => o.l === l);
  if (hot(lane)) { const e = [0, 1, 2].filter(l => !hot(l)).sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0]; if (e !== undefined) lane = e; else if (!jump) vj = 7.5; }
  x += (lane - x) * Math.min(1, dt * 11); jump = Math.max(0, jump + vj * dt); vj = jump > 0 || vj > 0 ? vj - 20 * dt : 0; if (!jump) vj = Math.max(0, vj);
  for (const o of things) if (o.k === 'coin' && o.z < .5 && o.z > -1 && Math.abs(o.l - x) < .4 && !o.got) { o.got = 1; score += 50; combo++; }
  things = things.filter(o => o.z + (o.len || 0) > -2 && !o.got);
}
function draw() {
  const hy = H * .36; let s = g.createLinearGradient(0, 0, 0, hy); s.addColorStop(0, '#2aa8ff'); s.addColorStop(1, '#c9f3ff'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { const w = W / 6, bx = (i * w * 1.1 - (t * 9) % (w * 1.1)), h = H * (.09 + .13 * ((i * 37 % 10) / 10)); g.fillStyle = ['#7d6bd6', '#5f8fe0', '#e07ab0'][i % 3]; g.fillRect(bx, hy - h, w * .9, h); g.fillStyle = '#ffffff66'; for (let j = 0; j < 3; j++) g.fillRect(bx + w * .15 + j * w * .24, hy - h + 8, w * .1, h * .5); }
  g.fillStyle = '#5fbf4a'; g.fillRect(0, hy, W, H - hy); quad(P(-.62, 60), P(2.62, 60), P(2.62, -1), P(-.62, -1), '#8a7560');
  for (let i = 0; i < 26; i++) { const z = i * 2 - (t * speed) % 2; if (z < -.9) continue; for (let l = 0; l < 3; l++) quad(P(l - .34, z), P(l + .34, z), P(l + .34, z - .5), P(l - .34, z - .5), '#5e4a38'); }
  for (let l = 0; l < 3; l++) for (const e of [-.24, .24]) quad(P(l + e - .025, 60), P(l + e + .025, 60), P(l + e + .025, -1), P(l + e - .025, -1), '#dfe6ee');
  let me = false; const guy = () => { me = true; hero(); };
  for (const o of [...things].sort((a, b) => b.z - a.z)) {
    if (!me && o.z < 0) guy();
    if (o.k === 'coin') { const p = P(o.l, o.z, .55), r = W * .045 * p.k; g.fillStyle = '#b36b00'; g.beginPath(); g.ellipse(p.x, p.y, r * Math.abs(Math.cos(t * 6 + o.z)) + 1, r, 0, 0, 7); g.fill(); g.fillStyle = '#ffd21f'; g.beginPath(); g.ellipse(p.x, p.y, r * .75 * Math.abs(Math.cos(t * 6 + o.z)) + .5, r * .8, 0, 0, 7); g.fill(); }
    else if (o.k === 'zug') { const z = Math.max(o.z, -.95), b = o.z + o.len, h = 2.5; quad(P(o.l - .42, b, h), P(o.l + .42, b, h), P(o.l + .42, z, h), P(o.l - .42, z, h), '#fff'); const side = o.l < 1 ? .42 : -.42; if (o.l !== 1) quad(P(o.l + side, b, h), P(o.l + side, z, h), P(o.l + side, z), P(o.l + side, b), '#120a2099'), quad(P(o.l + side, b, h), P(o.l + side, z, h), P(o.l + side, z), P(o.l + side, b), o.c + '99'); quad(P(o.l - .42, z, h), P(o.l + .42, z, h), P(o.l + .42, z), P(o.l - .42, z), o.c); quad(P(o.l - .3, z, h * .88), P(o.l + .3, z, h * .88), P(o.l + .3, z, h * .5), P(o.l - .3, z, h * .5), '#1b2440'); for (const q of [-.26, .26]) { const p = P(o.l + q, z, .4); g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(p.x, p.y, W * .03 * p.k, 0, 7); g.fill(); } }
    else { const z = Math.max(o.z, -.95); quad(P(o.l - .4, z, .8), P(o.l + .4, z, .8), P(o.l + .4, z, .35), P(o.l - .4, z, .35), '#ff1744'); for (let i = 0; i < 3; i++) quad(P(o.l - .34 + i * .27, z, .8), P(o.l - .22 + i * .27, z, .8), P(o.l - .28 + i * .27, z, .35), P(o.l - .4 + i * .27, z, .35), '#fff'); for (const q of [-.36, .33]) quad(P(o.l + q, z, .8), P(o.l + q + .05, z, .8), P(o.l + q + .05, z), P(o.l + q, z), '#333'); }
  }
  if (!me) guy(); g.textAlign = 'right'; g.font = `${Math.round(W * .1)}px Anton, Impact, sans-serif`; g.lineWidth = W * .022; g.lineJoin = 'round'; g.strokeStyle = '#120a20'; g.fillStyle = '#fff'; const q = String(Math.floor(score)).padStart(6, '0'); g.strokeText(q, W - 12, W * .13); g.fillText(q, W - 12, W * .13);
}
function hero() {                       // ein Bauer mit Rucksack auf dem Hoverboard
  const p = P(x, 0, jump * .55), s = W * .13, sh = P(x, 0); g.fillStyle = '#0005'; g.beginPath(); g.ellipse(sh.x, sh.y, s * .7, s * .16, 0, 0, 7); g.fill(); g.save(); g.translate(p.x, p.y); g.rotate((lane - x) * .5 + Math.sin(t * 14) * .05); g.lineWidth = 3.5; g.strokeStyle = '#120a20'; g.lineJoin = 'round';
  g.fillStyle = '#35ff7a'; g.beginPath(); g.ellipse(0, -2, s * .85, s * .18, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(-s * .5, -s * .15); g.quadraticCurveTo(-s * .15, -s * .6, -s * .2, -s * 1.1); g.lineTo(s * .2, -s * 1.1); g.quadraticCurveTo(s * .15, -s * .6, s * .5, -s * .15); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff3d6e'; g.beginPath(); g.roundRect(-s * .3, -s * 1.05, s * .6, s * .62, 6); g.fill(); g.stroke(); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(0, -s * 1.5, s * .46, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#1fa2ff'; g.beginPath(); g.arc(0, -s * 1.56, s * .47, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.restore();
}
function loop(n) { if (!run) return; const dt = Math.min((n - last) / 1000, .05); last = n; if (W && !document.hidden) { step(dt); draw(); } requestAnimationFrame(loop); }
export function start() { if (run) return; run = true; last = performance.now(); requestAnimationFrame(loop); }
export function stop() { run = false; }
export function boost() { speed = Math.min(26, speed + 3); }
