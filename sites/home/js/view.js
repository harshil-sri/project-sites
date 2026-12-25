/* view.js: where the picture sits in the window. Everything (picture, light, ink, hit areas, labels) uses this one mapping.
 *
 * A framing says which part of the picture must be seen, in 0..1 of the picture:
 *   wide: { y:[top,bottom], ay, gap }   the band that must fit between the top of the window and the list of stops.
 *         If the window is wider than the picture allows, the picture grows and crops the band (ay: 0 keeps the top,
 *         1 the bottom), unless gap is set: then the picture keeps its size, sits right, and its left edge falls into black
 *         (a number instead of true: how narrow it may get, as a part of the window; .84 if not said).
 *         foot: pixels kept black at the bottom, for a row of names.
 *   tall: { x, ay, end }                phones have their own, upright pictures. They cover the screen above the list;
 *         x is the column kept in the middle, ay as above, and below `end` the picture falls into black for the words.
 *   tall: { x:[left,right], y, end }    or: exactly this width of the picture, with row y at the top. For leaning in.
 *   tall: { fit, end }                 or: the whole width, nothing cut off at the sides, moved up a little if the words need room
 *         below row `fit`. Such a picture must not drift (sway 0).
 * SLACK is how far the picture may drift with the pointer; it is always wider than the drift, so no edge can show. */
import { clamp, mix } from './lib.js';
export const SLACK = 12, DRIFT = 7;
export const size = { W: 1, H: 1, P: 1, strip: 64, tall: false, ratio: 1.6 };
export function measure() {
  size.W = document.documentElement.clientWidth; size.H = innerHeight; size.tall = size.W < 760 || size.W / size.H < .95; size.ratio = size.tall ? .5625 : 1.6;
  size.strip = document.querySelector('.stops').offsetHeight; size.P = size.H - size.strip;
}
export function frame(f) {
  const { W, P, tall, ratio: RATIO } = size;
  if (tall) { const t = f.tall, end = t.end ?? 1; if (Array.isArray(t.x)) { const S = Math.max(W / (t.x[1] - t.x[0]), P / (end - t.y) * RATIO); return { S, x: -clamp((t.x[0] + t.x[1]) / 2 * S - W / 2, 0, S - W), y: -t.y * S / RATIO, left: 0, end }; }
    if (t.fit) { const h = W / RATIO; return { S: W, x: 0, y: -clamp(t.fit * h + 150 - P, 0, .035 * h), left: 0, end }; }
    const S = Math.max(W + 2 * SLACK, P * RATIO), h = S / RATIO; return { S, x: -clamp((t.x ?? .5) * S - W / 2, SLACK, S - W - SLACK), y: -(h - P) * (t.ay ?? .5), left: 0, end }; }
  const w = f.wide, [a, b] = w.y, room = P - (w.foot || 0), need = room / (b - a) * RATIO, full = W + 2 * SLACK, fit = Math.max(need, W * (w.gap === true ? .84 : w.gap || 1)), S = w.gap && fit < W - 40 ? fit : Math.max(need, full), h = S / RATIO, seen = room / h, top = a + ((b - a) - seen) * (w.ay ?? .5);
  let x = S < W - 40 ? W + SLACK - S : -clamp((w.x ?? .5) * S - W / 2, SLACK, S - W - SLACK);
  return { S, x, y: -Math.max(top * h, SLACK), left: Math.max(0, x), end: 1, foot: w.foot || 0 };
}
export const between = (A, B, k) => { const S = A.S * (B.S / A.S) ** k, t = Math.abs(B.S - A.S) < 1 ? k : (S - A.S) / (B.S - A.S); return { S, x: mix(A.x, B.x, t), y: mix(A.y, B.y, t), left: mix(A.left, B.left, t), end: mix(A.end, B.end, k), foot: mix(A.foot || 0, B.foot || 0, k) }; };
export const zoom = (v, z, cx = .5, cy = .5) => { const px = v.x + cx * v.S, py = v.y + cy * v.S / size.ratio; return { ...v, S: v.S * z, x: px - cx * v.S * z, y: py - cy * v.S * z / size.ratio }; };
export const toScreen = (v, [u, w]) => [v.x + u * v.S, v.y + w * v.S / size.ratio], toPicture = (v, x, y) => [(x - v.x) / v.S, (y - v.y) / v.S * size.ratio];
