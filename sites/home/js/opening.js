/* opening.js: about four seconds, one shot.
 *
 *   0.0  black. Then only the window: the edge of a plate, the ball, the curtain.
 *   0.9  the lamp clicks on. It stutters once, like a bulb does, and the desk is there. Hold.
 *   1.5  the monitor wakes: a dim backlight first, then blue, then its light reaches the desk.
 *   1.8  見 is written, seven strokes, each at the speed of a hand. The camera leans in while it happens.
 *   2.75 the camera falls back until the whole room is in the frame, and the shelf light runs along the shelf.
 *   3.6  his name, in the same direction as the light. Then the small words. Then it is yours.
 *
 * One GSAP timeline drives plain numbers. Skip is the end of the same timeline.
 * To hold it at any instant while testing: open with ?hold, then __opening.tl.time(2.4). */
import { gsap, $ } from './lib.js';

export function opening({ room, el, set, glass, seen, drawSeen, frame, between, zoom }) {
  const [dark, lamp, screen] = set, { walk, invalidate, size } = room, root = document.documentElement, skip = $('.skip');
  const s = { light: 0, r: 0, g: 0, b: 0, core: 0, spill: 0, shelf: 0, edge: .22, lean: 0, back: 0 };
  let end, drawn = -1; const done = new Promise(r => { end = r; });
  const wide = () => size.tall ? [1.16, .56, .52] : [1.36, .50, .42], near = () => size.tall ? [1.5, .62, .53] : [1.62, .565, .405];
  const plate = (view, T) => { const [a, x, y] = wide(), [b, u, v] = near(), start = zoom(view, a, x, y), close = zoom(view, b, u, v), cam = between(between(start, close, s.lean), view, s.back);
    cam.left = view.left * s.back; cam.end = size.tall ? 1 - (1 - view.end) * s.back : 1;
    return { base: dark, lamp, screen, shelf: T.base, view: cam, glass, light: s.light, doors: false, k: { lamp: 1, warm: [s.r, s.g, s.b], core: s.core, spill: s.spill, shelf: s.shelf, edge: s.edge } }; };

  const tl = gsap.timeline({ paused: true, onUpdate: () => { const k = seen.w + seen.frame * 10; if (k !== drawn) { drawn = k; drawSeen(); } invalidate(); } });
  tl.to(s, { light: 1, duration: .75, ease: 'power1.in' }, .15)
    /* the lamp */
    .set(s, { r: .95, g: .7, b: .42 }, .92).set(s, { r: .16, g: .07, b: .02 }, .97).set(s, { r: .3, g: .16, b: .06 }, 1.02).set(s, { r: 1.2, g: 1.02, b: .8 }, 1.06)
    .to(s, { r: 1, duration: .5, ease: 'power2.out' }, 1.07).to(s, { g: 1, duration: .4, ease: 'power2.out' }, 1.07).to(s, { b: 1, duration: .65, ease: 'power2.out' }, 1.07)
    /* the monitor */
    .set(s, { core: .22 }, 1.5).set(s, { core: .1 }, 1.58).to(s, { core: 1, duration: .16, ease: 'power2.out' }, 1.64).to(s, { spill: 1, duration: .3, ease: 'power1.out' }, 1.68)
    /* the camera: leans in slowly, then falls back */
    .to(s, { lean: 1, duration: 2.75, ease: 'sine.inOut' }, .2).to(s, { back: 1, duration: 1.25, ease: 'power3.inOut' }, 2.74)
    /* the shelf */
    .set(s, { shelf: 1, edge: 0 }, 3.12).to(s, { edge: 1.4, duration: .95, ease: 'sine.inOut' }, 3.12);
  /* seven strokes: long ones take longer, a breath between them, and the last sweep is the slowest */
  [[1.82, .11], [1.97, .17], [2.17, .08], [2.28, .08], [2.39, .10], [2.53, .15], [2.72, .27]].forEach(([at, d], i) => tl.fromTo(seen, { w: i }, { w: i + 1, duration: d, ease: i === 6 ? 'power1.inOut' : 'power1.out', immediateRender: false }, at));
  tl.fromTo(seen, { frame: 0 }, { frame: 1, duration: .22, ease: 'power3.out' }, 3.02);
  /* the words */
  const name = el.querySelectorAll('h1 span'), small = el.querySelectorAll('.words > :not(h1)'), list = document.querySelectorAll('.stops > *');
  tl.fromTo(name, { '--lit': 0 }, { '--lit': 1, duration: .55, ease: 'power1.inOut', stagger: .13 }, 3.55).fromTo(small, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .4, ease: 'power2.out', stagger: .08 }, 4.0).fromTo(list, { opacity: 0 }, { opacity: 1, duration: .4 }, 4.1).fromTo(skip, { opacity: 1 }, { opacity: 0, duration: .25, immediateRender: false }, 3.7);
  tl.progress(1, true).progress(0, true);

  gsap.set(skip, { opacity: 1 });

  /* any key, click or scroll ends it; that same input must not also open a door or start walking */
  let over = false, quiet = 0; const kinds = ['pointerdown', 'click', 'keydown', 'wheel', 'touchmove'], started = performance.now(); walk.hold(true); root.classList.add('playing');
  const on = e => { if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'F5', 'F11', 'F12'].includes(e.key) || e.ctrlKey || e.metaKey) return; if (e.cancelable) e.preventDefault(); e.stopPropagation(); quiet = performance.now(); if (!over && quiet - started > 250) hurry(); };
  let rushed = false; const hurry = () => { if (rushed) return; rushed = true; tl.eventCallback('onComplete', null); tl.pause(); gsap.to(tl, { time: tl.duration(), duration: .3, ease: 'power1.inOut', onComplete: finish }); };
  for (const k of kinds) addEventListener(k, on, { capture: true, passive: false });
  const release = () => { if (quiet && performance.now() - quiet < 300) return setTimeout(release, 100); for (const k of kinds) removeEventListener(k, on, { capture: true }); walk.hold(false); root.classList.remove('playing', 'over'); };
  function finish() { if (over) return; over = true; root.classList.add('over'); tl.pause(); tl.progress(1); gsap.set([...name, ...small, ...list, skip], { clearProps: 'all' }); release(); end(); }
  tl.eventCallback('onComplete', finish); window.__opening = { tl, s, finish };
  /* everything heavy happens once in the dark, so no frame is late when it matters */
  for (const [w, f] of [[.5, 0], [6.5, .5], [7, 1], [0, 0]]) { seen.w = w; seen.frame = f; drawSeen(); }
  root.classList.remove('opening'); const go = () => { if (!new URLSearchParams(location.search).has('hold')) requestAnimationFrame(() => requestAnimationFrame(() => { if (!over) tl.play(); })); };
  document.hidden ? document.addEventListener('visibilitychange', go, { once: true }) : go(); skip?.focus?.({ preventScroll: true });
  return { plate, done };
}
