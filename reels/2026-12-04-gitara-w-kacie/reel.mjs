// Key to Focus – rolka „Gitara w kącie” (format C: ilustrowana mini-scenka, styl v2)
// Historia: gitara czeka w kącie od trzech lat – jeden akord przegrywa z jednym powiadomieniem.
// Bohater wiesza klucz do Instagrama w przedpokoju; wieczorem gitara jest bliżej niż klucz.
// Dzień 12: kartka od sąsiada pod drzwiami („Ciszej, proszę :)”) → „Sąsiad tęskni za moim scrollowaniem.”
// node reel.mjs [--still=0,1.5] [--dir=./stills] [--out=./video_noaudio.mp4]
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const TL = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)));
const W = 1080, H = 1920, FPS = TL.fps, DUR = TL.duration, S = TL.scenes, E = TL.events, MUS = TL.music;
const fdir = new URL('../../engine/fonts/', import.meta.url).pathname;
for (const [f, a] of [['Manrope-800.ttf', 'M8'], ['Manrope-600.ttf', 'M6'], ['Manrope-400.ttf', 'M4'], ['JetBrainsMono-500.ttf', 'JB5'], ['JetBrainsMono-700.ttf', 'JB7']]) GlobalFonts.registerFromPath(fdir + f, a);

// ── narzędzia stylu v2 (paleta, fonty, tekst) – jak we wzorcu petla-nawyku
const BG0 = [5, 18, 13], BG1 = [11, 36, 27], MINT = [60, 255, 176], SAGE = [150, 214, 188], INK = [234, 247, 241], DIM = [120, 160, 145];
const HULL = [9, 30, 22], COUCH = [8, 27, 20], SWEATER = [18, 56, 42], PANTS = [11, 37, 28], HAIR = [9, 29, 22], WOODG = [21, 64, 48], PAPER = [206, 232, 220];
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
const grain = (() => { const g = createCanvas(540, 960), x = g.getContext('2d'), id = x.createImageData(540, 960); let s = 29; for (let i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return g; })();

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

// nagłówek: dwie linie tej samej wielkości, łagodne wejście i wyjście; druga linia miętowa (opcjonalnie w swoim czasie l2at)
function headline(c, t, a0, a1, l1, l2, opt = {}) {
  const d = opt.delay || 0;
  const inP = opt.instant ? 1 : ease(prog(t, a0 + d, a0 + d + .55)), outP = prog(t, a1 - .35, a1);
  const a = inP * (1 - outP); if (a <= 0) return;
  const max = opt.size || 88;
  const s = Math.min(fit(c, l1, 'M8', max, 760), fit(c, l2, 'M8', max, 760));
  const y0 = (opt.y || 404) + (1 - inP) * 24 - outP * 16;
  text(c, l1, CX, y0, 'M8', s, INK, a);
  const l2a = opt.l2at ?? (a0 + d + .35);
  const in2 = opt.instant ? 1 : ease(prog(t, l2a, l2a + .6));
  text(c, l2, CX, y0 + s * 1.2 + (1 - in2) * 18, 'M8', s, MINT, in2 * (1 - outP));
}
function label(c, str, a) { spaced(c, str, CX, 284, 4, 'JB5', 26, SAGE, .85 * a); }
function camera(c, P, Q, s) { c.translate(Q[0], Q[1]); c.scale(s, s); c.translate(-P[0], -P[1]); }
function background(c) {
  c.fillStyle = rgba(BG0); c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(560, 1060, 60, 560, 1060, 1150); g.addColorStop(0, rgba(BG1)); g.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function keyGlyph(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.globalAlpha *= a; c.strokeStyle = rgba(col); c.lineWidth = s * .14; c.lineCap = 'round';
  c.beginPath(); c.arc(-s * .55, 0, s * .32, 0, TAU); c.moveTo(-s * .23, 0); c.lineTo(s * .75, 0); c.moveTo(s * .45, 0); c.lineTo(s * .45, s * .26); c.moveTo(s * .7, 0); c.lineTo(s * .7, s * .2); c.stroke(); c.restore();
}

// ── muzyka z timeline: kiedy struny drgają i gdzie jest ręka
const STROKES = MUS.map(m => ({ t: m.t, k: m.k, g: m.g || (m.soft ? .35 : .6) }));
function vibAt(t, t0, t1) { let v = 0; for (const s of STROKES) { if (s.t < t0 || s.t > t1) continue; const d = t - s.t; if (d >= 0 && d < 2.5) v = Math.max(v, (s.k === 'strum' ? 1 : .55) * Math.exp(-d * 2.6)); } return v; }
// ręka uderzająca: przesunięcie w poprzek strun (lokalna oś y gitary), -1 góra … 1 dół
function strumHand(t, t0, t1) {
  let last = null; for (const s of STROKES) if (s.t >= t0 && s.t <= t1 && s.t - .12 <= t) last = s;
  if (!last) return -.7;
  const d = t - last.t;
  if (last.k === 'strum') { if (d < .06) return lerp(-.8, .9, ease(clamp((d + .12) / .18))); return lerp(.9, -.6, ease(clamp((d - .06) / .4))); }
  return .1 + .25 * Math.exp(-Math.max(0, d) * 9) * (d >= 0 ? 1 : 0);
}

// ════════════════ SALON
const FL = 1330, MX = 680, HEADY = 948;
const WIN = { x: 212, y: 690, w: 192, h: 262 };
const LAMP = { x: 872, y: 788 };

function windowView(c, t, wx) {
  const { x, y, w, h } = WIN;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, rgba([4, 15, 11])); g.addColorStop(1, rgba([12, 40, 31])); c.fillStyle = g; c.fillRect(x, y, w, h);
  if (wx.moon > 0) {
    c.fillStyle = rgba(INK, .7 * wx.moon);
    for (const [sx, sy] of [[.14, .09], [.38, .18], [.55, .06], [.88, .33], [.27, .3]]) { c.beginPath(); c.arc(x + sx * w, y + sy * h, 1.9, 0, TAU); c.fill(); }
    const mx = x + w * .7, my = y + h * .2, mg = c.createRadialGradient(mx, my, 0, mx, my, 80); mg.addColorStop(0, rgba(MINT, .28 * wx.moon)); mg.addColorStop(1, rgba(MINT, 0));
    c.fillStyle = mg; c.beginPath(); c.arc(mx, my, 80, 0, TAU); c.fill();
    c.beginPath(); c.arc(mx, my, 23, 0, TAU); c.fillStyle = rgba(INK, .92 * wx.moon); c.fill();
    c.beginPath(); c.arc(mx + 10, my - 7, 20, 0, TAU); c.fillStyle = rgba([5, 17, 13], .97 * wx.moon); c.fill();
  }
  const B = [[-.02, .56, .3], [.26, .44, .25], [.5, .62, .22], [.71, .4, .34]];
  B.forEach(([bx, bt, bw], bi) => {
    const X = x + bx * w, Y = y + bt * h, Wd = bw * w;
    c.fillStyle = rgba([7, 24, 18]); c.fillRect(X, Y, Wd, h);
    c.strokeStyle = rgba(SAGE, .18); c.lineWidth = 2; c.strokeRect(X, Y, Wd, h);
    for (let r = 0; r < 6; r++) for (let k = 0; k < 2; k++) {
      const lit = ((r * 5 + k * 3 + bi * 2) % 4) === 0;
      c.fillStyle = rgba(lit ? MINT : SAGE, lit ? .5 : .07);
      c.fillRect(X + 7 + k * (Wd / 2 - 3), Y + 14 + r * 24, Wd / 2 - 14, 11);
    }
    if (wx.snow > 0) { rr(c, X - 2, Y - 6, Wd + 4, 8, 4); c.fillStyle = rgba(INK, .8 * wx.snow); c.fill(); }
  });
  if (wx.rain > 0) {
    c.fillStyle = rgba(BG0, .3 * wx.rain); c.fillRect(x, y, w, h);
    c.strokeStyle = rgba(SAGE, .5 * wx.rain); c.lineWidth = 2;
    for (let k = 0; k < 28; k++) { const px = x + ((k * 37.3) % w), py = y + (((k * 91.7) + t * 640) % (h + 40)) - 20; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 6, py + 22); c.stroke(); }
  }
  if (wx.snow > 0) {
    c.fillStyle = rgba(INK, .85 * wx.snow);
    for (let k = 0; k < 30; k++) { const sp = 34 + (k % 5) * 10; const px = x + (((k * 53.1 + Math.sin(t * 1.3 + k) * 10) % w) + w) % w, py = y + (((k * 71.3) + t * sp) % (h + 20)) - 10; c.beginPath(); c.arc(px, py, 2 + (k % 3), 0, TAU); c.fill(); }
  }
  c.restore();
  // rama, szprosy, parapet
  c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 5; rr(c, x, y, w, h, 8); c.stroke();
  c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .42); c.lineTo(x + w, y + h * .42); c.stroke();
  rr(c, x - 14, y + h, w + 28, 14, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  // karnisz i zasłona
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.beginPath(); c.moveTo(x - 32, y - 28); c.lineTo(x + w + 52, y - 28); c.stroke();
  c.beginPath(); c.moveTo(x + w + 4, y - 26); c.lineTo(x + w + 40, y - 26); c.quadraticCurveTo(x + w + 30, y + h * .6, x + w + 46, y + h + 46); c.lineTo(x + w - 4, y + h + 46); c.quadraticCurveTo(x + w + 12, y + h * .5, x + w + 4, y - 26); c.closePath();
  c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(SAGE, .35); c.lineWidth = 2.5; c.stroke();
  c.restore();
}
function frameArt(c) {
  const x = 520, y = 742, w = 112, h = 84;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  rr(c, x, y, w, h, 6); c.fillStyle = rgba([8, 27, 20]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.beginPath(); c.moveTo(x + 10, y + 68); c.lineTo(x + 40, y + 36); c.lineTo(x + 58, y + 54); c.lineTo(x + 76, y + 32); c.lineTo(x + 102, y + 68); c.stroke();
  c.beginPath(); c.arc(x + 30, y + 22, 7, 0, TAU); c.strokeStyle = rgba(MINT, .55); c.stroke();
  c.restore();
}
function sconce(c, on) {
  const { x, y } = LAMP;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (on > 0) {
    const cg = c.createLinearGradient(0, y + 58, 0, y + 420); cg.addColorStop(0, rgba(MINT, .11 * on)); cg.addColorStop(1, rgba(MINT, 0));
    c.beginPath(); c.moveTo(x - 30, y + 58); c.lineTo(x + 44, y + 58); c.lineTo(x + 170, y + 420); c.lineTo(x - 160, y + 420); c.closePath(); c.fillStyle = cg; c.fill();
  }
  c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 4; c.beginPath(); c.moveTo(x + 46, y - 24); c.lineTo(x + 46, y + 14); c.lineTo(x + 18, y + 14); c.stroke();
  c.beginPath(); c.moveTo(x - 30, y + 60); c.lineTo(x - 14, y + 12); c.lineTo(x + 28, y + 12); c.lineTo(x + 44, y + 60); c.closePath();
  c.fillStyle = rgba(HULL); c.fill(); if (on > 0) { c.fillStyle = rgba(MINT, .5 * on); c.fill(); }
  c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke();
  c.restore();
}
function room(c, t, st) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (st.lamp > 0) {
    const g = c.createRadialGradient(LAMP.x, LAMP.y + 60, 10, LAMP.x, LAMP.y + 60, 560);
    g.addColorStop(0, rgba(MINT, .14 * st.lamp)); g.addColorStop(.45, rgba(MINT, .045 * st.lamp)); g.addColorStop(1, rgba(MINT, 0));
    c.fillStyle = g; c.fillRect(LAMP.x - 560, LAMP.y - 500, 1120, 1120);
  }
  const fg = c.createLinearGradient(0, FL, 0, FL + 320); fg.addColorStop(0, rgba(BG0, .65)); fg.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = fg; c.fillRect(-300, FL, 1700, 320);
  const vg = c.createLinearGradient(0, 600, 0, 680); vg.addColorStop(0, rgba(SAGE, 0)); vg.addColorStop(1, rgba(SAGE, .2));
  c.strokeStyle = vg; c.lineWidth = 2.5; c.beginPath(); c.moveTo(108, 600); c.lineTo(108, FL); c.stroke();
  c.strokeStyle = rgba(SAGE, .2); c.beginPath(); c.moveTo(108, FL); c.lineTo(1200, FL); c.moveTo(108, FL); c.lineTo(8, FL + 82); c.stroke();
  c.strokeStyle = rgba(SAGE, .09); c.beginPath(); c.moveTo(108, FL - 20); c.lineTo(1200, FL - 20); c.stroke();
  windowView(c, t, st.wx);
  frameArt(c);
  sconce(c, st.lamp);
  c.restore();
}
// pajęczyna w rogu nad gitarą
function cobweb(c, t, a) {
  if (a <= 0) return;
  const ox = 109, oy = 770, sw = Math.sin(t * 1.4) * .04;
  c.save(); c.globalAlpha *= a; c.strokeStyle = rgba(SAGE, .42); c.lineWidth = 1.6; c.lineCap = 'round';
  const angs = [-.2, .25, .7, 1.15, 1.5].map(v => v + sw), R = 96;
  for (const an of angs) { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(an) * R, oy + Math.sin(an) * R); c.stroke(); }
  for (const rf of [.3, .55, .8]) {
    c.beginPath();
    angs.forEach((an, i) => { const px = ox + Math.cos(an) * R * rf, py = oy + Math.sin(an) * R * rf; if (!i) c.moveTo(px, py); else { const pa = angs[i - 1], mx = ox + Math.cos((an + pa) / 2) * R * rf * .82, my = oy + Math.sin((an + pa) / 2) * R * rf * .82; c.quadraticCurveTo(mx, my, px, py); } });
    c.stroke();
  }
  c.restore();
}

