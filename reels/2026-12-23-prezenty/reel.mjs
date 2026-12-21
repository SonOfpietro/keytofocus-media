// Key to Focus – rolka „Prezenty” (format C: ilustrowana mini-scenka, styl v2, stała obsada: ONA)
// Pomysł wybrany przez Dawida 21.12 (nr 1 z panelu).
// Jedno zdanie: Ona zapakowała klucz do prezentu i nie może scrollować, dopóki tata go nie rozpakuje.
// Plansze: „Prezenty zawsze pakuję / w Wigilię. O 17:00.” → „Klucz zapakowałam / do któregoś prezentu.”
//          → „Przecież nie będę / ich rozpakowywać.” → „W tym roku skończyłam / dzień wcześniej.”
//          → „Tata dostał skarpety / i klucz do Instagrama.”
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { castSVG, castHands } from '../../engine/cast/cast.mjs';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── narzędzia stylu v2
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241];
const WOOD = [18, 54, 41], PAPER = [214, 238, 227], WRAP = [28, 100, 76], WRAP_T = [38, 126, 96], CARD = [16, 48, 37];
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = t => 1 - Math.pow(1 - t, 3);
const back = t => { const s = 1.5; const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const TAU = Math.PI * 2;
const CX = 470;

const main = createCanvas(W, H), ctx = main.getContext('2d');
const glow = createCanvas(270, 480);
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 2412; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();
let seed = 2324; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const font = (c, fam, size) => { c.font = `${size}px ${fam}`; };
function fit(c, str, fam, max, maxW) { font(c, fam, max); const w = c.measureText(str).width; return w > maxW ? Math.floor(max * maxW / w) : max; }
function text(c, str, x, y, fam, size, col, a = 1, align = 'center') { if (a <= 0) return; c.save(); font(c, fam, size); c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = rgba(col, a); c.fillText(str, x, y); c.restore(); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
function camera(c, P, Q, s, rot = 0) { c.translate(Q[0], Q[1]); c.rotate(rot); c.scale(s, s); c.translate(-P[0], -P[1]); }
function radial(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}
// plansze: at ≤ 0 = widoczne od pierwszej klatki; a1 = koniec
function lines(c, t, a1, rows, max = 88) {
  const out = prog(t, a1 - .22, a1);
  let s = max; for (const [str] of rows) s = Math.min(s, fit(c, str, 'M8', max, 760));
  rows.forEach(([str, at, col, y]) => {
    const p = at <= 0 ? 1 : ease(prog(t, at, at + .28));
    const a = p * (1 - out); if (a <= 0) return;
    text(c, str, CX, y + (1 - p) * 14 - out * 8, 'M8', s, col, a);
  });
}
const inS = (t, k) => t >= S[k][0] && t < S[k][1];

// ════════════════ ONA – wygląd tylko z engine/cast; ręce liczone klatka po klatce (opts.hands)
const WHO = 'ona', ARM = 106 + 98, HAND_Y0 = { floor: -424 + (244 - 62) + 22 + ARM * .92, stand: -424 + 22 + ARM * .92 };
const cache = new Map();
async function img(o) {
  const q = o.hands ? [o.hands.l, o.hands.r].map(h => h.map(v => v.toFixed(3)).join()).join('|') : '';
  const key = [o.pose, o.expr, o.part, q, (o.tilt ?? 0).toFixed(3), o.elbow].join('/');
  if (!cache.has(key)) { if (cache.size > 80) cache.clear(); cache.set(key, await loadImage(Buffer.from(castSVG(WHO, { ...o, width: 920, height: 1640, id: 'x' + cache.size })))); }
  return cache.get(key);
}
const breath = t => 1 + .005 * (1 + Math.sin(t * TAU / 3.4));
// postać w świecie: A = { x, y, k, kind }; dłonie podawane we współrzędnych świata
const toHand = (A, p) => [(p[0] - A.x) / (A.k * ARM), ((p[1] - A.y) / A.k - HAND_Y0[A.kind]) / ARM];
async function actor(c, A, t, st, between) {
  const o = { pose: A.kind === 'floor' ? 'floorhold' : 'stand', hands: { l: toHand(A, st.l), r: toHand(A, st.r) }, tilt: st.tilt ?? 0, elbow: st.elbow || 'out' };
  const expr = st.expr, k = A.k, b = breath(t);
  const put = im => { c.save(); c.translate(A.x, A.y); c.scale(1, b); c.drawImage(im, -230 * k, -800 * k, 460 * k, 820 * k); c.restore(); };
  put(await img({ ...o, expr, part: 'body' }));
  if (between) between(c);
  put(await img({ ...o, expr, part: 'arms' }));
}
// klatki kluczowe: [[t, wartość], …] z łagodnym przejściem; wartość = liczba albo punkt
function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const p = ease(prog(t, K[i - 1][0], K[i][0])), a = K[i - 1][1], b = K[i][1]; return Array.isArray(a) ? lerp2(a, b, p) : lerp(a, b, p); }
  return K[K.length - 1][1];
}
// mina: zmiana zawsze przez mrugnięcie (3 klatki)
function face(t, K) {
  let e = K[0][1]; for (const [at, x] of K) if (t >= at) e = x;
  const b = K.slice(1).some(([at]) => t >= at - .05 && t < at + .05) || TL.blinks.some(b => t >= b && t < b + .12);
  return b ? 'down' : e;
}

