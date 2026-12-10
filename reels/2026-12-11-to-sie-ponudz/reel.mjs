// Key to Focus – rolka „To się ponudź” (format C: ilustrowana mini-scenka, styl v2, stała obsada: DZIECKO)
// Deszczowa sobota. „– Mamo, nudzi mi się.” „– To się ponudź.” Sufit, wyścig kropel na szybie… i karton po pralce.
// Okno, dziób, silniki z kubków, kask z durszlaka → 3, 2, 1 → kosmos. „– Obiad!” „– Nie mogę. Jestem na Marsie.”
// Aplikacji w historii nie ma (dziecko nie ma telefonu) – klucz tylko na planszy końcowej i w opisie.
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
const HULL = [9, 30, 22], WOOD = [16, 50, 38], PAPER = [214, 238, 227], FAB = [13, 42, 32];
const KRAFT = [30, 84, 64], KRAFT_S = [21, 62, 47], KRAFT_T = [40, 104, 79];
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = t => 1 - Math.pow(1 - t, 3);
const back = t => { const s = 1.9; const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };   // lekkie „przeskoczenie” przy pojawianiu się rekwizytów
const TAU = Math.PI * 2;
const CX = 470;

const main = createCanvas(W, H), ctx = main.getContext('2d');
const glow = createCanvas(270, 480);
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 1211; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();
let seed = 2026; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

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
// dialog / podpisy: wspólny rozmiar dla grupy wierszy, każdy wiersz wchodzi o swojej porze
function lines(c, t, a1, rows, max = 84, opt = {}) {
  const out = opt.keep ? 0 : prog(t, a1 - .3, a1);
  let s = max; for (const [str] of rows) s = Math.min(s, fit(c, str, 'M8', max, opt.maxW || 780));
  rows.forEach(([str, at, col, y]) => {
    const p = at <= 0 ? 1 : ease(prog(t, at, at + .35));
    const a = p * (1 - out); if (a <= 0) return;
    text(c, str, CX, y + (1 - p) * 16 - out * 10, 'M8', s, col, a);
  });
}
const blinkOn = t => TL.blinks.some(b => t >= b && t < b + .13);
const inS = (t, k) => t >= S[k][0] && t < S[k][1];

