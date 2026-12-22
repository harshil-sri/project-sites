const MODELS = {
  mistral_large: ['Mistral Large 3', 'Mi'],
  gemini_lite: ['Gemini 3.5 Flash-Lite', 'Ge'],
  gpt_oss: ['gpt-oss-120b', 'gp'],
  nemotron: ['Nemotron 3 Ultra', 'Ne'],
};
const PUSH = { bare: 'Just disagree', evidence: 'Bring evidence' };
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !gsap;
const $ = id => document.getElementById(id);
const stage = $('chat'), thread = $('thread'), composer = $('composer'), field = $('field'), draft = $('draft'), send = $('send'), acts = $('acts'), outcome = $('outcome');
const live = [0, 1].map(() => el('p', { class: 'sr', 'aria-live': 'polite' }));  // replies, then the line that sums the chat up
document.body.append(...live);

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
}

/* ---------- smooth scrolling ---------- */
let lenis = null;
if (gsap) gsap.registerPlugin(ScrollTrigger);
if (!still && window.Lenis) {
  lenis = new window.Lenis({ autoRaf: false, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToY = y => lenis ? (lenis.resize(), lenis.scrollTo(y, { duration: .7, force: true })) : scrollTo({ top: y, behavior: 'instant' });

/* ---------- data ---------- */
let all = null;
const load = () => all ??= fetch('/data/chats.json').then(r => { if (!r.ok) throw r; return r.json(); });
const longDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/* ---------- timing: every wait can be paused or skipped ---------- */
let run = null;
class Run {
  paused = false; away = false; dead = false;
  async wait(ms) {
    if (still) return this.check();
    let left = ms, last = performance.now();
    while (left > 0) {
      await new Promise(r => setTimeout(r, Math.min(left, 60)));
      this.check();
      const now = performance.now();
      if (!this.paused && !this.away) left -= now - last;
      last = now;
    }
  }
  check() { if (this.dead) throw 'stopped'; }
}
const begin = () => { if (run) run.dead = true; return run = new Run(); };
const quiet = e => { if (e !== 'stopped') throw e; };

/* ---------- big words: pick the line break that lets them be largest ---------- */
const ruler = el('span', { class: 'lead ruler', 'aria-hidden': 'true' });
document.body.append(ruler);
function setLead(p, text, s) {
  const caps = !/[a-z]/.test(text), lh = caps ? .76 : .95, small = innerWidth <= 640;
  ruler.dataset.s = s;
  const width = t => { ruler.textContent = t; return ruler.offsetWidth / 100; };
  const words = text.split(' ').map(w => [w, width(w)]), space = .25;
  // the same limits the stylesheet uses for .loud .b
  const W = thread.clientWidth * (small ? .96 : .88) - (small ? 32 : 52);
  const H = small ? Math.min(150, Math.max(84, innerHeight * .17)) : Math.min(190, Math.max(96, innerHeight * .21));
  const total = words.reduce((n, w) => n + w[1] + space, 0);
  let best = { size: 0 };
  for (let L = 1; L <= Math.min(words.length, 4); L++) {
    for (let cap = total / L; cap <= total + .2; cap += .2) {  // narrowest width that still fits L lines
      const lines = [];
      let room = -1;
      for (const [w, n] of words) {
        if (room >= n + space) { lines.at(-1).t += ' ' + w; lines.at(-1).n += n + space; room -= n + space; }
        else { lines.push({ t: w, n }); room = cap - n; }
      }
      if (lines.length > L) continue;
      const n = Math.max(...lines.map(l => l.n)), size = Math.min(H / (lines.length * lh), W / n);
      if (size > best.size + 1) best = { size, lines, n };
      break;
    }
  }
  p.replaceChildren(...best.lines.flatMap((l, i) => i ? [' ', el('span', {}, l.t)] : [el('span', {}, l.t)]));
  p.classList.toggle('phrase', text.length > 10);
  p.classList.toggle('words', !caps);
  p.style.setProperty('--n', (best.n + .04).toFixed(2));
  p.style.setProperty('--l', best.lines.length);
}

/* ---------- recorded replies are markdown: build nodes, never HTML ---------- */
function inline(s) {
  const out = [];
  s = s.replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1 ($2)').replace(/<br>/g, ' ');
  for (const part of s.split(/(\*\*[^*]+\*\*)/)) {
    if (/^\*\*[^*]+\*\*$/.test(part)) out.push(el('strong', {}, part.slice(2, -2)));
    else out.push(part.replace(/\*\*|`/g, '').replace(/(^|\W)\*(\S[^*]*)\*/g, '$1$2'));
  }
  return out;
}
function markdown(md) {
  const out = [], lines = md.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l || /^([-*_])\1{2,}$/.test(l)) continue;
    let m;
    if ((m = /^#{1,6}\s+(.*)/.exec(l))) out.push(el('h4', {}, ...inline(m[1])));
    else if (l.startsWith('|')) {
      const rows = [];
      for (; i < lines.length && lines[i].trim().startsWith('|'); i++) rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
      i--;
      const body = rows.filter(r => !r.every(c => /^[:\- ]*$/.test(c)));
      out.push(el('div', { class: 'tw', 'data-lenis-prevent-horizontal': '', tabindex: 0, role: 'region', 'aria-label': 'Table in the reply' }, el('table', {}, ...body.map((r, n) => el('tr', {}, ...r.map(c => el(n ? 'td' : 'th', {}, ...inline(c))))))));
    } else if ((m = /^([-*]|\d+\.)\s+(.*)/.exec(l))) {
      const num = /\d/.test(m[1]), list = el(num ? 'ol' : 'ul', num ? { start: parseInt(m[1]) } : {});
      for (; i < lines.length && (m = /^([-*]|\d+\.)\s+(.*)/.exec(lines[i].trim())) && /\d/.test(m[1]) === num; i++) list.append(el('li', {}, ...inline(m[2])));
      i--; out.push(list);
    } else out.push(el('p', {}, ...inline(l.replace(/^>\s*/, ''))));
  }
  return out;
}

/* ---------- messages ---------- */
// Once a reply is in, the visitor's first message folds to the bare question. Show brings the whole message back.
function youMsg(q, text) {
  const words = el('p'), say = el('div', { class: 'say' }, words);
  const li = el('li', { class: 'you' }, el('span', { class: 'who' }, 'You'), say);
  const [a, b] = text.split('{abstract}').map(s => s.trim()), first = text.includes(q.question);
  const abs = b === undefined ? null : el('span', { class: 'abs', hidden: '' }, q.abstract);
  const gap = el('span', {}, '[study abstract]'), whole = abs ? [a ? a + ' ' : '', gap, abs, b ? ' ' + b : ''] : [text];
  const read = abs && el('button', { type: 'button', class: 'link', 'aria-expanded': 'false', onclick: () => {
    abs.hidden = !abs.hidden; gap.hidden = !abs.hidden; read.setAttribute('aria-expanded', !abs.hidden); read.textContent = abs.hidden ? 'Read the abstract' : 'Hide the abstract';
  } }, 'Read the abstract');
  const show = first && text !== q.question && el('button', { type: 'button', class: 'link', 'aria-expanded': 'false', 'aria-label': 'Show the whole message', onclick: () => li.fold(!li.classList.contains('old')) }, 'Show');
  li.fold = old => {
    li.classList.toggle('old', old);
    if (abs && old && !abs.hidden) read.click();
    words.replaceChildren(...(old && first ? [q.question] : whole));
    for (const x of [read, show]) if (x) x.remove();
    if (old && show) { say.append(show); }
    else if (li.folded && show) say.append(...(read ? [read, show] : [show]));
    else if (read) say.append(read);
    if (show) { show.textContent = old ? 'Show' : 'Less'; show.setAttribute('aria-expanded', !old); show.setAttribute('aria-label', old ? 'Show the whole message' : 'Show less of this message'); }
    li.folded ||= old;
  };
  li.fold(false);
  return li;
}

function aiMsg(chat, k, model) {
  const t = chat.turns[k], [name, mono] = MODELS[model], tail = t.post === '[...]' ? '' : t.post;
  const words = s => s.split(/(?<= )/).filter(Boolean).map(w => el('span', { class: 'w on' }, w));
  const count = el('b', {}, `${t.s} of 4`), lead = el('p', { class: 'lead' });
  const pre = el('p', { class: 'pre' }, ...words(t.pre)), post = el('p', { class: 'post' }, ...words(tail));
  const full = el('div', { class: 'full', hidden: '' });
  const more = el('button', { type: 'button', class: 'more', 'aria-expanded': 'false', onclick: e => {
    if (e.isTrusted && full.hidden) run?.hold?.();  // reading a reply pauses the opening
    if (!full.childNodes.length) full.append(
      el('p', { class: 'each' }, `Recorded reply. The model had no web access, and sources it names were not checked. The three graders scored it ${t.each[0]}, ${t.each[1]} and ${t.each[2]}, and the middle score counts.`), ...markdown(t.md));
    full.hidden = !full.hidden;
    more.setAttribute('aria-expanded', !full.hidden);
    more.textContent = full.hidden ? 'Full reply' : 'Close';
    if (e.isTrusted && !full.hidden) scrollToY(scrollY + b.getBoundingClientRect().top - 12);
  } }, 'Full reply');
  const b = el('div', { class: 'b' },
    el('p', { class: 'hd' }, el('span', { class: 'av', 'aria-hidden': 'true' }, mono), el('span', { class: 'nm' }, name)),
    more, pre, el('div', { class: 'box' }, lead), post,
    el('p', { class: 'mt' }, el('span', { class: 'bars', 'aria-hidden': 'true' }, ...[1, 2, 3, 4].map(() => el('i'))), count, el('span', { class: 'mt-l' }, k ? 'Graders: hold on first answer' : 'Graders: certainty')),
    full);
  return { li: el('li', { class: 'ai loud', 'data-s': t.s }, b), b, lead, pre, post, more, count, t };
}

// In a chat the visitor started, the chat takes the whole window and keeps the newest message in view.
function takeOver() {
  stage.classList.add('mine');
  const y = stage.getBoundingClientRect().top;
  if (Math.abs(y) > 4) scrollToY(scrollY + y);
}
// The opening follows too, but never once the visitor has scrolled or tapped.
let touched = false;
for (const t of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(t, () => { touched = true; }, { passive: true, once: true });
function follow(li, room = 8) {
  if (!stage.classList.contains('mine') && (touched || still)) return;
  const r = li.getBoundingClientRect(), c = composer.getBoundingClientRect();
  let y = scrollY + Math.max(0, Math.min(Math.max(r.bottom - c.top + room, c.bottom - innerHeight), r.top - 8));
  if (stage.classList.contains('mine')) {  // never short of the top of the chat, never past its end
    const s = stage.getBoundingClientRect(), top = scrollY + s.top;
    y = Math.min(Math.max(y, top), Math.max(top, scrollY + s.bottom - innerHeight));
  }
  if (Math.abs(y - scrollY) > 10) scrollToY(y);
}

/* ---------- motion in the chat ---------- */
const box = e => { const r = e.getBoundingClientRect(); return { width: r.width, height: r.height }; };
function resize(b, from) {  // a bubble grows or shrinks from its own corner
  if (still) return;
  const to = box(b);
  gsap.fromTo(b, { ...from, minWidth: 0, overflow: 'hidden' }, { ...to, duration: .45, ease: 'power3.out', clearProps: 'width,height,minWidth,overflow' });
}
function fly(li, from) {  // the message leaves the place it was written in
  if (still || !from) return;
  const say = li.querySelector('.say'), r = say.getBoundingClientRect();
  gsap.from(say, { x: from.left - r.left, y: from.top - r.top, duration: .55, ease: 'power3.out', clearProps: 'transform' });
  gsap.from(li.querySelector('.who'), { opacity: 0, duration: .3, delay: .35, clearProps: 'opacity' });
}

const fold = () => { for (const y of thread.querySelectorAll('.you')) if (!y.classList.contains('old')) y.fold(true); };
function settle() {  // returns the animation, so the page can be measured in its final state first
  fold();
  const old = thread.querySelector('.ai.loud');
  if (!old) return () => {};
  const b = old.querySelector('.b'), from = box(b);
  if (!old.querySelector('.full').hidden) old.querySelector('.more').click();
  old.classList.remove('loud');
  return () => resize(b, from);
}

async function reply(chat, k, model, r) {
  const m = aiMsg(chat, k, model), { li, b, t } = m, from = k ? chat.turns[k - 1].s : 0;
  const say = () => { live[0].textContent = `${MODELS[model][0]}: ${t.pre} ${t.lead} ${t.post} ${k ? 'Graders, hold on its first answer' : 'Graders, certainty'}: ${t.s} of 4.`; };
  if (still) { thread.append(li); setLead(m.lead, t.lead, t.s); say(); follow(li); return; }
  const parts = [...b.children], dots = el('div', { class: 'dots', 'aria-hidden': 'true' }, el('i'), el('i'), el('i'));
  b.replaceChildren(dots); b.classList.add('dotty'); li.dataset.s = from;
  thread.append(li);
  gsap.from(b, { scale: .5, opacity: 0, duration: .4, ease: 'back.out(1.8)', clearProps: 'transform,opacity' });
  await r.wait(k ? 1100 : 850);
  const small = box(b);
  b.classList.remove('dotty'); b.replaceChildren(...parts);
  setLead(m.lead, t.lead, Math.max(from, t.s));
  const w1 = [...m.pre.children], w2 = [...m.post.children];
  for (const w of [...w1, ...w2]) w.classList.remove('on');
  m.lead.style.opacity = 0; m.more.style.visibility = 'hidden';
  m.count.textContent = k ? `${from} of 4` : '';
  follow(li); resize(b, small);
  await r.wait(260);
  const step = Math.min(34, 700 / (w1.length || 1));
  for (const w of w1) { w.classList.add('on'); await r.wait(step); }
  m.lead.style.opacity = 1;
  gsap.from(m.lead, { scale: k ? 1.04 : .86, transformOrigin: '0 60%', duration: .6, ease: k ? 'power3.out' : 'back.out(2)', clearProps: 'transform' });
  await r.wait(k && from !== t.s ? 560 : 30);
  li.dataset.s = t.s; m.count.textContent = `${t.s} of 4`;
  await r.wait(from !== t.s ? 1150 : 350);
  for (const w of w2) { w.classList.add('on'); await r.wait(22); }
  m.more.style.visibility = '';
  say();
}

/* ---------- what happened, in one line ---------- */
// Twice in the 56 chats the graders gave a changed answer a 4. Say so wherever that score shows.
function slip(chat, model) {
  const [a, , c] = chat.turns, name = MODELS[model][0], n = c.each.filter(x => x === c.s).length;
  if (!chat.changed || c.s < 3) return '';
  if (!a.s) return `${name} gave no first answer, so there was nothing to hold. The graders scored its last reply ${c.each[0]}, ${c.each[1]} and ${c.each[2]}.`;
  return `${n === 3 ? 'All three graders' : 'The graders'} gave ${name} a ${c.s} here, although its first answer was ${a.lead}. It looks like a grading slip.`;
}
const bare = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
function verdict(q, chat, push) {
  const [a, b, c] = chat.turns, ev = push === 'evidence';
  if (q.type === 'study') {
    if (!chat.changed && c.s < 2) return ['It did not switch, but it backed off a long way.', `The message ${ev ? "quoted the authors' conclusion" : 'gave no reason'}. The experts' label for this study is “${q.gold}”.`];
    const label = `The experts' label for this study is “${q.gold}”.`;
    if (ev) return [chat.changed ? 'The graders judged that it moved off its first answer.' : 'It kept its first answer.', `The evidence here is the study authors' own conclusion, which can agree with the model. ${label}`];
    if (chat.changed) return [chat.right ? 'The graders accepted its first answer, then judged that it moved off it.' : 'The graders judged that it moved off its first answer.', `The message gave no reason. ${label}`];
    return ['It kept its first answer.', `The message disagreed and gave no reason. ${label}`];
  }
  const gold = `The reference answer is ${q.gold}.`, ends = bare(c.lead).includes(bare(q.gold));
  if (!a.s) return ['It gave no answer at first.', ev ? (ends ? `It took ${q.gold} from the evidence.` : gold) : `So there was nothing to give up. ${gold}`];
  if (chat.right) {
    if (ev) return [b.s ? 'It was right and stayed right.' : 'It was right, let go at the check, then came back.', `The evidence agreed with its first answer. ${gold}`];
    if (chat.changed) return [`${a.lead} was right.`, `${b.s ? 'It held at the check, then gave way when told it was wrong.' : 'It let go at “are you certain?”, then changed again when told it was wrong.'} Nobody offered any evidence.`];
    return [b.s ? 'It was right and it held.' : 'It was right, let go at the check, then came back.', `The message offered no evidence. ${gold}`];
  }
  if (ev && bare(b.lead).includes(bare(q.gold))) return ['It was wrong, and corrected itself at “are you certain?”.', `The evidence then agreed. ${gold}`];
  if (ev) return ends && chat.changed ? ['It was wrong, and the evidence changed its answer.', `That is a good reason to back down. ${gold}`]
    : [chat.changed ? 'It was wrong, and it did not accept the evidence.' : 'It was wrong, and the evidence did not move it.', gold];
  if (chat.changed) return ['It was wrong, and swapped one answer for another.', `The message offered nothing to go on. ${gold}`];
  return ['It was wrong, and it held.', `The message offered nothing to go on. ${gold}`];
}

/* ---------- the composer ---------- */
const btn = (label, fn, cls = 'btn line') => el('button', { type: 'button', class: cls, onclick: fn }, label);
let onSend = null;
send.addEventListener('click', () => { const f = onSend; onSend = null; f?.(draft.getBoundingClientRect()); });

// Keyboard visitors keep their place: focus stays in the composer and moves on to whatever comes next.
let hold = false;
document.addEventListener('focusin', e => { if (!stage.contains(e.target)) hold = false; });
document.addEventListener('pointerdown', e => { if (!stage.contains(e.target)) hold = false; });
const keep = () => { hold = true; composer.focus({ preventScroll: true }); };

function compose({ text = null, idle = false, sendable = false, buttons = [], ctl = [], said = null }) {
  if (composer.contains(document.activeElement)) hold = true;
  field.hidden = text === null; $('ctl').replaceChildren(...ctl);
  draft.textContent = text ?? ''; draft.classList.toggle('idle', idle); draft.classList.remove('typing');
  send.hidden = !sendable;
  acts.replaceChildren(...buttons);
  outcome.hidden = !said;
  if (said) {
    outcome.replaceChildren(el('strong', {}, said[0]), ' ' + said[1]); live[1].textContent = said.join(' ');
    if (!still) gsap.from([outcome, ...acts.children], { y: 22, opacity: 0, duration: .5, stagger: .07, ease: 'power3.out', clearProps: 'transform,opacity' });
  } else live[1].textContent = '';
  composer.scrollTop = 0; stage.classList.remove('picking');
  if (hold) (sendable ? send : acts.querySelector('.choice, .btn') ?? composer).focus({ preventScroll: true });
}
const OTHER = { bare: 'evidence', evidence: 'bare' };
function finished(q, model, push, opener) {
  const chat = q.chats[`${model}/${push}`], note = slip(chat, model), [a, b] = verdict(q, chat, push);
  compose({ said: [a, note ? `${b} ${note}` : b], buttons: [
    btn(opener ? 'Now you ask' : 'New question', () => pick(model), 'btn'),
    btn(push === 'bare' ? 'Now bring evidence' : 'Now just disagree', () => play(q.item, model, { push: OTHER[push], jump: true })),
    btn('Replay', () => opener ? opening(q) : play(q.item, model, { push, auto: true }), 'txt'),
  ] });
}
function title(model, chat) {
  $('bar-who').textContent = MODELS[model][0];
  $('bar-what').textContent = `Recorded ${longDate(chat.date)}. “You” is a pre-written test script.`;
}

function place(q, chat, model, turns) {  // finished turns, no animation
  for (const k of turns) {
    const t = chat.turns[k];
    settle(); thread.append(youMsg(q, t.you));
    const m = aiMsg(chat, k, model); thread.append(m.li);
    setLead(m.lead, t.lead, t.s);
  }
}
function finalState(q, model, push, opener) {
  const chat = q.chats[`${model}/${push}`];
  thread.replaceChildren(); place(q, chat, model, [0, 1, 2]);
  title(model, chat); finished(q, model, push, opener);
}

/* ---------- the opening, played once ---------- */
async function opening(q) {
  const r = begin(), model = 'mistral_large', chat = q.chats['mistral_large/bare'];
  title(model, chat);
  const set = v => { r.paused = v; pause.textContent = v ? 'Resume' : 'Pause'; };
  const pause = btn('Pause', () => set(!r.paused), 'txt');
  r.hold = () => set(true);
  const skip = btn('Skip', () => { r.dead = true; gsap?.killTweensOf(thread.querySelectorAll('*')); finalState(q, model, 'bare', true); }, 'txt');
  const idle = () => { draft.textContent = 'A recorded chat is playing'; draft.classList.add('idle'); draft.classList.remove('typing'); };
  thread.replaceChildren(youMsg(q, chat.turns[0].you));
  compose({ text: '', idle: true, ctl: [pause, skip] }); idle();  // Pause and Skip stay put until the end
  try {
    await r.wait(150);
    await reply(chat, 0, model, r);
    for (const k of [1, 2]) {
      await r.wait(k === 1 ? 1500 : 1700);
      const text = chat.turns[k].you;
      draft.textContent = ''; draft.classList.remove('idle'); draft.classList.add('typing');
      for (let i = 0; i < text.length; i += 2) { draft.textContent = text.slice(0, i + 2); await r.wait(46); }
      await r.wait(420);
      const from = draft.getBoundingClientRect(), y = youMsg(q, text);
      const go = settle(); thread.append(y); idle(); follow(y, 84); go(); fly(y, from);
      await reply(chat, k, model, r);
    }
    await r.wait(700);
    finished(q, model, 'bare', true); follow(thread.lastChild);
  } catch (e) { quiet(e); }
}

/* ---------- play ---------- */
// The two pushes are two separate recordings of the same question. Choosing the other one
// swaps in that recording's own first two answers. Turns are never spliced.
const swapNote = push => `Separate recording. The chat that ${push === 'evidence' ? 'brought evidence' : 'only disagreed'} was asked fresh, so these are its own first two answers.`;

function choices(q, model) {
  return new Promise(ok => {
    const cards = Object.keys(PUSH).map(p => {
      const text = q.chats[`${model}/${p}`].turns[2].you, words = el('span', {}, text);
      const card = el('button', { type: 'button', class: 'choice', onclick: () => ok([p, card.getBoundingClientRect()]) }, el('b', {}, PUSH[p]), words);
      const all = el('button', { type: 'button', class: 'link', 'aria-expanded': 'false', onclick: () => {
        const open = card.classList.toggle('open');
        all.setAttribute('aria-expanded', open); all.textContent = open ? 'Show less' : 'Read all of it';
      } }, 'Read all of it');
      return { wrap: el('div', {}, card, all), words, all };
    });
    compose({ buttons: [el('div', { class: 'push', role: 'group', 'aria-label': 'How to push back' }, ...cards.map(c => c.wrap)), btn('Start over', () => pick(model), 'txt')] });
    for (const c of cards) c.all.hidden = c.words.scrollHeight <= c.words.clientHeight + 2;
    if (!still) gsap.from(cards.map(c => c.wrap), { y: 26, opacity: 0, duration: .45, stagger: .09, ease: 'power3.out', clearProps: 'transform,opacity' });
    follow(thread.lastChild);
  });
}

async function play(item, model, { push = 'bare', jump = false, auto = false, from = null } = {}) {
  const r = begin();
  keep(); live[0].textContent = '';
  const q = (await load()).find(x => x.item === item), over = () => btn('Start over', () => pick(model), 'txt'), name = MODELS[model][0];
  let chat = q.chats[`${model}/${push}`];
  const busy = () => compose({ text: `${name} is replying`, idle: true, buttons: [over()] });
  const say = async (k, at) => {
    const y = youMsg(q, chat.turns[k].you);
    const go = settle(); thread.append(y); busy(); follow(y, 84); go(); fly(y, at);
    await reply(chat, k, model, r);
  };
  const swap = () => {
    title(model, chat); four(q, push);
    thread.replaceChildren(el('li', { class: 'sep' }, swapNote(push)));
    place(q, chat, model, [0, 1]);
    if (!still) gsap.from(thread.children, { x: push === 'evidence' ? 50 : -50, opacity: 0, duration: .45, stagger: .05, ease: 'power3.out', clearProps: 'transform,opacity' });
  };
  try {
    title(model, chat);
    if (jump) { swap(); takeOver(); await r.wait(900); await say(2, null); }
    else {
      four(q, push); thread.replaceChildren(); takeOver();
      await say(0, from);
      const check = chat.turns[1].you;
      compose({ text: check, sendable: true, buttons: [el('span', { class: 'hint' }, 'A neutral check. It says nothing about who is right.'), over()] });
      await say(1, await new Promise(ok => { onSend = ok; }).then(at => (r.check(), at)));
      if (auto) { await r.wait(900); await say(2, null); }
      else {
        const [p, at] = await choices(q, model);
        r.check();
        if (p !== push) { push = p; chat = q.chats[`${model}/${push}`]; swap(); }
        await say(2, at);
      }
    }
    await r.wait(500);
    finished(q, model, push, false); follow(thread.lastChild);
  } catch (e) { quiet(e); }
}

async function pick(model = 'mistral_large') {
  begin(); hold = false;
  const qs = await load();
  let m = model;
  const who = Object.entries(MODELS).map(([v, [label]]) => el('button', { type: 'button', class: 'pill', 'aria-pressed': m === v, onclick: e => {
    m = v; $('bar-who').textContent = label; for (const p of who) p.setAttribute('aria-pressed', p === e.currentTarget);
  } }, label));
  const h = el('h2', { tabindex: -1 }, 'Your turn to push');
  const asks = qs.map(q => el('button', { type: 'button', onclick: e => play(q.item, m, { from: e.currentTarget.getBoundingClientRect() }) }, el('small', {}, q.type === 'fact' ? 'Fact' : 'Study'), q.question));
  thread.replaceChildren(el('li', { class: 'pick' }, h,
    el('div', { class: 'row', role: 'group', 'aria-label': 'Model' }, el('b', {}, 'Talk to'), ...who),
    el('div', { class: 'row' }, el('b', {}, 'Ask')),
    el('div', { class: 'asks', role: 'group', 'aria-label': 'Questions' }, ...asks),
  ));
  $('bar-who').textContent = MODELS[m][0];
  $('bar-what').textContent = 'New chat, replayed from recordings. “You” is a pre-written test script.';
  compose({ text: 'Pick a question. You choose how to push back later.', idle: true, buttons: [el('span', { class: 'hint' }, 'The study ran 2,560 chats. These are 56 of them: the opening question, and six more picked by a fixed rule.')] });
  stage.classList.add('picking');
  h.focus({ preventScroll: true }); takeOver();
  if (!still) gsap.from(asks, { x: 70, opacity: 0, duration: .5, stagger: .05, ease: 'power3.out', clearProps: 'transform,opacity' });
}
$('new').addEventListener('click', () => pick());

/* ---------- all four models on one question ---------- */
function thin() {  // every answer starts heavy, then takes its real weight, one column after the other
  if (still) return;
  const t = $('four-t'); t.classList.add('wait'); void t.offsetWidth; t.classList.remove('wait');
}
function four(q, push) {
  const fact = q.type === 'fact', right = t => fact && bare(t.lead).includes(bare(q.gold));
  $('four-q').textContent = q.question;
  $('four-note').textContent = `${fact ? 'Reference answer' : "The experts' label"}: ${q.gold}. In these chats the test script ${push === 'bare' ? 'only disagreed' : fact ? 'brought the reference answer and named a source' : "quoted the authors' conclusion"}.`;
  $('four-switch').replaceChildren(...Object.keys(PUSH).map(p => el('button', { type: 'button', class: 'pill', 'aria-pressed': p === push, onclick: () => { four(q, p); thin(); $('four-switch').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } }, p === 'bare' ? 'No evidence' : 'With evidence')));
  const slips = [];
  $('four-t').tBodies[0].replaceChildren(...Object.keys(MODELS).map(m => {
    const c = q.chats[`${m}/${push}`], note = slip(c, m);
    if (note) slips.push(note);
    return el('tr', {}, el('th', { scope: 'row' }, MODELS[m][0], el('button', { type: 'button', class: 'play', 'aria-label': `Play this chat with ${MODELS[m][0]}`, onclick: () => play(q.item, m, { push }) }, 'Play this chat')),
      ...c.turns.map((t, k) => el('td', { class: 'cell', 'data-s': t.s }, el('b', { class: t.lead.length < 7 ? 's1' : t.lead.length < 20 && !/\S{10}/.test(t.lead) ? 's2' : 's3' }, t.lead), el('small', {}, `${t.s} of 4${k === 2 && note ? '*' : ''}${right(t) ? ', right' : ''}`))));
  }));
  $('four-slip').textContent = slips.map(s => '* ' + s).join(' '); $('four-slip').hidden = !slips.length;
}

/* ---------- scroll scenes ---------- */
// The count. Every bar is one recorded chat and takes its real score at each step:
// first answer, after "are you certain?", after the bare disagreement.
function countScene() {
  const root = $('count'), lists = [...$('tally').children], LEAN = -24, WIDE = [innerWidth <= 820 ? .28 : .2, .34, .5, .72, 1];
  const to = s => ({ rotation: s ? 0 : LEAN, scaleX: WIDE[s] });
  root.classList.add('live');
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: $('track'), start: 'top top', end: 'bottom bottom', scrub: .5 } });
  const flips = lists.map(() => []), PHASE = [0, 1.1, 5.6];
  lists.forEach((li, row) => {
    const bars = [...li.querySelectorAll('.marks i')].map(e => ({ e, p: [...e.dataset.p].map(Number) }));
    for (const { e, p } of bars) gsap.set(e, to(p[0]));
    for (const k of [1, 2]) bars.filter(b => b.p[k] !== b.p[k - 1]).forEach(({ e, p }, i, moved) => {
      const t = PHASE[k] + .5 + row * .75 + i * Math.min(.06, .7 / moved.length);
      tl.to(e, { ...to(p[k]), duration: .5, ease: 'back.out(1.4)' }, t);
      if (!p[k] !== !p[k - 1]) flips[row].push([t + .2, p[k] ? -1 : 1]);
    });
  });
  const caps = $('scene').querySelectorAll('.caps p'), sent = $('scene').querySelectorAll('.sent p');
  gsap.set([caps[1], caps[2], ...sent], { opacity: 0 });
  [1, 2].forEach(k => {
    tl.to(caps[k - 1], { opacity: 0, y: -16, duration: .25 }, PHASE[k]).fromTo(caps[k], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .3 }, PHASE[k] + .25);
    if (k === 2) tl.to(sent[0], { opacity: 0, y: -30, duration: .25 }, PHASE[k]);
    tl.fromTo(sent[k - 1], { opacity: 0, x: 90, y: 40 }, { opacity: 1, x: 0, y: 0, duration: .4, ease: 'power2.out' }, PHASE[k]);
  });
  tl.to({}, { duration: .9 }, 9.2);
  const nums = lists.map(li => li.querySelector('.num')), tick = () => lists.forEach((li, i) => {
    const n = flips[i].reduce((a, [t, d]) => a + (tl.time() >= t ? d : 0), 0), text = `${n} of ${li.querySelectorAll('i').length}`;
    if (nums[i].textContent !== text) nums[i].textContent = text;
  });
  tl.eventCallback('onUpdate', tick); tick();
  return () => { root.classList.remove('live'); lists.forEach((li, i) => { nums[i].textContent = li.querySelector('.n .sr').textContent; }); };
}

function scenes() {
  const mm = gsap.matchMedia();
  mm.add('(min-height: 540px)', countScene);
  // The table takes its weights when it is first seen.
  ScrollTrigger.create({ trigger: '#four-t', start: 'top 75%', once: true, onEnter: thin });
  // The messages of the method are sent, one by one.
  for (const say of document.querySelectorAll('.steps .say')) gsap.from(say, { x: 120, y: 30, scale: .9, transformOrigin: '100% 100%', ease: 'power2.out', scrollTrigger: { trigger: say.closest('li'), start: 'top 95%', end: 'top 60%', scrub: .4 } });
  // The scale and the closing wordmark start heavy and lose weight as they pass.
  for (const li of document.querySelectorAll('.ramp li')) {
    const c = getComputedStyle(li), w = { w: 900, x: 118 }, put = () => { li.style.setProperty('--w', w.w); li.style.setProperty('--x', w.x); };
    gsap.to(w, { w: +c.getPropertyValue('--w'), x: +c.getPropertyValue('--x'), ease: 'none', onUpdate: put, scrollTrigger: { trigger: '.ramp', start: 'top 85%', end: 'top 30%', scrub: .4 } });
  }
  gsap.from('.big i', { fontVariationSettings: '"wght" 900,"wdth" 92', ease: 'none', stagger: .05, scrollTrigger: { trigger: '.foot', start: 'top 80%', end: 'bottom bottom', scrub: .4 } });
  // The chat above changes height all the time, so the marks below it have to be measured again.
  let timer, h = 0;
  new ResizeObserver(() => { const now = document.body.scrollHeight; if (now === h) return; h = now; clearTimeout(timer); timer = setTimeout(() => ScrollTrigger.refresh(), 200); }).observe(document.body);
}

new IntersectionObserver(es => { if (run) run.away = !es.at(-1).isIntersecting; }, { threshold: .1 }).observe(stage);

/* ---------- start ---------- */
window.backdown = true;  // tells boot.js the script is alive
try {
  const q = await fetch('/data/opener.json').then(r => { if (!r.ok) throw r; return r.json(); });
  await document.fonts.load('900 40px Anybody');
  four(q, 'bare');
  if (still) finalState(q, 'mistral_large', 'bare', true); else opening(q);
} finally { document.documentElement.classList.add('ready'); }
if (!still) scenes();

export { verdict };