// ════════════════ REKWIZYTY
// klucz: tag NFC na kółku (płasko: sq < 1)
function keyTag(c, x, y, s, o = {}) {
  const { rot = 0, sq = 1, a = 1, g = 1 } = o;
  c.save(); c.globalAlpha *= a;
  if (g > 0) radial(c, x, y, 190 * s, MINT, .32 * g);
  c.translate(x, y); c.rotate(rot); c.scale(s, s * sq);
  c.beginPath(); c.arc(0, -84, 26, 0, TAU); c.strokeStyle = rgba([20, 70, 54]); c.lineWidth = 13; c.stroke(); c.strokeStyle = rgba(PAPER); c.lineWidth = 7; c.stroke();
  c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fillStyle = rgba([10, 46, 34]); c.fill(); c.strokeStyle = rgba(MINT); c.lineWidth = 7; c.stroke();
  keyGlyph(c, 2, 4, 48, MINT, 1);
  c.restore();
}
function bow(c, x, y, s, p = 1) {
  if (p <= 0) return;
  c.save(); c.translate(x, y); c.scale(s * p, s * p); c.fillStyle = rgba(PAPER); c.strokeStyle = rgba([70, 130, 108]); c.lineWidth = 3; c.lineJoin = 'round';
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(k * 20, -46, k * 78, -58, k * 74, -20); c.bezierCurveTo(k * 72, 12, k * 26, 10, 0, 0); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(k * 4, 0); c.lineTo(k * 44, 36); c.lineTo(k * 26, 40); c.lineTo(k * 24, 28); c.lineTo(-k * 2, 6); c.closePath(); c.fill(); c.stroke();
  }
  rr(c, -13, -14, 26, 24, 8); c.fill(); c.stroke(); c.restore();
}
function dots(c, x, y, w, h, s) {
  for (let r = 0, yy = y + 16 * s; yy < y + h; yy += 34 * s, r++) for (let xx = x + (r % 2 ? 40 : 18) * s; xx < x + w; xx += 44 * s) {
    c.beginPath(); c.moveTo(xx, yy - 7 * s); c.lineTo(xx + 5 * s, yy); c.lineTo(xx, yy + 7 * s); c.lineTo(xx - 5 * s, yy); c.closePath(); c.fillStyle = rgba(MINT, .42); c.fill();
  }
}
// pudełko: (x, y) = środek dolnej krawędzi przodu; top = głębokość wieka
function boxShape(x, y, w, h, d) { const i = w * .07; return { front: [x - w / 2, y - h, w, h], top: [[x - w / 2 + i, y - h - d], [x + w / 2 - i, y - h - d], [x + w / 2, y - h], [x - w / 2, y - h]] }; }
function gift(c, x, y, w, h, o = {}) {
  const { plain = false, ribbon = 1, bowP = 1, xray = 0, rot = 0, s = 1, d = h * .34 } = o;
  c.save(); if (rot || s !== 1) { c.translate(x, y - h / 2); c.rotate(rot); c.scale(s, s); c.translate(-x, -(y - h / 2)); }
  const B = boxShape(x, y, w, h, d), u = w / 230;
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, y + 2, w * .54, 12 * u, 0, 0, TAU); c.fill();
  poly(c, B.top); c.fillStyle = rgba(plain ? [26, 72, 55] : WRAP_T); c.fill();
  rr(c, ...B.front, 4); c.fillStyle = rgba(plain ? CARD : WRAP); c.fill();
  if (!plain) {
    c.save(); rr(c, ...B.front, 4); c.clip(); dots(c, ...B.front, u); c.restore();
    c.save(); poly(c, B.top); c.clip(); dots(c, x - w / 2, y - h - d, w, d, u); c.restore();
  }
  if (xray > 0) {   // klucz widoczny przez papier – wie tylko widz
    c.save(); rr(c, ...B.front, 4); c.clip(); c.fillStyle = rgba([7, 30, 22], .8 * xray); c.fillRect(...B.front); c.restore();
    keyTag(c, x, y - h * .4, .8 * u, { a: xray, rot: .5 });
  }
  c.strokeStyle = rgba(SAGE, plain ? .45 : .8); c.lineWidth = 4; c.lineJoin = 'round'; poly(c, B.top); c.stroke(); rr(c, ...B.front, 4); c.stroke();
  if (!plain && ribbon > 0 && xray < .5) {
    const rw = w * .1; c.fillStyle = rgba(PAPER, .95 * (1 - xray * 2));
    c.fillRect(x - rw / 2, y - h, rw, h * ribbon);
    poly(c, [[x - rw * .42, y - h - d], [x + rw * .42, y - h - d], [x + rw / 2, y - h], [x - rw / 2, y - h]]); c.fill();
  }
  if (!plain) bow(c, x, y - h - d * .5, u * .95, bowP);
  if (plain) { c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * .1, y - h); c.lineTo(x - w * .1, y - h * .72); c.lineTo(x + w * .1, y - h * .72); c.lineTo(x + w * .1, y - h); c.stroke(); }
  c.restore();
}
function phoneSmall(c, x, y, s, rot, lit) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); rr(c, -30, -52, 60, 104, 11); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.strokeStyle = rgba(SAGE); c.lineWidth = 4; c.stroke();
  if (lit) { rr(c, -23, -45, 46, 90, 6); c.fillStyle = rgba(MINT, .85); c.fill(); } c.restore();
}
function paperRoll(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  rr(c, -150, -26, 300, 52, 24); c.fillStyle = rgba(WRAP); c.fill(); c.save(); rr(c, -150, -26, 300, 52, 24); c.clip(); dots(c, -150, -26, 300, 52, 1); c.restore();
  c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 4; rr(c, -150, -26, 300, 52, 24); c.stroke(); c.beginPath(); c.ellipse(138, 0, 12, 24, 0, 0, TAU); c.fillStyle = rgba(BG0); c.fill(); c.stroke(); c.restore();
}
function scissors(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-20, -10); c.lineTo(80, 24); c.moveTo(-20, 10); c.lineTo(80, -24); c.stroke();
  c.lineWidth = 7; c.strokeStyle = rgba(MINT, .8); for (const k of [-1, 1]) { c.beginPath(); c.ellipse(-44, k * 22, 24, 17, k * .3, 0, TAU); c.stroke(); } c.restore();
}

