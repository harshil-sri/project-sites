// Labels, matchstick figures, trays and the logo, built from the shared match and emblems.
import fs from 'node:fs';
import { INK as I, cut, match, flame, plates, smoke } from './art.mjs';
import { emblem, rays } from './emblems.mjs';
export const lab = JSON.parse(fs.readFileSync(new URL('../data/runs.json', import.meta.url)));
const n = v => Math.round(v * 10) / 10;
export const inr = a => a < 10 ? '₹' + a.toFixed(2) : '₹' + Math.round(a).toLocaleString('en-IN');

export const LABELS = {
  A1: { name: ['Account', 'takeover'], w: [3.834, 4.137], field: I.yellow, sun: I.red, ring: I.cream, ink: I.soot, no: 1 },
  A3: { name: ['Card', 'testing'], w: [2.176, 3.23], field: I.red, sun: I.yellow, ring: I.cream, ink: I.cream, no: 2 },
  A4: { name: ['Fan-in'], w: [2.936], field: I.soot, sun: I.red, ring: I.cream, ink: I.yellow, no: 3 },
  A6: { name: ['Merchant', 'fraud'], w: [4.481, 2.663], field: I.red, sun: I.soot, ring: I.cream, ink: I.cream, no: 4 },
  A5: { name: ['Scatter-', 'gather'], w: [3.577, 3.102], field: I.soot, sun: I.yellow, ring: I.cream, ink: I.cream, no: 5, sealed: 1 },
  A2: { name: ['Synthetic', 'identity'], w: [4.47, 3.672], field: I.yellow, sun: I.soot, ring: I.cream, ink: I.soot, no: 6, sealed: 1 },
};
const teeth = (x0, y0, x1, y1, k) => { const dx = (x1 - x0) / k, dy = (y1 - y0) / k, L = Math.hypot(dx, dy), nx = -dy / L * 7, ny = dx / L * 7; let d = ''; for (let i = 0; i < k; i++) d += `M${n(x0 + dx * i)},${n(y0 + dy * i)}L${n(x0 + dx * (i + .5) + nx)},${n(y0 + dy * (i + .5) + ny)}L${n(x0 + dx * (i + 1))},${n(y0 + dy * (i + 1))}Z`; return d; };
export function label(id, cls = '') {
  const L = LABELS[id], pay = lab.recipes_run_42.find(r => r.id === id).payments.length, two = L.name.length === 2;
  const size = L.w.map(w => Math.min(two ? 58 : 76, 224 / w)), y2 = 364, y1 = two ? y2 - size[1] * .80 - 3 : 356;
  const wave = k => { let d = `M-190,${k}`; for (let x = -190; x < 190; x += 20) d += `q5,-8 10,0t10,0`; return d; };
  return `<svg class="label ${cls}" viewBox="0 0 300 412" role="img" aria-label="Matchbox label: ${L.name.join(' ').replace('- ', '-').toLowerCase()}">
<path d="M3,4L297,2L298,409L2,410Z" fill="${I.cream}"/>
<g class="cp"><path d="M12,12H288V400H12Z" fill="${L.field}"/><path d="${teeth(10, 10, 290, 10, 18)}${teeth(290, 10, 290, 402, 25)}${teeth(290, 402, 10, 402, 18)}${teeth(10, 402, 10, 10, 25)}" fill="${I.cream}"/></g>
<path d="M27,27H273V385H27Z" fill="none" stroke="${L.field === I.soot ? I.cream : I.soot}" stroke-width="3"/>
<g transform="translate(150 163) scale(.93)"><circle r="116" fill="${I.soot}"/><g class="cp"><circle r="110" fill="${L.ring}"/><path d="${rays(110, 18, 0)}" fill="${L.sun}" opacity="${L.sun === I.soot ? 1 : 1}"/></g><circle r="110" fill="none" stroke="${I.soot}" stroke-width="4"/><circle r="84" fill="${I.cream}"/><circle r="84" fill="none" stroke="${I.soot}" stroke-width="3"/><g transform="scale(.8)">${emblem[id]()}</g></g>
<text class="ln" x="150" y="${n(y1)}" font-size="${n(size[0])}" text-anchor="middle" fill="${L.ink}">${L.name[0]}</text>${two ? `<text class="ln" x="150" y="${y2}" font-size="${n(size[1])}" text-anchor="middle" fill="${L.ink}">${L.name[1]}</text>` : ''}
<text class="lt no" x="38" y="47" font-size="14.5" fill="${L.ink}">No. ${L.no}</text><text class="lt no" x="262" y="47" font-size="14.5" text-anchor="end" fill="${L.ink}">${pay} payments</text>
${L.sealed ? `<g class="seal long" transform="translate(150 200) rotate(-24)"><path d="M-190,-27H190V27H-190Z" fill="${I.cream}"/><path d="${wave(-17)}${wave(17)}" fill="none" stroke="${I.red}" stroke-width="2"/><path d="M-190,-27H190M-190,27H190" stroke="${I.soot}" stroke-width="3.5"/><text class="lt" x="0" y="8" font-size="24" text-anchor="middle" fill="${I.soot}" letter-spacing="3">Held out of training</text></g><g class="seal short" transform="translate(150 178) rotate(-24)"><path d="M-190,-40H190V40H-190Z" fill="${I.cream}"/><path d="${wave(-29)}${wave(29)}" fill="none" stroke="${I.red}" stroke-width="3"/><path d="M-190,-40H190M-190,40H190" stroke="${I.soot}" stroke-width="4.5"/><text class="lt" x="0" y="17" font-size="54" text-anchor="middle" fill="${I.soot}">Held out</text></g>` : ''}
</svg>`;
}

