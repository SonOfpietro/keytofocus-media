// Key to Focus – rolka „Buty do biegania” (format C: ilustrowana mini-scenka, styl v2, stała obsada: ON)
// Pomysł nr 3 z tasks/pomysly-2026-12-25 (wybór Dawida 23.12 w czacie sesji zadania).
// Jedno zdanie: Rano Instagram jest zablokowany do ósmej, więc on w końcu biega.
// Plansze: „Buty do biegania / kupiłem w styczniu. / Zeszłym.” → „Rano Instagram mam / zablokowany do ósmej.”
//          → „No to biegam.” → „Dzień 2 / 5 / 12” → „Pani z kijkami / już mnie nie wyprzedza.”
// Kształt: poranek (harmonogram do 8:00, klucz daleko na biurku) → buty z metką przy łóżku → upływ dni,
// a „pani z kijkami” widać tylko od kolan w dół (kamera przy ziemi) – w kadrze gra tylko ON.
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { castSVG, CAST } from '../../engine/cast/cast.mjs';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events, G8 = TL.gait;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── narzędzia stylu v2
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241], PAPER = [214, 238, 227];
const WOOD = [18, 54, 41], HOOD = [18, 58, 44], PANTS = [14, 46, 35];
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix3 = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = t => 1 - Math.pow(1 - t, 3);
const back = t => { const s = 1.6; const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const TAU = Math.PI * 2;
const CX = 470;

const main = createCanvas(W, H), ctx = main.getContext('2d');
const glow = createCanvas(270, 480);
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 2512; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();
let seed = 2512; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const font = (c, fam, size) => { c.font = `${size}px ${fam}`; };
function fit(c, str, fam, max, maxW) { font(c, fam, max); const w = c.measureText(str).width; return w > maxW ? Math.floor(max * maxW / w) : max; }
function text(c, str, x, y, fam, size, col, a = 1, align = 'center') { if (a <= 0) return; c.save(); font(c, fam, size); c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = rgba(col, a); c.fillText(str, x, y); c.restore(); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
function camera(c, P, Q, s) { c.translate(Q[0], Q[1]); c.scale(s, s); c.translate(-P[0], -P[1]); }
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
// klatki kluczowe: [[t, wartość], …] z łagodnym przejściem; wartość = liczba albo punkt
function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const p = ease(prog(t, K[i - 1][0], K[i][0])), a = K[i - 1][1], b = K[i][1]; return Array.isArray(a) ? lerp2(a, b, p) : lerp(a, b, p); }
  return K[K.length - 1][1];
}
// mina: zmiana zawsze przez mrugnięcie
function face(t, K) {
  let e = K[0][1]; for (const [at, x] of K) if (t >= at) e = x;
  const b = K.slice(1).some(([at]) => t >= at - .05 && t < at + .05) || TL.blinks.some(b => t >= b && t < b + .12);
  return b ? 'down' : e;
}

// ════════════════ ON – wygląd tylko z engine/cast; ręce liczone klatka po klatce (opts.hands)
const WHO = 'on', C0 = CAST.on, ARM = C0.upper + C0.fore;
const HAND_Y0 = { stand: C0.shY + 22 + ARM * .92, sit: C0.shY + 22 + ARM * .92 - C0.hipY * .36 };
const cache = new Map();
async function img(o) {
  const q = o.part === 'body' ? '' : [o.hands.l, o.hands.r].map(h => h.map(v => v.toFixed(3)).join()).join('|') + '/' + o.elbow;
  const key = [o.part, o.pose, o.part === 'body' ? o.expr + '/' + (o.tilt ?? 0).toFixed(3) : '', q].join('/');
  if (!cache.has(key)) { if (cache.size > 160) cache.clear(); cache.set(key, await loadImage(Buffer.from(castSVG(WHO, { ...o, width: 920, height: 1640, id: 'x' + cache.size })))); }
  return cache.get(key);
}
const breath = t => 1 + .005 * (1 + Math.sin(t * TAU / 3.2));
// postać w świecie: A = { x, y, k, kind }; dłonie we współrzędnych świata (st.l/st.r) albo w jednostkach pozy (st.ul/st.ur)
const toHand = (A, p) => [(p[0] - A.x) / (A.k * ARM), ((p[1] - A.y) / A.k - HAND_Y0[A.kind]) / ARM];
const fromHand = (A, u, b = 1) => [A.x + u[0] * ARM * A.k, A.y + (HAND_Y0[A.kind] + u[1] * ARM) * A.k * b];
async function actor(c, A, t, st, between) {
  const pose = st.pose || A.kind;
  const o = { pose, hands: { l: st.ul || toHand(A, st.l), r: st.ur || toHand(A, st.r) }, tilt: st.tilt ?? 0, elbow: st.elbow || 'out', expr: st.expr };
  const k = A.k, b = st.nobreath ? 1 : breath(t);
  const put = im => { c.save(); c.translate(A.x, A.y); c.scale(1, b); c.drawImage(im, -230 * k, -800 * k, 460 * k, 820 * k); c.restore(); };
  put(await img({ ...o, part: 'body' }));
  if (between) between(c);
  put(await img({ ...o, part: 'arms' }));
  return o.hands;
}

