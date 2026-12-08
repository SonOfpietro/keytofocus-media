// Key to Focus – rolka „Bez powodu” (format B: jedna sytuacja, ludzki żart, styl v2, stała obsada: ONA)
// 18:00 – klucz do Instagrama zawisa na haczyku w przedpokoju. Kwiatki, naczynia, szafa… a jest dopiero 18:40.
// Więc dzwoni do mamy. Bez powodu. Mama: „Dziecko, co się stało?!” – „Nic, mamo. Tak tylko dzwonię.”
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

// ── narzędzia stylu v2 (paleta, fonty, tekst) – jak we wzorcu petla-nawyku
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241], DIM = [120, 160, 145];
const HULL = [9, 30, 22], WOOD = [16, 50, 38], PAPER = [214, 238, 227], FAB = [13, 42, 32], DEEP = [7, 24, 18];
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = t => 1 - Math.pow(1 - t, 3);
const TAU = Math.PI * 2;
const CX = 470;

const main = createCanvas(W, H), ctx = main.getContext('2d');
const glow = createCanvas(270, 480);
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 73; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();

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
function headline(c, t, a0, a1, l1, l2, opt = {}) {
  const d = opt.delay || 0;
  const inP = opt.instant ? 1 : ease(prog(t, a0 + d, a0 + d + .4)), outP = opt.keep ? 0 : prog(t, a1 - .3, a1);
  const a = inP * (1 - outP); if (a <= 0) return;
  const max = opt.size || 88;
  const s = Math.min(fit(c, l1, 'M8', max, 760), l2 ? fit(c, l2, 'M8', max, 760) : max);
  const y0 = (opt.y || 404) + (1 - inP) * 20 - outP * 14;
  text(c, l1, CX, y0, 'M8', s, opt.c1 || INK, a);
  if (!l2) return;
  const l2a = opt.l2at ?? (a0 + d + .3);
  const in2 = opt.instant ? 1 : ease(prog(t, l2a, l2a + .4));
  text(c, l2, CX, y0 + s * 1.2 + (1 - in2) * 16, 'M8', s, MINT, in2 * (1 - outP));
}
function label(c, str, a) { spaced(c, str, CX, 284, 5, 'JB5', 30, SAGE, .9 * a); }
function camera(c, P, Q, s) { c.translate(Q[0], Q[1]); c.scale(s, s); c.translate(-P[0], -P[1]); }
function background(c, warm = 0) {
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(540, 1040, 60, 540, 1040, 1150); g.addColorStop(0, rgba(BG1, 1 + .0 * warm)); g.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}
const blinkOn = t => TL.blinks.some(b => t >= b && t < b + .13);
const inS = (t, k) => t >= S[k][0] && t < S[k][1];

