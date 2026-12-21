// Stała obsada rolek Key to Focus: ON, ONA, DZIECKO – trzy osobne postacie, niepowiązane ze sobą.
// Jedno źródło wyglądu dla wszystkich rolek (canvas i HyperFrames). Zwraca SVG jako tekst.
//
//   import { castSVG, CAST } from '../../engine/cast/cast.mjs';
//   const svg = castSVG('on', { pose: 'phone', expr: 'down', seat: 'couch' });
//
// Układ współrzędnych postaci: stopy w (0, 0), oś Y w górę = ujemne wartości. viewBox -220 -800 440 820.
// HyperFrames: wstaw SVG do HTML i animuj wrapper (translate/scale) albo przełączaj pozy w czasie.
// canvas (@napi-rs/canvas): const img = await loadImage(Buffer.from(svg)); c.drawImage(img, x, y, w, h).

const P = {
  bg0: '#05120D', bg1: '#0B241B', mint: '#3CFFB0', sage: '#96D6BC', ink: '#EAF7F1',
};

export const CAST = {
  on: {
    label: 'ON', headY: -568, headR: 90, shY: -440, shW: 204, hipY: -248, hipW: 170, legW: 58,
    upper: 112, fore: 104, top: '#123A2C', pants: '#0E2E23', shoe: '#081A13', skin: P.sage,
    hair: 'short', hairC: '#2B6B53', beard: true, hood: true,
  },
  ona: {
    label: 'ONA', headY: -548, headR: 86, shY: -424, shW: 180, hipY: -244, hipW: 176, legW: 52,
    upper: 106, fore: 98, top: '#1C4D3B', pants: '#0F3226', shoe: '#081A13', skin: P.sage,
    hair: 'bun', hairC: '#4A9A7C', earrings: true, turtleneck: true,
  },
  dziecko: {
    label: 'DZIECKO', headY: -402, headR: 94, shY: -286, shW: 136, hipY: -164, hipW: 128, legW: 42,
    upper: 72, fore: 66, top: '#174235', pants: '#0E2E23', shoe: '#081A13', skin: P.sage,
    hair: 'tufts', hairC: '#2F7259', stripes: true, kid: true,
  },
};

// Pozy: cele dłoni (IK), przesunięcie tułowia (siad), pochylenie głowy.
const POSES = {
  stand:  { l: [-0.62, 0.02], r: [0.62, 0.02], tilt: 0 },
  phone:  { l: [-0.14, -0.62], r: [0.10, -0.66], tilt: 0.09, phone: true, look: 'down' },
  reach:  { l: [-0.62, 0.02], r: [0.72, -1.38], tilt: -0.06 },
  shrug:  { l: [-0.82, -0.5], r: [0.82, -0.5], tilt: 0.05, palms: true },
  point:  { l: [-0.62, 0.02], r: [0.62, -0.78], tilt: 0.03, finger: true },
  sit:    { l: [-0.55, 0.25], r: [0.55, 0.25], tilt: 0, sit: true },
  sitphone: { l: [-0.14, -0.6], r: [0.10, -0.64], tilt: 0.1, sit: true, phone: true, look: 'down' },
  hold:   { l: [-0.16, -0.26], r: [0.16, -0.26], tilt: 0.04 },                 // obie dłonie przed sobą (talerz, kubek, książka)
  call:   { l: [-0.62, 0.02], r: [0.5, -1.36], tilt: 0.12, call: true },      // telefon przy uchu (rozmowa)
  sitcall: { l: [-0.5, 0.3], r: [0.5, -1.36], tilt: 0.12, sit: true, call: true },
  sitreach: { l: [-0.55, 0.25], r: [0.72, -1.38], tilt: -0.06, sit: true },     // siedząc, prawa ręka w górę
  draw:   { l: [-0.62, 0.02], r: [0.85, -0.25], tilt: 0.05 },                  // prawa ręka w bok na wysokości pasa (rysuje, pisze na ścianie/kartonie)
  book:   { l: [-0.6, -0.42], r: [0.6, -0.42], tilt: 0.1, look: 'down' },      // obie dłonie szerzej przed sobą (otwarta książka, gazeta), wzrok w dół
  sithold: { l: [-0.26, -0.44], r: [0.26, -0.44], tilt: 0.08, sit: true },     // siedząc, obie dłonie przed sobą (robótka na drutach, kubek, książka)
  // chód: dwie fazy kroku do przełączania co ~0,3 s (prawa / lewa noga uniesiona, ręce w przeciwfazie) + przesuwanie postaci w rolce
  walk1:  { l: [-0.58, -0.05], r: [0.66, 0.05], tilt: 0.02, stride: 1 },
  walk2:  { l: [-0.66, 0.05], r: [0.58, -0.05], tilt: -0.02, stride: -1 },
  // siad po turecku na podłodze (stopy/podłoga w y = 0)
  floor:      { l: [-0.72, -0.12], r: [0.72, -0.12], tilt: 0, floor: true },                       // dłonie na kolanach
  floorphone: { l: [-0.14, -0.6], r: [0.10, -0.64], tilt: 0.1, floor: true, phone: true, look: 'down' },
  floorhold:  { l: [-0.34, -0.3], r: [0.34, -0.3], tilt: 0.05, floor: true },                      // obie dłonie przed sobą (paczka, kubek)
  floorshrug: { l: [-1.0, -0.86], r: [1.0, -0.86], tilt: 0.05, floor: true, elbow: 'down' },
};

