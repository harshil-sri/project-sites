// Writes ../index.html and the logo files. Run: node build/make.mjs
import fs from 'node:fs';
import * as p from './parts.mjs';
import { INK as I } from './art.mjs';
const out = f => new URL('../' + f, import.meta.url), R = p.lab.recipes_run_42, runs = p.lab.caught_out_of_2;
const logo = (h, cls = '') => `<svg class="mark ${cls}" viewBox="0 0 64 64" aria-hidden="true">${p.mark(h)}</svg>`;

const STEPS = {
  A1: ['Account takeover', 'Someone else is using the victim’s account. Alongside a few small, ordinary payments, drawn in brown, ₹80,000 goes to a second account, which sends ₹70,000 on to an outside bank.', 'The one drawn here is the second. It was caught, so its fraud is alight. The first was made harder on purpose.'],
  A3: ['Card testing', 'A thief checks that a stolen card works before using it. One account sends tiny amounts, each under one rupee, to three different shops.', 'Both scored close to zero. The first was also made harder on purpose.'],
  A4: ['Laundering by fan-in', 'Five accounts pay one collector. The collector also sends ₹1,60,000 to a second account, itself one of the five, and ₹1,40,000 leaves that account for an outside bank.', 'Both reached 0.29 and stopped short of the line.'],
  A6: ['Merchant fraud', 'The recipe is called a fake storefront. In the payments, it is four accounts all paying into one.', 'Both scored close to zero.'],
  A5: ['Laundering by scatter-gather', 'One account splits its money across four others. Each keeps a cut and passes the rest to the same final account.', ''],
  A2: ['Synthetic identity', 'A batch of invented people open accounts and pay each other, to look as if they have a past. They form loose pairs, with no ring to spot.', ''],
};
const step = (a, i) => { const r = R.find(x => x.id === a), [h, t, note] = STEPS[a];
  return `<li class="step" data-type="${a}"><div class="card">${p.label(a)}</div><div class="say"><h3>${h}</h3><p>${t}</p></div><div class="draw">${p.figure(a, 'wide')}${p.figure(a, 'tall')}</div>${r.held_out ? `<div class="score held"><p><strong>Still sealed.</strong> The detector never trained on this type. It was tested once, at the very end, so there is no first score to show. The three runs below open it.</p></div>` : `<div class="score"><p class="st"><b>Run 42, recorded:</b> how suspicious the first detector found two of these, from 0 to 1</p><ol><li class="key" aria-hidden="true">0.50 and up is caught</li>${r.first_detector_scores.map((s, k) => p.gauge(s.score, s.caught, k ? 'Second' : 'First')).join('')}</ol><p class="sn">${note}</p></div>`}</li>`; };

const RUN = {
  42: ['First match', 'It caught.', 'With retraining, the detector ended up catching three attack types that the control missed: fan-in, merchant fraud and scatter-gather.', 'lit'],
  7: ['Second match', 'No difference.', 'The bank and its payments were generated afresh, and both detectors ended level. The first detector was already catching fan-in and merchant fraud.', 'dud'],
  123: ['Third match', 'It backfired.', 'The first detector caught both card tests. After retraining it caught neither. The control, left alone, still caught both.', 'burnt'],
};
const DIFF = { 42: ['A4', 'A6', 'A5'], 7: [], 123: ['A3'] };
const run = k => `<article class="run" id="run-${k}" data-run="${k}" data-end="${RUN[k][3]}"><h3 class="rh" tabindex="-1">${RUN[k][0]}: run ${k}</h3><div class="trays">${p.tray(k, 'retrained')}<ul class="types">${p.ORDER.map(a => `<li data-type="${a}"${DIFF[k].includes(a) ? ' class="diff"' : ''}><span>${p.SHORT[a].replace('-', '-<wbr>')}</span></li>`).join('')}</ul>${p.tray(k, 'control')}</div><p class="verdict"><strong>${RUN[k][1]}</strong> ${RUN[k][2]}</p></article>`;

