/* walk.js: scrolling is walking. One number (the scroll position) decides where the camera is; clicks only move that number.
 * If the visitor stops half way, the camera finishes the move in the direction it was going. */
import { clamp } from './lib.js';
import { STOPS, FILMS, FADE_LEN } from './stops.js';

export function createWalk({ still, track }) {
  const path = [], rests = []; let vh = 1, total = 0, lenis, last = 0, dir = 1, idle, auto = false, held = false;
  const built = STOPS.filter(s => s.built);
  built.forEach((s, i) => { path.push({ stop: s, a: total, b: total + s.len }); s.rests.forEach((r, k) => rests.push({ stop: s, beat: k, at: total + r })); total += s.len; const n = built[i + 1]; if (n) { const key = `${s.spots}-${n.spots}`, len = FILMS[key]?.len ?? FADE_LEN; path.push({ leg: key, from: s, to: n, a: total, b: total + len }); total += len; } });
  const pos = () => scrollY / vh;
  const layout = () => { const p = pos(), first = vh === 1; vh = innerHeight; track.style.height = `${total * vh + vh}px`; lenis?.resize(); if (!first) scrollTo({ top: p * vh, behavior: 'instant' }); };
  const travel = r => W.travel ? W.travel(r) : W.go(r);
  const W = { rests, total, layout, built, legs: path.filter(x => x.leg).map(x => x.leg), get lenis() { return lenis; }, get moving() { return auto; },
    at(p = pos()) { p = clamp(p, 0, total); const e = 1.5 / vh, s = path.find(x => x.stop && p >= x.a - e && p <= x.b + e) || path.find(x => p <= x.b) || path[path.length - 1]; return s.stop ? { stop: s.stop, q: clamp(p - s.a, 0, s.stop.len) } : { leg: s, p: clamp((p - s.a) / (s.b - s.a)) }; },
    here() { const p = pos(); return rests.reduce((a, r) => Math.abs(r.at - p) < Math.abs(a.at - p) ? r : a); },
    resting() { const r = W.here(); return Math.abs(r.at - pos()) * vh < 3 ? r : null; },
    go(r, { now = false, time } = {}) { const d = Math.abs(r.at - pos()); if (d * vh < 1) return; if (now || !lenis) { scrollTo({ top: r.at * vh, behavior: 'instant' }); lenis?.scrollTo(r.at * vh, { immediate: true, force: true }); return; }
      auto = true; lenis.scrollTo(r.at * vh, { duration: time ?? clamp(.45 + d * 1.05, .6, 2.6), easing: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, onComplete: () => { auto = false; } }); },
    step(d) { const p = pos(), n = d > 0 ? rests.find(r => r.at > p + .02) : [...rests].reverse().find(r => r.at < p - .02); if (n) travel(n); return !!n; },
    hold(v) { held = v; v ? lenis?.stop() : lenis?.start(); },
    start() {
      if (!still) { lenis = new window.Lenis({ lerp: .11, wheelMultiplier: 1, autoRaf: false }); }
      const settle = () => { if (held || auto) return; const p = pos(), i = rests.findIndex(r => r.at > p + 2 / vh); if (i < 1) return; const a = rests[i - 1], b = rests[i]; if (p - a.at < 2 / vh) return; const k = (p - a.at) / (b.at - a.at); travel(dir > 0 ? (k > .04 ? b : a) : (k < .96 ? a : b)); };
      addEventListener('scroll', () => { const y = scrollY; if (y !== last) dir = y > last ? 1 : -1; last = y; clearTimeout(idle); idle = setTimeout(settle, 150); }, { passive: true });
      for (const k of ['wheel', 'touchstart', 'pointerdown']) addEventListener(k, () => { auto = false; }, { passive: true });
      addEventListener('keydown', e => { if (e.defaultPrevented || held || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button,input,[role=button]') && e.key === ' ') return; const d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); W.step(d); } });
    } };
  return W;
}
