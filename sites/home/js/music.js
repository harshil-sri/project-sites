/* music.js: one quiet track, on by default. Browsers keep a page silent until the visitor clicks, taps or presses a key,
 * so it starts at once where that is allowed and otherwise at the first such moment. Whoever turns it off finds it off next time.
 * The file itself is mastered low (-28 LUFS, about half as loud as speech in the reel at Teach), because phones ignore a page's volume setting.
 * It is fetched only when it starts, fades in and out, waits while the page is hidden, and makes room while the reel plays with sound. */
export function createMusic(button) {
  const word = button.querySelector('span'), kept = v => { try { return v ? localStorage.setItem('music', v) : localStorage.getItem('music'); } catch { return null; } };
  let a, ctx, gain, on = false, quiet = false, turn = 0, want = kept() !== 'off' && !navigator.connection?.saveData;
  const tell = () => { button.setAttribute('aria-pressed', on); word.textContent = on ? 'on' : 'off'; };
  const fade = (to, s) => { const t = ctx.currentTime, g = gain.gain, v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(to, t + s); };
  const build = () => { if (a) return; a = new Audio(); a.preload = 'none'; a.loop = true; a.src = 'media/tokyo-sunset.m4a'; ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(a).connect(gain).connect(ctx.destination); };
  async function sync() {
    const me = ++turn;
    if (on && !quiet && !document.hidden) { try { await Promise.all([ctx.resume(), a.play()]); if (me === turn) fade(1, 1.8); } catch (e) { if (me === turn && e.name !== 'AbortError') { on = false; tell(); console.warn('No music:', e.message); } } }
    else { const s = quiet ? .35 : .8; fade(0, s); setTimeout(() => { if (me === turn) a.pause(); }, s * 1000 + 60); }
  }
  const start = () => { build(); on = true; tell(); sync(); };
  button.addEventListener('click', () => { want = !on; kept(want ? 'on' : 'off'); if (want) start(); else { on = false; tell(); sync(); } });
  /* the first click, tap or key anywhere; the button itself answers its own click */
  const first = e => { if (want && !on && !button.contains(e.target) && navigator.userActivation?.isActive !== false) start(); };
  for (const k of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(k, first, { capture: true, passive: true });
  if (want) { build(); setTimeout(() => { if (want && !on && ctx.state === 'running') start(); }, 400); }
  document.addEventListener('visibilitychange', () => { if (on) sync(); });
  return { duck(v) { if (v === quiet) return; quiet = v; if (on) sync(); }, get state() { return { on, playing: !!a && !a.paused, at: a?.currentTime ?? 0, gain: gain?.gain.value ?? 0, ctx }; }, get out() { return gain; } };
}
