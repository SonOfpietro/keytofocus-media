// Key to Focus – rolka „Zakryta pianka” (format A: spokojna animacja-wyjaśnienie, styl v2)
// Myśl: test marshmallow (W. Mischel, E. Ebbesen, A. Zeiss, Stanford 1970–1972) – przedszkolaki czekały dłużej,
// gdy nagrody nie było widać; jedna dziewczynka po prostu zasnęła. Dziś „pianka” świeci i wibruje:
// przykrywką jest blokada, a klucz (tag NFC albo kod z książki) leży w innym pokoju.
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── narzędzia stylu v2 (paleta, fonty, tekst) – jak we wzorcu petla-nawyku
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], HULL = [9, 30, 22], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241], DIM = [120, 160, 145];
const WOOD = [14, 44, 33];
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = t => 1 - Math.pow(1 - t, 3);
const TAU = Math.PI * 2;
const CX = 470;

const main = createCanvas(W, H), ctx = main.getContext('2d');
const glow = createCanvas(270, 480);
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 17; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();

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

// nagłówek: dwie linie tej samej wielkości, łagodne wejście i wyjście; druga linia miętowa
function headline(c, t, a0, a1, l1, l2, opt = {}) {
  const d = opt.delay || 0;
  const inP = opt.instant ? 1 : ease(prog(t, a0 + d, a0 + d + .55)), outP = prog(t, a1 - .35, a1);
  const a = inP * (1 - outP); if (a <= 0) return;
  const max = opt.size || 88;
  const s = Math.min(fit(c, l1, 'M8', max, 760), l2 ? fit(c, l2, 'M8', max, 760) : 999);
  const y0 = (opt.y || 400) + (1 - inP) * 24 - outP * 16;
  text(c, l1, CX, y0, 'M8', s, INK, a);
  if (!l2) return;
  const in2 = opt.instant ? 1 : ease(prog(t, a0 + d + .35, a0 + d + .95));
  text(c, l2, CX, y0 + s * 1.2 + (1 - in2) * 18, 'M8', s, MINT, in2 * (1 - outP));
}

// ── pokój (wspólny dla wszystkich scen): drzwi po lewej, rysunek na ścianie, biurko
const DOOR = { x: 96, y: 700, w: 180, h: 515 }, FLOOR = 1215;
const TBL = { x0: 300, x1: 860, y: 1150 };
const KID = { x: 500, hy: 948, r: 64, sw: 196, tw: 176 };
const ADULT = { x: 468, hy: 872, r: 58, sw: 244, tw: 220 };
const PLATE = { x: 680, y: 1146, rx: 108, ry: 17 };
const BELL = { x: 818, y: 1150 };