const cell = (k, c, a) => ({ ...runs[k][c].last_check, ...runs[k][c].held_out })[a];
const table = `<table><caption>Attacks caught out of two at the end of each run</caption><thead><tr><th rowspan="2" scope="col">Attack</th>${[42, 7, 123].map(k => `<th colspan="2" scope="colgroup">Run ${k}</th>`).join('')}</tr><tr>${[42, 7, 123].map(() => '<th scope="col">Retrained</th><th scope="col">Control</th>').join('')}</tr></thead><tbody>${p.ORDER.map(a => `<tr${a === 'A5' ? ' class="cutoff"' : ''}><th scope="row">${p.SHORT[a]}${a === 'A5' || a === 'A2' ? ' <small>held out</small>' : ''}</th>${[42, 7, 123].map(k => ['retrained', 'control'].map(c => { const v = cell(k, c, a), d = DIFF[k].includes(a); return `<td class="${v ? 'y' : 'n'}${d ? ' d' : ''}">${v}</td>`; }).join('')).join('')}</tr>`).join('')}</tbody></table>`;

const loopStick = (x, y, r, cls = '') => `<g class="ls ${cls}" transform="translate(${x} ${y}) rotate(${r}) scale(.8)"><use href="#big-fresh"/></g>`;
const square = ctl => { const lb = (x, y, t, an, c = '') => `<text class="sq ${c}" x="${x}" y="${y}" text-anchor="${an}">${t}</text>`;
  return `<svg class="square${ctl ? ' ctl' : ''}" viewBox="0 0 440 400" role="img" aria-label="${ctl ? 'The control: the same square of matches with the retraining stick pulled out.' : 'A closed square of four matches: attack, detect, retrain, check.'}">${loopStick(356, 62, 90)}${loopStick(372, 338, 180)}${ctl ? `<path class="ghost" d="M116,344H352V364H116Z" fill="none" stroke="${I.cream}" stroke-width="2.5" stroke-dasharray="8 7"/>` : ''}${loopStick(96, 354, 270, 'pull')}${loopStick(80, 78, 0)}
${lb(226, 40, 'Attack', 'middle')}${lb(394, 206, 'Detect', 'start')}${ctl ? lb(234, 392, 'Never retrained', 'middle', 'no') : lb(226, 392, 'Retrain', 'middle')}${lb(58, 206, 'Check', 'end')}</svg>`; };

const share = `<svg class="share" viewBox="0 0 480 300" role="img" aria-label="A field of 3,980 dots. One of them is yellow."><defs><pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.9" fill="${I.soot}"/></pattern></defs><path d="M0,0H480V294H360V300H0Z" fill="url(#dots)"/><path d="M330,186h6v6h-6z" fill="${I.red}"/><circle class="ring" cx="333" cy="189" r="15" fill="none" stroke="${I.yellow}" stroke-width="2.5"/><circle cx="333" cy="189" r="3.4" fill="${I.yellow}"/></svg>`;
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prometheus: a lab that attacks its own fraud detector</title>
<meta name="description" content="Prometheus attacks its own fraud detector on a synthetic bank, retrains it, and checks whether that helped. Over three recorded runs it helped once, changed nothing once and did harm once. Team project led by Harshil Srivastav.">
<link rel="canonical" href="https://prometheus.harshil-sri.in/">
<meta property="og:type" content="website"><meta property="og:url" content="https://prometheus.harshil-sri.in/">
<meta property="og:title" content="Prometheus: three matches, one caught"><meta property="og:description" content="A lab that attacks its own fraud detector on a synthetic bank, retrains it, and checks whether that helped.">
<meta property="og:image" content="https://prometheus.harshil-sri.in/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A matchbox label with three matches: one alight, one unlit, one burnt out.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${I.red}">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preload" href="fonts/rozha-one.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css">
<script src="boot.js"></script>
<script defer src="vendor/gsap.min.js"></script><script defer src="vendor/ScrollTrigger.min.js"></script><script defer src="vendor/Draggable.min.js"></script><script defer src="vendor/lenis.min.js"></script><script defer src="app.js"></script>
</head>
<body>
<a class="skip" href="#strikes">Skip to the three matches</a>
${p.sprite}
<div class="night" aria-hidden="true"></div>
<header class="top"><a class="brand" href="#top" aria-label="Prometheus, back to the top">${logo('currentColor')}<span>Prometheus</span></a><nav aria-label="Links"><a href="https://github.com/harshil-sri/prometheus">Code</a><a href="https://harshil-sri.in">Harshil Srivastav</a></nav></header>
<main id="top">
<section class="hero" aria-labelledby="h1">
  <div class="frame" aria-hidden="true"></div>
  <h1 id="h1"><span>Three matches.</span> <span>One caught.</span></h1>
  <div class="emblem">${p.medallion()}</div>
  <p class="what">Prometheus is a lab built around a synthetic bank. It attacks its own fraud detector, retrains it, and checks whether that helped.</p>
  <p class="who1"><strong>Over three recorded runs, retraining helped once, changed nothing once and did harm once.</strong> <span>Team project of five, led by Harshil Srivastav.</span></p>
  <div class="strip" id="strip"><p class="cue"><b>Drag or tap the match to strike it</b><span>It lights the way in.</span></p><a class="enter" href="#dark">Go to the attacks</a><button class="loose" type="button" aria-label="Strike the match and go into the dark bank"><svg viewBox="-40 -40 460 80" aria-hidden="true"><g transform="rotate(-90)"><use href="#big-fresh"/></g></svg><span class="fire" aria-hidden="true"><svg viewBox="-70 -190 150 240"><use class="fl" href="#flame"/></svg></span></button></div>
