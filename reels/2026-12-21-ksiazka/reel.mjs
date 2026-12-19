// Key to Focus – rolka „Książka” (format C: ilustrowana mini-scenka, styl v2, stała obsada: ON)
// Pomysł wybrany przez Dawida 19.12 (nr 1 z panelu).
// Jedno zdanie: On sięga w łóżku po telefon, klucz został w kuchni, więc zasypia z książką.
// Plansze: „Zasypiałem z telefonem. / Wczoraj zasnąłem z książką.” → „Klucz został w kuchni.”
//          → „Nie chciało mi się wstawać.” → „Doczytałem do dwunastej strony.” → „Pierwszy raz od miesięcy / nie zaspałem.”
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
const WOOD = [18, 54, 41], WOOD_D = [12, 38, 29], PAPER = [214, 238, 227];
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
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 2112; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();
let seed = 1221; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const font = (c, fam, size) => { c.font = `${size}px ${fam}`; };
function fit(c, str, fam, max, maxW) { font(c, fam, max); const w = c.measureText(str).width; return w > maxW ? Math.floor(max * maxW / w) : max; }
function text(c, str, x, y, fam, size, col, a = 1, align = 'center') { if (a <= 0) return; c.save(); font(c, fam, size); c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = rgba(col, a); c.fillText(str, x, y); c.restore(); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function camera(c, P, Q, s, rot = 0) { c.translate(Q[0], Q[1]); c.rotate(rot); c.scale(s, s); c.translate(-P[0], -P[1]); }
function background(c, morning = 0) {
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(540, 1040, 60, 540, 1040, 1150); g.addColorStop(0, rgba(BG1)); g.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (morning > 0) { const m = c.createRadialGradient(240, 700, 40, 240, 700, 1300); m.addColorStop(0, rgba(SAGE, .22 * morning)); m.addColorStop(1, rgba(SAGE, 0)); c.fillStyle = m; c.fillRect(0, 0, W, H); }
}
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}
// plansze: wspólny rozmiar dla grupy wierszy; at ≤ 0 = widoczne od pierwszej klatki
function lines(c, t, a1, rows, max = 86, opt = {}) {
  const out = prog(t, a1 - .25, a1);
  let s = max; for (const [str] of rows) s = Math.min(s, fit(c, str, 'M8', max, opt.maxW || 760));
  rows.forEach(([str, at, col, y]) => {
    const p = at <= 0 ? 1 : ease(prog(t, at, at + .3));
    const a = p * (1 - out); if (a <= 0) return;
    text(c, str, CX, y + (1 - p) * 14 - out * 8, 'M8', s, col, a);
  });
}
const blinkOn = t => TL.blinks.some(b => t >= b && t < b + .13);
const inS = (t, k) => t >= S[k][0] && t < S[k][1];

