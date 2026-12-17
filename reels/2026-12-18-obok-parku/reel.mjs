// Key to Focus – rolka „Obok parku” (format C: ilustrowana mini-scenka, styl v2, stała obsada: ON)
// Jedno zdanie: On sięga po telefon, klucz wisi przy drzwiach, więc wychodzi na spacer.
// Plansze: „Mieszkam obok parku. Nigdy tam nie byłem.” → „Klucz do Instagrama wisi przy drzwiach.”
//          → „Skoro już wstałem, wyjdę na chwilę.” → „Dzień 3 / 7 / 14” → „Pies sąsiadki już na mnie czeka.” → plansza końcowa.
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { castSVG } from '../../engine/cast/cast.mjs';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events, STEP = TL.step;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── narzędzia stylu v2 (paleta, fonty, tekst, plansza końcowa)
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241];
const WOOD = [18, 54, 41], WOOD_D = [12, 38, 29], PAPER = [214, 238, 227], FUR = [43, 107, 83], FUR_D = [28, 78, 60];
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
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 1812; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();
let seed = 1218; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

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
    // ciemna poświata pod tekstem: czytelność na tle nocnego nieba i śniegu
    c.save(); c.shadowColor = 'rgba(3,12,9,.85)'; c.shadowBlur = 26;
    text(c, str, CX, y + (1 - p) * 14 - out * 8, 'M8', s, col, a);
    c.restore();
  });
}
const blinkOn = t => TL.blinks.some(b => t >= b && t < b + .13);
const inS = (t, k) => t >= S[k][0] && t < S[k][1];

