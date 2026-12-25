/* pad.js: writing with a brush. Knows nothing about the room: it gets points on a flat page and paints a flat page.
 * The page is W x H; the big square is 109 units wide, the unit of the stroke data. Paper is white here, because the
 * stage multiplies this picture onto the lit paper of the notebook. */
import { gsap, clamp, mix } from './lib.js';
import { prepare, write } from './glyph.js';
export const W = 1024, H = 1140;                 // the page itself is taller; the square is stretched a little so that it looks square from the chair
const BOX = { x: 178, y: 78, s: 768 }, CELL = { y: 918, s: 128, gap: 16, n: 5 }, K = BOX.s / 109, INK = '#17110d', RED = '#c8432b';

export function createPad(data, { change, say, picked }) {
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [page, g] = make(W, H), [wet, f] = make(BOX.s, BOX.s), [own, o] = make(BOX.s, BOX.s), all = data.chars.map(prepare), kept = [], cellX = i => BOX.x + BOX.s - (CELL.n * CELL.s + (CELL.n - 1) * CELL.gap) + i * (CELL.s + CELL.gap) - 32;
  let ch, at = 0, pts = null, tries = 0, rad = 0, turn = 0, tip = null; const S = { w: 0, wet: 1, x: 0, guide: 1, keep: 1 };
  f.fillStyle = INK;

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); if (!ch) return;
    /* a practice square, ruled like the ones on the left page */
    g.strokeStyle = '#b9ab98'; g.lineWidth = 3; g.strokeRect(BOX.x, BOX.y, BOX.s, BOX.s); g.lineWidth = 2; g.setLineDash([9, 13]); g.beginPath(); g.moveTo(BOX.x + BOX.s / 2, BOX.y); g.lineTo(BOX.x + BOX.s / 2, BOX.y + BOX.s); g.moveTo(BOX.x, BOX.y + BOX.s / 2); g.lineTo(BOX.x + BOX.s, BOX.y + BOX.s / 2); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#cfc4b4'; for (let i = 0; i < CELL.n; i++) { g.strokeRect(cellX(i), CELL.y, CELL.s, CELL.s); const k = kept[i]; if (k) { const last = i === kept.length - 1, e = last ? S.keep : 1; g.globalAlpha = e; g.drawImage(k, cellX(i) + 6, CELL.y + 6, CELL.s - 12, CELL.s - 12); g.globalAlpha = 1; } }
    /* the model, in the teacher's red */
    if (S.guide > 0) { g.save(); g.globalAlpha = .2 * S.guide; g.fillStyle = RED; g.translate(BOX.x, BOX.y); g.scale(K, K); g.fill(ch.body); g.restore(); }
    write(g, ch, S.w, BOX.x, BOX.y, BOX.s, INK);
    if (S.guide > 0 && at < ch.paths.length) { g.save(); g.translate(BOX.x, BOX.y); g.scale(K, K); g.globalAlpha = .85 * S.guide; g.strokeStyle = RED; g.lineWidth = 1.5; g.lineCap = 'round'; g.setLineDash([.1, 4.2]); g.stroke(ch.paths[at]); g.setLineDash([]); const [x, y] = ch.t[at].p[0]; g.globalAlpha = S.guide; g.fillStyle = RED; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '400 6.4px Dela, sans-serif'; g.textAlign = 'center'; g.fillText(at + 1, x, y + 2.3); g.restore(); }
    if (S.wet > 0) { g.globalAlpha = S.wet; g.drawImage(wet, BOX.x + S.x, BOX.y); g.globalAlpha = 1; }
    if (tip && !pts) { g.globalAlpha = .72; g.fillStyle = INK; g.beginPath(); g.ellipse(tip[0], tip[1], 25, 19, -.6, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
  const paint = () => { draw(); change(); }, wipe = () => f.clearRect(0, 0, BOX.s, BOX.s), tween = (v, d, more = {}) => gsap.to(S, { ...v, duration: d, onUpdate: paint, ...more });
  const reset = () => { turn++; gsap.killTweensOf(S); at = 0; tries = 0; Object.assign(S, { w: 0, wet: 1, x: 0, guide: 1, keep: 1 }); wipe(); o.clearRect(0, 0, BOX.s, BOX.s); paint(); };
  const choose = c => { ch = all.find(x => x.c === c) || all[0]; reset(); picked(ch); };
  /* the brush writes it once by itself */
  const demo = async () => { reset(); const me = turn; S.guide = 0; paint(); await new Promise(r => setTimeout(r, 250)); for (let i = 0; i < ch.paths.length; i++) { if (me !== turn) return; const d = .2 + ch.t[i].l * .0052; tween({ w: i + 1 }, d, { ease: 'power1.inOut' }); await new Promise(r => setTimeout(r, d * 1000 + 90)); } await new Promise(r => setTimeout(r, 900)); if (me !== turn) return; await tween({ w: 0, guide: 1 }, .01); if (me === turn) reset(); };

  /* my line: a brush that thins when it is quick, with a dry edge */
  const unit = ([x, y]) => [(x * W - BOX.x) / K, (y * H - BOX.y) / K];
  const dab = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), v = d / Math.max(1, b[2] - a[2]), to = clamp(5.1 - v * 9, 1.9, 5.1), n = Math.max(1, Math.ceil(d / .5));
    for (let i = 1; i <= n; i++) { rad += (to - rad) * .09; const x = mix(a[0], b[0], i / n), y = mix(a[1], b[1], i / n); f.beginPath(); f.ellipse(x * K, y * K, rad * K, rad * K * .8, -.6, 0, 7); f.fill(); if (rad < 3.1) for (let j = 0; j < 2; j++) { f.beginPath(); f.arc((x + (Math.random() - .5) * rad * 2.5) * K, (y + (Math.random() - .5) * rad * 2.5) * K, .28 * K, 0, 7); f.fill(); } } };
  const judge = P => { const t = ch.t[at], L = P.reduce((s, q, i) => i ? s + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0, 0); if (L < Math.min(4, t.l * .3)) return null;
    const R = []; let acc = 0, j = 0; for (let i = 0; i < 28; i++) { const want = L * i / 27; while (j < P.length - 2 && acc + Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]) < want) { acc += Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]); j++; } const s = Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]) || 1, k = clamp((want - acc) / s); R.push([mix(P[j][0], P[j + 1][0], k), mix(P[j][1], P[j + 1][1], k)]); }
    const off = Q => Q.reduce((s, q, i) => s + Math.hypot(q[0] - t.p[i][0], q[1] - t.p[i][1]), 0) / 28, a = off(R), b = off([...R].reverse()), ease = 1 + Math.min(tries, 3) * .18; return a < 15.5 * ease && a <= b + 1.5 && Math.hypot(R[0][0] - t.p[0][0], R[0][1] - t.p[0][1]) < 23 * ease; };

  return {
    page, choose, demo, clear: reset, chars: all, get ch() { return ch; }, get writing() { return !!pts; },
    get start() { const p = ch.t[Math.min(at, ch.t.length - 1)].p[0]; return [(p[0] * K + BOX.x) / W, (p[1] * K + BOX.y) / H]; },
    stroke: i => ch.t[i].p.map(p => [(p[0] * K + BOX.x) / W, (p[1] * K + BOX.y) / H]),
    /* a finger writes only if it lands by the dot; anywhere else it scrolls, so nobody gets stuck on the page */
    byDot(p) { const u = unit(p), t = ch.t[at >= ch.t.length ? 0 : at].p[0]; return Math.hypot(u[0] - t[0], u[1] - t[1]) < 25; },
    hover(p) { tip = p && [p[0] * W, p[1] * H]; paint(); },
    down(p, time) { if (at >= ch.paths.length) reset(); turn++; gsap.killTweensOf(S); Object.assign(S, { w: at, wet: 1, x: 0, guide: 1, keep: 1 }); wipe(); rad = 2.2; const u = unit(p); pts = [[...u, time]]; dab(pts[0], [u[0] + .1, u[1], time + 30]); paint(); },
    move(p, time) { if (!pts) return; const q = [...unit(p), time], l = pts[pts.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) < .35) return; dab(l, q); pts.push(q); paint(); },
    cancel() { pts = null; wipe(); paint(); },
    up() { if (!pts) return; const P = pts; pts = null; const ok = P.length < 2 ? null : judge(P); if (ok === null) { wipe(); return paint(); }
      if (ok) { o.drawImage(wet, 0, 0); at++; tries = 0; tween({ w: at }, .24, { ease: 'none' }); tween({ wet: 0 }, .3, { delay: .16, onComplete: () => { if (!pts) { wipe(); S.wet = 1; paint(); } } });
        if (at === ch.paths.length) { const [c, k] = make(CELL.s * 2, CELL.s * 2); k.imageSmoothingQuality = 'high'; k.drawImage(own, 0, 0, CELL.s * 2, CELL.s * 2); if (kept.length === CELL.n) kept.shift(); kept.push(c); S.keep = 0; tween({ guide: 0 }, .3); tween({ keep: 1 }, .7, { delay: .35 }); say('done', ch); } else say('good', ch); }
      else { tries++; say('no', ch); gsap.fromTo(S, { x: -46 }, { x: 0, duration: .34, ease: 'elastic.out(2,.2)', onUpdate: paint }); tween({ wet: 0 }, .3, { delay: .2, onComplete: () => { if (!pts) { wipe(); S.wet = 1; paint(); } } }); } }
  };
}