</section>

<section class="dark" id="dark" aria-labelledby="h-dark">
  <div class="stage">
    <canvas id="net" aria-hidden="true"></canvas>
    <svg class="torch" viewBox="-80 -190 170 540" aria-hidden="true"><use class="fl" href="#flame"/><use href="#big-lit"/></svg>
    <div class="intro"><h2 id="h-dark" tabindex="-1">Every match in here is a payment.</h2>
      <p>This is a corner of a synthetic bank, picked because the attacks are in it: 195 accounts and shops, two outside banks and 900 payments. The head of each match lies at the end that gets paid.</p>
      <p class="lit"><strong>The yellow ones are fraud.</strong> They are far rarer in the whole bank. Move the light to find them, then scroll to see how each kind works.</p><p class="still"><strong>Fraud is drawn in pale wood with a red head.</strong> Ordinary payments are brown. Fraud is far rarer in the whole bank.</p>
      <p class="rec">The payments and scores below are recorded from run 42, one of three. The other two differed.</p></div>
    <ol class="steps">${p.ORDER.map(step).join('')}</ol>
    <nav class="chips" aria-label="Attack types">${p.ORDER.map(a => `<button type="button" data-type="${a}"><span>${p.SHORT[a]}</span></button>`).join('')}</nav>
  </div>
</section>

<section class="lab" id="lab" aria-labelledby="h-lab">
  <h2 id="h-lab">Every run was done two ways.</h2>
  <p class="under">The control is not part of the public code. For this re-run the retraining step was switched off and nothing else was changed.</p>
  <div class="squares"><figure>${square(false)}<figcaption><b>The loop.</b> Attack the detector. Record what it misses. Retrain it on newly made attacks. Attack it again.</figcaption></figure><figure>${square(true)}<figcaption><b>The control.</b> The same starting bank and the same routine, with one stick pulled out. If it improves just as much, retraining gets no credit.</figcaption></figure></div>
  <div class="works">
    <div class="bank"><p class="big">63,679</p><p>payments in run 42’s bank before the first test. <strong>Sixteen of them were fraud.</strong></p>${share}<p class="cap">One yellow dot in 3,980. That is the same share.</p></div>
    <div class="models"><h3>Four models, one score</h3><ul><li><b>XGBoost</b> decision trees over the facts of each payment</li><li><b>A graph neural network</b> who pays whom</li><li><b>An LSTM</b> the sender’s recent payments, in order</li><li><b>An autoencoder</b> learns ordinary payments and flags what does not fit</li></ul><p>A small fifth model blends the four into one score from 0 to 1. An attack counts as caught when any of its payments scores 0.50 or more.</p><div class="sim"><h3>A bank with nobody in it</h3><p>The bank is a simulator. 2,000 accounts draw a regular income and spend it on each other and at 100 merchants, over 200 time steps. The attacks come from rules and templates. No language model writes them.</p></div></div>
  </div>
</section>