// ── choinka, girlanda, kalendarz, pokój
const BULBS = [[.03, 6], [.17, 5], [.31, 5], [.45, 4], [.58, 4], [.72, 3], [.86, 2]].flatMap(([u, n], r) => Array.from({ length: n }, (_, i) => [u + (rnd() - .5) * .05, ((i + .5 + (r % 2 ? .18 : -.18)) / n * 2 - 1) * .92, rnd()]));
function tree(c, x, y, h, t, pow = 1) {
  radial(c, x, y - h * .5, h * .72, MINT, .1 * pow);
  c.fillStyle = rgba(WOOD); c.fillRect(x - h * .035, y - h * .1, h * .07, h * .1); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 3; c.strokeRect(x - h * .035, y - h * .1, h * .07, h * .1);
  const T = [[.08, .3, .62], [.3, .235, .8], [.52, .17, .95]];           // [dół, połowa szerokości, góra] w ułamkach wysokości
  for (const [b, w, top] of T) {
    const y0 = y - h * b, y1 = y - h * top, hw = h * w;
    c.beginPath(); c.moveTo(x, y1); c.quadraticCurveTo(x + hw * .35, lerp(y1, y0, .6), x + hw, y0);
    for (let i = 0; i < 4; i++) { const xa = x + hw - (i + .5) * hw / 2, xb = x + hw - (i + 1) * hw / 2; c.quadraticCurveTo(xa, y0 + h * .035, xb, y0); }
    c.quadraticCurveTo(x - hw * .35, lerp(y1, y0, .6), x, y1); c.closePath();
    c.fillStyle = rgba([17, 64, 48]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
  }
  for (const [u, v, w] of BULBS) {
    const yy = y - h * lerp(.13, .84, u), hw = h * .235 * (1 - u * .86), xx = x + v * hw;
    const on = .55 + .45 * Math.sin(t * 1.6 + w * 9), col = w < .5 ? MINT : PAPER;
    radial(c, xx, yy, h * .04, col, .35 * on * pow); c.beginPath(); c.arc(xx, yy, h * .009 + 1.5, 0, TAU); c.fillStyle = rgba(col, .55 + .45 * on); c.fill();
  }
  const sy = y - h * .97, R = h * .05; radial(c, x, sy, R * 4, PAPER, .3 * pow);
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .45 : R; c.lineTo(x + Math.cos(a) * r, sy + Math.sin(a) * r); } c.closePath(); c.fillStyle = rgba(PAPER); c.fill();
}
function garland(c, y, t, pow = 1) {
  const f = x => y + 46 * Math.sin((x % 540) / 540 * Math.PI);
  c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 3; c.beginPath(); for (let x = -100; x <= 1180; x += 12) c.lineTo(x, f(x + 540)); c.stroke();
  for (let i = 0, x = -80; x < 1180; x += 72, i++) { const yy = f(x + 540) + 10, on = .6 + .4 * Math.sin(t * 1.8 + i * 1.7); radial(c, x, yy, 34, i % 3 ? MINT : PAPER, .32 * on * pow); c.beginPath(); c.arc(x, yy, 6, 0, TAU); c.fillStyle = rgba(i % 3 ? MINT : PAPER, .5 + .5 * on); c.fill(); }
}
function calPage(c, w, h, day) { rr(c, -w / 2, 0, w, h, 8); c.fillStyle = rgba(PAPER); c.fill(); c.fillStyle = rgba([34, 112, 86]); rr(c, -w / 2, 0, w, h * .26, [8, 8, 0, 0]); c.fill(); text(c, 'GRUDZIEŃ', 0, h * .19, 'M8', w * .145, INK); text(c, day, 0, h * .84, 'M8', w * .6, [9, 40, 30]); }
function calendar(c, x, y, s, day, tear = 0, next = '24') {
  const w = 150, h = 180; c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = rgba([8, 30, 22]); rr(c, -w / 2 - 8, -8, w + 16, h + 18, 12); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.stroke();
  calPage(c, w, h, tear > 0 ? next : day);
  if (tear > 0 && tear < 1) { c.save(); c.translate(tear * 60, tear * tear * 330); c.rotate(tear * .7); c.globalAlpha *= 1 - Math.max(0, tear - .6) / .4; calPage(c, w, h, day); c.restore(); }
  c.fillStyle = rgba(SAGE); for (const k of [-1, 1]) { c.beginPath(); c.arc(k * w * .28, 0, 6, 0, TAU); c.fill(); }
  c.restore();
}
function room(c, t, floorY, eve = 0) {
  c.fillStyle = rgba(BG0); c.fillRect(-600, -600, 2400, 3200);
  const g = c.createRadialGradient(560, 1040, 60, 560, 1040, 1100); g.addColorStop(0, rgba([14, 46, 35])); g.addColorStop(1, rgba(BG0, 0)); c.fillStyle = g; c.fillRect(-600, -600, 2400, 3200);
  const fg = c.createLinearGradient(0, floorY, 0, floorY + 460); fg.addColorStop(0, rgba([11, 36, 27])); fg.addColorStop(1, rgba(BG0)); c.fillStyle = fg; c.fillRect(-600, floorY, 2400, 1200);
  c.strokeStyle = rgba(SAGE, .28); c.lineWidth = 3; c.beginPath(); c.moveTo(-600, floorY); c.lineTo(1800, floorY); c.stroke();
  if (eve) radial(c, 560, 900, 900, MINT, .05);
}
function rug(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = rgba([15, 52, 40]); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 4; c.stroke(); c.beginPath(); c.ellipse(x, y, rx * .88, ry * .82, 0, 0, TAU); c.strokeStyle = rgba(MINT, .16); c.stroke(); }

// ════════════════ SCENY W POKOJU (siedzi na dywanie)
const A = { x: 470, y: 1500, k: 1.7, kind: 'floor' };
const GW = 190, GH = 118;                      // wszystkie prezenty takie same – dlatego nie wie, w którym jest klucz
const STACK = [[118, 1660], [118, 1500], [118, 1340]];
const BX = 470, BY = 1640, BW = 330, BH = 128, BD = 62;     // paczka na wprost, w trakcie pakowania
function roomSit(c, t, day = '23') {
  room(c, t, 1390); garland(c, 556, t); calendar(c, 150, 700, 1.05, day);
  tree(c, 905, 1420, 800, t); rug(c, 470, 1590, 560, 150);
}
// pakowanie: klapa papieru zawija się z boku na wierzch i przykrywa klucz
function flap(c, side, p, col) {
  if (p <= 0) return;
  const h0 = [BX + side * (BW / 2 - BW * .07), BY - BH - BD], h1 = [BX + side * BW / 2, BY - BH];
  const ang = p * Math.PI, R = BW * .56, dx = side * Math.cos(ang) * R, dy = -Math.sin(ang) * R * .8 + (1 - p) * 90;
  poly(c, [h0, [h0[0] + dx * .92, h0[1] + dy], [h1[0] + dx, h1[1] + dy], h1]); c.fillStyle = rgba(col); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
}
const flapTip = (side, p) => { const ang = p * Math.PI, R = BW * .56; return [BX + side * BW / 2 + side * Math.cos(ang) * R * .9, BY - BH - 20 - Math.sin(ang) * R * .8 + (1 - p) * 80]; };

