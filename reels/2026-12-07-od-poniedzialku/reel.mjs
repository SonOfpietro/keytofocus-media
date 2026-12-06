// Key to Focus – rolka „Od poniedziałku” (format A: spokojne wyjaśnienie ze źródłem, styl v2, stała obsada: ON)
// Jedna myśl: poniedziałkowy zapał ma nazwę – efekt nowego początku (H. Dai, K. Milkman, J. Riis, Management Science 2014).
// Historia ON: pon 7:30 „Od poniedziałku. Tym razem naprawdę.” → wt „Tylko na chwilę.” → śr 1:07 „Od następnego.”
// → plansza z nazwą i źródłem → kolejny pon: klucz zostaje w kuchni → śr 1:07: „Kto to wymyślił?” – „Ty. W poniedziałek.”
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { castSVG, CAST } from '../../engine/cast/cast.mjs';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── narzędzia stylu v2 (paleta, fonty, tekst) – jak we wzorcu petla-nawyku
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241], DIM = [120, 160, 145];
const HULL = [9, 30, 22], WOOD = [16, 50, 38], PAPER = [206, 232, 220], FAB = [13, 42, 32];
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
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 41; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();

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
  const inP = opt.instant ? 1 : ease(prog(t, a0 + d, a0 + d + .55)), outP = prog(t, a1 - .35, a1);
  const a = inP * (1 - outP); if (a <= 0) return;
  const max = opt.size || 88;
  const s = Math.min(fit(c, l1, 'M8', max, 760), l2 ? fit(c, l2, 'M8', max, 760) : max);
  const y0 = (opt.y || 404) + (1 - inP) * 24 - outP * 16;
  text(c, l1, CX, y0, 'M8', s, opt.c1 || INK, a);
  if (!l2) return;
  const l2a = opt.l2at ?? (a0 + d + .35);
  const in2 = opt.instant ? 1 : ease(prog(t, l2a, l2a + .5));
  text(c, l2, CX, y0 + s * 1.2 + (1 - in2) * 18, 'M8', s, MINT, in2 * (1 - outP));
}
function label(c, str, a) { spaced(c, str, CX, 284, 5, 'JB5', 28, SAGE, .9 * a); }
function camera(c, P, Q, s) { c.translate(Q[0], Q[1]); c.scale(s, s); c.translate(-P[0], -P[1]); }
function background(c, dark = 0) {
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(560, 1060, 60, 560, 1060, 1150); g.addColorStop(0, rgba(BG1, 1 - .45 * dark)); g.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}
function evAmt(list, t, dur) { let p = 0; for (const ts of list) { const d = t - ts; if (d >= 0 && d < dur) p = Math.max(p, Math.sin(Math.PI * d / dur)); } return p; }
const blinkOn = t => TL.blinks.some(b => t >= b && t < b + .13);