// ── kanapa
function couchBack(c) {
  c.save(); c.lineJoin = 'round';
  rr(c, 440, 988, 500, 214, 46); c.fillStyle = rgba(COUCH); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  for (const x0 of [466, 692]) { rr(c, x0, 1014, 222, 150, 30); c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 2.5; c.stroke(); }
  c.restore();
}
function couchSeat(c) {
  c.save(); c.lineJoin = 'round';
  for (const x0 of [470, 690]) { rr(c, x0, 1146, 220, 76, 24); c.fillStyle = rgba(COUCH); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 2.5; c.stroke(); }
  for (const x0 of [416, 884]) { rr(c, x0, 1074, 80, 190, 36); c.fillStyle = rgba(COUCH); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke(); }
  rr(c, 426, 1220, 528, 78, 20); c.fillStyle = rgba(COUCH); c.fill(); c.strokeStyle = rgba(SAGE, .4); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 6; c.lineCap = 'round';
  for (const lx of [456, 924]) { c.beginPath(); c.moveTo(lx, 1300); c.lineTo(lx, FL - 2); c.stroke(); }
  c.restore();
}

// ── postać (głowa wspólna dla obu pozycji)
function head(c, x, y, r, Hd) {
  c.save(); c.translate(x, y); c.rotate(Hd.tilt || 0); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * .98, r * .14, r * .15, r * .23, 0, 0, TAU); c.fillStyle = rgba(SAGE, .96); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3; c.stroke(); }
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = rgba(SAGE, .96); c.fill();
  if (Hd.glow > 0) { const g = c.createRadialGradient(0, r * 1.25, 0, 0, r * 1.25, r * 2.1); g.addColorStop(0, rgba(MINT, .6 * Hd.glow)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  // włosy: krótkie, z lekką falą nad czołem
  c.save(); c.beginPath(); c.arc(0, 0, r + 1, 0, TAU); c.clip();
  c.beginPath(); c.moveTo(-r * 1.1, r * .02); c.lineTo(-r * 1.1, -r * 1.2); c.lineTo(r * 1.1, -r * 1.2); c.lineTo(r * 1.1, r * .02); c.lineTo(r * .9, -r * .06);
  c.quadraticCurveTo(r * .8, -r * .44, r * .34, -r * .47); c.quadraticCurveTo(-r * .06, -r * .36, -r * .42, -r * .52); c.quadraticCurveTo(-r * .84, -r * .42, -r * .9, -r * .06); c.closePath();
  c.fillStyle = rgba(HAIR); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 2.5; c.stroke();
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3; c.stroke();
  const ex = r * .34, ey = r * .14, gz = Hd.gaze || [0, 0], gx = gz[0] * r * .09, gy = gz[1] * r * .08;
  const wn = Hd.wince || 0, fc = Hd.focus || 0;
  // brwi
  c.strokeStyle = rgba(BG0, .72); c.lineWidth = 3.4;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * (ex + r * .14), ey - r * .27 + r * .03 * wn); c.lineTo(s * (ex - r * .12), ey - r * .27 + r * .06 * fc - r * .1 * wn); c.stroke(); }
  // oczy
  const bl = clamp(Hd.blink || 0), hp = Hd.happy || 0;
  for (const s of [-1, 1]) {
    if (hp > .5) { c.strokeStyle = rgba(BG0, .9); c.lineWidth = 3.6; c.beginPath(); c.arc(s * ex, ey + r * .05, r * .1, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    else if (bl < .55) { c.fillStyle = rgba(BG0, .95); c.beginPath(); c.ellipse(s * ex + gx, ey + gy, r * .085, r * .11 * (1 - bl * 1.5) * (1 - .35 * wn), 0, 0, TAU); c.fill(); }
    else { c.strokeStyle = rgba(BG0, .9); c.lineWidth = 3.5; c.beginPath(); c.arc(s * ex, ey - r * .03, r * .1, .18 * Math.PI, .82 * Math.PI); c.stroke(); }
  }
  // usta
  const mw = r * .18, my = r * .52, sm = Hd.smile || 0;
  c.strokeStyle = rgba(BG0, .85); c.lineWidth = 3.5; c.beginPath();
  if (wn > .4) { c.moveTo(-mw, my + r * .02); for (let k = 1; k <= 4; k++) c.lineTo(-mw + k * mw / 2, my + (k % 2 ? -1 : 1) * r * .04); }
  else { c.moveTo(-mw, my); c.quadraticCurveTo(0, my + r * (.03 + .18 * sm), mw, my); }
  c.stroke();
  c.restore();
}
function arm(c, sh, el, hd, a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round'; c.lineJoin = 'round';
  const dx = hd[0] - el[0], dy = hd[1] - el[1], dl = Math.hypot(dx, dy) || 1, cuff = [hd[0] - dx / dl * 15, hd[1] - dy / dl * 15];
  c.beginPath(); c.arc(hd[0], hd[1], 14.5, 0, TAU); c.fillStyle = rgba(SAGE, .96); c.fill(); c.strokeStyle = rgba(BG0, .35); c.lineWidth = 2; c.stroke();
  c.beginPath(); c.moveTo(sh[0], sh[1]); c.lineTo(el[0], el[1]); c.lineTo(cuff[0], cuff[1]);
  c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 40; c.stroke();
  c.strokeStyle = rgba(SWEATER); c.lineWidth = 34; c.stroke();
  c.restore();
}
function torso(c, x, shY, hipY, hw, sw) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - hw, hipY); c.lineTo(x - sw, shY + 40); c.quadraticCurveTo(x - sw, shY, x - sw + 40, shY);
  c.lineTo(x + sw - 40, shY); c.quadraticCurveTo(x + sw, shY, x + sw, shY + 40); c.lineTo(x + hw, hipY); c.closePath();
  c.fillStyle = rgba(SWEATER); c.fill(); c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(x, shY - 2, 24, .15 * Math.PI, .85 * Math.PI); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2.5; c.stroke();
  c.restore();
}
function neck(c, x, y0, y1) { rr(c, x - 18, y0, 36, y1 - y0, 10); c.fillStyle = rgba(SAGE, .96); c.fill(); }
function legsSit(c, x) {
  c.save(); c.lineJoin = 'round';
  for (const lx of [x - 82, x + 28]) { rr(c, lx, 1196, 54, 124, 22); c.fillStyle = rgba(PANTS); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke(); }
  for (const fx of [x - 60, x + 60]) { c.beginPath(); c.ellipse(fx, 1322, 40, 13, 0, 0, TAU); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 2.5; c.stroke(); }
  rr(c, x - 96, 1156, 192, 60, 26); c.fillStyle = rgba(PANTS); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke();
  c.restore();
}