async function sceneHook(c, t) {
  roomSit(c, t);
  for (let i = 0; i < 2; i++) gift(c, ...STACK[i], GW, GH);
  gift(c, 905, 1700, 180, 110, { plain: true }); gift(c, 890, 1556, 150, 90, { plain: true });
  const f1 = eOut(prog(t, E.fold1, E.fold1 + .38)), f2 = eOut(prog(t, E.fold2, E.fold2 + .38));
  const rib = ease(prog(t, E.ribbon, E.ribbon + .28)), bw = back(prog(t, E.bow, E.bow + .25)), go = ease(prog(t, E.topile, E.topile + .38));
  const pick = t >= E.pickup + .22;
  const PH0 = [676, 1428];       // telefon leży na kolanie, w zasięgu ręki
  const L = kf(t, [[0, flapTip(-1, 0)], [E.fold1, flapTip(-1, 0)], [E.fold1 + .2, flapTip(-1, .5)], [E.fold1 + .38, [BX - 40, BY - BH - 40]], [E.ribbon, [BX - 90, BY - BH - 30]], [E.bow, [BX - 34, BY - BH - 60]], [E.topile, [BX - 80, BY - BH - 20]], [E.topile + .36, [240, 1440]], [E.pickup + .2, [330, 1470]], [E.pickup + .55, [430, 1330]]]);
  const R = kf(t, [[0, flapTip(1, 0)], [E.fold2, flapTip(1, 0)], [E.fold2 + .2, flapTip(1, .5)], [E.fold2 + .38, [BX + 40, BY - BH - 40]], [E.ribbon + .15, [BX + 90, BY - BH - 30]], [E.bow, [BX + 34, BY - BH - 60]], [E.topile, [BX + 80, BY - BH - 20]], [E.pickup, [580, 1430]], [E.pickup + .22, PH0], [E.pickup + .55, [506, 1322]]]);
  const st = { l: L, r: R, tilt: kf(t, [[0, .05], [E.pickup, .04], [E.pickup + .5, .1]]), expr: face(t, [[0, 'happy'], [E.fold1 + .1, 'neutral'], [E.bow, 'happy'], [E.pickup + .25, 'down']]) };
  await actor(c, A, t, st, cc => {
    if (go < 1) {
      if (go > 0) { const p = [lerp(BX, STACK[2][0], go), lerp(BY, STACK[2][1], go) - Math.sin(go * Math.PI) * 60], k = lerp(1, GW / BW, go); gift(cc, p[0], p[1], BW * k, BH * k, { d: BD * k }); }
      else {
        // arkusz papieru pod pudełkiem, zwykłe pudełko, na nim klucz
        if (f2 < 1) { poly(cc, [[BX - 330, BY - 100], [BX + 330, BY - 100], [BX + 380, BY + 26], [BX - 380, BY + 26]]); cc.globalAlpha = 1 - Math.max(f1, f2) * .6; cc.fillStyle = rgba([22, 78, 60]); cc.fill(); cc.strokeStyle = rgba(SAGE, .5); cc.lineWidth = 3; cc.stroke(); cc.globalAlpha = 1; }
        const wrapped = f2 >= 1;
        if (wrapped) gift(cc, BX, BY, BW, BH, { d: BD, ribbon: rib, bowP: bw });
        else {
          gift(cc, BX, BY, BW, BH, { d: BD, plain: true });
          keyTag(cc, BX + 4, BY - BH - BD * .36, 1.12, { sq: .42, rot: 0, g: 1 });
          // przód zasłania się papierem od dołu
          const fp = Math.max(f1 * .6, f2); cc.save(); rr(cc, BX - BW / 2, BY - BH * fp, BW, BH * fp, 4); cc.fillStyle = rgba(WRAP); cc.fill(); cc.clip(); dots(cc, BX - BW / 2, BY - BH, BW, BH, BW / 230); cc.restore();
          flap(cc, -1, f1, WRAP_T); flap(cc, 1, f2, WRAP_T);
        }
      }
    }
    if (!pick) phoneSmall(cc, PH0[0] + 14, PH0[1] - 4, 1.25, 1.2, false);
  });
  if (go >= 1) gift(c, ...STACK[2], GW, GH);
  if (pick) {
    const hs = castHands(WHO, 'floorhold', { hands: { l: toHand(A, st.l), r: toHand(A, st.r) } }), at = h => [A.x + h[0] * A.k, A.y + h[1] * A.k * breath(t)];
    const PL = at(hs.l), PR = at(hs.r), up = ease(prog(t, E.pickup + .22, E.pickup + .5));   // rzeczywiste położenie dłoni
    phoneSmall(c, lerp(PR[0] + 14, (PL[0] + PR[0]) / 2, up), PR[1] - lerp(4, 44, up), lerp(1.25, 1.5, up), lerp(1.2, 0, up), t > E.pickup + .42);
    for (const P of [PL, PR]) { c.beginPath(); c.arc(P[0], P[1], 17 * A.k, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); }
    if (t > E.pickup + .42) radial(c, 470, 1060, 260, MINT, .22 * prog(t, E.pickup + .42, E.pickup + .55));
  }
}

