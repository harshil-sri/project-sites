// Quorum: the building, the scroll scene, the hill. Replies come from data/page.json, which is cut down from data/run.json.
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, go = root.classList.contains('go') && !!(window.gsap && window.ScrollTrigger && window.Lenis);
  if (!go) root.classList.remove('go');
  window.quorum = true;
  const g = window.gsap, still = !go;
  // where each small building sits on the hill picture: left, top, width, height in percent
  const WIDE = [[20.74,71.96,7.4,19.05],[29.19,71.96,7.39,19.05],[37.64,71.96,7.39,19.05],[46.1,71.96,7.39,19.05],[54.55,71.96,7.39,19.05],[63.0,71.96,7.39,19.05],[71.45,71.96,7.39,19.05],[24.05,44.29,6.77,17.45],[31.79,44.29,6.77,17.45],[39.54,44.29,6.77,17.45],[47.28,44.29,6.77,17.45],[55.03,44.29,6.77,17.45],[62.78,44.29,6.77,17.45],[70.52,44.29,6.76,17.45],[28.66,20.9,6.24,16.11],[35.81,20.9,6.24,16.11],[42.95,20.9,6.24,16.11],[50.1,20.9,6.24,16.11],[57.25,20.9,6.24,16.11],[64.4,20.9,6.24,16.11]], TALL = [[4.15,81.72,20.89,12.9],[27.25,81.72,20.88,12.9],[50.35,81.72,20.88,12.9],[73.46,81.72,20.87,12.9],[9.43,61.81,19.1,11.81],[30.57,61.81,19.1,11.81],[51.72,61.81,19.1,11.81],[72.87,61.81,19.1,11.81],[11.32,45.0,17.6,10.89],[30.81,45.0,17.6,10.89],[50.31,45.0,17.6,10.89],[69.8,45.0,17.6,10.89],[15.31,30.63,16.32,10.1],[33.39,30.63,16.32,10.1],[51.48,30.63,16.31,10.1],[69.56,30.63,16.31,10.1],[16.55,18.2,15.21,9.42],[33.41,18.2,15.21,9.42],[50.27,18.2,15.2,9.42],[67.14,18.2,15.2,9.42]];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const stage = $('.stage'), world = $('.world'), front = $('.front'), hill = $('.hill'), map = $('.hillmap');
  const phoneL = $$('.world .phone-light'), lapL = $$('.world .laptop-light'), pSlips = $('.phone-slips'), lSlips = $('.laptop-slips'), bubble = $('.bubble');
  const capA = $('.tube-a .capsule'), capB = $('.tube-b .capsule'), verdict = $('.verdict'), sel = $('#q'), desk = $('.desk'), sw = $('.desk .switch');
  let Q = [];

  /* light: the hero and the scroll scene both ask for it, k says who decides */
  const lamp = { hp: 0, hl: 0, sp: 1, sl: 0, k: 0 };
  const setLamps = () => { const p = lamp.hp + (lamp.sp - lamp.hp) * lamp.k, l = lamp.hl + (lamp.sl - lamp.hl) * lamp.k; phoneL.forEach(e => { e.style.opacity = p; }); lapL.forEach(e => { e.style.opacity = l; }); };
  const flick = (o, key, to, at, tl) => to ? tl.to(o, { [key]: .75, duration: .07, onUpdate: setLamps }, at).to(o, { [key]: .15, duration: .08, onUpdate: setLamps }, at + .07).to(o, { [key]: 1, duration: .32, ease: 'power2.out', onUpdate: setLamps }, at + .17) : tl.to(o, { [key]: 0, duration: .28, ease: 'power2.in', onUpdate: setLamps }, at);

  /* words */
  const biggest = a => Math.max(...a.map(v => a.filter(x => x === v).length));
  const how = (q, rule) => { const n = biggest(q[rule].g.slice(0, 4)); return { n, a: (n / 4).toFixed(2) }; };
  const mark = q => q.correct === true ? 'Marked right.' : q.correct === false ? 'Marked wrong: it is ' + q.expected.toLowerCase().replace(/ place$/, '{ place}') + '.' : 'Not marked{: conventions differ}.';
  // words in {braces} show on roomy screens only, words in [brackets] on small ones only
  const own = q => { const g = q.answer.g.slice(0, 4), m = biggest(g); return g.find(v => g.filter(x => x === v).length === m); };
  function say(q, rule) {
    const { n, a } = how(q, rule), up = q[rule].route !== 'local';
    if (rule === 'exact') return [n === 1 ? 'No two {of the 4 phone replies }match{ word for word}.' : `${n} of 4 {phone replies }match{ word for word}.`, `${a} {is under}[misses] the 0.85 bar, so the laptop woke and {its reply }won. ${mark(q)}`];
    return up ? [`${n} of 4 {phone replies give the same answer}[agree].`, `${a} {is under}[misses] the 0.85 bar, so the laptop {still }wakes and ${own(q) === q.answer.g[4] ? 'agrees' : '{its answer }wins'}. ${mark(q)}`] : ['All 4 {phone replies give the same answer}[agree].', `1.00 clears the 0.85 bar, so the laptop sleeps. ${mark(q)}`];
  }
  const put = (e, t) => { t.split(/(\{[^}]*\}|\[[^\]]*\])/).forEach(x => { const k = '{['.indexOf(x[0]); if (x) e.append(k < 0 ? x : el('span', k ? 'less' : 'more', x.slice(1, -1))); }); return e; };
  const speak = (q, rule) => { const [b, t] = say(q, rule); verdict.replaceChildren(put(el('b'), b)); put(verdict, ' ' + t); };

  /* the building in the hero */
  let cur = 0, rule = 'exact', tl = null;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const ABC = 'ABCDEFG', BRIEF = { 'William Shakespeare': 'Shakespeare', 'Leonardo da Vinci': 'da Vinci', 'About 300,000 km/s': '300,000 km/s', 'No single number': 'No one number', 'Both at the same time': 'Same time' }, brief = r => BRIEF[r.c] || cap(r.c);
  const pen = document.createElement('canvas').getContext('2d');
  // the biggest type, in metres of the building, that keeps every word of a label whole inside a slip
  const fit = (t, most) => { pen.font = '100px "Young Serif",Georgia,serif'; return Math.min(most, .69 / Math.max(...t.split(' ').map(w => pen.measureText(w).width / 100))); };
  function slip(r, size) {
    const li = el('li', 'slip'), ln = el('div', 'ln'), n = Math.min(5, Math.max(1, Math.round(Math.log2(r.n / 3)))), t = brief(r), b = el('b', '', t); for (let i = 0; i < n; i++) { const x = el('i'); x.style.width = (i === n - 1 ? 38 + r.n * 17 % 42 : 80 + r.n * 7 % 12) + '%'; ln.append(x); }
    b.style.setProperty('--f', Math.min(size, t.length < 3 ? .3 : .19).toFixed(3)); b.style.setProperty('--fs', size.toFixed(3)); li.append(ln, el('em'), b); return li;
  }
  // on small screens the slips are tiny: show the words when all of them can be read, and otherwise only the letter of the group
  function hang(q) {
    const u = world.offsetWidth / 22, size = Math.min(...q.r.map(r => fit(brief(r), .42))), small = innerWidth <= 700, ok = small ? size * u >= 8.8 && q.r.every(r => brief(r).split(' ').length < 3) : q.r.every(r => Math.min(size, brief(r).length < 3 ? .3 : .19) * u >= 8), make = r => slip(r, size); // one size for all seven
    world.classList.toggle('letters', !ok); pSlips.replaceChildren(...q.r.slice(0, 4).map(make)); lSlips.replaceChildren(...q.r.slice(4).map(make));
  }
  function paint(q) { [...pSlips.children, ...lSlips.children].forEach((e, i) => { const k = q[rule].g[i]; e.className = 'slip t' + k + (rule === 'exact' && i === q.exact.keep ? ' kept' : ''); $('em', e).textContent = ABC[k]; }); world.classList.toggle('by-exact', rule === 'exact'); world.classList.toggle('by-answer', rule === 'answer'); }
  function finish(q) { hang(q); paint(q); const up = q[rule].route !== 'local'; lamp.hp = 1; lamp.hl = up ? 1 : 0; setLamps(); lSlips.style.visibility = up ? 'visible' : 'hidden'; bubble.textContent = q.final; bubble.style.visibility = 'visible'; speak(q, rule); }
  const swing = (t, els, at, step) => { t.fromTo(els, { yPercent: -45, autoAlpha: 0, rotation: i => i % 2 ? 9 : -9 }, { yPercent: 0, autoAlpha: 1, duration: .3, ease: 'power2.out', stagger: step }, at).to(els, { rotation: 0, duration: 1.1, ease: 'elastic.out(1.1,.32)', stagger: step }, at + .16); };
  function send(t, at) { // the question goes up the tube
    const H = capA.parentNode.clientHeight, h = capA.clientHeight || 20; t.set([capA, capB], { visibility: 'visible' }, at).fromTo(capA, { y: h }, { y: -H, duration: .5, ease: 'power2.in' }, at).fromTo(capB, { y: h * 1.3 }, { y: -capB.parentNode.clientHeight + h, duration: .34, ease: 'power3.out' }, at + .55); return at + .82; }
  function ret(t, at) { const H = capA.parentNode.clientHeight; t.to(capB, { y: capB.clientHeight * 1.3, duration: .25, ease: 'power2.in' }, at).to(capA, { y: 0, duration: .5, ease: 'bounce.out' }, at + .3); return at + .7; }
  function play(i) {
    cur = i; const q = Q[i]; if (still) return finish(q);
    if (tl) tl.kill(); hang(q); const P = [...pSlips.children], L = [...lSlips.children], up = q[rule].route !== 'local';
    g.set([P, L, bubble], { autoAlpha: 0 }); lSlips.style.visibility = 'visible'; g.set([capA, capB], { visibility: 'hidden' }); verdict.replaceChildren(el('b', '', 'The phone answers 4 times.'), ' Each slip is one recorded reply.');
    tl = g.timeline(); if (lamp.hl) flick(lamp, 'hl', 0, 0, tl); if (!lamp.hp) flick(lamp, 'hp', 1, 0, tl);
    swing(tl, P, .25, .17); tl.add(() => paint(q), 1.35);
    let at = 1.75; if (up) { tl.add(() => { const a = how(q, rule); verdict.replaceChildren(el('b', '', a.n + ' of 4 match, and the bar is 0.85.'), ' The question goes upstairs.'); if (a.n === 1) verdict.firstChild.textContent = 'No two match, and the bar is 0.85.'; }, at); at = send(tl, at + .15); flick(lamp, 'hl', 1, at, tl); swing(tl, L, at + .25, .17); at = ret(tl, at + 1.5); }
    tl.add(() => { bubble.textContent = q.final; speak(q, rule); }, at).fromTo(bubble, { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .35, ease: 'back.out(1.8)' }, at);
  }
  function flip(to) {
    const q = Q[cur], was = q[rule].route !== 'local'; rule = to; sw.setAttribute('aria-checked', to === 'answer'); const up = q[rule].route !== 'local'; if (still) return finish(q);
    if (tl) tl.progress(1).kill(); const all = [...pSlips.children, ...lSlips.children]; tl = g.timeline();
    tl.to(all, { scaleY: 0, duration: .13, stagger: .025, ease: 'power2.in' }, 0).add(() => { paint(q); speak(q, rule); }).to(all, { scaleY: 1, duration: .4, stagger: .025, ease: 'back.out(1.7)' });
    if (was && !up) { tl.to(lSlips.children, { yPercent: -60, autoAlpha: 0, duration: .25, stagger: .05, ease: 'power2.in' }, .55); flick(lamp, 'hl', 0, .75, tl); tl.set([capA, capB], { visibility: 'hidden' }, .8); }
    if (!was && up) { lSlips.style.visibility = 'visible'; const at = send(tl, .5); flick(lamp, 'hl', 1, at, tl); swing(tl, lSlips.children, at + .2, .1); }
  }

  /* the hill */
  const tall = matchMedia('(max-width:700px),(max-width:900px) and (orientation:portrait)'), lights = $('.lights'), houses = $('.houses'), hsw = $('.hill .switch'), cnt = $('.count b'), tip = $('.tip'); let hrule = 'exact', bulbs = [], ht = null;
  function build() {
    const R = tall.matches ? TALL : WIDE, f = tall.matches ? 2 : 1, src = 'url(img/hill' + (f > 1 ? '-t' : '') + '-laptop.webp)'; lights.replaceChildren(); houses.replaceChildren(); bulbs = [];
    Q.forEach((q, i) => {
      const [x, y, w, h] = R[i], X = x - w * .03, Y = y - h * .03, W = w * 1.06, H = h * .55, b = el('i'), li = el('li'), bt = el('button', '', '');
      Object.assign(b.style, { left: X + '%', top: Y + '%', width: W + '%', height: H + '%', backgroundImage: src, backgroundSize: 1e4 / W * f + '% ' + 1e4 / H + '%', backgroundPosition: (X + 50 * (f - 1)) / (100 * f - W) * 100 + '% ' + Y / (100 - H) * 100 + '%', opacity: q[hrule].route === 'local' ? 0 : 1 });
      Object.assign(li.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }); bt.type = 'button'; bt.append(el('span', '', i + 1)); bt.setAttribute('aria-label', `Question ${i + 1}: ${q.q}`); bt.addEventListener('click', () => open(i)); const show = () => hint(i, bt); bt.addEventListener('pointerenter', show); bt.addEventListener('focus', show); bt.addEventListener('pointerleave', unhint); bt.addEventListener('blur', unhint);
      li.append(bt); lights.append(b); houses.append(li); bulbs.push(b);
    });
  }
  const unhint = () => tip.classList.remove('on');
  function hint(i, bt) { const q = Q[i], r = bt.getBoundingClientRect(), s = hill.getBoundingClientRect(); tip.replaceChildren(el('b', '', q.q), q[hrule].route === 'local' ? 'Stayed on the phone.' : 'Woke the laptop.'); const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.transform = `translate(${Math.max(12, Math.min(s.width - w - 12, r.left - s.left + r.width / 2 - w / 2))}px,${r.top - s.top - h - 12}px)`; tip.classList.add('on'); }
  function flipHill(to) {
    hrule = to; hsw.setAttribute('aria-checked', to === 'answer'); hill.classList.toggle('ans', to === 'answer'); hill.classList.add('used'); unhint(); const n = Q.filter(q => q[to].route === 'local').length;
    if (still) { bulbs.forEach((b, i) => { b.style.opacity = Q[i][to].route === 'local' ? 0 : 1; }); cnt.textContent = n; return; }
    if (ht) ht.kill(); ht = g.timeline(); const c = { v: +cnt.textContent }, ch = bulbs.filter((b, i) => Q[i].answer.route === 'local'); if (to === 'answer') ch.reverse();
    ch.forEach((b, i) => { const at = .1 + i * .075; if (to === 'answer') ht.to(b, { opacity: .3, duration: .05 }, at).to(b, { opacity: .8, duration: .06 }, at + .05).to(b, { opacity: 0, duration: .3, ease: 'power2.out' }, at + .11); else ht.to(b, { opacity: .7, duration: .05 }, at).to(b, { opacity: .2, duration: .06 }, at + .05).to(b, { opacity: 1, duration: .25 }, at + .11); });
    ht.to(c, { v: n, duration: 1.25, ease: 'none', onUpdate: () => { cnt.textContent = Math.round(c.v); } }, .1).fromTo(cnt, { scale: 1.18 }, { scale: 1, duration: .5, ease: 'power3.out' }, 1.35);
  }

  /* one question, read in full */
  const sheet = $('.sheet'), box = $('.sheetin'); let lenis = null, at = 0;
  function fill(i) {
    at = i; const q = Q[i], hd = el('div', 'shead'), mk = (t, f, l) => { const b = el('button', '', t); b.type = 'button'; if (l) b.setAttribute('aria-label', l); b.addEventListener('click', f); return b; };
    hd.append(el('p', '', `Question ${i + 1} of 20`), mk('\u2190', () => { fill((i + 19) % 20); $$('.shead button')[0].focus(); }, 'Previous question'), mk('\u2192', () => { fill((i + 1) % 20); $$('.shead button')[1].focus(); }, 'Next question'), mk('Close', () => sheet.close()));
    const h = el('h2', '', q.q); h.id = 'sh'; const parts = [hd, h];
    [['exact', 'Exact words, how the public code works'], ['answer', 'The answer, our what-if']].forEach(([r, t]) => { const d = el('div', 'res'), s = say(q, r); d.append(el('b', '', t)); put(d, s[0] + ' ' + s[1]); if (r === 'exact' && biggest(q.exact.g.slice(0, 4)) === 1 && biggest(q.exact.g.slice(4)) === 1) d.append(' No two laptop replies matched either, so it won on 1 of 3 against 1 of 4.'); parts.push(d); });
    const list = (from, to) => { const ol = el('ol'); q.r.slice(from, to).forEach((r, j) => { const li = el('li'), k = q[hrule].g[from + j], d = el('div'); li.append(el('i', 'k' + k, ABC[k]), d); d.append(el('b', '', cap(r.c))); if (r.t) d.append(r.t + (r.m ? ' \u2026' : '')); ol.append(li); }); return ol; };
    parts.push(el('h3', '', 'Upstairs, the laptop'), list(4, 7), el('h3', '', 'Downstairs, the phone'), list(0, 4));
    parts.push(el('p', 'small', (hrule === 'exact' ? 'Same letter and colour: the same reply, word for word. ' : 'Same letter and colour: the same answer. ') + 'The large words are our short reading of each reply.' + (i === 7 ? ' The replies to this question are not quoted, because one of them made a false claim about a real person.' : ' Below them is how the model\u2019s reply starts. Replies can contain mistakes.')));
    box.replaceChildren(...parts); box.scrollTop = 0;
  }
  function open(i) { fill(i); unhint(); sheet.showModal(); if (lenis) lenis.stop(); if (!still) g.from(sheet, tall.matches ? { yPercent: 100, duration: .4, ease: 'power3.out', clearProps: 'transform' } : { xPercent: 100, duration: .4, ease: 'power3.out', clearProps: 'transform' }); }
  sheet.addEventListener('close', () => { if (lenis) lenis.start(); const b = $$('button', houses)[at]; if (b) b.focus({ preventScroll: true }); });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

  /* rain */
  function rain() {
    const c = $('.rain'), x = c.getContext('2d'), b = $('.rainbtn'); let on = true, seen = true, D = [], w, h;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = front.clientWidth; h = front.clientHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); D = Array.from({ length: Math.min(110, w / 9 | 0) }, () => ({ x: Math.random() * w * 1.1, y: Math.random() * h, s: .5 + Math.random() })); };
    size(); addEventListener('resize', size); new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(front);
    g.ticker.add((t, dt) => { if (!on || !seen) return; x.clearRect(0, 0, w, h); if (cam.t > 3.6) return; x.lineCap = 'round'; for (const p of D) { p.y += dt * .62 * p.s; p.x -= dt * .05 * p.s; if (p.y > h) { p.y = -30; p.x = Math.random() * w * 1.1; } x.globalAlpha = .1 + .2 * (p.s - .5); x.strokeStyle = '#ffe6d6'; x.lineWidth = p.s * .9; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x + 1.5 * p.s, p.y - 17 * p.s); x.stroke(); } });
    b.addEventListener('click', () => { on = !on; if (!on) x.clearRect(0, 0, w, h); b.textContent = on ? 'Stop the rain' : 'Start the rain'; b.setAttribute('aria-pressed', !on); });
  }

  /* scroll scene */
  const cam = { t: 0 }, veil = $('.veil'); let K = [], M = {};
  function measure() {
    g.set([world, map], { clearProps: 'transform' }); const W = stage.clientWidth, H = stage.clientHeight, u = world.offsetWidth / 22, l0 = world.offsetLeft, t0 = world.offsetTop, small = W <= 900, m = $$('li', houses)[0];
    const zu = small ? W / 4.7 : Math.min(W / 7.6, H * .62 / 3.15), fx = small ? -1.15 : Math.min(-1.1 + W * .27 / zu, 7.9 - W / 2 / zu);
    const both = small ? Math.min(W / 5, H / 8.4) : Math.min(W / 9, H / 7.3);
    M = { u, l0, t0, W, H, mx: map.offsetLeft, my: map.offsetTop, qx: m.offsetLeft + m.offsetWidth / 2, qy: m.offsetTop + m.offsetHeight, qw: m.offsetWidth };
    K = [{ x: 0, y: 3.5, s: u, ax: l0 + 14 * u, ay: t0 + 6.7 * u }, { x: fx, y: small ? -.15 : -.12, s: zu, ax: W / 2, ay: H }, { x: fx, y: 7, s: zu, ax: W / 2, ay: small ? 62 : 0 }, { x: small ? -.2 : Math.min(0, 7.9 - W / 2 / both), y: 3.45, s: both, ax: W / 2, ay: H / 2 }, { x: 0, y: 0, s: M.qw / 8.4, ax: M.mx + M.qx, ay: M.my + M.qy }];
    const pl = $('.b1 .plate'); stage.style.setProperty('--under', pl.offsetTop + pl.offsetHeight + 34 + 'px'); // first card row on phones: plate, gap, pin and the later 10px lift
    frame();
  }
  const ez = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, mix = (a, b, t) => a + (b - a) * t;
  // soften the street's ends only when they would show
  const ends = far => world.classList.toggle('ends', far || world.offsetLeft > 0 || world.offsetLeft + world.offsetWidth < stage.clientWidth);
  function frame() {
    const i = Math.min(3, Math.floor(cam.t)), f = ez(Math.min(1, cam.t - i)), a = K[i], b = K[i + 1]; const s = Math.exp(mix(Math.log(a.s), Math.log(b.s), f)); const G = i === 3 ? (s - a.s) / (b.s - a.s) : f;
    // follow the building's own centre line so a zoom never wanders
    const px = q => q.ax - (q.x) * q.s, py = q => q.ay + (q.y) * q.s; const X = mix(px(a), px(b), G), Y = mix(py(a), py(b), G), z = s / M.u; // X,Y: where the foot of the building is on screen
    const v = i === 3 ? 1 + .23 * Math.min(1, f / .55) : 1; // the small buildings are a little taller for their width
    world.style.transform = cam.t < .0005 ? 'none' : `translate(${X - 14 * s - M.l0}px,${Y - 10.2 * s * v - M.t0}px) scale(${z},${z * v})`;
    // on narrow screens a strip of sky covers the roof sign, which is too big to read there and would fight the words
    if (M.W <= 900) { const c = cam.t; veil.style.opacity = Math.max(0, Math.min(1, c < 2 ? (c - .35) / .4 : (3.16 - c) / .16)); veil.style.clipPath = `inset(0 0 ${Math.max(0, M.H - (Y - 6.93 * s * v))}px 0)`; } else veil.style.opacity = 0;
    // the hill is drawn early, faint and behind the building, so the pull-out does not stutter
    const r = i === 3 ? f : cam.t >= 4 ? 1 : 0; const o = Math.max(0, Math.min(1, (r - .01) / .1)); map.style.opacity = Math.max(.01, o); world.style.opacity = 1 - Math.max(0, Math.min(1, (r - .5) / .22)); front.style.visibility = 'visible';
    { const c = K[3], e = i === 3 ? { s, X, Y } : { s: c.s, X: px(c), Y: py(c) }, k = e.s * 8.4 / M.qw; map.style.transform = cam.t >= 4 ? 'none' : `translate(${e.X - M.qx * k - M.mx}px,${e.Y - M.qy * k - M.my}px) scale(${k})`; }
    ends(cam.t > 3.001); hill.style.pointerEvents = cam.t > 3.98 ? 'auto' : 'none'; hill.classList.toggle('here', cam.t > 3.98);
  }
  function scene() {
    g.registerPlugin(ScrollTrigger); lenis = new Lenis({ lerp: .12, anchors: false }); lenis.on('scroll', ScrollTrigger.update); g.ticker.add(t => lenis.raf(t * 1000)); g.ticker.lagSmoothing(0);
    const B1 = $$('.b1 .card'), B2 = $$('.b2 .card'), marks = $$('.b1 mark'), tags = $$('.beat .tag'); const col = ['#ffd978', '#ffb09c', '#a8dcc0', '#ffd978'];
    measure(); g.set(marks, { backgroundSize: '0% 46%' }); g.set(tags, { autoAlpha: 0 }); g.set('.s2', { autoAlpha: 0 }); g.set('.hillhead,.hillhint,.houses', { opacity: 0 });
    const t = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.scene', start: 'top top', end: () => '+=' + ($('.scene').offsetHeight - innerHeight), scrub: .5, onRefreshInit: measure, onRefresh: frame, onUpdate: s => { const away = s.progress > .012; if (away !== desk.inert) { desk.inert = away; if (away && tl) tl.progress(1); } } } });
    const move = (to, d, at) => t.to(cam, { t: to, duration: d, onUpdate: frame }, at), light = (v, d, at) => t.to(lamp, { ...v, duration: d, onUpdate: setLamps }, at), beat = (b, at, on) => t.set(b, { visibility: on ? 'visible' : 'hidden' }, at);
    const drop = (c, at, st) => t.fromTo(c, { y: () => -innerHeight * .75, rotation: i => i % 2 ? 5 : -5 }, { y: 0, duration: 4, ease: 'power2.out', stagger: st }, at).to(c, { rotation: 0, duration: 3, ease: 'back.out(3)', stagger: st }, at + 2.4);
    t.to('.rainbtn', { autoAlpha: 0, duration: 1 }, 84).to('.hero-copy,.desk', { autoAlpha: 0, y: -40, duration: 3.500 }, .3).to('.slips,.bubble,.capsule:not(.ride)', { opacity: 0, duration: 2 }, .3); light({ k: 1 }, 3, 1); move(1, 9, 1);
    t.to('.front', { '--deskfade': 0, duration: 2 }, 1);
    beat('.b1', 6, 1); t.from('.b1 .plate', { autoAlpha: 0, y: -30, duration: 2.500 }, 6); drop(B1, 7.500, .9); t.to(marks, { backgroundSize: '100% 46%', duration: 2, stagger: .5 }, 15);
    t.to('.s1', { autoAlpha: 0, duration: 1.2 }, 22).to('.s2', { autoAlpha: 1, duration: 1.2 }, 23); t.to($$('.b1 .tag'), { autoAlpha: 1, duration: 1 }, 23.500); B1.forEach((c, i) => t.to(c, { backgroundColor: col[i], duration: 1.500 }, 23.500 + i * .4)); t.to([B1[0], B1[3]], { y: 14, scale: 1.04, duration: 2, ease: 'power2.out' }, 26).to([B1[1], B1[2]], { y: -10, scale: .965, duration: 2, ease: 'power2.out' }, 26);
    t.to(B1, { y: () => -innerHeight, duration: 4, stagger: .3, ease: 'power2.in' }, 34).to('.b1 .plate', { autoAlpha: 0, y: -40, duration: 2 }, 35.500); beat('.b1', 39.500, 0);
    t.set('.ride', { visibility: 'visible' }, 35).fromTo('.tube-a .ride', { y: 0 }, { y: () => -capA.parentNode.clientHeight, duration: 4.500, ease: 'power1.in' }, 36).fromTo('.tube-b .ride', { y: () => capB.clientHeight * 1.3 }, { y: () => capB.clientHeight - capB.parentNode.clientHeight, duration: 1.600, ease: 'power2.out' }, 40.200);
    move(2, 8, 36); light({ sp: .12 }, 3, 40); light({ sl: .7 }, .5, 41); light({ sl: .15 }, .5, 41.500); light({ sl: 1 }, 1.500, 42);
    beat('.b2', 42, 1); t.from('.b2 .plate', { autoAlpha: 0, y: 30, duration: 2.500 }, 43); drop(B2, 43.500, .8); t.to($$('.b2 .tag'), { autoAlpha: 1, duration: 1 }, 50).to(B2, { backgroundColor: '#a9cbf2', duration: 1.500 }, 50);
    t.to(B2, { y: () => -innerHeight * .7, duration: 3.500, stagger: .3, ease: 'power2.in' }, 56).to('.b2 .plate', { autoAlpha: 0, duration: 1.500 }, 56.500); beat('.b2', 61, 0);
    move(3, 6, 58); light({ sp: 1 }, 3, 60); beat('.b3', 61, 1); t.from('.strip.up', { x: () => -innerWidth, duration: 4, ease: 'power3.out' }, 61).from('.strip.dn', { x: () => innerWidth, duration: 4, ease: 'power3.out' }, 61.800).from('.b3 .plate', { autoAlpha: 0, duration: 2 }, 63.500).from('.strip em', { backgroundColor: '#d8452f00', color: '#2a1d3f', duration: 1.500, stagger: .8 }, 67);
    t.to('.strip,.b3 .plate', { autoAlpha: 0, duration: 2 }, 76); beat('.b3', 78.500, 0); move(4, 12, 77.500);
    t.to('.hillhead,.hillhint,.houses', { opacity: 1, duration: 2 }, 88).to({}, { duration: 12 }, 90);
    document.fonts.ready.then(() => ScrollTrigger.refresh()); addEventListener('load', () => ScrollTrigger.refresh());
    // anchors: the hill lives inside the pinned scene, so go to the moment it has arrived
    const st = t.scrollTrigger; const goTo = h => { const y = h === '#hill' ? st.start + (st.end - st.start) * .93 : h === '#top' ? 0 : null; if (y !== null) lenis.scrollTo(y, { duration: 1.6 }); else lenis.scrollTo(h); };
    if (location.hash === '#hill') Promise.all([document.fonts.ready, new Promise(ok => document.readyState === 'complete' ? ok() : addEventListener('load', ok))]).then(() => { ScrollTrigger.refresh(); if (scrollY < 40) lenis.scrollTo(st.start + (st.end - st.start) * .93, { immediate: true, force: true }); });
    document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); goTo(a.getAttribute('href')); if (a.classList.contains('skip')) setTimeout(() => hsw.focus({ preventScroll: true }), 1700); } });
    // tabbing into the hill from anywhere else takes you to it
    hill.addEventListener('focusin', () => { if (cam.t < 3.98) { stage.scrollTop = 0; lenis.scrollTo(st.start + (st.end - st.start) * .93, { immediate: true, force: true }); } });
    $$('.slips2').forEach(o => g.from(o.children, { yPercent: -70, autoAlpha: 0, rotation: i => i % 2 ? 12 : -12, duration: .9, ease: 'back.out(1.6)', stagger: .09, scrollTrigger: { trigger: o.parentNode, start: 'top 62%' }, delay: o.classList.contains('dn') ? 0 : .45 }));
    if (innerWidth > 900) rain();
  }

  Promise.all([fetch('data/page.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), document.fonts.load('100px "Young Serif"').catch(() => {})]).then(([d]) => {
    Q = d.questions; sel.replaceChildren(...Q.map((q, i) => { const o = el('option', '', `${i + 1}. ${q.q}`); o.value = i; return o; })); build(); tall.addEventListener('change', () => { build(); if (go) ScrollTrigger.refresh(); });
    desk.addEventListener('submit', e => { e.preventDefault(); play(+sel.value); }); sel.addEventListener('change', () => play(+sel.value));
    sw.addEventListener('click', () => flip(rule === 'exact' ? 'answer' : 'exact')); hsw.addEventListener('click', () => flipHill(hrule === 'exact' ? 'answer' : 'exact'));
    // each written line also works as a button for a mouse or a finger; the switch stays the one keyboard control
    [[sw, () => rule, flip], [hsw, () => hrule, flipHill]].forEach(([b, now, set]) => $$('.way', b.parentNode).forEach((w, i) => w.addEventListener('click', () => { const to = i ? 'answer' : 'exact'; if (now() !== to) set(to); })));
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; if (tl) tl.progress(1).kill(); finish(Q[cur]); });
    lamp.hp = lamp.hl = 0; setLamps(); if (go) { scene(); if (scrollY < 40) setTimeout(() => { if (tl) return; if (cam.t === 0) play(0); else finish(Q[0]); }, 500); else finish(Q[0]); } else { finish(Q[0]); ends(false); addEventListener('resize', () => ends(false)); }
  }).catch(() => { root.classList.remove('go', 'js'); verdict.textContent = 'The recorded replies did not load. Please refresh the page.'; $('.askrow').hidden = true; });
})();