function background(c) {
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(560, 1000, 60, 560, 1000, 1150); g.addColorStop(0, rgba(BG1)); g.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function roomBase(c, t, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round'; c.lineJoin = 'round';
  // podłoga: linia i lekkie przyciemnienie
  const fg = c.createLinearGradient(0, FLOOR, 0, FLOOR + 260); fg.addColorStop(0, rgba(BG0, .55)); fg.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = fg; c.fillRect(0, FLOOR, W, 260);
  c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 2.5; c.beginPath(); c.moveTo(40, FLOOR); c.lineTo(1040, FLOOR); c.stroke();
  // dziecięcy rysunek na ścianie: słońce nad pagórkiem
  const fx = 692, fy = 690, fw = 122, fh = 100;
  rr(c, fx, fy, fw, fh, 8); c.fillStyle = rgba([8, 28, 21]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.beginPath(); c.moveTo(fx + 10, fy + 80); c.quadraticCurveTo(fx + 50, fy + 50, fx + 112, fy + 78); c.stroke();
  c.strokeStyle = rgba(MINT, .6); c.beginPath(); c.arc(fx + 84, fy + 34, 12, 0, TAU); c.stroke();
  for (let k = 0; k < 7; k++) { const an = k / 7 * TAU + .3; c.beginPath(); c.moveTo(fx + 84 + Math.cos(an) * 18, fy + 34 + Math.sin(an) * 18); c.lineTo(fx + 84 + Math.cos(an) * 25, fy + 34 + Math.sin(an) * 25); c.stroke(); }
  c.restore();
}

// drzwi: o = otwarcie (0 zamknięte … 1 otwarte), light = światło zza drzwi, inner = półka z kluczem w drugim pokoju
function door(c, t, o, light, inner) {
  const { x, y, w, h } = DOOR;
  c.save(); c.lineJoin = 'round';
  // wnętrze za drzwiami
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = rgba([6, 22, 16]); c.fillRect(x, y, w, h);
  if (light > 0) { const g = c.createLinearGradient(x + w, y, x, y + h); g.addColorStop(0, rgba(MINT, .16 * light)); g.addColorStop(1, rgba(MINT, .03 * light)); c.fillStyle = g; c.fillRect(x, y, w, h); }
  if (inner > 0) otherRoom(c, t, inner);
  c.restore();
  // ościeżnica
  c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 5; c.beginPath(); c.moveTo(x - 9, FLOOR); c.lineTo(x - 9, y - 9); c.lineTo(x + w + 9, y - 9); c.lineTo(x + w + 9, FLOOR); c.stroke();
  // skrzydło drzwi (zawiasy po lewej)
  const sw = w * (1 - .84 * o);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + sw, y + 16 * o); c.lineTo(x + sw, y + h - 8 * o); c.lineTo(x, y + h); c.closePath();
  c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke();
  if (sw > 60) {
    rr(c, x + 22, y + 34, sw - 44, h * .36, 6); c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 2.5; c.stroke();
    rr(c, x + 22, y + 60 + h * .4, sw - 44, h * .4, 6); c.stroke();
    c.fillStyle = rgba(SAGE, .8); c.beginPath(); c.arc(x + sw - 24, y + h * .54, 7, 0, TAU); c.fill();
  }
  c.restore();
}
// drugi pokój: półka, tag NFC i książka z kodem kreskowym
function otherRoom(c, t, a) {
  const { x, y } = DOOR, sy = y + 262;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round';
  const pulse = .6 + .4 * Math.sin(t * 2.4);
  for (const [gx, gy] of [[x + 92, sy - 28], [x + 152, sy - 46]]) { const g = c.createRadialGradient(gx, gy, 0, gx, gy, 60); g.addColorStop(0, rgba(MINT, .22 * pulse)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(gx, gy, 60, 0, TAU); c.fill(); }
  c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 5; c.beginPath(); c.moveTo(x + 52, sy); c.lineTo(x + 178, sy); c.stroke();
  c.lineWidth = 3; c.strokeStyle = rgba(SAGE, .4); c.beginPath(); c.moveTo(x + 150, sy + 3); c.lineTo(x + 150, sy + 30); c.lineTo(x + 128, sy + 3); c.stroke();
  // tag NFC (krążek z kluczykiem)
  c.beginPath(); c.arc(x + 92, sy - 25, 22, 0, TAU); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(MINT, .95); c.lineWidth = 3.5; c.stroke();
  keyGlyph(c, x + 93, sy - 24, 17, MINT, .95);
  // książka z kodem kreskowym
  const bx = x + 128, by = sy - 92;
  rr(c, bx, by, 48, 92, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx + 10, by + 16); c.lineTo(bx + 38, by + 16); c.moveTo(bx + 10, by + 26); c.lineTo(bx + 30, by + 26); c.stroke();
  rr(c, bx + 7, by + 52, 34, 30, 2); c.fillStyle = rgba(INK, .92); c.fill();
  c.fillStyle = rgba(BG0);
  let bxx = bx + 10; for (const wd of [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2]) { c.fillRect(bxx, by + 56, wd, 22); bxx += wd + 1.4; }
  c.restore();
}

// ── postać: przedszkolanka albo dorosły, za biurkiem
function person(c, P) {
  if (P.a <= 0) return;
  c.save(); c.globalAlpha *= P.a; c.lineJoin = 'round'; c.lineCap = 'round';
  const L = P.lean || 0, x = P.x, r = P.r;
  const shY = lerp(P.hy + r + 14, TBL.y - 62, L), sw = P.sw * lerp(1, 1.06, L);
  // tułów
  c.beginPath(); c.moveTo(x - P.tw / 2, TBL.y + 2); c.lineTo(x - sw / 2, shY + 46); c.quadraticCurveTo(x - sw / 2, shY, x - sw / 2 + 46, shY);
  c.lineTo(x + sw / 2 - 46, shY); c.quadraticCurveTo(x + sw / 2, shY, x + sw / 2, shY + 46); c.lineTo(x + P.tw / 2, TBL.y + 2); c.closePath();
  c.fillStyle = rgba(BG1); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 2.5; c.beginPath(); c.arc(x, shY - 4, r * .4, .18 * Math.PI, .82 * Math.PI); c.stroke();
  // przedramiona na biurku (przy zasypianiu)
  const aa = clamp((L - .2) / .55);
  if (aa > 0) {
    c.save(); c.globalAlpha *= aa;
    for (const [ax, w] of [[x - 126, 140], [x - 20, 140]]) { rr(c, ax, TBL.y - 44, w, 42, 21); c.fillStyle = rgba(BG1); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3; c.stroke(); }
    c.restore();
  }
  // głowa
  const hx = x - 26 * L, hy = lerp(P.hy, TBL.y - 44 - r * .8, L);
  c.save(); c.translate(hx, hy); c.rotate(-.34 * L + (P.tilt || 0));
  if (P.kid) for (const s of [-1, 1]) {
    c.beginPath(); c.arc(s * r * 1.04, -r * .34, r * .3, 0, TAU); c.fillStyle = rgba(BG1); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3; c.stroke();
    c.fillStyle = rgba(MINT, .9); c.beginPath(); c.arc(s * r * .82, -r * .42, 5.5, 0, TAU); c.fill();
  }
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = rgba(SAGE, .96); c.fill();
  if (P.glow > 0) { const g = c.createRadialGradient(r * .9, r * .2, 0, r * .9, r * .2, r * 1.6); g.addColorStop(0, rgba(MINT, .45 * P.glow)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  // włosy
  c.save(); c.beginPath(); c.arc(0, 0, r + 1, 0, TAU); c.clip();
  c.beginPath();
  if (P.kid) {
    c.moveTo(-r * 1.1, -r * .02); c.lineTo(-r * 1.1, -r * 1.2); c.lineTo(r * 1.1, -r * 1.2); c.lineTo(r * 1.1, -r * .02); c.lineTo(r * .92, -r * .02);
    // grzywka z trzech fal
    const fy = -r * .34;
    c.quadraticCurveTo(r * .78, fy + r * .1, r * .6, fy); c.quadraticCurveTo(r * .3, fy + r * .16, 0, fy); c.quadraticCurveTo(-r * .3, fy + r * .16, -r * .6, fy); c.quadraticCurveTo(-r * .78, fy + r * .1, -r * .92, -r * .02);
  } else {
    c.moveTo(-r * 1.1, r * .05); c.lineTo(-r * 1.1, -r * 1.2); c.lineTo(r * 1.1, -r * 1.2); c.lineTo(r * 1.1, -r * .12); c.lineTo(r * .9, -r * .14);
    c.quadraticCurveTo(r * .5, -r * .62, -r * .2, -r * .5); c.quadraticCurveTo(-r * .7, -r * .42, -r * .9, r * .05);
  }
  c.closePath(); c.fillStyle = rgba(BG1); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3; c.stroke();
  // oczy
  const ex = r * .34, ey = r * .14, gx = P.gaze[0] * r * .08, gy = P.gaze[1] * r * .07, bl = clamp(P.blink || 0);
  for (const s of [-1, 1]) {
    if (bl < .55) { c.fillStyle = rgba(BG0, .95); c.beginPath(); c.ellipse(s * ex + gx, ey + gy, r * .085, r * .11 * (1 - bl * 1.5), 0, 0, TAU); c.fill(); }
    else { c.strokeStyle = rgba(BG0, .9); c.lineWidth = 3.5; c.beginPath(); c.arc(s * ex, ey - r * .03, r * .1, .18 * Math.PI, .82 * Math.PI); c.stroke(); }
  }
  if (P.kid) for (const s of [-1, 1]) { c.fillStyle = rgba(MINT, .2); c.beginPath(); c.arc(s * r * .58, r * .44, r * .13, 0, TAU); c.fill(); }
  // usta
  const mw = r * (P.kid ? .15 : .17), my = r * .52, sm = P.smile || 0;
  c.strokeStyle = rgba(BG0, .85); c.lineWidth = 3.5; c.beginPath(); c.moveTo(-mw, my); c.quadraticCurveTo(0, my + r * (.03 + .17 * sm), mw, my); c.stroke();
  c.restore();
  c.restore();
}
function zzz(c, t, t0, x, y, a) {
  if (a <= 0 || t < t0) return;
  for (let k = 0; k < 3; k++) {
    const start = t0 + k * .55; if (t < start) continue;
    const ph = ((t - start) / 1.65) % 1;
    const al = Math.sin(ph * Math.PI) * a;
    c.save(); c.translate(x - ph * 60 - k * 6, y - ph * 140); c.rotate(-.18);
    text(c, 'z', 0, 0, 'M8', 26 + ph * 30, SAGE, .9 * al); c.restore();
  }
}

// ── rekwizyty
function table(c) {
  c.save(); c.lineJoin = 'round';
  rr(c, TBL.x0 + 14, TBL.y + 16, TBL.x1 - TBL.x0 - 28, 76, 6); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .32); c.lineWidth = 2.5; c.stroke();
  rr(c, TBL.x0, TBL.y - 2, TBL.x1 - TBL.x0, 20, 8); c.fillStyle = rgba(WOOD); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 3; c.stroke();
  c.restore();
}
function plate(c, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  c.beginPath(); c.ellipse(PLATE.x, PLATE.y, PLATE.rx, PLATE.ry, 0, 0, TAU); c.fillStyle = rgba([16, 50, 38]); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.ellipse(PLATE.x, PLATE.y - 1, PLATE.rx * .62, PLATE.ry * .55, 0, 0, TAU); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 2; c.stroke();
  c.restore();
}
function mallow(c, x, baseY, a, glowA = 0, s = 1) {
  if (a <= 0) return;
  const w = 64 * s, h = 54 * s, ery = 11 * s;
  c.save(); c.globalAlpha *= a;
  if (glowA > 0) { const g = c.createRadialGradient(x, baseY - h / 2, 10, x, baseY - h / 2, 150); g.addColorStop(0, rgba(MINT, .42 * glowA)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, baseY - h / 2, 150, 0, TAU); c.fill(); }
  c.beginPath(); c.moveTo(x - w / 2, baseY - h); c.lineTo(x - w / 2, baseY); c.ellipse(x, baseY, w / 2, ery, 0, Math.PI, 0, true); c.lineTo(x + w / 2, baseY - h); c.ellipse(x, baseY - h, w / 2, ery, 0, 0, Math.PI, true); c.closePath();
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, rgba([196, 226, 213])); g.addColorStop(.45, rgba([240, 250, 245])); g.addColorStop(1, rgba([186, 220, 206]));
  c.fillStyle = g; c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 2.5; c.stroke();
  c.beginPath(); c.ellipse(x, baseY - h, w / 2, ery, 0, 0, TAU); c.fillStyle = rgba([248, 253, 250]); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 2; c.stroke();
  c.restore();
}
function ghostMallow(c, x, baseY, a) {
  if (a <= 0) return;
  const w = 64, h = 54, ery = 11;
  c.save(); c.globalAlpha *= a; c.setLineDash([7, 9]); c.strokeStyle = rgba(MINT, .85); c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - w / 2, baseY - h); c.lineTo(x - w / 2, baseY); c.ellipse(x, baseY, w / 2, ery, 0, Math.PI, 0, true); c.lineTo(x + w / 2, baseY - h); c.stroke();
  c.beginPath(); c.ellipse(x, baseY - h, w / 2, ery, 0, 0, TAU); c.stroke();
  c.setLineDash([]); c.restore();
}
function bell(c, a) {
  if (a <= 0) return;
  const { x, y } = BELL;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round';
  c.beginPath(); c.ellipse(x, y - 4, 32, 7, 0, 0, TAU); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 2.5; c.stroke();
  c.beginPath(); c.arc(x, y - 8, 25, Math.PI, 0); c.closePath(); c.fillStyle = rgba([14, 46, 34]); c.fill(); c.strokeStyle = rgba(MINT, .8); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(x, y - 33); c.lineTo(x, y - 42); c.stroke();
  c.beginPath(); c.arc(x, y - 45, 5, 0, TAU); c.fillStyle = rgba(MINT, .8); c.fill();
  c.strokeStyle = rgba(INK, .22); c.lineWidth = 3; c.beginPath(); c.arc(x, y - 8, 18, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
  c.restore();
}
// klosz: rx, h – szerokość i wysokość kopuły; lockA – kulka na szczycie zmienia się w kłódkę
function dome(c, cx, baseY, rx, h, a, lockA = 0, t = 0) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.ellipse(cx, baseY, rx, h, 0, Math.PI, 0); c.closePath();
  const g = c.createLinearGradient(cx - rx, baseY - h, cx + rx, baseY); g.addColorStop(0, rgba([20, 58, 44])); g.addColorStop(1, rgba([9, 30, 22]));
  c.fillStyle = g; c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3.5; c.stroke();
  c.strokeStyle = rgba(INK, .2); c.lineWidth = 7; c.beginPath(); c.ellipse(cx, baseY, rx * .78, h * .82, 0, Math.PI * 1.18, Math.PI * 1.42); c.stroke();
  rr(c, cx - rx - 10, baseY - 9, rx * 2 + 20, 12, 6); c.fillStyle = rgba([16, 50, 38]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3; c.stroke();
  const ky = baseY - h;
  if (lockA < 1) { c.globalAlpha *= 1; c.save(); c.globalAlpha *= 1 - lockA; c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 4; c.beginPath(); c.moveTo(cx, ky); c.lineTo(cx, ky - 9); c.stroke(); c.beginPath(); c.arc(cx, ky - 18, 10, 0, TAU); c.fillStyle = rgba(MINT, .85); c.fill(); c.restore(); }
  if (lockA > 0) {
    const s = lerp(.6, 1, eOut(lockA));
    padlock(c, cx, ky - 26, 54 * s, MINT, lockA);
  }
  c.restore();
}
function padlock(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-s * .26, -s * .02); c.lineTo(-s * .26, -s * .22); c.arc(0, -s * .22, s * .26, Math.PI, 0); c.lineTo(s * .26, -s * .02); c.stroke();
  rr(c, -s * .42, -s * .04, s * .84, s * .62, s * .12); c.fillStyle = rgba(BG1); c.fill(); c.fillStyle = rgba(col, .18); c.fill(); c.stroke(); c.restore();
}
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}
// telefon na podstawce: świeci, ma kropki powiadomień, wibruje
const BUZZ = [E.buzz1, E.buzz2];
function buzzAmt(t) { let b = 0; for (const tb of BUZZ) { const d = t - tb; if (d >= 0 && d < .36) b = Math.max(b, Math.sin(Math.PI * d / .36)); } return b; }
function phoneUp(c, t, cx, baseY, a, glowA) {
  if (a <= 0) return;
  const w = 124, h = 222, bz = buzzAmt(t), jx = Math.sin(t * TAU * 26) * 2.6 * bz;
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  if (glowA > 0) { const g = c.createRadialGradient(cx, baseY - h / 2, 20, cx, baseY - h / 2, 230); g.addColorStop(0, rgba(MINT, (.3 + .12 * Math.sin(t * 3)) * glowA)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, baseY - h / 2, 230, 0, TAU); c.fill(); }
  // podstawka
  c.beginPath(); c.moveTo(cx - 44, baseY); c.lineTo(cx - 30, baseY - 22); c.lineTo(cx + 30, baseY - 22); c.lineTo(cx + 44, baseY); c.closePath(); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 2.5; c.stroke();
  c.translate(jx, 0);
  const x0 = cx - w / 2, y0 = baseY - 14 - h;
  rr(c, x0, y0, w, h, 20); c.fillStyle = rgba([7, 26, 19]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3; c.stroke();
  rr(c, x0 + 9, y0 + 22, w - 18, h - 34, 12); c.fillStyle = rgba([12, 44, 33]); c.fill();
  rr(c, cx - 16, y0 + 9, 32, 6, 3); c.fillStyle = rgba(SAGE, .4); c.fill();
  // kafelki aplikacji (bez logotypów)
  const ts = 24, gap = 10, cols = 3, gx0 = cx - (cols * ts + (cols - 1) * gap) / 2;
  for (let r = 0; r < 4; r++) for (let k = 0; k < cols; k++) {
    const tx = gx0 + k * (ts + gap), ty = y0 + 40 + r * (ts + gap + 6);
    rr(c, tx, ty, ts, ts, 7); c.fillStyle = rgba(SAGE, .22 + ((r * 3 + k) % 4) * .08); c.fill();
  }
  // kropki powiadomień pulsują
  for (const [k, r, ph] of [[2, 0, 0], [0, 1, 1.4], [1, 3, 2.6]]) {
    const tx = gx0 + k * (ts + gap) + ts, ty = y0 + 40 + r * (ts + gap + 6), p = .7 + .3 * Math.sin(t * 4 + ph);
    c.beginPath(); c.arc(tx - 1, ty + 1, 7 * p + 1, 0, TAU); c.fillStyle = rgba(MINT, .95 * glowA + .05); c.fill();
  }
  // łuki wibracji
  if (bz > 0) {
    c.strokeStyle = rgba(MINT, .8 * bz); c.lineWidth = 3.5;
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const rr2 = 22 + k * 16; c.beginPath(); c.arc(cx + s * (w / 2 + 6), y0 + h * .45, rr2, s > 0 ? -.55 : Math.PI - .55, s > 0 ? .55 : Math.PI + .55); c.stroke(); }
  }
  c.restore();
}

