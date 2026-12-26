// Keep each clip in memory, so a switch mid-play carries on from the same moment even on hosts that cannot seek.
function hold(a, file) {
  a.src = file; a.dataset.file = file;
  if (location.protocol === 'file:') return;
  fetch(file).then(r => r.ok ? r.blob() : Promise.reject()).then(b => {
    if (!a.paused || a.currentTime) return;
    a.addEventListener('error', () => { a.src = file; }, { once: true });
    a.preload = 'auto'; a.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }));
  }).catch(() => {});
}
(function () {
  const D = window.DVD, F = window.dvdFilm, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const NAMES = ['as recorded', 'compressed', 'on a phone line', 'with noise', 'compressed, with noise'], LABELS = ['As recorded', 'Compressed', 'Phone line', 'Noise', 'Compressed + noise'];
  const flat = matchMedia('(max-width:999px) and (max-height:500px)');
  const WHO = { real: 'a person', fake: 'an AI voice' };
  for (const x of [...Object.values(D.strips), ...D.clips, D.how]) for (const c of x.c) c.k = F.peaks(c.k);
  gsap.registerPlugin(ScrollTrigger);

  // ---- meter. Dial points go to the picture through the four corners of the dial face.
  const face = (() => {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = D.quad, a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, d = y1 - y2, e = y3 - y2, f = y0 - y1 + y2 - y3;
    const det = a * e - b * d, g = (c * e - b * f) / det, h = (a * f - c * d) / det;
    return (u, v) => { const w = g * u + h * v + 1; return [((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w]; };
  })();
  const PIVOT = [.5, 1.2], AR = 1800 / 1230, REST = -44.5, LONG = 1010 / 1800, at = (r, a, side) => { const s = Math.sin(a), c = Math.cos(a); return face(PIVOT[0] + r * s + side * c, PIVOT[1] - (r * c - side * s) * AR).map(v => v.toFixed(2)).join(); };
  $('#face polygon').setAttribute('points', [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => face(...p)).join(' '));
  const needle = { a: REST };
  function drawNeedle() { const a = needle.a * Math.PI / 180, blade = o => [at(.1, a, -.012), at(LONG, a, -.003), at(LONG, a, .003), at(.1, a, .012)].join(' '); $('.nd').setAttribute('points', blade()); $('.sh').setAttribute('points', blade()); $('.sh').setAttribute('transform', 'translate(7 9)'); }
  // Three zones, each stretched. Inside a zone the order is kept and the needle stays clear of the borders.
  function angle(p) {
    if (p < D.lo) return -37 + 18 * clamp((p - .03) / (D.lo - .03));
    if (p > D.hi) return 19 + 18 * clamp((p - D.hi) / (1 - D.hi));
    return -11 + 22 * Math.log(p / D.lo) / Math.log(D.hi / D.lo);
  }
  function swing(a) { gsap.killTweensOf(needle); if (still) { needle.a = a; drawNeedle(); } else gsap.to(needle, { a, duration: 1.5, ease: 'elastic.out(1,.55)', onUpdate: drawNeedle }); }

  // ---- strips A and B
  let cond = 0, active = null; const S = {};
  for (const el of $$('.strip')) {
    const k = el.dataset.s, d = D.strips[k];
    S[k] = { k, el, d, guess: null, open: false, cv: $('canvas', el), from: d.c[0].k, m: 1, on: 0, snd: d.c.map((_, i) => { const a = new Audio(); a.preload = i ? 'none' : 'metadata'; hold(a, `audio/${k}-${i + 1}.mp3`); return a; }) };
    const s = S[k];
    s.snd.forEach(a => a.addEventListener('ended', () => { if (a === s.snd[cond]) { stop(s); s.t = 0; s.snd.forEach(x => { if (x.readyState) x.currentTime = 0; }); paint(s); } }));
    $('.play', el).addEventListener('click', () => s.playing ? stop(s) : play(s));
    $$('.pick', el).forEach(b => b.addEventListener('click', () => reveal(s, b.dataset.g)));
    $('.show', el).addEventListener('click', () => reveal(s, null));
    $('.film', el).addEventListener('click', e => { if (!s.playing) { if (s.open) { active = s.k; meter(); } return; } const r = s.cv.getBoundingClientRect(); s.snd[cond].currentTime = clamp((e.clientX - r.left) / r.width, 0, .99) * d.s; });
  }
  const len = s => { const a = s.snd[cond]; return a.duration && isFinite(a.duration) ? Math.min(a.duration, s.d.s + .1) : s.d.s; };
  const head = s => clamp(s.snd[cond].currentTime / len(s));
  function paint(s) { F.draw(s.cv, { a: s.from, b: s.d.c[cond].k, m: s.m, head: head(s), on: s.on, seed: s.k === 'a' ? 1 : 2.7 }); }
  function tick() { for (const s of Object.values(S)) if (s.playing) paint(s); }
  gsap.ticker.add(tick);
  function lampTo(s, on) { gsap.to(s, { on, duration: still ? 0 : .35, onUpdate: () => paint(s), overwrite: 'auto' }); }
  function play(s) {
    for (const o of Object.values(S)) if (o !== s && o.playing) stop(o);
    active = s.k; s.playing = true; s.el.classList.add('on'); $('.play', s.el).setAttribute('aria-label', `Pause strip ${s.k.toUpperCase()}`);
    s.snd.forEach(a => { if (a.preload === 'none') { a.preload = 'auto'; a.load(); } });
    const p = s.snd[cond].play(); if (p) p.catch(e => { if (e.name !== 'AbortError') stop(s); }); lampTo(s, 1); meter();
  }
  function stop(s) { s.playing = false; s.snd.forEach(a => a.pause()); s.el.classList.remove('on'); $('.play', s.el).setAttribute('aria-label', `Play strip ${s.k.toUpperCase()}`); lampTo(s, head(s) > 0 && head(s) < .99 ? 1 : 0); }
  function score() {
    const q = Object.values(S), e = $('.cue .score'); if (!q.every(s => s.guess)) return;
    const you = q.filter(s => s.guess === s.d.truth).length, it = q.filter(s => s.d.c[cond].v === s.d.truth).length;
    e.hidden = false; e.textContent = `You: ${you} of 2. The detector: ${it} of 2, ${NAMES[cond]}.`;
  }
  function meter() {
    score();
    for (const o of Object.values(S)) o.el.classList.toggle('at', o.open && o.k === active);
    const s = active && S[active], b = $('.read b'), t = $('.read span');
    if (!s || !s.open) { swing(REST); b.textContent = s ? `Strip ${s.k.toUpperCase()}: person or AI?` : 'Play a strip, then pick.'; t.textContent = 'The needle waits for your answer.'; return; }
    const c = s.d.c[cond]; swing(angle(c.p)); b.textContent = `Strip ${s.k.toUpperCase()}, ${NAMES[cond]}: ${c.v}`; t.textContent = `Recorded chance of fake: ${(c.p * 100).toFixed(c.p < .1 || c.p > .99 ? 1 : 0)}%`;
  }
  function stamp(s) {
    if (!s.open) return; const t = $('.tape', s.el), said = $('.said', s.el), c = s.d.c[cond];
    t.hidden = false; t.classList.toggle('fake', s.d.truth === 'fake'); $('b', t).textContent = s.d.truth === 'fake' ? 'AI voice' : 'Person'; $('span', t).textContent = `Detector says ${c.v}`;
    said.innerHTML = ''; const b = document.createElement('b'); b.textContent = `${s.k.toUpperCase()} is ${WHO[s.d.truth]}.`; said.append(b, s.guess ? (s.guess === s.d.truth ? 'You got it.' : `You picked ${s.guess === 'real' ? 'person' : 'AI'}.`) : 'You skipped the guess.');
    const v = document.createElement('span'); v.className = 'v'; v.textContent = `Detector: ${c.v}.`; said.append(v);
  }
  function reveal(s, g) {
    s.guess = g; s.open = true; active = s.k; stamp(s); $('.ask', s.el).hidden = true; const said = $('.said', s.el); said.hidden = false; said.focus({ preventScroll: true }); meter();
    if (!still) gsap.from($('.tape', s.el), { scale: 1.7, opacity: 0, rotation: 7, yPercent: -50, duration: .32, ease: 'power3.in', clearProps: 'all' });
  }
  function press(root, i) { $$('button', root).forEach((b, j) => b.setAttribute('aria-pressed', i === j)); }
  function setCond(i) {
    if (i === cond) return; const old = cond; cond = i;
    for (const s of Object.values(S)) {
      const was = s.snd[old], now = s.snd[i]; s.t = was.readyState ? was.currentTime : s.t || 0; s.from = s.d.c[old].k;
      const go = () => { if (s.snd[cond] === now && now.paused | now.currentTime < s.t) now.currentTime = Math.max(s.t, s.playing && was.readyState ? was.currentTime : 0); };
      if (now.readyState >= 1) go(); else if (s.t > 0 || s.playing) { now.addEventListener('loadedmetadata', go, { once: true }); now.preload = 'auto'; now.load(); }
      if (s.playing) { const p = now.play(), done = () => { if (s.snd[cond] !== was) was.pause(); }; p && p.then ? p.then(done, done) : done(); }
      gsap.fromTo(s, { m: 0 }, { m: 1, duration: still ? 0 : .55, ease: 'power2.inOut', onUpdate: () => paint(s), overwrite: false });
    }
    if (!Object.values(S).some(s => s.playing)) { const moved = Object.values(S).filter(s => s.open && s.d.c[old].v !== s.d.c[i].v); if (moved.length && !moved.some(s => s.k === active)) active = moved[0].k; }
    press($('.hero-switch'), i); Object.values(S).forEach(s => { stamp(s); paint(s); }); meter();
  }
  $('.hero-switch').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCond(+b.dataset.c); });

  // ---- 24 clips
  let all = 0; const mix = { m: 1 }, right = (t, v) => v === 'uncertain' ? 'uncertain' : v === t ? 'right' : 'wrong';
  const lis = D.clips.map(c => { const li = document.createElement('li'); li.innerHTML = `<canvas aria-hidden="true"></canvas><small><span class="sr">Clip </span>${c.n}</small><span class="v"></span>`; li.querySelector('small span').removeAttribute('style'); $(`.rack[data-t=${c.truth}] ul`).append(li); return { c, li, cv: $('canvas', li), v: $('.v', li), from: c.c[0].k }; });
  const paintAll = () => lis.forEach(l => F.draw(l.cv, { a: l.from, b: l.c.c[all].k, m: mix.m, seed: l.c.n * .77, fill: .86, dim: .9, bend: .5 }));
  function setAll(i, say) {
    lis.forEach(l => { l.from = l.c.c[all].k; }); all = i; press($('.all-switch'), i); const words = [];
    for (const t of ['real', 'fake']) {
      const n = { right: 0, uncertain: 0, wrong: 0 }; lis.filter(l => l.c.truth === t).forEach(l => { const v = l.c.c[i].v, r = right(t, v); n[r]++; l.li.className = r; l.v.textContent = v; });
      $(`.rack[data-t=${t}] .count`).innerHTML = `<span class="r"><b>${n.right}</b> right</span><span class="u${n.uncertain ? ' some' : ''}"><b>${n.uncertain}</b> uncertain</span><span class="w${n.wrong ? ' some' : ''}"><b>${n.wrong}</b> wrong</span>`;
      words.push(`${t} voices: ${n.right} right, ${n.uncertain} uncertain, ${n.wrong} wrong`);
    }
    if (say) $('#allsay').textContent = `${NAMES[i]}. ${words.join('. ')}.`;
    if (still || !say) { mix.m = 1; paintAll(); } else gsap.fromTo(mix, { m: 0 }, { m: 1, duration: .6, ease: 'power2.inOut', onUpdate: paintAll });
  }
  $('.all-switch').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setAll(+b.dataset.c, true); });
  { // fakes that are never called fake, straight from the data
    const m = D.clips.filter(c => c.truth === 'fake' && c.c.every(q => q.v !== 'fake')), n = ['zero', 'one', 'two', 'three', 'four', 'five'];
    m.forEach(c => { const r = c.c.filter(q => q.v === 'real').length, p = document.createElement('b'); p.textContent = `Clip ${c.n} gets past it. `; $('.miss').append(p, `It is a fake, and the detector never says so: real in ${n[r]} condition${r === 1 ? '' : 's'}, uncertain in ${n[5 - r]}.`); });
  }

  // ---- error rates. A full strip is 50%.
  $('.bars').textContent = '';
  const bars = D.eer.map((v, i) => { const li = document.createElement('li'); li.innerHTML = `<span>${LABELS[i]}</span><div class="f"><canvas aria-hidden="true"></canvas><span class="v">${v.toFixed(1)}%</span></div>`; $('.bars').append(li); return { v, cv: $('canvas', li), t: $('.v', li), q: 1, i }; });
  function paintBar(b) { const a = new Uint8Array(500), n = Math.round(b.v / 50 * 500 * b.q); a.fill(150, 0, n); F.draw(b.cv, { a, seed: b.i * 1.7, bend: .15, fill: .84 }); b.t.style.left = `${b.v * 2 * b.q}%`; }

  // ---- how it listens. One scene, driven by the scroll.
  const H = D.how, B = H, rig = { cv: $('.reel canvas'), tape: $('.reel .tape'), p: still || flat.matches ? 5 : 0 }, fr = t => (H.start + t) / B.s * 100;
  const lay = Array.from({ length: 24 }, () => $('.layers').appendChild(document.createElement('i')));
  const mid = [...H.w].sort((a, b) => a[1] - b[1])[1];
  const wins = H.w.map((w, i) => { const e = document.createElement('div'); e.style.left = fr(w[0]) + '%'; e.style.width = 400 / B.s + '%'; e.style.top = i * 32 + '%'; e.innerHTML = `<span>${+w[0].toFixed(1)} to ${+(w[0] + 4).toFixed(1)} s</span>`; $('.wins').append(e); return e; }), dots = $$('.scale i');
  // The chosen score sits where it belongs; its neighbours move aside so all three numbers can be read.
  function placeDots() {
    const W = $('.scale').clientWidth, q = H.w.map((w, i) => { const p = w[1], a = angle(p); return { i, p, x: (p < D.lo ? (a + 40) / 25 : p > D.hi ? 2 + (a - 15) / 25 : 1 + (a + 15) / 30) / 3 * W }; }).sort((a, b) => a.p - b.p);
    q[1].x = clamp(q[1].x, 58, W - 58); q[0].x = Math.min(q[0].x, q[1].x - 38); q[2].x = Math.max(q[2].x, q[1].x + 38);
    q.forEach(d => { dots[d.i].style.left = d.x + 'px'; dots[d.i].dataset.v = (d.p * 100).toFixed(1) + '%'; });
  }
  function paintRig() {
    const p = rig.p, st = i => clamp((p - i) * 1.8), trim = st(0), tq = clamp((p - 3) * 1.08), tr = still || flat.matches ? 0 : tq < .4 ? tq / .4 * 2 : 2 + (tq - .4) / .6 * 2, c = Math.min(3, tr | 0), done = p >= 3.95 || p < 3, mm = done ? 0 : clamp((tr - c) * 2 - .6), now = c + (mm > .5);
    rig.tape.hidden = done || !now; if (!done) $('b', rig.tape).textContent = LABELS[now];
    F.draw(rig.cv, { a: B.c[done ? 0 : c].k, b: B.c[done ? 0 : c + 1].k, m: mm, seed: 2.7, cut: trim ? [H.start / B.s * trim, 1 - (1 - (H.start + H.len) / B.s) * trim] : null, head: clamp(p - 2), on: p > 2 && p < 3 ? 1 : 0 });
    wins.forEach((e, i) => { const o = clamp(st(1) * 3 - i); e.style.opacity = o; e.style.transform = `translateX(${(1 - o) * 40}px)`; e.classList.toggle('mid', p > 4.1 && H.w[i] === mid); });
    lay.forEach((e, i) => { const o = i < 12 ? clamp(st(2) * 13 - i) : 0; e.style.opacity = .14 + .86 * o; });
    dots.forEach((e, i) => { e.style.opacity = clamp((p - 3.95) * 14 - i); e.classList.toggle('mid', p > 4.1 && H.w[i] === mid); });
    const mp = (mid[1] * 100).toFixed(1); $('.rig .cap').textContent = p >= 4.1 ? `Middle of the three scores: ${mp}% chance of fake, so real` : p >= 3.95 ? 'Each window gets a score' : !done ? 'The same clip, roughed up' : p >= 2.05 ? 'Layers 1 to 12 of 24, lit' : p >= 1.05 ? 'Three overlapping windows' : p >= .3 ? 'This clip has no quiet ends to drop' : 'A longer clip of a real person';
  }

  // ---- film between the sections
  const runs = $$('.run').map((el, i) => ({ el, cv: $('canvas', el), i, k: D.clips[[3, 8, 11, 20][i]].c[0].k }));
  const paintRun = (r, q) => F.draw(r.cv, { a: r.k, off: 40 + (r.i % 2 ? -1 : 1) * q * 16, wrap: 21, seed: r.i, on: 0, bend: .8, fill: .82 });

  // ---- 100 small meters on film: 41 fake, 35 uncertain, 24 real
  const sheet = { cv: $('.sheet canvas'), t: still ? 9 : 0 };
  function paintSheet() {
    const cv = sheet.cv, r = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * r), H = Math.round(cv.clientHeight * r); if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'), rows = cv.clientWidth < 560 ? 10 : 5, cols = 100 / rows, w = W / cols, h = H / rows, gap = h * .05; g.clearRect(0, 0, W, H);
    for (let y = 0; y < rows; y++) { g.fillStyle = '#1b2826'; g.fillRect(0, y * h + gap, W, h - gap * 2); g.fillStyle = '#04100f'; for (let i = 0; i < cols * 5; i++) for (const q of [.085, .855]) g.fillRect((i + .3) * w / 5, (y + q) * h, w * .09, h * .06); }
    for (let i = 0; i < 100; i++) {
      const z = i < 41 ? 0 : i < 76 ? 1 : 2, c = i / rows | 0, y = i % rows, t = clamp((sheet.t - c / cols * 1.1 - y * .03) / .9), x0 = c * w + w * .05, y0 = y * h + h * .19, fw = w * .9, fh = h * .62;
      const e = t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 13), a = (-42 + e * ([30, 0, -28][z] + ((i * 37) % 11 - 5) + 42)) * Math.PI / 180;
      g.globalAlpha = .2 + .8 * clamp(t * 3); g.fillStyle = ['#e9e6d2', '#c3b98c', '#ff6a4a'][z]; g.fillRect(x0, y0, fw, fh); g.globalAlpha = 1;
      const cx = x0 + fw / 2, cy = y0 + fh * 1.02, L = fh * .84; g.lineWidth = Math.max(1, fh * .035); g.strokeStyle = 'rgba(16,20,19,.55)'; g.beginPath(); g.arc(cx, cy, L * .86, -Math.PI / 2 - .72, -Math.PI / 2 + .72); g.stroke();
      g.save(); g.beginPath(); g.rect(x0, y0, fw, fh); g.clip(); g.lineWidth = Math.max(1.4, fh * .06); g.strokeStyle = '#101413'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * L, cy - Math.cos(a) * L); g.stroke(); g.restore();
    }
  }

  function repaint() { placeDots(); if (flat.matches) rig.p = 5; paintSheet(); Object.values(S).forEach(paint); paintAll(); bars.forEach(paintBar); paintRig(); runs.forEach(r => paintRun(r, .5)); }
  drawNeedle(); setAll(0, false); repaint();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(repaint, 120); });

  if (still) { $$('.steps li').forEach(l => l.classList.add('now')); return; }

  const lenis = new Lenis({ anchors: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  runs.forEach(r => ScrollTrigger.create({ trigger: r.el, start: 'top bottom', end: 'bottom top', onUpdate: t => paintRun(r, t.progress), onRefresh: t => paintRun(r, t.progress) }));
  bars.forEach(b => { b.q = 0; paintBar(b); gsap.to(b, { q: 1, ease: 'none', onUpdate: () => paintBar(b), scrollTrigger: { trigger: b.cv, start: 'top 100%', end: 'top 80%', scrub: .4 } }); });
  gsap.to(sheet, { t: 2.2, duration: 2.6, ease: 'none', onUpdate: paintSheet, scrollTrigger: { trigger: sheet.cv, start: 'top 72%', once: true } });
  const lis2 = $$('.steps li'); ScrollTrigger.create({ trigger: '.steps', start: () => innerWidth < 1000 ? 'top bottom' : 'top 60%', end: () => innerWidth < 1000 ? 'bottom 20%' : 'bottom 62%', scrub: true, invalidateOnRefresh: true, onUpdate: () => { if (flat.matches) return; let q = 0; const under = $('.rig').getBoundingClientRect().bottom, y = innerWidth < 1000 ? under + (innerHeight - under) * .7 : innerHeight * .5; lis2.forEach((l, i) => { const r = l.getBoundingClientRect(); q = Math.max(q, i + clamp((y - r.top) / r.height, r.top < y ? 0 : -9)); }); rig.p = clamp(q, 0, 5); lis2.forEach((l, i) => l.classList.toggle('now', i === Math.min(4, Math.floor(rig.p)))); paintRig(); } });
  lis2[0].classList.add('now');
  // opening: the lamp comes up behind both strips, the logo needle swings once
  gsap.fromTo('.lockup .ndl', { rotation: -48 }, { rotation: 0, duration: 1.6, delay: .3, ease: 'elastic.out(1,.45)' });
  $('.lockup').addEventListener('pointerenter', () => gsap.fromTo('.lockup .ndl', { rotation: -30 }, { rotation: 0, duration: 1.2, ease: 'elastic.out(1,.45)', overwrite: true }));
  document.fonts.ready.then(() => ScrollTrigger.refresh()); addEventListener('load', () => ScrollTrigger.refresh());
})();
