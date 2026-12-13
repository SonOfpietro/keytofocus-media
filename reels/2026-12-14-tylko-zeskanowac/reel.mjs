// Key to Focus – rolka „Miałem ją tylko zeskanować” (format B: jedna sytuacja + ludzki żart, styl v2, stała obsada: ON)
// Wieczór w kawalerce. „214 zapisanych przepisów. Ugotowane: zero.” Burczy w brzuchu → przepis jest w rolce,
// a Instagram jest na klucz (prawdziwy ekran blokady). Kluczem jest kod kreskowy z książki kucharskiej na półce.
// ON sięga po książkę, żeby ją zeskanować… i zaczyna czytać. „Miałem ją tylko zeskanować.” → 20:40, miska z parą:
// „Ugotowane: jeden. Z książki.” → plansza końcowa.
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { castSVG, castHands, CAST } from '../../engine/cast/cast.mjs';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── narzędzia stylu v2 (paleta, fonty, tekst, plansza końcowa) – jak we wzorcu petla-nawyku
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241];
const WOOD = [18, 54, 41], WOOD_D = [12, 38, 29], PAPER = [214, 238, 227], PAPER_D = [168, 204, 189], COVER = [24, 76, 58], CERAM = [20, 62, 48];
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = t => 1 - Math.pow(1 - t, 3);
const back = t => { const s = 1.7; const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const TAU = Math.PI * 2;
const CX = 470;

const main = createCanvas(W, H), ctx = main.getContext('2d');
const glow = createCanvas(270, 480);
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 1411; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();
let seed = 1412; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const font = (c, fam, size) => { c.font = `${size}px ${fam}`; };
function fit(c, str, fam, max, maxW) { font(c, fam, max); const w = c.measureText(str).width; return w > maxW ? Math.floor(max * maxW / w) : max; }
function text(c, str, x, y, fam, size, col, a = 1, align = 'center') { if (a <= 0) return; c.save(); font(c, fam, size); c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = rgba(col, a); c.fillText(str, x, y); c.restore(); }
function spaced(c, str, x, y, sp, fam, size, col, a = 1, align = 'center') {
  if (a <= 0) return;
  c.save(); font(c, fam, size); c.fillStyle = rgba(col, a);
  const ws = [...str].map(ch => c.measureText(ch).width), tot = ws.reduce((p, q) => p + q, 0) + sp * ([...str].length - 1);
  let cx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  [...str].forEach((ch, i) => { c.fillText(ch, cx, y); cx += ws[i] + sp; }); c.restore();
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function label(c, str, a) { spaced(c, str, CX, 284, 5, 'JB5', 30, SAGE, .9 * a); }
function camera(c, P, Q, s, rot = 0) { c.translate(Q[0], Q[1]); c.rotate(rot); c.scale(s, s); c.translate(-P[0], -P[1]); }
function background(c) {
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(540, 1040, 60, 540, 1040, 1150); g.addColorStop(0, rgba(BG1)); g.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}
// podpisy: wspólny rozmiar dla grupy wierszy, każdy wiersz wchodzi o swojej porze
function lines(c, t, a1, rows, max = 84, opt = {}) {
  const out = prog(t, a1 - .3, a1);
  let s = max; for (const [str] of rows) s = Math.min(s, fit(c, str, 'M8', max, opt.maxW || 780));
  rows.forEach(([str, at, col, y]) => {
    const p = at <= 0 ? 1 : ease(prog(t, at, at + .35));
    const a = p * (1 - out); if (a <= 0) return;
    text(c, str, CX, y + (1 - p) * 16 - out * 10, 'M8', s, col, a);
  });
}
const blinkOn = t => TL.blinks.some(b => t >= b && t < b + .13);
const inS = (t, k) => t >= S[k][0] && t < S[k][1];

// ════════════════ OBSADA: ON (wygląd wyłącznie z engine/cast/cast.mjs)
const WHO = 'on', C = CAST[WHO];
const IMG = {};
let LOCK = null;
async function loadCast() {
  const want = [
    ['sitphone', 'neutral', 'couch'], ['sitphone', 'surprised', 'couch'], ['sitphone', 'sheepish', 'couch'],
    ['reach', 'thinking'], ['reach', 'down'], ['book', 'neutral'], ['book', 'happy'], ['book', 'surprised'],
    ['hold', 'happy'], ['hold', 'neutral'], ['hold', 'down'],
  ];
  for (const [pose, expr, seat] of want) {
    const key = `${pose}/${expr}`;
    IMG[key] = await loadImage(Buffer.from(castSVG(WHO, { pose, expr, seat, width: 920, height: 1640, id: key.replace(/\//g, '_') })));
  }
  LOCK = await loadImage(fs.readFileSync(new URL('../../engine/screens/pl/02-ekran-blokady.png', import.meta.url)));
}
const breath = t => 1 + .005 * (1 + Math.sin(t * TAU / 3.3));   // oddech: skala Y 1,00–1,01 względem stóp
function drawChar(c, key, fx, fy, k, t, a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(fx, fy); c.scale(1, breath(t));
  c.drawImage(IMG[key], -230 * k, -800 * k, 460 * k, 820 * k); c.restore();
}
function charX(c, A, B, p, fx, fy, k, t) {
  if (p <= 0) return drawChar(c, A, fx, fy, k, t);
  if (p >= 1) return drawChar(c, B, fx, fy, k, t);
  drawChar(c, A, fx, fy, k, t, Math.min(1, 2 * (1 - p)));
  drawChar(c, B, fx, fy, k, t, Math.min(1, 2 * p));
}
const hand = (pose, side, fx, fy, k, t) => { const h = castHands(WHO, pose)[side]; return [fx + h[0] * k, fy + h[1] * k * breath(t)]; };
function handDot(c, p, k) { c.beginPath(); c.arc(p[0], p[1], 17 * k, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 2.5 * k; c.stroke(); }

// ════════════════ MIEJSCA I REKWIZYTY
function floorLine(c, FLy) {
  const fg = c.createLinearGradient(0, FLy, 0, FLy + 420); fg.addColorStop(0, rgba([8, 26, 19])); fg.addColorStop(1, rgba(BG0));
  c.fillStyle = fg; c.fillRect(-300, FLy, 1700, 700);
  c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-300, FLy); c.lineTo(1400, FLy); c.stroke();
  c.strokeStyle = rgba(SAGE, .06); for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-300, FLy + i * i * 16); c.lineTo(1400, FLy + i * i * 16); c.stroke(); }
}
// okno nocą: blok naprzeciwko, kilka zapalonych okien
const LIGHTS = Array.from({ length: 26 }, () => [rnd(), rnd(), rnd()]);
function nightWindow(c, x, y, w, h) {
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, rgba([6, 22, 16])); g.addColorStop(1, rgba([12, 40, 30])); c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = rgba([9, 31, 23]); c.fillRect(x - 10, y + h * .3, w * .58, h); c.fillRect(x + w * .64, y + h * .48, w * .5, h);
  for (const [a, b, on] of LIGHTS) {
    const inA = a < .6, bx = inA ? x + 14 + a / .6 * (w * .58 - 50) : x + w * .66 + (a - .6) / .4 * (w * .3), by = inA ? y + h * .34 + b * h * .6 : y + h * .52 + b * h * .4;
    c.fillStyle = rgba(on > .55 ? MINT : SAGE, on > .55 ? .32 : .08); c.fillRect(Math.round(bx / 4) * 4, Math.round(by / 4) * 4, 18, 24);
  }
  c.restore();
  c.strokeStyle = rgba(SAGE, .42); c.lineWidth = 7; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke();
  c.fillStyle = rgba(WOOD); rr(c, x - 22, y + h, w + 44, 20, 6); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 3; c.stroke();
}
// lampa stojąca: ciepłe (miętowe) światło wieczoru
function floorLamp(c, x, FLy, t) {
  const g = c.createRadialGradient(x, 880, 10, x, 880, 430); g.addColorStop(0, rgba(MINT, .13 + .01 * Math.sin(t * 2))); g.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = g; c.fillRect(x - 450, 450, 900, 900);
  c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, FLy - 6); c.lineTo(x, 900); c.stroke();
  c.beginPath(); c.ellipse(x, FLy - 4, 70, 14, 0, 0, TAU); c.fillStyle = rgba(WOOD_D); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(x - 58, 800); c.lineTo(x + 58, 800); c.lineTo(x + 92, 900); c.lineTo(x - 92, 900); c.closePath();
  c.fillStyle = rgba([24, 74, 57]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke();
  c.beginPath(); c.ellipse(x, 902, 90, 12, 0, 0, Math.PI); c.strokeStyle = rgba(MINT, .55); c.lineWidth = 4; c.stroke();
}
// zakładka „zapisano” – unosi się z telefonu
function bookmark(c, x, y, s, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-22, -30); c.lineTo(22, -30); c.lineTo(22, 32); c.lineTo(0, 16); c.lineTo(-22, 32); c.closePath();
  c.fillStyle = rgba(MINT, .2); c.fill(); c.strokeStyle = rgba(MINT, .95); c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
  c.restore();
}
// burczenie w brzuchu: trzy krótkie falki
function growlMarks(c, x, y, p) {
  if (p <= 0 || p >= 1) return;
  const a = Math.sin(Math.PI * p);
  c.save(); c.strokeStyle = rgba(MINT, .75 * a); c.lineWidth = 5; c.lineCap = 'round';
  for (const [dx, dy, sgn] of [[-170, -10, -1], [-190, 40, -1], [170, -10, 1], [190, 40, 1]]) {
    const ox = x + dx + sgn * p * 16; c.beginPath();
    for (let i = 0; i <= 12; i++) { const u = i / 12; const px = ox + sgn * u * 34, py = y + dy + Math.sin(u * TAU * 1.5 + p * 9) * 6; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
  }
  c.restore();
}

// ── kuchnia (aneks w kawalerce)
function tiles(c, y0, y1) {
  c.save(); c.strokeStyle = rgba(SAGE, .05); c.lineWidth = 2;
  for (let y = y0; y <= y1; y += 58) { c.beginPath(); c.moveTo(-200, y); c.lineTo(W + 200, y); c.stroke(); }
  for (let y = y0, r = 0; y < y1; y += 58, r++) for (let x = (r % 2) * 58 - 200; x < W + 200; x += 116) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 58); c.stroke(); }
  c.restore();
}
function shelfPlank(c, x0, x1, y) {
  c.fillStyle = rgba(WOOD); rr(c, x0, y, x1 - x0, 22, 4); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 5; c.lineCap = 'round';
  for (const bx of [x0 + 40, x1 - 40]) { c.beginPath(); c.moveTo(bx, y + 22); c.lineTo(bx, y + 70); c.lineTo(bx - 34, y + 22); c.stroke(); }
}
function jar(c, x, y, w, h, fill) {
  rr(c, x - w / 2, y - h, w, h, 14); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  rr(c, x - w / 2 + 6, y - h * fill, w - 12, h * fill - 6, 10); c.fillStyle = rgba(SAGE, .16); c.fill();
  rr(c, x - w / 2 - 4, y - h - 16, w + 8, 20, 6); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
}
function plant(c, x, y) {
  c.beginPath(); c.moveTo(x - 30, y - 60); c.lineTo(x + 30, y - 60); c.lineTo(x + 22, y); c.lineTo(x - 22, y); c.closePath();
  c.fillStyle = rgba(CERAM); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(MINT, .5); c.lineWidth = 5; c.lineCap = 'round';
  for (const [dx, h, bend] of [[-12, 70, -26], [0, 92, 6], [12, 66, 28]]) { c.beginPath(); c.moveTo(x + dx * .3, y - 60); c.quadraticCurveTo(x + dx, y - 60 - h * .6, x + dx + bend, y - 60 - h); c.stroke(); }
}
// relingi z przyborami (chochla, łopatka, trzepaczka)
function utensilRail(c, x0, x1, y) {
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
  const items = [[x0 + 45, 'ladle'], [x0 + 110, 'spat'], [x0 + 170, 'whisk']];
  for (const [x, k] of items) {
    c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.beginPath(); c.arc(x, y + 10, 9, Math.PI, TAU); c.stroke();
    c.lineWidth = 7; c.beginPath(); c.moveTo(x, y + 16); c.lineTo(x, y + 130); c.stroke();
    if (k === 'ladle') { c.beginPath(); c.arc(x, y + 150, 24, 0, Math.PI); c.closePath(); c.fillStyle = rgba(CERAM); c.fill(); c.lineWidth = 4; c.stroke(); }
    if (k === 'spat') { rr(c, x - 20, y + 128, 40, 56, 8); c.fillStyle = rgba(CERAM); c.fill(); c.lineWidth = 4; c.stroke(); }
    if (k === 'whisk') { c.lineWidth = 3; for (const s of [-1, 0, 1]) { c.beginPath(); c.ellipse(x, y + 160, 12 + 8 * Math.abs(s), 34, 0, 0, TAU); c.stroke(); } }
  }
}
function counterBase(c, y, x0 = -200, x1 = W + 200) {
  c.fillStyle = rgba([10, 33, 25]); c.fillRect(x0, y + 24, x1 - x0, 700);
  c.strokeStyle = rgba(SAGE, .18); c.lineWidth = 3;
  for (let x = 60; x < W; x += 250) { rr(c, x, y + 50, 230, 360, 8); c.stroke(); c.beginPath(); c.moveTo(x + 90, y + 80); c.lineTo(x + 140, y + 80); c.lineWidth = 5; c.stroke(); c.lineWidth = 3; }
  c.fillStyle = rgba(WOOD); c.fillRect(x0, y, x1 - x0, 26); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
}

// ── książka kucharska. Zamknięta: tył okładki z kodem kreskowym (to jest klucz). Środek (x, y), skala s.
const BARS = (() => { const b = []; let x = 0; for (let i = 0; i < 30; i++) { const w = [2, 2, 3, 4, 6][Math.floor(rnd() * 5)]; b.push([x, w]); x += w + [2, 3, 4][Math.floor(rnd() * 3)]; } return { b, w: x }; })();
function barcode(c, x, y, w, h) {
  rr(c, x, y, w, h, 6); c.fillStyle = rgba(PAPER); c.fill();
  const k = (w - 20) / BARS.w; c.fillStyle = rgba(BG0);
  for (const [bx, bw] of BARS.b) c.fillRect(x + 10 + bx * k, y + 8, Math.max(1.5, bw * k), h - 24);
  c.fillStyle = rgba(BG0, .8); font(c, 'JB5', Math.round(h * .17)); c.textAlign = 'center'; c.fillText('5 901234 123457', x + w / 2, y + h - 5);
}
function closedBook(c, x, y, s, rot = 0) {
  const w = 128 * s, h = 184 * s;
  c.save(); c.translate(x, y); c.rotate(rot);
  rr(c, -w / 2 - 6 * s, -h / 2, 14 * s, h, 4 * s); c.fillStyle = rgba(PAPER_D); c.fill();
  rr(c, -w / 2, -h / 2, w, h, 7 * s); c.fillStyle = rgba(COVER); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3.5 * s; c.stroke();
  c.strokeStyle = rgba(SAGE, .25); c.lineWidth = 2 * s; c.beginPath(); c.moveTo(-w / 2 + 14 * s, -h / 2 + 4 * s); c.lineTo(-w / 2 + 14 * s, h / 2 - 4 * s); c.stroke();
  // tył okładki: drobny opis i kod kreskowy
  c.fillStyle = rgba(SAGE, .35); for (let i = 0; i < 4; i++) c.fillRect(-w / 2 + 26 * s, -h / 2 + (26 + i * 16) * s, (i === 3 ? 50 : 84) * s, 5 * s);
  barcode(c, -w / 2 + 22 * s, h / 2 - 66 * s, 92 * s, 52 * s);
  c.restore();
  return { x: x - w / 2 + 22 * s, y: y + h / 2 - 66 * s, w: 92 * s, h: 52 * s };
}
// garnek – piktogram na stronie książki i na okładce
function potIcon(c, x, y, s, col, a = 1) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = 4 * s; c.lineCap = 'round'; c.lineJoin = 'round';
  rr(c, x - 34 * s, y - 14 * s, 68 * s, 44 * s, 8 * s); c.stroke();
  c.beginPath(); c.moveTo(x - 42 * s, y - 14 * s); c.lineTo(x + 42 * s, y - 14 * s); c.stroke();
  c.beginPath(); c.moveTo(x - 34 * s, y); c.lineTo(x - 46 * s, y); c.moveTo(x + 34 * s, y); c.lineTo(x + 46 * s, y); c.stroke();
  for (const dx of [-14, 0, 14]) { c.beginPath(); c.moveTo(x + dx * s, y - 22 * s); c.bezierCurveTo(x + (dx - 7) * s, y - 32 * s, x + (dx + 7) * s, y - 40 * s, x + dx * s, y - 50 * s); c.stroke(); }
  c.restore();
}
// otwarta książka widziana lekko z góry (trapez). flip 0..1 – przewracana strona
function openBook(c, x, y, s, flip = -1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const T = -92, B = 92;
  // okładka pod spodem
  c.beginPath(); c.moveTo(-158, T + 2); c.lineTo(158, T + 2); c.lineTo(172, B + 10); c.lineTo(-172, B + 10); c.closePath(); c.fillStyle = rgba(COVER); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  const page = (sx) => { c.beginPath(); c.moveTo(0, T + 8); c.quadraticCurveTo(sx * 70, T - 6, sx * 146, T); c.lineTo(sx * 160, B); c.quadraticCurveTo(sx * 76, B - 10, 0, B + 4); c.closePath(); };
  for (const sx of [-1, 1]) {
    page(sx); const g = c.createLinearGradient(0, 0, sx * 160, 0); g.addColorStop(0, rgba(PAPER_D)); g.addColorStop(.18, rgba(PAPER)); g.addColorStop(1, rgba(PAPER));
    c.fillStyle = g; c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 2.5; c.stroke();
  }
  // lewa strona: piktogram garnka i tytuł; prawa: składniki i kroki
  potIcon(c, -78, -8, 1.05, [40, 104, 79]);
  c.fillStyle = rgba([40, 104, 79]); rr(c, -126, 52, 96, 9, 4); c.fill();
  c.fillStyle = rgba([60, 120, 98], .55);
  for (let i = 0; i < 7; i++) { const yy = T + 30 + i * 20; rr(c, 24, yy, i === 0 ? 70 : 92 - (i % 3) * 16, 7, 3); c.fill(); if (i > 0 && i < 4) { c.beginPath(); c.arc(16, yy + 3.5, 3.5, 0, TAU); c.fill(); } }
  // przewracana strona (prawa → lewa)
  if (flip >= 0 && flip <= 1) {
    const sc = Math.cos(Math.PI * flip), lift = Math.sin(Math.PI * flip);
    c.save(); c.translate(0, -lift * 10); c.scale(sc, 1);
    page(1); c.fillStyle = rgba(sc > 0 ? PAPER : PAPER_D); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 2.5; c.stroke();
    c.restore();
  }
  c.beginPath(); c.moveTo(0, T + 8); c.lineTo(0, B + 4); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2; c.stroke();
  c.restore();
}
// miska z parą i łyżką
function bowl(c, x, y, s, t) {
  // para
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ph = (t * .55 + i / 3) % 1, a = Math.sin(Math.PI * ph) * .6, dx = (i - 1) * 32 * s;
    c.strokeStyle = rgba(SAGE, a); c.lineWidth = 6 * s; c.beginPath();
    for (let j = 0; j <= 14; j++) { const u = j / 14; const px = x + dx + Math.sin(u * 5 + t * 2.2 + i) * 10 * s, py = y - 26 * s - u * 150 * s - ph * 40 * s; j ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
  }
  c.restore();
  // łyżka (za krawędzią)
  c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 8 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 24 * s, y - 8 * s); c.lineTo(x + 76 * s, y - 92 * s); c.stroke();
  // wnętrze i zupa
  c.beginPath(); c.ellipse(x, y - 10 * s, 92 * s, 20 * s, 0, 0, TAU); c.fillStyle = rgba([9, 30, 22]); c.fill();
  c.beginPath(); c.ellipse(x, y - 6 * s, 82 * s, 14 * s, 0, 0, TAU); c.fillStyle = rgba(MINT, .38); c.fill();
  for (const [dx, dy] of [[-30, -6], [10, -2], [36, -8], [-6, -10]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, 5 * s, 0, TAU); c.fillStyle = rgba(PAPER, .7); c.fill(); }
  // czasza
  c.beginPath(); c.moveTo(x - 92 * s, y - 10 * s); c.bezierCurveTo(x - 90 * s, y + 62 * s, x + 90 * s, y + 62 * s, x + 92 * s, y - 10 * s); c.ellipse(x, y - 10 * s, 92 * s, 20 * s, 0, 0, Math.PI, false);
  c.fillStyle = rgba(CERAM); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3.5 * s; c.stroke();
  c.beginPath(); c.moveTo(x - 70 * s, y + 18 * s); c.quadraticCurveTo(x, y + 34 * s, x + 70 * s, y + 18 * s); c.strokeStyle = rgba(MINT, .35); c.lineWidth = 4 * s; c.stroke();
  c.beginPath(); c.ellipse(x, y - 10 * s, 92 * s, 20 * s, 0, Math.PI, TAU); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3.5 * s; c.stroke();
}
// telefon ekranem do blatu (widać plecy i aparat)
function phoneFaceDown(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-70, 0); c.lineTo(60, 0); c.lineTo(80, -34); c.lineTo(-50, -34); c.closePath();
  c.fillStyle = rgba([14, 44, 33]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.ellipse(-26, -24, 11, 5, 0, 0, TAU); c.strokeStyle = rgba(SAGE, .6); c.stroke();
  c.fillStyle = rgba(BG0); c.fillRect(-70, 0, 130, 6);
  c.restore();
}

