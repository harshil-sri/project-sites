/* Read. One short stop. From across the room the board shows the drawn version; leaning in, it becomes his real one.
 * Pointing at the board does the same at once. */
import { $, gsap, smooth, part } from '../lib.js';
import { frame, toScreen, zoom } from '../view.js';

export default async function read(room, { s, el, spots }) {
  const { stage, size, invalidate, still } = room, name = size.tall ? s.tall : s.still, [base, real] = await Promise.all([stage.load(`media/${name}.webp`), stage.load(`media/${name}-real.webp`)]);
  let V, shape = ''; const resize = () => { V = frame(s.view); }; resize(); spots.skip = ['monitor', 'board'];
  const b = spots.board, corners = [b.A[0], b.F[1], b.H[2], b.B[3]], cx = corners.reduce((t, c) => t + c[0], 0) / 4, cy = corners.reduce((t, c) => t + c[1], 0) / 4, wall = $('.board', el), END = s.rests[1], hover = { k: 0 };
  const over = on => gsap.to(hover, { k: on ? 1 : 0, duration: still ? .01 : .35, overwrite: true, onUpdate: invalidate });
  wall.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over(true); }); wall.addEventListener('pointerleave', () => over(false)); wall.addEventListener('click', () => room.go('read', 1));
  /* in with the scroll, and back to the drawn board before the camera leaves */
  const near = q => q <= END ? smooth(part(q, END * .3, END * .9)) : 1 - smooth(part(q, END + .08, s.len));
  return {
    resize, away() { gsap.killTweensOf(hover); hover.k = 0; },
    plate(q) { const n = near(q), k = Math.max(n, hover.k); el.style.setProperty('--real', k.toFixed(3)); return { base, video: k > 0 ? real : null, k: { video: k }, view: still ? V : zoom(V, 1 + .07 * n, cx, cy) }; },
    seen(v) { const p = corners.map(c => toScreen(v, c).map(n => n.toFixed(1) + 'px').join(' ')).join(','); if (p !== shape) wall.style.clipPath = `polygon(${shape = p})`; }
  };
}