// ── gitara (lokalnie: środek dolnej części pudła w 0,0, gryf wzdłuż +x)
function gpt(G, lx, ly) { const co = Math.cos(G.rot), si = Math.sin(G.rot); return [G.x + G.s * (lx * co - ly * si), G.y + G.s * (lx * si + ly * co)]; }
function guitar(c, G, vib, t) {
  if ((G.a ?? 1) <= 0) return;
  c.save(); c.translate(G.x, G.y); c.rotate(G.rot); c.scale(G.s, G.s); c.globalAlpha *= (G.a ?? 1);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // gryf i progi
  rr(c, 140, -15, 260, 30, 6); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .33); c.lineWidth = 2.2; let fx = 398, sp = 30; while (fx - sp > 158) { fx -= sp; sp *= .944; c.beginPath(); c.moveTo(fx, -15); c.lineTo(fx, 15); c.stroke(); }
  for (const dx of [282, 230, 186]) { c.beginPath(); c.arc(dx, 0, 3.2, 0, TAU); c.fillStyle = rgba(SAGE, .45); c.fill(); }
  // główka z kluczykami
  rr(c, 398, -20, 72, 40, 10); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 3; c.stroke();
  for (const px of [416, 436, 456]) for (const s of [-1, 1]) { c.beginPath(); c.arc(px, s * 27, 5.5, 0, TAU); c.fillStyle = rgba(SAGE, .65); c.fill(); }
  // pudło: obrys pod spodem, potem wypełnienie (gładka talia)
  c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 7;
  c.beginPath(); c.arc(0, 0, 80, 0, TAU); c.stroke(); c.beginPath(); c.arc(98, 0, 62, 0, TAU); c.stroke();
  c.fillStyle = rgba(WOODG); c.beginPath(); c.arc(0, 0, 80, 0, TAU); c.fill(); c.beginPath(); c.arc(98, 0, 62, 0, TAU); c.fill();
  const hg = c.createRadialGradient(-24, -34, 4, -24, -34, 120); hg.addColorStop(0, rgba(MINT, .16)); hg.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = hg; c.beginPath(); c.arc(0, 0, 80, 0, TAU); c.fill();
  c.beginPath(); c.arc(80, 0, 31, 0, TAU); c.strokeStyle = rgba(SAGE, .28); c.lineWidth = 2.5; c.stroke();
  c.beginPath(); c.arc(80, 0, 23, 0, TAU); c.fillStyle = rgba(BG0); c.fill(); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 3; c.stroke();
  rr(c, -38, -25, 13, 50, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 2.5; c.stroke();
  // struny (drgają po uderzeniu)
  for (let k = 0; k < 4; k++) {
    const sy = -9 + k * 6, amp = vib * (4 - k * .5) * Math.sin(t * 74 + k * 1.9);
    c.strokeStyle = rgba(vib > .06 ? MINT : SAGE, .5 + .4 * Math.min(1, vib * 1.4)); c.lineWidth = 1.7;
    c.beginPath(); c.moveTo(-32, sy); c.quadraticCurveTo(180, sy + amp * 2, 404, sy * .8); c.stroke();
  }
  c.restore();
}

