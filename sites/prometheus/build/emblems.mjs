// Six label emblems, each in a 240 by 240 box centred on 0,0. Colour plate first, black key plate second.
import { INK as I, cut, plates } from './art.mjs';
const n = v => Math.round(v * 10) / 10;
const P = (d, f, x = '') => `<path d="${d}" fill="${f}"${x}/>`;
const S = (d, w = 5, c = I.soot) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const C = (x, y, r, f, s = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${f}"${s}/>`;
const mir = s => `${s}<g transform="scale(-1 1)">${s}</g>`;
const ring = `stroke="${I.soot}" stroke-width="5"`;

export const rays = (r, k, r0 = 0) => Array.from({ length: k }, (_, i) => { const a = i / k * Math.PI * 2, b = (i + .5) / k * Math.PI * 2; return `M${n(Math.sin(a) * r0)},${n(-Math.cos(a) * r0)}L${n(Math.sin(a) * r)},${n(-Math.cos(a) * r)}L${n(Math.sin(b) * r)},${n(-Math.cos(b) * r)}L${n(Math.sin(b) * r0)},${n(-Math.cos(b) * r0)}Z`; }).join('');
const coin = (x, y, r = 15) => { const k = r / 15, q = (a, b) => `${n(x + a * k)},${n(y + b * k)}`; return [C(x, y, r, I.yellow), C(x, y, r, 'none', ` stroke="${I.soot}" stroke-width="4"`) + S(`M${q(-5, -7)}L${q(6, -7)}M${q(-5, -2.5)}L${q(6, -2.5)}M${q(-3, -7)}C${q(5, -7)} ${q(5, 2)} ${q(-4, 2)}L${q(4, 8)}`, n(2.4 * k))]; };

// Account takeover: a key that has grown wings.
function key() {
  const wing = 'M8,14C14,-34 52,-66 116,-80C120,-64 112,-52 98,-47C108,-47 114,-45 118,-41C116,-26 104,-17 88,-15C97,-13 102,-10 105,-5C99,8 86,13 70,12C77,16 80,20 81,25C73,34 58,35 46,31C50,36 51,40 50,45C38,50 18,44 8,34Z';
  const cov = 'M8,14C14,-34 52,-66 116,-80C100,-66 88,-60 78,-56C82,-46 74,-38 62,-37C64,-26 56,-19 45,-20C45,-8 36,-3 27,-4C26,8 18,14 8,16Z';
  const q = [[66, -48, 98, -47], [58, -32, 88, -15], [46, -15, 70, 12], [30, -2, 46, 31]];
  const marks = cut(86, -58, 110, -66, 2.6, 2) + cut(74, -36, 108, -36, 2.8, 3) + cut(64, -16, 96, -5, 2.8, 2) + cut(48, 0, 74, 24, 2.6, 2) + cut(26, 12, 44, 40, 2.6, 2) + cut(24, -14, 60, -50, 3, -5) + cut(20, 0, 38, -20, 2.4, -3);
  const bow = 'M0,-108C22,-108 34,-92 28,-76C46,-82 58,-66 50,-50C42,-36 24,-34 12,-42L12,-30L-12,-30L-12,-42C-24,-34 -42,-36 -50,-50C-58,-66 -46,-82 -28,-76C-34,-92 -22,-108 0,-108Z';
  const hole = 'M0,-94A9,9 0 1 1 -.1,-94ZM-30,-66A8,8 0 1 1 -30.1,-66ZM30,-66A8,8 0 1 1 29.9,-66Z';
  const shaft = 'M-10,-30H10V104C10,112 -10,112 -10,104ZM10,58H40V72H30V80H40V96H10Z', collar = 'M-17,-34H17V-22H-17ZM-15,40H15V50H-15Z';
  const w = `<g transform="translate(6 8) scale(.98)">${plates(P(wing, I.red) + P(cov, I.cream), S(wing) + S(cov, 4) + S(q.map(a => `M${a[0]},${a[1]}L${a[2]},${a[3]}`).join(''), 4) + P(marks, I.soot))}</g>`;
  return `<g>${mir(w)}${plates(P(shaft + bow, I.yellow), S(shaft) + S(bow) + P(hole, I.soot) + P(collar, I.soot) + P(cut(4, -16, 4, 36, 2.4) + cut(4, 56, 4, 98, 2.4) + cut(-38, -46, -20, -42, 2.2, 3) + cut(38, -46, 20, -42, 2.2, -3), I.soot))}</g>`;
}
// Card testing: an ant, seen from above, making off with one small coin.
function ant() {
  const ab = 'M0,16C34,16 44,48 38,72C32,96 14,108 0,108C-14,108 -32,96 -38,72C-44,48 -34,16 0,16Z', th = 'M0,-34C16,-34 20,-18 16,-4C13,8 8,18 0,18C-8,18 -13,8 -16,-4C-20,-18 -16,-34 0,-34Z', hd = 'M0,-76C22,-76 32,-62 28,-48C24,-36 12,-30 0,-30C-12,-30 -24,-36 -28,-48C-32,-62 -22,-76 0,-76Z';
  const legs = 'M14,-22C36,-30 48,-46 62,-40C74,-34 80,-54 92,-62M16,-8C40,-10 56,-14 70,2C80,12 92,10 104,16M12,6C32,14 48,22 56,44C62,62 74,72 86,84', ants = 'M14,-72C24,-88 44,-84 52,-96C56,-102 62,-104 68,-102', jaw = 'M7,-74C12,-84 13,-90 6,-98';
  const c = coin(0, -103, 17);
  return `<g>${mir(S(legs, 9) + S(ants, 6) + S(jaw, 7))}${plates(P(ab, I.red) + P(th, I.red) + P(hd, I.red) + c[0], S(ab) + S(th) + S(hd) + c[1] + mir(P('M12,-60C20,-62 24,-54 20,-48C14,-46 10,-52 12,-60Z', I.soot)) + P(cut(-36, 48, 36, 48, 4, 10) + cut(-39, 66, 39, 66, 4, 11) + cut(-33, 86, 33, 86, 4, 9), I.soot) + P(cut(-24, 34, -14, 24, 3, -3), I.cream) + P(cut(-16, -66, -6, -70, 2.6, -2), I.cream) + P(cut(-9, -22, -8, 2, 2.4, 2), I.cream))}</g>`;
}
// Fan-in: many coins, one funnel, one way out.
function funnel() {
  const cone = 'M-84,-18C-62,20 -30,34 -15,48V88L15,96V48C30,34 62,20 84,-18C60,4 -60,4 -84,-18Z', rim = 'M0,-38C48,-38 86,-29 86,-18C86,-7 48,2 0,2C-48,2 -86,-7 -86,-18C-86,-29 -48,-38 0,-38Z', inn = 'M0,-31C42,-31 70,-25 70,-18C70,-12 42,-6 0,-6C-42,-6 -70,-12 -70,-18C-70,-25 -42,-31 0,-31Z';
  const pan = 'M-50,-3C-36,20 -14,32 -9,48V90L-15,88V48C-30,34 -62,20 -84,-18C-74,-9 -62,-5 -50,-3ZM22,1C16,22 5,34 3,48V93L15,96V48C28,36 44,22 56,-5C46,-1 34,0 22,1Z';
  const cs = [[-58, -72], [-30, -100], [4, -74], [36, -104], [62, -74]].map(([x, y]) => coin(x, y, 15)), back = [[-24, -40], [22, -42]].map(([x, y]) => coin(x, y, 14));
  const drop = 'M2,100C12,112 14,120 2,121C-10,120 -8,112 2,100Z';
  return `<g>${plates(P(rim, I.cream), P(inn, I.soot) + S(rim))}${back.map(c => plates(...c)).join('')}${plates(P(cone, I.yellow) + P(pan, I.red), S(cone) + S('M-50,-2C-34,22 -12,34 -9,50V88M22,1C16,22 5,34 3,50V92M56,-4C44,22 30,34 15,48', 3.5) + P(cut(-74, -4, -44, 24, 3, 4) + cut(70, 0, 40, 26, 3.4, -4) + cut(66, 8, 44, 28, 2.6, -4) + cut(9, 56, 9, 88, 2.4), I.soot))}${cs.map(c => plates(...c)).join('')}${plates(P(drop, I.yellow), S(drop, 4))}${P(cut(-58, -100, -58, -118, 2.4) + cut(4, -100, 4, -120, 2.4) + cut(62, -100, 62, -118, 2.4), I.soot)}</g>`;
}
// Scatter-gather: a paper lantern. Its ribs leave one point, spread out, and meet again at another.
function lantern() {
  const T = -64, B = 58, x = [-78, -46, -15, 15, 46, 78], arc = k => `C${k * 1.18},${T + 22} ${k * 1.18},${B - 22}`;
  const e = k => k * .34;
  const seg = i => `M${n(e(x[i]))},${T}C${n(x[i] * 1.2)},${T + 24} ${n(x[i] * 1.2)},${B - 24} ${n(e(x[i]))},${B}L${n(e(x[i + 1]))},${B}C${n(x[i + 1] * 1.2)},${B - 24} ${n(x[i + 1] * 1.2)},${T + 24} ${n(e(x[i + 1]))},${T}Z`;
  const cap = `M-32,${T - 14}H32L28,${T + 3}H-28ZM-28,${B - 3}H28L32,${B + 12}H-32Z`, tas = `M-7,${B + 24}H7L12,${B + 60}L5,${B + 55}L0,${B + 62}L-5,${B + 55}L-12,${B + 60}Z`;
  const glow = [...Array(14)].map((_, i) => { const a = (i + .5) / 14 * 6.283, r = i % 2 ? 1 : .92; const s = Math.sin(a), c = -Math.cos(a); return Math.abs(s) < .3 ? '' : cut(s * 88, c * 82 - 3, s * 116 * r, c * 104 * r - 3, 3); }).join('');
  return `<g>${plates([0, 1, 2, 3, 4].map(i => P(seg(i), i % 2 ? I.yellow : I.red)).join('') + P(tas, I.red), [0, 1, 2, 3, 4].map(i => S(seg(i), 4.5)).join('') + P(cap, I.soot) + S(`M0,${T - 14}V${T - 26}C-14,${T - 30} -12,${T - 48} 0,${T - 48}C12,${T - 48} 14,${T - 30} 0,${T - 26}M0,${B + 12}V${B + 24}`, 5) + S(tas, 4) + S(`M-7,${B + 26}H7`, 5) + P(glow, I.soot) + P(cut(-66, -20, -64, 20, 3, 4) + cut(66, -22, 66, 18, 4, -3) + cut(58, -10, 58, 30, 3, -3) + cut(-30, -30, -31, 14, 2.4, 3), I.soot) + P(cut(-6, -40, -6, 30, 3), I.cream))}</g>`;
}
// Merchant fraud: a shopfront with nothing behind it but a prop.
function shop() {
  const wall = 'M-88,-46H58V82H-88Z', par = 'M-92,-72C-60,-72 -58,-96 -15,-96C28,-96 30,-72 62,-72V-48H-92Z';
  const xs = [0, 1, 2, 3, 4, 5].map(i => -98 + i * 27.8), aw = i => `M${n(xs[i] + 6)},-46H${n(xs[i] + 30)}L${n(xs[i] + 27.8)},-10C${n(xs[i] + 27.8)},8 ${n(xs[i])},8 ${n(xs[i])},-10Z`;
  const door = 'M-6,14H40V82H-6Z', win = 'M-74,14H-20V54H-74Z', prop = 'M58,-40L68,-44L112,82H100Z', brace = 'M58,28L84,22L88,32L58,40Z';
  return `<g>${plates(P(prop, I.kraft) + P(brace, I.kraft), S(prop, 4.5) + S(brace, 4.5) + P(cut(74, -14, 98, 56, 2), I.soot))}${plates(P(wall, I.yellow) + P(par, I.red) + P(win, I.cream) + P(door, I.red),
    S(wall) + S(par) + P(cut(-62, 20, -46, 48, 2.4) + cut(-54, 20, -34, 50, 2.4), I.soot) + S(win, 4.5) + S('M-47,14V54', 3.5) + S(door, 4.5) + P('M30,46A4,4 0 1 1 29.9,46Z', I.soot) + S('M4,24H30V40H4Z', 3) + P(cut(-74, 64, -26, 64, 2.4) + cut(-68, 72, -34, 72, 2.2) + cut(-46, -84, 16, -84, 3.6, -2) + cut(-58, -62, 28, -62, 5), I.soot))}${plates(xs.map((_, i) => P(aw(i), i % 2 ? I.cream : I.red)).join(''), xs.map((_, i) => S(aw(i), 4.5) + P(cut(xs[i] + 8, -38, xs[i] + 6, -10, 1.8), I.soot)).join(''))}${P(cut(-108, 88, 120, 88, 5), I.soot)}</g>`;
}
// Synthetic identity: a chain of paper people cut from one sheet.
function dolls() {
  const d = 'M0,-74C14,-74 22,-63 21,-51C20,-42 15,-36 9,-33L10,-25C22,-24 28,-18 33,-10L41,2V18L30,16L20,4L21,30L32,74H8L0,40L-8,74H-32L-21,30L-20,4L-30,16L-41,18V2L-33,-10C-28,-18 -22,-24 -10,-25L-9,-33C-15,-36 -20,-42 -21,-51C-22,-63 -14,-74 0,-74Z';
  const one = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${plates(P(d, c), S(d, 5) + S('M0,-24V36', 2.6) + P(cut(12, -66, 15, -46, 2.6, -2) + cut(15, 6, 17, 30, 2.6) + cut(20, 40, 25, 68, 2.4), I.soot))}</g>`;
  const sc = 'M-92,86L78,86', blade = '';
  return `<g>${one(-80, 0, I.yellow)}${one(80, 0, I.yellow)}${one(0, 0, I.red)}<path d="M-118,88H118" stroke="${I.soot}" stroke-width="4" stroke-dasharray="11 9" fill="none"/>${P(cut(-108, -92, -72, -92, 3) + cut(72, -92, 108, -92, 3) + cut(-26, -94, 26, -94, 3.6), I.soot)}</g>`;
}
export const emblem = { A1: key, A3: ant, A4: funnel, A6: shop, A5: lantern, A2: dolls };
