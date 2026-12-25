/* film.js: one camera move between two stops, held at any point by the scroll.
 * One seek at a time; a frame counts only once the browser has really shown it. Between two frames the picture is
 * carried along by the motion of known points on the desk, so a slow scroll glides instead of stepping. */
import { json, affine, IDENT, clamp, mix, square, project, inverse } from './lib.js';

export function createFilm(stage, name, { fps, src, n }) {
  const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto';
  let track, tex, busy = false, want = 0, timer; const F = { shown: -1, ready: false, n: 0, onframe() {} };
  const done = i => { if (!busy) return; busy = false; clearTimeout(timer); tex.set(v); F.shown = i; F.onframe(); if (want !== i) go(); };
  const go = () => { if (busy || want === F.shown) return; busy = true; const w = want, late = () => { timer = setTimeout(() => done(w), 160); };
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((_, m) => done(clamp(Math.round(m.mediaTime * fps - .01), 0, F.n - 1)));
    v.addEventListener('seeked', v.requestVideoFrameCallback ? late : () => done(w), { once: true }); v.currentTime = (w + .5) / fps; };
  F.seek = i => { if (!F.ready) return; want = clamp(Math.round(i), 0, F.n - 1); go(); };
  /* src and n: a clip that is no camera move and has no points to follow
   * bytes first (may run during the opening), decoding later */
  let bytes; F.fetch = () => bytes ??= Promise.all([src ? { n } : json(`data/spots/leg-${name}.json`), fetch(src || `media/leg-${name}.mp4`).then(r => { if (!r.ok) throw new Error('film ' + r.status); return r.blob(); })]);
  F.load = async () => {
    const [t, b] = await F.fetch();
    track = t; F.n = t.n; tex = F.tex = stage.texture(null, false); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('film cannot be decoded')); v.src = URL.createObjectURL(b); v.load(); }); F.ready = true;
  };
  const quad = (k, f) => { const i = Math.min(F.n - 2, Math.floor(f)), a = track[k][i], b = track[k][i + 1]; return a.map((p, j) => [mix(p[0], b[j][0], f - i), mix(p[1], b[j][1], f - i)]); };
  const all = f => ['screen', 'page', 'phone'].flatMap(k => quad(k, f));
  /* matrix that finds, for a point of the picture at time f, its place in frame i */
  F.carry = (f, i) => src ? IDENT : affine(all(f), all(i)); F.quad = quad;
  return F;
}
/* a curved page as its four corners plus how far each point lies from the flat sheet between them */
export const bend = P => { const m = inverse(square(P.quad)); return P.grid.map(([x, y]) => project(m, x, y)); };