// ════════════════ OBSADA: ON (wygląd wyłącznie z engine/cast/cast.mjs)
const WHO = 'on';
const IMG = {};
async function loadCast() {
  const want = [
    ['sit', 'neutral'], ['sit', 'down'], ['sit', 'thinking'], ['sit', 'sheepish'], ['sit', 'happy'], ['sit', 'tired'],
    ['sitphone', 'down'], ['sitreach', 'happy'],
    ['sithold', 'neutral'], ['sithold', 'happy'], ['sithold', 'tired'], ['sithold', 'down'],
  ];
  for (const [pose, expr] of want) {
    const key = `${pose}/${expr}`;
    IMG[key] = await loadImage(Buffer.from(castSVG(WHO, { pose, expr, width: 1380, height: 2460, id: key.replace(/\//g, '_') })));
  }
}
const breath = t => 1 + .005 * (1 + Math.sin(t * TAU / 3.6));
let LEAN = 0;
function drawChar(c, key, fx, fy, k, t, a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(fx, fy);
  if (LEAN) { c.translate(0, -300); c.rotate(LEAN); c.translate(0, 300); }
  c.scale(1, breath(t));
  c.drawImage(IMG[key], -230 * k, -800 * k, 460 * k, 820 * k); c.restore();
}
function charX(c, A, B, p, fx, fy, k, t) {
  if (p <= 0) return drawChar(c, A, fx, fy, k, t);
  if (p >= 1) return drawChar(c, B, fx, fy, k, t);
  drawChar(c, A, fx, fy, k, t, Math.min(1, 2 * (1 - p)));
  drawChar(c, B, fx, fy, k, t, Math.min(1, 2 * p));
}
const hand = (pose, side, fx, fy, k, t) => { const h = castHands(WHO, pose)[side]; return [fx + h[0] * k, fy + h[1] * k * breath(t)]; };

// ════════════════ SYPIALNIA
const FX = 470, FY = 1560, K = 1.4;
const HEAD = { x: FX, y: FY + (-568 + 248 * .36) * K, r: 90 * K };   // środek głowy w pozie siedzącej
const STARS = Array.from({ length: 14 }, () => [rnd(), rnd() * .55]);
function bedroomWindow(c, x, y, w, h, morning, t) {
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba(morning ? [40, 110, 86] : [6, 22, 16])); g.addColorStop(1, rgba(morning ? [120, 200, 168] : [13, 42, 32]));
  c.fillStyle = g; c.fillRect(x, y, w, h);
  if (!morning) {
    for (const [a, b] of STARS) { c.fillStyle = rgba(INK, .5 + .3 * Math.sin(t * 2 + a * 9)); c.fillRect(x + a * w, y + b * h, 3, 3); }
    const mx = x + w * .68, my = y + h * .24, mg = c.createRadialGradient(mx, my, 8, mx, my, 100); mg.addColorStop(0, rgba(PAPER, .3)); mg.addColorStop(1, rgba(PAPER, 0));
    c.fillStyle = mg; c.fillRect(x, y, w, h); c.beginPath(); c.arc(mx, my, 26, 0, TAU); c.fillStyle = rgba(PAPER, .92); c.fill();
  } else {
    const sx = x + w * .35, sy = y + h * .62, sg = c.createRadialGradient(sx, sy, 10, sx, sy, 180); sg.addColorStop(0, rgba(PAPER, .95)); sg.addColorStop(.25, rgba(PAPER, .5)); sg.addColorStop(1, rgba(PAPER, 0));
    c.fillStyle = sg; c.fillRect(x, y, w, h);
  }
  c.fillStyle = rgba(morning ? [24, 78, 60] : [9, 31, 23]); c.fillRect(x - 10, y + h * .62, w * .5, h); c.fillRect(x + w * .58, y + h * .7, w * .5, h);
  c.restore();
  c.strokeStyle = rgba(SAGE, .42); c.lineWidth = 7; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke();
  c.fillStyle = rgba(WOOD); rr(c, x - 20, y + h, w + 40, 18, 6); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 3; c.stroke();
}
function headboard(c) {
  c.fillStyle = rgba(WOOD); rr(c, 140, 960, 660, 640, [40, 40, 0, 0]); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 5; c.stroke();
  c.strokeStyle = rgba(SAGE, .12); c.lineWidth = 3; rr(c, 180, 1000, 580, 260, 24); c.stroke();
  // poduszka
  c.fillStyle = rgba([26, 80, 62]); rr(c, 250, 1080, 440, 190, 70); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 4; c.stroke();
}
function blanket(c, t) {
  const top = 1300;
  c.beginPath(); c.moveTo(110, 1650);
  c.lineTo(110, top + 40);
  c.bezierCurveTo(230, top - 10, 330, top + 30, 470, top + 6);
  c.bezierCurveTo(610, top - 18, 720, top + 30, 830, top + 30);
  c.lineTo(830, 1650); c.closePath();
  c.fillStyle = rgba([20, 66, 51]); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 5; c.stroke();
  // fałdy i wywinięcie
  c.strokeStyle = rgba(SAGE, .18); c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(130, top + 90); c.bezierCurveTo(300, top + 60, 600, top + 110, 810, top + 80); c.stroke();
  for (const [x0, y0, x1, y1] of [[300, top + 150, 360, top + 300], [600, top + 140, 560, top + 290], [450, top + 200, 470, top + 330]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + 30, (y0 + y1) / 2, x1, y1); c.stroke(); }
}
function nightstand(c, t, clock, phoneHere, ring) {
  const x = 930, top = 1290;
  c.fillStyle = rgba(WOOD); rr(c, x - 110, top, 220, 330, 10); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 4; c.stroke();
  c.strokeStyle = rgba(SAGE, .25); c.lineWidth = 3; rr(c, x - 90, top + 40, 180, 110, 6); c.stroke(); c.beginPath(); c.arc(x, top + 95, 7, 0, TAU); c.stroke();
  // budzik
  const cx = x - 30, cy = top - 56;
  let wob = 0; if (ring > 0) wob = .06 * Math.sin(t * 60) * ring;
  c.save(); c.translate(cx, cy + 50); c.rotate(wob); c.translate(-cx, -(cy + 50));
  rr(c, cx - 74, cy - 6, 148, 60, 14); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke();
  text(c, clock, cx, cy + 38, 'JB7', 36, MINT, .95);
  c.restore();
  if (ring > 0) {
    c.strokeStyle = rgba(MINT, .7 * ring); c.lineWidth = 5; c.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(cx + s * 70, cy + 22, 30 + i * 22, s < 0 ? Math.PI * .75 : -Math.PI * .25, s < 0 ? Math.PI * 1.25 : Math.PI * .25); c.stroke(); }
  }
  // telefon leżący na szafce
  if (phoneHere) {
    rr(c, x + 30, top - 18, 80, 16, 6); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  }
}
function bedroom(c, t, o = {}) {
  bedroomWindow(c, 110, 520, 250, 330, !!o.morning, t);
  headboard(c);
}

// ════════════════ KSIĄŻKA
function openBook(c, x, y, s, rot, t, flip = -1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  // okładka pod spodem
  c.beginPath(); c.moveTo(-118, -6); c.lineTo(0, 8); c.lineTo(118, -6); c.lineTo(118, 96); c.lineTo(0, 110); c.lineTo(-118, 96); c.closePath();
  c.fillStyle = rgba([26, 90, 68]); c.fill(); c.strokeStyle = rgba(MINT, .8); c.lineWidth = 4; c.stroke();
  // kartki
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(sd * 60, -14, sd * 110, -8); c.lineTo(sd * 110, 90); c.quadraticCurveTo(sd * 60, 82, 0, 100); c.closePath();
    c.fillStyle = rgba(PAPER); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 2; c.stroke();
    c.strokeStyle = rgba([60, 110, 92], .5); c.lineWidth = 3;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(sd * 16, 14 + i * 12); c.lineTo(sd * (96 - (i % 3) * 8), 10 + i * 12); c.stroke(); }
  }
  // przewracana kartka
  if (flip >= 0 && flip <= 1) {
    const sx = Math.cos(flip * Math.PI);
    c.save(); c.scale(sx, 1);
    c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(60, -22, 110, -12); c.lineTo(110, 86); c.quadraticCurveTo(60, 76, 0, 100); c.closePath();
    c.fillStyle = rgba(PAPER, .97); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 2; c.stroke(); c.restore();
  }
  c.beginPath(); c.moveTo(0, 2); c.lineTo(0, 100); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 2; c.stroke();
  c.restore();
}
// książka rozłożona grzbietem do góry na twarzy (zakrywa oczy, widać usta)
function bookOnFace(c, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  for (const sd of [-1, 1]) {   // brzegi kartek pod okładką
    c.beginPath(); c.moveTo(sd * 8, 64); c.lineTo(sd * 146, 58); c.lineTo(sd * 146, 68); c.lineTo(sd * 8, 76); c.closePath();
    c.fillStyle = rgba(PAPER, .95); c.fill();
  }
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(sd * 8, -66); c.lineTo(sd * 152, -54); c.lineTo(sd * 150, 60); c.lineTo(sd * 8, 66); c.closePath();
    c.fillStyle = rgba(sd < 0 ? [24, 84, 64] : [30, 98, 74]); c.fill(); c.strokeStyle = rgba(MINT, .85); c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
  }
  rr(c, -10, -70, 20, 142, 6); c.fillStyle = rgba([16, 58, 44]); c.fill(); c.strokeStyle = rgba(MINT, .85); c.lineWidth = 3; c.stroke();
  c.fillStyle = rgba(MINT, .5); c.fillRect(40, -22, 80, 8); c.fillRect(40, -6, 56, 6);
  c.restore();
}
function closedBookUnused(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  rr(c, -100, -26, 200, 52, 8); c.fillStyle = rgba([26, 90, 68]); c.fill(); c.strokeStyle = rgba(MINT, .8); c.lineWidth = 4; c.stroke();
  c.fillStyle = rgba(PAPER, .85); c.fillRect(-92, 6, 184, 12);
  c.restore();
}
function zzz(c, t) {
  for (let i = 0; i < 3; i++) {
    const tt = t - (E.zzz + i * .3); if (tt < 0) continue;
    const p = (tt % 1.2) / 1.2;
    text(c, 'z', HEAD.x + 110 + i * 30 + p * 40, HEAD.y - 120 - i * 40 - p * 60, 'M8', 60 + i * 14, MINT, .9 * Math.sin(p * Math.PI));
  }
}