// ── telefony
function phoneHeld(c, x, y, rot, glowA) {
  c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round';
  if (glowA > 0) { const g = c.createRadialGradient(0, -70, 4, 0, -70, 190); g.addColorStop(0, rgba(MINT, .26 * glowA)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, -70, 190, 0, TAU); c.fill(); }
  rr(c, -29, -52, 58, 104, 12); c.fillStyle = rgba([7, 26, 19]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(-13, -37, 5, 0, TAU); c.strokeStyle = rgba(SAGE, .5); c.lineWidth = 2; c.stroke();
  c.strokeStyle = rgba(MINT, .8 * glowA); c.lineWidth = 3; c.beginPath(); c.moveTo(-22, -53); c.lineTo(22, -53); c.stroke();
  c.restore();
}
function phoneFlat(c, x, y, glowA, bz, t) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  if (glowA > 0) { const g = c.createRadialGradient(x, y - 14, 4, x, y - 14, 150); g.addColorStop(0, rgba(MINT, .34 * glowA)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y - 14, 150, 0, TAU); c.fill(); }
  const jx = Math.sin(t * TAU * 26) * 2.8 * bz;
  rr(c, x - 46 + jx, y - 9, 92, 17, 6); c.fillStyle = rgba([7, 26, 19]); c.fill(); c.strokeStyle = rgba(SAGE, .85); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(MINT, .9 * glowA); c.lineWidth = 3; c.beginPath(); c.moveTo(x - 38 + jx, y - 10); c.lineTo(x + 38 + jx, y - 10); c.stroke();
  if (bz > 0) { c.strokeStyle = rgba(MINT, .8 * bz); c.lineWidth = 3.5; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const r = 16 + k * 14; c.beginPath(); c.arc(x + s * 58, y - 2, r, s > 0 ? -.6 : Math.PI - .6, s > 0 ? .6 : Math.PI + .6); c.stroke(); } }
  c.restore();
}
function coffeeTable(c, t, it) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 5;
  c.beginPath(); c.moveTo(570, 1272); c.lineTo(562, 1342); c.moveTo(810, 1272); c.lineTo(818, 1342); c.stroke();
  if (it.phone > 0) { c.globalAlpha = it.phone; rr(c, 586, 1242, 86, 15, 5); c.fillStyle = rgba([7, 26, 19]); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 2.5; c.stroke(); c.globalAlpha = 1; }
  if (it.mug > 0) {
    c.save(); c.globalAlpha *= it.mug;
    rr(c, 752, 1212, 40, 46, 8); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(794, 1234, 11, -Math.PI / 2, Math.PI / 2); c.stroke();
    c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 2.5;
    for (const k of [0, 1]) { const ph = t * 1.6 + k * 2; c.beginPath(); c.moveTo(764 + k * 14, 1204); c.bezierCurveTo(756 + k * 14 + Math.sin(ph) * 8, 1186, 774 + k * 14 + Math.sin(ph + 1) * 8, 1170, 764 + k * 14, 1152); c.stroke(); }
    c.restore();
  }
  if (it.book > 0) {
    c.save(); c.globalAlpha *= it.book; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(688, 1257); c.lineTo(694, 1238); c.lineTo(734, 1236); c.lineTo(732, 1257); c.closePath(); c.fillStyle = rgba(PAPER, .75); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.stroke();
    c.beginPath(); c.moveTo(732, 1257); c.lineTo(734, 1236); c.lineTo(772, 1238); c.lineTo(776, 1257); c.closePath(); c.fillStyle = rgba(PAPER, .65); c.fill(); c.stroke();
    c.restore();
  }
  rr(c, 540, 1256, 300, 18, 6); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 3; c.stroke();
  c.restore();
}
function noteGlyph(c, x, y, s, a) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= a; c.lineCap = 'round';
  c.fillStyle = rgba(MINT, .9); c.beginPath(); c.ellipse(0, 0, 11, 8, -.35, 0, TAU); c.fill();
  c.strokeStyle = rgba(MINT, .9); c.lineWidth = 3.5; c.beginPath(); c.moveTo(10, -3); c.lineTo(10, -40); c.quadraticCurveTo(14, -26, 26, -22); c.stroke();
  c.restore();
}

