/* light.js: one or two areas of a picture lit, the rest in shadow. Areas are corner points in 0..1 of the picture.
 * Give { mask, lift } to a plate. show(area) crosses over from the area that was lit before. */
import { gsap } from './lib.js';
import { size } from './view.js';
export function createLight(stage, invalidate, { gain = .3, dim = .8 } = {}) {
  const W = 1200, H = Math.round(W / size.ratio), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const tex = stage.texture(null, false), lift = { a: 0, b: 0, gain, dim }, slot = [null, null]; let at = 0, on = null;
  const paint = () => { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; slot.forEach((q, i) => { if (!q) return; g.fillStyle = i ? '#0f0' : '#f00'; g.filter = 'blur(1.2px)'; g.beginPath(); q.forEach(([x, y]) => g.lineTo(x * W, y * H)); g.fill(); g.filter = 'none'; }); tex.set(c); };
  return { tex, lift, show(area, time = .22) { if (area === on) return; on = area; const o = { overwrite: false, onUpdate: invalidate }; gsap.killTweensOf(lift); if (!area) { gsap.to(lift, { a: 0, b: 0, duration: time, ...o }); return; } at = 1 - at; slot[at] = area; paint(); const [k, j] = at ? ['b', 'a'] : ['a', 'b']; lift[k] = 0; gsap.to(lift, { [k]: 1, duration: time, ...o }); gsap.to(lift, { [j]: 0, duration: time, ...o }); invalidate(); } };
}