// ════════════════ REKWIZYTY
// buty do biegania z boku: (0,0) = kostka, palce w stronę +x, podeszwa na y ≈ +70
function shoePath(c) {
  c.beginPath(); c.moveTo(-62, 52); c.lineTo(-64, 0); c.quadraticCurveTo(-62, -26, -40, -28); c.lineTo(-2, -22);
  c.quadraticCurveTo(40, -10, 82, 8); c.quadraticCurveTo(150, 22, 170, 46); c.quadraticCurveTo(176, 58, 160, 60); c.lineTo(-62, 60); c.closePath();
}
function shoe(c, x, y, s, rot = 0, o = {}) {
  const { dim = 0 } = o;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  // podeszwa
  c.beginPath(); c.moveTo(-66, 50); c.lineTo(160, 50); c.quadraticCurveTo(186, 52, 180, 66); c.quadraticCurveTo(172, 78, 150, 78); c.lineTo(-56, 78); c.quadraticCurveTo(-72, 76, -70, 62); c.closePath();
  c.fillStyle = rgba(mix3(PAPER, BG1, dim)); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 4; c.stroke();
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.beginPath(); c.moveTo(-50, 66); c.lineTo(150, 66); c.stroke();
  // cholewka
  shoePath(c); c.fillStyle = rgba(mix3([24, 92, 70], BG1, dim)); c.fill(); c.strokeStyle = rgba(SAGE, .95); c.lineWidth = 4.5; c.stroke();
  c.save(); shoePath(c); c.clip();
  c.strokeStyle = rgba(MINT, .95 * (1 - dim * .6)); c.lineWidth = 12;
  for (const d of [0, 30]) { c.beginPath(); c.moveTo(-6 + d, 48); c.quadraticCurveTo(22 + d, 14, 70 + d, 2); c.stroke(); }
  c.fillStyle = rgba(BG0, .35); c.fillRect(-70, -40, 40, 110);
  c.restore();
  // sznurówki i pętelka na pięcie
  c.strokeStyle = rgba(PAPER, .9 * (1 - dim)); c.lineWidth = 5;
  for (let i = 0; i < 4; i++) { const xx = 6 + i * 20, yy = -18 + i * 7; c.beginPath(); c.moveTo(xx - 8, yy - 4); c.lineTo(xx + 8, yy + 6); c.moveTo(xx + 8, yy - 6); c.lineTo(xx - 8, yy + 4); c.stroke(); }
  c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 5; c.beginPath(); c.arc(-60, -22, 9, Math.PI * .9, Math.PI * 2.1); c.stroke();
  c.restore();
}
// metka: sznurek z punktu (x, y), kartonik się kołysze
function priceTag(c, x, y, s, swing, o = {}) {
  const { len = 70 } = o;
  c.save(); c.translate(x, y); c.rotate(swing); c.scale(s, s);
  c.strokeStyle = rgba(PAPER, .85); c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, len * .5, 0, len); c.stroke();
  c.translate(0, len); c.rotate(.12);
  poly(c, [[-20, 0], [20, 0], [34, 16], [34, 96], [-34, 96], [-34, 16]]); c.fillStyle = rgba(PAPER); c.fill(); c.strokeStyle = rgba(SAGE); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(0, 14, 6, 0, TAU); c.fillStyle = rgba(BG1); c.fill();
  c.fillStyle = rgba([24, 92, 70], .85); for (const [yy, w] of [[38, 40], [52, 50], [68, 30]]) c.fillRect(-w / 2, yy, w, 7);
  c.restore();
}
function keyTag(c, x, y, s, o = {}) {
  const { rot = 0, a = 1, g = 1 } = o;
  c.save(); c.globalAlpha *= a;
  if (g > 0) radial(c, x, y, 190 * s, MINT, .3 * g);
  c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.beginPath(); c.arc(0, -84, 26, 0, TAU); c.strokeStyle = rgba([20, 70, 54]); c.lineWidth = 13; c.stroke(); c.strokeStyle = rgba(PAPER); c.lineWidth = 7; c.stroke();
  c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fillStyle = rgba([10, 46, 34]); c.fill(); c.strokeStyle = rgba(MINT); c.lineWidth = 7; c.stroke();
  keyGlyph(c, 2, 4, 48, MINT, 1);
  c.restore();
}
// budzik z dzwonkami (bez cyfr – 7:00 widać po wskazówkach)
function alarmClock(c, x, y, s, ring) {
  const wob = ring ? Math.sin(ring * 120) * .05 : 0;
  c.save(); c.translate(x, y); c.rotate(wob); c.scale(s, s); c.lineCap = 'round';
  c.strokeStyle = rgba(SAGE); c.lineWidth = 7; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 26, 40); c.lineTo(k * 36, 58); c.stroke(); }
  for (const k of [-1, 1]) { c.save(); c.translate(k * 34, -38); c.rotate(k * .5); c.beginPath(); c.arc(0, 0, 20, Math.PI, 0); c.closePath(); c.fillStyle = rgba(SAGE); c.fill(); c.restore(); }
  c.beginPath(); c.arc(0, 0, 48, 0, TAU); c.fillStyle = rgba([20, 66, 50]); c.fill(); c.strokeStyle = rgba(SAGE); c.lineWidth = 7; c.stroke();
  c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.fillStyle = rgba(PAPER, .92); c.fill();
  c.fillStyle = rgba(BG1); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.arc(Math.sin(a) * 29, -Math.cos(a) * 29, i % 3 ? 2 : 3.5, 0, TAU); c.fill(); }
  c.strokeStyle = rgba(BG1); c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(7 * TAU / 12) * 18, -Math.cos(7 * TAU / 12) * 18); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -27); c.stroke();
  c.restore();
  if (ring) { c.save(); c.strokeStyle = rgba(MINT, .5 + .4 * Math.sin(ring * 40)); c.lineWidth = 5; c.lineCap = 'round'; for (const k of [-1, 1]) for (const r of [74, 98]) { c.beginPath(); c.arc(x, y - 6, r * s, -Math.PI / 2 + k * .55 - .22, -Math.PI / 2 + k * .55 + .22); c.stroke(); } c.restore(); }
}
function phoneFlat(c, x, y, s, lit = 0) {   // telefon leżący ekranem w górę (z boku, w perspektywie)
  c.save(); c.translate(x, y); c.scale(s, s); poly(c, [[-62, -10], [56, -10], [66, 6], [-70, 6]]); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
  if (lit) { poly(c, [[-52, -6], [48, -6], [55, 3], [-58, 3]]); c.fillStyle = rgba(MINT, .8 * lit); c.fill(); } c.restore();
}
function phoneHeld(c, x, y, s, lit) {
  c.save(); c.translate(x, y); c.scale(s, s); rr(c, -30, -52, 60, 104, 11); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.strokeStyle = rgba(SAGE); c.lineWidth = 4; c.stroke();
  if (lit) { rr(c, -23, -45, 46, 90, 6); c.fillStyle = rgba(MINT, .85 * lit); c.fill(); } c.restore();
}

