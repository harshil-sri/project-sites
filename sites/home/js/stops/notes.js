/* Every day, first half: the wall of numbered notes. Scrolling lights them in order. Then everything but the notes goes dark, the wall
 * turns until its rows lie on the rows of the real wall, and the real room comes up around them: a match cut.
 * It is one quick step: the clip of him studying plays by itself, and the way back is the same move in reverse. */
import { $, $$, part, smooth, mix, clamp, square, project, inverse } from '../lib.js';
import { createFilm } from '../film.js';
import { sheet } from '../stage.js';
import { frame, toPicture, toScreen, SLACK } from '../view.js';

const LIGHT = [.05, .56], CUT = [.5, .96], BACK = [1.04, 1.4], FRAMES = 96;
/* centres of the notes 1, 10, 100, 91 in the 3D pictures, and of the same four places in the clip (0..1 of days.mp4, whose rows start at 52, 62, 72, 82) */
const WALL = { wide: [[.37, .15], [.74, .164], [.738, .765], [.378, .776]], tall: [[.049, .0985], [.916, .091], [.919, .578], [.062, .582]] };
const REAL = { rows: [5, 8], at: [[.2188, .067], [.434, .19], [.433, .433], [.2174, .377]] };
const times = (a, b) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]));

export default async function notes(room, { s, el, spots }) {
  const { stage, size, still, invalidate, walk } = room, tall = size.tall, moving = !still && !tall, N = square(tall ? WALL.tall : WALL.wide), base = await stage.load(`media/${tall ? s.tall : s.still}.webp`);
  spots.skip = ['notes', 'tracker'];
  /* the lamp of the notes: a small picture of the wall, one patch a note */
  const W = 480, H = Math.round(W / size.ratio), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const mask = stage.texture(null, false), lift = { a: 0, b: 0, gain: .35, dim: .6, stick: true };
  const patch = [...Array(100).keys()].map(i => { const x = i % 10, y = Math.floor(i / 10), e = .5; return [[x - e, y - e], [x + e, y - e], [x + e, y + e], [x - e, y + e]].map(([u, v]) => project(N, u / 9, v / 9)); }); let drawn = -1;
  const light = n => { n = Math.round(n * 4) / 4; if (n === drawn) return; drawn = n; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#f00'; patch.forEach((q, i) => { const k = clamp((n - i) / 3); if (!k) return; g.globalAlpha = k; g.beginPath(); q.forEach(([x, y]) => g.lineTo(x * W, y * H)); g.fill(); }); g.globalAlpha = 1; mask.set(c); };

  /* the real room, laid over the window in picture coordinates, and the four places on its wall */
  const real = sheet(2, 2), shape = tall ? [0, 1.25, 0, .3] : [0, 0, 0, 0]; let V, corners, four;
  const inClip = ([x, y]) => tall ? [(x * 1920 - 300) / 864, y] : [x, y];
  const resize = () => { V = frame(s.view); const w = Math.max(size.W + 2 * SLACK, tall ? 0 : (size.P + 2 * SLACK) * 16 / 9), h = tall ? w * 1.25 : w * 9 / 16, x = (size.W - w) / 2, y = -SLACK, at = ([u, v]) => toPicture(V, x + u * w, y + v * h);
    corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(at); const R = square(REAL.at.map(p => at(inClip(p)))), [a, b] = REAL.rows, row = r => (r - a) / (b - a); four = [[0, row(0)], [1, row(0)], [1, row(9)], [0, row(9)]].map(([u, v]) => project(R, u, v));
    const m = square(corners); real.shape((u, v) => project(m, u, v)); }; resize();
  /* from a point of the turned wall back to the picture */
  const start = tall ? WALL.tall : WALL.wide, turn = e => { const o = start.map((p, i) => [mix(p[0], four[i][0], e), mix(p[1], four[i][1], e)]); return times(N, inverse(square(o))); };

  let photo, near, at = 0; const film = moving ? Object.assign(createFilm(stage, 'days', { fps: 24, src: 'media/days.mp4', n: FRAMES }), { onframe: invalidate }) : null;
  const need = () => near ??= stage.load(`media/${tall ? 'p-' : ''}days.webp`).then(t => { photo = t; invalidate(); return film?.load(); }).catch(e => { near = null; console.warn('The real room:', e.message); });
  const words = $$('.words', el), title = words[0], other = words[1]; const say = (e, k) => { e.style.opacity = k.toFixed(3); e.style.visibility = k ? 'visible' : 'hidden'; e.inert = k < .5; };
  return {
    resize, near() { need(); }, ready(b) { return b ? Promise.race([need(), new Promise(r => setTimeout(r, 2500))]) : null; },
    plate(q) {
      let t = q < BACK[0] ? part(q, ...CUT) : 1 - part(q, ...BACK); if (!photo) t = 0; if (still) t = t < .5 ? 0 : 1;
      const back = q > BACK[1], a = back ? 1 - smooth(part(q, BACK[1], s.len - .02)) : smooth(part(q, .02, .14)), e = smooth(part(t, .16, .8)), k = still ? t : smooth(part(t, .66, 1)), P = { base, view: V, sway: tall ? 0 : 1 - t, bare: t > 0, doors: q ? false : undefined };
      if (a > 0) { light(q >= LIGHT[1] ? 103 : part(q, ...LIGHT) * 103); P.mask = mask; lift.a = a; lift.dim = mix(.62, 1, smooth(part(t, 0, .28))); P.lift = lift; }
      if (e > 0) P.still = turn(e);
      if (k > 0) { let tex = photo; if (film?.ready) { film.seek(at); if (film.shown >= 0 && q > CUT[0]) tex = film.tex; } P.on = [{ ...real, tex, mode: 'glow', alpha: k, shape, grade: 1.1 }]; }
      return P; },
    beat(q, inn) { const a = inn < 1 ? q < 1 ? 1 : 0 : 1 - part(q, .46, .58), b = inn < 1 ? 0 : part(q, .84, .95) * (1 - part(q, BACK[0] - .02, BACK[0] + .1)); say(title, a); say(other, inn === 1 ? Math.max(b, .004) : b); },         // .004: painted while nothing moves, so its first real frame is not late
    /* the clip runs once while the visitor looks at the real wall, and starts again on the next visit */
    tick(_, dt) { const r = walk.resting(); if (!film?.ready || at >= FRAMES - 1 || r?.stop !== s || r.beat !== 1 || document.hidden) return false; at = Math.min(FRAMES - 1, at + Math.min(dt, 100) * .024); return true; },
    away() { at = 0; }
  };
}