// ── pozy siedzące
const SH_L = [MX - 90, 1044], SH_R = [MX + 90, 1044];
const G_LAP = { x: MX - 58, y: 1168, rot: -.42, s: .74 };
const G_ASIDE = { x: MX + 192, y: 1140, rot: -1.2, s: .74 };
const G_CORNER = { x: 192, y: 1252, rot: -Math.PI / 2 - .12, s: .9 };
function lerpG(A, B, k) { return { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), rot: lerp(A.rot, B.rot, k), s: lerp(A.s, B.s, k) }; }
function guitarArms(G, sh) {
  const hand = gpt(G, 26, sh * 42 - 8), elbow = gpt(G, -64, -96);
  const fret = gpt(G, 338, 15);
  return { L: [SH_L, elbow, hand], R: [SH_R, [MX + 122, 1170], fret] };
}
const PHONE_ARMS = { L: [SH_L, [MX - 112, 1152], [MX - 24, 1100]], R: [SH_R, [MX + 112, 1152], [MX + 24, 1100]] };
function lerpArm(A, B, k) { return A.map((p, i) => lerp2(p, B[i], k)); }

// pełna postać siedząca + kanapa (kolejność warstw)
function sittingScene(c, t, P) {
  couchBack(c);
  neck(c, MX, HEADY + 30, 1050);
  torso(c, MX, 1024 + (P.slouch || 0) * 12, 1180, 84, 96);
  head(c, MX + (P.hx || 0), HEADY + (P.drop || 0), 58, P.head);
  couchSeat(c);
  legsSit(c, MX);
  coffeeTable(c, t, P.table || {});
  if (P.flat) phoneFlat(c, P.flat.x, P.flat.y, P.flat.glow, P.flat.bz, t);
  if (P.guitar) guitar(c, P.guitar, P.vib || 0, t);
  if (P.phone) phoneHeld(c, P.phone.x, P.phone.y, P.phone.rot, P.phone.glow);
  arm(c, ...P.arms.L);
  arm(c, ...P.arms.R);
}
function blinkAt(t) { let b = 0; for (const tb of TL.blinks) { const d = t - tb; if (d >= 0 && d < .16) b = Math.max(b, Math.sin(Math.PI * d / .16)); } return b; }
function scrollPulse(t) { let p = 0; for (const ts of TL.scrolls) { const d = t - ts; if (d >= 0 && d < .4) p = Math.max(p, Math.sin(Math.PI * d / .4)); } return p; }
function buzzAmt(t) { let b = 0; for (const tb of [E.buzz1, E.buzz2]) { const d = t - tb; if (d >= 0 && d < .36) b = Math.max(b, Math.sin(Math.PI * d / .36)); } return b; }