// ════════════════ OBSADA: ON (wygląd wyłącznie z engine/cast/cast.mjs)
const IMG = {};
async function loadCast() {
  const want = [
    ['point', 'happy'], ['point', 'focused'], ['point', 'down'],
    ['sit', 'focused', 'chair'], ['sit', 'down', 'chair'], ['sitphone', 'sheepish', 'chair'],
    ['sitphone', 'tired'], ['sitphone', 'surprised'], ['sit', 'sheepish'], ['sit', 'down'], ['sit', 'happy'],
    ['stand', 'focused'], ['stand', 'down'], ['reach', 'focused'], ['stand', 'happy'],
  ];
  for (const [pose, expr, seat] of want) {
    const key = [pose, expr, seat].filter(Boolean).join('/');
    IMG[key] = await loadImage(Buffer.from(castSVG('on', { pose, expr, seat, width: 920, height: 1640, id: key.replace(/\//g, '_') })));
  }
}
// oddech: skala Y 1,00–1,01 względem stóp
function drawChar(c, key, fx, fy, k, t, a = 1) {
  if (a <= 0) return;
  const br = 1 + .005 * (1 + Math.sin(t * TAU / 3.6));
  c.save(); c.globalAlpha *= a; c.translate(fx, fy); c.scale(1, br); c.drawImage(IMG[key], -230 * k, -800 * k, 460 * k, 820 * k); c.restore();
}
// krótkie przenikanie między pozami/minami (oba obrazy kryjące w połowie przejścia)
function charX(c, A, B, p, fx, fy, k, t) {
  if (p <= 0) return drawChar(c, A, fx, fy, k, t);
  if (p >= 1) return drawChar(c, B, fx, fy, k, t);
  drawChar(c, A, fx, fy, k, t, Math.min(1, 2 * (1 - p)));
  drawChar(c, B, fx, fy, k, t, Math.min(1, 2 * p));
}
// pozycje dłoni wg wzoru z cast.mjs (cele IK są w zasięgu, więc dłoń = cel)
function handAt(pose, side) {
  const C = CAST.on, T = { stand: { r: [.62, .02] }, reach: { r: [.72, -1.38] }, sitphone: { l: [-.14, -.6], r: [.10, -.64] } }[pose][side];
  const sit = pose.startsWith('sit'), sd = sit ? C.hipY * -0.36 : 0, shY = C.shY + sd, sc = C.upper + C.fore;
  return [T[0] * sc, shY + 22 + sc * .92 + T[1] * sc];
}
function phoneScreen(fx, fy, k) {
  const l = handAt('sitphone', 'l'), r = handAt('sitphone', 'r'), hx = (l[0] + r[0]) / 2, hy = (l[1] + r[1]) / 2, top = hy - 98 * .55;
  return { x: fx + hx * k, y: fy + (top + 49) * k, w: 46 * k, h: 84 * k };
}
const toCanvas = (p, fx, fy, k) => [fx + p[0] * k, fy + p[1] * k];

// ════════════════ REKWIZYTY
function windowView(c, t, x, y, w, h, mode) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h);
  if (mode === 'night') { g.addColorStop(0, rgba([3, 12, 9])); g.addColorStop(1, rgba([9, 30, 23])); }
  else if (mode === 'morning') { g.addColorStop(0, rgba([14, 52, 40])); g.addColorStop(1, rgba([40, 112, 84])); }
  else { g.addColorStop(0, rgba([22, 70, 54])); g.addColorStop(1, rgba([30, 88, 66])); }
  c.fillStyle = g; c.fillRect(x, y, w, h);
  if (mode === 'morning') {
    const sx = x + w * .3, sy = y + h * .3, sg = c.createRadialGradient(sx, sy, 0, sx, sy, 150);
    sg.addColorStop(0, rgba(INK, .55)); sg.addColorStop(.25, rgba(MINT, .25)); sg.addColorStop(1, rgba(MINT, 0));
    c.fillStyle = sg; c.fillRect(x, y, w, h);
    c.beginPath(); c.arc(sx, sy, 26, 0, TAU); c.fillStyle = rgba(INK, .85); c.fill();
    c.strokeStyle = rgba(INK, .25); c.lineWidth = 6;
    for (const [cx0, cy0, L] of [[.55, .22, 60], [.2, .36, 44]]) { const ox = Math.sin(t * .3) * 6; c.beginPath(); c.moveTo(x + w * cx0 - L / 2 + ox, y + h * cy0); c.lineTo(x + w * cx0 + L / 2 + ox, y + h * cy0); c.stroke(); }
  }
  if (mode === 'night') {
    c.fillStyle = rgba(INK, .7);
    for (const [sx, sy] of [[.14, .09], [.38, .18], [.6, .06], [.86, .3], [.27, .3]]) { c.beginPath(); c.arc(x + sx * w, y + sy * h, 1.9, 0, TAU); c.fill(); }
    const mx = x + w * .7, my = y + h * .2, mg = c.createRadialGradient(mx, my, 0, mx, my, 80); mg.addColorStop(0, rgba(MINT, .25)); mg.addColorStop(1, rgba(MINT, 0));
    c.fillStyle = mg; c.beginPath(); c.arc(mx, my, 80, 0, TAU); c.fill();
    c.beginPath(); c.arc(mx, my, 21, 0, TAU); c.fillStyle = rgba(INK, .9); c.fill();
    c.beginPath(); c.arc(mx + 9, my - 6, 18, 0, TAU); c.fillStyle = rgba([4, 14, 10], .97); c.fill();
  }
  // bloki za oknem
  const B = [[-.02, .58, .32], [.28, .46, .24], [.52, .64, .2], [.72, .42, .34]];
  B.forEach(([bx, bt, bw], bi) => {
    const X = x + bx * w, Y = y + bt * h, Wd = bw * w;
    c.fillStyle = rgba(mode === 'night' ? [6, 21, 16] : [12, 42, 32], mode === 'night' ? 1 : .8); c.fillRect(X, Y, Wd, h);
    c.strokeStyle = rgba(SAGE, .16); c.lineWidth = 2; c.strokeRect(X, Y, Wd, h);
    for (let r = 0; r < 6; r++) for (let kk = 0; kk < 2; kk++) {
      const lit = mode === 'night' ? ((r * 5 + kk * 3 + bi * 2) % 5) === 0 : false;
      c.fillStyle = rgba(lit ? MINT : SAGE, lit ? .45 : .08);
      c.fillRect(X + 7 + kk * (Wd / 2 - 3), Y + 14 + r * 24, Wd / 2 - 14, 11);
    }
  });
  c.restore();
  c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 5; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .42); c.lineTo(x + w, y + h * .42); c.stroke();
  rr(c, x - 14, y + h, w + 28, 14, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  c.restore();
}
// smuga porannego światła z okna na podłogę
function sunbeam(c, x, y, w, h, a) {
  c.save();
  const g = c.createLinearGradient(x, y, x + 520, y + 760); g.addColorStop(0, rgba(MINT, .1 * a)); g.addColorStop(1, rgba(MINT, 0));
  c.beginPath(); c.moveTo(x + 10, y + 20); c.lineTo(x + w - 10, y + 20); c.lineTo(x + w + 520, y + h + 640); c.lineTo(x + 180, y + h + 640); c.closePath(); c.fillStyle = g; c.fill();
  c.restore();
}
function floorLine(c, FLy, x0 = -40, x1 = 1200) {
  const fg = c.createLinearGradient(0, FLy, 0, FLy + 320); fg.addColorStop(0, rgba(BG0, .6)); fg.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = fg; c.fillRect(-300, FLy, 1700, 340);
  c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, FLy); c.lineTo(x1, FLy); c.stroke();
  c.strokeStyle = rgba(SAGE, .09); c.beginPath(); c.moveTo(x0, FLy - 22); c.lineTo(x1, FLy - 22); c.stroke();
}
function sticky(c, x, y, rot, s, a = 1, peel = 0) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha *= a; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-82, -66); c.lineTo(82, -66); c.lineTo(82, 66 - 30 * peel); c.lineTo(82 - 30 * peel, 66); c.lineTo(-82, 66); c.closePath();
  c.fillStyle = rgba(PAPER, .92); c.fill();
  if (peel > 0) { c.beginPath(); c.moveTo(82, 66 - 30 * peel); c.lineTo(82 - 30 * peel, 66); c.lineTo(82 - 34 * peel, 66 - 34 * peel); c.closePath(); c.fillStyle = rgba([160, 196, 180]); c.fill(); }
  c.fillStyle = rgba([150, 190, 172], .6); c.fillRect(-82, -66, 164, 16);
  text(c, 'mniej', 0, -4, 'M8', 32, BG0, .9); text(c, 'telefonu', 0, 36, 'M8', 32, BG0, .9);
  c.restore();
}
function wallCalendar(c, x, y, a, circle) {
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.beginPath(); c.moveTo(x + 100, y - 22); c.lineTo(x + 100, y); c.stroke();
  rr(c, x, y, 200, 214, 8); c.fillStyle = rgba([10, 34, 26]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke();
  rr(c, x, y, 200, 46, [8, 8, 0, 0]); c.fillStyle = rgba(SAGE, .22); c.fill();
  spaced(c, 'GRUDZIEŃ', x + 100, y + 32, 3, 'JB7', 20, INK, .85);
  const days = ['P', 'W', 'Ś', 'C', 'P', 'S', 'N'];
  days.forEach((d, i) => text(c, d, x + 20 + i * 26.5, y + 74, 'JB5', 16, i === 0 ? MINT : SAGE, i === 0 ? .9 : .55));
  for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const day = r * 7 + i; if (day < 1 || day > 31) continue; c.fillStyle = rgba(SAGE, day === 7 ? .0 : .22); c.fillRect(x + 12 + i * 26.5, y + 90 + r * 24, 16, 9); }
  if (circle > 0) {
    const cx0 = x + 20, cy0 = y + 118;
    c.strokeStyle = rgba(MINT, .95); c.lineWidth = 4; c.beginPath(); c.ellipse(cx0, cy0, 17, 14, 0, -Math.PI / 2, -Math.PI / 2 + TAU * circle); c.stroke();
    text(c, '7', cx0, cy0 + 7, 'JB7', 18, MINT, 1);
  }
  c.restore();
}
function plant(c, x, y) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [ang, L] of [[-.5, 120], [-.15, 150], [.25, 130], [.6, 100], [-.85, 90]]) {
    const ex = x + Math.sin(ang) * L, ey = y - Math.cos(ang) * L;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(ang) * L * .3, y - L * .6, ex, ey); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke();
    c.save(); c.translate(ex, ey); c.rotate(ang); c.beginPath(); c.ellipse(0, 0, 13, 30, 0, 0, TAU); c.fillStyle = rgba([22, 72, 54]); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 2.5; c.stroke(); c.restore();
  }
  c.beginPath(); c.moveTo(x - 44, y - 6); c.lineTo(x + 44, y - 6); c.lineTo(x + 34, y + 70); c.lineTo(x - 34, y + 70); c.closePath();
  c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  c.restore();
}
function tagKey(c, x, y, rot, s, a, gl) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha *= a; c.lineJoin = 'round';
  if (gl > 0) { const g = c.createRadialGradient(0, 52, 2, 0, 52, 110); g.addColorStop(0, rgba(MINT, .34 * gl)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 52, 110, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(0, 8, 9, 0, TAU); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3; c.stroke();
  rr(c, -22, 16, 44, 74, 13); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(MINT, .95); c.lineWidth = 3.5; c.stroke();
  keyGlyph(c, 2, 52, 21, MINT, .95);
  c.restore();
}

// ── biurko (wtorek)
function deskScene(c, t) {
  const FLy = 1480;
  windowView(c, t, 120, 620, 200, 280, 'day');
  floorLine(c, FLy);
  // zegar ścienny 15:10
  const kx = 800, ky = 690;
  c.save(); c.lineCap = 'round';
  c.beginPath(); c.arc(kx, ky, 54, 0, TAU); c.fillStyle = rgba([10, 34, 26]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; c.beginPath(); c.moveTo(kx + Math.sin(an) * 42, ky - Math.cos(an) * 42); c.lineTo(kx + Math.sin(an) * 48, ky - Math.cos(an) * 48); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke(); }
  const hA = (3 + 10 / 60) / 12 * TAU, mA = (10 + (t - S.tue[0]) * .4) / 60 * TAU;
  c.strokeStyle = rgba(INK, .85); c.lineWidth = 5; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + Math.sin(hA) * 26, ky - Math.cos(hA) * 26); c.stroke();
  c.lineWidth = 3.5; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + Math.sin(mA) * 38, ky - Math.cos(mA) * 38); c.stroke();
  c.restore();
  // karteczka na ścianie – już się odkleja
  sticky(c, 790, 850, .12, .85, 1, .8);
  // biurko z boku, laptop z profilu, kubek
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  rr(c, 640, 1150, 420, 24, 6); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 7; c.beginPath(); c.moveTo(670, 1174); c.lineTo(670, FLy); c.moveTo(1030, 1174); c.lineTo(1030, FLy); c.stroke();
  // laptop zwrócony w lewo (do niego)
  rr(c, 690, 1138, 190, 12, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 2.5; c.stroke();
  c.save(); c.translate(870, 1140); c.rotate(-1.32); rr(c, 0, -8, 170, 12, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.stroke(); c.restore();
  const lg = c.createRadialGradient(800, 1070, 4, 800, 1070, 170); lg.addColorStop(0, rgba(MINT, .12)); lg.addColorStop(1, rgba(MINT, 0)); c.fillStyle = lg; c.fillRect(620, 900, 360, 260);
  // kubek
  rr(c, 940, 1094, 42, 46, 8); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(984, 1116, 11, -Math.PI / 2, Math.PI / 2); c.stroke();
  c.strokeStyle = rgba(SAGE, .28); c.lineWidth = 2.5;
  for (const kk of [0, 1]) { const ph = t * 1.6 + kk * 2; c.beginPath(); c.moveTo(952 + kk * 14, 1086); c.bezierCurveTo(944 + kk * 14 + Math.sin(ph) * 8, 1066, 962 + kk * 14 + Math.sin(ph + 1) * 8, 1050, 952 + kk * 14, 1030); c.stroke(); }
  c.restore();
}

// ── łóżko (środa 1:07)
const BED = { fx: 470, fy: 1430, k: 1.45 };
function bedBack(c, t, glint) {
  windowView(c, t, 96, 600, 190, 250, 'night');
  floorLine(c, 1480);
  // drzwi do aneksu kuchennego po prawej (ciemne)
  c.save(); c.lineJoin = 'round';
  rr(c, 818, 690, 220, 790, 4); c.fillStyle = rgba([3, 11, 8]); c.fill();
  c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 6; c.beginPath(); c.moveTo(810, 1480); c.lineTo(810, 682); c.lineTo(1046, 682); c.lineTo(1046, 1480); c.stroke();
  // półka w kuchni, ledwo widoczna
  c.strokeStyle = rgba(SAGE, .14); c.lineWidth = 3; c.beginPath(); c.moveTo(830, 1000); c.lineTo(1030, 1000); c.stroke();
  if (glint > 0) tagKey(c, 900, 920, .05, .62, glint, .9);
  c.restore();
  sticky(c, 690, 700, -.1, .72, .9, .5);
  // wezgłowie i poduszka
  c.save(); c.lineJoin = 'round';
  rr(c, 186, 860, 568, 420, 30); c.fillStyle = rgba([10, 33, 25]); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 3; c.stroke();
  rr(c, 212, 888, 516, 60, 18); c.strokeStyle = rgba(SAGE, .14); c.stroke();
  rr(c, 270, 960, 400, 150, 54); c.fillStyle = rgba([24, 66, 51]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.restore();
  // szafka nocna z zegarem po lewej
  c.save(); c.lineJoin = 'round';
  rr(c, 40, 1190, 150, 290, 8); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .25); c.beginPath(); c.moveTo(40, 1300); c.lineTo(190, 1300); c.stroke();
  rr(c, 58, 1124, 116, 66, 12); c.fillStyle = rgba([5, 16, 12]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  const cg = c.createRadialGradient(116, 1157, 4, 116, 1157, 90); cg.addColorStop(0, rgba(MINT, .16)); cg.addColorStop(1, rgba(MINT, 0)); c.fillStyle = cg; c.fillRect(20, 1060, 200, 200);
  text(c, '1:07', 116, 1172, 'JB7', 40, MINT, .95);
  c.restore();
}
function blanket(c, t) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const y0 = 1168 + Math.sin(t * TAU / 3.6) * 2;
  c.beginPath(); c.moveTo(150, y0 + 30); c.quadraticCurveTo(300, y0 - 14, 470, y0); c.quadraticCurveTo(650, y0 + 12, 790, y0 + 26);
  c.lineTo(810, 1492); c.lineTo(130, 1492); c.closePath();
  c.fillStyle = rgba(FAB); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3.5; c.stroke();
  c.strokeStyle = rgba(SAGE, .18); c.lineWidth = 3;
  c.beginPath(); c.moveTo(150, y0 + 92); c.quadraticCurveTo(470, y0 + 66, 796, y0 + 92); c.stroke();
  c.beginPath(); c.moveTo(330, y0 + 140); c.quadraticCurveTo(360, y0 + 220, 340, 1440); c.stroke();
  c.beginPath(); c.moveTo(600, y0 + 150); c.quadraticCurveTo(580, y0 + 230, 610, 1430); c.stroke();
  c.restore();
}
function phoneGlow(c, ps, a) {
  if (a <= 0) return;
  const g = c.createRadialGradient(ps.x, ps.y, 4, ps.x, ps.y, 300); g.addColorStop(0, rgba(MINT, .16 * a)); g.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = g; c.fillRect(ps.x - 300, ps.y - 300, 600, 600);
}
// ekran telefonu: przewijanie (paski) albo kłódka po dotknięciu
function phoneOverlay(c, ps, t, mode, k) {
  c.save(); rr(c, ps.x - ps.w / 2, ps.y - ps.h / 2, ps.w, ps.h, 6); c.clip();
  if (mode === 'scroll') {
    const off = ((t * 1.0) % 1) * 40;
    c.fillStyle = rgba(BG0, .22);
    for (let i = -1; i < 4; i++) c.fillRect(ps.x - ps.w / 2 + 8, ps.y - ps.h / 2 + 10 + i * 40 - off + (scrollAmt(t) * 30), ps.w - 16, 22);
  } else {
    c.fillStyle = rgba(BG0, .9 * k); c.fillRect(ps.x - ps.w / 2, ps.y - ps.h / 2, ps.w, ps.h);
    const s = ps.w * .3, ly = ps.y + 6;
    c.globalAlpha = k;
    c.strokeStyle = rgba(MINT); c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.arc(ps.x, ly - s * .55, s * .55, Math.PI, 0); c.lineTo(ps.x + s * .55, ly - s * .1); c.moveTo(ps.x - s * .55, ly - s * .1); c.lineTo(ps.x - s * .55, ly - s * .55); c.stroke();
    rr(c, ps.x - s * .85, ly - s * .15, s * 1.7, s * 1.2, 5); c.fillStyle = rgba(MINT); c.fill();
  }
  c.restore();
}
const scrollAmt = t => evAmt(TL.scrolls, t, .4);

// ── aneks kuchenny (kolejny poniedziałek)
const SHELF_Y = 900;
function kitchenScene(c, t) {
  const FLy = 1480;
  windowView(c, t, 96, 640, 200, 280, 'morning');
  sunbeam(c, 96, 640, 200, 280, .9);
  floorLine(c, FLy);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // szafki górne + półka
  rr(c, 640, 600, 400, 200, 8); c.fillStyle = rgba([10, 33, 25]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(840, 610); c.lineTo(840, 790); c.strokeStyle = rgba(SAGE, .25); c.stroke();
  for (const hx of [820, 860]) { c.beginPath(); c.moveTo(hx, 740); c.lineTo(hx, 772); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke(); }
  rr(c, 610, SHELF_Y, 440, 18, 4); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  // słoik herbaty i kubki na półce
  rr(c, 820, SHELF_Y - 96, 70, 96, 10); c.fillStyle = rgba([14, 46, 35]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  rr(c, 812, SHELF_Y - 110, 86, 18, 6); c.fillStyle = rgba(HULL); c.fill(); c.stroke();
  rr(c, 834, SHELF_Y - 66, 42, 30, 4); c.fillStyle = rgba(PAPER, .7); c.fill();
  for (const mx of [920, 980]) { rr(c, mx, SHELF_Y - 50, 40, 50, 7); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(mx + 42, SHELF_Y - 26, 10, -Math.PI / 2, Math.PI / 2); c.stroke(); }
  // blat i szafki dolne
  rr(c, 600, 1180, 480, 26, 6); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  rr(c, 616, 1206, 460, 274, 4); c.fillStyle = rgba([9, 30, 22]); c.fill(); c.strokeStyle = rgba(SAGE, .35); c.stroke();
  c.beginPath(); c.moveTo(846, 1214); c.lineTo(846, 1472); c.stroke();
  for (const hx of [826, 866]) { c.beginPath(); c.moveTo(hx, 1240); c.lineTo(hx, 1272); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke(); }
  // czajnik z parą
  c.beginPath(); c.moveTo(900, 1180); c.lineTo(912, 1090); c.quadraticCurveTo(950, 1072, 988, 1090); c.lineTo(1000, 1180); c.closePath();
  c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(912, 1110); c.lineTo(880, 1096); c.lineTo(872, 1084); c.stroke();
  c.beginPath(); c.arc(950, 1082, 30, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.strokeStyle = rgba(SAGE, .28); c.lineWidth = 3;
  for (const kk of [0, 1, 2]) { const ph = t * 1.5 + kk * 2.1; c.beginPath(); c.moveTo(870 - kk * 8, 1076); c.bezierCurveTo(850 + Math.sin(ph) * 12, 1040, 880 + Math.sin(ph + 1) * 12, 1010, 860 - kk * 6, 970); c.stroke(); }
  c.restore();
}

// ── poranek (hak)
function morningRoom(c, t) {
  windowView(c, t, 96, 640, 210, 300, 'morning');
  sunbeam(c, 96, 640, 210, 300, 1);
  floorLine(c, 1480);
  plant(c, 150, 1410);
  wallCalendar(c, 700, 640, 1, ease(prog(t, .2, .9)));
  sticky(c, 790, 990, -.05, .9, 1, 0);
}

// ── plansza: efekt nowego początku
function cake(c, x, y, s, col, a) {
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = rgba(col); c.lineWidth = 4;
  rr(c, -40, -6, 80, 40, 6); c.stroke(); rr(c, -30, -30, 60, 24, 6); c.stroke();
  c.beginPath(); c.moveTo(-40, 10); c.quadraticCurveTo(-30, 18, -20, 10); c.quadraticCurveTo(-10, 18, 0, 10); c.quadraticCurveTo(10, 18, 20, 10); c.quadraticCurveTo(30, 18, 40, 10); c.stroke();
  c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -48); c.stroke();
  c.beginPath(); c.ellipse(0, -58, 5, 9, 0, 0, TAU); c.fillStyle = rgba(col); c.fill();
  c.restore();
}
function nameScene(c, t) {
  const [a0, a1] = S.name, out = prog(t, a1 - .35, a1);
  const cards = [['TYDZIEŃ', 'PON'], ['MIESIĄC', '1'], ['URODZINY', null], ['ROK', '1.01']];
  const cw = 160, gap = 26, x0 = CX - (cards.length * cw + (cards.length - 1) * gap) / 2, y0 = 700;
  cards.forEach(([hd, big], i) => {
    const appear = ease(prog(t, a0 + .1 + i * .07, a0 + .5 + i * .07)), lit = ease(prog(t, E.cards[i], E.cards[i] + .3));
    const a = appear * (1 - out); if (a <= 0) return;
    const x = x0 + i * (cw + gap), y = y0 + (1 - appear) * 30 - lit * 10;
    c.save(); c.globalAlpha *= a;
    if (lit > 0) { const g = c.createRadialGradient(x + cw / 2, y + 110, 10, x + cw / 2, y + 110, 180); g.addColorStop(0, rgba(MINT, .18 * lit)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(x - 100, y - 80, cw + 200, 380); }
    rr(c, x, y, cw, 200, 14); c.fillStyle = rgba([10, 34, 26]); c.fill(); c.strokeStyle = rgba(lit > .5 ? MINT : SAGE, .5 + .45 * lit); c.lineWidth = 3 + lit; c.stroke();
    rr(c, x, y, cw, 46, [14, 14, 0, 0]); c.fillStyle = rgba(lit > .5 ? MINT : SAGE, .16 + .2 * lit); c.fill();
    for (const rx of [x + 18, x + cw - 18]) { c.beginPath(); c.moveTo(rx, y - 14); c.lineTo(rx, y + 8); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); }
    spaced(c, hd, x + cw / 2, y + 31, 1, 'JB7', hd.length > 7 ? 17 : 19, INK, .85);
    const col = lit > .5 ? MINT : SAGE;
    if (big) text(c, big, x + cw / 2, y + 152, 'M8', fit(c, big, 'M8', 66, cw - 44), col, .55 + .45 * lit);
    else cake(c, x + cw / 2, y + 128, 1, col, .55 + .45 * lit);
    c.restore();
  });
  const fa = ease(prog(t, E.facts, E.facts + .5)) * (1 - out);
  text(c, 'Wtedy częściej idziemy na siłownię', CX, 1050 + (1 - fa) * 14, 'M6', fit(c, 'Wtedy częściej idziemy na siłownię', 'M6', 46, 760), INK, fa);
  text(c, 'i szukamy „diety”.', CX, 1112 + (1 - fa) * 14, 'M6', fit(c, 'Wtedy częściej idziemy na siłownię', 'M6', 46, 760), INK, fa);
  const sa = ease(prog(t, E.source, E.source + .5)) * (1 - out);
  c.save(); c.globalAlpha *= sa; c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 2; c.beginPath(); c.moveTo(CX - 120, 1222); c.lineTo(CX + 120, 1222); c.stroke(); c.restore();
  text(c, 'H. Dai, K. Milkman, J. Riis', CX, 1278, 'JB5', 30, SAGE, sa);
  text(c, 'Management Science, 2014', CX, 1322, 'JB5', 26, DIM, sa);
}

// ════════════════ KLATKA
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  const night = (t >= S.wed[0] && t < S.wed[1]) || (t >= S.wed2[0] && t < S.end[0]) ? 1 : 0;
  background(ctx, night);
  const worldA = 1 - ease(prog(t, S.end[0] - .35, S.end[0] - .02));

  // ── 1. PON 7:30 – postanowienie (hak)
  if (t < S.hook[1]) {
    ctx.save();
    camera(ctx, [520, 1080], [520, 1080], lerp(1.0, 1.035, ease(prog(t, 0, S.hook[1]))));
    morningRoom(ctx, t);
    const p = prog(t, E.focus, E.focus + .22);
    const B = blinkOn(t) ? 'point/down' : 'point/focused';
    charX(ctx, 'point/happy', B, p, 470, 1470, 1.3, t);
    ctx.restore();
  }

  // ── 2. WT 15:10 – „tylko na chwilę”
  if (t >= S.tue[0] && t < S.tue[1]) {
    ctx.save();
    camera(ctx, [540, 1080], [540, 1080], lerp(1.02, 1.05, prog(t, S.tue[0], S.tue[1])));
    deskScene(ctx, t);
    const p = prog(t, E.tuePhone - .1, E.tuePhone + .15);
    charX(ctx, 'sit/focused/chair', 'sitphone/sheepish/chair', p, 410, 1470, 1.38, t);
    if (p >= 1) { const ps = phoneScreen(410, 1470, 1.38); phoneOverlay(ctx, ps, t, 'scroll', 1); }
    ctx.restore();
  }

  // ── 3. ŚR 1:07 – „od następnego”
  if (t >= S.wed[0] && t < S.wed[1]) {
    ctx.save();
    camera(ctx, [470, 1100], [470, 1100], lerp(1.0, 1.04, prog(t, S.wed[0], S.wed[1])));
    bedBack(ctx, t, 0);
    const ps = phoneScreen(BED.fx, BED.fy, BED.k);
    phoneGlow(ctx, ps, .9 + .1 * scrollAmt(t));
    drawChar(ctx, 'sitphone/tired', BED.fx, BED.fy, BED.k, t);
    phoneOverlay(ctx, ps, t, 'scroll', 1);
    blanket(ctx, t);
    ctx.restore();
  }

  // ── 4. Plansza: efekt nowego początku (źródło)
  if (t >= S.name[0] && t < S.name[1]) nameScene(ctx, t);

  // ── 5. Kolejny PON 7:30 – klucz zostaje w kuchni
  if (t >= S.kitchen[0] && t < S.kitchen[1]) {
    ctx.save();
    camera(ctx, [540, 1080], [540, 1080], lerp(1.0, 1.03, prog(t, S.kitchen[0], S.kitchen[1])));
    kitchenScene(ctx, t);
    const fx = 440, fy = 1470, k = 1.3;
    const up = ease(prog(t, E.keyUp - .15, E.keyUp + .15)), down = ease(prog(t, E.keyDown, E.keyDown + .3));
    const hStand = toCanvas(handAt('stand', 'r'), fx, fy, k), hReach = toCanvas(handAt('reach', 'r'), fx, fy, k);
    const placed = t >= E.keyPlace;
    // klucz na półce (pod postacią nie – półka jest z boku, więc rysujemy przed postacią)
    const shelfPos = [hReach[0] + 6, SHELF_Y - 88];
    let key;
    if (!placed) {
      const lift = ease(prog(t, E.keyUp - .2, E.keyPlace - .05));
      const hp = lerp2(hStand, hReach, lift);
      key = { x: hp[0], y: hp[1] - 6 + lerp(0, -4, lift), rot: .12 * Math.sin(t * 5) * (1 - lift), gl: .35 };
    } else {
      const d = t - E.keyPlace;
      key = { x: shelfPos[0], y: shelfPos[1] + Math.min(0, -10 + d * 80), rot: .05 * Math.exp(-d * 4) * Math.sin(d * 18), gl: .5 + .5 * Math.exp(-d * 1.5) };
    }
    const nod = ease(prog(t, E.nod, E.nod + .2));
    let A = 'stand/focused', Bk = 'reach/focused', p = up;
    if (t >= E.keyDown) { A = 'reach/focused'; Bk = 'stand/happy'; p = down; }
    if (t < E.keyUp - .15 && blinkOn(t)) A = 'stand/down';
    charX(ctx, A, Bk, p, fx, fy - nod * 4 * (1 - prog(t, E.nod + .25, E.nod + .45)), k, t);
    tagKey(ctx, key.x, key.y, key.rot, 1, 1, key.gl);
    ctx.restore();
  }

  // ── 6. Kolejna ŚR 1:07 – kłódka, „Kto to wymyślił?” – „Ty. W poniedziałek.”
  if (t >= S.wed2[0] && t < S.end[0] + .1) {
    ctx.save(); ctx.globalAlpha = worldA;
    camera(ctx, [470, 1100], [500, 1100], lerp(1.04, 1.09, ease(prog(t, S.wed2[0], S.end[0]))));
    const sleep = ease(prog(t, E.sleep, E.sleep + .6));
    bedBack(ctx, t, .25 + .75 * ease(prog(t, E.punch, E.punch + .5)) * (1 - .3 * sleep));
    const ps = phoneScreen(BED.fx, BED.fy, BED.k);
    const drop = prog(t, E.punch - .05, E.punch + .2);
    phoneGlow(ctx, ps, (1 - drop) * (t < E.lock ? 1 : .55));
    const lockK = ease(prog(t, E.lock, E.lock + .2));
    let A, Bk, p;
    if (t < E.punch - .05) { A = 'sitphone/tired'; Bk = 'sitphone/surprised'; p = prog(t, E.lock + .02, E.lock + .2); }
    else if (t < E.sleep) { A = 'sitphone/surprised'; Bk = blinkOn(t) ? 'sit/down' : 'sit/sheepish'; p = drop; }
    else { A = 'sit/sheepish'; Bk = 'sit/happy'; p = prog(t, E.sleep, E.sleep + .25); }
    drawCharBed(ctx, A, Bk, p, t);
    if (drop < 1) { ctx.save(); ctx.globalAlpha *= 1 - drop; phoneOverlay(ctx, ps, t, t < E.lock ? 'scroll' : 'lock', lockK); ctx.restore(); }
    // dotknięcie ekranu
    if (t >= E.tap && t < E.tap + .5) { const d = (t - E.tap) / .5; ctx.strokeStyle = rgba(MINT, .7 * (1 - d)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ps.x, ps.y - 10, 10 + d * 40, 0, TAU); ctx.stroke(); }
    blanket(ctx, t);
    // telefon odłożony na kołdrę, ekran gaśnie
    if (drop > 0) {
      ctx.save(); ctx.globalAlpha *= drop; ctx.translate(600, 1236); ctx.rotate(-.08);
      rr(ctx, -46, -10, 92, 18, 6); ctx.fillStyle = rgba([7, 26, 19]); ctx.fill(); ctx.strokeStyle = rgba(SAGE, .8); ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = rgba(MINT, .7 * (1 - sleep)); ctx.beginPath(); ctx.moveTo(-38, -11); ctx.lineTo(38, -11); ctx.stroke();
      ctx.restore();
    }
    // światło gaśnie, zostaje zegar i księżyc
    if (sleep > 0) { ctx.fillStyle = rgba(BG0, .32 * sleep); ctx.fillRect(-200, 0, W + 400, H); }
    ctx.restore();
  }

  // ── teksty
  if (t < S.hook[1]) {
    const out = prog(t, S.hook[1] - .35, S.hook[1]);
    label(ctx, 'PON · 7:30', 1 - out);
    headline(ctx, t, 0, S.hook[1], 'Od poniedziałku.', 'Tym razem naprawdę.', { instant: true, size: 90 });
  }
  if (t >= S.tue[0] && t < S.tue[1]) {
    const [a0, a1] = S.tue; label(ctx, 'WT · 15:10', prog(t, a0, a0 + .3) * (1 - prog(t, a1 - .35, a1)));
    headline(ctx, t, a0, a1, 'Wtorek.', '„Tylko na chwilę.”', { size: 92, l2at: E.tuePhone });
  }
  if (t >= S.wed[0] && t < S.wed[1]) {
    const [a0, a1] = S.wed; label(ctx, 'ŚR · 1:07', prog(t, a0, a0 + .3) * (1 - prog(t, a1 - .35, a1)));
    headline(ctx, t, a0, a1, 'Środa.', '„Od następnego.”', { size: 92, l2at: E.wedL2 });
  }
  if (t >= S.name[0] && t < S.name[1]) {
    const [a0, a1] = S.name; label(ctx, 'TO MA NAZWĘ', prog(t, a0, a0 + .3) * (1 - prog(t, a1 - .35, a1)));
    headline(ctx, t, a0, a1, 'Efekt nowego', 'początku.', { size: 96, l2at: a0 + .25 });
  }
  if (t >= S.kitchen[0] && t < S.kitchen[1]) {
    const [a0, a1] = S.kitchen; label(ctx, 'PON · 7:30', prog(t, a0, a0 + .3) * (1 - prog(t, a1 - .35, a1)));
    headline(ctx, t, a0, a1, 'Tym razem klucz', 'zostaje w kuchni.', { size: 88, l2at: E.keyPlace });
  }
  if (t >= S.wed2[0] && t < S.wed2[1]) {
    const [a0, a1] = S.wed2; label(ctx, 'ŚR · 1:07', prog(t, a0, a0 + .3) * (1 - prog(t, a1 - .35, a1)));
    headline(ctx, t, E.ask, a1, '„Kto to wymyślił?”', 'Ty. W poniedziałek.', { size: 88, l2at: E.punch });
  }
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  // krótkie przyciemnienie przy cięciu między scenami (łagodne przejście)
  for (const cu of TL.cues.slice(0, -1)) { const d = Math.abs(t - cu); if (d < .12) { ctx.fillStyle = rgba(BG0, .55 * (1 - d / .12)); ctx.fillRect(0, 0, W, H); } }
  ctx.restore();
}
function drawCharBed(c, A, B, p, t) { charX(c, A, B, p, BED.fx, BED.fy, BED.k, t); }

// ── plansza końcowa (styl v2) – cała widoczna w ≤ 0,6 s
function endCard(c, t) {
  const [a0] = S.end, lt = t - a0, out = prog(t, DUR - .4, DUR);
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
