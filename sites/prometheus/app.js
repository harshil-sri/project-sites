window.prometheus = 1;
(function () {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement, move = root.classList.contains('move') && window.gsap && window.ScrollTrigger;
  if (!move) { // still: everything is already on the page in its finished state
    root.classList.remove('move', 'go');
    const m = $('.hero .loose'); m.tabIndex = -1; m.setAttribute('aria-hidden', 'true'); m.addEventListener('click', () => $('.enter').click());
    return;
  }
  gsap.registerPlugin(ScrollTrigger, Draggable);
  gsap.defaults({ ease: 'expo.out' });
  const lenis = new Lenis({ lerp: .12, anchors: true }), jump = { immediate: true, force: true };
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  window.prometheus = { lenis };
  const relick = el => $$('.fl', el).forEach(f => { f.style.animation = 'none'; f.getBoundingClientRect(); f.style.animation = ''; });

  // ---- logo ----
  const flare = () => gsap.fromTo('.brand .lf', { scaleY: .35, scaleX: .6 }, { scaleY: 1, scaleX: 1, duration: .9, overwrite: true });
  $('.brand').addEventListener('pointerenter', flare); $('.brand').addEventListener('focus', flare); flare();

  // ---- hero emblem: the plates come into register, the first match takes, the third smokes ----
  gsap.from('.medal .cp', { x: -9, y: 8, duration: 1.4, delay: .1 });
  gsap.fromTo('.hf', { scale: .12, transformOrigin: '50% 92%' }, { scale: 1, duration: 1.1, delay: .35 });
  gsap.from('.smoke', { y: 26, autoAlpha: 0, duration: 1.8, delay: .7, stagger: .2 });

  // ---- a match you can strike ----
  function sparks(host, x, y, k = 5) {
    for (let i = 0; i < k; i++) {
      const s = document.createElement('i'); s.className = 'spark'; host.append(s);
      const a = -Math.PI * (.1 + Math.random() * .8), d = 26 + Math.random() * 74;
      gsap.set(s, { x, y, rotation: a * 57.3 });
      gsap.to(s, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 18, scaleX: .2, autoAlpha: 0, duration: .3 + Math.random() * .35, ease: 'power2.out', onComplete: () => s.remove() });
    }
  }
  function striker(strip, onStrike, ready = () => true) {
    const btn = $('.loose', strip), fire = $('.fire', strip); let busy = false, last = 0;
    const head = () => { const r = btn.getBoundingClientRect(), s = strip.getBoundingClientRect(); return [r.left - s.left + r.width * .087, r.top - s.top + r.height * .55]; };
    const spit = k => { const [x, y] = head(); sparks(strip, x, y, k); };
    const light = () => { strip.classList.add('hot'); spit(16); gsap.set(fire, { autoAlpha: 1 }); relick(fire); gsap.fromTo(fire, { scale: .1, transformOrigin: '50% 92%' }, { scale: 1, duration: .6 }); onStrike(head, strip); };
    const drag = Draggable.create(btn, { type: 'x', zIndexBoost: false, bounds: strip, edgeResistance: .9, dragClickables: true, allowNativeTouchScrolling: true, minimumMovement: 4,
      onDrag() { if (busy) return; if (Math.abs(this.x - last) > 9) { last = this.x; spit(2); } if (Math.abs(this.x - this.startX) > Math.min(130, strip.clientWidth * .2)) { busy = true; this.endDrag(); light(); } },
      onDragStart() { strip.classList.add('hot'); }, onRelease() { if (!busy) strip.classList.remove('hot'); if (!busy) gsap.to(btn, { x: 0, duration: .6 }); } })[0];
    strip.addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }); // a held key is one press
    btn.addEventListener('click', () => { if (busy || !ready()) return; busy = true; strip.classList.add('hot'); const o = { n: 0 };
      gsap.to(btn, { x: Math.min(230, strip.clientWidth * .24), duration: .34, ease: 'power2.in', overwrite: true, onUpdate() { if (++o.n % 3 === 0) spit(2); }, onComplete: light }); });
    return { btn, fire, reset(slide) { busy = false; last = 0; strip.classList.remove('hot'); drag.enable(); gsap.killTweensOf(btn); gsap.set(fire, { autoAlpha: 0 }); gsap.set(btn, { autoAlpha: 1 }); if (slide) gsap.fromTo(btn, { x: -380 }, { x: 0, duration: .9 }); else gsap.set(btn, { x: 0 }); }, hide() { gsap.to(btn, { autoAlpha: 0, duration: .3 }); } };
  }
  gsap.fromTo('.hero .loose', { x: -40 }, { x: 0, duration: 1.2, delay: .5 });

  // ---- the dark bank ----
  const stage = $('.stage'), cv = $('#net'), ctx = cv.getContext('2d'), torch = $('.torch');
  let net, rec, failed = false, tl = null, undo = null, W = 0, H = 0, D = 1, pts = [], dim, lit, tmp, dirty = true;
  const cnv = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.scale(D, D); return [c, g]; };
  function paint(g, bright) {
    const order = net.edges.map((e, i) => i).sort((a, b) => net.edges[a][3] - net.edges[b][3]), u = W < 700 ? .8 : 1.15;
    for (const i of order) {
      const [a, b, , k] = net.edges[i], A = pts[a], B = pts[b], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 8) continue;
      const ux = dx / L, uy = dy / L, far = net.nodes[a][2] === 3 && !k, hx = B[0] - ux * 6 * u, hy = B[1] - uy * 6 * u, bad = k && bright;
      g.lineWidth = (bad ? 3.2 : 1.7) * u; g.strokeStyle = bright ? (k ? '#ffc421' : '#b59a72') : '#382a20';
      g.globalAlpha = far ? .22 : 1; g.beginPath(); g.moveTo(A[0] + ux * 4, A[1] + uy * 4); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = bright ? (k ? '#ff7a1a' : '#c92712') : '#4c1a10'; g.beginPath(); g.ellipse(hx, hy, (bad ? 6.4 : 4.3) * u, (bad ? 4.4 : 2.9) * u, Math.atan2(uy, ux), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = bright ? '#f8e8c4' : '#59463a'; net.nodes.forEach((n, i) => { const [x, y] = pts[i]; g.beginPath(); if (n[2] === 1) g.rect(x - 2.6 * u, y - 2.6 * u, 5.2 * u, 5.2 * u); else g.arc(x, y, 3 * u, 0, 7); g.fill(); });
  }
  function size() {
    const r = stage.getBoundingClientRect(); if (!r.width || !net || !root.classList.contains('go')) return;
    if (W === r.width && Math.abs(H - r.height) < 1) return;
    W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.5);
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    const tall = H > W; pts = net.nodes.map(([x, y]) => tall ? [W * (.05 + y * .9), H * (.05 + x * .84)] : [W * (.05 + x * .9), H * (.07 + y * .8)]);
    let g; [dim, g] = cnv(); paint(g, false); [lit, g] = cnv(); paint(g, true); tmp = cnv(); dirty = true;
  }
  const S = { k: 0, x: .5, y: .4, a: 1, torch: 1 }, P = { x: 0, y: 0 }, T = { x: 0, y: 0 };
  function draw() {
    const x = P.x + (S.x * W - P.x) * S.k, y = P.y + (S.y * H - P.y) * S.k, r = Math.max(150, Math.min(W, H) * .30);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalAlpha = S.a; ctx.drawImage(dim, 0, 0);
    const [t, g] = tmp; g.globalCompositeOperation = 'copy'; const m = g.createRadialGradient(x, y, r * .15, x, y, r); m.addColorStop(0, '#000'); m.addColorStop(.62, 'rgba(0,0,0,.92)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-in'; g.drawImage(lit, 0, 0, W, H);
    ctx.setTransform(D, 0, 0, D, 0, 0); const q = ctx.createRadialGradient(x, y, 0, x, y, r * 1.05); q.addColorStop(0, 'rgba(201,70,18,.42)'); q.addColorStop(.6, 'rgba(142,30,12,.2)'); q.addColorStop(1, 'rgba(142,26,12,0)'); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(t, 0, 0); ctx.globalAlpha = 1;
    torch.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; torch.style.opacity = S.torch;
  }
  let seen = false;
  gsap.ticker.add(() => { if (!seen || !W || !tl) return; const dx = T.x - P.x, dy = T.y - P.y; if (Math.abs(dx) + Math.abs(dy) > .3) { P.x += dx * .16; P.y += dy * .16; dirty = true; } if (dirty) { dirty = false; draw(); } });
  const byAttack = id => net.edges.filter(e => net.attacks[e[2] - 1] === id);
  const centre = id => { const E = byAttack(id), b = E.flatMap(e => [pts[e[0]], pts[e[1]]]); return [b.reduce((s, p) => s + p[0], 0) / b.length / W, b.reduce((s, p) => s + p[1], 0) / b.length / H]; };
  let toured = false, touched = false;
  function light(x, y) { // on its own, the light never parks its stick on the words
    const s = stage.getBoundingClientRect(), h = $('#h-dark').getBoundingClientRect(), q = torch.getBoundingClientRect().height, below = q * .65 + 14;
    T.x = x; T.y = x < h.right - s.left + 40 ? Math.min(y, Math.max(q * .35, h.top - s.top - below)) : y;
  }
  function wander() { if (toured || touched || !tl) return; toured = true; const stops = ['T-r1-A4-2', 'T-r2-A6-1', 'T-r4-A5-1'], t = gsap.timeline(); stops.forEach(s => t.add(() => { if (touched) return; const c = centre(s); light(c[0] * W, c[1] * H); }, '+=1.1')); }
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); touched = true; T.x = e.clientX - r.left; T.y = e.clientY - r.top; });
  stage.addEventListener('pointerdown', e => { const r = stage.getBoundingClientRect(); touched = true; T.x = e.clientX - r.left; T.y = e.clientY - r.top; });

  const steps = $$('.step'), chips = $$('.chips button'), at = i => 1 + i * 1.5, END = at(steps.length) + .15;
  let flights = [];
  const place = f => { const t = f.t, a = f.from || f.to, b = f.to, m = (p, q) => p + (q - p) * t; let dr = ((b.r - a.r + 540) % 360) - 180; f.el.setAttribute('transform', `translate(${m(a.x, b.x).toFixed(1)} ${m(a.y, b.y).toFixed(1)}) rotate(${(a.r + dr * t).toFixed(1)}) scale(${m(a.s, b.s).toFixed(3)})`); f.el.style.opacity = Math.min(1, t * 6); };
  function aim() { // where each stick lies in the network, in the figure's own units
    const o = stage.getBoundingClientRect();
    flights.forEach(f => { const M = f.fig.getScreenCTM(); if (!M || !f.fig.getBoundingClientRect().width || !f.edge) { f.from = f.to; return place(f); }
      const I = M.inverse(), q = p => new DOMPoint(p[0] + o.left, p[1] + o.top).matrixTransform(I), A = q(pts[f.edge[0]]), B = q(pts[f.edge[1]]), dx = A.x - B.x, dy = A.y - B.y;
      f.from = { x: B.x, y: B.y, r: Math.atan2(dy, dx) * 180 / Math.PI - 90, s: Math.max(.12, Math.min(.5, Math.hypot(dx, dy) / f.len)) }; place(f); });
  }
  // The pinned scene is put up and taken down as the window's height allows.
  function pin() {
    const saved = $$('.stk,.char,.tip', stage).map(e => [e, e.getAttribute('transform')]); flights = []; size();
    const scene = gsap.context(() => {
  tl = gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: { trigger: '#dark', start: 'top top', end: 'bottom bottom', scrub: .5, onToggle: s => { if (s.isActive) wander(); } }, onUpdate() { dirty = true; const t = tl.time(); let on = -1; steps.forEach((_, i) => { if (t > at(i) + .1) on = i; }); chips.forEach((c, i) => { c.classList.toggle('on', i === on); i === on ? c.setAttribute('aria-current', 'step') : c.removeAttribute('aria-current'); }); } });
  ScrollTrigger.create({ trigger: '#dark', start: 'top bottom', end: 'bottom top', onToggle: s => { seen = s.isActive; dirty = true; } });
  tl.to('.intro', { autoAlpha: 0, y: -30, duration: .25, ease: 'power1.in' }, .8);
  steps.forEach((el, i) => {
    const s = at(i), r = rec.find(q => q.id === el.dataset.type), c0 = () => centre(r.drawn);
    tl.set(el, { autoAlpha: 1 }, s)
      .to(S, { k: 1, x: () => c0()[0], y: () => c0()[1], a: 1, torch: 1, duration: .3, ease: 'power1.inOut' }, s - .15)
      .to(S, { a: .13, torch: 0, duration: .25 }, s + .3)
      .fromTo($('.card', el), { y: 60, rotation: -9, autoAlpha: 0 }, { y: 0, rotation: -1.5, autoAlpha: 1, duration: .35 }, s + .14)
      .fromTo($$('.card .cp', el), { x: -10, y: 9 }, { x: 2.5, y: 2, duration: .4 }, s + .2)
      .fromTo($('.say', el), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .25 }, s + .3)
      .fromTo($$('.nodes', el), { autoAlpha: 0 }, { autoAlpha: 1, duration: .2 }, s + .38)
      .fromTo($$('.sums', el), { autoAlpha: 0 }, { autoAlpha: 1, duration: .15 }, s + .62)
      .fromTo($('.score', el), { autoAlpha: 0 }, { autoAlpha: 1, duration: .15 }, s + .6);
    $$('.fig', el).forEach(fig => $$('.stk', fig).forEach((k, j) => {
      const m = k.getAttribute('transform').match(/-?[\d.]+/g).map(Number), f = { el: k, fig, edge: byAttack(r.drawn)[j], to: { x: m[0], y: m[1], r: m[2], s: m[3] }, len: k.firstElementChild.getAttribute('d').match(/V([\d.]+)/)[1] * 1, t: 0 };
      flights.push(f); tl.to(f, { t: 1, duration: .38, ease: 'power3.inOut', onUpdate: place, onUpdateParams: [f] }, s + .1 + j * .03);
    }));
    $$('.fl', el).forEach(f => tl.fromTo(f.parentNode, { autoAlpha: 0 }, { autoAlpha: 1, duration: .06 }, s + .98));
    $$('.gs', el).forEach((g, j) => { const v = +g.dataset.score, o = { v: 0 }, ch = $('.char', g), tip = $('.tip', g), set = () => { ch.setAttribute('transform', `translate(6 0) scale(${o.v} 1) translate(-6 0)`); tip.setAttribute('transform', `translate(${6 + o.v * 488} 0)`); };
      set(); tl.to(o, { v, duration: .08 + v * .3, ease: 'none', onUpdate: set }, s + .7 + j * .08).fromTo($('.gv', g.parentNode), { autoAlpha: 0 }, { autoAlpha: 1, duration: .05 }, s + .79 + j * .08 + v * .3); });
    if ($('.sn', el)) tl.fromTo($('.sn', el), { autoAlpha: 0 }, { autoAlpha: 1, duration: .1 }, s + 1.05);
    if (i < steps.length - 1) tl.to(el, { autoAlpha: 0, duration: .1, ease: 'none' }, s + 1.38);
  });
  tl.to({}, { duration: .01 }, END);
    });
    P.x = T.x = W * .62; P.y = T.y = H * .32; light(T.x, T.y); P.y = T.y; aim();
    return () => { scene.revert(); flights = []; tl = null; seen = false; Object.assign(S, { k: 0, x: .5, y: .4, a: 1, torch: 1 }); saved.forEach(([e, v]) => { e.setAttribute('transform', v); e.style.opacity = ''; }); chips.forEach(c => { c.classList.remove('on'); c.removeAttribute('aria-current'); }); };
  }
  const toStep = (i, o) => { if (!tl) return; const st = tl.scrollTrigger; lenis.scrollTo(st.start + (st.end - st.start) * (at(i) + 1.24) / tl.duration(), o); };
  ScrollTrigger.addEventListener('refresh', () => { if (!tl) return; size(); aim(); dirty = true; });
  chips.forEach((c, i) => c.addEventListener('click', () => toStep(i, { duration: 1.1 })));
  Promise.all(['data/network.json', 'data/runs.json'].map(f => fetch(f).then(r => r.json()))).then(([n, r]) => { net = n; rec = r.recipes_run_42; if (root.classList.contains('go')) { undo = pin(); ScrollTrigger.refresh(); } }).catch(e => { console.error(e); failed = true; root.classList.remove('go'); ScrollTrigger.refresh(); });

  // Turning a phone changes every height on the page, so keep the reader's place.
  const marks = $$('.hero,.intro,.step,.lab,.works,.strikes,.run,.proof,.limits,.back'); let view = [innerWidth, innerHeight], spot = null, later;
  const turned = () => innerWidth !== view[0] || Math.abs(innerHeight - view[1]) > 120; // a phone's own bars move less than this
  function note() {
    if (turned()) return; const line = innerHeight * .3, d = $('#dark').getBoundingClientRect();
    if (tl && d.top <= line && d.bottom >= innerHeight) { const t = tl.scrollTrigger.progress * tl.duration(); let i = -1; steps.forEach((_, k) => { if (t > at(k) - .1) i = k; }); spot = { el: i < 0 ? $('.intro') : steps[i], f: 0 }; return; }
    marks.forEach(el => { const r = el.getBoundingClientRect(); if (r.height && r.top <= line) spot = { el, f: el.matches('.run') ? 0 : (line - r.top) / r.height }; });
  }
  function settle() {
    if (!turned()) return; view = [innerWidth, innerHeight]; const tall = innerHeight >= 560 && !failed;
    if (undo) undo(); undo = null; root.classList.toggle('go', tall); if (tall && net) undo = pin();
    lenis.resize(); ScrollTrigger.refresh(); if (!spot) return;
    const i = steps.indexOf(spot.el);
    if (tl && i >= 0) toStep(i, jump); else if (tl && spot.el.matches('.intro')) lenis.scrollTo('#dark', jump);
    else { const el = spot.el.getClientRects().length ? spot.el : $('.strikes'), r = el.getBoundingClientRect(); lenis.scrollTo(Math.max(0, r.top + scrollY + r.height * spot.f - (spot.f ? innerHeight * .3 : 12)), jump); }
  }
  lenis.on('scroll', () => { clearTimeout(later); later = setTimeout(note, 90); });
  addEventListener('resize', () => { clearTimeout(settle.t); settle.t = setTimeout(settle, 140); });

  // striking the first match takes you into the dark
  const night = $('.night');
  const first = striker($('.hero .strip'), (head, strip) => {
    const [hx, hy] = head(), r = strip.getBoundingClientRect(), x = r.left + hx, y = r.top + hy - 30;
    gsap.timeline({ delay: .35 }).set(night, { visibility: 'visible' }).fromTo(night, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight) * 1.05}px at ${x}px ${y}px)`, duration: .75, ease: 'power3.inOut' })
      .add(() => { lenis.scrollTo('#dark', jump); if (tl) { light(W * .62, H * .3); P.x = T.x; P.y = T.y; toured = false; dirty = true; relick(torch); } $('#h-dark').focus({ preventScroll: true }); first.reset(); wander(); })
      .fromTo(night, { autoAlpha: 1 }, { autoAlpha: 0, duration: .9, ease: 'power1.out' }, '+=.1');
  });

  // ---- the lab: the loop closes, the control loses a stick ----
  const loop = $$('.square:not(.ctl) .ls');
  loop.forEach((g, i) => gsap.from(g, { x: `+=${[60, 120, -90, -130][i]}`, y: `+=${[-90, 60, 110, -40][i]}`, rotation: `+=${[50, -70, 60, -50][i]}`, autoAlpha: 0, ease: 'power2.out', scrollTrigger: { trigger: '.squares', start: `top ${92 - i * 9}%`, end: `top ${62 - i * 9}%`, scrub: .5 } }));
  gsap.timeline({ scrollTrigger: { trigger: '.square.ctl', start: 'center 74%', end: 'center 50%', scrub: .5 } }).to('.ctl .pull', { x: '-=170', y: '+=70', rotation: '-=28', ease: 'power2.in', duration: 1 }).to('.ctl .pull', { autoAlpha: 0, duration: .25 }, .75).to('.ctl .ghost,.ctl .no', { opacity: 1, duration: .3 }, .55);

  gsap.fromTo('.ring', { scale: 13, opacity: 0 }, { scale: 1, opacity: 1, ease: 'power2.inOut', scrollTrigger: { trigger: '.share', start: 'top 80%', end: 'center 48%', scrub: .5 } }); // closes in on the one dot

  // ---- three strikes ----
  root.classList.add('play');
  const sec = $('.strikes'), runs = $$('.run'), status = $('.status'), tally = $$('.tally li'), cue = $('.two .cue b'), sub = $('.two .cue span'), after = $('.after'), again = $('.again'), skip = $('.skip-run'), stop = $('.stop'), restart = $('.restart'), aloud = $('.side .vh');
  const OPEN = 'Retrained detector on top, control below. Strike to test both.', nth = ['first', 'second', 'third']; let idx = 0, play = null, rest = null, quiet = 0;
  const setM = (m, st) => { const was = m.dataset.now; m.dataset.now = st; m.setAttribute('class', 'mt ' + st); if (st === 'lit' && was !== 'lit') { relick(m); gsap.fromTo($('.fl', m), { scale: .15, transformOrigin: '50% 96%' }, { scale: 1, duration: .6 }); } };
  const clear = r => { r.classList.remove('shown', 'open'); $$('.mt', r).forEach(m => { m.dataset.now = ''; m.setAttribute('class', 'mt'); }); gsap.set($$('.band', r), { clearProps: 'all' }); };
  const show = i => runs.forEach((r, k) => r.classList.toggle('now', k === i));
  const say = t => { status.textContent = t; };
  const hushed = () => performance.now() < quiet; // the second half of a double click must not land on whatever came next
  const btns = (...on) => { quiet = performance.now() + 600; root.classList.toggle('pick', on.includes(stop)); after.style.display = 'flex'; [again, skip, stop, restart].forEach(b => { b.hidden = !on.includes(b); }); };
  runs.forEach(clear); show(0); btns(); quiet = 0; say(OPEN);
  const narrow = matchMedia('(max-width:900px)'), home = $('.lead'), seat = () => narrow.matches ? $('.runs').append(status) : home.after(status); seat(); narrow.addEventListener('change', seat); // the words stay beside the trays
  ScrollTrigger.refresh();
  const two = striker($('.strip.two'), () => strike(), () => !hushed());
  function strike() {
    const r = runs[idx], res = tally[idx], end = r.dataset.end; clear(r); show(idx); btns(skip); aloud.textContent = ''; rest = null; cue.textContent = ''; sub.textContent = '';
    const top = innerWidth <= 900 || innerHeight < 560 ? r : sec; lenis.scrollTo(top, { offset: top === r ? -Math.min(20, innerHeight * .02) : 0, duration: .9, onComplete: () => { rest = scrollY; } });
    const cols = t => $$(`.pair[data-type="${t}"]`, r), t = gsap.timeline({ delay: .5 }); play = t;
    t.add(() => say('Both start from the same detector. This is its first test.'));
    ['A1', 'A3', 'A4', 'A6'].forEach((k, i) => t.add(() => cols(k).forEach(p => $$('.mt', p).forEach(m => setM(m, m.dataset.first === '1' ? 'lit' : 'dud'))), .35 + i * .2));
    t.add(() => { say('Now the top one is retrained, twice. The bottom one is left alone.'); }, 2.1)
      .fromTo($('.retrained .heat', r), { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: 1.3, ease: 'power1.inOut' }, 2.4).to($('.retrained .heat', r), { autoAlpha: 0, duration: .4 }, 3.8)
      .add(() => say('Both are tested again.'), 3.8);
    ['A1', 'A3', 'A4', 'A6'].forEach((k, i) => t.add(() => cols(k).forEach(p => $$('.mt', p).forEach(m => { const e = m.dataset.end; if (e === 'burnt') { gsap.timeline().to($('.fl', m), { scale: 1.55, transformOrigin: '50% 96%', duration: .5, ease: 'power2.in' }).add(() => setM(m, 'burnt')).set($('.fl', m), { scale: 1 }).fromTo(m, { y: -4 }, { y: 0, duration: .5 }); } else if (e !== m.dataset.now) setM(m, e); })), 4.2 + i * .22));
    t.add(() => say('Last, the seal comes off the two types neither has trained on.'), 5.7)
      .to($$('.band', r), { rotation: 7, y: 90, autoAlpha: 0, duration: .55, ease: 'power2.in', stagger: .12, transformOrigin: '100% 50%' }, 6.2)
      .add(() => { r.classList.add('open'); ['A5', 'A2'].forEach(k => cols(k).forEach(p => $$('.mt', p).forEach(m => setM(m, m.dataset.end)))); }, 6.9)
      .add(() => { r.classList.add('shown'); say(''); finish(res); }, 7.7)
      .fromTo($('.verdict', r), { y: 14 }, { y: 0, duration: .5, clearProps: 'transform' }, 7.7);
  }
  function finish(res) {
    const held = $('.two').contains(document.activeElement), v = $('.verdict', runs[idx]), over = v.getBoundingClientRect().bottom + 24 - (innerHeight - $('.two').offsetHeight);
    res.classList.add('struck'); relick(res); aloud.textContent = v.textContent;
    if (innerHeight >= 560 && rest !== null && Math.abs(scrollY - rest) < 40 && over > 0 && over < 320) lenis.scrollTo(scrollY + over, { duration: .8 }); // only if the reader has stayed
    gsap.fromTo($('.t-end', res), { y: -40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7 });
    idx++;
    if (idx < 3) { two.reset(true); cue.textContent = `Drag or tap the ${nth[idx]} match`; sub.textContent = idx === 1 ? 'Or stop here, with good news.' : 'One more run to go.'; two.btn.setAttribute('aria-label', `Strike the ${nth[idx]} match`); idx === 1 ? btns(stop) : btns(); if (held) focus(two.btn); }
    else { two.hide(); btns(again, restart); if (held) focus(again); }
  }
  const focus = el => el.focus({ preventScroll: true });
  skip.addEventListener('click', () => { if (hushed() || !play || play.progress() === 1) return; rest = scrollY; play.totalProgress(1); });
  stop.addEventListener('click', () => { if (hushed()) return; lenis.scrollTo('.proof', { duration: 1.2 }); focus($('#h-pr')); });
  again.addEventListener('click', () => { if (hushed()) return; root.classList.add('all'); btns(restart); ScrollTrigger.refresh(); lenis.scrollTo(runs[0], { offset: -40, duration: 1 }); focus($('.rh', runs[0])); });
  restart.addEventListener('click', () => {
    if (hushed()) return;
    idx = 0; root.classList.remove('all'); runs.forEach(clear); tally.forEach(t => t.classList.remove('struck')); show(0); two.reset(true); btns(); cue.textContent = 'Drag or tap the first match'; sub.textContent = 'Recorded results, played back.'; two.btn.setAttribute('aria-label', 'Strike the first match'); aloud.textContent = ''; say(OPEN); ScrollTrigger.refresh(); lenis.scrollTo(innerWidth <= 900 ? runs[0] : sec, { offset: innerWidth <= 900 ? -20 : 0, ...jump }); focus(two.btn);
  });

  // ---- the uncut sheet comes into register ----
  gsap.fromTo('.uncut .cp', { x: -14, y: 11 }, { x: 2.5, y: 2, ease: 'none', scrollTrigger: { trigger: '.uncut', start: 'top 95%', end: 'top 45%', scrub: .5 } });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
  if (location.hash.length > 1 && $(location.hash)) lenis.scrollTo(location.hash, { immediate: true });
  note();
})();
