/* beats.js: words that take turns inside one stop. Each item belongs to one rest of the stop and is gone before the next one comes.
 * They slide a little against the way the camera goes, like things nearer to you do. */
import { $$, part, smooth } from './lib.js';
export function createBeats(el, rests, { still, slide = 54, names }) {
  const items = $$('.beat', el).map(e => ({ e, n: +e.dataset.n, k: -1, x: 0 })), marks = names ? $$('a', names) : []; let now = -1;
  return q => { let best = 0; rests.forEach((r, i) => { if (Math.abs(r - q) < Math.abs(rests[best] - q)) best = i; });
    for (const o of items) { const r = rests[o.n], d = q - r, near = rests[o.n + Math.sign(d)], gap = near === undefined ? .6 : Math.abs(near - r), p = d ? Math.abs(d) / gap : 0, k = 1 - smooth(part(p, .1, .42)), x = still ? 0 : -Math.sign(d) * smooth(part(p, 0, .5)) * slide; if (k === o.k && x === o.x) continue;
      if (k !== o.k) { o.e.style.opacity = k.toFixed(3); o.e.style.visibility = k ? 'visible' : 'hidden'; o.e.inert = k < .5; } o.e.style.transform = x ? `translateX(${x.toFixed(1)}px)` : ''; o.k = k; o.x = x; }
    if (best !== now) { now = best; marks.forEach(a => +a.dataset.beat === best ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); } return best; };
}