// ── telefon w zbliżeniu: najpierw ekran główny (ikony bez logo), stuknięcie, potem prawdziwy ekran blokady Key to Focus
const PH = { x: 470 - 272, y: 612, w: 544, h: 956, b: 15 };
function phoneBig(c, t) {
  const { x, y, w, h, b } = PH, sx = x + b, sy = y + b, sw = w - 2 * b, sh = h - 2 * b;
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 50; c.shadowOffsetY = 24; rr(c, x, y, w, h, 64); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.restore();
  rr(c, x, y, w, h, 64); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 5; c.stroke();
  c.save(); rr(c, sx, sy, sw, sh, 50); c.clip();
  // ekran główny: siatka ikon (bez logotypów)
  c.fillStyle = rgba([8, 28, 21]); c.fillRect(sx, sy, sw, sh);
  font(c, 'JB5', 22); c.fillStyle = rgba(SAGE, .8); c.textAlign = 'left'; c.fillText('19:31', sx + 40, sy + 52);
  const cols = 4, ic = 82, gx = (sw - cols * ic) / (cols + 1);
  const TINT = [[30, 96, 74], [44, 130, 100], [22, 74, 57], [60, 160, 124], [36, 110, 86]];
  for (let r = 0; r < 5; r++) for (let q = 0; q < cols; q++) {
    const ix = sx + gx + q * (ic + gx), iy = sy + 130 + r * (ic + 64);
    rr(c, ix, iy, ic, ic, 22); c.fillStyle = rgba(TINT[(r * 3 + q) % 5]); c.fill();
    c.fillStyle = rgba(SAGE, .35); rr(c, ix + 12, iy + ic + 14, ic - 24, 8, 4); c.fill();
  }
  // stuknięcie w ikonę (2. rząd, 2. kolumna)
  const tx = sx + gx + 1 * (ic + gx) + ic / 2, ty = sy + 130 + 1 * (ic + 64) + ic / 2;
  const tp = prog(t, E.tap - .05, E.tap + .35);
  if (tp > 0 && tp < 1) { c.beginPath(); c.arc(tx, ty, 20 + tp * 60, 0, TAU); c.strokeStyle = rgba(INK, .7 * (1 - tp)); c.lineWidth = 5; c.stroke(); c.beginPath(); c.arc(tx, ty, 22, 0, TAU); c.fillStyle = rgba(INK, .35 * (1 - tp)); c.fill(); }
  // ekran blokady
  const la = ease(prog(t, E.lock, E.lock + .2));
  if (la > 0) {
    c.globalAlpha = la; const z = lerp(1.04, 1, la);
    c.drawImage(LOCK, sx + sw / 2 - sw * z / 2, sy + sh / 2 - sh * z / 2, sw * z, sh * z); c.globalAlpha = 1;
  }
  // delikatny refleks szkła
  const g = c.createLinearGradient(sx, sy, sx + sw, sy + sh * .6); g.addColorStop(0, rgba(INK, .06)); g.addColorStop(.5, rgba(INK, 0)); c.fillStyle = g; c.fillRect(sx, sy, sw, sh);
  c.restore();
  rr(c, x + w / 2 - 50, y + 26, 100, 22, 11); c.fillStyle = rgba(BG0); c.fill();
}