// ════════════════ PRZEDPOKÓJ
const HFL = 1392;
const DOORH = { x: 654, y: 684, w: 232, h: HFL - 684 };
const RACK = { x: 150, y: 872, w: 196 };
const HOOKS = [182, 246, 310];
function hallway(c, t, st) {
  const { x, y, w, h } = DOORH;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  // ciepłe światło z lampy w przedpokoju (z góry, po lewej)
  const lg = c.createRadialGradient(360, 760, 20, 360, 760, 640); lg.addColorStop(0, rgba(MINT, .08)); lg.addColorStop(1, rgba(MINT, 0));
  c.fillStyle = lg; c.fillRect(-300, 120, 1300, 1300);
  // podłoga
  const fg = c.createLinearGradient(0, HFL, 0, HFL + 300); fg.addColorStop(0, rgba(BG0, .65)); fg.addColorStop(1, rgba(BG0, 0));
  c.fillStyle = fg; c.fillRect(-300, HFL, 1700, 300);
  c.strokeStyle = rgba(SAGE, .2); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-40, HFL); c.lineTo(1200, HFL); c.stroke();
  c.strokeStyle = rgba(SAGE, .09); c.beginPath(); c.moveTo(-40, HFL - 20); c.lineTo(x - 14, HFL - 20); c.moveTo(x + w + 14, HFL - 20); c.lineTo(1200, HFL - 20); c.stroke();
  // światło spod drzwi (klatka schodowa)
  const ug = c.createRadialGradient(x + w / 2, HFL + 6, 4, x + w / 2, HFL + 6, 200); ug.addColorStop(0, rgba(MINT, .14)); ug.addColorStop(1, rgba(MINT, 0));
  c.save(); c.beginPath(); c.rect(x - 220, HFL, w + 440, 160); c.clip(); c.fillStyle = ug; c.fillRect(x - 220, HFL, w + 440, 160); c.restore();
  // ościeżnica i drzwi
  c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 6; c.beginPath(); c.moveTo(x - 12, HFL); c.lineTo(x - 12, y - 12); c.lineTo(x + w + 12, y - 12); c.lineTo(x + w + 12, HFL); c.stroke();
  const knock = st.knock || 0;
  c.save(); c.translate(knock * 1.5, 0);
  rr(c, x, y, w, h - 4, 4); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke();
  rr(c, x + 28, y + 42, w - 56, h * .36, 6); c.strokeStyle = rgba(SAGE, .22); c.lineWidth = 2.5; c.stroke();
  rr(c, x + 28, y + h * .45, w - 56, h * .46, 6); c.stroke();
  c.beginPath(); c.arc(x + w / 2, y + 150, 7, 0, TAU); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(x + 34, y + h * .5, 10, 0, TAU); c.fillStyle = rgba(SAGE, .5); c.fill();
  c.strokeStyle = rgba(SAGE, .9); c.lineWidth = 8; c.beginPath(); c.moveTo(x + 34, y + h * .5); c.lineTo(x + 78, y + h * .5); c.stroke();
  c.restore();
  c.strokeStyle = rgba(MINT, .6); c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, HFL - 2); c.lineTo(x + w - 8, HFL - 2); c.stroke();
  // wycieraczka
  c.beginPath(); c.moveTo(x + 4, HFL + 8); c.lineTo(x + w - 4, HFL + 8); c.lineTo(x + w + 22, HFL + 40); c.lineTo(x - 22, HFL + 40); c.closePath();
  c.fillStyle = rgba([10, 33, 25]); c.fill(); c.strokeStyle = rgba(SAGE, .3); c.lineWidth = 2.5; c.stroke();
  // buty przy drzwiach
  for (const [sx, sy] of [[520, HFL - 2], [580, HFL + 6]]) {
    c.beginPath(); c.moveTo(sx - 30, sy); c.lineTo(sx - 30, sy - 22); c.quadraticCurveTo(sx - 16, sy - 30, sx - 2, sy - 18); c.quadraticCurveTo(sx + 26, sy - 14, sx + 30, sy); c.closePath();
    c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .55); c.lineWidth = 2.5; c.stroke();
  }
  // szafka na buty pod wieszakiem
  rr(c, 130, 1214, 236, 178, 8); c.fillStyle = rgba([8, 27, 20]); c.fill(); c.strokeStyle = rgba(SAGE, .45); c.lineWidth = 3; c.stroke();
  c.strokeStyle = rgba(SAGE, .25); c.lineWidth = 2.5; c.beginPath(); c.moveTo(248, 1226); c.lineTo(248, 1380); c.stroke();
  for (const kx of [228, 268]) { c.beginPath(); c.moveTo(kx, 1290); c.lineTo(kx, 1314); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 4; c.stroke(); }
  // lustro nad szafką? – tylko listwa z haczykami
  rr(c, RACK.x, RACK.y, RACK.w, 24, 6); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .6); c.lineWidth = 3; c.stroke();
  for (const hx of HOOKS) { c.beginPath(); c.moveTo(hx, RACK.y + 22); c.lineTo(hx, RACK.y + 42); c.quadraticCurveTo(hx, RACK.y + 52, hx + 10, RACK.y + 46); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 4; c.stroke(); }
  // klucze do mieszkania na pierwszym haczyku
  const kx = HOOKS[0] + 2, ky = RACK.y + 50;
  c.beginPath(); c.arc(kx, ky + 12, 12, 0, TAU); c.strokeStyle = rgba(SAGE, .65); c.lineWidth = 3; c.stroke();
  for (const [ang, len] of [[.18, 58], [-.22, 50]]) {
    c.save(); c.translate(kx, ky + 22); c.rotate(ang);
    c.beginPath(); c.arc(0, 10, 9, 0, TAU); c.moveTo(0, 19); c.lineTo(0, len); c.lineTo(7, len - 4); c.moveTo(0, len - 14); c.lineTo(6, len - 16); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 3; c.stroke();
    c.restore();
  }
  c.restore();
}
function tag(c, x, y, rot, a, gl) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= a; c.lineJoin = 'round';
  if (gl > 0) { const g = c.createRadialGradient(0, 52, 2, 0, 52, 90); g.addColorStop(0, rgba(MINT, .3 * gl)); g.addColorStop(1, rgba(MINT, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 52, 90, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(0, 8, 9, 0, TAU); c.strokeStyle = rgba(SAGE, .8); c.lineWidth = 3; c.stroke();
  rr(c, -22, 16, 44, 74, 13); c.fillStyle = rgba([12, 40, 30]); c.fill(); c.strokeStyle = rgba(MINT, .95); c.lineWidth = 3.5; c.stroke();
  keyGlyph(c, 2, 52, 21, MINT, .95);
  c.restore();
}
function manStand(c, t, M) {
  const x = M.x, by = M.bob || 0, ph = M.walk || 0;
  c.save(); c.globalAlpha *= (M.a ?? 1); c.lineJoin = 'round'; c.lineCap = 'round';
  const l1 = Math.sin(ph) * 9, l2 = -Math.sin(ph) * 9;
  for (const [lx, dl] of [[x - 64, l1], [x + 10, l2]]) { rr(c, lx, 1110 + by, 54, 258 - Math.max(0, dl), 24); c.fillStyle = rgba(PANTS); c.fill(); c.strokeStyle = rgba(SAGE, .75); c.lineWidth = 3; c.stroke(); }
  for (const [fx, dl] of [[x - 37, l1], [x + 37, l2]]) { c.beginPath(); c.ellipse(fx, 1374 + by - Math.max(0, dl), 42, 14, 0, 0, TAU); c.fillStyle = rgba(HULL); c.fill(); c.strokeStyle = rgba(SAGE, .7); c.lineWidth = 2.5; c.stroke(); }
  neck(c, x, 800 + by, 870 + by);
  torso(c, x, 852 + by, 1132 + by, 82, 94);
  head(c, x, 770 + by, 56, M.head);
  c.restore();
}
function noteCard(c, x, y, s, rot, a) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha *= a; c.lineJoin = 'round';
  rr(c, -236, -116, 472, 252, 10); c.fillStyle = rgba(BG0, .55); c.fill();
  rr(c, -236, -126, 472, 252, 10); c.fillStyle = rgba(PAPER); c.fill();
  c.strokeStyle = rgba([150, 190, 172], .7); c.lineWidth = 2; c.beginPath(); c.moveTo(-236, -20); c.lineTo(236, -26); c.stroke();
  text(c, 'Ciszej, proszę :)', 0, -42, 'M8', 58, BG0, 1);
  text(c, '— sąsiad', 112, 70, 'M6', 40, [38, 84, 64], 1);
  c.restore();
}

// ════════════════ KLATKA
function frame(f) {
  const t = f / FPS;
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]);
  background(ctx);
  const worldA = 1 - ease(prog(t, S.end[0] - .35, S.end[0] - .02));

  // ── 1. Hak: wieczór, telefon w rękach, gitara z pajęczyną w kącie
  if (t < S.hook[1]) {
    ctx.save();
    camera(ctx, [560, 1080], [520, 1080], lerp(1.08, 1.115, ease(prog(t, 0, S.hook[1]))));
    room(ctx, t, { lamp: 0, wx: { rain: 0, moon: .35, snow: 0 } });
    guitar(ctx, G_CORNER, 0, t);
    cobweb(ctx, t, 1);
    const sp = scrollPulse(t);
    sittingScene(ctx, t, {
      head: { gaze: [0, 1], blink: blinkAt(t), glow: .85 + .15 * sp, smile: 0 }, drop: 8, slouch: 1,
      arms: { L: PHONE_ARMS.L, R: [SH_R, PHONE_ARMS.R[1], [MX + 24, 1100 - 4 * sp]] },
      phone: { x: MX, y: 1080, rot: -.06, glow: .9 + .1 * sp, under: true }, table: {},
    });
    ctx.restore();
  }

  // ── 2. Jeden akord, jedno powiadomienie (bliżej)
  if (t >= S.chord[0] && t < S.chord[1]) {
    ctx.save();
    camera(ctx, [MX + 40, 1080], [500, 1060], lerp(1.26, 1.31, prog(t, S.chord[0], S.chord[1])));
    room(ctx, t, { lamp: 0, wx: { rain: 0, moon: .35, snow: 0 } });
    // faza 1: lewa ręka (od strony widza) sięga po telefon na stoliku, prawa odstawia gitarę; faza 2: telefon w obu dłoniach
    const g1 = ease(prog(t, E.grab, E.grab + .35)), g2 = ease(prog(t, E.grab + .35, E.grab + .7));
    const G = lerpG(G_LAP, G_ASIDE, g1);
    const ga = guitarArms(G, strumHand(t, 3.0, 4));
    const toPhone = ease(prog(t, E.buzz1 + .05, E.buzz1 + .25));
    const flatPos = [612, 1246], reach = [SH_L, [MX - 150, 1170], [flatPos[0] + 6, flatPos[1] - 14]];
    let phoneP = null, flat = null;
    if (t < E.grab + .35) flat = { x: flatPos[0], y: flatPos[1], glow: Math.max(.12, ease(prog(t, E.buzz1 - .05, E.buzz1 + .1)) * (.9 + .1 * buzzAmt(t))), bz: buzzAmt(t) };
    const L = t < E.grab + .35 ? lerpArm(ga.L, reach, g1) : lerpArm(reach, PHONE_ARMS.L, g2);
    const R = t < E.grab + .35 ? [SH_R, lerp2(ga.R[1], [MX + 170, 1040], g1), ga.R[2]] : lerpArm([SH_R, [MX + 170, 1040], ga.R[2]], PHONE_ARMS.R, g2);
    if (t >= E.grab + .35) { const pp = lerp2([flatPos[0] + 6, flatPos[1] - 20], [MX, 1080], g2); phoneP = { x: pp[0], y: pp[1], rot: lerp(-1.5, -.06, g2), glow: .9 }; }
    const wince = ease(prog(t, E.wince, E.wince + .15)) * (1 - ease(prog(t, E.buzz1 - .1, E.buzz1 + .15)));
    const holding = ease(prog(t, E.grab + .45, E.grab + .8));
    const gaze = t < E.buzz1 ? [-.6, .9] : lerp2(lerp2([-.6, .9], [-.85, 1], toPhone), [0, 1], holding);
    sittingScene(ctx, t, {
      head: { gaze, blink: blinkAt(t), smile: .35 * (1 - prog(t, E.strum1, E.strum1 + .15)) - .1 * holding, wince, glow: .85 * holding + .2 * toPhone * (1 - holding), tilt: -.05 * (1 - toPhone) + .04 * toPhone * (1 - holding) },
      drop: 8 * holding, slouch: holding, guitar: G, vib: vibAt(t, 3.0, 4) * (1 - g1),
      arms: { L, R }, phone: phoneP, flat, table: {},
    });
    ctx.restore();
  }

  // ── 3. Przedpokój: klucz na haczyk
  if (t >= S.hang[0] && t < S.hang[1]) {
    ctx.save();
    camera(ctx, [470, 1100], [470, 1100], 1.06);
    hallway(ctx, t, {});
    const walkIn = ease(prog(t, E.walkIn, E.stop)), walkOut = prog(t, E.walkOut, E.gone);
    const x = lerp(300, 520, walkIn) - lerp(0, 720, ease(walkOut * .6 + walkOut * walkOut * .4));
    const walking = (t < E.stop) || (t > E.walkOut);
    const wph = walking ? t * 13 : 0, bob = walking ? -Math.abs(Math.sin(wph)) * 6 : 0;
    const shL = [x - 92, 870 + bob], shR = [x + 92, 870 + bob];
    const rest = [shL, [x - 106, 1000 + bob], [x - 98, 1112 + bob]];
    const carry = [shL, [x - 116, 996 + bob], [x - 64, 1062 + bob]];
    const hookTip = [HOOKS[2] + 6, RACK.y + 42];
    const up = [shL, [x - 150, 904], [hookTip[0], hookTip[1] - 8]];
    const ku = ease(prog(t, E.armUp, E.hang - .04)), kd = ease(prog(t, E.armDown, E.armDown + .45));
    let L = t < E.armUp ? carry : t < E.armDown ? lerpArm(carry, up, ku) : lerpArm(up, rest, kd);
    const R = [shR, [x + 106, 1000 + bob], [x + 98, 1112 + bob]];
    const hung = t >= E.hang;
    const gaze = t < E.armUp ? [-1, 0] : t < E.walkOut ? lerp2([-1, -.5], [0, .2], ease(prog(t, E.nod, E.nod + .3))) : [-1, .1];
    const smile = .45 * ease(prog(t, E.nod, E.nod + .3));
    // tag pod spodem postaci, gdy wisi; w ręce – nad postacią
    if (hung) { const d = t - E.hang; tag(ctx, hookTip[0] + 4, hookTip[1] + 4, .4 * Math.exp(-d * 2.2) * Math.sin(d * 7.5), 1, .6 + .4 * Math.exp(-d * 1.5)); }
    manStand(ctx, t, { x, bob, walk: wph, head: { gaze, blink: blinkAt(t), smile, tilt: .06 * ease(prog(t, E.nod, E.nod + .25)) * (1 - prog(t, E.nod + .35, E.nod + .6)) } });
    arm(ctx, ...R);
    if (!hung) tag(ctx, L[2][0], L[2][1] + 6, .1 * Math.sin(t * 6), 1, .5);
    arm(ctx, ...L);
    ctx.restore();
  }

  // ── 4. Wieczory z gitarą (dzień 2 → 5 → 9)
  if (t >= S.evenings[0] && t < S.evenings[1]) {
    const [a0, a1] = S.evenings;
    ctx.save();
    camera(ctx, [560, 1090], [520, 1090], lerp(1.05, 1.1, ease(prog(t, a0, a1))));
    const k5 = ease(prog(t, E.day5 - .2, E.day5 + .2)), k9 = ease(prog(t, E.day9 - .2, E.day9 + .2));
    room(ctx, t, { lamp: 1, wx: { rain: 1 - k5, moon: k5 * (1 - k9), snow: k9 } });
    const G = G_LAP, sh = strumHand(t, 9.8, 14.4), ga = guitarArms(G, sh);
    const gaze = lerp2(lerp2([.9, .7], [.7, .5], k5), [0, 0], k9);
    sittingScene(ctx, t, {
      head: { gaze, blink: blinkAt(t) * (1 - k9), focus: 1 - k5, smile: lerp(lerp(-.15, .4, k5), .7, k9), happy: k9, tilt: lerp(lerp(.08, .04, k5), -.1, k9) },
      drop: lerp(10, 2, k5), slouch: 1 - k5, guitar: G, vib: vibAt(t, 9.8, 14.4),
      arms: ga, table: { phone: 1, mug: k5, book: k9 },
    });
    // nutki z pudła
    for (const s of STROKES) {
      if (s.t < 9.8 || s.t > 14.3) continue;
      const d = t - s.t; if (d < 0 || d > 2) continue;
      const idx = Math.round(s.t * 10);
      if (s.k === 'pick' && idx % 2) continue;
      const p = d / 2, o = gpt(G, 80, -40);
      noteGlyph(ctx, o[0] - 70 - 130 * eOut(p) + Math.sin(p * 5 + idx) * 18, o[1] - 50 - 240 * eOut(p), .9 + .3 * (idx % 3) / 2, Math.sin(Math.PI * p) * .85);
    }
    ctx.restore();
  }

  // ── 5. Dzień 12: kartka pod drzwiami
  if (t >= S.note[0] && t < S.end[0] + .1) {
    ctx.save(); ctx.globalAlpha = worldA;
    let kn = 0; for (const tk of [E.knock1, E.knock2]) { const d = t - tk; if (d >= 0 && d < .12) kn = Math.max(kn, Math.sin(Math.PI * d / .12)); }
    camera(ctx, [470, 1100], [470, 1100], 1.06);
    hallway(ctx, t, { knock: kn });
    const hookTip = [HOOKS[2] + 6, RACK.y + 42];
    tag(ctx, hookTip[0] + 4, hookTip[1] + 4, 0, 1, .55 + .15 * Math.sin(t * 2.2));
    // fale dźwięku pukania (od drzwi w stronę widza)
    for (const tk of [E.knock1, E.knock2]) {
      const d = t - tk; if (d < 0 || d > .6) continue; const p = d / .6;
      ctx.strokeStyle = rgba(SAGE, .65 * (1 - p)); ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(DOORH.x + 6, DOORH.y + 330, 30 + k * 24 + p * 44, Math.PI * .76, Math.PI * 1.24); ctx.stroke(); }
    }
    // kartka wsuwa się spod drzwi
    const sl = ease(prog(t, E.slide, E.slideEnd)), zm = ease(prog(t, E.zoom, E.zoomEnd));
    if (t >= E.slide) {
      const nx = lerp(DOORH.x + 150, DOORH.x + 10, sl), ny = HFL + 4 + 18 * sl;
      ctx.save(); ctx.beginPath(); ctx.rect(0, HFL - 1, W, 400); ctx.clip();
      ctx.save(); ctx.translate(nx, ny); ctx.rotate(-.08 * sl); ctx.globalAlpha *= 1 - zm * .6;
      ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(46, -8); ctx.lineTo(54, 10); ctx.lineTo(-52, 12); ctx.closePath(); ctx.fillStyle = rgba(PAPER, .95); ctx.fill();
      ctx.restore(); ctx.restore();
      noteCard(ctx, lerp(nx, 470, zm), lerp(ny, 1110, zm), lerp(.2, 1, zm), lerp(-.08, -.035, zm), prog(t, E.zoom, E.zoom + .12));
    }
    // muzyka zza ściany: małe nutki wpływają z lewej (salon)
    for (const s of STROKES) {
      if (s.t < 13.9 || s.t > 17.5) continue;
      const d = t - s.t; if (d < 0 || d > 1.8) continue;
      const p = d / 1.8, soft = s.t > E.resume - .1, idx = Math.round(s.t * 10);
      noteGlyph(ctx, -10 + 170 * eOut(p), 760 + (idx % 3) * 34 - 150 * eOut(p) + Math.sin(p * 6 + idx) * 10, soft ? .55 : .75, Math.sin(Math.PI * p) * (soft ? .45 : .75));
    }
    ctx.restore();
  }

  // ── teksty
  if (t < S.hook[1]) {
    const out = prog(t, S.hook[1] - .35, S.hook[1]);
    label(ctx, 'PIĄTEK · 21:40', 1 - out);
    headline(ctx, t, 0, S.hook[1], 'Gitara czekała trzy lata.', 'Telefon – ani sekundy.', { instant: true, size: 86 });
  }
  if (t >= S.chord[0] && t < S.chord[1]) headline(ctx, t, S.chord[0], S.chord[1], 'Jeden akord.', 'Jedno powiadomienie.', { size: 88, l2at: E.buzz1 - .05 });
  if (t >= S.hang[0] && t < S.hang[1]) headline(ctx, t, S.hang[0], S.hang[1], 'Klucz do Instagrama', 'powiesiłem w przedpokoju.', { size: 84 });
  if (t >= S.evenings[0] && t < S.evenings[1]) {
    const [a0, a1] = S.evenings, out = prog(t, a1 - .35, a1);
    headline(ctx, t, a0, a1, 'Gitara była bliżej', 'niż klucz.', { size: 92 });
    const days = [['DZIEŃ 2', a0, E.day5], ['DZIEŃ 5', E.day5, E.day9], ['DZIEŃ 9', E.day9, a1]];
    for (const [s, d0, d1] of days) { const a = (d0 === a0 ? 1 : ease(prog(t, d0, d0 + .2))) * (d1 === a1 ? (1 - out) : 1 - ease(prog(t, d1 - .2, d1))); spaced(ctx, s, CX, 284, 6, 'JB7', 28, MINT, .9 * a); }
  }
  if (t >= S.note[0] && t < S.note[1]) {
    const [a0, a1] = S.note, out = prog(t, a1 - .35, a1);
    label(ctx, 'DZIEŃ 12 · 22:10', prog(t, a0, a0 + .4) * (1 - out));
    headline(ctx, t, E.punch, a1, 'Sąsiad tęskni', 'za moim scrollowaniem.', { size: 88 });
  }
  if (t >= S.end[0] - .4) endCard(ctx, t);
  softGlow(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; ctx.drawImage(grain, 0, 0, W, H); ctx.restore();
  ctx.restore();
}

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