// ════════════════ OBSADA: ON (wygląd wyłącznie z engine/cast/cast.mjs)
const WHO = 'on';
const IMG = {};
async function loadCast() {
  const want = [
    ['sit', 'thinking', 'couch'], ['sit', 'down', 'couch'], ['sitphone', 'neutral', 'couch'], ['sitphone', 'down', 'couch'],
    ['stand', 'thinking'], ['stand', 'happy'], ['stand', 'down'], ['stand', 'surprised'], ['stand', 'neutral'],
    ['walk1', 'neutral'], ['walk2', 'neutral'], ['walk1', 'happy'], ['walk2', 'happy'],
    ['hold', 'happy'], ['hold', 'down'],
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
// chód: fazy walk1/walk2 co STEP s (od początku odcinka), lekkie podskoki
function walker(c, t, w0, fx, fy, k, expr, a = 1) {
  const ph = (t - w0) / STEP, key = (Math.floor(ph) % 2 ? 'walk2/' : 'walk1/') + expr;
  const bob = -Math.abs(Math.sin(Math.PI * ph)) * 9 * k;
  drawChar(c, key, fx, fy + bob, k, t, a);
}

// ════════════════ NOC NA DWORZE: śnieg, latarnie, świerki, ławka, blok
const SNOW = Array.from({ length: 120 }, () => [rnd(), rnd(), .5 + rnd(), 2 + rnd() * 4.5, rnd() * TAU]);
function snowfall(c, x, y, w, h, t, n = 120, a = .8) {
  c.save(); c.fillStyle = rgba(PAPER, a);
  for (let i = 0; i < n; i++) {
    const [u, v, sp, r, ph] = SNOW[i % SNOW.length];
    const yy = y + ((v * (h + 40) + t * 80 * sp) % (h + 40)) - 20, xx = x + ((u * w + Math.sin(t * 1.2 + ph) * 14) % w + w) % w;
    c.beginPath(); c.arc(xx, yy, r, 0, TAU); c.fill();
  }
  c.restore();
}
function nightSky(c, x, y, w, h) {
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, rgba([4, 15, 11])); g.addColorStop(1, rgba([12, 40, 30]));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function snowGround(c, gy, x0 = -400, x1 = 1500) {
  const g = c.createLinearGradient(0, gy, 0, gy + 500); g.addColorStop(0, rgba([30, 74, 58])); g.addColorStop(1, rgba([9, 28, 21]));
  c.fillStyle = g; c.fillRect(x0, gy, x1 - x0, 900);
  c.fillStyle = rgba(PAPER, .5); c.fillRect(x0, gy - 3, x1 - x0, 8);
  // ścieżka: jaśniejszy pas z odciśniętymi śladami
  c.fillStyle = rgba(PAPER, .07); c.fillRect(x0, gy + 40, x1 - x0, 110);
  c.fillStyle = rgba(BG0, .25);
  for (let x = x0 + 30; x < x1; x += 70) { c.beginPath(); c.ellipse(x, gy + 80 + (x % 140 ? 0 : 30), 14, 6, 0, 0, TAU); c.fill(); }
}
function lamp(c, x, gy, h, t, s = 1) {
  const hx = x + 34 * s, hy = gy - h;
  const pul = 1 + .03 * Math.sin(t * 3.1 + x);
  const g = c.createRadialGradient(hx, hy + 10, 6, hx, hy + 10, 300 * s); g.addColorStop(0, rgba(MINT, .28 * pul)); g.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = g; c.fillRect(hx - 320 * s, hy - 320 * s, 640 * s, 640 * s);
  const cone = c.createLinearGradient(0, hy, 0, gy); cone.addColorStop(0, rgba(MINT, .12)); cone.addColorStop(1, rgba(MINT, .03));
  c.fillStyle = cone; c.beginPath(); c.moveTo(hx - 16 * s, hy + 8); c.lineTo(hx + 16 * s, hy + 8); c.lineTo(hx + 150 * s, gy + 30); c.lineTo(hx - 150 * s, gy + 30); c.closePath(); c.fill();
  c.fillStyle = rgba(MINT, .14); c.beginPath(); c.ellipse(hx, gy + 34, 170 * s, 26 * s, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 9 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, gy); c.lineTo(x, hy + 20 * s); c.quadraticCurveTo(x, hy - 10 * s, hx - 6 * s, hy - 6 * s); c.stroke();
  c.fillStyle = rgba(WOOD_D); rr(c, hx - 26 * s, hy - 12 * s, 52 * s, 20 * s, 8 * s); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  c.fillStyle = rgba(MINT, .95); c.beginPath(); c.ellipse(hx, hy + 9 * s, 18 * s, 6 * s, 0, 0, TAU); c.fill();
  c.fillStyle = rgba(PAPER, .6); rr(c, hx - 24 * s, hy - 18 * s, 48 * s, 8 * s, 4 * s); c.fill();   // śnieg na kloszu
}
function spruce(c, x, gy, h, shade = 1) {
  c.fillStyle = rgba([10, 32, 24]); c.fillRect(x - 9, gy - h * .16, 18, h * .16);
  for (let i = 0; i < 3; i++) {
    const top = gy - h + i * h * .24, bot = gy - h * .14 - (2 - i) * h * .18, half = h * (.2 + i * .1);
    c.beginPath(); c.moveTo(x, top); c.lineTo(x + half, bot); c.lineTo(x - half, bot); c.closePath();
    c.fillStyle = rgba([18 * shade, 58 * shade, 44 * shade]); c.fill(); c.strokeStyle = rgba(SAGE, .25); c.lineWidth = 3; c.stroke();
    // czapa śniegu
    c.beginPath(); c.moveTo(x, top + 4); c.lineTo(x + half * .5, lerp(top, bot, .5)); c.quadraticCurveTo(x, lerp(top, bot, .58), x - half * .5, lerp(top, bot, .5)); c.closePath();
    c.fillStyle = rgba(PAPER, .55); c.fill();
    c.fillStyle = rgba(PAPER, .4); c.fillRect(x - half, bot - 5, half * 2, 6);
  }
}
function bench(c, x, gy, s = 1) {
  c.save(); c.translate(x, gy); c.scale(s, s);
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 8; c.lineCap = 'round';
  for (const dx of [-120, 120]) { c.beginPath(); c.moveTo(dx, 0); c.lineTo(dx, -80); c.stroke(); }
  c.fillStyle = rgba(WOOD); rr(c, -160, -96, 320, 22, 6); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  for (const yy of [-190, -150]) { rr(c, -160, yy, 320, 22, 6); c.fillStyle = rgba(WOOD); c.fill(); c.stroke(); }
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 8; for (const dx of [-120, 120]) { c.beginPath(); c.moveTo(dx, -96); c.lineTo(dx, -170); c.stroke(); }
  c.fillStyle = rgba(PAPER, .6); rr(c, -158, -104, 316, 9, 4); c.fill(); rr(c, -158, -198, 316, 9, 4); c.fill();
  c.restore();
}
// blok: ściana z oknami, wejście z daszkiem i lampką; open 0..1 – drzwi się otwierają, wypada ciepłe światło klatki
const BWIN = Array.from({ length: 40 }, () => [rnd(), rnd()]);
function block(c, x0, x1, top, gy, doorX, open, t, dim = 1) {
  c.fillStyle = rgba([10, 31, 23]); c.fillRect(x0, top, x1 - x0, gy - top);
  c.strokeStyle = rgba(SAGE, .25); c.lineWidth = 3; c.strokeRect(x0, top, x1 - x0, gy - top);
  c.fillStyle = rgba(PAPER, .45); c.fillRect(x0 - 6, top - 8, x1 - x0 + 12, 10);
  const cols = Math.max(1, Math.floor((x1 - x0 - 40) / 130));
  for (let row = 0; row * 190 + top + 50 < gy - 380; row++) for (let col = 0; col < cols; col++) {
    const wx = x0 + 40 + col * 130, wy = top + 50 + row * 190; if (Math.abs(wx + 40 - doorX) < 120 && wy > gy - 560) continue;
    const on = BWIN[(row * 7 + col) % BWIN.length][0] > .55;
    c.fillStyle = rgba(on ? MINT : SAGE, (on ? .22 : .06) * dim); c.fillRect(wx, wy, 80, 110);
    c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 3; c.strokeRect(wx, wy, 80, 110);
    c.fillStyle = rgba(PAPER, .35); c.fillRect(wx - 4, wy + 108, 88, 7);
  }
  // wejście
  const dw = 210, dh = 330, dx = doorX - dw / 2, dy = gy - dh;
  c.fillStyle = rgba(WOOD_D); rr(c, dx - 50, dy - 56, dw + 100, 24, 6); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.fillStyle = rgba(PAPER, .55); rr(c, dx - 52, dy - 66, dw + 104, 12, 6); c.fill();
  const lg = c.createRadialGradient(doorX, dy - 20, 4, doorX, dy - 20, 260); lg.addColorStop(0, rgba(MINT, .3)); lg.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = lg; c.fillRect(doorX - 280, dy - 280, 560, 560);
  c.fillStyle = rgba(MINT, .9); c.beginPath(); c.arc(doorX, dy - 22, 9, 0, TAU); c.fill();
  // wnętrze klatki (światło), skrzydło drzwi zwęża się przy otwieraniu
  c.fillStyle = rgba([40, 110, 84], .2 + .6 * open); c.fillRect(dx, dy, dw, dh);
  if (open > 0) { const g = c.createLinearGradient(0, dy, 0, gy); g.addColorStop(0, rgba(MINT, .18 * open)); g.addColorStop(1, rgba(MINT, .35 * open)); c.fillStyle = g; c.fillRect(dx, dy, dw, dh);
    c.fillStyle = rgba(MINT, .12 * open); c.beginPath(); c.moveTo(dx, gy); c.lineTo(dx + dw, gy); c.lineTo(dx + dw + 120, gy + 160); c.lineTo(dx - 120, gy + 160); c.closePath(); c.fill(); }
  const leaf = dw * (1 - .82 * open);
  c.fillStyle = rgba([16, 50, 38]); c.fillRect(dx, dy, leaf, dh); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 4; c.strokeRect(dx, dy, leaf, dh);
  if (open < .5) { c.fillStyle = rgba(SAGE, .25); c.fillRect(dx + 26, dy + 40, leaf - 52, 120); c.fillStyle = rgba(SAGE, .8); c.beginPath(); c.arc(dx + leaf - 26, dy + dh * .55, 8, 0, TAU); c.fill(); }
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 5; c.strokeRect(dx, dy, dw, dh);
  c.fillStyle = rgba([20, 56, 43]); c.fillRect(dx - 40, gy - 4, dw + 80, 18);
}

// ════════════════ PIES (sąsiadki): bok, prosty kształt, ogon merda; pozy: walk | stand | hop | sit
function dog(c, x, gy, s, dir, t, mode = 'stand', opt = {}) {
  const wag = Math.sin(t * (opt.wagFast ? 26 : 15)) * (opt.wagFast ? .5 : .32);
  c.save(); c.translate(x, gy); c.scale(s * dir, s);
  let lift = 0, rot = 0;
  if (mode === 'hop') { const ph = (t * 3.2) % 1; lift = Math.sin(Math.PI * ph) * 46; rot = -.28 * Math.sin(Math.PI * ph); }
  c.translate(0, -lift); c.rotate(rot);
  const lw = 21, stroke = () => { c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3.5; c.stroke(); };
  const leg = (lx, top, ang) => {
    c.save(); c.translate(lx, top); c.rotate(ang); c.lineCap = 'round';
    c.strokeStyle = rgba(SAGE, .9); c.lineWidth = lw + 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -top - 12); c.stroke();
    c.strokeStyle = rgba(FUR); c.lineWidth = lw; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -top - 12); c.stroke();
    c.beginPath(); c.ellipse(5, -top - 6, 16, 8, 0, 0, TAU); c.fillStyle = rgba(FUR_D); c.fill(); stroke();
    c.restore();
  };
  const tail = (bx, by) => {
    c.save(); c.translate(bx, by); c.rotate(-.9 + wag); c.lineCap = 'round';
    c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 22; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-40, -20, -58, -70); c.stroke();
    c.strokeStyle = rgba(FUR); c.lineWidth = 16; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-40, -20, -58, -70); c.stroke();
    c.restore();
  };
  const head = (hx, hy, tongue) => {
    c.save(); c.translate(hx, hy); c.rotate(opt.headTilt || 0);
    c.beginPath(); c.ellipse(38, 16, 36, 24, .1, 0, TAU); c.fillStyle = rgba(FUR); c.fill(); stroke();             // pysk
    c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.fillStyle = rgba(FUR); c.fill(); stroke();                              // głowa
    c.beginPath(); c.ellipse(36, 18, 30, 19, .1, 0, TAU); c.fillStyle = rgba(FUR); c.fill();
    c.beginPath(); c.arc(70, 8, 11, 0, TAU); c.fillStyle = rgba(BG0); c.fill();                                       // nos
    c.beginPath(); c.arc(16, -10, 7.5, 0, TAU); c.fillStyle = rgba(BG0); c.fill();                                    // oko
    c.beginPath(); c.arc(18.5, -12.5, 2.4, 0, TAU); c.fillStyle = rgba(INK); c.fill();
    if (tongue) { c.beginPath(); c.ellipse(44, 44, 11, 17, .15, 0, TAU); c.fillStyle = rgba(MINT, .9); c.fill(); }
    c.strokeStyle = rgba(BG0, .7); c.lineWidth = 3; c.beginPath(); c.moveTo(66, 24); c.quadraticCurveTo(50, 36, 30, 30); c.stroke();
    c.save(); c.rotate(.25 + wag * .25);                                                                                // ucho
    c.beginPath(); c.moveTo(-18, -40); c.quadraticCurveTo(-60, -30, -46, 30); c.quadraticCurveTo(-24, 24, -8, -30); c.closePath();
    c.fillStyle = rgba(FUR_D); c.fill(); stroke(); c.restore();
    c.restore();
  };
  if (mode === 'sit') {
    tail(-92, -30);
    c.beginPath(); c.ellipse(-50, -70, 70, 64, 0, 0, TAU); c.fillStyle = rgba(FUR); c.fill(); stroke();              // zad
    c.beginPath(); c.moveTo(-90, -100); c.quadraticCurveTo(-40, -220, 40, -210); c.lineTo(60, -150); c.quadraticCurveTo(20, -60, -20, -20); c.closePath();
    c.fillStyle = rgba(FUR); c.fill(); stroke();
    leg(38, -150, 0); leg(16, -150, 0);
    c.beginPath(); c.ellipse(-40, -8, 44, 12, 0, 0, TAU); c.fillStyle = rgba(FUR_D); c.fill(); stroke();
    c.strokeStyle = rgba(MINT); c.lineWidth = 10; c.beginPath(); c.moveTo(30, -228); c.lineTo(62, -190); c.stroke();  // obroża
    head(70, -262, opt.tongue);
  } else {
    const step = mode === 'walk' ? Math.sin(t * 15) * .32 : 0;
    leg(-74, -112, -step); leg(56, -112, step);
    tail(-104, -150);
    const hy = opt.sniff ? 26 + Math.sin(t * 14) * 5 : 0;
    c.beginPath(); c.moveTo(40, -170); c.quadraticCurveTo(84, -200 + hy * .5, 100, -236 + hy); c.lineTo(140, -204 + hy); c.quadraticCurveTo(120, -140, 74, -110); c.closePath();
    c.fillStyle = rgba(FUR); c.fill(); stroke();                                                                       // szyja
    c.beginPath(); c.ellipse(-10, -142, 108, 50, 0, 0, TAU); c.fillStyle = rgba(FUR); c.fill(); stroke();            // tułów
    c.beginPath(); c.ellipse(-10, -126, 70, 22, 0, 0, TAU); c.fillStyle = rgba(FUR_D, .5); c.fill();
    leg(-48, -112, step); leg(82, -112, -step);
    c.strokeStyle = rgba(MINT); c.lineWidth = 10; c.beginPath(); c.moveTo(92 + hy * .2, -212 + hy * .8); c.lineTo(134, -184 + hy * .8); c.stroke();  // obroża
    head(124, -246 + hy, opt.tongue);
  }
  c.restore();
}
// smycz: od obroży w górę poza kadr (właścicielka poza kadrem); punkt obroży liczony jak w dog()
function leash(c, x, gy, s, dir, mode, to, t, lift = 0) {
  const ax = x + dir * s * (mode === 'sit' ? 52 : 118), ay = gy - lift - s * (mode === 'sit' ? 206 : 196);
  c.save(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 5; c.lineCap = 'round';
  const mx = (ax + to[0]) / 2, my = Math.max(ay, to[1]) + 70 + 8 * Math.sin(t * 2.4);
  c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, to[0], to[1]); c.stroke(); c.restore();
}