// ════════════════ KLATKA
const SHELF = { x0: 540, x1: 1000, y: 940 }, BOOK0 = { x: 652, y: 940 - 92 * 1.05, s: 1.05 };
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  background(ctx);

  // ── 1. 19:30 – kanapa, zapisywanie przepisów; burczy w brzuchu
  if (inS(t, 'hook')) {
    ctx.save();
    camera(ctx, [470, 1250], [470, 1250], lerp(1.0, 1.04, ease(prog(t, 0, S.hook[1]))));
    nightWindow(ctx, 70, 640, 250, 380);
    floorLamp(ctx, 930, 1600, t);
    floorLine(ctx, 1600);
    const fx = 470, fy = 1600, k = 1.45;
    const pg = ease(prog(t, E.growl, E.growl + .14)), ps = ease(prog(t, E.growl + .5, E.growl + .64));
    if (t < E.growl + .5) charX(ctx, 'sitphone/neutral', 'sitphone/surprised', pg, fx, fy, k, t);
    else charX(ctx, 'sitphone/surprised', 'sitphone/sheepish', ps, fx, fy, k, t);
    const ph = hand('sitphone', 'r', fx, fy, k, t);
    for (const at of [E.save1, E.save2, E.save3]) {
      const u = prog(t, at, at + 1.1); if (u <= 0 || u >= 1) continue;
      const a = ease(prog(u, 0, .15)) * (1 - prog(u, .6, 1));
      bookmark(ctx, ph[0] + 40 + eOut(u) * 140, ph[1] - 50 - eOut(u) * 190, .9 * back(prog(u, 0, .3)), a);
    }
    growlMarks(ctx, fx, fy - 330 * k, prog(t, E.growl, E.growl + .6));
    ctx.restore();
  }

  // ── 2. 19:31 – przepis jest w rolce, a Instagram jest na klucz (prawdziwy ekran blokady)
  if (inS(t, 'lock')) {
    ctx.save();
    const u = prog(t, S.lock[0], S.lock[1]);
    ctx.save(); ctx.globalAlpha = .55; tiles(ctx, 600, 1500); ctx.restore();
    camera(ctx, [470, 1076], [470, 1076], lerp(1.0, 1.035, ease(u)), lerp(-.022, -.008, ease(u)));
    phoneBig(ctx, t);
    ctx.restore();
  }

  // ── 3. 19:32 – kod kreskowy na książce kucharskiej to klucz; ON sięga po nią… i zaczyna czytać
  if (inS(t, 'book')) {
    ctx.save();
    const fx = 400, fy = 1650, k = 1.38;
    const pz = ease(prog(t, E.take - .1, E.take + .9));
    camera(ctx, [lerp(540, 420, pz), lerp(1150, 1090, pz)], [540, lerp(1150, 1090, pz)], lerp(1.0, 1.12, pz) + .015 * prog(t, S.book[0], E.take));
    tiles(ctx, 960, 1340);
    utensilRail(ctx, 40, 280, 1000);
    shelfPlank(ctx, SHELF.x0, SHELF.x1, SHELF.y);
    jar(ctx, 790, SHELF.y, 70, 112, .6); jar(ctx, 872, SHELF.y, 58, 146, .4); plant(ctx, 950, SHELF.y);
    counterBase(ctx, 1336);
    floorLine(ctx, 1650);
    // książka: na półce → w dłoniach (zamknięta) → otwarta
    const fly = ease(prog(t, E.slide, E.take + .05));
    const bh = hand('book', 'l', fx, fy, k, t), bhr = hand('book', 'r', fx, fy, k, t), bc = [(bh[0] + bhr[0]) / 2, bh[1] - 30 * k];
    const pre = t < E.take - .02;
    if (pre) {
      const key = TL.blinks.some(b => t >= b && t < b + .13) ? 'reach/down' : 'reach/thinking';
      drawChar(ctx, key, fx, fy, k, t);
    }
    if (t < E.open) {
      const bx = lerp(BOOK0.x, bc[0], fly), by = lerp(BOOK0.y, bc[1], fly), bs = lerp(BOOK0.s, 1.25, fly);
      const bar = closedBook(ctx, bx, by, bs, lerp(0, -.04, fly));
      // podświetlenie kodu: to jest klucz
      const ga = (1 - fly) * ease(prog(t, S.book[0] + .15, S.book[0] + .5));
      if (ga > 0) {
        const pul = .55 + .3 * Math.sin((t - S.book[0]) * 6);
        rr(ctx, bar.x - 10, bar.y - 10, bar.w + 20, bar.h + 20, 12); ctx.strokeStyle = rgba(MINT, pul * ga); ctx.lineWidth = 5; ctx.stroke();
        const glo = ctx.createRadialGradient(bar.x + bar.w / 2, bar.y + bar.h / 2, 10, bar.x + bar.w / 2, bar.y + bar.h / 2, 160); glo.addColorStop(0, rgba(MINT, .2 * ga)); glo.addColorStop(1, rgba(MINT, 0));
        ctx.fillStyle = glo; ctx.fillRect(bar.x - 160, bar.y - 160, bar.w + 320, bar.h + 320);
        keyGlyph(ctx, BOOK0.x - 62, 718, 40, MINT, ga);
        spaced(ctx, 'KLUCZ', BOOK0.x + 30, 730, 4, 'JB7', 30, MINT, ga);
      }
      if (pre) handDot(ctx, hand('reach', 'r', fx, fy, k, t), k);   // dłoń przed książką
    }
    if (!pre) {
      const pt = prog(t, E.take - .02, E.take + .16);
      let key = t < E.smile ? (t < E.flip ? 'book/surprised' : 'book/neutral') : 'book/happy';
      if (pt < 1) charX(ctx, 'reach/thinking', 'book/surprised', pt, fx, fy, k, t);
      else if (t >= E.flip - .1 && t < E.flip + .06) charX(ctx, 'book/surprised', 'book/neutral', prog(t, E.flip - .1, E.flip + .06), fx, fy, k, t);
      else if (t >= E.smile && t < E.smile + .16) charX(ctx, 'book/neutral', 'book/happy', prog(t, E.smile, E.smile + .16), fx, fy, k, t);
      else drawChar(ctx, key, fx, fy, k, t);
      if (t < E.open) { const bx = lerp(BOOK0.x, bc[0], fly), by = lerp(BOOK0.y, bc[1], fly); closedBook(ctx, bx, by, lerp(BOOK0.s, 1.25, fly), lerp(0, -.04, fly)); }
      else {
        const op = ease(prog(t, E.open, E.open + .2));
        ctx.save(); ctx.globalAlpha *= op;
        openBook(ctx, bc[0], bc[1], 1.0 * k * lerp(.8, 1, op), prog(t, E.flip, E.flip + .42));
        ctx.restore();
        if (op < 1) { ctx.save(); ctx.globalAlpha *= 1 - op; closedBook(ctx, bc[0], bc[1], 1.25, -.04); ctx.restore(); }
      }
      handDot(ctx, hand('book', 'l', fx, fy, k, t), k); handDot(ctx, hand('book', 'r', fx, fy, k, t), k);
    }
    ctx.restore();
  }

  // ── 4. 20:40 – miska zupy z przepisu z książki; telefon ekranem do blatu
  if (t >= S.cook[0] && t < S.end[0] + .05) {
    ctx.save();
    ctx.globalAlpha = 1 - ease(prog(t, S.end[0] - .3, S.end[0]));
    const u = prog(t, S.cook[0], S.end[0]);
    camera(ctx, [470, 1180], [470, 1180], lerp(1.04, 1.0, ease(u)));
    tiles(ctx, 900, 1310);
    nightWindow(ctx, 760, 640, 230, 300);
    const fx = 470, fy = 1640, k = 1.4;
    const key = t < E.clink ? (blinkOn(t) ? 'hold/down' : 'hold/neutral') : 'hold/happy';
    if (t >= E.clink - .08 && t < E.clink + .1) charX(ctx, 'hold/neutral', 'hold/happy', prog(t, E.clink - .08, E.clink + .1), fx, fy, k, t);
    else drawChar(ctx, key, fx, fy, k, t);
    const hl = hand('hold', 'l', fx, fy, k, t), hr = hand('hold', 'r', fx, fy, k, t);
    bowl(ctx, (hl[0] + hr[0]) / 2, hl[1] - 2, 1.25, t);
    handDot(ctx, hl, k); handDot(ctx, hr, k);
    counterBase(ctx, 1310);
    // na blacie: telefon ekranem w dół (lewo), otwarta książka na podstawce (prawo)
    phoneFaceDown(ctx, 175, 1310, 1.35);
    ctx.save(); ctx.translate(830, 1222); ctx.rotate(-.04);
    ctx.strokeStyle = rgba(SAGE, .5); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-60, 86); ctx.lineTo(-20, -30); ctx.moveTo(60, 86); ctx.lineTo(20, -30); ctx.stroke();
    openBook(ctx, 0, 0, .78, -1);
    ctx.restore();
    ctx.restore();
  }

  // ── teksty
  if (inS(t, 'hook')) {
    label(ctx, 'WIECZÓR · 19:30', 1 - prog(t, S.hook[1] - .3, S.hook[1]));
    lines(ctx, t, S.hook[1], [['214 zapisanych', 0, INK, 392], ['przepisów.', 0, INK, 482], ['Ugotowane: zero.', 0, MINT, 590]], 84);
  }
  if (inS(t, 'lock')) {
    const [a0, a1] = S.lock; label(ctx, '19:31', prog(t, a0, a0 + .2) * (1 - prog(t, a1 - .3, a1)));
    lines(ctx, t, a1, [['Przepis? W rolce.', a0 + .03, INK, 404], ['Rolka? Na klucz.', E.lock + .22, MINT, 500]], 84);
  }
  if (inS(t, 'book')) {
    const [a0, a1] = S.book; label(ctx, '19:32', prog(t, a0, a0 + .2) * (1 - prog(t, a1 - .3, a1)));
    if (t < E.textB) lines(ctx, t, E.textB - .05, [['Klucz: kod kreskowy', a0 + .05, INK, 392], ['z książki kucharskiej.', a0 + .25, INK, 482]], 80);
    else lines(ctx, t, a1, [['Miałem ją tylko', E.textB, INK, 392], ['zeskanować.', E.textB + .2, MINT, 486]], 88);
  }
  if (inS(t, 'cook')) {
    const [a0, a1] = S.cook; label(ctx, '20:40', prog(t, a0, a0 + .2) * (1 - prog(t, a1 - .3, a1)));
    lines(ctx, t, a1, [['Ugotowane: jeden.', E.punchA, INK, 400], ['Z książki.', E.punchB, MINT, 500]], 88);
  }
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  // krótkie przyciemnienie przy cięciu między scenami (łagodne przejście)
  for (const cu of TL.cuts) { const d = Math.abs(t - cu); if (d < .1) { ctx.fillStyle = rgba(BG0, .5 * (1 - d / .1)); ctx.fillRect(0, 0, W, H); } }
  ctx.restore();
}