// ════════════════ OBSADA: DZIECKO (wygląd wyłącznie z engine/cast/cast.mjs)
const KID = 'dziecko', C = CAST[KID];
const TILT = { stand: 0, point: .03, draw: .05, shrug: .05, sit: 0, sitreach: -.06 };
const IMG = {};
async function loadCast() {
  const want = [
    ['shrug', 'tired'], ['shrug', 'down'], ['stand', 'down'], ['shrug', 'thinking'],
    ['point', 'focused'], ['point', 'happy'], ['point', 'down'], ['point', 'surprised'],
    ['stand', 'neutral'], ['stand', 'thinking'], ['stand', 'happy'], ['stand', 'surprised'],
    ['draw', 'focused'], ['draw', 'down'], ['shrug', 'happy'],
    ['sit', 'focused'], ['sit', 'down'], ['sit', 'surprised'], ['sit', 'happy'], ['sitreach', 'happy'], ['sitreach', 'down'],
  ];
  for (const [pose, expr] of want) {
    const key = `${pose}/${expr}`;
    IMG[key] = await loadImage(Buffer.from(castSVG(KID, { pose, expr, width: 920, height: 1640, id: key.replace(/\//g, '_') })));
  }
}
const breath = t => 1 + .005 * (1 + Math.sin(t * TAU / 3.1));   // oddech: skala Y 1,00–1,01 względem stóp
function drawChar(c, key, fx, fy, k, t, a = 1, shadow = false) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(fx, fy); c.scale(1, breath(t));
  if (shadow) { c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 34; c.shadowOffsetX = 14; c.shadowOffsetY = 18; }
  c.drawImage(IMG[key], -230 * k, -800 * k, 460 * k, 820 * k); c.restore();
}
function charX(c, A, B, p, fx, fy, k, t, shadow = false) {
  if (p <= 0) return drawChar(c, A, fx, fy, k, t, 1, shadow);
  if (p >= 1) return drawChar(c, B, fx, fy, k, t, 1, shadow);
  drawChar(c, A, fx, fy, k, t, Math.min(1, 2 * (1 - p)), shadow);
  drawChar(c, B, fx, fy, k, t, Math.min(1, 2 * p), shadow);
}
const hand = (pose, side, fx, fy, k, t) => { const h = castHands(KID, pose)[side]; return [fx + h[0] * k, fy + h[1] * k * breath(t)]; };
const blink = (t, key, closed) => (blinkOn(t) ? closed : key);
// środek głowy (do kasku z durszlaka)
function headAt(pose, fx, fy, k, t) {
  const sit = pose.startsWith('sit'), hy = C.headY + (sit ? C.hipY * -0.36 : 0);
  return { x: fx, y: fy + hy * k * breath(t), r: C.headR * k, rot: TILT[pose] || 0 };
}

// ════════════════ REKWIZYTY I MIEJSCA
function floorLine(c, FLy) {
  const fg = c.createLinearGradient(0, FLy, 0, FLy + 420); fg.addColorStop(0, rgba([8, 26, 19])); fg.addColorStop(1, rgba(BG0));
  c.fillStyle = fg; c.fillRect(-300, FLy, 1700, 700);
  c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-300, FLy); c.lineTo(1400, FLy); c.stroke();
  c.strokeStyle = rgba(SAGE, .06); for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-300, FLy + i * i * 16); c.lineTo(1400, FLy + i * i * 16); c.stroke(); }
}
function rug(c, x, y, rx, ry) {
  c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = rgba([14, 46, 35]); c.fill(); c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.ellipse(x, y, rx * .78, ry * .78, 0, 0, TAU); c.strokeStyle = rgba(MINT, .16); c.lineWidth = 6; c.stroke(); c.restore();
}
// tapeta pokoju dziecka: drobne gwiazdki
function wallpaper(c, y0, y1) {
  c.save(); c.strokeStyle = rgba(SAGE, .055); c.lineWidth = 3; c.lineCap = 'round';
  for (let y = y0, r = 0; y < y1; y += 90, r++) for (let x = (r % 2) * 60 - 20; x < W + 60; x += 120) { c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.moveTo(x, y - 9); c.lineTo(x, y + 9); c.stroke(); }
  c.restore();
}
// okno z deszczem (widok z pokoju)
const RAIN = Array.from({ length: 70 }, () => [rnd(), rnd(), .5 + rnd(), rnd()]);
const GLASS = Array.from({ length: 46 }, () => [rnd(), rnd(), 2 + rnd() * 5]);
function rainWindow(c, t, x, y, w, h, curtain = true) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, rgba([22, 58, 46])); g.addColorStop(1, rgba([12, 36, 28])); c.fillStyle = g; c.fillRect(x, y, w, h);
  // dachy naprzeciwko, mokre
  c.fillStyle = rgba([9, 28, 21]); c.beginPath(); c.moveTo(x, y + h * .78); c.lineTo(x + w * .3, y + h * .64); c.lineTo(x + w * .55, y + h * .74); c.lineTo(x + w * .8, y + h * .6); c.lineTo(x + w, y + h * .7); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
  c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 1.6;
  for (const [u, v, sp, ph] of RAIN) { const yy = y + ((v + t * (1.4 + sp * .6) + ph) % 1) * (h + 60) - 30, xx = x + u * w; c.globalAlpha = .5; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 4, yy + 26 + sp * 10); c.stroke(); }
  c.globalAlpha = 1;
  for (const [u, v, r] of GLASS) { c.beginPath(); c.arc(x + u * w, y + v * h, r, 0, TAU); c.fillStyle = rgba(SAGE, .16); c.fill(); c.beginPath(); c.arc(x + u * w - r * .3, y + v * h - r * .3, r * .3, 0, TAU); c.fillStyle = rgba(INK, .35); c.fill(); }
  c.restore();
  c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 5; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .42); c.lineTo(x + w, y + h * .42); c.stroke();
  rr(c, x - 18, y + h, w + 36, 18, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  if (curtain) {
    c.beginPath(); c.moveTo(x + w + 6, y - 30); c.quadraticCurveTo(x + w + 40, y + h * .5, x + w + 14, y + h + 40); c.lineTo(x + w + 64, y + h + 40); c.quadraticCurveTo(x + w + 84, y + h * .5, x + w + 70, y - 30); c.closePath();
    c.fillStyle = rgba([18, 58, 45]); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.beginPath(); c.moveTo(x - 40, y - 34); c.lineTo(x + w + 90, y - 34); c.stroke();
  }
  c.restore();
}
// rysunki dziecka przyklejone taśmą
function kidDrawing(c, x, y, w, h, rot, kind) {
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = rgba(PAPER, .82); c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = rgba(MINT, .35); c.fillRect(-14, -h / 2 - 8, 28, 14);
  c.strokeStyle = rgba(BG1, .8); c.lineWidth = 4;
  if (kind === 0) { c.beginPath(); c.arc(-w * .18, -h * .12, h * .16, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(-w * .18 + Math.cos(a) * h * .22, -h * .12 + Math.sin(a) * h * .22); c.lineTo(-w * .18 + Math.cos(a) * h * .3, -h * .12 + Math.sin(a) * h * .3); c.stroke(); } c.beginPath(); c.moveTo(-w * .4, h * .32); c.quadraticCurveTo(0, h * .18, w * .4, h * .3); c.stroke(); }
  else { c.beginPath(); c.moveTo(-w * .26, h * .34); c.lineTo(-w * .26, -h * .02); c.lineTo(0, -h * .28); c.lineTo(w * .26, -h * .02); c.lineTo(w * .26, h * .34); c.closePath(); c.stroke(); c.strokeRect(-w * .06, h * .12, w * .12, h * .22); }
  c.restore();
}
// półka z zabawkami
function shelf(c, x, y, w) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  rr(c, x, y, w, 18, 4); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  for (const [bx, s, ch] of [[x + 30, 52, 'A'], [x + 90, 46, 'B'], [x + 58, 44, 'C']]) { const by = ch === 'C' ? y - 52 - 44 : y - s; rr(c, bx, by, s, s, 6); c.fillStyle = rgba(ch === 'B' ? [26, 84, 64] : [18, 60, 46]); c.fill(); c.strokeStyle = rgba(SAGE, .65); c.lineWidth = 2.5; c.stroke(); text(c, ch, bx + s / 2, by + s * .7, 'JB7', s * .5, MINT, .7); }
  // robot
  const rx = x + w - 120; rr(c, rx, y - 70, 54, 70, 8); c.fillStyle = rgba([16, 54, 41]); c.fill(); c.strokeStyle = rgba(SAGE, .65); c.lineWidth = 2.5; c.stroke();
  rr(c, rx + 6, y - 116, 42, 40, 8); c.fill(); c.stroke(); c.fillStyle = rgba(MINT, .7); c.beginPath(); c.arc(rx + 18, y - 98, 4, 0, TAU); c.arc(rx + 36, y - 98, 4, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(rx + 27, y - 116); c.lineTo(rx + 27, y - 132); c.strokeStyle = rgba(SAGE, .65); c.stroke(); c.beginPath(); c.arc(rx + 27, y - 136, 5, 0, TAU); c.fillStyle = rgba(MINT, .8); c.fill();
  // książki
  for (let i = 0; i < 3; i++) { rr(c, x + w - 54 + i * 16, y - 84 + i * 4, 14, 84 - i * 4, 3); c.fillStyle = rgba([[20, 66, 50], [26, 84, 64], [14, 48, 37]][i]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2; c.stroke(); }
  c.restore();
}
// smuga światła z drzwi poza kadrem (po prawej)
function doorLight(c, a, FLy) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const g = c.createLinearGradient(1080, 0, 620, 0); g.addColorStop(0, rgba(PAPER, .16)); g.addColorStop(1, rgba(PAPER, 0));
  c.fillStyle = g; c.beginPath(); c.moveTo(1080, FLy + 4); c.lineTo(860, FLy + 4); c.lineTo(560, H); c.lineTo(1080, H); c.closePath(); c.fill();
  c.restore();
}