// ---- matchstick figures -------------------------------------------------
const stk = (len, fraud) => { // head at the origin, stick along +y
  const h = 'M0,-24C13,-24 20,-13 19,1C18,15 12,21 10,28L-10,28C-12,21 -18,15 -19,1C-20,-13 -13,-24 0,-24Z';
  return `<path d="M-10,27H10V${n(len)}L-10,${n(len - 3)}Z" fill="${fraud ? I.cream : '#a58e6d'}"/><path d="M4,27H10V${n(len)}H4Z" fill="${fraud ? I.kraft : '#7d6a50'}"/><path d="${cut(-4, 46, -5, len * .55, 1.5)}${cut(-1, len * .5, 0, len - 14, 1.4)}" fill="${I.soot}"/><path d="${h}" fill="${fraud ? I.red : '#6f5c47'}"/><path d="${cut(-10, -8, -8, 11, 2.6, 2)}" fill="${I.cream}"/><path d="${cut(12, -10, 10, 14, 2, 2)}" fill="${I.soot}"/>`;
};
const icon = { // drawn in a 52 box, centred
  account: `<circle r="24" fill="${I.cream}"/><circle cy="-6" r="7.5" fill="${I.soot}"/><path d="M-14,14C-13,2 13,2 14,14Z" fill="${I.soot}"/>`,
  target: `<circle r="24" fill="${I.yellow}"/><circle cy="-6" r="7.5" fill="${I.soot}"/><path d="M-14,14C-13,2 13,2 14,14Z" fill="${I.soot}"/>`,
  merchant: `<path d="M-22,-22H22V22H-22Z" fill="${I.cream}"/><path d="M-15,-13H15L18,-2C18,4 9,4 9,-2C9,4 0,4 0,-2C0,4 -9,4 -9,-2C-9,4 -18,4 -18,-2ZM-13,5H13V15H-13Z" fill="${I.soot}"/>`,
  external: `<path d="M-26,-26H26V26H-26Z" fill="${I.soot}" stroke="${I.cream}" stroke-width="3"/><path d="M0,-18L17,-8V-5H-17V-8ZM-13,-2H-8V10H-13ZM-2.5,-2H2.5V10H-2.5ZM8,-2H13V10H8ZM-17,13H17V17H-17Z" fill="${I.cream}"/>`,
  new_account: `<circle r="23" fill="${I.soot}" stroke="${I.cream}" stroke-width="3" stroke-dasharray="7 5"/><path d="M-9,0H9M0,-9V9" stroke="${I.cream}" stroke-width="4"/>`,
};
const col = (k, y0, y1, i) => k === 1 ? (y0 + y1) / 2 : y0 + (y1 - y0) * i / (k - 1);
// Node positions, wide (860 by 470) and tall (390 by 400). Keys follow the order the payments first name an account.
const G = {
  A1: { ids: ['n7', 'n8', 'n9', 'n10', 'n11', 'n6'], kind: ['target', 'account', 'merchant', 'merchant', 'merchant', 'external'], text: ['Victim', 'Second account', 'Shop', 'Shop', 'Shop', 'Outside bank'],
    wide: [[250, 235], [540, 235], [60, 85], [60, 235], [60, 385], [800, 235]], tall: [[195, 145], [195, 268], [60, 45], [195, 30], [330, 45], [195, 378]], tp: { tall: ['l', 'l', 'n', 'n', 'n', 'l'] }, gap: { 0: -17, 4: 17 } },
  A3: { ids: ['n16', 'n17', 'n18', 'n19'], kind: ['target', 'merchant', 'merchant', 'merchant'], text: ['One account', 'Shop', 'Shop', 'Shop'],
    wide: [[200, 235], [640, 70], [700, 235], [640, 400]], tall: [[195, 330], [58, 75], [195, 50], [332, 75]], tp: { tall: ['b', 'n', 'n', 'n'] } },
  A4: { ids: ['n20', 'n21', 'n22', 'n23', 'n24', 'n25', 'n6'], kind: ['account', 'target', 'account', 'account', 'account', 'account', 'external'], text: ['Second account', 'Collector', '', '', '', '', 'Outside bank'],
    wide: [[585, 235], [320, 235], [70, 55], [50, 175], [50, 295], [70, 415], [810, 235]], tall: [[195, 275], [195, 150], [45, 45], [145, 30], [245, 30], [345, 45], [195, 378]], tp: { tall: ['l', 'l', '', '', '', '', 'l'] }, gap: { 0: -18, 5: -18 }, lt: { wide: .42, tall: [.5, .52, .22, .22, .52, .5, .4] } },
  A6: { ids: ['n26', 'n27', 'n28', 'n29', 'n30'], kind: ['account', 'target', 'account', 'account', 'account'], text: ['', 'Receiving account', '', '', ''],
    wide: [[90, 60], [650, 235], [50, 175], [50, 295], [90, 410]], tall: [[45, 70], [195, 320], [145, 45], [245, 45], [345, 70]], lt: { tall: [.5, .2, .2, .5] } },
  A5: { ids: ['n91', 'n92', 'n93', 'n94', 'n95', 'n96'], kind: ['target', 'account', 'target', 'account', 'account', 'account'], text: ['Sender', '', 'Final account', '', '', ''],
    wide: [[70, 235], [430, 45], [790, 235], [430, 172], [430, 298], [430, 425]], tall: [[195, 30], [45, 200], [195, 365], [145, 200], [245, 200], [345, 200]], tp: { tall: ['r', '', 'r', '', '', ''] }, lt: { tall: [.5, .5, .78, .22, .78, .22, .5, .5] } },
  A2: { ids: ['n79', 'n80', 'n81', 'n82', 'n83', 'n84', 'n85', 'n86', 'n87', 'n88', 'n89'], kind: Array(11).fill('new_account'), text: Array(11).fill(''),
    wide: [[90, 70], [350, 45], [500, 90], [740, 150], [120, 235], [380, 215], [560, 330], [70, 400], [310, 380], [420, 440], [660, 440]], tall: [[50, 40], [160, 75], [235, 45], [340, 110], [60, 160], [190, 175], [270, 230], [45, 265], [150, 290], [220, 365], [345, 340]] },
};
// Payments 85 to 82 share an end with 81 to 82, exactly as in the data.
export function figure(id, view) {
  const g = G[id], rec = lab.recipes_run_42.find(r => r.id === id), pos = g[view], tall = view === 'tall', W = tall ? 390 : 860, H = tall ? 408 : 470, s = tall ? .44 : .62, R = tall ? .74 : 1, at = k => pos[g.ids.indexOf(k)];
  let sticks = '', sums = '', fires = '';
  rec.payments.forEach(([a, b, amt, fraud], i) => {
    const A = at(a), B = at(b), dx = A[0] - B[0], dy = A[1] - B[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, o = (g.gap?.[i] || 0) * (tall ? .62 : 1), px = -uy * o, py = ux * o;
    const r = 27 * R, hx = B[0] + ux * (r + 26 * s) + px, hy = B[1] + uy * (r + 26 * s) + py, len = (L - 2 * r - 30 * s) / s, ang = Math.atan2(uy, ux) * 180 / Math.PI - 90;
    sticks += `<g class="stk${fraud ? '' : ' plain'}" transform="translate(${n(hx)} ${n(hy)}) rotate(${n(ang)}) scale(${s})">${stk(len, fraud)}</g>`;
    if (id === 'A1' && fraud) fires += `<g transform="translate(${n(hx)} ${n(hy)}) scale(${n(s * 90) / 100})"><g class="fl"><use href="#flame"/></g></g>`;
    const q = g.lt?.[view], t = (Array.isArray(q) ? q[i] : q) ?? .5, mx = A[0] + (B[0] - A[0]) * t + px, my = A[1] + (B[1] - A[1]) * t + py, vertical = Math.abs(uy) > .75, off = (tall ? 14 : 19), sg = o ? Math.sign(o) : 1;
    let tx, ty, an;
    if (vertical) { tx = mx + (o ? Math.sign(px) || 1 : (mx < W / 2 - 4 ? -1 : 1)) * (id === 'A1' && fraud ? 30 : off); ty = my + 5; an = tx < mx ? 'end' : 'start'; }
    else if (tall) { const sd = mx < W / 2 ? -1 : 1; tx = mx + sd * 15; ty = my + 4; an = sd < 0 ? 'end' : 'start'; if (id === 'A2') { const dn = dx * dy > 0; tx = mx + (dn ? 5 : -5); ty = my - 9; an = dn ? 'start' : 'end'; } }
    else { const up = o ? Math.sign(py) : -1; const nx = -uy, ny = ux, f = Math.sign(ny * up) || 1; tx = mx + nx * f * off; ty = my + ny * f * off + (up > 0 ? 10 : 0); an = Math.abs(uy) < .2 ? 'middle' : ((nx * f) > 0 ? 'start' : 'end'); }
    sums += `<text class="amt" x="${n(tx)}" y="${n(ty)}" text-anchor="${an}">${inr(amt)}</text>`;
  });
  const nodes = pos.map(([x, y], i) => { const p = g.tp?.[view]?.[i] || 'b', t = g.text[i], q = p === 'l' ? [-34 * R, 5, 'end'] : p === 'r' ? [34 * R, 5, 'start'] : p === 'n' ? null : [0, (tall ? 36 : 46), 'middle']; return `<g class="node" transform="translate(${x} ${y})"><g transform="scale(${R})">${icon[g.kind[i]]}</g>${t && q ? `<text class="who" x="${n(q[0])}" y="${q[1]}" text-anchor="${q[2]}">${t}</text>` : ''}</g>`; }).join('');
  return `<svg class="fig ${view}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${sticks}${fires}<g class="nodes">${nodes}</g><g class="sums">${sums}</g></svg>`;
}
// ---- score sticks --------------------------------------------------------
export function gauge(score, caught, note) {
  const x = 6 + score * 488;
  return `<li class="gauge${caught ? ' hit' : ''}"><span class="gn">${note}</span><svg viewBox="-4 -34 520 62" class="gs" data-score="${score}" aria-hidden="true"><path d="M6,-8H494V8H6Z" fill="${I.cream}"/><path d="M6,2H494V8H6Z" fill="${I.kraft}"/><path class="char" d="M6,-8H494V8H6Z" fill="#49382d" transform="translate(6 0) scale(${n(score * 1000) / 1000} 1) translate(-6 0)"/><path d="M494,-14C508,-14 514,-7 514,0C514,7 508,14 494,14C490,10 484,9 480,8V-8C484,-9 490,-10 494,-14Z" fill="${I.red}"/><path d="M250,-20V20" stroke="${I.yellow}" stroke-width="4"/><g class="tip" transform="translate(${n(x)} 0)"><path d="M0,8C-12,8 -15,-4 -9,-13C-7,-8 -4,-8 -4,-12C-2,-20 2,-24 1,-32C12,-22 16,-12 12,-3C10,5 6,8 0,8Z" fill="${I.ember}"/><path d="M1,7C-6,7 -8,0 -4,-6C0,-9 2,-13 2,-18C9,-10 10,4 1,7Z" fill="${I.yellow}"/></g></svg><span class="gv">${score.toFixed(2)}<b>${caught ? 'Caught' : 'Missed'}</b></span></li>`;
}
// ---- trays ---------------------------------------------------------------
export const ORDER = ['A1', 'A3', 'A4', 'A6', 'A5', 'A2'];
export const SHORT = { A1: 'Account takeover', A3: 'Card testing', A4: 'Fan-in', A6: 'Merchant fraud', A5: 'Scatter-gather', A2: 'Synthetic identity' };
export function tray(run, cond) {
  const c = lab.caught_out_of_2[run][cond], end = { ...c.last_check, ...c.held_out }, first = c.first_detector;
  const say = ORDER.map(a => `${SHORT[a].toLowerCase()} ${end[a]} of 2`).join(', ');
  return `<div class="tray ${cond}" role="img" aria-label="${cond === 'control' ? 'Not retrained' : 'Retrained'}, attacks caught in run ${run}: ${say}"><div class="well">${ORDER.map(a => { const char = cond === 'retrained' && a in first && first[a] > end[a];
    return `<div class="pair${a === 'A5' || a === 'A2' ? ' held' : ''}" data-type="${a}">${[0, 1].map(i => { const lit = i >= 2 - end[a], was = a in first ? (i >= 2 - first[a]) : false, st = lit ? 'lit' : char ? 'burnt' : 'dud'; return `<svg class="mt ${st}" viewBox="-62 -186 134 366" data-first="${was ? 1 : 0}" data-end="${st}"><use class="u-dud" href="#m-dud"/><g class="u-lit"><use class="fl" href="#flame"/><use href="#m-lit"/></g>${char ? '<g class="u-burnt"><use href="#m-burnt"/><use href="#smoke"/></g>' : ''}</svg>`; }).join('')}</div>`; }).join('')}<div class="band"><span>Held out</span></div></div><p class="rim"><i class="heat"></i>${cond === 'control' ? 'Not retrained <span>the control</span>' : 'Retrained <span>twice</span>'}</p></div>`;
}
export const sprite = `<svg class="defs" width="0" height="0" aria-hidden="true"><defs><g id="flame">${flame()}</g><g id="m-dud">${match(178, 'fresh')}</g><g id="m-lit">${match(178, 'lit')}</g><g id="m-burnt">${match(178, 'burnt')}</g><g id="smoke">${smoke.replace(/class="smoke" /g, "")}</g><g id="big-fresh">${match(330, 'fresh')}</g><g id="big-lit">${match(330, 'lit')}</g><g id="big-dud">${match(330, 'dud')}</g><g id="big-burnt">${match(330, 'burnt')}</g></defs></svg>`;

// ---- hero medallion ------------------------------------------------------
export function medallion() {
  const k = 30, rx = 262, ry = 292; let sc = '';
  for (let i = 0; i < k; i++) { const a = i / k * 6.2832, b = (i + 1) / k * 6.2832, p = t => [Math.sin(t) * rx, -Math.cos(t) * ry]; const A = p(a), B = p(b); sc += (i ? '' : `M${n(A[0])},${n(A[1])}`) + `A31,31 0 0 1 ${n(B[0])},${n(B[1])}`; }
  const M = (x, y, r, inner) => `<g class="hm" transform="translate(${x} ${y}) rotate(${r})">${inner}</g>`;
  const rib = 'M-250,150C-150,196 150,196 250,150L250,214C150,262 -150,262 -250,214Z';
  return `<svg class="medal" viewBox="-300 -330 600 660" role="img" aria-label="Three matches. The first is alight, the second never lit, the third is burnt out. They stand for run 42, where retraining helped, run 7, where it made no difference, and run 123, where it did harm.">
<path d="${sc}Z" fill="${I.soot}"/><g class="cp"><path d="${sc}Z" fill="${I.cream}" transform="scale(.985)"/></g><ellipse rx="256" ry="286" fill="${I.soot}"/><ellipse rx="243" ry="273" fill="none" stroke="${I.yellow}" stroke-width="4"/>
<clipPath id="ov"><ellipse rx="237" ry="267"/></clipPath><g clip-path="url(#ov)"><g transform="translate(-128 -78)"><path class="sun" d="${rays(620, 26, 0)}" fill="#7d160b"/><circle r="150" fill="#a31a0c"/><circle r="112" fill="${I.red}"/></g>
${M(-128, -62, -9, `<g class="hf"><use href="#flame"/></g><use href="#big-lit"/>`)}${M(0, -84, 0, '<use href="#big-dud"/>')}${M(112, -62, 5, `${smoke}<use href="#big-burnt"/>`)}</g>
<g><path d="M-250,150L-286,128L-272,168L-292,196L-222,204ZM250,150L286,128L272,168L292,196L222,204Z" fill="${I.kraft}" stroke="${I.soot}" stroke-width="5" stroke-linejoin="round"/>${plates(`<path d="${rib}" fill="${I.cream}"/>`, `<path d="${rib}" fill="none" stroke="${I.soot}" stroke-width="5" stroke-linejoin="round"/>`)}
<path id="rb" d="M-250,205C-150,250 150,250 250,205" fill="none"/><text class="rt" font-size="35" fill="${I.soot}"><textPath href="#rb" startOffset="18%" text-anchor="middle">helped</textPath></text><text class="rt" font-size="35" fill="${I.soot}"><textPath href="#rb" startOffset="50%" text-anchor="middle">no difference</textPath></text><text class="rt" font-size="35" fill="${I.soot}"><textPath href="#rb" startOffset="82.5%" text-anchor="middle">did harm</textPath></text></g></svg>`;
}
// ---- logo ----------------------------------------------------------------
// Three matches in a triangle, each head where the next stick starts.
export function mark(head = I.red, wood = I.cream) {
  const A = [32, 23], B = [9.5, 57], D = [54.5, 57];
  const line = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return `<path d="M${n(p[0] + u[0] * 11)},${n(p[1] + u[1] * 11)}L${n(q[0])},${n(q[1])}" stroke="${wood}" stroke-width="7.5" fill="none"/>`; };
  return `${line(B, A)}${line(A, D)}${line(D, B)}<g class="lf"><path d="M32,31C21.500,31 17.500,23 20,15.500C21.500,11.500 24.500,10 25,5.500C27.500,7.500 28.500,9.500 28.700,11.500C31.500,8.500 32.500,4 30.500,0C40,4 45.500,12.500 44.500,20C43.500,27 39,31 32,31Z" fill="${I.yellow}"/><path d="M32,28.500C26.500,28.500 25,23.500 26.700,19.500C28,17 30,16 30.500,12.500C35.500,15.500 38.500,19 37.700,23.500C37,27 35,28.500 32,28.500Z" fill="${I.ember}"/></g><circle cx="${B[0]}" cy="${B[1] - 1}" r="7.8" fill="${head}"/><circle cx="${D[0]}" cy="${D[1] - 1}" r="7.8" fill="${head}"/>`;
}