// ── plansza końcowa (styl v2, status: PRZED PUBLIKACJĄ) – cała widoczna w ≤ 0,6 s
function endCard(c, t) {
  const [a0] = S.end, lt = t - a0, out = prog(t, DUR - .35, DUR);
  const a = ease(prog(lt, -.15, .3)) * (1 - out);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  const L = 200, cx = CX, cy = 760, R = L / 2, arm2 = L * .3, rad = L * .15;
  c.strokeStyle = rgba(MINT); c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(cx + sx * R, cy + sy * (R - arm2)); c.lineTo(cx + sx * R, cy + sy * (R - rad)); c.quadraticCurveTo(cx + sx * R, cy + sy * R, cx + sx * (R - rad), cy + sy * R); c.lineTo(cx + sx * (R - arm2), cy + sy * R); c.stroke(); }
  keyGlyph(c, cx + 4, cy + 4, 72, MINT, 1);
  const rise = k => ease(prog(lt, -.2 + k * .08, .3 + k * .08));
  text(c, 'Key to Focus', CX, 990, 'M8', 84, INK, 1);
  text(c, 'Wkrótce w Google Play', CX, 1110, 'M8', 56, MINT, rise(0));
  text(c, 'Android 8+', CX, 1180, 'M4', 40, SAGE, rise(1));
  text(c, 'NFC albo kod kreskowy', CX, 1240, 'M4', 40, SAGE, rise(2));
  const pp = rise(3);
  rr(c, CX - 170, 1296, 340, 88, 44); c.fillStyle = rgba(MINT, .12 * pp); c.fill(); c.strokeStyle = rgba(MINT, pp); c.lineWidth = 3; c.stroke();
  text(c, 'link w bio', CX, 1353, 'M6', 40, INK, pp);
  c.restore();
}
function softGlow(c) {
  const g = glow.getContext('2d'); g.clearRect(0, 0, 270, 480); g.filter = 'blur(6px)'; g.drawImage(main, 0, 0, 270, 480); g.filter = 'none';
  c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .22; c.drawImage(glow, 0, 0, W, H); c.restore();
}

await loadCast();
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
if (args.still) {
  const dir = args.dir || './stills'; fs.mkdirSync(dir, { recursive: true });
  for (const s of String(args.still).split(',')) { frame(Math.round(parseFloat(s) * FPS)); fs.writeFileSync(path.join(dir, `f_${s}.png`), main.toBuffer('image/png')); }
  console.log('stills ok');
} else {
  const out = args.out || './video_noaudio.mp4', total = Math.round(DUR * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < total; f++) { frame(f); if (!ff.stdin.write(main.data())) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('done', out);
}