// karton po pralce → rakieta. (x, y) = lewy górny róg ściany przedniej
function cardboard(c, x, y, w, h, o = {}) {
  const d = w * .1, lw = Math.max(2.5, w * .007);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // silniki z kubków (z tyłu, po lewej)
  const cups = o.cups || 0;
  if (cups > 0) for (const [cy, k] of [[y + h * .3, 1], [y + h * .68, 1]]) {
    const s = back(cups) * k, L = w * .17 * s, r0 = h * .09 * s, r1 = h * .13 * s;
    c.beginPath(); c.moveTo(x + 4, cy - r0); c.lineTo(x - L, cy - r1); c.lineTo(x - L, cy + r1); c.lineTo(x + 4, cy + r0); c.closePath();
    c.fillStyle = rgba(PAPER, .9); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = lw; c.stroke();
    c.beginPath(); c.ellipse(x - L, cy, r1 * .32, r1, 0, 0, TAU); c.fillStyle = rgba([150, 190, 175]); c.fill(); c.stroke();
    c.strokeStyle = rgba(MINT, .55); c.lineWidth = lw * .8; c.beginPath(); c.moveTo(x - L * .35, cy - r0 * 1.2); c.lineTo(x - L * .35, cy + r0 * 1.2); c.stroke();
  }
  // dziób z papieru (po prawej, przy ścianie bocznej)
  const cone = o.cone || 0;
  if (cone > 0) {
    const s = back(cone), bx = x + w + d * .5, top = y + h * .1 - d * .5, bot = y + h * .86 - d * .5, mid = (top + bot) / 2, L = w * .3 * s;
    c.beginPath(); c.moveTo(bx, lerp(mid, top, s)); c.quadraticCurveTo(bx + L * .55, lerp(mid, top, s) + h * .06, bx + L, mid); c.quadraticCurveTo(bx + L * .55, lerp(mid, bot, s) - h * .06, bx, lerp(mid, bot, s)); c.closePath();
    c.fillStyle = rgba(PAPER, .92); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = lw; c.stroke();
    c.strokeStyle = rgba(BG1, .35); c.lineWidth = lw * .8; c.beginPath(); c.moveTo(bx + L * .3, mid - h * .2 * s); c.quadraticCurveTo(bx + L * .5, mid, bx + L * .3, mid + h * .2 * s); c.stroke();
    c.fillStyle = rgba(MINT, .4); c.fillRect(bx - 10, mid - h * .3 * s, 26, 16); c.fillRect(bx - 10, mid + h * .26 * s, 26, 16);
  }
  // ściana górna i boczna (perspektywa)
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - d); c.lineTo(x + w + d, y - d); c.lineTo(x + w, y); c.closePath(); c.fillStyle = rgba(KRAFT_T); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = lw; c.stroke();
  c.fillStyle = rgba(MINT, .14); c.beginPath(); c.moveTo(x + w * .45, y); c.lineTo(x + w * .45 + d, y - d); c.lineTo(x + w * .55 + d, y - d); c.lineTo(x + w * .55, y); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + d, y - d); c.lineTo(x + w + d, y + h - d); c.lineTo(x + w, y + h); c.closePath(); c.fillStyle = rgba(KRAFT_S); c.fill(); c.stroke();
  // ściana przednia
  rr(c, x, y, w, h, 3); c.fillStyle = rgba(KRAFT); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = lw; c.stroke();
  c.fillStyle = rgba(MINT, .1); c.fillRect(x + w * .45, y, w * .1, h * .28);
  // nadruk: GÓRA + strzałki, kieliszek „ostrożnie”
  c.save(); c.globalAlpha *= .55 * (1 - (o.print0 || 0));
  const ax = x + w * .5, ay = y + h * .14;
  c.strokeStyle = rgba(BG1); c.lineWidth = lw * 1.4;
  for (const dx of [0, w * .05]) { c.beginPath(); c.moveTo(ax + dx, ay + h * .14); c.lineTo(ax + dx, ay); c.moveTo(ax + dx - w * .016, ay + h * .03); c.lineTo(ax + dx, ay); c.lineTo(ax + dx + w * .016, ay + h * .03); c.stroke(); }
  text(c, 'GÓRA', ax + w * .1, ay + h * .1, 'JB7', Math.round(w * .055), BG1, 1, 'left');
  const gx = x + w * .88, gy = y + h * .2; c.beginPath(); c.moveTo(gx - w * .03, gy - h * .05); c.lineTo(gx + w * .03, gy - h * .05); c.quadraticCurveTo(gx + w * .03, gy + h * .03, gx, gy + h * .035); c.quadraticCurveTo(gx - w * .03, gy + h * .03, gx - w * .03, gy - h * .05); c.moveTo(gx, gy + h * .035); c.lineTo(gx, gy + h * .1); c.moveTo(gx - w * .02, gy + h * .1); c.lineTo(gx + w * .02, gy + h * .1); c.stroke();
  c.restore();
  // okno (rysowane flamastrem)
  const pp = o.porthole || 0;
  if (pp > 0) {
    const px = x + w * .183, py = y + h * .33, pr = h * .16;
    if (pp >= 1) { c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fillStyle = rgba(MINT, .16 + (o.lit || 0) * .3); c.fill(); }
    c.beginPath(); c.arc(px, py, pr, -Math.PI / 2, -Math.PI / 2 - pp * TAU, true); c.strokeStyle = rgba(BG0, .9); c.lineWidth = lw * 2.4; c.stroke();
    if (pp >= 1) { c.beginPath(); c.arc(px, py, pr * .72, Math.PI * 1.15, Math.PI * 1.45); c.strokeStyle = rgba(INK, .55); c.lineWidth = lw * 1.4; c.stroke(); }
    // nity
    if (pp >= 1) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.arc(px + Math.cos(a) * pr * 1.22, py + Math.sin(a) * pr * 1.22, lw * .9, 0, TAU); c.fillStyle = rgba(BG0, .8); c.fill(); }
  }
  // duch pomysłu: przerywany kontur rakiety
  const ga = o.ghost || 0;
  if (ga > 0) {
    c.save(); c.globalAlpha *= ga; c.setLineDash([16, 12]); c.lineDashOffset = -(o.t || 0) * 40; c.strokeStyle = rgba(MINT, .95); c.lineWidth = lw * 1.6;
    const bx = x + w + d * .5, top = y + h * .1 - d * .5, bot = y + h * .86 - d * .5, mid = (top + bot) / 2;
    c.beginPath(); c.moveTo(bx, top); c.quadraticCurveTo(bx + w * .16, top + h * .06, bx + w * .3, mid); c.quadraticCurveTo(bx + w * .16, bot - h * .06, bx, bot); c.stroke();
    c.beginPath(); c.arc(x + w * .183, y + h * .33, h * .16, 0, TAU); c.stroke();
    for (const cy of [y + h * .3, y + h * .68]) { c.beginPath(); c.moveTo(x, cy - h * .09); c.lineTo(x - w * .17, cy - h * .13); c.lineTo(x - w * .17, cy + h * .13); c.lineTo(x, cy + h * .09); c.stroke(); }
    for (const cy of [y + h * .3, y + h * .68]) { c.beginPath(); c.moveTo(x - w * .2, cy); c.lineTo(x - w * .34, cy - h * .05); c.moveTo(x - w * .2, cy); c.lineTo(x - w * .38, cy + h * .02); c.stroke(); }
    c.restore();
  }
  c.restore();
}
// flamaster w dłoni
function marker(c, hx, hy, rot, k) {
  c.save(); c.translate(hx, hy); c.rotate(rot); c.lineCap = 'round';
  rr(c, -10 * k, -9 * k, 62 * k, 18 * k, 6 * k); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 2.5; c.stroke();
  rr(c, 44 * k, -7 * k, 16 * k, 14 * k, 4 * k); c.fillStyle = rgba(MINT, .8); c.fill();
  c.beginPath(); c.moveTo(60 * k, -4 * k); c.lineTo(72 * k, 0); c.lineTo(60 * k, 4 * k); c.closePath(); c.fillStyle = rgba(BG0); c.fill();
  c.restore();
}
// kask z durszlaka (na głowie: środek głowy hx, hy, promień r, obrót głowy rot)
function colander(c, H, wob = 0) {
  const r = H.r;
  c.save(); c.translate(H.x, H.y); c.rotate(H.rot + wob); c.lineJoin = 'round';
  c.beginPath(); c.ellipse(0, -r * .3, r * 1.06, r * .98, 0, Math.PI, TAU); c.closePath();
  const g = c.createLinearGradient(-r, -r * 1.3, r, -r * .3); g.addColorStop(0, rgba([110, 180, 155])); g.addColorStop(1, rgba([46, 112, 88]));
  c.fillStyle = g; c.fill(); c.strokeStyle = rgba(SAGE, .95); c.lineWidth = r * .035; c.stroke();
  // dziurki
  c.fillStyle = rgba(BG0, .7);
  for (let row = 0; row < 3; row++) { const yy = -r * (.5 + row * .24), half = Math.sqrt(Math.max(0, 1 - Math.pow((yy + r * .3) / (r * .98), 2))) * r * 1.0; const nH = 6 - row * 2; for (let i = 0; i < nH; i++) { const xx = lerp(-half * .78, half * .78, nH === 1 ? .5 : i / (nH - 1)); c.beginPath(); c.arc(xx, yy, r * .045, 0, TAU); c.fill(); } }
  c.beginPath(); c.arc(-r * .38, -r * .95, r * .12, Math.PI * 1.1, Math.PI * 1.6); c.strokeStyle = rgba(INK, .6); c.lineWidth = r * .04; c.lineCap = 'round'; c.stroke();
  // rant i uchwyty
  rr(c, -r * 1.14, -r * .36, r * 2.28, r * .14, r * .06); c.fillStyle = rgba([70, 140, 115]); c.fill(); c.strokeStyle = rgba(SAGE, .95); c.lineWidth = r * .03; c.stroke();
  for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * r * 1.22, -r * .29, r * .12, r * .07, 0, 0, TAU); c.strokeStyle = rgba(SAGE, .95); c.lineWidth = r * .045; c.stroke(); }
  c.restore();
}