// ════════════════ 1. SYPIALNIA (kawalerka, 7:00, za oknem świt)
const FY = 1650;                                       // podłoga
const A = { x: 600, y: FY, k: 1.55, kind: 'sit' };
const CLOCK = [905, 1312], PHONE0 = [985, 1360], KEY = [150, 1180];
const SHOE1 = [236, 1770], SHOE2 = [376, 1742], SS1 = 1.55, SS2 = 1.42;
const TAG0 = [SHOE1[0] - 60 * SS1, SHOE1[1] - 22 * SS1];
const CAM0 = { P: [560, 1650], Q: [540, 1430], s: .87 };     // kadr sypialni: postać ok. 41% wysokości, buty nad podpisem Instagrama
function bedroom(c, t, keyPow = .25) {
  c.fillStyle = rgba(BG0); c.fillRect(-800, -800, 2700, 3600);
  const g = c.createRadialGradient(200, 820, 40, 200, 820, 1200); g.addColorStop(0, rgba([16, 52, 40])); g.addColorStop(1, rgba(BG0, 0)); c.fillStyle = g; c.fillRect(-800, -800, 2700, 3600);
  const fg = c.createLinearGradient(0, FY, 0, FY + 420); fg.addColorStop(0, rgba([12, 38, 29])); fg.addColorStop(1, rgba(BG0)); c.fillStyle = fg; c.fillRect(-800, FY, 2700, 1400);
  c.strokeStyle = rgba(SAGE, .25); c.lineWidth = 3; c.beginPath(); c.moveTo(-800, FY); c.lineTo(1900, FY); c.stroke();
  // okno: świt, mróz
  const wx = 50, wy = 720, ww = 250, wh = 340;
  c.save(); rr(c, wx, wy, ww, wh, 10); c.clip();
  const sk = c.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, rgba([8, 30, 23])); sk.addColorStop(.75, rgba([34, 100, 78])); sk.addColorStop(1, rgba([70, 160, 128])); c.fillStyle = sk; c.fillRect(wx, wy, ww, wh);
  c.fillStyle = rgba([10, 34, 26]); for (const [bx, bw, bh] of [[wx, 70, 110], [wx + 60, 80, 150], [wx + 140, 50, 100], [wx + 185, 80, 135]]) c.fillRect(bx, wy + wh - bh, bw, bh);
  c.fillStyle = rgba(MINT, .5); for (const [bx, by] of [[wx + 80, wy + wh - 125], [wx + 108, wy + wh - 98], [wx + 205, wy + wh - 108]]) c.fillRect(bx, by, 10, 12);
  c.restore();
  c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 8; rr(c, wx, wy, ww, wh, 10); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh * .45); c.lineTo(wx + ww, wy + wh * .45); c.stroke();
  // półka po drugiej stronie pokoju: klucz, książki, roślinka
  c.fillStyle = rgba(WOOD); rr(c, -10, 1222, 220, 22, 5); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke();
  for (const [bx, bh, bw] of [[8, 96, 26], [36, 84, 22], [60, 104, 28]]) { c.fillStyle = rgba([22, 70, 54]); c.fillRect(bx, 1222 - bh, bw, bh); c.strokeStyle = rgba(SAGE, .45); c.strokeRect(bx, 1222 - bh, bw, bh); }
  keyTag(c, KEY[0], KEY[1], .56, { g: keyPow, rot: .3 });
  // łóżko: wezgłowie, poduszka, kołdra, materac (siedzi na brzegu)
  c.fillStyle = rgba([13, 42, 32]); rr(c, 230, 1150, 620, 310, 30); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 4; c.stroke();
  c.fillStyle = rgba([22, 68, 52]); rr(c, 252, 1288, 200, 104, 44); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.stroke();
  c.beginPath(); c.moveTo(214, 1446); c.bezierCurveTo(230, 1392, 300, 1380, 360, 1404); c.bezierCurveTo(440, 1356, 560, 1360, 640, 1392); c.bezierCurveTo(730, 1352, 850, 1372, 872, 1446); c.closePath();
  c.fillStyle = rgba([26, 82, 63]); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 4; c.stroke();
  c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 3; for (const xx of [330, 470, 760]) { c.beginPath(); c.moveTo(xx, 1410); c.quadraticCurveTo(xx + 20, 1426, xx + 10, 1444); c.stroke(); }
  c.fillStyle = rgba([17, 54, 41]); rr(c, 196, 1440, 690, 108, 18); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 4; c.stroke();
  c.fillStyle = rgba([10, 32, 24]); for (const lx of [218, 842]) c.fillRect(lx, 1548, 22, FY - 1548);
  // szafka nocna
  c.fillStyle = rgba([15, 46, 36]); rr(c, 892, 1384, 190, 266, 8); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 4; c.stroke();
  c.strokeStyle = rgba(SAGE, .3); c.beginPath(); c.moveTo(908, 1500); c.lineTo(1066, 1500); c.stroke(); c.fillStyle = rgba(SAGE, .5); c.fillRect(972, 1440, 30, 8);
}
function shoesOnFloor(c, t, tagOn = 1, swing = 0) {
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(390, 1866, 330, 26, 0, 0, TAU); c.fill();
  shoe(c, ...SHOE2, SS2, 0, { dim: .35 });
  shoe(c, ...SHOE1, SS1, 0);
  if (tagOn) priceTag(c, ...TAG0, 1.05, swing);
}
async function sceneHook(c, t) {
  bedroom(c, t, .25);
  const ring = t < E.clock ? t + .01 : 0;
  alarmClock(c, ...CLOCK, 1.0, ring);
  const held = t >= E.pickup + .18;
  if (!held) phoneFlat(c, ...PHONE0, 1.0, 0);
  const L = kf(t, [[0, [416, 1532]], [E.stretch, [416, 1532]], [E.stretch + .4, [430, 840]], [E.clock - .2, [440, 860]], [E.clock + .2, [416, 1532]], [E.face - .1, [416, 1532]], [E.face + .25, [570, 1262]]]);
  const R = kf(t, [[0, [784, 1532]], [E.stretch, [784, 1532]], [E.stretch + .4, [770, 840]], [E.clock - .25, [800, 900]], [E.clock, [902, 1262]], [E.clock + .3, [800, 1400]], [E.pickup - .2, [800, 1400]], [E.pickup + .15, [972, 1350]], [E.pickup + .3, [962, 1340]], [E.face + .25, [632, 1258]]]);
  const st = { l: L, r: R, tilt: kf(t, [[0, -.08], [E.stretch + .4, -.12], [E.clock, .1], [E.pickup + .2, .14], [E.face + .2, .08]]), elbow: t > E.face ? 'down' : 'out',
    expr: face(t, [[0, 'neutral'], [E.stretch + .15, 'tired'], [E.clock + .1, 'neutral'], [E.face + .2, 'down']]) };
  const hands = await actor(c, A, t, st);
  if (held) {
    const PL = fromHand(A, hands.l, breath(t)), PR = fromHand(A, hands.r, breath(t)), up = ease(prog(t, E.face - .1, E.face + .25));
    const p = lerp2(PR, [(PL[0] + PR[0]) / 2, (PL[1] + PR[1]) / 2 - 40], up);
    phoneHeld(c, p[0], p[1], lerp(1.2, 1.5, up), t > E.face + .15 ? 1 : 0);
    for (const P of [PL, PR]) { c.beginPath(); c.arc(P[0], P[1], 17 * A.k, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba([44, 110, 88]); c.lineWidth = 3; c.stroke(); }
    if (t > E.face + .15) radial(c, 600, 960, 260, MINT, .2 * prog(t, E.face + .15, E.face + .3));
  }
  shoesOnFloor(c, t, 1, Math.sin(t * 2.6) * .14);
}

// ════════════════ 2. TELEFON W ZBLIŻENIU – własny ekran blokady (harmonogram do 8:00)
const PH = { x: 190, y: 600, w: 560, h: 1000, b: 16 };
function lockIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = rgba(MINT); c.lineWidth = 22; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-48, -10); c.lineTo(-48, -62); c.arc(0, -62, 48, Math.PI, 0); c.lineTo(48, -10); c.stroke();
  rr(c, -78, -18, 156, 124, 22); c.fillStyle = rgba(MINT); c.fill(); c.beginPath(); c.arc(0, 30, 16, 0, TAU); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.fillRect(-6, 34, 12, 34); c.restore();
}
const BOKEH = Array.from({ length: 14 }, () => [rnd() * 1080, rnd() * 1900, 40 + rnd() * 80, rnd()]);
function sceneLock(c, t) {
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  radial(c, 160, 760, 700, [30, 96, 74], .5);
  for (const [x, y, r, v] of BOKEH) { c.beginPath(); c.arc(x, y + 10 * Math.sin(t * .8 + v * 9), r, 0, TAU); c.fillStyle = rgba(v < .6 ? MINT : PAPER, .04 + .03 * Math.sin(t * 1.3 + v * 20)); c.fill(); }
  c.save(); camera(c, [470, 1100], [470, 1100], lerp(1, 1.04, ease(prog(t, ...S.lock))));
  const { x, y, w, h, b } = PH, sx = x + b, sy = y + b, sw = w - 2 * b, sh = h - 2 * b;
  // dłoń trzymająca telefon od dołu, rękaw bluzy
  poly(c, [[x + 120, 2000], [x + 170, y + h - 40], [x + w - 10, y + h - 90], [x + w + 150, 2000]]); c.fillStyle = rgba(HOOD); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.ellipse(x + w * .62, y + h - 90, 260, 210, -.2, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba([44, 110, 88]); c.lineWidth = 4; c.stroke();
  poly(c, [[x + 140, y + h + 120], [x + w + 80, y + h + 50], [x + w + 100, y + h + 130], [x + 160, y + h + 200]]); c.fillStyle = rgba([26, 80, 62]); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 6; c.stroke();
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 50; c.shadowOffsetY = 24; rr(c, x, y, w, h, 70); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.restore();
  rr(c, x, y, w, h, 70); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 6; c.stroke();
  c.save(); rr(c, sx, sy, sw, sh, 56); c.clip(); c.fillStyle = rgba([9, 26, 20]); c.fillRect(sx, sy, sw, sh);
  const la = ease(prog(t, E.lock - .1, E.lock + .1)); c.globalAlpha = la;
  text(c, '7:02', sx + sw / 2, sy + 104, 'JB7', 50, SAGE, .85);
  lockIcon(c, sx + sw / 2, sy + 320, 1.05 * lerp(.72, 1, back(prog(t, E.lock, E.lock + .3))));
  text(c, 'Zablokowane', sx + sw / 2, sy + 530, 'M8', 80, MINT); text(c, 'Instagram', sx + sw / 2, sy + 604, 'M6', 50, INK, .95);
  const pw = 230; rr(c, sx + sw / 2 - pw / 2, sy + 640, pw, 74, 37); c.fillStyle = rgba(MINT, .1); c.fill(); c.strokeStyle = rgba(MINT, .9); c.lineWidth = 3; c.stroke();
  text(c, 'do 8:00', sx + sw / 2, sy + 692, 'JB7', 42, MINT);
  text(c, 'Wcześniej tylko kluczem', sx + sw / 2, sy + 790, 'M6', 36, SAGE, .95);
  c.globalAlpha = 1; const g = c.createLinearGradient(sx, sy, sx + sw, sy + sh * .6); g.addColorStop(0, rgba(INK, .05)); g.addColorStop(.5, rgba(INK, 0)); c.fillStyle = g; c.fillRect(sx, sy, sw, sh); c.restore();
  rr(c, x + w / 2 - 48, y + 30, 96, 20, 10); c.fillStyle = rgba(BG0); c.fill();
  // kciuk: dotyka ekranu (stuk) i się cofa
  const tap = Math.sin(Math.PI * prog(t, S.lock[0], E.lock + .12)), tx = lerp(x + w - 30, x + w - 150, tap), ty = lerp(y + h - 230, y + h - 270, tap);
  c.lineCap = 'round';
  for (const [lw, col] of [[88, [44, 110, 88]], [81, SAGE]]) { c.beginPath(); c.moveTo(x + w + 70, y + h - 40); c.quadraticCurveTo(x + w + 50, y + h - 170, tx, ty); c.strokeStyle = rgba(col); c.lineWidth = lw; c.stroke(); }
  c.save(); c.translate(tx - 10, ty - 4); c.rotate(-.5); rr(c, -24, -19, 42, 36, 15); c.fillStyle = rgba(PAPER, .75); c.fill(); c.restore();
  c.restore();
}

// ════════════════ 3. KLUCZ DALEKO NA BIURKU, BUTY BLISKO; zerwana metka
async function sceneShoes(c, t) {
  const k0 = CAM0.s * 1.04, z = ease(prog(t, E.shoes + .05, E.shoes + .5)), pan = ease(prog(t, E.key, E.key + .4));
  const P = lerp2(lerp2(CAM0.P, [430, 1630], pan), [250, 1800], z), Q = lerp2(CAM0.Q, [470, 1150], z);
  c.save(); camera(c, P, Q, lerp(lerp(k0, .95, pan), 2.6, z));
  const kp = .25 + 1.1 * Math.exp(-Math.pow((t - E.key - .25) / .35, 2));
  bedroom(c, t, kp);
  alarmClock(c, ...CLOCK, 1.0, 0);
  const putP = ease(prog(t, E.put, E.put + .3));
  const L = kf(t, [[S.shoes[0], [570, 1262]], [E.put, [570, 1262]], [E.put + .3, [416, 1532]], [E.shoes, [416, 1532]], [E.shoes + .3, [520, 1440]]]);
  const R = kf(t, [[S.shoes[0], [632, 1258]], [E.put, [632, 1258]], [E.put + .3, [790, 1446]], [E.put + .5, [784, 1532]]]);
  const st = { l: L, r: R, elbow: t < E.put + .1 ? 'down' : 'out',
    tilt: kf(t, [[S.shoes[0], .08], [E.key - .05, .06], [E.key + .2, -.16], [E.shoes - .05, -.16], [E.shoes + .2, -.08]]),
    expr: face(t, [[0, 'down'], [E.key, 'thinking'], [E.shoes, 'down'], [E.smile, 'happy']]) };
  const hands = await actor(c, A, t, st);
  if (putP < 1) { const PR = fromHand(A, hands.r, breath(t)); phoneHeld(c, PR[0] - 20, PR[1] - 40, 1.5, 1); }
  else phoneFlat(c, 790, 1446, 1.1, 0);   // ekranem w dół na materacu
  // metka: dłoń wchodzi z góry, chwyta i zrywa
  const gp = ease(prog(t, E.grab - .3, E.grab)), rp = eOut(prog(t, E.rip, E.rip + .3));
  const tagDown = [TAG0[0] + 4, TAG0[1] + 118];
  const hand = t < E.grab - .3 ? null : lerp2(lerp2([560, 1420], tagDown, gp), [330, 1560], rp);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(390, 1866, 330, 26, 0, 0, TAU); c.fill();
  shoe(c, ...SHOE2, SS2, 0, { dim: .35 });
  const jump = Math.sin(Math.PI * prog(t, E.rip - .02, E.rip + .22));
  shoe(c, SHOE1[0], SHOE1[1] - 12 * jump, SS1, -.04 * jump);
  if (t < E.rip) priceTag(c, ...TAG0, 1.05, Math.sin(t * 2.6) * .14 * (1 - gp) + gp * -.05, { len: 70 + 14 * gp });
  else { c.strokeStyle = rgba(PAPER, .8); c.lineWidth = 3; const tt = TAG0; c.beginPath(); c.moveTo(tt[0], tt[1]); c.quadraticCurveTo(tt[0] + 8, tt[1] + 14, tt[0] + 2, tt[1] + 26 - 8 * rp); c.stroke(); }
  if (hand) {
    const hx = hand[0], hy = hand[1];
    // jego prawa ręka z góry kadru (rękaw bluzy), dłoń szczypie metkę
    c.lineCap = 'round'; for (const [lw, col] of [[58, SAGE], [50, HOOD]]) { c.beginPath(); c.moveTo(600, 1250); c.quadraticCurveTo(470, hy - 150, hx + 22, hy - 26); c.strokeStyle = rgba(col); c.lineWidth = lw; c.stroke(); }
    if (t >= E.rip) priceTag(c, hx - 4, hy + 8, 1.05, -.5 * (1 - rp) + .2 * Math.sin((t - E.rip) * 9) * Math.exp(-(t - E.rip) * 3), { len: 14 });
    c.beginPath(); c.ellipse(hx + 4, hy, 28, 25, -.4, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba([44, 110, 88]); c.lineWidth = 3; c.stroke();
    c.lineWidth = 14; c.strokeStyle = rgba(SAGE); c.beginPath(); c.moveTo(hx - 10, hy + 10); c.lineTo(hx - 15, hy + 22); c.stroke();
  }
  if (t >= E.rip && t < E.rip + .3) { const q = prog(t, E.rip, E.rip + .3); c.strokeStyle = rgba(MINT, .7 * (1 - q)); c.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = -2.2 + i * .45, r0 = 24 + q * 30; c.beginPath(); c.moveTo(TAG0[0] + Math.cos(a) * r0, TAG0[1] + Math.sin(a) * r0); c.lineTo(TAG0[0] + Math.cos(a) * (r0 + 16), TAG0[1] + Math.sin(a) * (r0 + 16)); c.stroke(); } }
  c.restore();
}

// ════════════════ 4. PARK – biegnie prosto na widza (świat przesuwa się do kamery)
const HZ = 1060, VX = 470;                    // horyzont i punkt zbiegu
const LOOK = {
  2: { top: [5, 16, 12], hor: [22, 62, 48], snow: [30, 78, 62], lamp: 1, sun: 0, mist: .5 },
  5: { top: [7, 24, 18], hor: [36, 100, 78], snow: [40, 100, 80], lamp: .4, sun: .25, mist: .3 },
  12: { top: [9, 30, 23], hor: [70, 160, 126], snow: [52, 124, 98], lamp: 0, sun: 1, mist: .15 },
};
const SIDE = Array.from({ length: 14 }, (_, i) => ({ X: (i % 2 ? 1 : -1) * (520 + rnd() * 260), z0: 1 + i * .72, kind: i % 4 === 1 ? 'lamp' : 'tree', h: 1300 + rnd() * 500, r: rnd() }));
const proj = (X, Y, z) => [VX + X / z, HZ + Y / z, 1 / z];      // Y = wysokość nad ziemią ujemna; kamera 620 nad ziemią
function tree3(c, x, yb, s, h, r) {
  c.strokeStyle = rgba([12, 40, 30]); c.lineCap = 'round';
  c.lineWidth = 36 * s; c.beginPath(); c.moveTo(x, yb); c.lineTo(x, yb - h * s); c.stroke();
  c.lineWidth = 14 * s; for (let i = 0; i < 5; i++) { const yy = yb - h * s * (.45 + i * .11), k = (i + (r > .5 ? 0 : 1)) % 2 ? 1 : -1, L = (260 - i * 35) * s; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + k * L * .6, yy - L * .25, x + k * L, yy - L * .6); c.stroke(); }
  c.strokeStyle = rgba(SAGE, .18); c.lineWidth = 4 * s; c.beginPath(); c.moveTo(x - 18 * s, yb); c.lineTo(x - 18 * s, yb - h * s * .9); c.stroke();
}
function lamp3(c, x, yb, s, on) {
  c.strokeStyle = rgba([14, 44, 34]); c.lineWidth = 20 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, yb); c.lineTo(x, yb - 1150 * s); c.stroke();
  if (on > 0) radial(c, x, yb - 1170 * s, 360 * s, MINT, .35 * on);
  c.beginPath(); c.arc(x, yb - 1170 * s, 34 * s, 0, TAU); c.fillStyle = rgba(on > 0 ? mix3([30, 90, 70], MINT, on) : [30, 90, 70]); c.fill();
}
function park(c, t, day, speed, t0) {
  const L = LOOK[day];
  const sk = c.createLinearGradient(0, 0, 0, HZ); sk.addColorStop(0, rgba(L.top)); sk.addColorStop(1, rgba(L.hor)); c.fillStyle = sk; c.fillRect(-400, -400, 1900, HZ + 400);
  if (L.sun) { radial(c, VX + 40, HZ - 10, 760, PAPER, .32 * L.sun); radial(c, VX + 40, HZ - 10, 300, MINT, .3 * L.sun); c.beginPath(); c.arc(VX + 40, HZ + 4, 70, Math.PI, 0); c.fillStyle = rgba(PAPER, .75 * L.sun); c.fill(); }
  // daleki las
  c.fillStyle = rgba([12, 40, 30]); c.beginPath(); c.moveTo(-400, HZ + 6); for (let x = -400; x <= 1500; x += 30) c.lineTo(x, HZ - 30 - 26 * Math.abs(Math.sin(x * .021)) - 14 * Math.abs(Math.sin(x * .057))); c.lineTo(1500, HZ + 6); c.closePath(); c.fill();
  // śnieg i ścieżka
  const gg = c.createLinearGradient(0, HZ, 0, H); gg.addColorStop(0, rgba(mix3(L.snow, L.hor, .4))); gg.addColorStop(1, rgba(L.snow)); c.fillStyle = gg; c.fillRect(-400, HZ, 1900, H);
  const pw0 = 40, pw1 = 900; poly(c, [[VX - pw0, HZ], [VX + pw0, HZ], [VX + pw1, H + 100], [VX - pw1, H + 100]]); c.fillStyle = rgba([18, 54, 42]); c.fill();
  c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 4; c.beginPath(); c.moveTo(VX - pw0, HZ); c.lineTo(VX - pw1, H + 100); c.moveTo(VX + pw0, HZ); c.lineTo(VX + pw1, H + 100); c.stroke();
  const run = (t - t0) * speed;
  // ślady na ścieżce płyną do kamery
  for (let i = 0; i < 18; i++) { const z = 10 - ((i * .55 + run) % 10); if (z < .35) continue; const [x, y, s] = proj((i % 2 ? 1 : -1) * 60, 620, z); c.beginPath(); c.ellipse(x, y, 24 * s, 9 * s, 0, 0, TAU); c.fillStyle = rgba(SAGE, .14); c.fill(); }
  if (L.mist) { const mg = c.createLinearGradient(0, HZ - 120, 0, HZ + 200); mg.addColorStop(0, rgba(L.hor, 0)); mg.addColorStop(.5, rgba(mix3(L.hor, PAPER, .2), .55 * L.mist)); mg.addColorStop(1, rgba(L.hor, 0)); c.fillStyle = mg; c.fillRect(-400, HZ - 120, 1900, 320); }
  // drzewa i latarnie od najdalszych
  const objs = SIDE.map(o => ({ ...o, z: 10.4 - ((o.z0 + run) % 10) })).filter(o => o.z > .32).sort((a, b) => b.z - a.z);
  for (const o of objs) { const [x, y, s] = proj(o.X, 620, o.z); const a = clamp((10.4 - o.z) / 2); c.save(); c.globalAlpha = a; if (o.kind === 'lamp') lamp3(c, x, y, s, L.lamp); else tree3(c, x, y, s, o.h, o.r); c.restore(); }
}
// para z ust: obłoczki rosną i bledną
function puffs(c, t, x, y, list, big = 1) {
  for (const at of list) { const q = prog(t, at, at + 1.0); if (q <= 0 || q >= 1) continue; const r = (26 + 70 * q) * big; c.beginPath(); c.arc(x + 30 * q + 20 * Math.sin(at * 7), y - 90 * q, r, 0, TAU); c.fillStyle = rgba(PAPER, .32 * (1 - q)); c.fill(); }
}
// bieg na wprost: walk1/walk2 co pół cyklu, podskok, ręce zgięte i w przeciwfazie
async function runner(c, t, t0, period, o) {
  const p = ((t - t0) / period) % 1, half = (2 * p) % 1, ph = TAU * p;
  const bob = o.bob * Math.sin(Math.PI * half);
  const Ar = { x: o.x, y: o.y - bob, k: o.k, kind: 'stand' };
  const sw = Math.sin(ph) * o.arm;
  await actor(c, Ar, t, { pose: p < .5 ? 'walk1' : 'walk2', ul: [-0.34 - .04 * sw, -0.5 - sw], ur: [0.34 + .04 * sw, -0.5 + sw], elbow: 'down', tilt: o.tilt + .03 * Math.sin(ph), expr: o.expr, nobreath: true });
  return Ar;
}
const steps = (t0, t1, period, off = 0) => { const a = []; for (let x = t0 + off; x < t1; x += period / 2) a.push(x); return a; };
async function sceneRun(c, t, key, day, o) {
  const [t0, t1] = S[key], period = G8[key];
  c.save(); camera(c, [470, 1200], [470, 1200], lerp(1.0, 1.05, prog(t, t0, t1)));
  park(c, t, day, o.speed, t0);
  if (day === 2) { const sc = Math.max(0, Math.sin(Math.PI * prog(t, t0, t1))); c.fillStyle = rgba(MINT, .05 * sc); c.fillRect(-100, -100, 1300, 2200); }
  const R = await runner(c, t, t0, period, o);
  const mouth = [R.x + 6, R.y + (C0.headY + C0.headR * .55) * R.k];
  puffs(c, t, mouth[0], mouth[1], steps(t0 - .5, t1, period * 2, .1), o.puff);
  if (o.sweat) for (let i = 0; i < 3; i++) { const q = ((t - t0) * 1.3 + i / 3) % 1, sx = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(R.x + sx * (150 + 60 * q), mouth[1] - 160 - 80 * Math.sin(q * Math.PI), 8, 13, sx * .5, 0, TAU); c.fillStyle = rgba(MINT, .7 * (1 - q)); c.fill(); }
  c.restore();
}
// koniec dnia 12: zwalnia, staje, ręce na biodrach, duży obłok i uśmiech
async function sceneFinish(c, t) {
  const [t0] = S.d12;
  c.save(); camera(c, [470, 1200], [470, 1200], lerp(1.0, 1.08, ease(prog(t, t0, S.d12[1]))));
  const slow = ease(prog(t, E.stop - .2, E.hips));
  const tp = t < E.stop ? t : E.stop + (t - E.stop) * (1 - slow * .85);
  park(c, tp, 12, 2.6, t0);
  if (t < E.stop) await runner(c, t, t0, G8.d12, { x: 470, y: 1720, k: 1.45, bob: 30, arm: .26, tilt: 0, expr: face(t, [[0, 'happy']]) });
  else {
    const Ar = { x: 470, y: 1720, k: 1.45, kind: 'stand' };
    const L = kf(t, [[E.stop, [395, 1240]], [E.hips, [330, 1395]]]), R = kf(t, [[E.stop, [545, 1240]], [E.hips, [610, 1395]]]);
    await actor(c, Ar, t, { pose: 'stand', l: L, r: R, elbow: 'out', tilt: kf(t, [[E.stop, 0], [E.hips + .2, -.06], [E.puff + .5, .04]]), expr: face(t, [[0, 'happy']]) });
  }
  puffs(c, t, 476, 1720 + (C0.headY + C0.headR * .55) * 1.45, [t0 + .1, t0 + .62, E.puff], 1.2);
  c.restore();
}