// ════════════════ KAWALERKA: kanapa, okno z widokiem na park, stolik z telefonem
const FX = 400, FY = 1600, K = 1.4;
function parkWindow(c, x, y, w, h, t) {
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  nightSky(c, x, y, w, h);
  const gy = y + h * .8;
  spruce(c, x + w * .18, gy, h * .55, .8); spruce(c, x + w * .78, gy + 6, h * .62, .8); spruce(c, x + w * .5, gy - 10, h * .4, .7);
  lamp(c, x + w * .32, gy + 4, h * .42, t, .55);
  c.fillStyle = rgba([28, 70, 55]); c.fillRect(x, gy, w, h); c.fillStyle = rgba(PAPER, .45); c.fillRect(x, gy - 2, w, 6);
  bench(c, x + w * .62, gy + 26, .34);
  snowfall(c, x, y, w, h, t, 60, .75);
  c.restore();
  c.strokeStyle = rgba(SAGE, .42); c.lineWidth = 8; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .42); c.lineTo(x + w, y + h * .42); c.stroke();
  c.fillStyle = rgba(WOOD); rr(c, x - 22, y + h, w + 44, 20, 6); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 3; c.stroke();
}
function floorLine(c, FLy) {
  const fg = c.createLinearGradient(0, FLy, 0, FLy + 420); fg.addColorStop(0, rgba([8, 26, 19])); fg.addColorStop(1, rgba(BG0));
  c.fillStyle = fg; c.fillRect(-400, FLy, 1900, 800);
  c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-400, FLy); c.lineTo(1500, FLy); c.stroke();
  c.strokeStyle = rgba(SAGE, .06); for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-400, FLy + i * i * 16); c.lineTo(1500, FLy + i * i * 16); c.stroke(); }
}
function stool(c, x, top, FLy) {
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 7; c.lineCap = 'round';
  for (const dx of [-40, 40]) { c.beginPath(); c.moveTo(x + dx, top + 14); c.lineTo(x + dx * 1.15, FLy - 4); c.stroke(); }
  c.fillStyle = rgba(WOOD); rr(c, x - 64, top, 128, 18, 6); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  // kubek
  rr(c, x + 14, top - 52, 36, 50, 6); c.fillStyle = rgba([24, 74, 57]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.stroke();
  c.beginPath(); c.arc(x + 52, top - 28, 11, -1.2, 1.2); c.stroke();
}
function phoneOnTable(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-50, 0); c.lineTo(46, 0); c.lineTo(60, -22); c.lineTo(-36, -22); c.closePath();
  c.fillStyle = rgba([14, 44, 33]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(-42, -3); c.lineTo(40, -3); c.lineTo(51, -19); c.lineTo(-31, -19); c.closePath(); c.fillStyle = rgba(MINT, .7 + .15 * Math.sin(t * 5)); c.fill();
  const g = c.createRadialGradient(5, -12, 4, 5, -12, 120); g.addColorStop(0, rgba(MINT, .22)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(-130, -140, 270, 200);
  c.restore();
}
// łukowa lampa stojąca nad kanapą (świat ON: kawalerka)
function arcLamp(c, t) {
  const g = c.createRadialGradient(300, 820, 10, 300, 820, 420); g.addColorStop(0, rgba(MINT, .1 + .01 * Math.sin(t * 2))); g.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = g; c.fillRect(-120, 400, 840, 840);
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-40, 1598); c.lineTo(-40, 820); c.quadraticCurveTo(-40, 640, 260, 700); c.stroke();
  c.beginPath(); c.moveTo(230, 690); c.lineTo(330, 700); c.lineTo(350, 770); c.lineTo(212, 756); c.closePath();
  c.fillStyle = rgba([24, 74, 57]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke();
  c.beginPath(); c.ellipse(281, 763, 66, 9, .07, 0, Math.PI); c.strokeStyle = rgba(MINT, .55); c.lineWidth = 4; c.stroke();
}
function flat(c, t) {
  arcLamp(c, t);
  parkWindow(c, 620, 590, 380, 520, t);
  floorLine(c, FY);
  stool(c, 990, 1330, FY);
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

// ── przedpokój: drzwi wejściowe, obok deseczka z haczykami i klucz (tag NFC); open 0..1 – drzwi na zimową noc
const HFY = 1640;
function hallway(c, t, open) {
  c.fillStyle = rgba([7, 24, 18]); c.fillRect(-300, 0, 1700, HFY);
  const lg = c.createRadialGradient(420, 640, 20, 420, 640, 760); lg.addColorStop(0, rgba(SAGE, .09)); lg.addColorStop(1, rgba(SAGE, 0)); c.fillStyle = lg; c.fillRect(-300, 0, 1700, HFY);
  // lampa sufitowa
  c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 4; c.beginPath(); c.moveTo(420, 540); c.lineTo(420, 600); c.stroke();
  c.beginPath(); c.ellipse(420, 612, 60, 16, 0, 0, TAU); c.fillStyle = rgba([24, 74, 57]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.stroke();
  // drzwi: otwór z widokiem na noc, skrzydło zwęża się
  const dx = 740, dy = 640, dw = 290, dh = HFY - 640;
  c.save(); c.beginPath(); c.rect(dx, dy, dw, dh); c.clip();
  nightSky(c, dx, dy, dw, dh);
  spruce(c, dx + 200, dy + dh * .86, dh * .5, .8); lamp(c, dx + 50, dy + dh * .88, dh * .46, t, .55);
  c.fillStyle = rgba([28, 70, 55]); c.fillRect(dx, dy + dh * .86, dw, dh); c.fillStyle = rgba(PAPER, .45); c.fillRect(dx, dy + dh * .86 - 2, dw, 6);
  snowfall(c, dx, dy, dw, dh, t, 40, .8);
  c.restore();
  if (open > 0) { c.fillStyle = rgba(PAPER, .06 * open); c.beginPath(); c.moveTo(dx, HFY); c.lineTo(dx + dw, HFY); c.lineTo(dx + dw - 40, HFY + 260); c.lineTo(dx - 220, HFY + 260); c.closePath(); c.fill(); }
  const leaf = dw * (1 - .86 * open);
  c.fillStyle = rgba([12, 38, 29]); c.fillRect(dx + dw - leaf, dy, leaf, dh); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 5; c.strokeRect(dx + dw - leaf, dy, leaf, dh);
  if (open < .4) {
    c.strokeStyle = rgba(SAGE, .18); c.lineWidth = 3; rr(c, dx + dw - leaf + 36, dy + 60, leaf - 72, 360, 6); c.stroke(); rr(c, dx + dw - leaf + 36, dy + 480, leaf - 72, 420, 6); c.stroke();
    c.beginPath(); c.arc(dx + dw - leaf + 30, dy + 520, 13, 0, TAU); c.fillStyle = rgba(SAGE, .7); c.fill();
    c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx + dw - leaf + 30, dy + 520); c.lineTo(dx + dw - leaf + 80, dy + 520); c.stroke();
  }
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 8; c.strokeRect(dx - 4, dy - 4, dw + 8, dh + 4);
  floorLine(c, HFY);
  rr(c, dx - 10, HFY + 4, dw + 20, 26, 8); c.fillStyle = rgba([16, 50, 38]); c.fill();
  // buty na wycieraczce
  for (const bx of [810, 880]) { c.beginPath(); c.ellipse(bx, HFY + 2, 30, 13, 0, Math.PI, TAU); c.fillStyle = rgba([14, 44, 33]); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke(); }
  // deseczka z haczykami tuż przy drzwiach
  c.fillStyle = rgba(WOOD); rr(c, 520, 850, 190, 30, 8); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 8; c.lineCap = 'round';
  for (const hx of [560, 615, 670]) { c.beginPath(); c.moveTo(hx, 866); c.lineTo(hx, 896); c.quadraticCurveTo(hx, 916, hx + 16, 906); c.stroke(); }
  // klucz: tag NFC na kółku, kołysze się po potrąceniu
  const sw = .16 * Math.sin((t - E.jingle) * 9) * Math.exp(-Math.max(0, t - E.jingle) * 2.2) * (t > E.jingle ? 1 : 0) + .02 * Math.sin(t * 2);
  c.save(); c.translate(615, 906); c.rotate(sw);
  const pul = .6 + .25 * Math.sin(t * 4);
  const g = c.createRadialGradient(0, 96, 10, 0, 96, 190); g.addColorStop(0, rgba(MINT, .32 * pul)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(-200, -100, 400, 400);
  c.beginPath(); c.arc(0, 16, 16, 0, TAU); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 5; c.stroke();
  c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 4; c.beginPath(); c.moveTo(0, 32); c.lineTo(0, 48); c.stroke();
  c.beginPath(); c.arc(0, 94, 46, 0, TAU); c.fillStyle = rgba([14, 60, 44]); c.fill(); c.strokeStyle = rgba(MINT); c.lineWidth = 6; c.stroke();
  keyGlyph(c, 2, 94, 42, MINT, 1);
  c.restore();
}

// ── park nocą: wspólna scenografia dni (gy = linia gruntu)
const PGY = 1600;
function park(c, t, opt = {}) {
  nightSky(c, -300, 0, 1700, PGY);
  // dalekie bloki z oknami za drzewami
  c.fillStyle = rgba([8, 26, 19]); c.fillRect(-300, 980, 520, 640); c.fillRect(760, 1040, 640, 600);
  for (let i = 0; i < 18; i++) { const [a, b] = BWIN[i]; const bx = a < .5 ? -260 + a * 2 * 440 : 790 + (a - .5) * 2 * 520, by = (a < .5 ? 1020 : 1080) + b * 380; c.fillStyle = rgba(b > .5 ? MINT : SAGE, b > .5 ? .16 : .05); c.fillRect(Math.round(bx / 10) * 10, Math.round(by / 10) * 10, 22, 28); }
  spruce(c, -40, PGY - 30, 560, .75); spruce(c, 1040, PGY - 20, 620, .75); spruce(c, 160, PGY - 60, 380, .6);
  if (opt.lampX !== undefined) lamp(c, opt.lampX, PGY + 6, 760, t, 1);
  snowGround(c, PGY);
  if (opt.benchX !== undefined) bench(c, opt.benchX, PGY + 40, .95);
}

// ════════════════ KLATKA
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  background(ctx);

  // ── 1. wieczór w kawalerce: za oknem park w śniegu; ręka sama sięga po telefon
  if (inS(t, 'hook')) {
    ctx.save();
    camera(ctx, [470, 1240], [470, 1240], lerp(1.0, 1.06, ease(prog(t, 0, S.hook[1]))));
    flat(ctx, t);
    const pr = ease(prog(t, E.reach, E.reach + .25));
    if (pr < .6) phoneOnTable(ctx, 980, 1326, 1.1, t);
    if (t < E.reach) drawChar(ctx, blinkOn(t) ? 'sit/down' : 'sit/thinking', FX, FY, K, t);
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

  // ── 3. przedpokój: podchodzi do klucza, patrzy na drzwi – i wychodzi
  if (inS(t, 'hall')) {
    ctx.save();
    const u = prog(t, S.hall[0], S.hall[1]);
    camera(ctx, [540, 1100], [540, 1110], lerp(1.0, 1.06, ease(u)));
    const open = ease(prog(t, E.door, E.door + .4));
    hallway(ctx, t, open);
    const k = 1.32;
    const [w0, w1] = TL.walks[0], [v0, v1] = TL.walks[1];
    if (t < w1) walker(ctx, t, w0, lerp(40, 330, prog(t, w0, w1)), HFY, k, 'neutral');
    else if (t < v0) {
      const kk = blinkOn(t) ? 'stand/down' : (t < E.idea ? 'stand/thinking' : 'stand/happy');
      if (t >= E.idea && t < E.idea + .16) charX(ctx, 'stand/thinking', 'stand/happy', prog(t, E.idea, E.idea + .16), 330, HFY, k, t);
      else drawChar(ctx, kk, 330, HFY, k, t);
    } else walker(ctx, t, v0, lerp(330, 900, ease(prog(t, v0, v1))), HFY, k * lerp(1, .94, prog(t, v0, v1)), 'happy', 1 - prog(t, v1 - .28, v1));
    ctx.restore();
  }

  // ── 4. na dworze: wychodzi z bloku w śnieg, park zaczyna się za latarnią
  if (inS(t, 'out')) {
    ctx.save();
    const u = prog(t, S.out[0], S.out[1]);
    camera(ctx, [lerp(470, 560, ease(u)), 1200], [470, 1200], 1.0);
    nightSky(ctx, -300, 0, 1800, PGY);
    block(ctx, -300, 420, 560, PGY, 160, lerp(.9, .5, u), t);
    spruce(ctx, 900, PGY - 10, 560, .75); spruce(ctx, 1160, PGY - 40, 430, .65);
    lamp(ctx, 620, PGY + 6, 760, t, 1);
    snowGround(ctx, PGY);
    walker(ctx, t, TL.walks[2][0], lerp(200, 760, u), PGY + 70, 1.26, 'neutral');
    snowfall(ctx, -300, 0, 1800, 1900, t, 120, .7);
    ctx.restore();
  }

  // ── 5. dni w parku: 3 (sam, ławka), 7 (pies na smyczy zaczepia), 14 (pies skacze z radości)
  if (inS(t, 'd3')) {
    ctx.save();
    const u = prog(t, S.d3[0], S.d3[1]);
    camera(ctx, [470, 1250], [470, 1250], lerp(1.04, 1.08, ease(u)));
    park(ctx, t, { lampX: 760, benchX: 820 });
    walker(ctx, t, TL.walks[3][0], lerp(120, 560, u), PGY + 70, 1.28, 'neutral');
    snowfall(ctx, -300, 0, 1800, 1900, t, 110, .7);
    ctx.restore();
  }
  if (inS(t, 'd7')) {
    ctx.save();
    const u = prog(t, S.d7[0], S.d7[1]);
    camera(ctx, [520, 1300], [470, 1260], lerp(1.1, 1.14, ease(u)));
    park(ctx, t, { lampX: 140 });
    const [w0, w1] = TL.walks[4];
    if (t < w1) walker(ctx, t, w0, lerp(250, 320, prog(t, w0, w1)), PGY + 70, 1.28, 'neutral');
    else {
      const kk = blinkOn(t) ? 'stand/down' : (t < E.woof - .05 ? 'stand/surprised' : 'stand/happy');
      if (t >= E.woof - .05 && t < E.woof + .12) charX(ctx, 'stand/surprised', 'stand/happy', prog(t, E.woof - .05, E.woof + .12), 320, PGY + 70, 1.28, t);
      else drawChar(ctx, kk, 320, PGY + 70, 1.28, t);
    }
    const dIn = eOut(prog(t, E.dog, E.dog + .55)), dx = lerp(1260, 720, dIn), walking = dIn < .98;
    leash(ctx, dx, PGY + 96, 1.15, -1, 'stand', [1220, 860], t);
    dog(ctx, dx, PGY + 96, 1.15, -1, t, walking ? 'walk' : 'stand', { sniff: !walking && t < E.woof, tongue: t > E.woof });
    snowfall(ctx, -300, 0, 1800, 1900, t, 100, .7);
    ctx.restore();
  }
  if (inS(t, 'd14')) {
    ctx.save();
    const u = prog(t, S.d14[0], S.d14[1]);
    camera(ctx, [470, 1300], [470, 1280], lerp(1.12, 1.16, ease(u)));
    park(ctx, t, { lampX: 760, benchX: 1060 });
    drawChar(ctx, blinkOn(t) ? 'hold/down' : 'hold/happy', 330, PGY + 70, 1.28, t);
    const hop = t >= E.jump;
    const lift = hop ? Math.sin(Math.PI * ((t * 3.2) % 1)) * 46 * 1.15 : 0;
    leash(ctx, 620, PGY + 96, 1.15, -1, 'stand', [1220, 820], t, lift * .6);
    dog(ctx, 620, PGY + 96, 1.15, -1, t, hop ? 'hop' : 'stand', { tongue: true, wagFast: true });
    snowfall(ctx, -300, 0, 1800, 1900, t, 100, .7);
    ctx.restore();
  }

  // ── 6. puenta: pod blokiem pies siedzi i czeka; drzwi się otwierają, on wychodzi
  if (t >= S.punch[0] && t < S.end[0] + .05) {
    ctx.save();
    ctx.globalAlpha = 1 - ease(prog(t, S.end[0] - .3, S.end[0]));
    const u = prog(t, S.punch[0], S.end[0]);
    camera(ctx, [470, 1300], [470, 1300], lerp(.98, 1.03, ease(u)));
    nightSky(ctx, -300, 0, 1800, PGY);
    const open = ease(prog(t, E.open, E.open + .35));
    block(ctx, -300, 1400, 760, PGY, 330, open, t, .55);
    lamp(ctx, 1010, PGY + 6, 640, t, .85);
    snowGround(ctx, PGY);
    if (t >= E.open + .1) {
      const p = ease(prog(t, E.open + .1, E.open + .65));
      drawChar(ctx, blinkOn(t) ? 'stand/down' : 'stand/happy', lerp(330, 380, p), PGY + lerp(-6, 60, p), lerp(.86, 1.2, p), t, Math.min(1, p * 1.6));
    }
    const up = t >= E.open + .32;
    const lift = up ? Math.sin(Math.PI * ((t * 3.2) % 1)) * 46 * 1.1 : 0;
    leash(ctx, 700, PGY + 110, 1.1, -1, up ? 'stand' : 'sit', [1240, 1000], t, lift * .6);
    dog(ctx, 700, PGY + 110, 1.1, -1, t, up ? 'hop' : 'sit', { tongue: up, wagFast: true, headTilt: up ? 0 : -.12 });
    snowfall(ctx, -300, 0, 1800, 1900, t, 110, .7);
    ctx.restore();
  }

  // ── plansze
  if (inS(t, 'hook')) lines(ctx, t, S.hook[1], [['Mieszkam obok parku.', 0, INK, 404], ['Nigdy tam nie byłem.', 0, MINT, 494]], 86);
  if (t >= S.lock[0] && t < E.idea + .3) lines(ctx, t, E.idea + .3, [['Klucz do Instagrama', S.lock[0] + .05, INK, 404], ['wisi przy drzwiach.', S.lock[0] + .25, MINT, 494]], 86);
  if (t >= E.idea + .32 && t < S.out[1]) lines(ctx, t, S.out[1], [['Skoro już wstałem,', E.idea + .34, INK, 404], ['wyjdę na chwilę.', E.idea + .54, MINT, 494]], 86);
  if (t >= S.d3[0] && t < S.d14[1]) dayLabel(ctx, t);
  if (inS(t, 'punch')) lines(ctx, t, S.punch[1], [['Pies sąsiadki', S.punch[0] + .08, INK, 404], ['już na mnie czeka.', S.punch[0] + .28, MINT, 494]], 88);
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  for (const cu of TL.cuts) { const d = Math.abs(t - cu); if (d < .1) { ctx.fillStyle = rgba(BG0, .45 * (1 - d / .1)); ctx.fillRect(0, 0, W, H); } }
  ctx.restore();
}

// „Dzień 3 → 7 → 14”: słowo stoi, zmienia się tylko liczba
function dayLabel(c, t) {
  const size = 96; font(c, 'M8', size);
  const wDay = c.measureText('Dzień ').width, wMax = c.measureText('Dzień 14').width, x0 = CX - wMax / 2;
  const a = ease(prog(t, S.d3[0], S.d3[0] + .25)) * (1 - prog(t, S.d14[1] - .25, S.d14[1]));
  c.save(); c.shadowColor = 'rgba(3,12,9,.85)'; c.shadowBlur = 26;
  text(c, 'Dzień', x0, 460, 'M8', size, INK, a, 'left');
  for (const [k, n] of [['d3', '3'], ['d7', '7'], ['d14', '14']]) {
    const [s0, s1] = S[k];
    const pin = k === 'd3' ? 1 : ease(prog(t, s0, s0 + .22)), pout = k === 'd14' ? 0 : ease(prog(t, s1 - .12, s1 + .1));
    if (t < s0 - .01 || t > s1 + .1) continue;
    const aa = Math.min(pin, 1 - pout) * a; if (aa <= 0) continue;
    text(c, n, x0 + wDay, 460 + (1 - pin) * 40 - pout * 40, 'M8', size, MINT, aa, 'left');
  }
  c.restore();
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