// ── widok z góry: kid leży na dywanie, zabawki dookoła
function floorTop(c, t) {
  c.fillStyle = rgba([10, 32, 24]); c.fillRect(-200, -200, W + 400, H + 400);
  c.strokeStyle = rgba(SAGE, .1); c.lineWidth = 3;
  for (let y = -200, i = 0; y < H + 200; y += 118, i++) { c.beginPath(); c.moveTo(-200, y); c.lineTo(W + 200, y); c.stroke(); for (let x = ((i * 377) % 520) - 200; x < W + 200; x += 520) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 118); c.stroke(); } }
  c.save(); c.beginPath(); c.arc(470, 1160, 470, 0, TAU); c.fillStyle = rgba([15, 50, 38]); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 4; c.stroke();
  for (const rr0 of [400, 320]) { c.beginPath(); c.arc(470, 1160, rr0, 0, TAU); c.strokeStyle = rgba(MINT, .1); c.lineWidth = 10; c.stroke(); }
  c.restore();
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // klocki
  for (const [bx, by, s, r, ch] of [[150, 760, 66, .3, 'A'], [212, 840, 58, -.2, 'B'], [820, 1380, 62, .5, 'C']]) { c.save(); c.translate(bx, by); c.rotate(r); rr(c, -s / 2, -s / 2, s, s, 7); c.fillStyle = rgba([20, 66, 50]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke(); text(c, ch, 0, s * .2, 'JB7', s * .5, MINT, .7); c.restore(); }
  // autko
  c.save(); c.translate(850, 860); c.rotate(-.5); rr(c, -60, -30, 120, 60, 16); c.fillStyle = rgba([24, 78, 60]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke(); rr(c, -24, -22, 50, 44, 8); c.fillStyle = rgba([12, 40, 30]); c.fill(); for (const [wx, wy] of [[-38, -34], [38, -34], [-38, 34], [38, 34]]) { rr(c, wx - 14, wy - 7, 28, 14, 5); c.fillStyle = rgba(BG0); c.fill(); } c.restore();
  // skarpetka i książka
  c.save(); c.translate(160, 1420); c.rotate(.6); c.beginPath(); c.moveTo(-20, -60); c.lineTo(20, -60); c.lineTo(22, 10); c.quadraticCurveTo(24, 40, 60, 40); c.quadraticCurveTo(70, 62, 40, 66); c.lineTo(0, 64); c.quadraticCurveTo(-22, 60, -20, 30); c.closePath(); c.fillStyle = rgba([26, 84, 64]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke(); c.strokeStyle = rgba(MINT, .35); c.beginPath(); c.moveTo(-18, -44); c.lineTo(20, -44); c.moveTo(-18, -30); c.lineTo(20, -30); c.stroke(); c.restore();
  c.save(); c.translate(800, 1640); c.rotate(-.25); rr(c, -90, -60, 180, 120, 6); c.fillStyle = rgba([18, 58, 45]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(0, -60); c.lineTo(0, 60); c.stroke(); c.restore();
  c.restore();
}

// ── okno od zewnątrz: deszcz, dziecko za szybą, wyścig kropel
const WIN = { x: 110, y: 560, w: 860, h: 790 };
const DROPS = Array.from({ length: 90 }, () => [rnd(), rnd(), 3 + rnd() * 7]);
const STREAKS = Array.from({ length: 90 }, () => [rnd(), rnd(), rnd()]);
function windowOutBack(c, t) {
  c.fillStyle = rgba([7, 23, 17]); c.fillRect(-100, -100, W + 200, H + 200);
  c.strokeStyle = rgba(SAGE, .05); c.lineWidth = 2;
  for (let y = 0, r = 0; y < H; y += 44, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (r % 2) * 60; x < W; x += 120) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 44); c.stroke(); } }
  c.save(); rr(c, WIN.x, WIN.y, WIN.w, WIN.h, 6); c.clip();
  c.fillStyle = rgba([16, 48, 37]); c.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  const g = c.createRadialGradient(760, 760, 20, 760, 760, 520); g.addColorStop(0, rgba(MINT, .16)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  // w głębi: półka z zabawkami, rysunek
  shelf(c, 650, 760, 300); kidDrawing(c, 180, 620, 130, 100, -.06, 0);
  c.restore();
}
function windowOutFront(c, t) {
  c.save(); rr(c, WIN.x, WIN.y, WIN.w, WIN.h, 6); c.clip();
  c.fillStyle = rgba([20, 60, 47], .22); c.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  c.fillStyle = rgba(INK, .035); c.beginPath(); c.moveTo(WIN.x + 120, WIN.y); c.lineTo(WIN.x + 300, WIN.y); c.lineTo(WIN.x + 40, WIN.y + WIN.h); c.lineTo(WIN.x - 140, WIN.y + WIN.h); c.fill();
  c.beginPath(); c.moveTo(WIN.x + 560, WIN.y); c.lineTo(WIN.x + 620, WIN.y); c.lineTo(WIN.x + 360, WIN.y + WIN.h); c.lineTo(WIN.x + 300, WIN.y + WIN.h); c.fill();
  for (const [u, v, r] of DROPS) { const x = WIN.x + u * WIN.w, y = WIN.y + v * WIN.h; c.beginPath(); c.ellipse(x, y, r * .85, r, 0, 0, TAU); c.fillStyle = rgba(SAGE, .14); c.fill(); c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .32, 0, TAU); c.fillStyle = rgba(INK, .45); c.fill(); }
  // wyścig dwóch kropel
  const u = prog(t, E.race, E.dropWin), u2 = prog(t, E.race, E.race + 1.3);
  const yA = 660 + 675 * Math.pow(u, 2.2), yB = 660 + 540 * (1 - Math.pow(1 - u2, 2));
  for (const [x, y, mine] of [[642, yA, 1], [262, yB, 0]]) {
    c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 640); c.lineTo(x + (mine ? 3 : -2), y - 10); c.stroke();
    c.beginPath(); c.moveTo(x, y - 26); c.quadraticCurveTo(x + 18, y + 2, x, y + 16); c.quadraticCurveTo(x - 18, y + 2, x, y - 26); c.fillStyle = rgba(mine ? MINT : SAGE, mine ? .5 : .32); c.fill(); c.strokeStyle = rgba(INK, .6); c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(x - 5, y - 2, 4, 0, TAU); c.fillStyle = rgba(INK, .8); c.fill();
  }
  c.restore();
  // rama, krzyż, parapet z kamienia
  c.save(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 14; rr(c, WIN.x, WIN.y, WIN.w, WIN.h, 6); c.stroke();
  c.lineWidth = 9; c.beginPath(); c.moveTo(WIN.x + WIN.w / 2 + 230, WIN.y); c.lineTo(WIN.x + WIN.w / 2 + 230, WIN.y + WIN.h); c.stroke();
  c.fillStyle = rgba([12, 38, 29]); c.fillRect(WIN.x - 40, WIN.y + WIN.h, WIN.w + 80, 44); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.strokeRect(WIN.x - 40, WIN.y + WIN.h, WIN.w + 80, 44);
  c.fillStyle = rgba([7, 23, 17]); c.fillRect(-100, WIN.y + WIN.h + 44, W + 200, H);
  // linia mety: błysk, gdy „moja” kropla dobiega do parapetu
  const win = prog(t, E.dropWin, E.dropWin + .5);
  if (win > 0 && win < 1) { c.strokeStyle = rgba(MINT, .7 * (1 - win)); c.lineWidth = 3; c.beginPath(); c.ellipse(642, WIN.y + WIN.h - 6, 30 + win * 70, 8 + win * 16, 0, 0, TAU); c.stroke(); }
  c.restore();
  // deszcz przed oknem (jesteśmy na zewnątrz)
  c.save(); c.strokeStyle = rgba(SAGE, .28); c.lineWidth = 2; c.lineCap = 'round';
  for (const [u0, v, s] of STREAKS) { const y = ((v + t * (1.6 + s * .8)) % 1) * (H + 200) - 100, x = u0 * (W + 200) - 100 + y * .08; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 40 + s * 30); c.stroke(); }
  c.restore();
}

