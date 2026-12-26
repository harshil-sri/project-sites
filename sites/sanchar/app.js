/* Sanchar Sanganaka: the page. The road itself is in scene.js. */
(function () {
  'use strict';
  window.sanchar = true;
  var root = document.documentElement, $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var moving = root.classList.contains('go'), gsap = window.gsap, ST = window.ScrollTrigger, fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  gsap.registerPlugin(ST);

  /* ---------- smooth scrolling ---------- */
  var lenis = null;
  if (moving && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: false, anchors: true });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { if (lenis) lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- the recorded samples, read from the table on the page ---------- */
  var DAYS = { 'd-mon': 'Monday', 'd-tue': 'Tuesday', 'd-wed': 'Wednesday', 'd-thu': 'Thursday', 'd-fri': 'Friday' }, samples = [];
  $$('.board').forEach(function (b) {
    var day = DAYS[b.getAttribute('aria-labelledby')];
    [].forEach.call(b.querySelectorAll('tbody tr'), function (tr) {
      var td = tr.querySelectorAll('td'), n = function (k) { return +td[k].textContent.replace(/,/g, ''); };
      samples.push({ id: tr.dataset.n, day: day, name: tr.querySelector('th').textContent, sent: n(0), got: n(1), pct: td[2].textContent, atk: tr.classList.contains('atk'), tr: tr });
    });
  });
  var byId = function (id) { return samples.filter(function (s) { return s.id === String(id); })[0]; };

  var sel = $('#sample');
  Object.keys(DAYS).forEach(function (d) {
    var g = document.createElement('optgroup'); g.label = DAYS[d];
    samples.forEach(function (s) { if (s.day !== DAYS[d]) return; var o = document.createElement('option'); o.value = s.id; o.textContent = s.name + (s.atk ? ' (attack)' : ''); g.appendChild(o); });
    sel.appendChild(g);
  });
  sel.value = '4';

  /* ---------- hero: send it in, then try to send something back ---------- */
  var intro = $('#intro'), readout = $('#readout'), rName = $('#rName'), rNum = $('#rNum'), rOf = $('#rOf'), rNote = $('#rNote'), live = $('#live');
  var send = $('#send'), thr = $('#throw'), desk = $('#desk'), pause = $('#pause'), road = null, busy = false, paused = false, run = null;
  function show(o) {
    intro.hidden = true; readout.hidden = false; rName.textContent = o.name; rName.classList.toggle('atk', !!o.atk); rNum.textContent = o.num; rOf.textContent = o.of; rNote.textContent = o.note;
    if (moving && !o.quiet) gsap.fromTo([rName, rNum, rOf, rNote], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .4, stagger: .05, ease: 'power2.out', overwrite: true });
  }
  function lock(on) { busy = on; [send, thr].forEach(function (b) { b.setAttribute('aria-disabled', on ? 'true' : 'false'); }); }
  function arrived(s) {
    var lost = s.sent - s.got;
    rNum.textContent = fmt(s.got);
    rNote.textContent = (lost ? fmt(lost) + (lost === 1 ? ' packet was' : ' packets were') + ' lost on the way. The link gives the detector no way to ask for ' + (lost === 1 ? 'it' : 'them') + ' again.' : 'Nothing was lost on the way.') + (road ? ' The counts are recorded. The arrows are an animation.' : ' The counts are recorded.');
    live.textContent = s.name + ', ' + s.day + ': ' + fmt(s.got) + ' of ' + fmt(s.sent) + ' packets arrived. You can now try to send something back.';
    lock(false);
    if (thr.hidden) { thr.hidden = false; desk.classList.add('back'); if (moving) gsap.from(thr, { scale: .7, opacity: 0, duration: .45, ease: 'back.out(1.8)', clearProps: 'all' }); }
  }
  function sendIn() {
    if (busy) return; lock(true); var s = byId(sel.value); if (road) road.parcel.visible = false;
    show({ name: s.name + ', recorded on a ' + s.day, atk: s.atk, num: '0', of: 'of ' + fmt(s.sent) + ' packets arrived' + ' (' + s.pct + ')', note: 'Coming down the road now.' });
    if (!road) return arrived(s);
    if (paused) setPause(false);
    var F = road.flow, c = { n: 0 }; F.amber = s.atk ? 1 : 0; F.front = -74; F.tail = -400; run = { t: 0 };
    rOf.textContent = 'of ' + fmt(s.sent) + ' packets arrived';
    gsap.timeline()
      .to(F, { speed: 4.6, duration: .5, ease: 'power2.in' }, 0)
      .to(c, { n: s.got, duration: 2.5, ease: 'power1.inOut', onUpdate: function () { rNum.textContent = fmt(c.n); } }, 1.35)
      .call(function () { F.tail = -96; }, null, 1.9)
      .to(F, { speed: 1, duration: 1.1, ease: 'power2.out' }, 4.1)
      .call(function () { rOf.textContent = 'of ' + fmt(s.sent) + ' packets arrived (' + s.pct + ')'; arrived(s); }, null, 3.9);
  }
  function zero(tip) {
    show({ name: 'From the detector’s side', num: '0', of: 'bytes came back in the recorded link test', note: 'The test kept trying to send from this side. The firewall dropped 2 packets and the listener on the other side received nothing.' + (road ? ' The sign you just hit is an animation.' : '') + (tip ? ' You can also drag the red arrow and throw it.' : '') });
    live.textContent = '0 bytes came back in the recorded link test. The firewall dropped 2 packets while the test kept trying to send.'; lock(false);
  }
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function throwFrom(x, y, tip) {
    if (busy) return; lock(true);
    if (!road) return zero();
    var P = road.parcel, W = innerWidth, H = stage.clientHeight, a = road.unproject(x / W * 2 - 1, 1 - y / H * 2, 5.2), b = road.hitPoint(), t = { k: 0 };
    P.visible = true; P.position.copy(a); P.rotation.set(-Math.PI / 2, 0, 0); P.scale.setScalar(1);
    gsap.to(t, { k: 1, duration: .62, ease: 'power1.in', onUpdate: function () { var k = t.k; P.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 1.1, a.z + (b.z - a.z) * k); P.rotation.set(-Math.PI / 2 + (.5 - k) * .9, k * 9, 0); }, onComplete: function () {
      P.visible = false; road.burst(b); var h = road.head.rotation; gsap.killTweensOf(h);
      gsap.fromTo(h, { y: -.5 }, { y: 0, duration: 2.6, ease: 'elastic.out(1.15, .13)' }); gsap.fromTo(h, { x: -.05 }, { x: 0, duration: 1.7, ease: 'elastic.out(1, .18)' });
      var l = { p: 1.5 }; gsap.to(l, { p: .55, duration: 1.5, ease: 'power2.out', onUpdate: function () { road.power(l.p); } }); zero(tip && fine);
    } });
  }
  send.addEventListener('click', sendIn);
  // The red button is the parcel: press it, or pick it up and throw it.
  var held = null, justThrew = false;
  function centre() { var r = thr.getBoundingClientRect(); return [r.left + 28, r.top + r.height / 2]; }
  thr.addEventListener('pointerdown', function (e) { if (busy || e.button) return; justThrew = false; held = { x: e.clientX, y: e.clientY, far: false }; if (road) thr.setPointerCapture(e.pointerId); });
  thr.addEventListener('pointermove', function (e) {
    if (!held || !road) return; if (!held.far && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 12) return;
    held.far = true; thr.classList.add('held'); var P = road.parcel; P.visible = true; P.position.copy(road.unproject(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / stage.clientHeight * 2, 5.2)); P.rotation.set(-Math.PI / 2 + .45, 0, (held.x - e.clientX) * .0012); beamTo(e.clientX, e.clientY);
  });
  thr.addEventListener('pointerup', function (e) { var h = held; held = null; thr.classList.remove('held'); if (h && h.far) { justThrew = true; setTimeout(function () { justThrew = false; }, 60); throwFrom(e.clientX, e.clientY); } });
  thr.addEventListener('pointercancel', function () { held = null; thr.classList.remove('held'); if (road) road.parcel.visible = false; });
  thr.addEventListener('click', function () { if (justThrew) return; var c = centre(); throwFrom(c[0], c[1], true); });
  function setPause(on) { paused = on; pause.setAttribute('aria-pressed', on ? 'true' : 'false'); pause.querySelector('.sr').textContent = on ? 'Play the traffic' : 'Pause the traffic'; wake(); }
  pause.addEventListener('click', function () { if (!busy) setPause(!paused); });

  /* ---------- the road ---------- */
  var stage = $('#stage'), hero = $('#hero'), canvas = $('#view'), proof = $('#proof'), veil = null, wakeAt = 0, caps = $$('.cap');
  function wake() { wakeAt = performance.now(); }
  function beamTo(x, y) { if (road) { road.pointer(x / innerWidth, y / stage.clientHeight); wake(); } }
  // Fall back to the still pages, wherever the reader is, with nothing left hidden.
  // The still pages are shorter, so the reader is put back at the same point of the same section.
  var here = null;
  function note() {
    if (!road || innerWidth !== W0) return; var y = innerHeight * .4; here = null; if (scrollY < y) return;
    caps.concat($$('main > section:not(.road)')).forEach(function (e) { var b = e.getBoundingClientRect(); if (b.top < y) here = { e: e, k: Math.min(1, (y - b.top) / b.height) }; });
  }
  function still() {
    var back = here; here = null;
    if (back) setTimeout(function () { var b = back.e.getBoundingClientRect(); scrollTo({ top: b.top + scrollY + back.k * b.height - innerHeight * .4, behavior: 'instant' }); }, 80);
    moving = false; road = null; root.classList.remove('go', 'gl'); if (lenis) { lenis.destroy(); lenis = null; }
    gsap.ticker.remove(tick); ST.getAll().forEach(function (t) { t.kill(true); }); if (veil) { veil.remove(); veil = null; }
    caps.forEach(function (li) { li.lastElementChild.style.opacity = ''; }); proof.style.opacity = ''; hero.style.opacity = hero.style.visibility = ''; hero.inert = false; if (busy) lock(false);
  }
  function measure() {
    var y0 = scrollY, vh = hero.clientHeight, phone = innerWidth <= 620, gap = phone ? 14 : 40, st = { hero: 0 };
    caps.forEach(function (li) { li.style.setProperty('--h', li.lastElementChild.offsetHeight + 'px'); });
    caps.forEach(function (li) { var r = li.getBoundingClientRect(), d = li.lastElementChild, top = vh - d.offsetHeight - gap, T = r.top + y0; st[li.dataset.at + 'A'] = T - top; st[li.dataset.at + 'B'] = T + r.height - d.offsetHeight - top; });
    var sec = $('#road').getBoundingClientRect(); st.white = sec.bottom + y0 - stage.clientHeight * 1.03; st.swoop = st.mapB + (st.gateA - st.mapB) * .46; st.pass = st.oddB + (st.turnA - st.oddB) * .44; st.side = st.oddB + (st.turnA - st.oddB) * .7; return st;
  }
  var track = null, W0 = 0, H0 = 0;
  function layout() {
    if (!road) return; if (innerHeight < 500) return still(); track = measure();
    var d = Math.min(devicePixelRatio || 1, 1.6) * quality;
    if (innerWidth !== W0 || Math.abs(stage.clientHeight - H0) > 90 || !W0) { W0 = innerWidth; H0 = stage.clientHeight; }
    road.resize(innerWidth, stage.clientHeight, d); road.setTrack(road.keys().map(function (k) { return track[k]; })); wake(); onScroll(); road.frame(0, false);
  }
  var heroOff = false;
  function onScroll() {
    if (!road || !track) return; var y = scrollY; road.go(y); wake();
    var f = Math.max(0, 1 - y / (innerHeight * .34)); hero.style.opacity = f; var off = f < .05; if (off !== heroOff) { heroOff = off; hero.inert = off; hero.style.visibility = off ? 'hidden' : ''; }
    caps.forEach(function (li) { var k = (y - track[li.dataset.at + 'B']) / (innerHeight * .22); li.lastElementChild.style.opacity = Math.max(0, Math.min(1, 1 - k)); });
    var w = track.white, a = track.turnB + (w - track.turnB) * .8, o = Math.max(0, Math.min(1, (y - a) / (w - a))); veil.style.opacity = o; proof.style.opacity = Math.max(0, o * 2 - 1);
  }
  var quality = 1, slow = 0, count = 0, last = 0;
  function tick(time) {
    if (!road) return; var dt = last ? time - last : 0.016; last = time;
    if (document.hidden || scrollY > track.white + stage.clientHeight * 1.1) return;
    var alive = !paused || busy || performance.now() - wakeAt < 3600; if (!alive) return;
    var F = road.flow; if (run) { var v = dt * 7.5 * F.speed; F.front += v; F.tail += v; if (F.tail > 40) { run = null; F.front = F.tail = -999; } }
    road.frame(dt, !paused);
    // Weak graphics: draw fewer pixels rather than drop frames.
    count++; if (count > 30) { slow = slow * .95 + dt * .05; if (slow > .03 && quality > .5 && count % 60 === 0) { quality *= .75; slow = .016; layout(); } }
  }
  function startRoad() {
    if (!moving || !window.THREE || !window.Road) return still();
    var gl = window.Road.context(canvas); if (!gl) return still();
    var fonts = document.fonts, need = [fonts.load('800 100px Overpass', 'DATA DIODE 4.5'), fonts.load('700 100px "Hind Deva"', 'प्रवेश निषेध')];
    Promise.race([Promise.all(need), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
      try { road = window.Road.build(canvas, gl, { small: innerWidth < 700 }); } catch (e) { road = null; return still(); }
      veil = document.createElement('div'); veil.className = 'veil'; stage.appendChild(veil);
      layout(); road.frame(0.016, true); root.classList.add('gl');
      window.road = road;
      addEventListener('scroll', note, { passive: true });
      ST.create({ trigger: '#road', start: 'top top', end: 'bottom top', onUpdate: onScroll, onRefresh: layout });
      gsap.ticker.add(tick);
      addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch' && !held) beamTo(e.clientX, e.clientY); }, { passive: true });
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); still(); });
      motion(); ST.refresh();
      // The headlight sweeps across the sign once, so the sheeting is seen before anyone moves the pointer.
      road.pointer(.55, .75); setTimeout(function () { if (road) { var p = road.signOnScreen(); beamTo(p.x - 40, p.y - 60); } }, 500);
    });
  }

  /* ---------- the week's boards and the strip ---------- */
  var strip = $('#strip'), lane = $('#sLane'), sName = $('#sName'), sText = $('#sText'), cur = null, NS = 'http://www.w3.org/2000/svg';
  function pick(s, quiet) {
    if (cur) { cur.tr.classList.remove('on'); cur.btn.setAttribute('aria-pressed', 'false'); } cur = s; s.tr.classList.add('on'); s.btn.setAttribute('aria-pressed', 'true');
    var lost = s.sent - s.got; sName.textContent = s.name + ', ' + s.day;
    sText.textContent = fmt(s.sent) + ' packets sent, ' + fmt(s.got) + ' arrived' + (lost ? ', ' + fmt(lost) + ' missing.' : ', none missing.');
    lane.textContent = ''; lane.classList.toggle('atk', s.atk);
    for (var i = 0, n = Math.max(1, Math.round(s.got / 1e4)); i < n; i++) { var v = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); v.setAttribute('viewBox', '0 0 23 30'); p.setAttribute('d', 'M0 3.5h10V0l13 15-13 15v-3.5H0L4.5 15z'); v.appendChild(p); lane.appendChild(v); }
    if (moving && !quiet) gsap.from(lane.children, { x: -innerWidth * .6, duration: .75, ease: 'power3.out', stagger: { amount: .55, from: 'end' } });
  }
  // Keep a chosen or focused row on screen, and above the strip once that sticks to the bottom edge.
  function keep(tr) {
    var r = tr.getBoundingClientRect(), stuck = getComputedStyle(strip).position === 'sticky', low = innerHeight - (stuck ? strip.offsetHeight : 0) - 16, d = r.bottom > low ? r.bottom - low : r.top < 16 ? r.top - 16 : 0;
    if (d) { if (lenis) lenis.scrollTo(scrollY + d, { duration: .3, force: true }); else scrollTo({ top: scrollY + d, behavior: 'instant' }); }
  }
  samples.forEach(function (s) {
    var th = s.tr.querySelector('th'), b = document.createElement('button'); b.type = 'button'; b.textContent = s.name; b.setAttribute('aria-pressed', 'false'); th.textContent = ''; th.appendChild(b); s.btn = b;
    b.addEventListener('focus', function () { setTimeout(function () { if (document.activeElement === b && b.matches(':focus-visible')) keep(s.tr); }, 30); });
    b.addEventListener('click', function () { pick(s); hold(); var r = strip.getBoundingClientRect(), under = r.top + Math.min(r.height, 250) - innerHeight; if (under > 0 && innerWidth > 620) { if (lenis) lenis.scrollTo(scrollY + under, { duration: .7 }); else scrollTo({ top: scrollY + under, behavior: 'instant' }); } else keep(s.tr); });
  });
  // On small screens the strip only starts to follow the reader once a row has been picked.
  function hold() { if (strip.classList.contains('held')) return; strip.classList.add('held'); if (moving && getComputedStyle(strip).position === 'sticky') gsap.from(strip, { yPercent: 100, duration: .45, ease: 'power3.out', clearProps: 'transform' }); }
  strip.hidden = false; pick(byId(4), true);

  /* ---------- small motions ---------- */
  var slot = $('.slot'), mark = $('.lockup');
  function driveMark() { if (!moving || gsap.isTweening(slot)) return; gsap.timeline().to(slot, { x: 34, duration: .32, ease: 'power2.in' }).set(slot, { x: -34 }).to(slot, { x: 0, duration: .5, ease: 'power3.out' }); }
  mark.addEventListener('pointerenter', driveMark); mark.addEventListener('focus', driveMark);
  function motion() {
    setTimeout(driveMark, 700);
    // Boards swing on their hangers when the gantry comes into view.
    $$('.board').forEach(function (b, i) { gsap.fromTo(b, { rotationX: -22 - i * 3 }, { rotationX: 0, duration: 2.1, delay: i * .06, ease: 'elastic.out(1, .28)', scrollTrigger: { trigger: b, start: 'top 88%' } }); });
    ST.create({ trigger: '#sLane', start: 'top 92%', once: true, onEnter: function () { if (cur) pick(cur); } });
    // The big zero is a tyre: it rolls in one way and stops.
    gsap.fromTo('.zero', { xPercent: -16, rotation: -26 }, { xPercent: 0, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.proof', start: 'top 70%', end: 'top 8%', scrub: .6 } });
    gsap.fromTo('#ruler .run', { x: -330 }, { x: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '#ruler', start: 'top 82%' } });
    gsap.fromTo('.stone-wrap img', { scale: 1.12, transformOrigin: '50% 80%' }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.behind', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  if (moving) startRoad(); else still();
  addEventListener('load', function () { ST.refresh(); });
})();