const EXPR = {
  neutral:  { eyes: 'open', brows: 'neutral', mouth: 'soft' },
  happy:    { eyes: 'happy', brows: 'up', mouth: 'smile' },
  surprised:{ eyes: 'wide', brows: 'raised', mouth: 'o' },
  tired:    { eyes: 'half', brows: 'droop', mouth: 'flat' },
  focused:  { eyes: 'open', brows: 'focus', mouth: 'small' },
  sheepish: { eyes: 'side', brows: 'one', mouth: 'smirk', blush: true },
  down:     { eyes: 'down', brows: 'neutral', mouth: 'flat' },
  thinking: { eyes: 'up', brows: 'one', mouth: 'small' },
};

const f = (n) => Math.round(n * 10) / 10;
let UID = 0;
// Nadpisanie pozy klatka po klatce (płynny ruch rąk): opts.hands = { l: [x, y], r: [x, y] } w jednostkach z POSES, opts.tilt w radianach, opts.elbow = 'down' | 'out'.
const withHands = (pose, o = {}) => ({ ...pose, ...(o.hands?.l && { l: o.hands.l }), ...(o.hands?.r && { r: o.hands.r }), ...(o.tilt !== undefined && { tilt: o.tilt }), ...(o.elbow && { elbow: o.elbow }) });
const dropOf = (C, pose) => (pose.floor ? -C.hipY - 62 : pose.sit ? C.hipY * -0.36 : 0);   // o ile niżej jest tułów przy siadzie

function ik(S, T, a, b, outward, elbow) {
  let dx = T[0] - S[0], dy = T[1] - S[1];
  let d = Math.hypot(dx, dy);
  const dmax = a + b - 2, dmin = Math.abs(a - b) + 2;
  if (d > dmax) { T = [S[0] + dx / d * dmax, S[1] + dy / d * dmax]; d = dmax; }
  if (d < dmin) { T = [S[0] + dx / d * dmin, S[1] + dy / d * dmin]; d = dmin; }
  dx = T[0] - S[0]; dy = T[1] - S[1];
  const base = Math.atan2(dy, dx);
  const al = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))));
  const cands = [base + al, base - al].map((ang) => [S[0] + Math.cos(ang) * a, S[1] + Math.sin(ang) * a]);
  // łokieć na zewnątrz i raczej w dół
  if (elbow === 'down') cands.sort((p, q) => q[1] - p[1]);        // łokieć przy ciele, dłoń w górze (wzruszenie ramion, trzymanie czegoś przy uchu)
  else cands.sort((p, q) => (q[0] * outward + q[1] * 0.35) - (p[0] * outward + p[1] * 0.35));
  return [cands[0], T];
}