// ── telefon w zbliżeniu: uproszczony ekran blokady Key to Focus – duża kłódka i „Zablokowane”
const PH = { x: 470 - 285, y: 600, w: 570, h: 1000, b: 16 };
function lockIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = rgba(MINT); c.lineWidth = 22; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-48, -10); c.lineTo(-48, -62); c.arc(0, -62, 48, Math.PI, 0); c.lineTo(48, -10); c.stroke();
  rr(c, -78, -18, 156, 124, 22); c.fillStyle = rgba(MINT); c.fill();
  c.beginPath(); c.arc(0, 30, 16, 0, TAU); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.fillRect(-6, 34, 12, 34);
  c.restore();
}
function phoneBig(c, t) {
  const { x, y, w, h, b } = PH, sx = x + b, sy = y + b, sw = w - 2 * b, sh = h - 2 * b;
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 50; c.shadowOffsetY = 24; rr(c, x, y, w, h, 66); c.fillStyle = rgba([7, 22, 16]); c.fill(); c.restore();
  rr(c, x, y, w, h, 66); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 5; c.stroke();
  c.save(); rr(c, sx, sy, sw, sh, 52); c.clip();
  c.fillStyle = rgba([9, 26, 20]); c.fillRect(sx, sy, sw, sh);
  const la = ease(prog(t, E.lock - .06, E.lock + .16));
  c.globalAlpha = la;
  text(c, '23:31', sx + sw / 2, sy + 110, 'JB7', 54, SAGE, .8);
  const bx0 = sx + 50, bx1 = sx + sw - 50, by0 = sy + 200, by1 = sy + 790, L = 70, R = 30;
  c.strokeStyle = rgba(MINT, .9); c.lineWidth = 7; c.lineCap = 'round';
  for (const [cx, cy, dx, dy] of [[bx0, by0, 1, 1], [bx1, by0, -1, 1], [bx1, by1, -1, -1], [bx0, by1, 1, -1]]) {
    c.beginPath(); c.moveTo(cx, cy + dy * L); c.lineTo(cx, cy + dy * R); c.quadraticCurveTo(cx, cy, cx + dx * R, cy); c.lineTo(cx + dx * L, cy); c.stroke();
  }
  const pop = back(prog(t, E.lock, E.lock + .32));
  lockIcon(c, sx + sw / 2, sy + 400, .9 * lerp(.7, 1, pop));
  text(c, 'Zablokowane', sx + sw / 2, sy + 600, 'M8', 78, MINT, 1);
  text(c, 'Instagram', sx + sw / 2, sy + 690, 'M6', 48, INK, .92);
  c.globalAlpha = 1;
  const g = c.createLinearGradient(sx, sy, sx + sw, sy + sh * .6); g.addColorStop(0, rgba(INK, .05)); g.addColorStop(.5, rgba(INK, 0)); c.fillStyle = g; c.fillRect(sx, sy, sw, sh);
  c.restore();
  rr(c, x + w / 2 - 50, y + 26, 100, 22, 11); c.fillStyle = rgba(BG0); c.fill();
  for (const [hx, hy] of [[x - 6, y + h - 260], [x + w + 6, y + h - 300]]) { c.beginPath(); c.arc(hx, hy, 44, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 4; c.stroke(); }
}

// ── kuchnia nocą: daleko, na blacie świeci klucz
function kitchen(c, t) {
  c.fillStyle = rgba([6, 20, 15]); c.fillRect(-200, 0, 1500, 2000);
  // okno z księżycem
  c.save(); rr(c, 90, 560, 230, 300, 8); c.clip(); c.fillStyle = rgba([8, 28, 21]); c.fillRect(90, 560, 230, 300);
  c.beginPath(); c.arc(250, 630, 24, 0, TAU); c.fillStyle = rgba(PAPER, .85); c.fill(); c.restore();
  c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 6; rr(c, 90, 560, 230, 300, 8); c.stroke();
  const mg = c.createLinearGradient(200, 860, 520, 1300); mg.addColorStop(0, rgba(PAPER, .08)); mg.addColorStop(1, rgba(PAPER, 0));
  c.fillStyle = mg; c.beginPath(); c.moveTo(90, 860); c.lineTo(320, 860); c.lineTo(640, 1260); c.lineTo(260, 1260); c.closePath(); c.fill();
  // szafki górne
  for (let i = 0; i < 3; i++) { rr(c, 370 + i * 160, 560, 150, 250, 8); c.fillStyle = rgba([12, 38, 29]); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 3; c.stroke(); }
  // lodówka
  rr(c, 880, 520, 230, 1080, 14); c.fillStyle = rgba([14, 44, 34]); c.fill(); c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 4; c.stroke();
  c.beginPath(); c.moveTo(880, 900); c.lineTo(1110, 900); c.stroke();
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(905, 960); c.lineTo(905, 1060); c.stroke();
  // blat i szafki dolne
  c.fillStyle = rgba(WOOD); c.fillRect(-20, 1230, 900, 34); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.strokeRect(-20, 1230, 900, 34);
  for (let i = 0; i < 4; i++) { rr(c, 0 + i * 220, 1280, 206, 320, 8); c.fillStyle = rgba([11, 34, 26]); c.fill(); c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 3; c.stroke(); }
  // mikrofala z zegarem
  rr(c, 640, 1090, 210, 140, 12); c.fillStyle = rgba([10, 30, 23]); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 4; c.stroke();
  text(c, '23:31', 790, 1190, 'JB7', 30, MINT, .85);
  // kubek
  rr(c, 160, 1160, 60, 70, 8); c.fillStyle = rgba([20, 64, 50]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  // klucz: tag NFC na kółku, świeci
  const pul = .6 + .3 * Math.sin((t - E.keyglow) * 5);
  const kx = 430, ky = 1212;
  const g = c.createRadialGradient(kx, ky - 10, 6, kx, ky - 10, 220); g.addColorStop(0, rgba(MINT, .34 * pul)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(kx - 240, ky - 240, 480, 480);
  c.beginPath(); c.arc(kx - 74, ky - 10, 22, 0, TAU); c.strokeStyle = rgba(SAGE, .95); c.lineWidth = 6; c.stroke();
  c.beginPath(); c.ellipse(kx, ky - 12, 66, 28, 0, 0, TAU); c.fillStyle = rgba([14, 60, 44]); c.fill(); c.strokeStyle = rgba(MINT); c.lineWidth = 6; c.stroke();
  c.save(); c.translate(kx, ky - 12); c.scale(1, .45); keyGlyph(c, 0, 0, 62, MINT, 1); c.restore();
  floorTile(c, 1600);
}
function floorTile(c, FLy) {
  const fg = c.createLinearGradient(0, FLy, 0, FLy + 420); fg.addColorStop(0, rgba([8, 26, 19])); fg.addColorStop(1, rgba(BG0));
  c.fillStyle = fg; c.fillRect(-400, FLy, 1900, 800);
  c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-400, FLy); c.lineTo(1500, FLy); c.stroke();
}

// ════════════════ KLATKA
function clockAt(t) {
  if (t < S.lock[0]) return '23:30';
  if (t < S.read[0]) return '23:32';
  if (t < S.read[0] + 1.3) return '23:41';
  if (t < S.sleep[0]) return '23:58';
  if (t < S.morning[0]) return '00:06';
  return '07:00';
}
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  const morning = inS(t, 'morning') ? ease(prog(t, S.morning[0], S.morning[0] + .5)) : 0;
  background(ctx, morning);

  const bedScene = inS(t, 'hook') || inS(t, 'lazy') || inS(t, 'read') || inS(t, 'sleep') || inS(t, 'morning');
  if (bedScene) {
    ctx.save();
    // lekki najazd w każdej scenie łóżka
    const [s0, s1] = ['hook', 'lazy', 'read', 'sleep', 'morning'].map(k => S[k]).find(([a, b]) => t >= a && t < b);
    camera(ctx, [470, 1180], [470, 1180], lerp(1.0, 1.05, ease(prog(t, s0, s1))));
    bedroom(ctx, t, { morning: inS(t, 'morning') });
    const ring = inS(t, 'morning') ? (1 - prog(t, E.alarm + .9, E.alarm + 1.1)) * prog(t, E.alarm, E.alarm + .05) : 0;
    const phoneHere = !(inS(t, 'hook') && t >= E.pickup);
    nightstand(ctx, t, clockAt(t), phoneHere, ring);

    let key;
    if (inS(t, 'hook')) {
      if (t < E.pickup) key = blinkOn(t) ? 'sit/down' : 'sit/tired';
      else charX(ctx, 'sit/tired', 'sitphone/down', prog(t, E.pickup, E.pickup + .2), FX, FY, K, t);
      if (t >= E.pickup) {   // poświata telefonu na twarzy
        const pg = ctx.createRadialGradient(FX, HEAD.y + 140, 10, FX, HEAD.y + 140, 260); pg.addColorStop(0, rgba(MINT, .16)); pg.addColorStop(1, rgba(MINT, 0)); ctx.fillStyle = pg; ctx.fillRect(FX - 300, HEAD.y - 200, 600, 600);
      }
    } else if (inS(t, 'lazy')) {
      if (t < E.sheep) key = blinkOn(t) ? 'sit/down' : 'sit/thinking';
      else charX(ctx, 'sit/thinking', 'sit/sheepish', prog(t, E.sheep, E.sheep + .2), FX, FY, K, t);
    } else if (inS(t, 'read')) {
      if (t < E.bookup) charX(ctx, 'sit/sheepish', 'sithold/neutral', prog(t, S.read[0], E.bookup), FX, FY, K, t);
      else if (t < E.page1) key = blinkOn(t) ? 'sithold/down' : 'sithold/neutral';
      else if (t < E.drowsy) charX(ctx, 'sithold/neutral', 'sithold/happy', prog(t, E.page1, E.page1 + .2), FX, FY, K, t);
      else if (t < E.eyes) charX(ctx, 'sithold/happy', 'sithold/tired', prog(t, E.drowsy, E.drowsy + .2), FX, FY, K, t);
      else charX(ctx, 'sithold/tired', 'sithold/down', prog(t, E.eyes, E.eyes + .2), FX, FY, K, t);
    } else if (inS(t, 'sleep')) {
      LEAN = -.07 * ease(prog(t, S.sleep[0], S.sleep[0] + .5)); key = 'sit/down';
    } else if (inS(t, 'morning')) {
      LEAN = -.07 * (1 - ease(prog(t, E.alarm + .1, E.alarm + .35)));
      if (t < E.alarm + .15) key = 'sit/down';
      else if (t < E.stretch) charX(ctx, 'sit/down', 'sit/neutral', prog(t, E.alarm + .15, E.alarm + .3), FX, FY, K, t);
      else if (t < E.stretch + .9) charX(ctx, 'sit/neutral', 'sitreach/happy', prog(t, E.stretch, E.stretch + .2), FX, FY, K, t);
      else charX(ctx, 'sitreach/happy', 'sit/happy', prog(t, E.stretch + .9, E.stretch + 1.1), FX, FY, K, t);
    }
    if (key) drawChar(ctx, key, FX, FY, K, t);
    LEAN = 0;

    // książka w dłoniach (czytanie)
    if (inS(t, 'read') && t >= E.bookup - .1) {
      const a = prog(t, E.bookup - .1, E.bookup + .1);
      const L = hand('sithold', 'l', FX, FY, K, t), R = hand('sithold', 'r', FX, FY, K, t);
      const bx = (L[0] + R[0]) / 2, by = (L[1] + R[1]) / 2 - 128;
      const droop = ease(prog(t, E.eyes, S.read[1])) * .35;
      let flip = -1; for (const pe of [E.page1, E.page2]) if (t >= pe && t < pe + .35) flip = (t - pe) / .35;
      ctx.save(); ctx.globalAlpha = a; openBook(ctx, bx, by + droop * 120, 1.35, droop, t, flip); ctx.restore();
      for (const P of [L, R]) { ctx.beginPath(); ctx.arc(P[0] + (P[0] < bx ? -60 : 60), P[1] + droop * 60 + 4, 15 * K, 0, TAU); ctx.fillStyle = rgba(SAGE); ctx.fill(); ctx.strokeStyle = rgba(SAGE, .9); ctx.lineWidth = 3; ctx.stroke(); }
    }
    blanket(ctx, t);
    // po zaśnięciu książka leży otwarta na kołdrze
    if (inS(t, 'sleep') || inS(t, 'morning')) openBook(ctx, FX + 40, 1318, 1.25, .16, t);
    if (inS(t, 'sleep')) zzz(ctx, t);
    ctx.restore();
    if (inS(t, 'sleep')) { ctx.fillStyle = rgba(BG0, .35 * ease(prog(t, S.sleep[0], S.sleep[0] + .4))); ctx.fillRect(0, 0, W, H); }
  }

  if (inS(t, 'lock')) {
    ctx.save(); const s = lerp(1.0, 1.03, ease(prog(t, S.lock[0], S.lock[1]))); camera(ctx, [470, 1100], [470, 1100], s);
    phoneBig(ctx, t); ctx.restore();
  }
  if (inS(t, 'kitchen')) {
    ctx.save(); camera(ctx, [440, 1190], [470, 1330], lerp(1.05, 1.3, ease(prog(t, S.kitchen[0], S.kitchen[1])))); kitchen(ctx, t); ctx.restore();
  }

  // ── plansze
  if (inS(t, 'hook')) lines(ctx, t, S.hook[1], [['Zasypiałem z telefonem.', 0, INK, 330], ['Wczoraj zasnąłem z książką.', 0, MINT, 430]], 76);
  if (t >= S.lock[0] && t < S.kitchen[1]) lines(ctx, t, S.kitchen[1], [['Klucz został w kuchni.', S.lock[0] + .05, INK, 420]], 86);
  if (inS(t, 'lazy')) lines(ctx, t, S.lazy[1], [['Nie chciało mi się wstawać.', E.putdown, INK, 420]], 80);
  if (inS(t, 'read')) lines(ctx, t, S.read[1], [['Doczytałem do dwunastej strony.', E.bookup + .1, INK, 420]], 76);
  if (inS(t, 'morning')) lines(ctx, t, S.morning[1], [['Pierwszy raz od miesięcy', E.alarm + .55, INK, 360], ['nie zaspałem.', E.alarm + .75, MINT, 460]], 86);
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  for (const cu of TL.cuts) { const d = Math.abs(t - cu); if (d < .1) { ctx.fillStyle = rgba(BG0, .45 * (1 - d / .1)); ctx.fillRect(0, 0, W, H); } }
  ctx.restore();
}

// ── plansza końcowa (styl v2, status: PRZED PUBLIKACJĄ) – cała widoczna w ≤ 0,6 s
function endCard(c, t) {
  const [a0] = S.end, lt = t - a0, out = prog(t, DUR - .35, DUR);
  const a = ease(prog(lt, -.15, .3)) * (1 - out);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  c.fillStyle = rgba(BG0, .92); c.fillRect(0, 0, W, H);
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