// ── sceny
function kidState(t) {
  // spojrzenie: na piankę; przy zamykaniu drzwi zerka w lewo; po zakryciu odpręża się
  let gaze = [.9, .75];
  const door = prog(t, E.doorClose - .15, E.doorClose + .2) * (1 - prog(t, E.doorShut + .1, E.doorShut + .45));
  gaze = [lerp(gaze[0], -1, door), lerp(gaze[1], .05, door)];
  const relax = ease(prog(t, E.domeLand + .1, E.domeLand + .9)) * (1 - prog(t, E.swap2Out, E.swap2In));
  gaze = [lerp(gaze[0], -.35, relax), lerp(gaze[1], -.7, relax)];
  const lean = ease(prog(t, E.sleepStart, E.sleepRest)) * (t < E.swap2Out ? 1 : 0);
  let blink = prog(t, E.eyesClose, E.eyesClose + .25) * (t < E.swap2Out ? 1 : 0);
  for (const tb of TL.blinks) { const d = t - tb; if (d >= 0 && d < .16) blink = Math.max(blink, Math.sin(Math.PI * d / .16)); }
  const tempt = ease(prog(t, E.temptStart, E.domeDown)) * (1 - prog(t, E.domeDown + .3, E.domeLand));
  const smile = Math.max(.25 * relax * (1 - lean), ease(prog(t, E.smile, E.smile + .5)) * .9);
  return { gaze, lean, blink, tempt, smile, tilt: .05 * tempt };
}

