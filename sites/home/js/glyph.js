/* glyph.js: brush characters. Shape from Yuji Boku, stroke paths and order from KanjiVG, all in a 109-unit square. */
import { json, clamp, memo } from './lib.js';
const NS = 'http://www.w3.org/2000/svg';
export const brush = memo(() => json('data/brush.json'));
/* 28 points along a stroke, and its length */
export const samples = (d, n = 28) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); const l = e.getTotalLength(); return { l, p: Array.from({ length: n }, (_, i) => { const q = e.getPointAtLength(l * i / (n - 1)); return [q.x, q.y]; }) }; };
/* The brush shape is one outline. To write it stroke by stroke it is cut up. For each stroke the brush width is measured
 * along its line; where another stroke joins, the width from before and after the join is used. That
 * gives a clean band per stroke. What no band covers (serifs, corners) goes to the band it touches, or to the last of
 * several, so a half-written character never shows bits of strokes still to come. */
const N = 262, K = N / 131, sheet = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const usual = a => [...a].sort((x, y) => x - y)[Math.floor(a.length * .4)] || 2;
function pieces(body, t) {
  const c = sheet(N), g = c.getContext('2d', { willReadFrequently: true }), fresh = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.setTransform(K, 0, 0, K, 11 * K, 11 * K); }, alpha = () => { const d = g.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (let o = 0; o < m.length; o++) m[o] = d[o * 4 + 3] > 120; return m; };
  fresh(); g.fill(body); const ink = alpha(), n = t.length, inside = (x, y) => ink[Math.round((y + 11) * K) * N + Math.round((x + 11) * K)];
  const normals = p => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; });
  const reach = (x, y, u, v, max) => { let r = 0; while (r < max && inside(x + u * (r + .5), y + v * (r + .5))) r += .5; return r; };
  const own = t.map(({ p: line }) => {
    /* the stroke data and the brush font do not sit on each other exactly: slide the line sideways into the middle of its stroke, smoothly */
    const m = normals(line), O = Array.from({ length: 33 }, (_, i) => (i - 16) / 2), cost = line.map((q, i) => O.map(o => { const x = q[0] + m[i][0] * o, y = q[1] + m[i][1] * o; return .06 * Math.abs(o) + (inside(x, y) ? .5 * Math.min(6, Math.abs(reach(x, y, m[i][0], m[i][1], 9) - reach(x, y, -m[i][0], -m[i][1], 9))) : 4); }));
    const back = []; for (let i = 1; i < line.length; i++) { back[i] = []; cost[i] = cost[i].map((c, j) => { let best = 1e9, from = 0; for (let l = Math.max(0, j - 2); l <= Math.min(32, j + 2); l++) { const v = cost[i - 1][l] + Math.abs(l - j) * .8; if (v < best) { best = v; from = l; } } back[i][j] = from; return c + best; }); }
    let j = cost.at(-1).indexOf(Math.min(...cost.at(-1))); const off = []; for (let i = line.length - 1; i >= 0; i--) { off[i] = O[j]; j = back[i]?.[j]; }
    const p = line.map((q, i) => { const o = (off[Math.max(0, i - 1)] + off[i] * 2 + off[Math.min(line.length - 1, i + 1)]) / 4; return [q[0] + m[i][0] * o, q[1] + m[i][1] * o]; }), nor = normals(p);
    /* half the brush, read only where nothing joins; across a join it runs on from one side to the other */
    const raw = p.map((q, i) => { const a = reach(q[0], q[1], nor[i][0], nor[i][1], 11), b = reach(q[0], q[1], -nor[i][0], -nor[i][1], 11); return [a, b]; }), u = usual(raw.map(r => Math.min(...r)).filter(Boolean)), free = raw.map(r => Math.max(...r) <= u * 1.12 + .3 && Math.max(...r) > 0);
    const calm = raw.map((r, i) => [-3, -2, -1, 0, 1, 2, 3].every(d => free[i + d] ?? free[i]));
    const even = raw.map((r, i) => { if (calm[i]) return Math.max(...r) + .7; let l = i, h = i; while (l >= 0 && !calm[l]) l--; while (h < raw.length && !calm[h]) h++; const w = j => (raw[j][0] + raw[j][1]) / 2; return l < 0 ? h < raw.length ? w(h) : u : h >= raw.length ? w(l) : w(l) + (w(h) - w(l)) * (i - l) / (h - l); }), L = even, R = even;
    fresh(); for (let i = 1; i < p.length; i++) { const e = (j, w, sign) => [p[j][0] + nor[j][0] * w[j] * sign, p[j][1] + nor[j][1] * w[j] * sign]; g.beginPath(); [e(i - 1, L, 1), e(i, L, 1), e(i, R, -1), e(i - 1, R, -1)].forEach((q, j) => j ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.lineWidth = .3; g.fill(); g.stroke(); }
    return alpha().map((v, o) => v && ink[o] ? 1 : 0);
  });
  /* the rest, blob by blob */
  const seen = new Uint8Array(N * N); own.forEach(m => m.forEach((v, o) => { if (v) seen[o] = 1; }));
  for (let o = 0; o < N * N; o++) if (ink[o] && !seen[o]) { const blob = [o]; seen[o] = 1; let last = -1; for (let i = 0; i < blob.length; i++) for (const e of [blob[i] - 1, blob[i] + 1, blob[i] - N, blob[i] + N]) { if (!ink[e]) continue; if (!seen[e]) { seen[e] = 1; blob.push(e); } else for (let s = n - 1; s > last; s--) if (own[s][e] === 1) { last = s; break; } }
    const m = own[last < 0 ? n - 1 : last]; for (const b of blob) m[b] = 2; }
  /* a little overlap hides the cuts, and a margin outside the shape keeps its soft edge */
  const grown = own.map(m => { let a = m; for (let i = 0; i < 3; i++) { const q = a.slice(); for (let o = N; o < N * N - N; o++) if (!a[o] && (!i || !ink[o]) && (a[o - 1] || a[o + 1] || a[o - N] || a[o + N])) q[o] = 1; a = q; } return a; });
  return grown.map(m => { const q = new ImageData(N, N); for (let o = 0; o < N * N; o++) if (m[o]) q.data[o * 4 + 3] = 255; const e = sheet(N); e.getContext('2d').putImageData(q, 0, 0); return e; });
}
/* where it matters most (`parts` in brush.json) the cuts are drawn by hand: one rough area per stroke, which may cover earlier strokes but never later ones; 0 leaves a stroke to the automatic cut */
const byHand = p => { const c = sheet(N * 3), g = c.getContext('2d'); g.setTransform(K * 3, 0, 0, K * 3, 33 * K, 33 * K); g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); return c; };
export function prepare(ch) { const m = ch.m.match(/-?[\d.]+/g).map(Number), body = new Path2D(); body.addPath(new Path2D(ch.d), new DOMMatrix(m)); const t = ch.strokes.map(d => samples(d)); let cut; return { ...ch, body, paths: ch.strokes.map(d => new Path2D(d)), t, get cut() { if (cut) return cut; const auto = ch.parts?.every(Boolean) ? [] : pieces(body, ch.strokes.map(d => samples(d, 64))); return cut = ch.parts ? ch.parts.map((p, i) => p ? byHand(p) : auto[i]) : auto; } }; }
/* draw the first `w` strokes (fractions allowed) of a prepared character into ctx, `s` px wide at x, y */
const pen = sheet(1), one = sheet(1);
export function write(ctx, G, w, x, y, s, color) {
  if (w <= 0) return; const k = s / 109, o = 11 * k, z = Math.ceil(131 * k), n = G.paths.length, g = pen.getContext('2d'); if (pen.width !== z) pen.width = pen.height = one.width = one.height = z;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, z, z);
  if (w < n) { for (let i = 0; i < Math.floor(w); i++) g.drawImage(G.cut[i], 0, 0, z, z);
    const i = Math.floor(w), f = w - i; if (f > 0) { const h = one.getContext('2d'), l = G.t[i].l; h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-over'; h.clearRect(0, 0, z, z); h.setTransform(k, 0, 0, k, o, o); h.lineCap = h.lineJoin = 'round'; h.lineWidth = 22; h.setLineDash([l * f + .01, l * 3]); h.stroke(G.paths[i]); h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'destination-in'; h.drawImage(G.cut[i], 0, 0, z, z); g.drawImage(one, 0, 0); }
    g.globalCompositeOperation = 'source-in'; }
  g.setTransform(k, 0, 0, k, o, o); g.fillStyle = color; g.fill(G.body); ctx.drawImage(pen, x - o, y - o);
}