// 2. telefon w zbliżeniu – własny, uproszczony ekran blokady (duża kłódka, „Zablokowane”)
const PH = { x: 470 - 320, y: 330, w: 640, h: 1150, b: 18 };
function lockIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = rgba(MINT); c.lineWidth = 22; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-48, -10); c.lineTo(-48, -62); c.arc(0, -62, 48, Math.PI, 0); c.lineTo(48, -10); c.stroke();
  rr(c, -78, -18, 156, 124, 22); c.fillStyle = rgba(MINT); c.fill(); c.beginPath(); c.arc(0, 30, 16, 0, TAU); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.fillRect(-6, 34, 12, 34); c.restore();
}
const BOKEH = Array.from({ length: 16 }, () => [rnd() * 1080, rnd() * 1800, 40 + rnd() * 70, rnd()]);
function finger(c, x0, y0, x1, y1, w) {   // palec: kapsułka z obrysem i paznokciem
  c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = rgba([44, 110, 88]); c.lineWidth = w + 7; c.stroke(); c.strokeStyle = rgba(SAGE); c.lineWidth = w; c.stroke();
}
function sceneLock(c, t) {
  room(c, t, 1600);
  for (const [x, y, r, v] of BOKEH) { c.beginPath(); c.arc(x, y + 8 * Math.sin(t + v * 9), r, 0, TAU); c.fillStyle = rgba(v < .6 ? MINT : PAPER, .05 + .04 * Math.sin(t * 1.4 + v * 20)); c.fill(); }
  c.save(); camera(c, [470, 900], [470, 900], lerp(1, 1.035, ease(prog(t, ...S.lock))));
  const { x, y, w, h, b } = PH, sx = x + b, sy = y + b, sw = w - 2 * b, sh = h - 2 * b;
  // rękaw i dłoń za telefonem
  poly(c, [[x + 200, 1980], [x + 270, y + h - 70], [x + w - 30, y + h - 120], [x + w + 170, 1980]]); c.fillStyle = rgba([28, 77, 59]); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.ellipse(x + w * .66, y + h - 130, 290, 250, -.25, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba([44, 110, 88]); c.lineWidth = 4; c.stroke();
  poly(c, [[x + 215, y + h + 95], [x + w + 95, y + h + 20], [x + w + 120, y + h + 100], [x + 235, y + h + 180]]); c.fillStyle = rgba([34, 92, 71]); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 6; c.stroke();
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 50; c.shadowOffsetY = 24; rr(c, x, y, w, h, 74); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.restore();
  rr(c, x, y, w, h, 74); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 6; c.stroke();
  c.save(); rr(c, sx, sy, sw, sh, 58); c.clip(); c.fillStyle = rgba([9, 26, 20]); c.fillRect(sx, sy, sw, sh);
  const la = ease(prog(t, E.lock - .1, E.lock + .1)); c.globalAlpha = la;
  text(c, '20:14', sx + sw / 2, sy + 122, 'JB7', 56, SAGE, .8);
  const m = 46, x0 = sx + m, x1 = sx + sw - m, y0 = sy + 176, y1 = sy + 790, LL = 76, RR = 32; c.strokeStyle = rgba(MINT, .9); c.lineWidth = 8; c.lineCap = 'round';
  for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) { c.beginPath(); c.moveTo(cx, cy + dy * LL); c.lineTo(cx, cy + dy * RR); c.quadraticCurveTo(cx, cy, cx + dx * RR, cy); c.lineTo(cx + dx * LL, cy); c.stroke(); }
  lockIcon(c, sx + sw / 2, sy + 372, 1.12 * lerp(.72, 1, back(prog(t, E.lock, E.lock + .3))));
  text(c, 'Zablokowane', sx + sw / 2, sy + 584, 'M8', 84, MINT); text(c, 'Instagram', sx + sw / 2, sy + 662, 'M6', 52, INK, .95); text(c, 'Odblokujesz tylko kluczem', sx + sw / 2, sy + 734, 'M6', 38, SAGE, .95);
  c.globalAlpha = 1; const g = c.createLinearGradient(sx, sy, sx + sw, sy + sh * .6); g.addColorStop(0, rgba(INK, .05)); g.addColorStop(.5, rgba(INK, 0)); c.fillStyle = g; c.fillRect(sx, sy, sw, sh); c.restore();
  rr(c, x + w / 2 - 52, y + 32, 104, 22, 11); c.fillStyle = rgba(BG0); c.fill();
  // palce z lewej krawędzi, kciuk z prawej: dotyka ekranu i się cofa
  for (let i = 0; i < 4; i++) finger(c, x - 26, y + h - 372 + i * 88 + i * i * 2, x + 12, y + h - 380 + i * 88 + i * i * 2, 72 - i * 5);
  const tap = Math.sin(Math.PI * prog(t, S.lock[0], E.lock + .12)), tx = lerp(x + w - 40, x + w - 170, tap), ty = lerp(y + h - 262, y + h - 300, tap);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [lw, col] of [[91, [44, 110, 88]], [84, SAGE]]) { c.beginPath(); c.moveTo(x + w + 60, y + h - 60); c.quadraticCurveTo(x + w + 50, y + h - 190, tx, ty); c.strokeStyle = rgba(col); c.lineWidth = lw; c.stroke(); }
  c.save(); c.translate(tx - 10, ty - 4); c.rotate(-.5); rr(c, -26, -20, 44, 38, 16); c.fillStyle = rgba(PAPER, .75); c.fill(); c.restore();
  c.restore();
}

// 3. stos takich samych prezentów; w jednym prześwieca klucz
function scenePile(c, t) {
  c.save(); camera(c, [470, 1240], [470, 1240], lerp(1, 1.07, ease(prog(t, ...S.pile))));
  room(c, t, 1430); garland(c, 556, t); tree(c, 930, 1480, 900, t); rug(c, 470, 1640, 620, 130);
  const w = 262, h = 186, d = 60, x = ease(prog(t, E.xray, E.xray + .3)) * (.86 + .14 * Math.sin((t - E.xray) * 7));
  for (const [gx, gy, k] of [[185, 1650, 0], [470, 1650, 0], [755, 1650, 0], [325, 1404, 0], [612, 1404, 1], [470, 1158, 0]]) gift(c, gx, gy, w, h, { d, xray: k ? x : 0 });
  c.restore();
}

