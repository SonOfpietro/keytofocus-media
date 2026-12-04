// Karta postaci: node engine/cast/sheet.mjs out.png
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { castSVG } from './cast.mjs';
import { writeFileSync } from 'fs';
GlobalFonts.registerFromPath(new URL('../fonts/Manrope-800.ttf', import.meta.url).pathname, 'M8');
GlobalFonts.registerFromPath(new URL('../fonts/JetBrainsMono-700.ttf', import.meta.url).pathname, 'JB');
const rows = [
  ['on',      [['stand','neutral'],['phone','down'],['reach','surprised'],['shrug','sheepish'],['sitphone','tired']]],
  ['ona',     [['stand','happy'],['phone','down'],['point','focused'],['shrug','surprised'],['sit','thinking']]],
  ['dziecko', [['stand','happy'],['point','surprised'],['reach','focused'],['shrug','sheepish'],['sit','neutral']]],
];
const CW = 300, CH = 560, PAD = 30, TOP = 90;
const W = PAD * 2 + CW * 5, H = TOP + rows.length * (CH + 40) + 20;
const c = createCanvas(W, H), x = c.getContext('2d');
x.fillStyle = '#05120D'; x.fillRect(0, 0, W, H);
x.fillStyle = '#EAF7F1'; x.font = '44px M8'; x.fillText('Key to Focus – stała obsada (szkic)', PAD, 58);
for (let i = 0; i < rows.length; i++) {
  const [who, cells] = rows[i];
  const y0 = TOP + i * (CH + 40);
  x.fillStyle = '#3CFFB0'; x.font = '26px JB'; x.fillText(who.toUpperCase(), PAD, y0 + 26);
  for (let j = 0; j < cells.length; j++) {
    const [pose, expr] = cells[j];
    const svg = castSVG(who, { pose, expr, seat: pose.startsWith('sit') ? (who === 'on' ? 'couch' : 'chair') : undefined });
    const img = await loadImage(Buffer.from(svg));
    const cx = PAD + j * CW;
    x.fillStyle = '#0B241B'; x.beginPath(); x.roundRect(cx + 8, y0 + 40, CW - 16, CH - 20, 18); x.fill();
    x.drawImage(img, cx + 18, y0 + 48, CW - 36, (CW - 36) * 820 / 460);
    x.fillStyle = '#96D6BC'; x.font = '18px JB'; x.fillText(`${pose} · ${expr}`, cx + 22, y0 + CH + 10);
  }
}
writeFileSync(process.argv[2] || 'sheet.png', c.toBuffer('image/png'));
console.log('ok');
