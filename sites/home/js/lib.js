/* lib.js: small shared tools. */
export const { gsap } = window;
export const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const part = (p, a, b) => clamp((p - a) / (b - a)), smooth = k => k * k * (3 - 2 * k);
export const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
export const memo = fn => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, fn(k)); return m.get(k); }; };

/* least-squares affine that carries points P onto points Q: returns [a,b,c,d,e,f], x' = ax + by + c, y' = dx + ey + f */
export function affine(P, Q) {
  let xx = 0, xy = 0, yy = 0, x1 = 0, y1 = 0, n = P.length, r = [[0, 0, 0], [0, 0, 0]];
  P.forEach(([x, y], i) => { xx += x * x; xy += x * y; yy += y * y; x1 += x; y1 += y; for (const k of [0, 1]) { r[k][0] += x * Q[i][k]; r[k][1] += y * Q[i][k]; r[k][2] += Q[i][k]; } });
  const A = [xx, xy, x1, xy, yy, y1, x1, y1, n], det = m => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]), D = det(A);
  return r.flatMap(v => [0, 1, 2].map(c => { const m = [...A]; for (let i = 0; i < 3; i++) m[i * 3 + c] = v[i]; return det(m) / D; }));
}
export const IDENT = [1, 0, 0, 0, 1, 0];
export const apply = (m, [x, y]) => [m[0] * x + m[1] * y + m[2], m[3] * x + m[4] * y + m[5]];

/* homography from the unit square (top left, top right, bottom right, bottom left) to a quad, and back */
export function square(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, a = x1 - x2, b = x3 - x2, c = y1 - y2, d = y3 - y2, D = a * d - b * c, g = (sx * d - b * sy) / D, h = (a * sy - sx * c) / D;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
export const project = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
export const inverse = m => { const [a, b, c, d, e, f, g, h, i] = m; return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d]; };