// 4. potrząsa niewłaściwą paczką przy uchu  5. wzrusza ramionami i pakuje dalej
async function sceneShake(c, t) {
  const sh = TL.shakes.reduce((a, s) => a + (t >= s && t < s + .16 ? Math.sin((t - s) / .16 * TAU) : 0), 0);
  const zoom = kf(t, [[S.shake[0], 1.06], [S.shake[1], 1.1], [S.shrug[0] + .2, 1.14], [E.next - .1, 1.16], [E.next + .5, 1.0]]);
  c.save(); camera(c, [470, 1050], [470, 1050], zoom);
  roomSit(c, t);
  gift(c, ...STACK[0], GW, GH); gift(c, ...STACK[1], GW, GH);
  gift(c, 905, 1700, 180, 110, { plain: true });
  const dn = ease(prog(t, E.shrug - .15, E.shrug + .2)), nx = ease(prog(t, E.next, E.next + .35));
  const G0 = [718 + sh * 15, 1010 + Math.abs(sh) * -8], G1 = [470, 1560], g = lerp2(G0, G1, dn), gw = 210, gh = 130;
  const L = kf(t, [[S.shake[0], [640, 1030]], [E.shrug - .15, [640, 1030]], [E.shrug + .05, [360, 1330]], [E.shrug + .32, [168, 1118]], [E.next - .1, [172, 1126]], [E.next + .2, [340, 1460]], [S.shrug[1], [390, 1440]]]);
  const R = kf(t, [[S.shake[0], [806, 975]], [E.shrug - .15, [806, 975]], [E.shrug + .05, [580, 1330]], [E.shrug + .32, [772, 1118]], [E.next - .1, [768, 1126]], [E.next + .2, [640, 1450]], [S.shrug[1], [560, 1440]]]);
  const near = t < E.shrug;
  const st = { l: near ? [L[0] + sh * 15, L[1]] : L, r: near ? [R[0] + sh * 15, R[1]] : R, elbow: t < E.shrug || (t > E.shrug + .1 && t < E.next + .05) ? 'down' : 'out',
    tilt: kf(t, [[S.shake[0], .1], [E.shrug - .1, .1], [E.shrug + .25, -.06], [E.next, -.04], [E.next + .3, .04]]),
    expr: face(t, [[0, 'thinking'], [E.shrug + .05, 'sheepish'], [E.next, 'happy']]) };
  await actor(c, A, t, st, cc => { gift(cc, lerp(g[0], STACK[2][0], nx), lerp(g[1] + gh / 2, STACK[2][1], nx) - Math.sin(nx * Math.PI) * 50, lerp(gw, GW, nx), lerp(gh, GH, nx), { rot: near ? .12 + sh * .05 : 0 }); if (nx > 0) gift(cc, lerp(890, BX, nx), lerp(1590, BY, nx), lerp(150, BW, nx), lerp(90, BH, nx), { plain: true, d: lerp(30, BD, nx) }); });
  if (t < E.next) { gift(c, 890, 1556, 150, 90, { plain: true }); }
  phoneSmall(c, 742, 1700, 1.1, 1.25, false);
  c.restore();
}

// 6. pakuje w przyspieszeniu: co 0,22 s kolejna paczka leci pod choinkę
const LAND = [[770, 1560], [960, 1590], [700, 1700], [880, 1730], [1040, 1700]];
async function sceneMontage(c, t) {
  c.save(); camera(c, [540, 1200], [540, 1200], lerp(1.0, .96, prog(t, ...S.montage)));
  roomSit(c, t); for (const g of STACK) gift(c, ...g, GW, GH);
  const u = (t - S.montage[0]) * TAU / .44, L = [410 + 60 * Math.sin(u), 1450 - 34 * Math.cos(u)], R = [530 + 60 * Math.sin(u + 1.2), 1450 + 34 * Math.cos(u)];
  const n = TL.pops.filter(p => t >= p).length, last = TL.pops[n] ?? 99;
  await actor(c, A, t, { l: L, r: R, tilt: .04 * Math.sin(u / 2), expr: face(t, [[0, 'happy']]) }, cc => { if (n < 5) { const q = 1 - prog(last - t, 0, .18); gift(cc, BX, BY, BW, BH, { d: BD, plain: q < .4, ribbon: q, bowP: q > .7 ? 1 : 0 }); } });
  TL.pops.forEach((p, i) => { if (t < p) return; const q = eOut(prog(t, p, p + .3)), P = LAND[i], y = lerp(BY, P[1], q) - Math.sin(q * Math.PI) * 190; gift(c, lerp(BX, P[0], q), y, lerp(BW, GW, q), lerp(BH, GH, q), { rot: (1 - q) * .25 * (i % 2 ? 1 : -1) }); });
  c.restore();
}

// 7. gotowe dzień wcześniej: stoi przy choince, kartka 23 → 24
const CAL = [606, 640];
async function sceneDone(c, t) {
  const zz = ease(prog(t, E.tear - .25, S.done[1]));
  c.save(); camera(c, lerp2([540, 1100], [CAL[0], CAL[1] + 100], zz), lerp2([540, 1100], [CAL[0] - 60, 900], zz), lerp(1.0, 2.5, zz) + .03 * prog(t, S.done[0], E.tear));
  room(c, t, 1490); garland(c, 548, t); calendar(c, ...CAL, 1.05, '23', prog(t, E.tear, E.tear + .5)); tree(c, 800, 1540, 860, t, 1.3); rug(c, 330, 1610, 400, 90);
  for (const [x, y] of [[640, 1590], [980, 1600], [560, 1700], [760, 1710], [960, 1740], [860, 1590]].sort((a, b) => a[1] - b[1])) gift(c, x, y, GW, GH);
  gift(c, 760, 1562, GW, GH);
  const B = { x: 300, y: 1610, k: 1.24, kind: 'stand' };
  const L = kf(t, [[E.arms - .1, [170, 1330]], [E.arms + .3, [130, 930]], [E.hips - .1, [126, 926]], [E.hips + .25, [214, 1278]]]);
  const R = kf(t, [[E.arms - .1, [430, 1330]], [E.arms + .3, [470, 930]], [E.hips - .1, [474, 926]], [E.hips + .25, [386, 1278]]]);
  await actor(c, B, t, { l: L, r: R, tilt: kf(t, [[E.arms, 0], [E.arms + .3, -.05], [E.hips, -.05], [E.hips + .3, .05]]), expr: face(t, [[0, 'happy'], [E.hips + .15, 'neutral'], [E.hips + .3, 'happy']]) });
  c.restore();
}

