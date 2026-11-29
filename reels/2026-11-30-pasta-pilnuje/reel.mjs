// Key to Focus – rolka „Pasta pilnuje” (format B: mem / POV, styl v2)
// POV: jesteś pastą do zębów. Twój kod kreskowy właśnie został kluczem do Instagrama.
// O 23:47 ktoś przychodzi po kod… i wychodzi z umytymi zębami.
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── paleta v2 (stała tożsamość: ciemna zieleń + mięta)
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241], DIM = [120, 160, 145];
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (p, q, u) => [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * u));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = t => 1 - Math.pow(1 - t, 3);
const TAU = Math.PI * 2;
const CX = 470;
const mod = (a, n) => ((a % n) + n) % n;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

const main = createCanvas(W, H), ctx = main.getContext('2d');
const glow = createCanvas(270, 480);
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 7; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();

const font = (c, fam, size) => { c.font = `${size}px ${fam}`; };
function fit(c, text, fam, max, maxW) { font(c, fam, max); const w = c.measureText(text).width; return w > maxW ? Math.floor(max * maxW / w) : max; }
function text(c, str, x, y, fam, size, col, a = 1, align = 'center') { c.save(); font(c, fam, size); c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = rgba(col, a); c.fillText(str, x, y); c.restore(); }
function spaced(c, str, x, y, sp, fam, size, col, a = 1, align = 'center') {
  c.save(); font(c, fam, size); c.fillStyle = rgba(col, a);
  const ws = [...str].map(ch => c.measureText(ch).width), tot = ws.reduce((p, q) => p + q, 0) + sp * (str.length - 1);
  let cx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  [...str].forEach((ch, i) => { c.fillText(ch, cx, y); cx += ws[i] + sp; }); c.restore();
  return tot;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// nagłówek: dwie linie, łagodne wejście i wyjście; druga linia miętowa (narzędzie stylu v2)
function headline(c, t, a0, a1, l1, l2, opt = {}) {
  const d = opt.delay || 0;
  const inP = ease(prog(t, a0 + d, a0 + d + .55)), outP = opt.keep ? 0 : prog(t, a1 - .35, a1);
  const first = opt.instant ? 1 : inP;
  const a = first * (1 - outP); if (a <= 0) return;
  const s1 = fit(c, l1, 'M8', opt.size1 || 84, 760), s2 = fit(c, l2, 'M8', opt.size2 || 84, 760);
  const y0 = (opt.y || 372) + (1 - first) * 26 - outP * 18;
  text(c, l1, CX, y0, 'M8', s1, INK, a);
  const in2 = opt.instant ? 1 : ease(prog(t, a0 + d + .35, a0 + d + .95));
  text(c, l2, CX, y0 + s1 * 1.18 + (1 - in2) * 20, 'M8', s2, MINT, in2 * (1 - outP));
}

// ── światło w łazience: dzień → zgaszone → 23:47 zapalone → zgaszone
const NIGHT = .14;
function light(t) {
  let L = 1;
  if (t >= E.lightOff1) L = lerp(1, NIGHT, ease(prog(t, E.lightOff1, E.lightOff1 + .28)));
  if (t >= E.lightOn) L = lerp(NIGHT, 1, ease(prog(t, E.lightOn, E.lightOn + .16)));
  if (t >= E.lightOff2) L = lerp(1, NIGHT, ease(prog(t, E.lightOff2, E.lightOff2 + .3)));
  return L;
}

// ── ściana z kafli (rysowana raz)
const TILE = 132, SHELF_Y = 1150, RIM_Y = 1522;
const wall = (() => {
  const g = createCanvas(W, H), x = g.getContext('2d'), r = rng(4);
  x.fillStyle = rgba([5, 17, 13]); x.fillRect(0, 0, W, H);
  for (let j = -1; j * TILE < H + TILE; j++) for (let i = -1; i * TILE < W + TILE; i++) {
    const tx = i * TILE + 26, ty = j * TILE + 40, v = r();
    x.fillStyle = rgba(mix([11, 35, 27], [16, 47, 37], v)); rr(x, tx + 3, ty + 3, TILE - 6, TILE - 6, 7); x.fill();
    const gr = x.createLinearGradient(tx, ty, tx + TILE, ty + TILE); gr.addColorStop(0, rgba(INK, .045)); gr.addColorStop(.45, rgba(INK, 0)); gr.addColorStop(1, rgba(BG0, .25));
    x.fillStyle = gr; rr(x, tx + 3, ty + 3, TILE - 6, TILE - 6, 7); x.fill();
  }
  return g;
})();

function room(c, t, L) {
  c.drawImage(wall, 0, 0);
  // plama światła z lampy nad lustrem
  const g = c.createRadialGradient(CX + 40, 620, 40, CX + 40, 700, 1050);
  g.addColorStop(0, rgba(SAGE, .16 * L)); g.addColorStop(.5, rgba(SAGE, .06 * L)); g.addColorStop(1, rgba(SAGE, 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // cień pod półką
  c.save(); c.translate(490, SHELF_Y + 22); c.scale(1, .16);
  const sg = c.createRadialGradient(0, 0, 40, 0, 0, 470); sg.addColorStop(0, rgba(BG0, .6)); sg.addColorStop(.7, rgba(BG0, .3)); sg.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = sg; c.beginPath(); c.arc(0, 0, 470, 0, TAU); c.fill(); c.restore();
  // wsporniki półki
  for (const bx of [170, 800]) {
    c.fillStyle = rgba(mix([40, 90, 72], SAGE, .3 * L)); rr(c, bx - 9, SHELF_Y + 10, 18, 70, 6); c.fill();
    c.fillStyle = rgba(INK, .18 * L); c.fillRect(bx - 6, SHELF_Y + 14, 3, 60);
  }
}

// ── szklana półka: górna tafla pod przedmiotami, przednia krawędź nad nimi
function shelfTop(c, L) {
  c.fillStyle = rgba(SAGE, .1 + .06 * L); c.beginPath(); c.moveTo(118, SHELF_Y - 16); c.lineTo(862, SHELF_Y - 16); c.lineTo(878, SHELF_Y); c.lineTo(102, SHELF_Y); c.fill();
}
function shelfFront(c, L) {
  rr(c, 100, SHELF_Y, 780, 18, 5); c.fillStyle = rgba(MINT, .1 + .1 * L); c.fill();
  c.strokeStyle = rgba(MINT, .25 + .3 * L); c.lineWidth = 2.5; c.beginPath(); c.moveTo(104, SHELF_Y + 1); c.lineTo(876, SHELF_Y + 1); c.stroke();
  c.strokeStyle = rgba(INK, .12 + .2 * L); c.lineWidth = 1.5; c.beginPath(); c.moveTo(110, SHELF_Y + 16); c.lineTo(870, SHELF_Y + 16); c.stroke();
}

// ── eukaliptus w buteleczce
const LEAVES = (() => { const r = rng(21), a = []; for (const [sx, sy, ex, ey, ph] of [[178, 1018, 132, 790, 0], [180, 1018, 206, 768, 1.3], [182, 1018, 246, 842, 2.4]]) for (let k = 0; k < 9; k++) { const u = .12 + k * .1; a.push({ sx, sy, ex, ey, ph, u, side: k % 2 ? 1 : -1, r: 13 + r() * 7 - k * .5, v: r() }); } return a; })();
function eucalyptus(c, t, L) {
  const sway = Math.sin(t * .9) * 4;
  c.lineCap = 'round';
  for (const [sx, sy, ex, ey, ph] of [[178, 1018, 132, 790, 0], [180, 1018, 206, 768, 1.3], [182, 1018, 246, 842, 2.4]]) {
    c.strokeStyle = rgba(mix([40, 92, 72], SAGE, .25 * L)); c.lineWidth = 3.5; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(lerp(sx, ex, .5) + (ex - sx) * .2, lerp(sy, ey, .5), ex + sway * Math.sin(ph + 1), ey); c.stroke();
  }
  for (const f of LEAVES) {
    const x = lerp(f.sx, f.ex + sway * Math.sin(f.ph + 1), f.u) + f.side * (f.r * .8), y = lerp(f.sy, f.ey, f.u);
    c.fillStyle = rgba(mix([44, 104, 82], [96, 160, 134], f.v * .6 + .2 * L)); c.beginPath(); c.ellipse(x, y, f.r, f.r * .86, f.side * .4, 0, TAU); c.fill();
    c.strokeStyle = rgba(SAGE, .16 + .14 * L); c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = rgba(BG0, .25); c.beginPath(); c.moveTo(x - f.side * f.r * .7, y + 2); c.lineTo(x + f.side * f.r * .4, y - 1); c.stroke();
  }
  // buteleczka
  c.save();
  c.beginPath(); c.moveTo(166, 1008); c.lineTo(166, 1040); c.bezierCurveTo(134, 1052, 128, 1084, 130, 1112); c.lineTo(132, 1140); c.quadraticCurveTo(134, SHELF_Y - 8, 150, SHELF_Y - 8); c.lineTo(210, SHELF_Y - 8); c.quadraticCurveTo(226, SHELF_Y - 8, 228, 1140); c.lineTo(230, 1112); c.bezierCurveTo(232, 1084, 226, 1052, 194, 1040); c.lineTo(194, 1008); c.closePath();
  c.fillStyle = rgba(SAGE, .1 + .05 * L); c.fill(); c.strokeStyle = rgba(SAGE, .35 + .25 * L); c.lineWidth = 2.5; c.stroke();
  c.fillStyle = rgba(MINT, .07 + .05 * L); c.fillRect(134, 1096, 92, 46);
  c.fillStyle = rgba(INK, .14 * L + .04); c.fillRect(142, 1060, 6, 74);
  c.restore();
}

// ── kubek i szczoteczka
const CUP_X = 322, CUP_TOP = 998;
function cupBack(c, L) {
  c.beginPath(); c.moveTo(CUP_X - 60, CUP_TOP); c.lineTo(CUP_X + 60, CUP_TOP); c.lineTo(CUP_X + 52, SHELF_Y - 8); c.quadraticCurveTo(CUP_X + 50, SHELF_Y - 2, CUP_X + 40, SHELF_Y - 2); c.lineTo(CUP_X - 40, SHELF_Y - 2); c.quadraticCurveTo(CUP_X - 50, SHELF_Y - 2, CUP_X - 52, SHELF_Y - 8); c.closePath();
  c.fillStyle = rgba(SAGE, .07 + .05 * L); c.fill();
}
function cupFront(c, L, wet) {
  c.beginPath(); c.moveTo(CUP_X - 60, CUP_TOP); c.lineTo(CUP_X - 52, SHELF_Y - 8); c.quadraticCurveTo(CUP_X - 50, SHELF_Y - 2, CUP_X - 40, SHELF_Y - 2); c.lineTo(CUP_X + 40, SHELF_Y - 2); c.quadraticCurveTo(CUP_X + 50, SHELF_Y - 2, CUP_X + 52, SHELF_Y - 8); c.lineTo(CUP_X + 60, CUP_TOP);
  c.strokeStyle = rgba(SAGE, .4 + .3 * L); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.ellipse(CUP_X, CUP_TOP, 60, 10, 0, 0, TAU); c.strokeStyle = rgba(SAGE, .3 + .3 * L); c.lineWidth = 2.5; c.stroke();
  c.fillStyle = rgba(INK, .05 + .14 * L); c.beginPath(); c.moveTo(CUP_X - 44, CUP_TOP + 18); c.lineTo(CUP_X - 32, CUP_TOP + 18); c.lineTo(CUP_X - 28, SHELF_Y - 16); c.lineTo(CUP_X - 38, SHELF_Y - 16); c.fill();
  // grube szklane dno
  c.fillStyle = rgba(SAGE, .1 + .08 * L); rr(c, CUP_X - 48, SHELF_Y - 22, 96, 18, 6); c.fill();
  // krople na szkle po myciu zębów
  if (wet > 0) { const r = rng(9); for (let k = 0; k < 9; k++) { const x = CUP_X - 44 + r() * 88, y = CUP_TOP + 20 + r() * 110 + wet * 0; c.fillStyle = rgba(INK, (.25 + .3 * L) * wet); c.beginPath(); c.ellipse(x, y, 2.6, 3.6, 0, 0, TAU); c.fill(); } }
}
function toothbrush(c, t, L) {
  const out = ease(prog(t, E.brushOut, E.brushOut + .42)), back = ease(prog(t, E.brushBack, E.brushHome));
  const away = out * (1 - back);
  const settle = t > E.brushHome ? Math.sin((t - E.brushHome) * 9) * Math.exp(-(t - E.brushHome) * 5) * .05 : 0;
  c.save();
  c.translate(CUP_X + away * 720, SHELF_Y - 14 - Math.sin(away * Math.PI * .5) * 230);
  c.rotate(.15 + away * .5 + settle);
  const HC = mix([30, 150, 110], MINT, .25 * L);
  // rączka: szerszy chwyt, cieńsza szyjka
  c.fillStyle = rgba(HC);
  c.beginPath(); c.moveTo(-11, 0); c.lineTo(-13, -190); c.quadraticCurveTo(-13, -230, -7, -262); c.lineTo(-7, -300); c.lineTo(9, -300); c.lineTo(9, -262); c.quadraticCurveTo(15, -230, 13, -190); c.lineTo(11, 0); c.closePath(); c.fill();
  rr(c, -10, -362, 20, 70, 10); c.fill();
  c.fillStyle = rgba(INK, .12 + .25 * L); c.fillRect(-7, -250, 4, 230);
  // gumowy uchwyt
  rr(c, -9, -170, 18, 70, 8); c.fillStyle = rgba(mix([14, 70, 52], SAGE, .15 * L)); c.fill();
  // włosie (od strony pasty)
  c.fillStyle = rgba(mix(SAGE, INK, .4 * L));
  for (let k = 0; k < 7; k++) { rr(c, 9, -356 + k * 9, 24, 6.5, 3); c.fill(); }
  // krople po powrocie
  if (t > E.brushHome) { const wa = clamp(1 - (t - E.brushHome) / 3) * .8; c.fillStyle = rgba(INK, wa * (.4 + .5 * L)); for (const [x, y] of [[20, -320], [30, -300], [-4, -280], [24, -342]]) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } }
  c.restore();
}

// ── tubka pasty (bohaterka) z kodem kreskowym
const TX0 = 440, TY = 1100;
const BAR = (() => { const r = rng(590), a = []; let x = 0; while (x < 92) { const w = [2, 2, 3, 4, 2, 5][Math.floor(r() * 6)]; a.push([x, w]); x += w + [2, 3, 2, 4][Math.floor(r() * 4)]; } return a; })();
function barcode(c, x, y, w, h, L, bright = 1) {
  rr(c, x, y, w, h, 4); c.fillStyle = rgba(mix([120, 160, 145], INK, .35 + .65 * L * bright)); c.fill();
  const sx = w / 104;
  c.fillStyle = rgba([8, 30, 22]);
  for (const [bx, bw] of BAR) c.fillRect(x + 6 * sx + bx * sx, y + h * .12, bw * sx, h * .62);
  font(c, 'JB5', Math.round(h * .17)); c.textAlign = 'center'; c.fillText('5 901234 123457', x + w / 2, y + h * .93); c.textAlign = 'left';
}
function tubeHalf(x, dent) {
  // połowa wysokości tubki wzdłuż osi x (bez nakrętki)
  if (x < TX0 + 30) return 54;
  if (x < 716) { const u = (x - TX0 - 30) / (716 - TX0 - 30); return lerp(50, 47, u) - dent * 13 * Math.exp(-Math.pow((x - 612) / 46, 2)); }
  if (x < 748) { const u = (x - 716) / 32; return lerp(47, 18, ease(u)); }
  return 18;
}
function tube(c, t, L) {
  const dent = ease(prog(t, E.squeeze, E.squeeze + .35));
  const off = ease(prog(t, E.capOff, E.capOff + .25)), on = ease(prog(t, E.capOn, E.capOn + .25)), capAway = off * (1 - on);
  // cień na półce
  c.fillStyle = rgba(BG0, .45); c.beginPath(); c.ellipse(620, SHELF_Y - 4, 200, 9, 0, 0, TAU); c.fill();
  // korpus (zgrzew po lewej z ząbkami)
  c.beginPath();
  c.moveTo(TX0, TY - 54);
  for (let x = TX0 + 30; x <= 760; x += 4) c.lineTo(x, TY - tubeHalf(x, dent));
  for (let x = 760; x >= TX0 + 30; x -= 4) c.lineTo(x, TY + tubeHalf(x, dent));
  c.lineTo(TX0, TY + 54);
  for (let k = 0; k < 9; k++) { const y = TY + 54 - k * 12; c.lineTo(TX0 + (k % 2 ? 0 : -5), y - 6); }
  c.closePath();
  const bg = c.createLinearGradient(0, TY - 54, 0, TY + 54);
  bg.addColorStop(0, rgba(mix([90, 140, 122], [214, 240, 230], L))); bg.addColorStop(.35, rgba(mix([80, 128, 110], [190, 228, 214], L))); bg.addColorStop(1, rgba(mix([40, 76, 62], [118, 172, 152], L)));
  c.fillStyle = bg; c.fill();
  c.save(); c.clip();
  // miętowy pasek i napis
  c.fillStyle = rgba(mix([20, 110, 80], MINT, .2 + .6 * L)); c.fillRect(TX0, TY - 40, 330, 24);
  c.fillStyle = rgba(BG0, .9); font(c, 'JB7', 20); c.fillText('MIĘTA', 498, TY - 21);
  c.fillStyle = rgba(BG0, .55); font(c, 'M6', 17); c.fillText('pasta do zębów', 590, TY - 21);
  // zgrzew: pionowe prążki
  c.strokeStyle = rgba(BG0, .25); c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(TX0 + 6 + k * 6, TY - 56); c.lineTo(TX0 + 6 + k * 6, TY + 56); c.stroke(); }
  // połysk
  c.fillStyle = rgba(INK, .08 + .2 * L); c.fillRect(TX0, TY - 34 + 28, 300, 5);
  // wgniecenie po wyciśnięciu
  if (dent > 0) { const dg = c.createRadialGradient(612, TY - 30, 4, 612, TY - 30, 60); dg.addColorStop(0, rgba(BG0, .35 * dent)); dg.addColorStop(1, rgba(BG0, 0)); c.fillStyle = dg; c.fillRect(540, TY - 60, 150, 90); }
  c.restore();
  barcode(c, 528, TY - 4, 126, 52, L);
  // nakrętka (zdejmowana do mycia zębów)
  const capX = 748 + capAway * 54, capY = TY + capAway * 6, capR = capAway * .25;
  c.save(); c.translate(capX, capY); c.rotate(capR);
  rr(c, 0, -44, 62, 88, 10); c.fillStyle = rgba(mix([14, 52, 40], [28, 96, 74], L)); c.fill();
  c.strokeStyle = rgba(BG0, .45); c.lineWidth = 2; for (let k = 1; k < 9; k++) { c.beginPath(); c.moveTo(k * 7, -40); c.lineTo(k * 7, 40); c.stroke(); }
  c.fillStyle = rgba(INK, .08 + .14 * L); c.fillRect(4, -36, 54, 6);
  c.restore();
}

// ── „awans”: miętowe narożniki wokół kodu na tubce (zostają i świecą po ciemku)
function badge(c, t, L) {
  const p = eOut(prog(t, E.badge, E.badge + .6)); if (p <= 0) return;
  const x0 = 528 - 12, y0 = TY - 4 - 12, w = 126 + 24, h = 52 + 24, cx = x0 + w / 2, cy = y0 + h / 2;
  const s = lerp(1.5, 1, p), breathe = 1 + .03 * Math.sin(t * 2.2);
  const dark = 1 - L;
  const g = c.createRadialGradient(cx, cy, 10, cx, cy, 130); g.addColorStop(0, rgba(MINT, (.1 + .18 * dark) * p)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.fillRect(cx - 140, cy - 140, 280, 280);
  c.save(); c.translate(cx, cy); c.scale(s * breathe, s * breathe);
  c.strokeStyle = rgba(MINT, p); c.lineWidth = 4; c.lineCap = 'round';
  const hw = w / 2, hh = h / 2, arm = 16;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(sx * hw, sy * (hh - arm)); c.lineTo(sx * hw, sy * hh); c.lineTo(sx * (hw - arm), sy * hh); c.stroke(); }
  c.restore();
}

// ── umywalka, kran, krople
function sink(c, t, L) {
  const fg = c.createLinearGradient(0, RIM_Y, 0, H); fg.addColorStop(0, rgba(mix([18, 56, 44], [40, 98, 79], L * .7))); fg.addColorStop(1, rgba([8, 26, 20]));
  rr(c, 30, RIM_Y, 1020, H - RIM_Y + 40, 30); c.fillStyle = fg; c.fill();
  c.strokeStyle = rgba(SAGE, .25 + .35 * L); c.lineWidth = 3; c.beginPath(); c.moveTo(60, RIM_Y + 2); c.lineTo(1020, RIM_Y + 2); c.stroke();
  // kran: szyjka z obrzeża, łuk, wylewka w dół
  const chrome = rgba(mix([60, 110, 92], SAGE, .5 * L));
  c.strokeStyle = chrome; c.lineWidth = 24; c.lineCap = 'round';
  c.beginPath(); c.moveTo(650, RIM_Y - 2); c.lineTo(650, 1430); c.quadraticCurveTo(650, 1386, 606, 1386); c.quadraticCurveTo(568, 1386, 566, 1424); c.stroke();
  c.strokeStyle = rgba(INK, .1 + .3 * L); c.lineWidth = 4; c.beginPath(); c.moveTo(644, RIM_Y - 10); c.lineTo(644, 1430); c.quadraticCurveTo(644, 1394, 606, 1394); c.stroke();
  rr(c, 626, RIM_Y - 16, 48, 18, 6); c.fillStyle = chrome; c.fill();
  // dźwignia: podniesiona, gdy leci woda
  const lev = ease(prog(t, E.tapOn - .15, E.tapOn)) * (1 - ease(prog(t, E.tapOff - .1, E.tapOff + .05)));
  c.save(); c.translate(668, 1452); c.rotate(-.2 - lev * .45); rr(c, 0, -7, 62, 14, 7); c.fillStyle = chrome; c.fill(); c.restore();
  const SP = 566, SY = 1438;
  // strumień wody
  const flow = ease(prog(t, E.tapOn, E.tapOn + .12)) * (1 - ease(prog(t, E.tapOff, E.tapOff + .12)));
  if (flow > 0) {
    const w = 8 * flow;
    c.fillStyle = rgba(mix(SAGE, INK, .5), .55 * flow); c.fillRect(SP - w / 2, SY, w, RIM_Y - SY + 6);
    for (let k = 0; k < 6; k++) { const y = SY + mod(t * 900 + k * 17, RIM_Y - SY); c.fillStyle = rgba(INK, .5 * flow); c.fillRect(SP - w / 2, y, w, 4); }
    c.fillStyle = rgba(INK, .18 * flow); c.beginPath(); c.ellipse(SP, RIM_Y + 4, 30, 6, 0, 0, TAU); c.fill();
  }
  // krople: rosną na wylewce, spadają, kółko na wodzie
  for (const d of TL.drips) {
    const grow = prog(t, d - .7, d), fall = (t - d) / TL.dripFall;
    if (grow > 0 && fall < 0) { const r = 2 + 4.5 * grow; c.fillStyle = rgba(mix(SAGE, INK, .4 * L + .2), .75); c.beginPath(); c.ellipse(SP, SY + r * .9, r * .85, r, 0, 0, TAU); c.fill(); }
    if (fall >= 0 && fall < 1) { const y = SY + 6 + (RIM_Y - SY) * fall * fall; c.fillStyle = rgba(mix(SAGE, INK, .4 * L + .2), .8); c.beginPath(); c.ellipse(SP, y, 4.5, 7, 0, 0, TAU); c.fill(); }
    const rip = (t - d - TL.dripFall) / .7;
    if (rip > 0 && rip < 1) { c.strokeStyle = rgba(INK, (1 - rip) * .4); c.lineWidth = 2; c.beginPath(); c.ellipse(SP, RIM_Y + 6, 8 + rip * 34, 2 + rip * 6, 0, 0, TAU); c.stroke(); }
  }
}

// ── telefon z aparatem skierowanym na tubkę (ekran do nas, dół poza kadrem – bez rysowanej ręki)
function phone(c, t, k) {
  const up = eOut(prog(t, k.up, k.in)), dn = ease(prog(t, k.down, k.gone));
  if (up <= 0 || dn >= 1) return;
  const PW = 470, PH = 1120;
  const top = 860 + (1 - up) * 1120 + dn * 1120;
  const cx = 566 + (1 - up) * 60 + dn * 60 + Math.cos(t * 1.7) * 2, ang = -.03 + (1 - up) * .06 - dn * .04;
  // cień telefonu na scenie
  c.save(); c.fillStyle = rgba(BG0, .35 * up * (1 - dn)); c.fillRect(0, 0, W, H); c.restore();
  c.save(); c.translate(cx, top + Math.sin(t * 2.1) * 3); c.rotate(ang);
  rr(c, -PW / 2, 0, PW, PH, 66); c.fillStyle = rgba([4, 14, 10]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 4; c.stroke();
  c.save(); rr(c, -PW / 2 + 16, 16, PW - 32, PH - 32, 52); c.clip();
  // podgląd z aparatu: tubka w dużym zbliżeniu (lekko drży jak w dłoni)
  const dx = Math.sin(t * 1.3) * 7, dy = Math.cos(t * 1.1) * 5;
  c.fillStyle = rgba([9, 30, 23]); c.fillRect(-PW / 2, 0, PW, PH);
  c.save(); c.translate(dx, dy);
  // kafle w tle (rozmyte)
  c.strokeStyle = rgba(BG0, .6); c.lineWidth = 6; for (let x = -300; x < 300; x += 210) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 100); c.stroke(); }
  const bg = c.createLinearGradient(0, 110, 0, 420); bg.addColorStop(0, rgba([206, 236, 225])); bg.addColorStop(.4, rgba([186, 226, 211])); bg.addColorStop(1, rgba([110, 166, 146]));
  c.fillStyle = bg; c.fillRect(-PW / 2 - 20, 110, PW + 40, 330);
  c.fillStyle = rgba(mix([20, 110, 80], MINT, .7)); c.fillRect(-PW / 2 - 20, 140, PW + 40, 40);
  c.fillStyle = rgba(BG0, .85); font(c, 'JB7', 30); c.fillText('MIĘTA', -150, 171);
  barcode(c, -140, 200, 280, 140, 1, 1);
  c.fillStyle = rgba(BG0, .5); c.fillRect(-PW / 2 - 20, 440, PW + 40, 24);
  rr(c, -PW / 2 - 20, 464, PW + 40, 34, 4); c.fillStyle = rgba(MINT, .22); c.fill();
  c.fillStyle = rgba(MINT, .55); c.fillRect(-PW / 2 - 20, 466, PW + 40, 4);
  c.fillStyle = rgba([12, 38, 29]); c.fillRect(-PW / 2 - 20, 498, PW + 40, 700);
  c.strokeStyle = rgba(BG0, .7); c.lineWidth = 10; for (const x of [-170, 60, 290]) { c.beginPath(); c.moveTo(x, 498); c.lineTo(x, 1200); c.stroke(); } c.beginPath(); c.moveTo(-300, 760); c.lineTo(300, 760); c.stroke();
  c.restore();
  // przyciemnienie poza ramką skanera
  const lock = ease(prog(t, k.lock, k.lock + .28)), s = lerp(1.32 + .03 * Math.sin(t * 6), 1, lock);
  const bw = 300 * s, bh = 170 * s, bcx = dx * .3, bcy = 270 + dy * .3;
  c.fillStyle = rgba(BG0, .45); c.beginPath(); c.rect(-PW / 2, 0, PW, PH); c.roundRect(bcx - bw / 2, bcy - bh / 2, bw, bh, 18); c.fill('evenodd');
  // ramka skanera (narożniki jak w logo)
  c.strokeStyle = rgba(MINT, .75 + .25 * lock); c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
  const arm = 34;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = bcx + sx * bw / 2, Y = bcy + sy * bh / 2; c.beginPath(); c.moveTo(X, Y - sy * arm); c.lineTo(X, Y - sy * 10); c.quadraticCurveTo(X, Y, X - sx * 10, Y); c.lineTo(X - sx * arm, Y); c.stroke(); }
  // linia skanu
  if (t >= k.scan && t < k.lock + .1) {
    const u = (Math.sin((t - k.scan) * 4.2 - Math.PI / 2) + 1) / 2, ly = bcy - bh / 2 + 14 + u * (bh - 28);
    const fadeL = 1 - prog(t, k.lock, k.lock + .1);
    const lg = c.createLinearGradient(0, ly - 18, 0, ly + 18); lg.addColorStop(0, rgba(MINT, 0)); lg.addColorStop(.5, rgba(MINT, .55 * fadeL)); lg.addColorStop(1, rgba(MINT, 0));
    c.fillStyle = lg; c.fillRect(bcx - bw / 2 + 12, ly - 18, bw - 24, 36);
    c.fillStyle = rgba(MINT, .9 * fadeL); c.fillRect(bcx - bw / 2 + 12, ly - 1.5, bw - 24, 3);
  }
  // po rozpoznaniu: łagodna poświata i potwierdzenie
  if (lock > 0) {
    const gg = c.createRadialGradient(bcx, bcy, 20, bcx, bcy, 220); gg.addColorStop(0, rgba(MINT, .16 * lock)); gg.addColorStop(1, rgba(MINT, 0)); c.fillStyle = gg; c.fillRect(-PW / 2, bcy - 230, PW, 460);
  }
  spaced(c, 'SKANUJ KLUCZ', 0, 82, 4, 'JB7', 22, SAGE, .9 * (1 - prog(t, k.lock, k.lock + .12)));
  const ok = eOut(prog(t, k.ok, k.ok + .35));
  if (ok > 0) {
    c.save(); c.globalAlpha *= ok; c.translate(0, (1 - ok) * 16);
    rr(c, -176, 436, 352, 74, 37); c.fillStyle = rgba([7, 30, 22], .92); c.fill(); c.strokeStyle = rgba(MINT, .9); c.lineWidth = 3; c.stroke();
    c.strokeStyle = rgba(MINT); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-138, 474); c.lineTo(-126, 486); c.lineTo(-104, 462); c.stroke();
    text(c, 'otwarte · 15 min', 26, 485, 'M6', 32, INK, 1);
    c.restore();
    spaced(c, 'KOD ROZPOZNANY', 0, 82, 4, 'JB7', 22, MINT, .9 * ease(prog(t, k.lock + .16, k.lock + .42)));
  }
  c.restore();
  // aparat-kropka u góry
  c.fillStyle = rgba(BG0); c.beginPath(); c.arc(0, 38, 9, 0, TAU); c.fill();
  c.restore();
}

