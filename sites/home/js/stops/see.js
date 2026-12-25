/* See. 見 takes itself apart on the monitor: an eye on two legs. It stands there, looks at the pointer, and walks a few steps
 * each time the visitor goes on to the next idea. face.js draws it. */
import { $ } from '../lib.js';
import { createBeats } from '../beats.js';
import { frame, toScreen } from '../view.js';

export default async function see(room, { s, el, spots }) {
  const { stage, size, still, face } = room, [base] = await Promise.all([stage.load(`media/${size.tall ? s.tall : s.still}.webp`), face.rig()]);
  spots.replay = 'monitor'; const words = createBeats(el, s.rests, { still, names: $('.names', el) }); let V, now; const resize = () => { V = now = frame(s.view); }; resize();
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const [a, , c] = spots.screen, m = toScreen(now, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]); face.look((e.clientX - m[0]) / (size.W * .32), (e.clientY - m[1]) / (size.H * .4)); }, { passive: true });
  return { resize, act(a) { if (a === 'replay') face.walk.to > .02 ? face.blink() : face.again(); },
    plate: () => ({ base, view: V }), seen(v) { now = v; },
    beat(q, inn) { words(q); if (inn === 1) face.walk.to = q / s.rests[1] * 1.5; }, away() { face.still(); face.walk.to = face.walk.u = 0; } };
}