// ── pokój dziecka (szeroko: hak; bliżej: karton)
function roomWide(c, t, light = 0) {
  wallpaper(c, 560, 1480);
  rainWindow(c, t, 70, 640, 260, 370);
  kidDrawing(c, 650, 640, 130, 100, .05, 0); kidDrawing(c, 800, 680, 110, 110, -.07, 1);
  shelf(c, 760, 960, 300);
  floorLine(c, 1480); rug(c, 470, 1560, 470, 54);
  cardboard(c, 790, 1170, 410, 310, {});
  doorLight(c, light, 1480);
}
function roomBox(c, t, o) {
  wallpaper(c, 560, 1480);
  rainWindow(c, t, -150, 620, 290, 380, false);
  kidDrawing(c, 300, 640, 120, 92, -.05, 1);
  shelf(c, 640, 830, 340);
  floorLine(c, 1480); rug(c, 520, 1560, 520, 54);
  cardboard(c, BOX.x, BOX.y, BOX.w, BOX.h, o);
}
const BOX = { x: 520, y: 1170, w: 410, h: 310 };

// ── kosmos: gwiazdy w paralaksie, mgławica, planeta
const STARS = Array.from({ length: 170 }, () => [rnd() * (W + 200), rnd() * H, .4 + rnd() * 1.6, rnd() * TAU]);
function space(c, t, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba([3, 12, 9])); g.addColorStop(1, rgba([8, 30, 22])); c.fillStyle = g; c.fillRect(-100, -100, W + 200, H + 200);
  for (const [x, y, r, rx] of [[260, 900, 520, 1], [880, 1500, 600, 1]]) { const ng = c.createRadialGradient(x, y, 10, x, y, r); ng.addColorStop(0, rgba(MINT, .07)); ng.addColorStop(1, rgba(MINT, 0)); c.fillStyle = ng; c.fillRect(x - r, y - r, r * 2, r * 2); void rx; }
  const tt = Math.max(0, t - E.liftoff);
  for (const [x0, y, s, ph] of STARS) {
    const x = ((x0 - tt * 22 * s) % (W + 200) + W + 200) % (W + 200) - 100, tw = .55 + .45 * Math.sin(t * 2.4 + ph);
    c.beginPath(); c.arc(x, y, s * 1.6, 0, TAU); c.fillStyle = rgba(s > 1.6 ? MINT : INK, .35 + .5 * tw * Math.min(1, s)); c.fill();
  }
  // planeta po prawej
  const px = 900 - tt * 6, py = 760, pr = 132;
  const pg = c.createRadialGradient(px - 40, py - 46, 10, px, py, pr); pg.addColorStop(0, rgba([110, 190, 160])); pg.addColorStop(1, rgba([26, 80, 62]));
  c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fillStyle = pg; c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  c.save(); c.beginPath(); c.arc(px, py, pr, 0, TAU); c.clip();
  for (const [cx, cy, cr] of [[-40, -20, 22], [30, 40, 16], [50, -50, 12], [-20, 60, 10]]) { c.beginPath(); c.ellipse(px + cx, py + cy, cr, cr * .8, 0, 0, TAU); c.fillStyle = rgba([20, 66, 50], .55); c.fill(); }
  c.beginPath(); c.arc(px + pr * .5, py + pr * .3, pr * 1.05, 0, TAU); c.fillStyle = rgba(BG0, .45); c.fill();
  c.restore();
  const hg = c.createRadialGradient(px, py, pr, px, py, pr * 1.5); hg.addColorStop(0, rgba(MINT, .14)); hg.addColorStop(1, rgba(MINT, 0)); c.fillStyle = hg; c.fillRect(px - pr * 1.6, py - pr * 1.6, pr * 3.2, pr * 3.2);
  // mały księżyc
  c.beginPath(); c.arc(170 - tt * 3, 1560, 30, 0, TAU); c.fillStyle = rgba([60, 120, 98]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2; c.stroke();
  c.restore();
}
// wydech z kubków
function exhaust(c, t, x, y, h, w, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  for (const cy of [y + h * .3, y + h * .68]) {
    const ex = x - w * .17 * 1.0;
    const g = c.createRadialGradient(ex - 20, cy, 4, ex - 20, cy, 120); g.addColorStop(0, rgba(MINT, .45)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(ex - 160, cy - 120, 200, 240);
    for (let i = 0; i < 9; i++) { const ph = (t * 1.6 + i / 9 + (cy > y + h * .5 ? .37 : 0)) % 1; const px = ex - 14 - ph * 260, py = cy + Math.sin(i * 2.3 + t * 3) * 14 * ph; c.beginPath(); c.arc(px, py, 7 + ph * 26, 0, TAU); c.fillStyle = rgba(ph < .25 ? MINT : SAGE, .5 * (1 - ph)); c.fill(); }
  }
  c.restore();
}

// ════════════════ KLATKA
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  background(ctx);
  const worldA = 1 - ease(prog(t, S.end[0] - .3, S.end[0] - .02));

  // ── 1. sobota 15:00 – „Mamo, nudzi mi się.” „To się ponudź.”
  if (inS(t, 'hook')) {
    ctx.save();
    camera(ctx, [520, 1100], [540, 1100], lerp(1.0, 1.035, ease(prog(t, 0, S.hook[1]))));
    roomWide(ctx, t, ease(prog(t, E.reply - .25, E.reply + .1)) * (1 - prog(t, E.reply + .9, E.reply + 1.4)));
    const fx = 440, fy = 1480, k = 1.55;
    const p = ease(prog(t, E.slump, E.slump + .22));
    charX(ctx, blink(t, 'shrug/tired', 'shrug/down'), blink(t, 'stand/down', 'stand/down'), p, fx, fy, k, t);
    ctx.restore();
  }

  // ── 2. 15:03 – z góry: leży na dywanie, liczy pęknięcia na suficie
  if (inS(t, 'floor')) {
    ctx.save();
    const u = prog(t, S.floor[0], S.floor[1]);
    camera(ctx, [470, 1150], [540, 1140], lerp(1.04, 1.0, ease(u)), lerp(-.02, .015, u));
    floorTop(ctx, t);
    drawChar(ctx, blink(t, 'shrug/thinking', 'shrug/down'), 470, 1530, 1.55, t, 1, true);
    ctx.restore();
  }

  // ── 3. 15:08 – od zewnątrz: wyścig kropel na szybie
  if (inS(t, 'window')) {
    ctx.save();
    camera(ctx, [540, 960], [540, 960], lerp(1.0, 1.04, ease(prog(t, S.window[0], S.window[1]))));
    windowOutBack(ctx, t);
    ctx.save(); rr(ctx, WIN.x, WIN.y, WIN.w, WIN.h, 6); ctx.clip();
    const won = ease(prog(t, E.dropWin + .02, E.dropWin + .2));
    charX(ctx, blink(t, 'point/focused', 'point/down'), 'point/happy', won, 470, 1640, 1.9, t);
    ctx.restore();
    windowOutFront(ctx, t);
    ctx.restore();
  }

  // ── 4–7. 15:14–15:42 – karton po pralce: pomysł, okno, dziób i silniki, kask
  if (t >= S.discover[0] && t < S.b3[1]) {
    ctx.save();
    const sc = inS(t, 'discover') ? 'discover' : inS(t, 'b1') ? 'b1' : inS(t, 'b2') ? 'b2' : 'b3';
    const [a0, a1] = S[sc], u = prog(t, a0, a1);
    const cams = { discover: [[560, 1180], 1.0, 1.04], b1: [[600, 1210], 1.04, 1.07], b2: [[555, 1190], 1.0, 1.035], b3: [[520, 1150], 1.06, 1.03] };
    const [P, s0, s1] = cams[sc];
    camera(ctx, P, [540, 1180], lerp(s0, s1, ease(u)));
    const ghost = sc === 'discover' ? ease(prog(t, E.idea + .05, E.idea + .35)) * (1 - prog(t, S.discover[1] - .45, S.discover[1] - .1)) : 0;
    const porth = sc === 'b1' ? prog(t, E.drawA, E.drawB) : sc === 'discover' ? 0 : 1;
    const cone = sc === 'b2' ? prog(t, E.cone, E.cone + .28) : sc === 'b3' ? 1 : 0;
    const cups = sc === 'b2' ? prog(t, E.cups, E.cups + .28) : sc === 'b3' ? 1 : 0;
    roomBox(ctx, t, { porthole: porth, cone, cups, ghost, t });
    const fx = 340, fy = 1480, k = 1.55;
    if (sc === 'discover') {
      const p1 = ease(prog(t, E.notice, E.notice + .2)), p2 = ease(prog(t, E.idea, E.idea + .16));
      if (t < E.idea) charX(ctx, blink(t, 'stand/neutral', 'stand/down'), 'stand/thinking', p1, fx, fy, k, t);
      else charX(ctx, 'stand/thinking', blink(t, 'point/surprised', 'point/down'), p2, fx, fy, k, t);
      // błysk pomysłu
      const sp = prog(t, E.idea, E.idea + .5);
      if (sp > 0 && sp < 1) { const hh = headAt('point', fx, fy, k, t); ctx.strokeStyle = rgba(MINT, .8 * (1 - sp)); ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .42; ctx.beginPath(); ctx.moveTo(hh.x + Math.cos(a) * hh.r * (1.75 + sp * .3), hh.y - hh.r * .35 + Math.sin(a) * hh.r * (1.75 + sp * .3)); ctx.lineTo(hh.x + Math.cos(a) * hh.r * (2.0 + sp * .4), hh.y - hh.r * .35 + Math.sin(a) * hh.r * (2.0 + sp * .4)); ctx.stroke(); } }
    } else if (sc === 'b1') {
      drawChar(ctx, blink(t, 'draw/focused', 'draw/down'), fx, fy, k, t);
      const h = hand('draw', 'r', fx, fy, k, t), wob = Math.sin(t * 18) * .06 * (t > E.drawA && t < E.drawB ? 1 : 0);
      marker(ctx, h[0] - 6, h[1] + 2, -.05 + wob, 1.1);
      // dłoń na flamastrze (kciuk z przodu)
      ctx.beginPath(); ctx.arc(h[0] + 4, h[1] + 4, 15, 0, TAU); ctx.fillStyle = rgba(SAGE); ctx.fill(); ctx.strokeStyle = rgba(SAGE, .9); ctx.lineWidth = 2.5; ctx.stroke();
    } else if (sc === 'b2') {
      const p = ease(prog(t, E.cone - .3, E.cone));
      charX(ctx, 'stand/happy', blink(t, 'shrug/happy', 'shrug/down'), p, fx, fy, k, t);
      for (const [at, x, y] of [[E.cone + .2, BOX.x + BOX.w + 120, BOX.y + 40], [E.cups + .2, BOX.x - 90, BOX.y + 40]]) { const d = prog(t, at, at + .5); if (d > 0 && d < 1) { ctx.strokeStyle = rgba(MINT, .7 * (1 - d)); ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (18 + d * 30), y + Math.sin(a) * (18 + d * 30)); ctx.lineTo(x + Math.cos(a) * (34 + d * 40), y + Math.sin(a) * (34 + d * 40)); ctx.stroke(); } } }
    } else {
      const land = prog(t, E.helmetDrop, E.helmet), sur = t >= E.helmet && t < E.helmet + .35;
      drawChar(ctx, sur ? 'stand/surprised' : blink(t, 'stand/happy', 'stand/down'), fx, fy, k, t);
      const H0 = headAt('stand', fx, fy, k, t);
      if (t >= E.helmetDrop) {
        const d = t - E.helmet, wob = d > 0 ? .16 * Math.exp(-d * 4) * Math.sin(d * 16) : 0;
        colander(ctx, { ...H0, y: H0.y - (1 - ease(land)) * 520 * (t < E.helmet ? 1 : 0) }, wob);
      }
    }
    ctx.restore();
  }

  // ── 8–9. 15:47 – start z pokoju w kosmos; „Obiad!” – „Nie mogę. Jestem na Marsie.”
  if (t >= S.launch[0] && t < S.end[0] + .1) {
    ctx.save(); ctx.globalAlpha = worldA;
    const u = prog(t, S.launch[0], S.end[0]);
    camera(ctx, [470, 1150], [470, 1150], lerp(1.0, 1.05, ease(u)));
    const sp = ease(prog(t, E.liftoff - .05, E.liftoff + .55));
    if (sp < 1) { ctx.save(); ctx.globalAlpha *= 1 - sp; wallpaper(ctx, 560, 1700); rainWindow(ctx, t, -120, 620, 300, 390, false); shelf(ctx, 690, 820, 330); floorLine(ctx, 1660); rug(ctx, 470, 1740, 520, 50); ctx.restore(); }
    space(ctx, t, sp);
    const lift = ease(prog(t, E.liftoff, E.liftoff + .7)) * 46 + (t > E.liftoff ? Math.sin((t - E.liftoff) * 2.2) * 9 * prog(t, E.liftoff + .3, E.liftoff + 1) : 0);
    const shake = t > E.count1 && t < E.liftoff + .15 ? Math.sin(t * 70) * 1.6 * prog(t, E.count1, E.liftoff) : 0;   // drobne drżenie przed startem (ledwie widoczne)
    const s = 1.12, bw = BOX.w * s, bh = BOX.h * s * 1.12, bx = 470 - bw / 2 - 20 + shake, by = 1290 - lift;
    const fx = 470 + shake, fy = 1440 - lift, k = 1.7;
    exhaust(ctx, t, bx, by, bh, bw, ease(prog(t, E.liftoff - .1, E.liftoff + .3)));
    doorLight(ctx, ease(prog(t, E.dinner - .1, E.dinner + .3)) * .9, 1300);
    cardboard(ctx, bx, by, bw, bh, { porthole: 1, cone: 1, cups: 1, lit: sp });
    let key;
    if (t < E.liftoff) key = blink(t, 'sit/focused', 'sit/down');
    else if (t < E.turn) key = blink(t, 'sitreach/happy', 'sitreach/down');
    else if (t < E.answer) key = 'sit/surprised';
    else key = blink(t, 'sit/happy', 'sit/down');
    let pose = key.split('/')[0];
    const pT = t >= E.liftoff && t < E.liftoff + .16 ? prog(t, E.liftoff, E.liftoff + .16) : t >= E.turn && t < E.turn + .16 ? prog(t, E.turn, E.turn + .16) : t >= E.answer && t < E.answer + .16 ? prog(t, E.answer, E.answer + .16) : 1;
    if (pT < 1) {
      const prev = t < E.liftoff + .2 ? 'sit/focused' : t < E.turn + .2 ? 'sitreach/happy' : 'sit/surprised';
      charX(ctx, prev, key, pT, fx, fy, k, t);
    } else drawChar(ctx, key, fx, fy, k, t);
    colander(ctx, headAt(pose, fx, fy, k, t), 0);
    ctx.restore();
  }

  // ── teksty
  if (inS(t, 'hook')) {
    const out = prog(t, S.hook[1] - .3, S.hook[1]);
    label(ctx, 'SOBOTA · 15:00', 1 - out);
    lines(ctx, t, S.hook[1], [['– Mamo,', 0, INK, 392], ['nudzi mi się.', 0, INK, 482], ['– To się ponudź.', E.reply, MINT, 590]], 84);
  }
  if (inS(t, 'floor')) {
    const [a0, a1] = S.floor; label(ctx, '15:03', prog(t, a0, a0 + .2) * (1 - prog(t, a1 - .3, a1)));
    lines(ctx, t, a1, [['Sufit ma', a0 + .05, INK, 420], ['trzy pęknięcia.', a0 + .3, MINT, 520]], 88);
  }
  if (inS(t, 'window')) {
    const [a0, a1] = S.window; label(ctx, '15:08', prog(t, a0, a0 + .2) * (1 - prog(t, a1 - .3, a1)));
    lines(ctx, t, a1, [['Wyścig kropel.', a0 + .05, INK, 372], ['Moja wygrała.', E.dropWin, MINT, 466]], 84);
  }
  if (inS(t, 'discover')) {
    const [a0, a1] = S.discover; label(ctx, '15:14', prog(t, a0, a0 + .2) * (1 - prog(t, a1 - .3, a1)));
    lines(ctx, t, a1, [['Karton po pralce.', E.notice, INK, 420]], 88);
  }
  for (const [sc, tm, word] of [['b1', '15:20', 'Okno.'], ['b2', '15:31', 'Dziób i silniki.'], ['b3', '15:42', 'Kask.']]) {
    if (!inS(t, sc)) continue;
    const [a0, a1] = S[sc]; label(ctx, tm, prog(t, a0, a0 + .15) * (1 - prog(t, a1 - .2, a1)));
    lines(ctx, t, a1, [[word, a0 + .02, sc === 'b3' ? MINT : INK, 420]], 92);
  }
  if (inS(t, 'launch')) {
    label(ctx, '15:47', prog(t, S.launch[0], S.launch[0] + .2) * (1 - prog(t, E.liftoff - .1, E.liftoff + .2)));
    for (const [at, n] of [[E.count3, '3'], [E.count2, '2'], [E.count1, '1']]) {
      const d = t - at; if (d < 0 || d > .52) continue;
      const a = ease(prog(d, 0, .12)) * (1 - prog(d, .34, .52)), sz = 168 * (1 + .12 * (1 - eOut(prog(d, 0, .3))));
      text(ctx, n, CX, 500, 'M8', Math.round(sz), n === '1' ? MINT : INK, a);
    }
  }
  if (t >= E.dinner && t < S.end[0]) {
    lines(ctx, t, S.end[0], [['– Obiad!', E.dinner, INK, 372], ['– Nie mogę.', E.answer, MINT, 470], ['Jestem na Marsie.', E.answer + .18, MINT, 560]], 82);
  }
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  // krótkie przyciemnienie przy cięciu między scenami (łagodne przejście)
  for (const cu of TL.cuts) { const d = Math.abs(t - cu); if (d < .1) { ctx.fillStyle = rgba(BG0, .5 * (1 - d / .1)); ctx.fillRect(0, 0, W, H); } }
  ctx.restore();
}

// ── plansza końcowa (styl v2) – cała widoczna w ≤ 0,6 s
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
  text(c, 'Szukam testerów', CX, 1110, 'M8', 62, MINT, rise(0));
  text(c, 'Android 8+ · bezpłatnie', CX, 1180, 'M4', 40, SAGE, rise(1));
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