<section class="strikes" id="strikes" aria-labelledby="h-st">
  <div class="side"><h2 id="h-st">Does retraining work?<span class="ask"> Strike and see.</span></h2>
    <p class="lead">Each match is one recorded run of the lab, done with retraining and without. Each stick in a tray is one attack, two per type. It lights if the detector caught it.</p>
    <p class="status" aria-live="polite"></p><p class="vh" aria-live="polite"></p>
    <ol class="tally" aria-label="Matches struck so far">${[42, 7, 123].map(k => `<li data-run="${k}"><svg viewBox="-70 -186 160 520" aria-hidden="true"><use class="t-fresh" href="#big-fresh"/><g class="t-end">${RUN[k][3] === 'lit' ? '<use class="fl" href="#flame"/>' : RUN[k][3] === 'burnt' ? '<use href="#smoke"/>' : ''}<use href="#big-${RUN[k][3]}"/></g></svg><span><b>Run ${k}</b><i>${{ lit: 'helped', dud: 'no difference', burnt: 'did harm' }[RUN[k][3]]}</i></span></li>`).join('')}</ol>
    <p class="seeds">The numbers are random seeds, used to generate each bank. The re-run used these three, and all three are here.</p>
  </div>
  <div class="runs">${[42, 7, 123].map(run).join('')}</div>
  <div class="strip two"><p class="cue"><b>Drag or tap the first match</b><span>Recorded results, played back.</span></p><button class="loose" type="button" aria-label="Strike the first match"><svg viewBox="-40 -40 460 80" aria-hidden="true"><g transform="rotate(-90)"><use href="#big-fresh"/></g></svg><span class="fire" aria-hidden="true"><svg viewBox="-70 -190 150 240"><use class="fl" href="#flame"/></svg></span></button><div class="after"><button type="button" class="b again">Show all three together</button><button type="button" class="b quiet skip-run">Skip to the result</button><button type="button" class="b quiet stop">Stop here</button><button type="button" class="b quiet restart">Start again</button></div></div>
</section>

<section class="proof" aria-labelledby="h-pr">
  <h2 id="h-pr" tabindex="-1">Stop after the first match and you would believe it.</h2>
  <p class="find">The retrained detector ended in the same place all three times. What changed was where it started. In run 42 the first detector was poor, so retraining looked like a rescue. In run 123 it could already catch card testing, and retraining lost that.</p>
  <div class="sheet">${table}<p>Scatter-gather and synthetic identity were scored once, at the end. Synthetic identity was never caught, in any run.</p><p>In the first check after retraining in run 123, both sides faced the very same two card tests. The control caught both and the retrained detector caught neither.</p></div>
  <div class="limits"><h3>What three matches cannot tell you</h3><ul>
    <li>Each type was tested with two attacks from the same template, so 2 of 2 is weak evidence.</li>
    <li>There are three runs, all on a synthetic bank. Nothing here was tried on real payments.</li>
    <li>False alarms were not measured. A detector that simply flags more would look better on this page.</li>
    <li>Account takeover went from 1 of 2 to 2 of 2 with and without retraining, so retraining gets no credit for it.</li>
    <li>The two sides did not always face identical attacks. Retraining adds payments to the bank, so some later attacks differ. In run 42, takeover, fan-in and merchant fraud differed, and scatter-gather was identical.</li>
    <li>In run 123 the control stopped after one check, because it was already catching all four types it trains on.</li>
    <li>A simple rule picks what to retrain on. It does not study the attacks that were missed.</li>
    <li>The four models did not pull equal weight. In run 42 the LSTM scored close to zero on every attack.</li></ul></div>
</section>
</main>
<footer class="back"><div class="made"><h2>Made by a team of five, led by Harshil Srivastav.</h2>
  <p>Harshil built the first scaffold and wrote most of the bank simulator and the rule-based attack generator. Prometheus was entered in the Mastercard Innovation Challenge, with no result to claim.</p>
  <p class="links"><a class="b" href="https://github.com/harshil-sri/prometheus">Read the code</a><a class="b line" href="https://harshil-sri.in">More by Harshil</a></p></div>
  <div class="uncut" aria-hidden="true">${p.ORDER.map(a => p.label(a, 'mini').replace(/role="img" aria-label="[^"]*"/, '')).join('')}</div>
  <p class="fine">Every account, shop and payment is made up by a simulator. Results are from a re-run of the public code in December 2026. The control is the same code with the retraining step switched off. Built with XGBoost, PyTorch, PyTorch Geometric and scikit-learn. Typefaces: Rozha One and Anek Latin. The labels are original drawings.</p>
</footer>
</body>
</html>
`;
fs.writeFileSync(out('index.html'), html.replace(/<g class="seal"/g, '<g class="seal"'));
const svg = (body, s = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${s}${body}</svg>\n`;
fs.writeFileSync(out('logo.svg'), svg(p.mark(I.red, '#e6b765')));
fs.writeFileSync(out('favicon.svg'), svg(`<g transform="translate(32 33) scale(.93) translate(-32 -32)">${p.mark(I.red)}</g>`, `<rect width="64" height="64" rx="10" fill="${I.soot}"/>`));
console.log('index.html', Math.round(html.length / 1024), 'kB');