// 8. Wigilia oczami taty: wyjmuje skarpety, a potem klucz; ona po drugiej stronie paczki
function sock(c, x, y, s, rot, flip) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * flip, s);
  const P = () => { c.beginPath(); c.moveTo(-44, 0); c.lineTo(44, 0); c.lineTo(46, 150); c.bezierCurveTo(50, 186, 110, 186, 128, 214); c.bezierCurveTo(140, 250, 104, 266, 60, 262); c.bezierCurveTo(0, 258, -44, 236, -46, 176); c.closePath(); };
  P(); c.fillStyle = rgba([34, 116, 88]); c.fill(); c.save(); P(); c.clip();
  c.fillStyle = rgba(PAPER, .92); c.fillRect(-60, 0, 120, 30); for (const yy of [58, 116]) c.fillRect(-60, yy, 130, 16);
  c.strokeStyle = rgba(MINT, .8); c.lineWidth = 7; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-56 + i * 14, i % 2 ? 84 : 104); c.stroke();
  c.fillStyle = rgba(PAPER, .92); c.beginPath(); c.arc(130, 250, 44, 0, TAU); c.fill(); c.beginPath(); c.arc(-46, 236, 38, 0, TAU); c.fill(); c.restore();
  P(); c.strokeStyle = rgba(SAGE); c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.restore();
}
function dadArm(c, side, hx, hy) {    // przedramię w grubym swetrze z dołu kadru, dłoń szczypie rzecz od góry
  const ex = side < 0 ? -330 : 1290, ey = hy + 520, dx = hx - ex, dy = hy + 40 - ey, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const wx = hx - ux * 34, wy = hy + 40 - uy * 34;
  c.lineCap = 'butt'; for (const [w, col] of [[172, SAGE], [160, [42, 104, 82]]]) { c.beginPath(); c.moveTo(ex, ey); c.lineTo(wx - ux * 40, wy - uy * 40); c.strokeStyle = rgba(col); c.lineWidth = w; c.stroke(); }
  c.save(); c.translate(ex, ey); c.rotate(Math.atan2(uy, ux)); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 5; for (let d = 60; d < L - 160; d += 56) { c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(d + (i % 2 ? 20 : 0), -78 + i * 26); c.stroke(); } c.restore();
  for (const [w, col, e] of [[178, SAGE, 0], [166, [24, 70, 54], 6]]) { c.beginPath(); c.moveTo(wx - ux * (62 - e), wy - uy * (62 - e)); c.lineTo(wx - ux * (4 + e), wy - uy * (4 + e)); c.strokeStyle = rgba(col); c.lineWidth = w; c.stroke(); }
  c.beginPath(); c.ellipse(hx + side * 14, hy + 52, 66, 74, side * .25, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba([44, 110, 88]); c.lineWidth = 5; c.stroke();
}
function dadFingers(c, side, hx, hy) { for (let i = 0; i < 3; i++) finger(c, hx + side * 52, hy + 18 + i * 34, hx - side * (8 - i * 8), hy + 4 + i * 34, 32); }
async function sceneEve(c, t) {
  c.save(); camera(c, [470, 1000], [470, 1000], lerp(1, 1.05, ease(prog(t, ...S.eve))));
  room(c, t, 1340, 1); garland(c, 540, t, 1.4); tree(c, 890, 1380, 860, t, 1.7);
  for (const [x, y] of [[760, 1370], [985, 1380]]) gift(c, x, y, 170, 105);
  const B = { x: 470, y: 1450, k: 1.62, kind: 'floor' };
  const L = kf(t, [[E.gasp - .05, [430, 1300]], [E.gasp + .25, [352, 960]], [E.laugh, [352, 960]], [E.laugh + .25, [362, 972]]]);
  const R = kf(t, [[E.gasp - .05, [510, 1300]], [E.gasp + .25, [588, 960]], [E.laugh, [588, 960]], [E.laugh + .25, [578, 972]]]);
  await actor(c, B, t, { l: L, r: R, tilt: kf(t, [[E.gasp, .03], [E.gasp + .2, 0], [E.laugh, 0], [E.laugh + .3, .1]]), expr: face(t, [[0, 'happy'], [E.gasp, 'surprised'], [E.laugh + .1, 'happy']]) });
  // otwarta paczka taty: tył, skarpety/klucz wychodzą, przód
  const bx = 470, by = 1800, w = 520, h = 230;
  poly(c, [[bx - w / 2 + 34, by - h - 80], [bx + w / 2 - 34, by - h - 80], [bx + w / 2, by - h], [bx - w / 2, by - h]]); c.fillStyle = rgba([8, 28, 21]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 5; c.stroke();
  const s = eOut(prog(t, E.socks, E.socks + .55)), kk = back(prog(t, E.key, E.key + .4)), kv = prog(t, E.key, E.key + .05);
  const sway = Math.sin((t - E.socks) * 5) * .05 * (1 - prog(t, E.socks + .4, E.socks + 1.8)), ks = Math.sin((t - E.key) * 7) * .22 * Math.exp(-(t - E.key) * 1.4);
  const SH = [lerp(330, 178, s), lerp(1640, 1090, s)], KH = [lerp(620, 748, kk), lerp(1620, 1050, kk)];
  dadArm(c, -1, ...SH); if (kv > 0) dadArm(c, 1, ...KH);
  sock(c, SH[0] - 4, SH[1] + 40, 1.12, .1 + sway, 1); sock(c, SH[0] + 16, SH[1] + 44, 1.12, -.06 + sway * 1.3, 1);
  dadFingers(c, -1, ...SH);
  if (kv > 0) { c.save(); c.translate(KH[0], KH[1]); c.rotate(ks); keyTag(c, 0, 222, 1.45, { g: 1.3 }); c.restore(); dadFingers(c, 1, KH[0], KH[1] - 6); }
  // przód paczki i odwinięty papier
  rr(c, bx - w / 2, by - h, w, h + 200, 6); c.fillStyle = rgba(WRAP); c.fill(); c.save(); rr(c, bx - w / 2, by - h, w, h + 200, 6); c.clip(); dots(c, bx - w / 2, by - h, w, h + 200, 1.7); c.restore(); rr(c, bx - w / 2, by - h, w, h + 200, 6); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 5; c.stroke();
  c.beginPath(); c.moveTo(bx - w / 2 - 10, by - h + 4); for (let i = 1; i <= 13; i++) c.lineTo(bx - w / 2 - 10 + i * (w + 20) / 14, by - h + (i % 2 ? 54 : 26)); c.lineTo(bx + w / 2 + 10, by - h + 4); c.closePath(); c.fillStyle = rgba(PAPER, .9); c.fill();
  c.restore();
}

// ════════════════ KLATKA
async function frame(f) {
  const t = f / FPS, c = ctx;
  c.save(); c.globalAlpha = 1; c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  if (inS(t, 'hook')) { c.save(); camera(c, [470, 1250], [470, 1250], lerp(1, 1.04, ease(prog(t, ...S.hook)))); await sceneHook(c, t); c.restore(); }
  else if (inS(t, 'lock')) sceneLock(c, t);
  else if (inS(t, 'pile')) scenePile(c, t);
  else if (inS(t, 'shake') || inS(t, 'shrug')) await sceneShake(c, t);
  else if (inS(t, 'montage')) await sceneMontage(c, t);
  else if (inS(t, 'done')) await sceneDone(c, t);
  else if (t < S.end[0] + .35) await sceneEve(c, Math.min(t, S.eve[1] + .35));
  // przyciemnienie pod tekstem
  if (t < S.end[0] && !inS(t, 'lock')) { const g = c.createLinearGradient(0, 150, 0, 560); g.addColorStop(0, rgba(BG0, .75)); g.addColorStop(.7, rgba(BG0, .55)); g.addColorStop(1, rgba(BG0, 0)); c.fillStyle = g; c.fillRect(0, 0, W, 560); }
  softGlow(c);
  // ── plansze
  if (t < S.hook[1]) lines(c, t, S.hook[1] + 9, [['Prezenty zawsze pakuję', 0, INK, 350], ['w Wigilię. O 17:00.', 0, MINT, 450]]);
  if (t >= S.pile[0] && t < S.shake[1]) lines(c, t, S.shake[1], [['Klucz zapakowałam', S.pile[0] + .02, INK, 350], ['do któregoś prezentu.', S.pile[0] + .2, MINT, 450]]);
  if (inS(t, 'shrug')) lines(c, t, S.shrug[1], [['Przecież nie będę', E.shrug, INK, 350], ['ich rozpakowywać.', E.shrug + .1, INK, 450]]);
  if (inS(t, 'done')) lines(c, t, E.tear + .1, [['W tym roku skończyłam', S.done[0] + .02, INK, 350], ['dzień wcześniej.', S.done[0] + .15, MINT, 450]]);
  if (inS(t, 'eve')) lines(c, t, S.eve[1] + .05, [['Tata dostał skarpety', E.socks, INK, 350], ['i klucz do Instagrama.', E.key + .05, MINT, 450]]);
  if (t >= S.end[0] - .2) endCard(c, t);
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = .05; c.drawImage(grain, 0, 0, W, H); c.restore();
  for (const cu of TL.cuts) { const d = Math.abs(t - cu); if (d < .08) { c.fillStyle = rgba(BG0, .4 * (1 - d / .08)); c.fillRect(0, 0, W, H); } }
  c.restore();
}

// ── plansza końcowa (status: PRZED PUBLIKACJĄ) – cała widoczna w ≤ 0,6 s
function endCard(c, t) {
  const lt = t - S.end[0], out = prog(t, DUR - .3, DUR), a = ease(prog(lt, -.2, .25)) * (1 - out);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.fillStyle = rgba(BG0, .97); c.fillRect(0, 0, W, H);
  radial(c, CX, 820, 700, [14, 60, 44], .5);
  const L = 200, cx = CX, cy = 760, R = L / 2, arm = L * .3, rad = L * .15; c.strokeStyle = rgba(MINT); c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(cx + sx * R, cy + sy * (R - arm)); c.lineTo(cx + sx * R, cy + sy * (R - rad)); c.quadraticCurveTo(cx + sx * R, cy + sy * R, cx + sx * (R - rad), cy + sy * R); c.lineTo(cx + sx * (R - arm), cy + sy * R); c.stroke(); }
  keyGlyph(c, cx + 4, cy + 4, 72, MINT, 1);
  const rise = k => ease(prog(lt, -.1 + k * .07, .25 + k * .07));
  text(c, 'Key to Focus', CX, 990, 'M8', 84, INK, 1); text(c, 'Wkrótce w Google Play', CX, 1110, 'M8', 56, MINT, rise(0));
  text(c, 'Android 8+', CX, 1180, 'M4', 40, SAGE, rise(1)); text(c, 'NFC albo kod kreskowy', CX, 1240, 'M4', 40, SAGE, rise(2));
  const pp = rise(3); rr(c, CX - 170, 1296, 340, 88, 44); c.fillStyle = rgba(MINT, .12 * pp); c.fill(); c.strokeStyle = rgba(MINT, pp); c.lineWidth = 3; c.stroke(); text(c, 'link w bio', CX, 1353, 'M6', 40, INK, pp);
  c.restore();
}
function softGlow(c) {
  const g = glow.getContext('2d'); g.clearRect(0, 0, 270, 480); g.filter = 'blur(6px)'; g.drawImage(main, 0, 0, 270, 480); g.filter = 'none';
  c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .2; c.drawImage(glow, 0, 0, W, H); c.restore();
}

const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
if (args.still) {
  const dir = args.dir || './stills'; fs.mkdirSync(dir, { recursive: true });
  for (const s of String(args.still).split(',')) { await frame(Math.round(parseFloat(s) * FPS)); fs.writeFileSync(path.join(dir, `f_${s}.png`), main.toBuffer('image/png')); }
  console.log('stills ok');
} else {
  const out = args.out || './video_noaudio.mp4', total = Math.round(DUR * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < total; f++) { await frame(f); if (!ff.stdin.write(main.data())) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('done', out);
}
