/* Talk. The same picture as Home. The visitor turns the lamp off, the light runs out along the shelf, and only the monitor is left. */
import { gsap, $ } from '../lib.js';
import { frame } from '../view.js';

export default async function talk(room, { s, el }) {
  const { stage, size, still, invalidate, tell, walk } = room, up = size.tall ? 'p-' : '', pic = n => stage.load(`media/${n}.webp`), base = await pic(size.tall ? s.tall : s.still);
  const L = { r: 0, g: 0, b: 0, run: 0 }, bye = $('.bye', el), hi = $('.words', el), T = {}; let V = frame(s.view), on = true, dark;
  const need = () => dark ??= Promise.all([pic(up + 'home-screen-shelf'), pic(up + 'home-screen')]).then(([a, b]) => { T.off = a; T.dark = b; }).catch(e => { dark = null; throw e; });
  const swap = off => { bye.inert = !off; hi.inert = off; el.classList.toggle('off', off); };  swap(false);
  async function lamp(v = !on, focus) { if (v === on) return; try { await need(); } catch { return; } on = v; tell(on); gsap.killTweensOf(L); const o = { onUpdate: invalidate, overwrite: false };
    if (still) gsap.to(L, { r: +!on, g: +!on, b: +!on, run: +!on, duration: .2, ...o });
    else if (!on) { gsap.to(L, { b: 1, duration: .07, ...o }); gsap.to(L, { g: 1, duration: .16, ...o }); gsap.to(L, { r: 1, duration: .38, ...o }); gsap.to(L, { run: 1, duration: 1.1, delay: .55, ease: 'sine.inOut', ...o }); }
    else { gsap.to(L, { run: 0, duration: .6, ease: 'sine.inOut', ...o }); gsap.to(L, { r: 0, duration: .12, delay: .15, ...o }); gsap.to(L, { g: 0, duration: .25, delay: .15, ...o }); gsap.to(L, { b: 0, duration: .45, delay: .15, ...o }); }
    swap(!on); if (focus) (on ? $('[data-lamp]', hi) : $('.bye a', el)).focus({ preventScroll: true }); }
  el.addEventListener('click', async e => { if (e.target.closest('[data-lamp]')) return lamp(!on, e.detail === 0);
    const b = e.target.closest('[data-copy]'); if (!b) return; const said = $('[data-said]', el); try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = said.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('.mail', el)); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = said.textContent = 'Selected, press Ctrl C'; } setTimeout(() => { b.textContent = 'Copy email'; said.textContent = ''; }, 2200); });
  return { act(a) { if (a === 'lamp') lamp(); }, near() { need().catch(() => {}); }, resize() { V = frame(s.view); }, get lampOn() { return on; },
    away() { if (on) return; on = true; tell(true); gsap.killTweensOf(L); Object.assign(L, { r: 0, g: 0, b: 0, run: 0 }); swap(false); },
    plate(q) { const any = Math.max(L.r, L.g, L.b); return { base, view: V, lamp: any > 0 ? T.off : null, shelf: L.run > 0 ? T.dark : null, k: { lamp: 1, warm: [L.r, L.g, L.b], shelf: 1, edge: L.run * 1.4 } }; } };
}
