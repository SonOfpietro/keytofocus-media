// Key to Focus – rolka „Szalik” (format C: ilustrowana mini-scenka, styl v2, stała obsada: ONA)
// Jedno zdanie: Ona sięga po telefon, klucz wisi w przedpokoju, więc w końcu robi szalik.
// Plansze: „Szalik miał być na zeszłą zimę.” → „Klucz do Instagrama wisi w przedpokoju.” → „No to dziergam.”
//          → „Dzień 2 / 5 / 12” → „Szalik wyszedł trochę za długi.” → plansza końcowa.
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

// ── narzędzia stylu v2 (paleta, fonty, tekst, plansza końcowa)
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241];
const WOOD = [18, 54, 41], WOOD_D = [12, 38, 29], PAPER = [214, 238, 227];
const YARN = [31, 104, 80], YARN_L = [118, 214, 176];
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
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 1612; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();
let seed = 1216; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const font = (c, fam, size) => { c.font = `${size}px ${fam}`; };
function fit(c, str, fam, max, maxW) { font(c, fam, max); const w = c.measureText(str).width; return w > maxW ? Math.floor(max * maxW / w) : max; }
function text(c, str, x, y, fam, size, col, a = 1, align = 'center') { if (a <= 0) return; c.save(); font(c, fam, size); c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = rgba(col, a); c.fillText(str, x, y); c.restore(); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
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
// plansze: wspólny rozmiar dla grupy wierszy; at ≤ 0 = widoczne od pierwszej klatki (bez animacji wejścia)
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

// ════════════════ OBSADA: ONA (wygląd wyłącznie z engine/cast/cast.mjs)
const WHO = 'ona';
const IMG = {};
async function loadCast() {
  const want = [
    ['sit', 'neutral', 'couch'], ['sit', 'down', 'couch'], ['sit', 'thinking', 'couch'],
    ['sitphone', 'neutral', 'couch'], ['sitphone', 'down', 'couch'],
    ['sithold', 'focused', 'couch'], ['sithold', 'down', 'couch'], ['sithold', 'happy', 'couch'], ['sithold', 'neutral', 'couch'], ['sithold', 'sheepish', 'couch'],
    ['stand', 'happy'], ['stand', 'sheepish'],
  ];
  for (const [pose, expr, seat] of want) {
    const key = `${pose}/${expr}`;
    IMG[key] = await loadImage(Buffer.from(castSVG(WHO, { pose, expr, seat, width: 1380, height: 2460, id: key.replace(/\//g, '_') })));
  }
}
const breath = t => 1 + .005 * (1 + Math.sin(t * TAU / 3.4));   // oddech: skala Y 1,00–1,01 względem stóp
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

// ════════════════ SZALIK: pasiasta taśma wzdłuż łamanej (współrzędne postaci, stopy w 0,0)
function along(pts, L) {             // gęste próbki co 3 jednostki, ucięte na długości L
  const out = []; let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], d = Math.hypot(x1 - x0, y1 - y0);
    for (let u = 0; u < d; u += 3) { if (s + u > L) return out; out.push([x0 + (x1 - x0) * u / d, y0 + (y1 - y0) * u / d, s + u]); }
    s += d;
  }
  const lp = pts[pts.length - 1]; out.push([lp[0], lp[1], s]); return out;
}
function band(c, smp, w, fringe = false, cap = 'butt') {
  if (smp.length < 2) return;
  const tr = (p) => c.lineTo(p[0], p[1]);
  c.save(); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(smp[0][0], smp[0][1]); smp.forEach(tr);
  c.lineCap = cap; c.strokeStyle = rgba(SAGE, .8); c.lineWidth = w + 7; c.stroke();
  c.lineCap = 'butt'; c.strokeStyle = rgba(YARN); c.lineWidth = w; c.stroke();
  // pasy: co 30 jednostek (rzędy w dwóch kolorach)
  const ST = 30;
  let i = 0;
  while (i < smp.length - 1) {
    const idx = Math.floor(smp[i][2] / ST) % 2; let j = i;
    while (j < smp.length - 1 && Math.floor(smp[j][2] / ST) % 2 === idx) j++;
    if (idx === 0) { c.beginPath(); c.moveTo(smp[i][0], smp[i][1]); for (let q = i + 1; q <= j; q++) tr(smp[q]); c.strokeStyle = rgba(YARN_L, .55); c.lineWidth = w; c.stroke(); }
    i = j;
  }
  // oczka: drobne „v” wzdłuż środka
  c.strokeStyle = rgba(BG0, .22); c.lineWidth = 2.2; c.lineCap = 'round';
  for (let q = 4; q < smp.length - 2; q += 4) {
    const [x, y] = smp[q], [x2, y2] = smp[q + 1], dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    for (const o of [-w * .25, w * .25]) { c.beginPath(); c.moveTo(x + nx * (o - 6) - dx / d * 4, y + ny * (o - 6) - dy / d * 4); c.lineTo(x + nx * o + dx / d * 3, y + ny * o + dy / d * 3); c.lineTo(x + nx * (o + 6) - dx / d * 4, y + ny * (o + 6) - dy / d * 4); c.stroke(); }
  }
  if (fringe) {                       // frędzle na końcu
    const [x, y] = smp[smp.length - 1], [xp, yp] = smp[Math.max(0, smp.length - 3)], dx = x - xp, dy = y - yp, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    c.strokeStyle = rgba(YARN_L, .9); c.lineWidth = 3.5;
    for (let f = -3; f <= 3; f++) { const o = f * w / 8; c.beginPath(); c.moveTo(x + nx * o, y + ny * o); c.lineTo(x + nx * o + dx / d * 22, y + ny * o + dy / d * 22); c.stroke(); }
  }
  c.restore();
}
// siedząc: szalik zwisa z drutów na kolana, z kanapy na podłogę i układa się w zakładki
const SIT_PATH = [[0, -204], [0, -130], [6, -70], [10, -8], [12, 16], [250, 16], [262, 30], [250, 44], [-250, 44], [-262, 58], [-250, 72], [250, 72], [262, 86], [250, 100], [-250, 100]];
function scarfSit(c, fx, fy, k, L, t) {
  c.save(); c.translate(fx, fy); c.scale(k, k);
  band(c, along(SIT_PATH, L).map(p => [p[0], p[1] * (p[1] < -20 ? breath(t) : 1), p[2]]), 84);
  c.restore();
}
// druty: dwa skrzyżowane nad robótką; prawy kiwa się w rytm oczek
function needles(c, fx, fy, k, t, active) {
  const hl = castHands(WHO, 'sithold').l, hr = castHands(WHO, 'sithold').r, b = breath(t);
  const step = active ? Math.max(0, Math.sin(((t - E.knit) / TL.knitStep) * Math.PI)) : 0;
  c.save(); c.translate(fx, fy); c.scale(k, k); c.lineCap = 'round';
  const nd = (x0, y0, ang, len) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 10; c.beginPath(); c.moveTo(x0 - Math.cos(ang) * 24, y0 - Math.sin(ang) * 24); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = rgba(INK, .9); c.lineWidth = 5; c.beginPath(); c.moveTo(x0 - Math.cos(ang) * 22, y0 - Math.sin(ang) * 22); c.lineTo(x1, y1); c.stroke();
    c.beginPath(); c.arc(x0 - Math.cos(ang) * 28, y0 - Math.sin(ang) * 28, 9, 0, TAU); c.fillStyle = rgba(MINT); c.fill();
  };
  nd(hl[0], hl[1] * b, -0.55, 150);
  nd(hr[0], hr[1] * b, Math.PI + 0.55 + step * 0.16, 150);
  c.restore();
}
// nitka z kłębka do robótki
function yarnLine(c, from, to, t) {
  c.save(); c.strokeStyle = rgba(YARN_L, .75); c.lineWidth = 3.5; c.lineCap = 'round';
  const mx = (from[0] + to[0]) / 2, my = Math.max(from[1], to[1]) + 80 + 6 * Math.sin(t * 3);
  c.beginPath(); c.moveTo(from[0], from[1]); c.quadraticCurveTo(mx, my, to[0], to[1]); c.stroke(); c.restore();
}

// ════════════════ POKÓJ ONA (wspólne mieszkanie, wieczór)
const LIGHTS = Array.from({ length: 22 }, () => [rnd(), rnd(), rnd()]);
const RAIN = Array.from({ length: 46 }, () => [rnd(), rnd(), .7 + rnd() * .6]);
const SNOW = Array.from({ length: 70 }, () => [rnd(), rnd(), .5 + rnd(), 2 + rnd() * 4, rnd() * TAU]);
const STARS = Array.from({ length: 12 }, () => [rnd(), rnd() * .5]);
function windowView(c, x, y, w, h, mode, t) {
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, rgba([6, 22, 16])); g.addColorStop(1, rgba([13, 42, 32])); c.fillStyle = g; c.fillRect(x, y, w, h);
  if (mode === 'moon') {
    for (const [a, b] of STARS) { c.fillStyle = rgba(INK, .5); c.fillRect(x + a * w, y + b * h, 3, 3); }
    const mx = x + w * .7, my = y + h * .22, mg = c.createRadialGradient(mx, my, 10, mx, my, 110); mg.addColorStop(0, rgba(PAPER, .3)); mg.addColorStop(1, rgba(PAPER, 0));
    c.fillStyle = mg; c.fillRect(x, y, w, h); c.beginPath(); c.arc(mx, my, 30, 0, TAU); c.fillStyle = rgba(PAPER, .92); c.fill();
  }
  // bloki naprzeciwko
  c.fillStyle = rgba([9, 31, 23]); c.fillRect(x - 10, y + h * .36, w * .55, h); c.fillRect(x + w * .62, y + h * .5, w * .5, h);
  for (const [a, b, on] of LIGHTS) {
    const inA = a < .6, bx = inA ? x + 12 + a / .6 * (w * .55 - 46) : x + w * .64 + (a - .6) / .4 * (w * .3), by = inA ? y + h * .4 + b * h * .56 : y + h * .54 + b * h * .4;
    c.fillStyle = rgba(on > .55 ? MINT : SAGE, on > .55 ? .3 : .08); c.fillRect(Math.round(bx / 4) * 4, Math.round(by / 4) * 4, 16, 22);
  }
  if (mode === 'snow') {
    c.fillStyle = rgba(PAPER, .75); c.fillRect(x - 10, y + h * .36 - 8, w * .55, 10); c.fillRect(x + w * .62, y + h * .5 - 8, w * .5, 10);
    for (const [a, b, sp, r, ph] of SNOW) {
      const yy = y + ((b * (h + 40) + t * 70 * sp) % (h + 40)) - 20, xx = x + a * w + Math.sin(t * 1.3 + ph) * 12;
      c.beginPath(); c.arc(xx, yy, r, 0, TAU); c.fillStyle = rgba(PAPER, .75); c.fill();
    }
  }
  if (mode === 'rain') {
    c.strokeStyle = rgba(SAGE, .38); c.lineWidth = 2.5; c.lineCap = 'round';
    for (const [a, b, sp] of RAIN) {
      const yy = y + ((b * (h + 60) + t * 820 * sp) % (h + 60)) - 30, xx = x + a * (w + 40) - 20 - (yy - y) * .12;
      c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 5, yy + 30); c.stroke();
    }
  }
  c.restore();
  c.strokeStyle = rgba(SAGE, .42); c.lineWidth = 7; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke();
  c.fillStyle = rgba(WOOD); rr(c, x - 22, y + h, w + 44, 20, 6); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 3; c.stroke();
  if (mode === 'snow') { c.fillStyle = rgba(PAPER, .5); rr(c, x + 6, y + h - 10, w - 12, 12, 6); c.fill(); }
}
// tablica z planami nad kanapą (świat ONA: nauka, plany)
function corkBoard(c, x, y) {
  rr(c, x, y, 230, 150, 10); c.fillStyle = rgba([14, 44, 33]); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 4; c.stroke();
  const notes = [[18, 18, 70, 56, -.06], [104, 22, 60, 50, .05], [40, 84, 84, 48, .03], [150, 84, 60, 50, -.04]];
  for (const [nx, ny, nw, nh, rot] of notes) {
    c.save(); c.translate(x + nx + nw / 2, y + ny + nh / 2); c.rotate(rot);
    c.fillStyle = rgba(SAGE, .28); c.fillRect(-nw / 2, -nh / 2, nw, nh);
    c.fillStyle = rgba(SAGE, .45); for (let i = 0; i < 2; i++) c.fillRect(-nw / 2 + 8, -nh / 2 + 12 + i * 13, nw - 22 - i * 10, 4);
    c.beginPath(); c.arc(0, -nh / 2 + 4, 4, 0, TAU); c.fillStyle = rgba(MINT, .8); c.fill(); c.restore();
  }
}
function floorLine(c, FLy) {
  const fg = c.createLinearGradient(0, FLy, 0, FLy + 420); fg.addColorStop(0, rgba([8, 26, 19])); fg.addColorStop(1, rgba(BG0));
  c.fillStyle = fg; c.fillRect(-400, FLy, 1900, 800);
  c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-400, FLy); c.lineTo(1500, FLy); c.stroke();
  c.strokeStyle = rgba(SAGE, .06); for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-400, FLy + i * i * 16); c.lineTo(1500, FLy + i * i * 16); c.stroke(); }
}
// stolik z lampką po lewej stronie kanapy
function sideTable(c, x, top, FLy, t) {
  const g = c.createRadialGradient(x, top - 190, 10, x, top - 190, 360); g.addColorStop(0, rgba(MINT, .14 + .01 * Math.sin(t * 2.1))); g.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = g; c.fillRect(x - 380, top - 560, 760, 760);
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 7; c.lineCap = 'round';
  for (const dx of [-52, 52]) { c.beginPath(); c.moveTo(x + dx, top + 16); c.lineTo(x + dx * 1.1, FLy - 4); c.stroke(); }
  c.fillStyle = rgba(WOOD); rr(c, x - 78, top, 156, 20, 6); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  // lampka
  c.beginPath(); c.ellipse(x - 20, top - 4, 34, 9, 0, 0, TAU); c.fillStyle = rgba(WOOD_D); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 6; c.beginPath(); c.moveTo(x - 20, top - 8); c.lineTo(x - 20, top - 150); c.stroke();
  c.beginPath(); c.moveTo(x - 62, top - 220); c.lineTo(x + 22, top - 220); c.lineTo(x + 42, top - 150); c.lineTo(x - 82, top - 150); c.closePath();
  c.fillStyle = rgba([24, 74, 57]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke();
  c.beginPath(); c.ellipse(x - 20, top - 148, 62, 9, 0, 0, Math.PI); c.strokeStyle = rgba(MINT, .55); c.lineWidth = 4; c.stroke();
}
// telefon na stoliku: ekranem do góry (świeci) albo ekranem w dół
function phoneOnTable(c, x, y, s, up, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-50, 0); c.lineTo(46, 0); c.lineTo(60, -22); c.lineTo(-36, -22); c.closePath();
  c.fillStyle = rgba([14, 44, 33]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  if (up) {
    c.beginPath(); c.moveTo(-42, -3); c.lineTo(40, -3); c.lineTo(51, -19); c.lineTo(-31, -19); c.closePath(); c.fillStyle = rgba(MINT, .7 + .15 * Math.sin(t * 5)); c.fill();
    const g = c.createRadialGradient(5, -12, 4, 5, -12, 120); g.addColorStop(0, rgba(MINT, .22)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(-130, -140, 270, 200);
  } else { c.beginPath(); c.ellipse(-18, -14, 8, 4, 0, 0, TAU); c.strokeStyle = rgba(SAGE, .6); c.stroke(); }
  c.fillStyle = rgba(BG0); c.fillRect(-50, 0, 96, 5);
  c.restore();
}
// koszyk z włóczką; ballR maleje z każdym dniem; withKnit – porzucona robótka na drutach w koszyku
function basket(c, x, FLy, ballR, withKnit) {
  // kłębki
  const ball = (bx, by, r) => {
    c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fillStyle = rgba(YARN); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 3; c.stroke();
    c.save(); c.beginPath(); c.arc(bx, by, r, 0, TAU); c.clip(); c.strokeStyle = rgba(YARN_L, .6); c.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(bx + i * r * .3, by, r * .35, r * 1.1, .5, 0, TAU); c.stroke(); }
    c.restore();
  };
  ball(x - 34, FLy - 118, ballR);
  ball(x + 40, FLy - 112, 34);
  // kosz
  c.beginPath(); c.moveTo(x - 110, FLy - 120); c.lineTo(x + 110, FLy - 120); c.lineTo(x + 88, FLy - 2); c.lineTo(x - 88, FLy - 2); c.closePath();
  c.fillStyle = rgba([20, 60, 46]); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 4; c.stroke();
  c.save(); c.clip(); c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 3;
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(x + i * 22, FLy - 120); c.lineTo(x + i * 22 + 30, FLy); c.stroke(); c.beginPath(); c.moveTo(x + i * 22, FLy - 120); c.lineTo(x + i * 22 - 30, FLy); c.stroke(); }
  c.restore();
  rr(c, x - 116, FLy - 128, 232, 16, 8); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  if (withKnit) {                     // porzucona robótka: druty sterczą z kosza, kawałek szalika zwisa przez brzeg
    c.save(); c.lineCap = 'round';
    for (const [ang, len] of [[-1.2, 170], [-1.95, 160]]) {
      const x0 = x + 16, y0 = FLy - 112, x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 10; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = rgba(INK, .85); c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.beginPath(); c.arc(x1, y1, 9, 0, TAU); c.fillStyle = rgba(MINT); c.fill();
    }
    band(c, along([[x + 16, FLy - 150], [x + 20, FLy - 128], [x + 24, FLy - 40]], 130), 66, true);
    c.restore();
  }
  return [x - 34, FLy - 118 - ballR * .6];
}

