/* objects.js: every object is a door. The outlines are real links over the picture, so mouse and touch work on the thing itself.
 * The nearest object is drawn last and wins. The keyboard has its own copies of the same links, from left to right.
 * The light is painted into a soft mask that the stage reads. */
import { gsap, $ } from './lib.js';
import { OBJECTS, STOPS } from './stops.js';
import { toScreen, size } from './view.js';
const NS = 'http://www.w3.org/2000/svg', AREA = 9e5;

export function createObjects({ stage, root, label, act, invalidate }) {
  const MW = Math.round(Math.sqrt(AREA * size.ratio)), MH = Math.round(MW / size.ratio), mask = document.createElement('canvas'), g = mask.getContext('2d'); mask.width = MW; mask.height = MH; const tex = stage.texture(null, false);
  const lift = { a: 0, b: 0, gain: 1 }, key = i => i ? 'b' : 'a', slot = [null, null]; let at = 0, on = null, view, set;
  const paint = () => { g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); g.globalCompositeOperation = 'lighter';
    slot.forEach((o, i) => { if (!o) return; const c = i ? '#0f0' : '#f00', p = new Path2D(); for (const l of o.outlines) { l.forEach(([x, y], k) => k ? p.lineTo(x * MW, y * MH) : p.moveTo(x * MW, y * MH)); p.closePath(); }
      g.fillStyle = c; g.globalAlpha = .22; g.filter = 'blur(16px)'; g.fill(p); g.globalAlpha = .9; g.filter = 'blur(1.6px)'; g.fill(p); g.globalAlpha = 1; }); g.filter = 'none'; tex.set(mask); };
  const place = o => { if (!view) return; const [x0, y0, x1, y1] = o.box, a = toScreen(view, [x0, y0]), b = toScreen(view, [x1, y1]), w = label.offsetWidth, h = label.offsetHeight, x = Math.max(14, Math.min(size.W - w - 14, (a[0] + b[0]) / 2 - w / 2));
    let y = a[1] - h - 12; if (y < 12) y = Math.min(size.P - h - 12, b[1] + 12); label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  const door = d => { const s = STOPS.find(x => x.id === d.to); return s?.built ? s : null; };
  const show = (o, t) => { if (on === o) return; on = o; at = 1 - at; slot[at] = o; paint(); const d = OBJECTS[o.name]; lift.gain = d.gain ?? 1;
    gsap.killTweensOf(lift); lift[key(at)] = 0; gsap.to(lift, { [key(at)]: 1, duration: .28, ease: 'power2.out', onUpdate: invalidate }); gsap.to(lift, { [key(1 - at)]: 0, duration: .4, onUpdate: invalidate });
    label.innerHTML = `<b>${d.say}</b>${t ? `<span>${t}</span>` : ''}`; label.classList.add('on'); place(o); };
  const hide = o => { if (o && on !== o) return; if (!on) return; on = null; gsap.killTweensOf(lift); gsap.to(lift, { a: 0, b: 0, duration: .5, ease: 'power1.out', onUpdate: invalidate }); label.classList.remove('on'); };
  /* spots.skip: objects with nothing to say here. spots.replay: the object that plays its show again.
   * spots.does: { name: [act, words] } for a thing that does something at this stop.
   * here: the object the visitor stands at; it opens its own site */
  const light = name => { const f = set?.lights?.get(name); f ? show(...f) : hide(); };
  const make = (spots, { keys = true, here, site } = {}) => { const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 1000 ${1000 / size.ratio}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.classList.add('doors'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Things in the room');
    svg.lights = new Map(); const list = spots.objects.filter(o => OBJECTS[o.name] && !spots.skip?.includes(o.name));
    const one = (o, forKeys) => { const d = OBJECTS[o.name], own = o.name === here, job = spots.does?.[o.name], again = o.name === spots.replay, s = own || again || job || d.act ? null : door(d), does = job ? job[0] : again ? 'replay' : d.act, open = !!(s || own || does); if (forKeys && !open) return;
      const e = document.createElementNS(NS, open && !does ? 'a' : 'g'), small = own ? 'Open the site' : job ? job[1] : again ? 'Watch it again' : d.act ? 'Switch it on or off' : s ? `${d.jp ?? s.jp ? `<i lang="ja">${d.jp ?? s.jp}</i> ` : ''}${d.en ?? s.en}` : '';
      if (own) { e.setAttribute('href', site); e.setAttribute('target', '_blank'); e.setAttribute('rel', 'noopener'); } else if (s) { e.setAttribute('href', '#' + d.to); if (d.beat) e.dataset.beat = d.beat; }
      if (forKeys) { e.classList.add('key'); e.setAttribute('aria-label', `${d.say}. ${small.replace(/<i.*?<\/i> /, '')}`); if (does) { e.setAttribute('role', 'button'); e.setAttribute('tabindex', 0); } } else { e.setAttribute('aria-hidden', 'true'); if (open && !does) e.setAttribute('tabindex', -1); }
      if (!forKeys) svg.lights.set(o.name, [o, small]); e.dataset.name = o.name; if (open) e.classList.add('open'); for (const l of o.outlines) { const p = document.createElementNS(NS, 'polygon'); p.setAttribute('points', l.map(([x, y]) => `${(x * 1000).toFixed(1)},${(y * 1000 / size.ratio).toFixed(1)}`).join(' ')); e.append(p); }
      if (forKeys) { e.addEventListener('focus', () => { if (e.matches(':focus-visible')) show(o, small); }); e.addEventListener('blur', () => hide(o)); } else { e.addEventListener('pointerenter', () => show(o, small)); e.addEventListener('pointerleave', () => hide(o)); }
      if (does) { e.addEventListener('click', () => act(does)); e.addEventListener('keydown', k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); act(does); } }); }
      svg.append(e); };
    [...list].reverse().forEach(o => one(o)); const mid = o => o.box[0] + o.box[2]; if (keys) [...list].sort((a, b) => mid(a) - mid(b)).forEach(o => one(o, true)); root.append(svg); return svg; };
  return { tex, lift, make, hide, light, get on() { return on?.name; },
    use(svg) { svg ??= null; if (svg === set) return; set?.classList.remove('live'); set = svg; svg?.classList.add('live'); hide(); },
    follow(v) { view = v; if (!set) return; Object.assign(set.style, { left: v.x + 'px', top: v.y + 'px', width: v.S + 'px', height: v.S / size.ratio + 'px' }); if (on) place(on); } };
}