// ════════════════ 5. KAMERA PRZY ZIEMI – jego nogi i buty, pani z kijkami tylko od kolan w dół
const GND = 1480;
function legGeo(hip, p, g, s) {   // p: faza nogi 0..1; zwraca kolano, kostkę, kąt stopy
  const ph = TAU * p, a1 = g.amp * Math.sin(ph), bend = g.b0 + g.b1 * Math.max(0, Math.cos(ph + g.bk)), a2 = a1 - bend;
  const K = [hip[0] + g.Lt * s * Math.sin(a1), hip[1] + g.Lt * s * Math.cos(a1)], An = [K[0] + g.Ls * s * Math.sin(a2), K[1] + g.Ls * s * Math.cos(a2)];
  return { K, An, fa: g.fa * Math.max(0, Math.cos(ph + g.bk + .4)) - .05 * Math.sin(ph) };
}
const RUN = { amp: .5, b0: .22, b1: 1.6, bk: -.3, fa: .5, Lt: 430, Ls: 420 }, SHUF = { amp: .2, b0: .3, b1: .7, bk: -.2, fa: .25, Lt: 430, Ls: 420 }, WALK = { amp: .36, b0: .08, b1: .5, bk: -.2, fa: .2, Lt: 400, Ls: 400 };
function legs(c, x, p, g, s, who, gnd) {
  const hip0 = [x, 0], L = [legGeo(hip0, p + .5, g, s), legGeo(hip0, p, g, s)];
  const low = Math.max(...L.map(l => l.An[1])) + 74 * s, dy = gnd - low;          // stopa niżej = na ziemi
  const sh = q => [q[0], q[1] + dy];
  const hip = [x, dy];
  L.forEach((l, i) => {
    const far = i === 0, K = sh(l.K), An = sh(l.An);
    const col = who === 'on' ? mix3(PANTS, BG0, far ? .45 : 0) : mix3([44, 104, 84], BG0, far ? .45 : 0);
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, cc] of [[(who === 'on' ? 112 : 92) * s + 8, rgba(SAGE, far ? .45 : .9)], [(who === 'on' ? 112 : 92) * s, rgba(col)]]) { c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(K[0], K[1]); c.lineTo(An[0], An[1] - 30 * s); c.strokeStyle = cc; c.lineWidth = w; c.stroke(); }
    if (who === 'on') shoe(c, An[0] - 20 * s, An[1] - 6 * s, 1.32 * s, l.fa, { dim: far ? .4 : 0 });
    else boot(c, An[0], An[1], 1.25 * s, l.fa, far ? .4 : 0);
  });
  return { hip, feet: L.map(l => sh(l.An)) };
}
function boot(c, x, y, s, rot, dim) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-50, -70); c.lineTo(-54, 40); c.lineTo(-58, 58); c.lineTo(130, 58); c.quadraticCurveTo(140, 30, 108, 22); c.quadraticCurveTo(60, 12, 40, -10); c.lineTo(38, -70); c.closePath();
  c.fillStyle = rgba(mix3([20, 60, 46], BG0, dim)); c.fill(); c.strokeStyle = rgba(SAGE, .85 - dim * .4); c.lineWidth = 4; c.stroke();
  c.fillStyle = rgba(mix3([8, 26, 19], BG0, dim)); rr(c, -62, 50, 198, 18, 6); c.fill();
  c.fillStyle = rgba(PAPER, .88 - dim * .5); c.beginPath(); for (let i = 0; i <= 8; i++) { const xx = -60 + i * 13; c.arc(xx, -70, 12, 0, TAU); } c.fill();
  c.restore();
}
function coatHem(c, hip, s, sway) {       // pani: płaszcz do kolan (reszta poza kadrem, nad górną krawędzią)
  const y1 = hip[1] + 330 * s;
  c.beginPath(); c.moveTo(hip[0] - 150 * s, -200); c.lineTo(hip[0] - 170 * s + sway, y1); c.quadraticCurveTo(hip[0], y1 + 30 * s, hip[0] + 180 * s + sway, y1 - 10 * s); c.lineTo(hip[0] + 150 * s, -200); c.closePath();
  c.fillStyle = rgba([34, 92, 72]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 5; c.stroke();
  c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 4; c.beginPath(); c.moveTo(hip[0] + 40 * s, -200); c.lineTo(hip[0] + 46 * s + sway * .5, y1 - 6 * s); c.stroke();
}
function poles(c, hip, p, s, gnd, lift = 0) {   // kijki: wbijane na zmianę za stopą, uchwyty poza kadrem
  for (const k of [0, .5]) {
    const ph = TAU * (p + k), sw = Math.sin(ph), down = Math.cos(ph) < 0;
    const tip = [hip[0] - 40 * s + 330 * s * sw, gnd - (down ? 0 : 60 * s * Math.cos(ph)) - lift * (k ? 0 : 260)];
    const top = [hip[0] + 120 * s + 150 * s * sw, -120];
    c.lineCap = 'round'; c.strokeStyle = rgba(SAGE, k ? .95 : .6); c.lineWidth = 11 * s; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(tip[0], tip[1]); c.stroke();
    const d = Math.hypot(tip[0] - top[0], tip[1] - top[1]), ux = (tip[0] - top[0]) / d, uy = (tip[1] - top[1]) / d;
    c.strokeStyle = rgba(BG0); c.lineWidth = 15 * s; c.beginPath(); c.moveTo(tip[0] - ux * 40 * s, tip[1] - uy * 40 * s); c.lineTo(tip[0], tip[1]); c.stroke();
    c.fillStyle = rgba(MINT, k ? .8 : .5); c.beginPath(); c.arc(tip[0] - ux * 70 * s, tip[1] - uy * 70 * s, 9 * s, 0, TAU); c.fill();
  }
}
function ground(c, t, scroll, day) {
  const L = LOOK[day];
  const sk = c.createLinearGradient(0, 0, 0, GND); sk.addColorStop(0, rgba(L.top)); sk.addColorStop(1, rgba(L.hor)); c.fillStyle = sk; c.fillRect(0, 0, W, GND);
  if (L.sun) radial(c, 800, GND - 380, 900, PAPER, .22 * L.sun);
  // daleko: rozmyte pnie przesuwają się wolno
  for (let i = 0; i < 9; i++) { const x = ((i * 260 - scroll * .25) % 2340 + 2340) % 2340 - 300; c.fillStyle = rgba([12, 40, 30], .8); c.fillRect(x, 300, 48 + (i % 3) * 16, GND - 420); }
  if (L.lamp) for (let i = 0; i < 3; i++) { const x = ((i * 780 + 300 - scroll * .25) % 2340 + 2340) % 2340 - 300; radial(c, x, 520, 220, MINT, .3 * L.lamp); }
  // zaspa za ścieżką
  c.fillStyle = rgba(mix3(L.snow, PAPER, .12)); c.beginPath(); c.moveTo(0, GND - 140); for (let x = 0; x <= W; x += 20) c.lineTo(x, GND - 150 - 22 * Math.sin((x + scroll * .6) * .012) - 10 * Math.sin((x + scroll * .6) * .041)); c.lineTo(W, GND); c.lineTo(0, GND); c.closePath(); c.fill();
  // ścieżka i ślady
  const pg = c.createLinearGradient(0, GND - 30, 0, H); pg.addColorStop(0, rgba([24, 66, 52])); pg.addColorStop(1, rgba(BG0)); c.fillStyle = pg; c.fillRect(0, GND - 30, W, H);
  c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 4; c.beginPath(); c.moveTo(0, GND - 30); c.lineTo(W, GND - 30); c.stroke();
  for (let i = 0; i < 10; i++) { const x = ((i * 190 - scroll) % 1900 + 1900) % 1900 - 200; c.beginPath(); c.ellipse(x, GND + 60 + (i % 2) * 70, 60, 12, 0, 0, TAU); c.fillStyle = rgba(SAGE, .1); c.fill(); }
  c.fillStyle = rgba(PAPER, .22); for (let i = 0; i < 40; i++) { const x = ((i * 97 - scroll) % 1200 + 1200) % 1200 - 60, y = GND - 10 + (i * 53) % 300; c.fillRect(x, y, 4, 4); }
}
// kadr przy ziemi jako szeroki pas: górna krawędź tnie postacie w pasie, nad nim miejsce na napisy
const BAND = [600, 1580];
function band(c, draw) {
  c.save(); c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  radial(c, CX, 400, 520, [14, 50, 38], .5);
  c.beginPath(); c.rect(0, BAND[0], W, BAND[1] - BAND[0]); c.clip(); draw(); c.restore();
  const v = c.createLinearGradient(0, BAND[0], 0, BAND[0] + 90); v.addColorStop(0, rgba(BG0, .55)); v.addColorStop(1, rgba(BG0, 0)); c.fillStyle = v; c.fillRect(0, BAND[0], W, 90);
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; for (const y of BAND) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
}
function kick(c, t, x, at, s) {   // śnieg spod buta przy odbiciu
  const q = prog(t, at, at + .38); if (q <= 0 || q >= 1) return;
  for (let i = 0; i < 7; i++) { const vx = -(120 + i * 40) * s, vy = (150 + (i % 3) * 60) * s; c.beginPath(); c.arc(x + vx * q, GND - 10 - vy * q + 260 * s * q * q, (10 - i) * (1 - q) + 3, 0, TAU); c.fillStyle = rgba(PAPER, .55 * (1 - q)); c.fill(); }
}
async function sceneFeet2(c, t) {
  const [t0] = S.d2feet;
  band(c, () => {
    ground(c, t, (t - t0) * 420, 2);
    // on: ledwo truchta (kamera jedzie z nim), pani wchodzi z lewej i wyprzedza go bliżej kamery
    const me = legs(c, 520, (t - t0) / G8.d2feet, SHUF, .8, 'on', GND - 24); hoodHem(c, me.hip, .8);
    const px = -380 + (t - E.pass2) * 1300, pp = (t - E.pass2) / G8.pani2;
    if (px > -600 && px < 1500) { const g = legs(c, px, pp, WALK, .86, 'pani', GND + 34); coatHem(c, g.hip, .86, 8 * Math.sin(TAU * pp)); poles(c, g.hip, pp, .86, GND + 38); }
  });
}
async function sceneFeet12(c, t) {
  const [t0] = S.d12feet;
  band(c, () => {
    ground(c, t, (t - t0) * 360, 12);
    // pani spokojnie idzie (kamera jedzie z nią), on wbiega z lewej bliżej kamery i ją mija
    const pp = (t - t0) / G8.pani12, g = legs(c, 620, pp, WALK, .78, 'pani', GND - 26); coatHem(c, g.hip, .78, 7 * Math.sin(TAU * pp)); poles(c, g.hip, pp, .78, GND - 22);
    const mx = -460 + (t - E.pass12) * 1500, mp = (t - E.pass12) / G8.d12feet;
    if (mx > -600 && mx < 1600) {
      const me = legs(c, mx, mp, RUN, .86, 'on', GND + 34); hoodHem(c, me.hip, .86);
      for (let i = 0; i < 6; i++) { const at = E.pass12 + i * G8.d12feet / 2 + .05; kick(c, t, mx - 1500 * (t - at) - 40, at, .86); }
    }
  });
}
function hoodHem(c, hip, s) {   // dół bluzy z kapturem (reszta nad kadrem)
  c.beginPath(); c.moveTo(hip[0] - 135 * s, -200); c.lineTo(hip[0] - 150 * s, hip[1] + 40 * s); c.quadraticCurveTo(hip[0], hip[1] + 70 * s, hip[0] + 150 * s, hip[1] + 40 * s); c.lineTo(hip[0] + 135 * s, -200); c.closePath();
  c.fillStyle = rgba(HOOD); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 5; c.stroke();
  c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 4; c.beginPath(); c.moveTo(hip[0] - 140 * s, hip[1] - 10 * s); c.quadraticCurveTo(hip[0], hip[1] + 18 * s, hip[0] + 140 * s, hip[1] - 10 * s); c.stroke();
}

// ════════════════ KLATKA
function dayLabel(c, t, str, t0, t1) {
  const a = ease(prog(t, t0, t0 + .2)) * (1 - prog(t, t1 - .15, t1)); if (a <= 0) return;
  c.save(); c.globalAlpha *= a; font(c, 'JB7', 54); const w = c.measureText(str).width + 76;
  rr(c, CX - w / 2, 214, w, 92, 46); c.fillStyle = rgba(BG0, .72); c.fill(); c.strokeStyle = rgba(MINT, .9); c.lineWidth = 3; c.stroke();
  text(c, str, CX, 278, 'JB7', 54, MINT); c.restore();
}
async function frame(f) {
  const t = f / FPS, c = ctx;
  c.save(); c.globalAlpha = 1; c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  if (inS(t, 'hook')) { c.save(); camera(c, CAM0.P, CAM0.Q, CAM0.s * lerp(1, 1.04, ease(prog(t, ...S.hook)))); await sceneHook(c, t); c.restore(); }
  else if (inS(t, 'lock')) sceneLock(c, t);
  else if (inS(t, 'shoes')) await sceneShoes(c, t);
  else if (inS(t, 'd2')) await sceneRun(c, t, 'd2', 2, { x: 470, y: 1720, k: 1.45, bob: 10, arm: .12, tilt: .1, expr: face(t, [[0, 'tired']]), speed: 1.0, puff: 1.3, sweat: true });
  else if (inS(t, 'd2feet')) await sceneFeet2(c, t);
  else if (inS(t, 'd5')) await sceneRun(c, t, 'd5', 5, { x: 470, y: 1720, k: 1.45, bob: 22, arm: .2, tilt: 0, expr: face(t, [[0, 'focused']]), speed: 1.8, puff: 1 });
  else if (inS(t, 'd12feet')) await sceneFeet12(c, t);
  else if (t < S.end[0] + .35) await sceneFinish(c, Math.min(t, S.d12[1] + .35));
  // przyciemnienie pod tekstem
  if (t < S.end[0]) { const g = c.createLinearGradient(0, 150, 0, 600); g.addColorStop(0, rgba(BG0, .78)); g.addColorStop(.7, rgba(BG0, .5)); g.addColorStop(1, rgba(BG0, 0)); c.fillStyle = g; c.fillRect(0, 0, W, 600); }
  softGlow(c);
  // ── plansze
  if (t < S.hook[1]) lines(c, t, S.hook[1] + 9, [['Buty do biegania', 0, INK, 340], ['kupiłem w styczniu.', 0, INK, 440], ['Zeszłym.', 0, MINT, 540]]);
  if (inS(t, 'lock')) lines(c, t, S.lock[1] + .02, [['Rano Instagram mam', S.lock[0] + .04, INK, 360], ['zablokowany do ósmej.', S.lock[0] + .16, MINT, 458]]);
  if (inS(t, 'shoes')) lines(c, t, S.shoes[1] + .02, [['No to biegam.', E.shoes + .05, MINT, 400]], 96);
  dayLabel(c, t, 'Dzień 2', S.d2[0], S.d2feet[1]); dayLabel(c, t, 'Dzień 5', S.d5[0], S.d5[1]); dayLabel(c, t, 'Dzień 12', S.d12feet[0], S.d12[1]);
  if (t >= S.d12feet[0] + .5 && t < S.d12[1]) lines(c, t, S.d12[1] + .02, [['Pani z kijkami', S.d12feet[0] + .52, INK, 420], ['już mnie nie wyprzedza.', S.d12feet[0] + .66, MINT, 518]]);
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