function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  background(ctx);
  const worldA = 1 - ease(prog(t, S.end[0] - .45, S.end[0] + .15));
  if (worldA > 0) {
    ctx.save(); ctx.globalAlpha = worldA;
    ctx.translate(480, 1150); ctx.scale(1.1, 1.1); ctx.translate(-480, -1150);
    roomBase(ctx, t, 1);
    // drzwi
    const openA = 1 - ease(prog(t, E.doorClose, E.doorShut)), openB = ease(prog(t, E.doorOpen, E.doorOpen + .6));
    const o = t < E.doorOpen ? openA : openB;
    const light = t < E.doorOpen ? openA : lerp(.5, 1, prog(t, E.swap2Out, E.swap2In + .3)) * openB;
    const inner = ease(prog(t, E.doorOpen + .1, E.doorOpen + .7)) * (1 - prog(t, E.swap2Out - .1, E.swap2Out + .3));
    door(ctx, t, o, light, inner);
    // postacie
    const kidA = (1 - prog(t, E.swapOut, E.swapOut + .45)) + ease(prog(t, E.swap2Out + .05, E.swap2In + .35));
    const adultA = ease(prog(t, E.swapIn, E.swapIn + .5)) * (1 - prog(t, E.swap2Out, E.swap2Out + .4));
    const ks = kidState(t);
    person(ctx, { ...KID, kid: true, a: clamp(kidA), gaze: ks.gaze, lean: ks.lean, blink: ks.blink, smile: ks.smile, tilt: ks.tilt });
    let ag = [.95, .55];
    const toDoor = ease(prog(t, E.pathStart - .2, E.pathStart + .4));
    ag = [lerp(ag[0], -1, toDoor), lerp(ag[1], .1, toDoor)];
    const covered2 = ease(prog(t, E.dome2Down + .2, E.dome2Land));
    ag = [lerp(ag[0], .2, covered2 * (1 - toDoor)), lerp(ag[1], -.3, covered2 * (1 - toDoor))];
    let ab = 0; for (const tb of TL.adultBlinks) { const d = t - tb; if (d >= 0 && d < .16) ab = Math.max(ab, Math.sin(Math.PI * d / .16)); }
    const phoneGlow = ease(prog(t, E.swapIn, E.swapIn + .6)) * (1 - ease(prog(t, E.dome2Down + .25, E.dome2Land)));
    person(ctx, { ...ADULT, kid: false, a: clamp(adultA), gaze: ag, blink: ab, smile: .15 * toDoor, glow: phoneGlow * (.7 + .3 * buzzAmt(t)) });
    zzz(ctx, t, E.zzz, KID.x - 70, TBL.y - 160, clamp(kidA) * (t < E.swap2Out ? 1 : 0) * (1 - prog(t, E.swapOut - .2, E.swapOut + .2)));
    // biurko i rekwizyty
    table(ctx);
    const kidProps = clamp(kidA);
    plate(ctx, kidProps);
    const m1x = PLATE.x - 38 * ease(prog(t, E.ghostIn, E.ghostIn + .5));
    mallow(ctx, m1x, PLATE.y - 4, kidProps, ks.tempt + .12 * (1 - prog(t, E.temptStart, E.temptStart + .3)) * (t < E.domeDown ? 1 : 0));
    const ghostA = ease(prog(t, E.ghostIn, E.ghostIn + .5)) * (1 - prog(t, E.ghostOut, E.ghostOut + .4)) * (.75 + .25 * Math.sin(t * 4));
    ghostMallow(ctx, PLATE.x + 38, PLATE.y - 4, ghostA);
    // druga pianka na koniec (nawiązanie do „poczekasz – dwie”)
    const p2 = eOut(prog(t, E.pop2, E.pop2 + .45));
    if (p2 > 0) {
      mallow(ctx, PLATE.x + 38, PLATE.y - 4, p2, .5 * (1 - prog(t, E.pop2 + .4, E.pop2 + 1.4)), lerp(.7, 1, p2));
      const rp = prog(t, E.pop2, E.pop2 + 1.1); if (rp < 1) { ctx.strokeStyle = rgba(MINT, .5 * (1 - rp)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(PLATE.x + 38, PLATE.y - 30, 50 + rp * 90, 26 + rp * 40, 0, 0, TAU); ctx.stroke(); }
    }
    // klosz nad pianką
    const dp = ease(prog(t, E.domeDown, E.domeLand)), domeA = prog(t, E.domeDown, E.domeDown + .2) * (1 - prog(t, E.swapOut, E.swapOut + .4));
    dome(ctx, PLATE.x, PLATE.y + 2 - (1 - dp) * 280, 130, 132, domeA);
    if (t > E.domeLand && t < E.domeLand + 1) { const rp = (t - E.domeLand); ctx.strokeStyle = rgba(SAGE, .5 * (1 - rp)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(PLATE.x, PLATE.y + 2, 150 + rp * 80, 16 + rp * 14, 0, 0, TAU); ctx.stroke(); }
    bell(ctx, kidProps);
    // telefon i drugi klosz
    phoneUp(ctx, t, PLATE.x, TBL.y - 2, clamp(adultA), phoneGlow);
    const dp2 = ease(prog(t, E.dome2Down, E.dome2Land)), dome2A = prog(t, E.dome2Down, E.dome2Down + .2) * clamp(adultA);
    dome(ctx, PLATE.x, TBL.y - (1 - dp2) * 300, 116, 268, dome2A, ease(prog(t, E.lockOn, E.lockOn + .4)), t);
    if (t > E.lockOn && t < E.lockOn + 1.2) { const rp = (t - E.lockOn) / 1.2; ctx.strokeStyle = rgba(MINT, .55 * (1 - rp)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(PLATE.x, TBL.y - 268 - 30, 34 + rp * 70, 0, TAU); ctx.stroke(); }
    // ścieżka do drugiego pokoju
    const pp = ease(prog(t, E.pathStart, E.pathEnd)) , pathA = clamp(adultA);
    if (pp > 0 && pathA > 0) {
      ctx.save(); ctx.globalAlpha *= pathA;
      const P0 = [470, 1290], C1 = [320, 1312], P1 = [196, FLOOR + 22];
      const bz = u => [(1 - u) ** 2 * P0[0] + 2 * (1 - u) * u * C1[0] + u * u * P1[0], (1 - u) ** 2 * P0[1] + 2 * (1 - u) * u * C1[1] + u * u * P1[1]];
      ctx.strokeStyle = rgba(MINT, .85); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([2, 18]);
      ctx.beginPath(); for (let k = 0; k <= 60; k++) { const [x, y] = bz(k / 60 * pp); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
      const [hx, hy] = bz(pp), [px, py] = bz(Math.max(0, pp - .03)), an = Math.atan2(hy - py, hx - px);
      ctx.fillStyle = rgba(MINT); ctx.beginPath(); ctx.moveTo(hx + Math.cos(an) * 15, hy + Math.sin(an) * 15); ctx.lineTo(hx + Math.cos(an + 2.5) * 15, hy + Math.sin(an + 2.5) * 15); ctx.lineTo(hx + Math.cos(an - 2.5) * 15, hy + Math.sin(an - 2.5) * 15); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  // ── teksty
  if (t < S.hook[1]) {
    const out = prog(t, S.hook[1] - .35, S.hook[1]);
    spaced(ctx, 'TEST MARSHMALLOW · STANFORD', CX, 280, 4, 'JB5', 26, SAGE, .85 * (1 - out));
    headline(ctx, t, 0, S.hook[1], 'Przedszkolak', 'kontra pianka.', { instant: true, size: 100, y: 412 });
  }
  if (t >= S.deal[0] && t < S.deal[1]) headline(ctx, t, S.deal[0], S.deal[1], 'Zjesz teraz: jedna.', 'Poczekasz: dwie.', { size: 84 });
  if (t >= S.cover[0] && t < S.cover[1]) {
    const [a0, a1] = S.cover, out = prog(t, a1 - .35, a1);
    headline(ctx, t, a0, a1, 'Gdy ją zakryto,', 'czekały dużo dłużej.', { size: 84, delay: .55 });
    const p1 = ease(prog(t, E.barsIn, E.barsIn + .5)), p2 = ease(prog(t, E.barsIn + .15, E.barsIn + 1.2)), ba = prog(t, E.barsIn - .1, E.barsIn + .3) * (1 - out);
    if (ba > 0) {
      spaced(ctx, 'NA WIDOKU', 110, 1318, 2, 'JB5', 25, SAGE, .9 * ba, 'left');
      spaced(ctx, 'ZAKRYTA', 110, 1380, 2, 'JB7', 25, MINT, .95 * ba, 'left');
      ctx.save(); ctx.globalAlpha = ba;
      rr(ctx, 330, 1300, Math.max(1, 150 * p1), 18, 9); ctx.fillStyle = rgba(SAGE, .55); ctx.fill();
      rr(ctx, 330, 1362, Math.max(1, 450 * p2), 18, 9); ctx.fillStyle = rgba(MINT, .9); ctx.fill();
      ctx.restore();
    }
    const src = prog(t, E.source, E.source + .6) * (1 - out);
    spaced(ctx, 'W. MISCHEL I IN. · STANFORD · 1970–1972', CX, 1432, 1, 'JB5', 23, DIM, .95 * src);
  }
  if (t >= S.sleep[0] && t < S.sleep[1]) {
    const [a0, a1] = S.sleep, out = prog(t, a1 - .35, a1);
    headline(ctx, t, a0, a1, 'Jedna dziewczynka', 'po prostu zasnęła.', { size: 84 });
    const cap = prog(t, a0 + .7, a0 + 1.2) * (1 - out);
    spaced(ctx, 'ZAKRYWAŁY OCZY · ŚPIEWAŁY · PRÓBOWAŁY ZASNĄĆ', CX, 1340, 1, 'JB5', 23, DIM, .95 * cap);
  }
  if (t >= S.phone[0] && t < S.phone[1]) headline(ctx, t, S.phone[0], S.phone[1], 'Nasza pianka', 'świeci i wibruje.', { size: 88 });
  if (t >= S.lockA[0] && t < S.lockA[1]) headline(ctx, t, S.lockA[0], S.lockA[1], 'Dziś przykrywa ją', 'blokada.', { size: 88 });
  if (t >= S.lockB[0] && t < S.lockB[1]) {
    const [a0, a1] = S.lockB, out = prog(t, a1 - .35, a1);
    headline(ctx, t, a0, a1, 'A klucz leży', 'w innym pokoju.', { size: 88 });
    const cap = prog(t, E.pathStart + .2, E.pathStart + .7) * (1 - out);
    spaced(ctx, 'KLUCZ: TAG NFC ALBO KOD Z KSIĄŻKI', CX, 1392, 1, 'JB7', 24, MINT, .9 * cap);
  }
  if (t >= S.close[0] && t < S.end[0]) headline(ctx, t, S.close[0], S.end[0], 'Silna wola?', 'Raczej przykrywka.', { size: 92 });
  if (t >= S.end[0] - .5) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  ctx.restore();
}

// ── plansza końcowa (styl v2)
function endCard(c, t) {
  const [a0] = S.end, lt = t - a0, out = prog(t, DUR - .45, DUR);
  const a = ease(prog(lt, -.2, .5)) * (1 - out);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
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

function softGlow(c) {
  const g = glow.getContext('2d'); g.clearRect(0, 0, 270, 480); g.filter = 'blur(6px)'; g.drawImage(main, 0, 0, 270, 480); g.filter = 'none';
  c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .24; c.drawImage(glow, 0, 0, W, H); c.restore();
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