// ── plansza końcowa (styl v2) – w tle powoli wznoszą się miętowe bąbelki
function endCard(c, t) {
  const [a0] = S.end, lt = t - a0, out = prog(t, DUR - .45, DUR);
  const a = ease(prog(lt, 0, .6)) * (1 - out);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(CX, 980, 60, CX, 980, 1100); g.addColorStop(0, rgba(BG1)); g.addColorStop(1, rgba(BG0, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = rng(93); for (let i = 0; i < 46; i++) { const x = r() * W + Math.sin(t * (.6 + r()) + i) * 10, y = mod(r() * H - t * (26 + r() * 40), H + 40), s = 3 + r() * 9; c.strokeStyle = rgba(SAGE, .08 + r() * .14); c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, s, 0, TAU); c.stroke(); }
  const L = 200, cx = CX, cy = 760, R = L / 2, arm = L * .3, rad = L * .15;
  c.strokeStyle = rgba(MINT); c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(cx + sx * R, cy + sy * (R - arm)); c.lineTo(cx + sx * R, cy + sy * (R - rad)); c.quadraticCurveTo(cx + sx * R, cy + sy * R, cx + sx * (R - rad), cy + sy * R); c.lineTo(cx + sx * (R - arm), cy + sy * R); c.stroke(); }
  keyGlyph(c, cx + 4, cy + 4, 72, MINT, 1);
  text(c, 'Key to Focus', CX, 990, 'M8', 84, INK, 1);
  text(c, 'Szukam testerów', CX, 1110, 'M8', 62, MINT, ease(prog(lt, .3, .9)));
  text(c, 'Android 8+ · bezpłatnie', CX, 1180, 'M4', 40, SAGE, ease(prog(lt, .5, 1.1)));
  text(c, 'NFC albo kod kreskowy', CX, 1240, 'M4', 40, SAGE, ease(prog(lt, .65, 1.25)));
  const pp = ease(prog(lt, .9, 1.4));
  rr(c, CX - 170, 1296, 340, 88, 44); c.fillStyle = rgba(MINT, .12 * pp); c.fill(); c.strokeStyle = rgba(MINT, pp); c.lineWidth = 3; c.stroke();
  text(c, 'link w bio', CX, 1353, 'M6', 40, INK, pp);
  c.restore();
}
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}

