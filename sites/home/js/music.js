/* music.js: one quiet track, off until the visitor asks for it, and not fetched before that.
 * The file itself is mastered low (-28 LUFS, about half as loud as speech in the clip at Teach), because phones ignore a page's volume setting.
 * It fades in and out, waits while the page is hidden, and makes room while the clip plays with sound. */
export function createMusic(button) {
  const word = button.querySelector('span'); let a, ctx, gain, on = false, quiet = false, turn = 0;
  const tell = () => { button.setAttribute('aria-pressed', on); word.textContent = on ? 'on' : 'off'; };
  const fade = (to, s) => { const t = ctx.currentTime, g = gain.gain, v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(to, t + s); };
  async function sync() {
    if (!a) return; const me = ++turn;
    if (on && !quiet && !document.hidden) { try { if (ctx.state !== 'running') await ctx.resume(); if (me !== turn) return; await a.play(); if (me === turn) fade(1, 1.8); } catch (e) { if (me === turn && e.name !== 'AbortError') { on = false; tell(); console.warn('No music:', e.message); } } }
    else { const s = quiet ? .35 : .8; fade(0, s); setTimeout(() => { if (me === turn) a.pause(); }, s * 1000 + 60); }
  }
  button.addEventListener('click', () => {
    if (!a) { a = new Audio('media/tokyo-sunset.m4a'); a.loop = true; ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(a).connect(gain).connect(ctx.destination); }
    on = !on; tell(); sync(); });
  document.addEventListener('visibilitychange', () => { if (on) sync(); });
  return { duck(v) { if (v === quiet) return; quiet = v; if (on) sync(); }, get state() { return { on, playing: !!a && !a.paused, at: a?.currentTime ?? 0, gain: gain?.gain.value ?? 0, ctx }; }, get out() { return gain; } };
}
