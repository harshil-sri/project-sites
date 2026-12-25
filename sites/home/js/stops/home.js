/* Home. The whole room, his name, the lamp. The light states share one camera, so any mix of them is a true picture. */
import { gsap, part, $ } from '../lib.js';
import { frame, between, zoom, toScreen } from '../view.js';
import { OBJECTS, TAGS } from '../stops.js';
import { opening } from '../opening.js';

export default async function home(room, { s, el, spots }) {
  const { stage, invalidate, still, size, tell } = room, pic = n => stage.load(`media/${n}.webp`), up = size.tall ? 'p-' : '';
  const L = { r: 0, g: 0, b: 0 }, T = { base: null };             // L: how much of the lamp is missing, per colour
  const glass = [Math.min(spots.screen[0][0], spots.screen[3][0]), Math.min(spots.screen[0][1], spots.screen[1][1]), Math.max(spots.screen[1][0], spots.screen[2][0]), Math.max(spots.screen[2][1], spots.screen[3][1])];

  const { seen, draw: drawSeen, full } = room.face;
  const base = pic(size.tall ? s.tall : s.still), lights = room.play ? Promise.all([pic(up + 'home-dark'), pic(up + 'home-lamp'), pic(up + 'home-screen-lamp')]) : null; T.base = await base;
  let view = frame(s.view), open = null, off = null, lampOn = true;

  /* the lamp: red goes last when it dies and comes first when it wakes, like a real bulb */
  async function lamp(v = !lampOn) { lampOn = v; tell(v); off ??= pic(up + 'home-screen-shelf'); T.off = await off; gsap.killTweensOf(L); const t = lampOn ? 0 : 1, o = { onUpdate: invalidate, ease: 'power2.out' };
    if (still) return gsap.to(L, { r: t, g: t, b: t, duration: .2, ...o });
    if (lampOn) { gsap.set(L, { r: .1, g: .28, b: .45 }); gsap.set(L, { r: .85, g: .92, b: .97, delay: .05 }); gsap.to(L, { r: 0, duration: .1, delay: .1, ...o }); gsap.to(L, { g: 0, duration: .22, delay: .1, ...o }); gsap.to(L, { b: 0, duration: .42, delay: .1, ...o }); }
    else { gsap.to(L, { b: 1, duration: .07, ...o }); gsap.to(L, { g: 1, duration: .16, ...o }); gsap.to(L, { r: 1, duration: .38, ...o }); } }
  setTimeout(() => { off ??= pic(up + 'home-screen-shelf'); off.then(t => { T.off = t; }).catch(() => {}); }, room.play ? 6500 : 900);

  /* labels that say what the things open. They follow the picture; the keyboard has the objects themselves */
  const tags = TAGS.map(t => ({ ...t, o: spots.objects.find(o => o.name === t.on), p: size.tall ? t.tall : t.at })).filter(t => t.o && t.p).map(t => { const d = OBJECTS[t.on], [id, beat] = t.to ?? [d.to, d.beat ?? 0], a = document.createElement('a'); a.href = '#' + id; a.dataset.beat = beat; a.textContent = t.say; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); if (t.less) a.className = 'less';
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') room.objects.light(t.on); }); a.addEventListener('pointerleave', () => room.objects.hide()); $('.tags', el).append(a); return { a, w: 0, u: t.o.box[0] + (t.o.box[2] - t.o.box[0]) * t.p[0], v: t.o.box[1] + (t.o.box[3] - t.o.box[1]) * t.p[1] }; });

  return {
    seen(w) { for (const t of tags) { t.w ||= t.a.offsetWidth; const [x, y] = toScreen(w, [t.u, t.v]), l = Math.max(8, Math.min(size.W - t.w - 8, x - t.w / 2)); t.a.style.transform = `translate(${l.toFixed(1)}px,${y.toFixed(1)}px)`; } },
    /* once he walks off, the lamp is on again: the next pictures are lit by it */
    away() { if (lampOn) return; lampOn = true; tell(true); gsap.killTweensOf(L); Object.assign(L, { r: 0, g: 0, b: 0 }); invalidate(); },
    act: a => { if (a === 'lamp') lamp(); }, resize() { view = frame(s.view); for (const t of tags) t.w = 0; },
    get lampOn() { return lampOn; },
    plate(q) {
      if (open) return open.plate(view, T);
      if (q > s.len * .9 && !lampOn) this.away();
      const back = 1 - part(q, 0, s.len * .85), any = Math.max(L.r, L.g, L.b) * back;       // walking away always brings the light back: the next pictures are lit by it
      return { base: T.base, view, glass, lamp: any > 0 ? T.off : null, k: { lamp: 1, warm: [L.r * back, L.g * back, L.b * back] } };
    },
    opening: async started => {
      const set = await Promise.race([lights, new Promise(r => setTimeout(r, 5000))]).catch(() => null);
      if (!set) return full();                         // slow line: no show, just the room
      await document.fonts.ready; started?.(); open = opening({ room, el, set, glass, seen, drawSeen, frame, between, zoom }); await open.done; open = null; full(); set.forEach(t => t.free());
    }
  };
}