function softGlow(c) {
  const g = glow.getContext('2d'); g.clearRect(0, 0, 270, 480); g.filter = 'blur(6px)'; g.drawImage(main, 0, 0, 270, 480); g.filter = 'none';
  c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .24; c.drawImage(glow, 0, 0, W, H); c.restore();
}

// mała etykieta pod nagłówkiem
function tag(c, t, a0, a1, str) {
  const a = ease(prog(t, a0, a0 + .45)) * (1 - prog(t, a1 - .35, a1)); if (a <= 0) return;
  const tw = (() => { c.save(); font(c, 'JB7', 30); const ws = [...str].reduce((p, ch) => p + c.measureText(ch).width, 0) + 3 * (str.length - 1); c.restore(); return ws; })();
  const y = 590 + (1 - a) * 10;
  rr(c, CX - tw / 2 - 28, y - 42, tw + 56, 62, 31); c.fillStyle = rgba(BG0, .7 * a); c.fill(); c.strokeStyle = rgba(MINT, .55 * a); c.lineWidth = 2.5; c.stroke();
  spaced(c, str, CX, y, 3, 'JB7', 30, MINT, a);
}

function frame(f) {
  const t = f / FPS, L = light(t);
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  if (t < S.end[0] + .7) {
    // dzień: powolny najazd; noc: ciaśniejszy kadr na tubkę (cięcie w ciemności)
    const night = t >= E.lightOff1 + .3;
    const z = night ? 1.24 + .04 * ease(prog(t, E.lightOff1 + .3, E.sceneOut)) : 1.15 + .035 * ease(prog(t, 0, E.lightOff1 + .3));
    const fx = night ? 560 : CX, fy = night ? 1100 : 1070;
    ctx.save(); ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
    room(ctx, t, L);
    shelfTop(ctx, L);
    eucalyptus(ctx, t, L);
    cupBack(ctx, L); toothbrush(ctx, t, L); cupFront(ctx, L, ease(prog(t, E.brushHome, E.brushHome + .3)));
    tube(ctx, t, L);
    shelfFront(ctx, L);
    sink(ctx, t, L);
    // ciemność, gdy światło zgaszone
    ctx.fillStyle = rgba(BG0, (1 - L) * .7); ctx.fillRect(0, 0, W, H);
    // nocne światełko z korytarza (szpara pod drzwiami – z lewej)
    if (L < 1) { const ng = ctx.createLinearGradient(0, 0, 420, 0); ng.addColorStop(0, rgba(SAGE, .07 * (1 - L))); ng.addColorStop(1, rgba(SAGE, 0)); ctx.fillStyle = ng; ctx.fillRect(0, 0, 420, H); }
    badge(ctx, t, L);
    ctx.restore();
    phone(ctx, t, { up: E.phoneUp, in: E.phoneIn, scan: E.scanStart, lock: E.scanLock, ok: E.okShow, down: E.phoneDown, gone: E.phoneGone });
    phone(ctx, t, { up: E.phone2Up, in: E.phone2In, scan: E.scan2Start, lock: E.scan2Lock, ok: E.scan2Lock + .08, down: E.phone2Down, gone: E.phone2Gone });
    // lekkie przyciemnienie pod nagłówkiem, by tekst był czytelny na kaflach
    const tg = ctx.createLinearGradient(0, 0, 0, 720); tg.addColorStop(0, rgba(BG0, .62)); tg.addColorStop(.45, rgba(BG0, .45)); tg.addColorStop(1, rgba(BG0, 0)); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 720);
    headline(ctx, t, S.hook[0], S.hook[1], 'POV: jesteś', 'pastą do zębów.', { instant: true, size1: 98, size2: 98 });
    headline(ctx, t, S.job[0], S.job[1], 'Od dziś twój kod', 'otwiera Instagram.');
    tag(ctx, t, E.caption, S.job[1], 'KOD KRESKOWY = KLUCZ');
    headline(ctx, t, S.night[0], S.night[1], '23:47.', 'Znowu przychodzi po kod.');
    headline(ctx, t, S.brush[0], S.brush[1], 'Wychodzi', 'z umytymi zębami.', { size1: 90, size2: 90 });
    const so = prog(t, E.sceneOut, S.end[0] + .3); if (so > 0) { ctx.fillStyle = rgba(BG0, so); ctx.fillRect(0, 0, W, H); }
  }
  endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  ctx.restore();
}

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