// ── pokój: wspólna scenografia dla haczyka, dziergania i dni
const FX = 470, FY = 1600, K = 1.4;
function room(c, t, mode, opt = {}) {
  corkBoard(c, 330, 600);
  if (opt.withKnit) { const g = c.createRadialGradient(880, 1500, 10, 880, 1500, 240); g.addColorStop(0, rgba(MINT, .12 + .03 * Math.sin(t * 3))); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(600, 1220, 560, 560); }
  windowView(c, 700, 600, 250, 380, mode, t);
  floorLine(c, FY);
  sideTable(c, 112, 1340, FY, t);
  return basket(c, 880, FY, opt.ballR ?? 58, !!opt.withKnit);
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
  text(c, 'Key to Focus', sx + 44, sy + 92, 'M4', 30, SAGE, .7, 'left');
  // narożniki jak w aplikacji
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
  // dłonie trzymające telefon
  for (const [hx, hy] of [[x - 6, y + h - 260], [x + w + 6, y + h - 300]]) { c.beginPath(); c.arc(hx, hy, 44, 0, TAU); c.fillStyle = rgba(SAGE); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 4; c.stroke(); }
}

// ── przedpokój: wieszak, klucz (tag NFC) na haczyku, drzwi
function hallway(c, t) {
  c.fillStyle = rgba([7, 24, 18]); c.fillRect(-200, 0, 1500, 1600);
  const lg = c.createRadialGradient(470, 700, 20, 470, 700, 700); lg.addColorStop(0, rgba(SAGE, .08)); lg.addColorStop(1, rgba(SAGE, 0)); c.fillStyle = lg; c.fillRect(-200, 0, 1500, 1600);
  // drzwi wejściowe
  c.fillStyle = rgba([12, 38, 29]); rr(c, 770, 560, 300, 1040, 8); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 6; c.stroke();
  c.strokeStyle = rgba(SAGE, .18); c.lineWidth = 3; rr(c, 810, 620, 220, 380, 6); c.stroke(); rr(c, 810, 1060, 220, 460, 6); c.stroke();
  c.beginPath(); c.arc(800, 1110, 13, 0, TAU); c.fillStyle = rgba(SAGE, .7); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(800, 1110); c.lineTo(850, 1110); c.stroke();
  floorLine(c, 1600);
  rr(c, 760, 1600, 320, 26, 8); c.fillStyle = rgba([16, 50, 38]); c.fill();
  // wieszak
  c.fillStyle = rgba(WOOD); rr(c, 90, 840, 600, 34, 8); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  const hooks = [150, 300, 470, 620];
  c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 9; c.lineCap = 'round';
  for (const hx of hooks) { c.beginPath(); c.moveTo(hx, 860); c.lineTo(hx, 900); c.quadraticCurveTo(hx, 924, hx + 20, 912); c.stroke(); }
  // kurtka na pierwszym haczyku
  c.beginPath(); c.moveTo(150, 905); c.quadraticCurveTo(70, 930, 60, 1040); c.lineTo(40, 1420); c.lineTo(250, 1420); c.lineTo(235, 1040); c.quadraticCurveTo(225, 930, 150, 905); c.closePath();
  c.fillStyle = rgba([20, 60, 46]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.stroke();
  c.strokeStyle = rgba(SAGE, .25); c.beginPath(); c.moveTo(150, 960); c.lineTo(148, 1410); c.stroke();
  // torba na czwartym
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 6; c.beginPath(); c.moveTo(620, 905); c.lineTo(580, 1010); c.moveTo(620, 905); c.lineTo(660, 1010); c.stroke();
  rr(c, 560, 1000, 120, 150, 14); c.fillStyle = rgba([16, 50, 38]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.stroke();
  // klucz: tag NFC na kółku, lekko się kołysze
  const sw = .16 * Math.sin((t - E.jingle) * 9) * Math.exp(-Math.max(0, t - E.jingle) * 2.2) * (t > E.jingle ? 1 : 0) + .02 * Math.sin(t * 2);
  c.save(); c.translate(470, 912); c.rotate(sw);
  c.beginPath(); c.arc(0, 18, 18, 0, TAU); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 5; c.stroke();
  const pul = .6 + .25 * Math.sin(t * 4);
  const g = c.createRadialGradient(0, 100, 10, 0, 100, 190); g.addColorStop(0, rgba(MINT, .3 * pul)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(-200, -100, 400, 400);
  c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 4; c.beginPath(); c.moveTo(0, 36); c.lineTo(0, 52); c.stroke();
  c.beginPath(); c.arc(0, 100, 50, 0, TAU); c.fillStyle = rgba([14, 60, 44]); c.fill(); c.strokeStyle = rgba(MINT); c.lineWidth = 6; c.stroke();
  keyGlyph(c, 2, 100, 46, MINT, 1);
  c.restore();
}

// ════════════════ KLATKA
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  background(ctx);

  // ── 1. wieczór: kanapa, koszyk z porzuconą robótką; odruchowo sięga po telefon ze stolika
  if (inS(t, 'hook')) {
    ctx.save();
    camera(ctx, [470, 1240], [470, 1240], lerp(1.0, 1.06, ease(prog(t, 0, S.hook[1]))));
    room(ctx, t, 'eve', { ballR: 58, withKnit: true });
    const pr = ease(prog(t, E.reach, E.reach + .25));
    if (pr < 1) phoneOnTable(ctx, 140, 1336, 1.1, true, t);
    const kA = blinkOn(t) ? 'sit/down' : (t < E.look ? 'sit/neutral' : 'sit/thinking');
    if (t < E.look) drawChar(ctx, kA, FX, FY, K, t);
    else if (t < E.reach) charX(ctx, 'sit/neutral', 'sit/thinking', prog(t, E.look, E.look + .15), FX, FY, K, t);
    else charX(ctx, 'sit/thinking', 'sitphone/neutral', pr, FX, FY, K, t);
    ctx.restore();
  }

  // ── 2. zbliżenie: Instagram zablokowany
  if (inS(t, 'lock')) {
    ctx.save();
    const u = prog(t, S.lock[0], S.lock[1]);
    camera(ctx, [470, 1100], [470, 1100], lerp(1.0, 1.035, ease(u)), lerp(-.02, -.008, ease(u)));
    phoneBig(ctx, t);
    ctx.restore();
  }

  // ── 3. przedpokój: klucz wisi na haczyku
  if (inS(t, 'hall')) {
    ctx.save();
    const u = prog(t, S.hall[0], S.hall[1]);
    camera(ctx, [470, 1010], [470, 1060], lerp(1.0, 1.1, ease(u)));
    hallway(ctx, t);
    ctx.restore();
  }

  // ── 4. telefon ekranem w dół, robótka w dłonie
  if (inS(t, 'knit')) {
    ctx.save();
    camera(ctx, [470, 1240], [470, 1240], lerp(1.1, 1.15, ease(prog(t, S.knit[0], S.knit[1]))));
    const pk = ease(prog(t, E.putdown, E.putdown + .3));
    const ball = room(ctx, t, 'eve', { ballR: 58, withKnit: pk < .5 });
    const pc = ease(prog(t, E.putdown, E.putdown + .16));
    if (pk > .85) phoneOnTable(ctx, 140, 1336, 1.1, false, t);
    const kB = blinkOn(t) ? 'sithold/down' : 'sithold/sheepish';
    if (pc < 1) charX(ctx, 'sitphone/neutral', 'sithold/sheepish', pc, FX, FY, K, t); else drawChar(ctx, kB, FX, FY, K, t);
    // telefon leci z dłoni na stolik (przed postacią)
    if (pk > 0 && pk < 1) {
      const from = hand('sitphone', 'r', FX, FY, K, t);
      ctx.save(); ctx.globalAlpha *= 1 - prog(pk, .85, 1);
      phoneOnTable(ctx, lerp(from[0], 140, pk), lerp(from[1], 1336, pk) - Math.sin(Math.PI * pk) * 90, 1.1, false, t);
      ctx.restore();
    }
    if (pc > .3) {
      ctx.save(); ctx.globalAlpha *= prog(pc, .3, 1);
      scarfSit(ctx, FX, FY, K, 60, t);
      const tip = [FX + 40 * K, FY - 204 * K];
      yarnLine(ctx, tip, ball, t);
      needles(ctx, FX, FY, K, t, t > E.knit);
      ctx.restore();
    }
    ctx.restore();
  }

  // ── 5. dni: 2 (deszcz), 5 (księżyc, bliżej), 12 (śnieg, szeroko – szalik na podłodze)
  const days = [['d2', 'rain', 170, 52, [470, 1240], [470, 1240], 1.1, 1.13, 'sithold/down'],
                ['d5', 'moon', 430, 44, [470, 1270], [470, 1160], 1.24, 1.28, 'sithold/neutral'],
                ['d12', 'snow', 1500, 30, [470, 1320], [470, 1290], .93, .97, 'sithold/happy']];
  for (const [k, mode, L, ballR, P, Q, s0, s1, key] of days) {
    if (!inS(t, k)) continue;
    ctx.save();
    const u = ease(prog(t, S[k][0], S[k][1]));
    camera(ctx, P, Q, lerp(s0, s1, u));
    const ball = room(ctx, t, mode, { ballR });
    phoneOnTable(ctx, 140, 1336, 1.1, false, t);
    drawChar(ctx, blinkOn(t) ? 'sithold/down' : key, FX, FY, K, t);
    scarfSit(ctx, FX, FY, K, L + (t - S[k][0]) * 18, t);
    yarnLine(ctx, [FX + 40 * K, FY - 204 * K], ball, t);
    needles(ctx, FX, FY, K, t, true);
    ctx.restore();
  }

  // ── 6. puenta: stoi w szaliku owiniętym trzy razy, a reszta ciągnie się po podłodze
  if (t >= S.punch[0] && t < S.end[0] + .05) {
    ctx.save();
    ctx.globalAlpha = 1 - ease(prog(t, S.end[0] - .3, S.end[0]));
    const fx = 470, fy = 1640, k = 1.38;
    const z = ease(prog(t, E.flop - .1, E.flop + .55));
    const zz = lerp(1.5, 1.0, z), PP = [470, lerp(980, 1250, z)], QQ = [470, lerp(1080, 1250, z)];
    camera(ctx, PP, QQ, zz + .03 * prog(t, E.flop + .55, S.end[0]));
    corkBoard(ctx, 330, 640);
    windowView(ctx, 700, 640, 250, 380, 'snow', t);
    floorLine(ctx, fy);
    sideTable(ctx, 112, 1380, fy, t);
    phoneOnTable(ctx, 140, 1376, 1.1, false, t);
    const key = t < E.sheep ? 'stand/happy' : 'stand/sheepish';
    if (t >= E.sheep - .08 && t < E.sheep + .1) charX(ctx, 'stand/happy', 'stand/sheepish', prog(t, E.sheep - .08, E.sheep + .1), fx, fy, k, t);
    else drawChar(ctx, key, fx, fy, k, t);
    ctx.save(); ctx.translate(fx, fy); ctx.scale(k, k);
    const b = breath(t);
    // końce: krótki z lewej, długi z prawej – w dół na podłogę i zakładkami po podłodze poza kadr
    band(ctx, along([[-42, -396 * b], [-52, -300 * b], [-58, -232 * b]], 999), 64, true);
    const LONG = [[44, -396 * b], [58, -280 * b], [70, -140], [80, -14], [98, 22], [700, 22], [716, 42], [700, 62], [-300, 62], [-316, 82], [-300, 102], [720, 102]];
    band(ctx, along(LONG, 99999), 70);
    // trzy zwoje wokół szyi
    for (const [y, rx] of [[-388, 96], [-414, 86], [-440, 74]]) {
      const arc = []; for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40; arc.push([-Math.cos(a) * rx, (y + Math.sin(a) * 20) * b]); }
      band(ctx, along(arc, 9999), 34, false, 'round');
    }
    ctx.restore();
    ctx.restore();
  }

  // ── plansze
  if (inS(t, 'hook')) lines(ctx, t, S.hook[1], [['Szalik miał być', 0, INK, 404], ['na zeszłą zimę.', 0, MINT, 494]], 88);
  if (t >= S.lock[0] && t < S.hall[1]) lines(ctx, t, S.hall[1], [['Klucz do Instagrama', S.lock[0] + .05, INK, 404], ['wisi w przedpokoju.', S.lock[0] + .25, MINT, 494]], 86);
  if (inS(t, 'knit')) lines(ctx, t, S.knit[1], [['No to dziergam.', E.putdown + .05, MINT, 450]], 92);
  if (t >= S.d2[0] && t < S.d12[1]) dayLabel(ctx, t);
  if (inS(t, 'punch')) lines(ctx, t, S.punch[1], [['Szalik wyszedł', S.punch[0] + .08, INK, 404], ['trochę za długi.', S.punch[0] + .28, MINT, 494]], 88);
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  for (const cu of TL.cuts) { const d = Math.abs(t - cu); if (d < .1) { ctx.fillStyle = rgba(BG0, .45 * (1 - d / .1)); ctx.fillRect(0, 0, W, H); } }
  ctx.restore();
}

// „Dzień 2 → 5 → 12”: jedno słowo stoi, zmienia się tylko liczba
function dayLabel(c, t) {
  const size = 96; font(c, 'M8', size);
  const wDay = c.measureText('Dzień ').width, wMax = c.measureText('Dzień 12').width, x0 = CX - wMax / 2;
  const a = ease(prog(t, S.d2[0], S.d2[0] + .25)) * (1 - prog(t, S.d12[1] - .25, S.d12[1]));
  text(c, 'Dzień', x0, 460, 'M8', size, INK, a, 'left');
  for (const [k, n] of [['d2', '2'], ['d5', '5'], ['d12', '12']]) {
    const [s0, s1] = S[k];
    const pin = k === 'd2' ? 1 : ease(prog(t, s0, s0 + .22)), pout = k === 'd12' ? 0 : ease(prog(t, s1 - .12, s1 + .1));
    if (t < s0 - .01 || t > s1 + .1) continue;
    const aa = Math.min(pin, 1 - pout) * a; if (aa <= 0) continue;
    text(c, n, x0 + wDay, 460 + (1 - pin) * 40 - pout * 40, 'M8', size, MINT, aa, 'left');
  }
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