// ════════════════ OBSADA: ONA (wygląd wyłącznie z engine/cast/cast.mjs)
const IMG = {};
async function loadCast() {
  const want = [
    ['stand', 'happy'], ['stand', 'neutral'], ['reach', 'focused'], ['reach', 'happy'], ['stand', 'down'],
    ['sitphone', 'neutral', 'chair'], ['sitphone', 'surprised', 'chair'], ['sit', 'happy', 'chair'], ['sit', 'down', 'chair'],
    ['point', 'happy'], ['point', 'down'], ['hold', 'happy'], ['hold', 'down'], ['reach', 'down'],
    ['stand', 'surprised'], ['stand', 'thinking'],
    ['sitcall', 'happy'], ['sitcall', 'surprised'], ['sitcall', 'sheepish'], ['sitcall', 'down'],
  ];
  for (const [pose, expr, seat] of want) {
    const key = [pose, expr, seat].filter(Boolean).join('/');
    IMG[key] = await loadImage(Buffer.from(castSVG('ona', { pose, expr, seat, width: 920, height: 1640, id: key.replace(/\//g, '_') })));
  }
}
// oddech: skala Y 1,00–1,01 względem stóp
function drawChar(c, key, fx, fy, k, t, a = 1) {
  if (a <= 0) return;
  const br = 1 + .005 * (1 + Math.sin(t * TAU / 3.4));
  c.save(); c.globalAlpha *= a; c.translate(fx, fy); c.scale(1, br); c.drawImage(IMG[key], -230 * k, -800 * k, 460 * k, 820 * k); c.restore();
}
function charX(c, A, B, p, fx, fy, k, t) {
  if (p <= 0) return drawChar(c, A, fx, fy, k, t);
  if (p >= 1) return drawChar(c, B, fx, fy, k, t);
  drawChar(c, A, fx, fy, k, t, Math.min(1, 2 * (1 - p)));
  drawChar(c, B, fx, fy, k, t, Math.min(1, 2 * p));
}
const hand = (pose, side, fx, fy, k) => { const h = castHands('ona', pose)[side]; return [fx + h[0] * k, fy + h[1] * k]; };
const blink = (t, key, closed) => (blinkOn(t) ? closed : key);

// ════════════════ REKWIZYTY I MIEJSCA
function floorLine(c, FLy, x0 = -40, x1 = 1200) {
  const fg = c.createLinearGradient(0, FLy, 0, FLy + 320); fg.addColorStop(0, rgba(BG0, .6)); fg.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = fg; c.fillRect(-300, FLy, 1700, 340);
  c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, FLy); c.lineTo(x1, FLy); c.stroke();
  c.strokeStyle = rgba(SAGE, .08); c.beginPath(); c.moveTo(x0, FLy + 38); c.lineTo(x1, FLy + 38); c.stroke();
}
function lampGlow(c, x, y, r, a) { const g = c.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, rgba(MINT, .16 * a)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

// okno o zmierzchu: ostatnia jasna smuga nad blokami, kilka zapalonych okien
function duskWindow(c, t, x, y, w, h) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, rgba([6, 22, 17])); g.addColorStop(.62, rgba([18, 64, 49])); g.addColorStop(1, rgba([30, 92, 70]));
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = rgba(INK, .65); for (const [sx, sy] of [[.18, .1], [.7, .14], [.45, .06]]) { c.beginPath(); c.arc(x + sx * w, y + sy * h, 1.8, 0, TAU); c.fill(); }
  const B = [[-.04, .56, .3], [.24, .44, .22], [.44, .62, .22], [.64, .5, .4]];
  B.forEach(([bx, bt, bw], bi) => {
    const X = x + bx * w, Y = y + bt * h, Wd = bw * w;
    c.fillStyle = rgba([7, 25, 19]); c.fillRect(X, Y, Wd, h); c.strokeStyle = rgba(SAGE, .14); c.lineWidth = 2; c.strokeRect(X, Y, Wd, h);
    for (let r = 0; r < 7; r++) for (let kk = 0; kk < 2; kk++) {
      const lit = ((r * 3 + kk * 5 + bi * 7) % 4) === 0;
      c.fillStyle = rgba(lit ? MINT : SAGE, lit ? .42 : .07); c.fillRect(X + 7 + kk * (Wd / 2 - 3), Y + 14 + r * 24, Wd / 2 - 14, 11);
    }
  });
  c.restore();
  c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 5; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke();
  rr(c, x - 16, y + h, w + 32, 16, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  c.restore();
}

// brelok: kółko + okrągła zawieszka z kluczem (tag NFC)
function keyFob(c, x, y, rot, s, gl) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = 'round';
  if (gl > 0) { const g = c.createRadialGradient(0, 50, 2, 0, 50, 120); g.addColorStop(0, rgba(MINT, .36 * gl)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 50, 120, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3.5; c.stroke();
  c.beginPath(); c.moveTo(0, 11); c.lineTo(0, 20); c.stroke();
  c.beginPath(); c.arc(0, 52, 32, 0, TAU); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(MINT, .95); c.lineWidth = 4; c.stroke();
  keyGlyph(c, 2, 53, 26, MINT, .95);
  c.restore();
}

// ── 1. przedpokój (18:00)
const HOOK = { x: 652, y: 790 };
function hallway(c, t) {
  const FLy = 1480;
  floorLine(c, FLy);
  lampGlow(c, 520, 560, 520, .9);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // drzwi wejściowe po lewej (wizjer, klamka, wycieraczka)
  rr(c, 46, 610, 236, 870, 6); c.fillStyle = rgba([9, 31, 23]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.stroke();
  c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 3; rr(c, 82, 660, 164, 330, 6); c.stroke(); rr(c, 82, 1030, 164, 400, 6); c.stroke();
  c.beginPath(); c.arc(164, 700, 7, 0, TAU); c.strokeStyle = rgba(SAGE, .6); c.stroke();
  c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 6; c.beginPath(); c.moveTo(250, 1030); c.lineTo(226, 1030); c.stroke();
  rr(c, 30, 1474, 290, 14, 5); c.fillStyle = rgba(FAB); c.fill();
  // buty przy drzwiach
  for (const [bx, by] of [[318, 1468], [372, 1470]]) { c.beginPath(); c.moveTo(bx - 34, by); c.quadraticCurveTo(bx - 30, by - 30, bx, by - 30); c.lineTo(bx + 24, by - 8); c.lineTo(bx + 28, by); c.closePath(); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 2.5; c.stroke(); }
  // wieszak na ścianie: listwa z trzema haczykami
  rr(c, 596, 752, 380, 22, 6); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  for (const hx of [HOOK.x, 772, 892]) { c.beginPath(); c.moveTo(hx, 772); c.lineTo(hx, 790); c.quadraticCurveTo(hx, 802, hx + 12, 798); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 5; c.stroke(); }
  // szalik i torba na pozostałych haczykach
  c.beginPath(); c.moveTo(752, 792); c.quadraticCurveTo(760, 970, 742, 1150); c.lineTo(782, 1150); c.quadraticCurveTo(796, 970, 790, 792); c.closePath();
  c.fillStyle = rgba([20, 66, 50]); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(MINT, .35); for (const fy of [1000, 1060, 1120]) { c.beginPath(); c.moveTo(758, fy); c.lineTo(786, fy - 4); c.stroke(); }
  c.strokeStyle = rgba(SAGE, .5); c.beginPath(); c.moveTo(746, 1150); c.lineTo(744, 1170); c.moveTo(762, 1150); c.lineTo(762, 1172); c.moveTo(778, 1150); c.lineTo(780, 1170); c.stroke();
  c.beginPath(); c.moveTo(892, 796); c.lineTo(860, 900); c.moveTo(892, 796); c.lineTo(924, 900); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  rr(c, 838, 900, 108, 128, 12); c.fillStyle = rgba([14, 46, 35]); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.stroke();
  // półeczka z lusterkiem pod wieszakiem
  rr(c, 820, 1210, 190, 16, 4); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  c.beginPath(); c.ellipse(915, 1130, 52, 70, 0, 0, TAU); c.fillStyle = rgba([16, 54, 41]); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(INK, .18); c.beginPath(); c.moveTo(890, 1100); c.lineTo(905, 1080); c.stroke();
  c.restore();
}

// ── 2/6/7. pokój we wspólnym mieszkaniu: okno, biurko z lampką, zegar, korkowa tablica, lampki
function wallClock(c, x, y, R, hh, mm, a = 1) {
  c.save(); c.globalAlpha *= a; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = rgba([10, 34, 26]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = R * .07; c.stroke();
  for (let i = 0; i < 12; i++) { const an = i / 12 * TAU, l = i % 3 === 0 ? .22 : .12; c.beginPath(); c.moveTo(x + Math.sin(an) * R * (.88 - l), y - Math.cos(an) * R * (.88 - l)); c.lineTo(x + Math.sin(an) * R * .86, y - Math.cos(an) * R * .86); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = R * .05; c.stroke(); }
  const hA = ((hh % 12) + mm / 60) / 12 * TAU, mA = mm / 60 * TAU;
  c.strokeStyle = rgba(INK, .9); c.lineWidth = R * .09; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(hA) * R * .48, y - Math.cos(hA) * R * .48); c.stroke();
  c.strokeStyle = rgba(MINT, .95); c.lineWidth = R * .06; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(mA) * R * .72, y - Math.cos(mA) * R * .72); c.stroke();
  c.beginPath(); c.arc(x, y, R * .07, 0, TAU); c.fillStyle = rgba(INK); c.fill();
  c.restore();
}
function fairyLights(c, t, x0, x1, y, sag) {
  c.save(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 2; c.beginPath();
  for (let i = 0; i <= 40; i++) { const u = i / 40, X = lerp(x0, x1, u), Y = y + Math.sin(u * Math.PI) * sag; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke();
  for (let i = 1; i < 14; i++) {
    const u = i / 14, X = lerp(x0, x1, u), Y = y + Math.sin(u * Math.PI) * sag + 8, tw = .65 + .35 * Math.sin(t * 2.2 + i * 1.7);
    const g = c.createRadialGradient(X, Y, 1, X, Y, 26); g.addColorStop(0, rgba(MINT, .35 * tw)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(X - 26, Y - 26, 52, 52);
    c.beginPath(); c.arc(X, Y, 4.5, 0, TAU); c.fillStyle = rgba(MINT, .55 + .4 * tw); c.fill();
  }
  c.restore();
}
function corkBoard(c, x, y) {
  c.save(); c.lineJoin = 'round';
  rr(c, x, y, 200, 150, 8); c.fillStyle = rgba([14, 44, 34]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke();
  const notes = [[x + 20, y + 18, 70, 56, -.06], [x + 104, y + 22, 74, 52, .07], [x + 48, y + 84, 84, 48, .03]];
  for (const [nx, ny, nw, nh, r] of notes) { c.save(); c.translate(nx + nw / 2, ny + nh / 2); c.rotate(r); c.fillStyle = rgba(PAPER, .75); c.fillRect(-nw / 2, -nh / 2, nw, nh); c.strokeStyle = rgba(BG0, .35); c.lineWidth = 2; for (let l = 0; l < 3; l++) { c.beginPath(); c.moveTo(-nw / 2 + 8, -nh / 2 + 14 + l * 12); c.lineTo(nw / 2 - 12 - l * 6, -nh / 2 + 14 + l * 12); c.stroke(); } c.restore(); c.beginPath(); c.arc(nx + nw / 2, ny + 4, 4, 0, TAU); c.fillStyle = rgba(MINT, .8); c.fill(); }
  c.restore();
}
function deskSet(c, t, phoneDown) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  rr(c, 650, 1160, 430, 24, 6); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 7; c.beginPath(); c.moveTo(680, 1184); c.lineTo(680, 1480); c.moveTo(1050, 1184); c.lineTo(1050, 1480); c.stroke();
  // lampka
  lampGlow(c, 960, 1080, 260, 1);
  c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 6; c.beginPath(); c.moveTo(985, 1160); c.lineTo(985, 1150); c.lineTo(955, 1040); c.lineTo(1000, 990); c.stroke();
  c.beginPath(); c.moveTo(975, 970); c.lineTo(1045, 1010); c.lineTo(1020, 1040); c.lineTo(960, 1005); c.closePath(); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke();
  rr(c, 950, 1150, 70, 12, 4); c.fillStyle = rgba(HULL); c.fill(); c.stroke();
  // stos książek + kubek
  const books = [[780, 1132, 150, 28, [20, 66, 50]], [790, 1104, 130, 28, [14, 48, 37]], [776, 1076, 140, 28, [26, 84, 64]]];
  for (const [bx, by, bw, bh, col] of books) { rr(c, bx, by, bw, bh, 4); c.fillStyle = rgba(col); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.moveTo(bx + 14, by + 6); c.lineTo(bx + 14, by + bh - 6); c.strokeStyle = rgba(MINT, .35); c.stroke(); }
  rr(c, 826, 1030, 40, 46, 8); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(868, 1052, 10, -Math.PI / 2, Math.PI / 2); c.stroke();
  // telefon odłożony ekranem w dół
  if (phoneDown > 0) {
    c.save(); c.globalAlpha *= phoneDown; c.translate(712, 1152 - (1 - phoneDown) * 30); c.rotate(-.04);
    rr(c, -48, -9, 96, 16, 6); c.fillStyle = rgba([7, 26, 19]); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 3; c.stroke(); c.restore();
  }
  c.restore();
}
function roomDesk(c, t, phoneDown, clockHM, clockR = 64, clockAt = [900, 770]) {
  floorLine(c, 1480);
  duskWindow(c, t, 92, 640, 220, 300);
  corkBoard(c, 560, 640);
  wallClock(c, clockAt[0], clockAt[1], clockR, clockHM[0], clockHM[1]);
  deskSet(c, t, phoneDown);
}
// łóżko (scena rozmowy)
function roomBed(c, t) {
  floorLine(c, 1480);
  fairyLights(c, t, 40, 1040, 640, 70);
  duskWindow(c, t, 790, 760, 210, 290);
  wallClock(c, 190, 820, 56, 18, 41);
  c.save(); c.lineJoin = 'round';
  // wezgłowie, poduszka, materac z kołdrą, nóżki
  rr(c, 64, 990, 680, 320, 26); c.fillStyle = rgba([10, 33, 25]); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 3; c.stroke();
  rr(c, 90, 1036, 220, 104, 40); c.fillStyle = rgba([24, 66, 51]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.stroke();
  rr(c, 36, 1290, 744, 122, 22); c.fillStyle = rgba(FAB); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3.5; c.stroke();
  c.strokeStyle = rgba(SAGE, .16); c.lineWidth = 3; c.beginPath(); c.moveTo(56, 1340); c.quadraticCurveTo(400, 1322, 764, 1342); c.stroke();
  c.fillStyle = rgba(HULL); c.fillRect(56, 1412, 24, 68); c.fillRect(736, 1412, 24, 68);
  // szafka nocna z lampką i kubkiem
  rr(c, 830, 1240, 170, 240, 8); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .25); c.beginPath(); c.moveTo(830, 1340); c.lineTo(1000, 1340); c.stroke();
  c.beginPath(); c.arc(915, 1376, 6, 0, TAU); c.strokeStyle = rgba(SAGE, .6); c.stroke();
  lampGlow(c, 900, 1150, 200, .9);
  c.beginPath(); c.moveTo(900, 1240); c.lineTo(900, 1176); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 5; c.stroke();
  c.beginPath(); c.moveTo(862, 1176); c.lineTo(938, 1176); c.lineTo(922, 1124); c.lineTo(878, 1124); c.closePath(); c.fillStyle = rgba([18, 58, 45]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke();
  rr(c, 950, 1196, 34, 44, 7); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke();
  c.restore();
}

// ── 3. kwiatki na parapecie
function sillScene(c, t) {
  floorLine(c, 1480);
  duskWindow(c, t, 560, 600, 440, 470);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const pots = [[700, 1070, .9], [820, 1070, 1.1], [945, 1070, .8]];
  pots.forEach(([x, y, s], i) => {
    const perk = ease(prog(t, E.water + .2 + i * .18, E.water + .6 + i * .18));
    for (const [ang, L] of [[-.55, 70], [-.15, 92], [.3, 80], [.7, 60]]) {
      const an = ang * (1 - .25 * perk) - .1 * (1 - perk), ex = x + Math.sin(an) * L * s, ey = y - 10 - Math.cos(an) * L * s;
      c.beginPath(); c.moveTo(x, y - 10); c.quadraticCurveTo(x + Math.sin(an) * L * s * .3, y - 10 - L * s * .55, ex, ey); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke();
      c.save(); c.translate(ex, ey); c.rotate(an); c.beginPath(); c.ellipse(0, 0, 10 * s, 23 * s, 0, 0, TAU); c.fillStyle = rgba(perk > .5 ? [26, 86, 64] : [20, 66, 50]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 2.5; c.stroke(); c.restore();
    }
    c.beginPath(); c.moveTo(x - 34 * s, y - 12); c.lineTo(x + 34 * s, y - 12); c.lineTo(x + 26 * s, y + 0); c.lineTo(x - 26 * s, y + 0); c.closePath(); c.fillStyle = rgba(HULL); c.fill();
    rr(c, x - 30 * s, y - 52 * s + 40, 60 * s, 52 * s - 40 + 0, 4);
    c.beginPath(); c.moveTo(x - 32 * s, y - 40); c.lineTo(x + 32 * s, y - 40); c.lineTo(x + 25 * s, y); c.lineTo(x - 25 * s, y); c.closePath(); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  });
  c.restore();
}
function wateringCan(c, hx, hy, tilt, flow, t) {
  // dłoń trzyma górny uchwyt; korpus pod dłonią, długi dziobek z sitkiem w prawo
  c.save(); c.translate(hx, hy); c.rotate(tilt); c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(44, 92); c.lineTo(150, -14); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 13; c.stroke();
  c.strokeStyle = rgba([18, 60, 46]); c.lineWidth = 7; c.stroke();
  c.save(); c.translate(156, -20); c.rotate(-.8); c.beginPath(); c.ellipse(0, 0, 15, 9, 0, 0, TAU); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3; c.stroke(); c.restore();
  c.beginPath(); c.moveTo(-34, 32); c.quadraticCurveTo(0, -30, 34, 32); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 8; c.stroke();
  c.beginPath(); c.moveTo(-46, 30); c.lineTo(48, 30); c.lineTo(54, 114); c.quadraticCurveTo(0, 122, -52, 114); c.closePath(); c.fillStyle = rgba([18, 60, 46]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3.5; c.stroke();
  c.beginPath(); c.moveTo(-40, 52); c.lineTo(44, 52); c.strokeStyle = rgba(MINT, .35); c.lineWidth = 3; c.stroke();
  c.restore();
  if (flow > 0) {
    const ca = Math.cos(tilt), sa = Math.sin(tilt), sx = hx + ca * 164 + sa * 22, sy = hy + sa * 164 - ca * 22, ey = 1034;
    c.save(); c.strokeStyle = rgba(MINT, .6 * flow); c.lineWidth = 3; c.lineCap = 'round';
    for (let i = -1; i <= 2; i++) { c.beginPath(); c.moveTo(sx + i * 4, sy + 4); c.quadraticCurveTo(sx + 12 + i * 5, sy + 14, sx + 16 + i * 6, lerp(sy + 4, ey, flow)); c.stroke(); }
    for (let i = 0; i < 6; i++) { const ph = (t * 2.6 + i / 6) % 1; c.beginPath(); c.arc(sx + 8 + (i % 3) * 6, lerp(sy + 8, ey, ph), 2.8, 0, TAU); c.fillStyle = rgba(MINT, .8 * flow * (1 - ph * .6)); c.fill(); }
    c.restore();
  }
}

// ── 4. kuchnia: zlew, suszarka z talerzami
function kitchen(c, t, plates) {
  floorLine(c, 1480);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // kafelki
  c.strokeStyle = rgba(SAGE, .07); c.lineWidth = 2;
  for (let y = 900; y < 1160; y += 52) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let x = 0; x < W; x += 52) { c.beginPath(); c.moveTo(x, 900); c.lineTo(x, 1160); c.stroke(); }
  // szafki górne
  rr(c, 30, 620, 1020, 230, 8); c.fillStyle = rgba([10, 33, 25]); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 3; c.stroke();
  for (const dx of [285, 540, 795]) { c.beginPath(); c.moveTo(dx, 630); c.lineTo(dx, 840); c.strokeStyle = rgba(SAGE, .22); c.stroke(); }
  for (const hx of [265, 305, 775, 815]) { c.beginPath(); c.moveTo(hx, 790); c.lineTo(hx, 822); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke(); }
  // blat, zlew i kran po lewej
  rr(c, 0, 1160, W, 26, 6); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  rr(c, 0, 1186, W, 294, 4); c.fillStyle = rgba([9, 30, 22]); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.stroke();
  rr(c, 70, 1150, 210, 16, 6); c.fillStyle = rgba(DEEP); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.stroke();
  c.beginPath(); c.moveTo(176, 1150); c.lineTo(176, 1050); c.quadraticCurveTo(176, 1020, 210, 1020); c.lineTo(232, 1020); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 9; c.stroke();
  c.beginPath(); c.moveTo(150, 1078); c.lineTo(176, 1078); c.lineWidth = 6; c.stroke();
  // suszarka z talerzami po prawej – przybywa czystych
  rr(c, 650, 1140, 330, 20, 6); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 6; i++) {
    const a = i < plates ? 1 : (i < plates + 1 ? plates - Math.floor(plates) : 0); if (a <= 0) continue;
    const x = 690 + i * 50;
    c.save(); c.globalAlpha *= a; c.beginPath(); c.ellipse(x, 1078, 16, 64, -.12, 0, TAU); c.fillStyle = rgba([20, 64, 49]); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke();
    c.beginPath(); c.ellipse(x, 1078, 9, 44, -.12, 0, TAU); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 2; c.stroke(); c.restore();
  }
  c.restore();
}
function plate(c, x, y, shine) {
  c.save(); c.lineJoin = 'round';
  c.beginPath(); c.ellipse(x, y, 82, 76, 0, 0, TAU); c.fillStyle = rgba([22, 70, 54]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3.5; c.stroke();
  c.beginPath(); c.ellipse(x, y, 54, 50, 0, 0, TAU); c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = rgba(INK, .35 + .4 * shine); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, 66, -2.4, -1.7); c.stroke();
  c.restore();
}
function sparkle(c, x, y, s, a) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.globalAlpha *= a; c.fillStyle = rgba(MINT);
  c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * .15, -s * .15, s, 0); c.quadraticCurveTo(s * .15, s * .15, 0, s); c.quadraticCurveTo(-s * .15, s * .15, -s, 0); c.quadraticCurveTo(-s * .15, -s * .15, 0, -s); c.fill();
  c.restore();
}

// ── 5. szafa: wieszaki ułożone kolorami, od ciemnego do miętowego
const SHADES = [[10, 34, 26], [14, 48, 37], [20, 66, 50], [28, 88, 67], [44, 120, 92], [70, 160, 126], [110, 200, 166]];
function garment(c, x, y, col, kind) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y - 26); c.quadraticCurveTo(x, y - 40, x + 10, y - 38); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(x, y - 24); c.lineTo(x - 32, y); c.lineTo(x + 32, y); c.closePath(); c.stroke();
  c.beginPath();
  if (kind === 0) { c.moveTo(x - 32, y); c.lineTo(x - 38, y + 230); c.lineTo(x + 38, y + 230); c.lineTo(x + 32, y); }
  else { c.moveTo(x - 32, y); c.lineTo(x - 46, y + 60); c.lineTo(x - 34, y + 64); c.lineTo(x - 32, y + 190); c.lineTo(x + 32, y + 190); c.lineTo(x + 34, y + 64); c.lineTo(x + 46, y + 60); c.lineTo(x + 32, y); }
  c.closePath(); c.fillStyle = rgba(col); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 2.5; c.stroke();
  c.restore();
}
function wardrobe(c, t) {
  floorLine(c, 1480);
  c.save(); c.lineJoin = 'round';
  rr(c, 560, 600, 480, 880, 8); c.fillStyle = rgba(DEEP); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 4; c.stroke();
  // otwarte drzwi (wąsko, w perspektywie)
  c.beginPath(); c.moveTo(1040, 600); c.lineTo(1070, 630); c.lineTo(1070, 1450); c.lineTo(1040, 1480); c.closePath(); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  lampGlow(c, 800, 760, 300, .7);
  c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(580, 816); c.lineTo(1020, 816); c.stroke();
  for (let i = 0; i < 6; i++) garment(c, 690 + i * 56, 856, SHADES[i + 1], i % 2);
  // półki: równo złożone swetry
  for (const sy of [1230, 1360]) {
    c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 4; c.beginPath(); c.moveTo(572, sy); c.lineTo(1028, sy); c.stroke();
    for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) { rr(c, 600 + j * 104, sy - 34 - k * 30, 88, 28, 7); c.fillStyle = rgba(SHADES[2 + ((j + k) % 5)]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2; c.stroke(); }
  }
  c.restore();
}

// ── ekran telefonu w dłoniach (siedząc): jasny ekran → kłódka po dotknięciu
function phoneScreen(fx, fy, k) {
  const h = castHands('ona', 'sitphone'), hx = (h.l[0] + h.r[0]) / 2, hy = (h.l[1] + h.r[1]) / 2, top = hy - 98 * .55;
  return { x: fx + hx * k, y: fy + (top + 49) * k, w: 46 * k, h: 84 * k };
}
function lockOverlay(c, ps, kk) {
  if (kk <= 0) return;
  c.save(); rr(c, ps.x - ps.w / 2, ps.y - ps.h / 2, ps.w, ps.h, 7); c.clip();
  c.fillStyle = rgba(BG0, .92 * kk); c.fillRect(ps.x - ps.w / 2, ps.y - ps.h / 2, ps.w, ps.h);
  const s = ps.w * .32, ly = ps.y + 8; c.globalAlpha = kk;
  c.strokeStyle = rgba(MINT); c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.arc(ps.x, ly - s * .55, s * .55, Math.PI, 0); c.lineTo(ps.x + s * .55, ly - s * .1); c.moveTo(ps.x - s * .55, ly - s * .1); c.lineTo(ps.x - s * .55, ly - s * .55); c.stroke();
  rr(c, ps.x - s * .85, ly - s * .15, s * 1.7, s * 1.2, 5); c.fillStyle = rgba(MINT); c.fill();
  c.restore();
}
function phoneGlow(c, x, y, a, r = 280) { if (a <= 0) return; const g = c.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, rgba(MINT, .15 * a)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

// ── dymki rozmowy
function bubble(c, x, y, w, h, tail, a, style) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round';
  c.beginPath(); c.roundRect(x, y, w, h, 34);
  c.moveTo(tail[0], y + h - 2); c.lineTo(tail[2], tail[3]); c.lineTo(tail[1], y + h - 2);
  if (style === 'paper') { c.fillStyle = rgba(PAPER, .97); c.fill(); }
  else { c.fillStyle = rgba([10, 36, 27], .96); c.fill(); c.strokeStyle = rgba(MINT, .9); c.lineWidth = 3.5; c.stroke(); }
  c.restore();
}

// ════════════════ KLATKA
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  background(ctx);
  const worldA = 1 - ease(prog(t, S.end[0] - .3, S.end[0] - .02));

  // ── 1. 18:00 przedpokój – klucz zawisa na haczyku (hak)
  if (inS(t, 'hook')) {
    ctx.save();
    camera(ctx, [540, 1100], [540, 1100], lerp(1.0, 1.03, ease(prog(t, 0, S.hook[1]))));
    hallway(ctx, t);
    const fx = 450, fy = 1480, k = 1.3;
    const up = ease(prog(t, E.keyUp - .1, E.keyUp + .12)), down = ease(prog(t, E.keyDown, E.keyDown + .22));
    let A = 'stand/happy', B = 'reach/happy', p = up;
    if (t >= E.keyDown) { A = 'reach/happy'; B = blink(t, 'stand/happy', 'stand/down'); p = down; }
    charX(ctx, A, B, p, fx, fy, k, t);
    // brelok: w dłoni → na haczyk (kołysanie, błysk)
    const hS = hand('stand', 'r', fx, fy, k), hR = hand('reach', 'r', fx, fy, k);
    if (t < E.keyPlace) {
      const lift = ease(prog(t, E.keyUp - .12, E.keyPlace - .04));
      const hp = lerp2(hS, lerp2(hR, [HOOK.x, HOOK.y + 8], .7), lift);
      keyFob(ctx, hp[0] + 2, hp[1] + 4, .18 * Math.sin(t * 4.2) * (1 - lift), 1, .25);
    } else {
      const d = t - E.keyPlace;
      keyFob(ctx, HOOK.x + 2, HOOK.y + 14, .22 * Math.exp(-d * 3) * Math.sin(d * 11), 1, .45 + .55 * Math.exp(-d * 1.6));
      if (d < .5) { ctx.strokeStyle = rgba(MINT, .55 * (1 - d / .5)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(HOOK.x + 2, HOOK.y + 66, 40 + d * 90, 0, TAU); ctx.stroke(); }
    }
    ctx.restore();
  }

  // ── 2. 18:01 pokój – Instagram zamknięty na klucz, telefon ekranem w dół
  if (inS(t, 'lock')) {
    ctx.save();
    camera(ctx, [540, 1100], [540, 1100], lerp(1.03, 1.0, ease(prog(t, S.lock[0], S.lock[1]))));
    const putP = ease(prog(t, E.putDown, E.putDown + .3));
    roomDesk(ctx, t, putP, [18, 1]);
    const fx = 420, fy = 1480, k = 1.32, ps = phoneScreen(fx, fy, k);
    phoneGlow(ctx, ps.x, ps.y, 1 - putP);
    const lockK = ease(prog(t, E.lock, E.lock + .18));
    let A, B, p;
    if (t < E.putDown) { A = 'sitphone/neutral/chair'; B = 'sitphone/surprised/chair'; p = prog(t, E.lock + .02, E.lock + .18); }
    else { A = 'sitphone/surprised/chair'; B = blink(t, 'sit/happy/chair', 'sit/down/chair'); p = putP; }
    charX(ctx, A, B, p, fx, fy, k, t);
    if (putP < 1) { ctx.save(); ctx.globalAlpha *= 1 - putP; lockOverlay(ctx, ps, lockK); ctx.restore(); }
    if (t >= E.tap && t < E.tap + .45) { const d = (t - E.tap) / .45; ctx.strokeStyle = rgba(MINT, .7 * (1 - d)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ps.x, ps.y - 6, 10 + d * 44, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }

  // ── 3. 18:12 kwiatki
  if (inS(t, 'm1')) {
    ctx.save();
    camera(ctx, [540, 1100], [540, 1100], lerp(1.0, 1.025, prog(t, S.m1[0], S.m1[1])));
    sillScene(ctx, t);
    const fx = 350, fy = 1480, k = 1.3;
    drawChar(ctx, 'point/happy', fx, fy, k, t);
    const h = hand('point', 'r', fx, fy, k), tilt = lerp(-.04, .16, ease(prog(t, S.m1[0], E.water + .1)));
    wateringCan(ctx, h[0], h[1] + 2, tilt, ease(prog(t, E.water, E.water + .2)), t);
    ctx.restore();
  }

  // ── 4. 18:24 naczynia
  if (inS(t, 'm2')) {
    ctx.save();
    camera(ctx, [540, 1100], [540, 1100], lerp(1.025, 1.0, prog(t, S.m2[0], S.m2[1])));
    kitchen(ctx, t, 4 + ease(prog(t, E.plate + .25, E.plate + .5)));
    const fx = 450, fy = 1480, k = 1.3;
    drawChar(ctx, 'hold/happy', fx, fy, k, t);
    const l = hand('hold', 'l', fx, fy, k), r = hand('hold', 'r', fx, fy, k), px = (l[0] + r[0]) / 2, py = (l[1] + r[1]) / 2 - 34;
    const sh = prog(t, E.sparkle, E.sparkle + .4);
    plate(ctx, px, py, sh);
    // dłonie na brzegu talerza (kciuki z przodu)
    for (const hp of [l, r]) { ctx.beginPath(); ctx.arc(hp[0] + (hp[0] < px ? -26 : 26), py + 50, 21, 0, TAU); ctx.fillStyle = rgba(SAGE); ctx.fill(); ctx.strokeStyle = rgba(SAGE, .9); ctx.lineWidth = 2.5; ctx.stroke(); }
    sparkle(ctx, px + 44, py - 40, 20 * Math.sin(Math.PI * sh), Math.sin(Math.PI * sh));
    sparkle(ctx, px - 50, py + 8, 12 * Math.sin(Math.PI * prog(t, E.sparkle + .12, E.sparkle + .45)), Math.sin(Math.PI * prog(t, E.sparkle + .12, E.sparkle + .45)));
    ctx.restore();
  }

  // ── 5. 18:33 szafa
  if (inS(t, 'm3')) {
    ctx.save();
    camera(ctx, [540, 1100], [540, 1100], lerp(1.0, 1.025, prog(t, S.m3[0], S.m3[1])));
    wardrobe(ctx, t);
    const fx = 380, fy = 1480, k = 1.3;
    const up = ease(prog(t, S.m3[0], S.m3[0] + .12)), down = ease(prog(t, E.hangerClick + .08, E.hangerClick + .3));
    const hR = hand('reach', 'r', fx, fy, k);
    let hx, hy;
    if (t < E.hangerClick) {
      const mv = ease(prog(t, S.m3[0], E.hangerClick)); hx = lerp(hR[0] - 30, 634, mv); hy = lerp(hR[1] + 30, 856, mv);
    } else { hx = 634; hy = 856; }
    if (t < E.hangerClick + .08) drawChar(ctx, 'reach/happy', fx, fy, k, t);
    else charX(ctx, 'reach/happy', 'stand/happy', down, fx, fy, k, t);
    garment(ctx, hx, hy, SHADES[0], 0);
    if (t >= E.hangerClick && t < E.hangerClick + .4) { const d = (t - E.hangerClick) / .4; sparkle(ctx, 650, 790, 16 * Math.sin(Math.PI * d), Math.sin(Math.PI * d)); }
    void up;
    ctx.restore();
  }

  // ── 6. 18:40 – jest dopiero 18:40
  if (inS(t, 'clock')) {
    ctx.save();
    camera(ctx, [560, 1060], [540, 1100], lerp(1.0, 1.06, ease(prog(t, S.clock[0], S.clock[1]))));
    roomDesk(ctx, t, 1, [18, 40 + .02 * Math.floor((t - S.clock[0]) * 2)], 92, [890, 790]);
    const fx = 420, fy = 1480, k = 1.32;
    const p = ease(prog(t, E.surprise, E.surprise + .18));
    charX(ctx, 'stand/thinking', blink(t, 'stand/surprised', 'stand/down'), p, fx, fy, k, t);
    // tyknięcia wskazówki – delikatny puls zegara
    for (const tk of TL.ticks) { const d = t - tk; if (d >= 0 && d < .35) { ctx.strokeStyle = rgba(MINT, .45 * (1 - d / .35)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(890, 790, 100 + d * 70, 0, TAU); ctx.stroke(); } }
    ctx.restore();
  }

  // ── 7. 18:41 – telefon do mamy
  if (t >= S.call[0] && t < S.end[0] + .1) {
    ctx.save(); ctx.globalAlpha = worldA;
    camera(ctx, [470, 1100], [470, 1100], lerp(1.0, 1.04, ease(prog(t, S.call[0], S.end[0]))));
    roomBed(ctx, t);
    const fx = 470, fy = 1470, k = 1.34;
    const ph = hand('sitcall', 'r', fx, fy, k);
    phoneGlow(ctx, ph[0], ph[1] - 20, .5, 200);
    let A = 'sitcall/happy', B = 'sitcall/happy', p = 0;
    if (t >= E.mom && t < E.blush) { A = 'sitcall/happy'; B = 'sitcall/surprised'; p = prog(t, E.mom + .05, E.mom + .2); }
    else if (t >= E.blush) { A = 'sitcall/surprised'; B = blink(t, 'sitcall/sheepish', 'sitcall/down'); p = prog(t, E.blush, E.blush + .2); }
    else if (blinkOn(t)) A = 'sitcall/down';
    charX(ctx, A, B, p, fx, fy, k, t);
    // fale z głośnika telefonu, gdy mama mówi
    const talk = t >= E.mom && t < E.mom + .9;
    if (talk) for (let i = 0; i < 3; i++) { const ph2 = ((t - E.mom) * 2.2 + i / 3) % 1; ctx.strokeStyle = rgba(MINT, .6 * (1 - ph2)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ph[0] + 10, ph[1] - 40, 24 + ph2 * 40, -1.2, -.2); ctx.stroke(); }
    ctx.restore();
  }

  // ── teksty
  if (inS(t, 'hook')) {
    const out = prog(t, S.hook[1] - .3, S.hook[1]);
    label(ctx, '18:00', 1 - out);
    headline(ctx, t, 0, S.hook[1], 'Zadzwoniłam do mamy.', 'Bez powodu.', { instant: true, size: 92 });
  }
  if (inS(t, 'lock')) {
    const [a0, a1] = S.lock; label(ctx, '18:01', prog(t, a0, a0 + .2) * (1 - prog(t, a1 - .3, a1)));
    headline(ctx, t, a0, a1, 'Instagram zamknięty', 'na klucz.', { size: 88, l2at: E.lock });
  }
  if (t >= S.m1[0] && t < S.m3[1]) {
    const k = inS(t, 'm1') ? 0 : inS(t, 'm2') ? 1 : 2, a0 = [S.m1, S.m2, S.m3][k][0], a1 = [S.m1, S.m2, S.m3][k][1];
    const out = k === 2 ? prog(t, a1 - .25, a1) : 0;
    label(ctx, ['18:12', '18:24', '18:33'][k], 1 - out);
    // lista rośnie: kwiatki → naczynia → szafa (odhaczone)
    const items = ['Kwiatki.', 'Naczynia.', 'Szafa.'];
    for (let i = 0; i <= k; i++) {
      const ai = i < k ? 1 : ease(prog(t, a0, a0 + .22)), y = 360 + i * 80 + (1 - ai) * 14;
      const col = i === k ? INK : SAGE, a = ai * (1 - out) * (i === k ? 1 : .8);
      text(ctx, items[i], CX + 30, y, 'M8', 70, col, a);
      font(ctx, 'M8', 70); const wv = ctx.measureText(items[i]).width, cx0 = CX + 30 - wv / 2 - 48;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = rgba(MINT); ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const ck = i < k ? 1 : ease(prog(t, a0 + .1, a0 + .35));
      ctx.beginPath(); ctx.moveTo(cx0 - 18, y - 26); ctx.lineTo(cx0 - 18 + 12 * Math.min(1, ck * 2), y - 26 + 14 * Math.min(1, ck * 2));
      if (ck > .5) ctx.lineTo(cx0 - 6 + 26 * (ck - .5) * 2, y - 12 - 34 * (ck - .5) * 2);
      ctx.stroke(); ctx.restore();
    }
  }
  if (inS(t, 'clock')) {
    const [a0, a1] = S.clock;
    headline(ctx, t, a0, a1, 'Jest dopiero', '18:40.', { size: 92, l2at: E.surprise - .05 });
  }
  if (t >= S.call[0] && t < S.end[0]) {
    const [a0, a1] = S.call, out = prog(t, a1 - .3, a1);
    label(ctx, '18:41', prog(t, a0, a0 + .2) * (1 - out));
    // sygnał oczekiwania (kropki), potem dymki
    const wait = t >= E.ring && t < E.pickup;
    if (wait) for (let i = 0; i < 3; i++) { const on = ((t - E.ring) * 3.2 - i * .3) % 1.5 < .9 ? 1 : .25; ctx.beginPath(); ctx.arc(CX - 40 + i * 40, 420, 10, 0, TAU); ctx.fillStyle = rgba(MINT, .8 * on); ctx.fill(); }
    const ma = ease(prog(t, E.mom, E.mom + .16)) * (1 - out), my = 318 + (1 - ma) * 16;
    bubble(ctx, 150, my, 700, 164, [700, 780, 806, my + 252], ma, 'paper');
    spaced(ctx, 'MAMA', 200, my + 50, 4, 'JB7', 24, [40, 90, 70], ma, 'left');
    text(ctx, 'Dziecko, co się stało?!', 500, my + 122, 'M8', fit(ctx, 'Dziecko, co się stało?!', 'M8', 62, 620), BG0, ma);
    const ra = ease(prog(t, E.reply, E.reply + .16)) * (1 - out), ry = 540 + (1 - ra) * 16;
    bubble(ctx, 90, ry, 600, 108, [380, 446, 436, ry + 168], ra, 'dark');
    text(ctx, 'Nic, mamo. Tak tylko dzwonię.', 390, ry + 69, 'M6', fit(ctx, 'Nic, mamo. Tak tylko dzwonię.', 'M6', 46, 540), INK, ra);
  }
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  // krótkie przyciemnienie przy cięciu między scenami (łagodne przejście)
  for (const cu of TL.cues.slice(0, -1)) { const d = Math.abs(t - cu); if (d < .1) { ctx.fillStyle = rgba(BG0, .5 * (1 - d / .1)); ctx.fillRect(0, 0, W, H); } }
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