function limb(pts, w, fill) {
  const d = `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L')}`;
  return `<path d="${d}" fill="none" stroke="${P.sage}" stroke-opacity=".9" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/>` +
         `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function face(C, E, look, glow, uid) {
  const r = C.headR, ex = r * 0.36, ey = r * 0.1;
  let s = '';
  // oczy
  for (const k of [-1, 1]) {
    const x = k * ex;
    if (E.eyes === 'happy') s += `<path d="M${f(x - r * .12)} ${f(ey + r * .03)} Q${f(x)} ${f(ey - r * .12)} ${f(x + r * .12)} ${f(ey + r * .03)}" fill="none" stroke="${P.bg0}" stroke-width="5" stroke-linecap="round"/>`;
    else if (E.eyes === 'half') s += `<ellipse cx="${f(x)}" cy="${f(ey + r * .03)}" rx="${f(r * .1)}" ry="${f(r * .05)}" fill="${P.bg0}"/><path d="M${f(x - r * .14)} ${f(ey - r * .02)} H${f(x + r * .14)}" stroke="${P.bg0}" stroke-width="4" stroke-linecap="round"/>`;
    else if (E.eyes === 'down' || look === 'down') s += `<path d="M${f(x - r * .12)} ${f(ey + r * .02)} Q${f(x)} ${f(ey + r * .13)} ${f(x + r * .12)} ${f(ey + r * .02)}" fill="none" stroke="${P.bg0}" stroke-width="5" stroke-linecap="round"/>`;
    else {
      const rx = E.eyes === 'wide' ? r * .12 : r * .09, ry = E.eyes === 'wide' ? r * .15 : r * .12;
      const ox = E.eyes === 'side' ? r * .07 : 0, oy = E.eyes === 'up' ? -r * .05 : 0;
      s += `<ellipse cx="${f(x + ox)}" cy="${f(ey + oy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${P.bg0}"/>`;
      s += `<circle cx="${f(x + ox + rx * .35)}" cy="${f(ey + oy - ry * .4)}" r="${f(r * .028)}" fill="${P.ink}" opacity=".9"/>`;
    }
  }
  // brwi
  const by = ey - r * 0.28;
  const brow = (k, dy0, dy1) => `<path d="M${f(k * ex - r * .14)} ${f(by + dy0)} L${f(k * ex + r * .14)} ${f(by + dy1)}" stroke="${P.bg1}" stroke-width="6" stroke-linecap="round"/>`;
  for (const k of [-1, 1]) {
    const inner = k === -1 ? 1 : 0; // indeks końca bliżej środka
    let a = 0, b = 0;
    if (E.brows === 'raised') { a = b = -r * .12; }
    if (E.brows === 'up') { a = b = -r * .05; }
    if (E.brows === 'droop') { a = k === -1 ? -r * .02 : r * .06; b = k === -1 ? r * .06 : -r * .02; }
    if (E.brows === 'focus') { a = k === -1 ? -r * .03 : r * .06; b = k === -1 ? r * .06 : -r * .03; }
    if (E.brows === 'one' && k === 1) { a = b = -r * .12; }
    void inner;
    s += brow(k, a, b);
  }
  // usta
  const my = r * 0.5, mw = r * (C.kid ? .16 : .18);
  const m = {
    soft:  `<path d="M${f(-mw)} ${f(my)} Q0 ${f(my + r * .08)} ${f(mw)} ${f(my)}" fill="none" stroke="${P.bg0}" stroke-width="5" stroke-linecap="round"/>`,
    smile: `<path d="M${f(-mw * 1.2)} ${f(my - r * .03)} Q0 ${f(my + r * .3)} ${f(mw * 1.2)} ${f(my - r * .03)} Z" fill="${P.bg0}"/>`,
    o:     `<ellipse cx="0" cy="${f(my + r * .04)}" rx="${f(r * .08)}" ry="${f(r * .11)}" fill="${P.bg0}"/>`,
    flat:  `<path d="M${f(-mw * .8)} ${f(my + r * .02)} H${f(mw * .8)}" stroke="${P.bg0}" stroke-width="5" stroke-linecap="round"/>`,
    small: `<path d="M${f(-mw * .5)} ${f(my + r * .02)} Q0 ${f(my + r * .05)} ${f(mw * .5)} ${f(my + r * .02)}" fill="none" stroke="${P.bg0}" stroke-width="5" stroke-linecap="round"/>`,
    smirk: `<path d="M${f(-mw * .7)} ${f(my + r * .04)} Q${f(mw * .2)} ${f(my + r * .08)} ${f(mw)} ${f(my - r * .05)}" fill="none" stroke="${P.bg0}" stroke-width="5" stroke-linecap="round"/>`,
  }[E.mouth];
  s += m;
  if (E.blush || C.kid) for (const k of [-1, 1]) s += `<ellipse cx="${f(k * r * .6)}" cy="${f(r * .36)}" rx="${f(r * .14)}" ry="${f(r * .08)}" fill="${P.mint}" opacity="${E.blush ? .35 : .18}"/>`;
  if (glow) s += `<ellipse cx="0" cy="${f(r * .55)}" rx="${f(r * 1.1)}" ry="${f(r * .8)}" fill="url(#glowFace-${uid})" />`;
  return s;
}

function hairBack(C) {
  const r = C.headR, hc = C.hairC, st = `stroke="${P.sage}" stroke-opacity=".7" stroke-width="3"`;
  if (C.hair === 'bun') return `<circle cx="${f(r * .05)}" cy="${f(-r * 1.12)}" r="${f(r * .46)}" fill="${hc}" ${st}/>` +
    `<path d="M${f(-r * .2)} ${f(-r * 1.25)} Q${f(r * .05)} ${f(-r * 1.4)} ${f(r * .3)} ${f(-r * 1.22)}" fill="none" stroke="${P.bg1}" stroke-opacity=".5" stroke-width="3"/>` +
    `<ellipse cx="0" cy="${f(-r * .05)}" rx="${f(r * 1.1)}" ry="${f(r * 1.12)}" fill="${hc}" ${st}/>`;
  // tylko górna połowa – bez efektu kasku wokół twarzy
  if (C.hair === 'short' || C.hair === 'tufts') return `<path d="M${f(-r * 1.05)} ${f(-r * .12)} A${f(r * 1.05)} ${f(r * 1.08)} 0 0 1 ${f(r * 1.05)} ${f(-r * .12)} Z" fill="${hc}" ${st}/>`;
  return '';
}

function hairFront(C) {
  const r = C.headR, hc = C.hairC, st = `stroke="${P.sage}" stroke-opacity=".7" stroke-width="3"`;
  if (C.hair === 'short') return `<path d="M${f(-r * 1.04)} ${f(-r * .02)} C${f(-r * 1.15)} ${f(-r * .9)} ${f(-r * .7)} ${f(-r * 1.32)} ${f(-r * .1)} ${f(-r * 1.24)} C${f(r * .2)} ${f(-r * 1.42)} ${f(r * .75)} ${f(-r * 1.3)} ${f(r * .9)} ${f(-r * .98)} C${f(r * 1.12)} ${f(-r * .8)} ${f(r * 1.08)} ${f(-r * .35)} ${f(r * 1.03)} ${f(-r * .08)} C${f(r * .85)} ${f(-r * .5)} ${f(r * .55)} ${f(-r * .62)} ${f(r * .25)} ${f(-r * .5)} C${f(r * .05)} ${f(-r * .72)} ${f(-r * .45)} ${f(-r * .72)} ${f(-r * .62)} ${f(-r * .42)} C${f(-r * .82)} ${f(-r * .4)} ${f(-r * .98)} ${f(-r * .25)} ${f(-r * 1.04)} ${f(-r * .02)} Z" fill="${hc}" ${st}/>`;
  if (C.hair === 'bun') return `<path d="M${f(-r * 1.04)} ${f(r * .12)} C${f(-r * 1.1)} ${f(-r * .8)} ${f(-r * .55)} ${f(-r * 1.16)} ${f(0)} ${f(-r * 1.12)} C${f(r * .6)} ${f(-r * 1.14)} ${f(r * 1.1)} ${f(-r * .8)} ${f(r * 1.04)} ${f(r * .02)} C${f(r * .78)} ${f(-r * .45)} ${f(r * .4)} ${f(-r * .66)} ${f(-r * .08)} ${f(-r * .62)} C${f(-r * .55)} ${f(-r * .58)} ${f(-r * .9)} ${f(-r * .3)} ${f(-r * 1.04)} ${f(r * .12)} Z" fill="${hc}" ${st}/>` +
    `<path d="M${f(r * .62)} ${f(-r * .5)} C${f(r * 1.0)} ${f(-r * .1)} ${f(r * .9)} ${f(r * .3)} ${f(r * .74)} ${f(r * .5)}" fill="none" stroke="${hc}" stroke-width="9" stroke-linecap="round"/>`;
  if (C.hair === 'tufts') return `<path d="M${f(-r * 1.02)} ${f(-r * .1)} C${f(-r * 1.05)} ${f(-r * .9)} ${f(-r * .55)} ${f(-r * 1.12)} 0 ${f(-r * 1.1)} C${f(r * .55)} ${f(-r * 1.12)} ${f(r * 1.05)} ${f(-r * .9)} ${f(r * 1.02)} ${f(-r * .1)} C${f(r * .75)} ${f(-r * .42)} ${f(r * .45)} ${f(-r * .35)} ${f(r * .3)} ${f(-r * .45)} C${f(r * .1)} ${f(-r * .3)} ${f(-r * .2)} ${f(-r * .3)} ${f(-r * .35)} ${f(-r * .45)} C${f(-r * .55)} ${f(-r * .35)} ${f(-r * .8)} ${f(-r * .4)} ${f(-r * 1.02)} ${f(-r * .1)} Z" fill="${hc}" ${st}/>` +
    `<path d="M${f(-r * .12)} ${f(-r * 1.06)} C${f(-r * .25)} ${f(-r * 1.4)} ${f(r * .02)} ${f(-r * 1.55)} ${f(r * .18)} ${f(-r * 1.5)}" fill="none" stroke="${hc}" stroke-width="12" stroke-linecap="round"/>` +
    `<path d="M${f(r * .14)} ${f(-r * 1.06)} C${f(r * .22)} ${f(-r * 1.35)} ${f(r * .4)} ${f(-r * 1.42)} ${f(r * .55)} ${f(-r * 1.38)}" fill="none" stroke="${hc}" stroke-width="10" stroke-linecap="round"/>`;
  return '';
}

function seatSVG(kind, C) {
  if (kind === 'couch') return `<g opacity=".95"><rect x="-210" y="${f(C.hipY + 40)}" width="420" height="120" rx="26" fill="#0D2B21" stroke="${P.sage}" stroke-opacity=".35" stroke-width="3"/>` +
    `<rect x="-200" y="${f(C.hipY - 140)}" width="400" height="190" rx="34" fill="#0D2B21" stroke="${P.sage}" stroke-opacity=".35" stroke-width="3"/></g>`;
  if (kind === 'chair') return `<rect x="-110" y="${f(C.hipY + 42)}" width="220" height="26" rx="10" fill="#0D2B21" stroke="${P.sage}" stroke-opacity=".4" stroke-width="3"/>` +
    `<path d="M-92 ${f(C.hipY + 68)} V0 M92 ${f(C.hipY + 68)} V0" stroke="${P.sage}" stroke-opacity=".4" stroke-width="6" stroke-linecap="round"/>`;
  return '';
}

// Łańcuch ramienia (bark → łokieć → dłoń) wg celu pozy; wspólne dla rysowania i castHands.
function armChain(C, pose) {
  const sitDrop = dropOf(C, pose), shY = C.shY + sitDrop, sw = C.shW / 2, scale = C.upper + C.fore;
  return [[-1, 'l'], [1, 'r']].map(([side, key]) => {
    const S = [side * (sw - 14), shY + 22], t = pose[key];
    // t[1]: 0 = ręka wzdłuż ciała (dłoń na wysokości bioder), ujemne = w górę
    const T = [t[0] * scale, shY + 22 + scale * 0.92 + t[1] * scale];
    const [El, H] = ik(S, T, C.upper, C.fore, side, pose.elbow);
    return { S, El, H };
  });
}

// Pozycje dłoni w układzie postaci (stopy w 0,0) – do przyczepiania rekwizytów w rolce.
export function castHands(who, pose = 'stand', over = {}) {
  const [l, r] = armChain(CAST[who], withHands(POSES[pose], over));
  return { l: l.H, r: r.H };
}

export function castSVG(who, opts = {}) {
  const C = CAST[who];
  if (!C) throw new Error(`Nieznana postać: ${who}`);
  const pose = withHands(POSES[opts.pose || 'stand'], opts);
  const E = EXPR[opts.expr || 'neutral'];
  const sitDrop = dropOf(C, pose);                           // tułów niżej przy siadzie
  const hipY = C.hipY + sitDrop, shY = C.shY + sitDrop, headY = C.headY + sitDrop;
  const r = C.headR, sw = C.shW / 2, hw = C.hipW / 2;
  const glow = !!pose.phone;
  const uid = opts.id || `c${++UID}`;
  let s = '', phone = '';
  s += `<defs><radialGradient id="glowFace-${uid}" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="${P.mint}" stop-opacity=".38"/><stop offset="1" stop-color="${P.mint}" stop-opacity="0"/></radialGradient></defs>`;
  s += seatSVG(opts.seat, { hipY });

  // nogi
  if (pose.floor) {
    // po turecku: uda na boki do kolan, podudzia skrzyżowane przed sobą
    const kneeX = hw * 1.72, kneeY = -44;
    for (const k of [1, -1]) s += limb([[k * hw * .5, hipY + 4], [k * kneeX, kneeY]], C.legW * 1.12, C.pants);
    for (const k of [1, -1]) {
      s += limb([[k * kneeX, kneeY], [-k * hw * .5, -22]], C.legW * .92, C.pants);
      s += `<ellipse cx="${f(-k * hw * .78)}" cy="-18" rx="${f(C.legW * .7)}" ry="${f(C.legW * .36)}" fill="${C.shoe}" stroke="${P.sage}" stroke-opacity=".6" stroke-width="3"/>`;
    }
  } else if (pose.sit) {
    for (const k of [-1, 1]) {
      const kx = k * (hw * .52);
      s += limb([[kx * .9, hipY + 10], [kx * 1.08, hipY + 46]], C.legW * 1.3, C.pants); s += limb([[kx * 1.08, hipY + 46], [kx * 1.1, -26]], C.legW, C.pants);
      s += `<ellipse cx="${f(kx * 1.15)}" cy="-14" rx="${f(C.legW * .72)}" ry="${f(C.legW * .34)}" fill="${C.shoe}" stroke="${P.sage}" stroke-opacity=".6" stroke-width="3"/>`;
    }
  } else if (pose.stride) {
    // krok: noga po stronie `stride` uniesiona i zgięta w kolanie, druga stoi
    for (const k of [-1, 1]) {
      const kx = k * (hw * .5), up = k === pose.stride;
      if (up) {
        s += limb([[kx, hipY], [kx * 1.22, hipY * .46], [kx * 1.02, -58]], C.legW, C.pants);
        s += `<ellipse cx="${f(kx * 1.1)}" cy="-46" rx="${f(C.legW * .74)}" ry="${f(C.legW * .34)}" fill="${C.shoe}" stroke="${P.sage}" stroke-opacity=".6" stroke-width="3"/>`;
      } else {
        s += limb([[kx, hipY], [kx * 1.04, -24]], C.legW, C.pants);
        s += `<ellipse cx="${f(kx * 1.12)}" cy="-12" rx="${f(C.legW * .74)}" ry="${f(C.legW * .34)}" fill="${C.shoe}" stroke="${P.sage}" stroke-opacity=".6" stroke-width="3"/>`;
      }
    }
  } else {
    for (const k of [-1, 1]) {
      const kx = k * (hw * .5);
      s += limb([[kx, hipY], [kx * 1.04, -24]], C.legW, C.pants);
      s += `<ellipse cx="${f(kx * 1.12)}" cy="-12" rx="${f(C.legW * .74)}" ry="${f(C.legW * .34)}" fill="${C.shoe}" stroke="${P.sage}" stroke-opacity=".6" stroke-width="3"/>`;
    }
  }
  if (C.kid) s += `<path d="M${f(-hw - 2)} ${f(hipY - 6)} L${f(-hw + 4)} ${f(hipY + 62)} H${f(hw - 4)} L${f(hw + 2)} ${f(hipY - 6)} Z" fill="${C.pants}" stroke="${P.sage}" stroke-opacity=".7" stroke-width="3"/>`;

  // tułów
  const torso = `M${f(-hw)} ${f(hipY + 6)} L${f(-sw)} ${f(shY + 48)} Q${f(-sw)} ${f(shY)} ${f(-sw + 48)} ${f(shY)} L${f(sw - 48)} ${f(shY)} Q${f(sw)} ${f(shY)} ${f(sw)} ${f(shY + 48)} L${f(hw)} ${f(hipY + 6)} Z`;
  s += `<path d="${torso}" fill="${C.top}" stroke="${P.sage}" stroke-opacity=".9" stroke-width="3.5" stroke-linejoin="round"/>`;
  if (C.stripes) {
    s += `<clipPath id="tc-${uid}"><path d="${torso}"/></clipPath><g clip-path="url(#tc-${uid})">`;
    for (let y = shY + 30; y < hipY; y += 26) s += `<rect x="${f(-sw - 10)}" y="${f(y)}" width="${f(sw * 2 + 20)}" height="9" fill="${P.mint}" opacity=".22"/>`;
    s += '</g>';
  }
  if (C.hood) {
    s += `<path d="M${f(-r * .95)} ${f(shY + 6)} Q${f(-r * .9)} ${f(shY - 40)} 0 ${f(shY - 34)} Q${f(r * .9)} ${f(shY - 40)} ${f(r * .95)} ${f(shY + 6)} Z" fill="${C.top}" stroke="${P.sage}" stroke-opacity=".7" stroke-width="3"/>`;
    s += `<path d="M${f(-sw * .62)} ${f(shY + 4)} Q0 ${f(shY + 58)} ${f(sw * .62)} ${f(shY + 4)}" fill="none" stroke="${P.sage}" stroke-opacity=".5" stroke-width="3"/>`;
    s += `<path d="M${f(-12)} ${f(shY + 30)} V${f(shY + 92)} M${f(12)} ${f(shY + 30)} V${f(shY + 86)}" stroke="${P.mint}" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
    s += `<path d="M${f(-hw * .55)} ${f(hipY - 70)} H${f(hw * .55)} V${f(hipY - 18)} H${f(-hw * .55)} Z" fill="none" stroke="${P.sage}" stroke-opacity=".35" stroke-width="3"/>`;
  }
  if (C.turtleneck) s += `<rect x="${f(-r * .42)}" y="${f(shY - 22)}" width="${f(r * .84)}" height="34" rx="14" fill="${C.top}" stroke="${P.sage}" stroke-opacity=".9" stroke-width="3"/>`;

  // ręce (IK); dłonie jako koła
  const hands = [];
  let arms = '';
  for (const { S, El, H } of armChain(C, pose)) {
    arms += limb([S, El, H], C.kid ? 26 : 32, C.top);
    hands.push(H);
  }
  // telefon przy uchu (pozy call / sitcall) – trzymany prawą dłonią
  if (pose.call) {
    const H = hands[1], pw = C.kid ? 30 : 36, ph = C.kid ? 60 : 72;
    phone += `<g transform="translate(${f(H[0] - 8)} ${f(H[1] - 22)}) rotate(14)"><rect x="${f(-pw / 2)}" y="${f(-ph / 2)}" width="${pw}" height="${ph}" rx="9" fill="${P.bg0}" stroke="${P.sage}" stroke-width="3"/>` +
      `<rect x="${f(-pw / 2 + 4)}" y="${f(-ph / 2 + 6)}" width="${pw - 8}" height="${ph - 12}" rx="5" fill="${P.mint}" opacity=".55"/></g>`;
  }

  // telefon w dłoniach
  if (pose.phone) {
    const hx = (hands[0][0] + hands[1][0]) / 2, hy = (hands[0][1] + hands[1][1]) / 2;
    const pw = C.kid ? 44 : 56, ph = C.kid ? 78 : 98;
    phone = `<g transform="translate(${f(hx)} ${f(hy - ph * .55)})"><rect x="${f(-pw / 2)}" y="0" width="${pw}" height="${ph}" rx="10" fill="${P.bg0}" stroke="${P.sage}" stroke-width="3"/>` +
      `<rect x="${f(-pw / 2 + 5)}" y="7" width="${pw - 10}" height="${ph - 14}" rx="6" fill="${P.mint}" opacity=".85"/></g>`;
  }
  // tył włosów, głowa, twarz
  const tilt = (pose.tilt || 0) * 57.3;
  const head = `<g transform="translate(0 ${f(headY)}) rotate(${f(tilt)})">` +
    hairBack(C) +
    `<rect x="${f(-r * .28)}" y="${f(r * .7)}" width="${f(r * .56)}" height="${f(r * .5)}" fill="${C.skin}"/>` +
    `<ellipse cx="${f(-r * 1.0)}" cy="${f(r * .12)}" rx="${f(r * .16)}" ry="${f(r * .22)}" fill="${C.skin}" stroke="${P.sage}" stroke-width="2"/>` +
    `<ellipse cx="${f(r * 1.0)}" cy="${f(r * .12)}" rx="${f(r * .16)}" ry="${f(r * .22)}" fill="${C.skin}" stroke="${P.sage}" stroke-width="2"/>` +
    `<ellipse cx="0" cy="0" rx="${f(r)}" ry="${f(r * 1.04)}" fill="${C.skin}"/>` +
    (C.beard ? `<path d="M${f(-r * .78)} ${f(r * .25)} Q${f(-r * .7)} ${f(r * 1.0)} 0 ${f(r * 1.04)} Q${f(r * .7)} ${f(r * 1.0)} ${f(r * .78)} ${f(r * .25)} Q${f(r * .5)} ${f(r * .72)} 0 ${f(r * .74)} Q${f(-r * .5)} ${f(r * .72)} ${f(-r * .78)} ${f(r * .25)} Z" fill="${P.bg1}" opacity=".32"/>` : '') +
    (C.earrings ? `<circle cx="${f(-r * 1.0)}" cy="${f(r * .42)}" r="7" fill="none" stroke="${P.mint}" stroke-width="3"/><circle cx="${f(r * 1.0)}" cy="${f(r * .42)}" r="7" fill="none" stroke="${P.mint}" stroke-width="3"/>` : '') +
    `<ellipse cx="0" cy="0" rx="${f(r)}" ry="${f(r * 1.04)}" fill="none" stroke="${P.sage}" stroke-opacity=".9" stroke-width="3.5"/>` +
    face(C, E, pose.look, glow, uid) +
    hairFront(C) +
    `</g>`;

  // opts.part: 'body' = wszystko bez rąk, 'arms' = same ręce z telefonem – żeby rekwizyt narysować między nimi
  let front = arms + phone;
  for (const H of hands) {
    front += `<circle cx="${f(H[0])}" cy="${f(H[1])}" r="${C.kid ? 14 : 17}" fill="${C.skin}" stroke="${P.sage}" stroke-width="2.5"/>`;
  }
  s = opts.part === 'body' ? s + head : opts.part === 'arms' ? front : s + head + front;
  const vb = opts.viewBox || '-230 -800 460 820';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${opts.width || 460}" height="${opts.height || 820}">${s}</svg>`;
}

export const POSE_NAMES = Object.keys(POSES);
export const EXPR_NAMES = Object.keys(EXPR);
