// Turns guides.json into plain HTML. No scripts are needed to read or use any page.
import { drawCover, titleSize } from './covers.mjs';
export const SITE = 'https://guides.harshil-sri.in';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
export const count = n => WORDS[n] || String(n);

const LOGO = `<svg class="mark" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><path d="M0 11h64v8H0z" fill="#0b3d2c"/><g class="leaf-b"><path d="M32 5h14a7 7 0 0 1 7 7v37H32z" fill="#8f1f10"/></g><g class="leaf-f"><path d="M17 5h20a7 7 0 0 1 7 7v48L27.500 48.500 11 60V11a6 6 0 0 1 6-6z" fill="#f0442c"/><path d="M27.500 17a10.500 10.500 0 0 1 0 21z" fill="#fff4dd"/><path d="M27.500 17a10.500 10.500 0 0 0 0 21z" fill="#ffb822"/></g></svg>`;
const PEG = `<svg class="peg" viewBox="0 0 24 56" width="24" height="56" aria-hidden="true"><g class="peg-l"><path d="M4 1h6.500v50L7 55 3 50V4z" fill="#ffb822"/><path d="M4 1h2.500v53L3 50V4z" fill="#ffd676"/></g><g class="peg-r"><path d="M13.500 1H20l1 3v46l-4 5-3.500-4z" fill="#e79a00"/></g><path d="M1 21.500h22M1 25.500h22" stroke="#0b3d2c" stroke-width="2.200" stroke-linecap="round"/></svg>`;
const ROPE = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="r1" d="M0 0Q50 200 100 0" vector-effect="non-scaling-stroke"/><path class="r2" d="M0 0Q50 200 100 0" vector-effect="non-scaling-stroke"/></svg>`;
const ARROW = `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M5 19 18 6M7 6h11v11" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linejoin="miter"/></svg>`;

const cover = (g, eager) => `<span class="cover c-${g.slug} t${titleSize(g.short || g.title)}"><img src="/covers/${g.slug}.svg" width="300" height="400" alt=""${eager ? '' : ' loading="lazy"'} decoding="async"><b>${esc(g.short || g.title)}</b></span>`;
const hang = (g, eager) => `<li class="hang">${PEG}<a class="card" href="/${g.slug}">${cover(g, eager)}</a></li>`;

function lines(list, eager = 0) {
  const need = c => Math.ceil(list.length / c), ropes = Array.from({ length: need(2) }, (_, i) => `<li class="rope${i < need(3) ? ' r3' : ''}${i < need(4) ? ' r4' : ''}" role="presentation" data-row="${i + 1}">${ROPE}</li>`).join('');
  return `<ul class="lines" role="list">${list.map((g, i) => hang(g, i < eager)).join('\n')}\n${ropes}</ul>`;
}

const head = ({ title, desc, path, og, home }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="theme-color" content="#ffbfd2">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Harshil's guides">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/shrikhand.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/covers.css">
${home ? '<script src="/boot.js"></script>\n' + ['vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js', 'vendor/DrawSVGPlugin.min.js', 'vendor/lenis.min.js', 'home.js'].map(s => `<script defer src="/${s}"></script>`).join('\n') + '\n' : ''}<script defer src="/_vercel/insights/script.js"></script>
</head>`;

const top = `<header class="top"><a class="brand" href="/" aria-label="Harshil's guides, home">${LOGO}<span>Harshil's guides</span></a><a class="who" href="https://harshil-sri.in">Harshil Srivastav</a></header>`;
const foot = `<footer class="floor"><div class="in"><p class="sign">I'm Harshil Srivastav. I write these guides in Notion and post about them on Instagram.</p>
<p class="out"><a href="https://harshil-sri.in">See my projects</a><a href="https://www.instagram.com/harshil_ai/">@harshil_ai on Instagram</a></p>
<p class="small">Guides open in Notion. This site counts page visits with Vercel Web Analytics, which uses no third-party cookies.</p></div></footer>`;

// Only a page that somebody has opened signed out may say it is free to read.
const free = g => { const s = [g.public ? 'Free to read. Notion may show a sign-up bar at the top, and you can ignore it.' : '', g.note ? esc(g.note) : ''].filter(Boolean).join(' '); return s && `<p class="free">${s}</p>`; };

export function guidePage(g, all) {
  const t = g.title.length > 38 ? 'long' : g.title.length > 24 ? 'mid' : 'short';
  return `${head({ title: `${g.title} | Harshil's guides`, desc: g.line, path: '/' + g.slug, og: `/og/${g.slug}.png` })}
<body class="guide">
${top}
<main>
<section class="one">
<div class="stage"><div class="rope">${ROPE}</div><div class="hang">${PEG}<div class="card">${cover(g, true)}</div></div></div>
<div class="say"><h1 class="${t}">${esc(g.title)}</h1>
<p class="line">${esc(g.line)}</p>
<a class="open" href="${esc(g.notion)}">Open in Notion ${ARROW}</a>
${free(g)}</div>
</section>
<section class="more" aria-labelledby="more"><h2 id="more">More guides</h2>
${lines(all.filter(x => x !== g))}</section>
</main>
${foot}
</body>
</html>
`;
}

// The highlight: from its start time a guide lies on top of the bundle, hangs first on the line and has its own link in the first screen.
// highlight.js does the swap in the visitor's browser, so it starts on time without a new deployment.
const now = (all, hi) => { const g = hi && all.find(x => x.slug === hi.slug); return g ? `\n<a class="now" id="now" href="/${g.slug}" data-slug="${g.slug}" data-from="${esc(hi.from)}" hidden><span>From my latest reel</span> <b>${esc(g.short || g.title)}</b></a>` : ''; };

export function homePage(all, hi) {
  const n = count(all.length), ask = all.filter(g => g.for);
  return `${head({ title: 'Free guides by Harshil Srivastav', desc: `${n} free guides on Python, machine learning, research papers and internships. Each one opens in Notion.`, path: '/', og: '/og.png', home: true })}
<body class="home">
${top}
<main>
<section class="hero"><div class="say"><h1><span>Free guides.</span> <span>Take one.</span></h1>
<p>${n} guides on Python, machine learning, research papers and internships. Harshil Srivastav writes them. Each one opens in Notion.</p>${now(all, hi)}</div>
<div class="pile" id="pile"><a class="still" href="#shelf" tabindex="-1" aria-hidden="true">${all.map((g, i) => `<i class="c-${g.slug}">${i ? '' : cover(g, true)}</i>`).reverse().join('')}</a><svg class="twine" aria-hidden="true"></svg><a class="tag" href="#shelf">Open the bundle</a></div></section>
<section class="shelf" id="shelf" aria-label="All guides">
${lines(all, 4)}</section>
${now(all, hi) && '<script src="/highlight.js"></script>\n'}<section class="ask" aria-labelledby="ask"><div class="in"><h2 id="ask">Is this you?</h2>
<div class="stage" aria-hidden="true"><div class="rope">${ROPE}</div><div class="slot"></div></div>
<ol class="people">
${ask.map(g => `<li data-slug="${g.slug}"><p class="is">${esc(g.for)}</p><p class="why">${esc(g.why || g.line)}</p><a class="see" href="/${g.slug}"><b>Open the guide</b> <span>${esc(g.title)}</span></a></li>`).join('\n')}
</ol>
<div class="btns" hidden><button type="button" class="yes">That's me</button><button type="button" class="no">Not me</button><p class="n" aria-live="polite"></p></div>
</div></section>
</main>
${foot}
</body>
</html>
`;
}

export const missingPage = all => `${head({ title: "Not on the line | Harshil's guides", desc: 'This address has no guide. All the guides are here.', path: '/', og: '/og.png' }).replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">')}
<body class="missing">
${top}
<main><section class="one"><div class="say"><h1 class="short">Nothing is hanging here.</h1><p class="line">This address has no guide. The link may have a typing mistake in it. These are all the guides.</p></div></section>
<section class="more" aria-label="All guides">${lines(all, 2)}</section></main>
${foot}
</body>
</html>
`;

export function coverFiles(all) {
  const css = [], svg = {};
  for (const g of all) { const c = drawCover(g, all); svg[g.slug] = c.svg; css.push(`.c-${g.slug}{background:${c.colours.bg};color:${c.colours.text}}.hang .c-${g.slug}{view-transition-name:g-${g.slug}}`); }
  // The tied bundle, before any script has run: how many covers there are, and how each one is turned.
  const n = all.length; css.push(`.pile{--n:${n};--thin:${Math.min(1, 9 / n).toFixed(3)}}`, ...all.map((g, i) => `.still i:nth-last-child(${i + 1}){--i:${i};--z:${-30 + [0, 3.5, -2.5, 1.5, -4, 2.5, -1][i % 7]}deg}`));
  return { css: '/* Written by add.mjs. Do not edit. */\n' + css.join('\n') + '\n', svg };
}

export const sitemap = all => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...all.map(g => '/' + g.slug)].map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`;

// The sharing picture. fonts and art are passed in as data so the page needs no server.
export function ogPage(g, all, { font, text, art, logo }) {
  const cov = (x, w, extra) => `<div class="cv" style="width:${w}px;color:${drawCover(x, all).colours.text};${extra}"><img src="${art(x)}"><b style="font-size:${w * [0, .17, .132, .12, .105][titleSize(x.short || x.title)]}px">${esc(x.short || x.title)}</b></div>`;
  const css = `@font-face{font-family:S;src:url(${font})}@font-face{font-family:R;font-weight:400 800;src:url(${text})}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#ffbfd2;color:#0b3d2c;font-family:R;position:relative}h1{font:400 74px/1.02 S}p{font-size:31px;line-height:1.35;font-weight:500}.cv{position:absolute;transform-origin:50% 0;box-shadow:2px 2px 0 #fff,4px 4px 0 #d8c7b4,6px 6px 0 #fff,22px 26px 0 #f08fae}.cv img{width:100%;display:block}.cv b{position:absolute;left:8%;top:8.8%;right:3%;font-family:S;font-weight:400;line-height:.98}.br{position:absolute;left:64px;bottom:52px;display:flex;align-items:center;gap:16px;font:400 32px S}.br img{width:60px}.rope{position:absolute;left:0;top:0;width:1200px;height:130px}.pg{position:absolute;width:30px;height:70px}`;
  const rope = `<svg class="rope" viewBox="0 0 1200 130"><path d="M-10 18Q600 110 1210 18" fill="none" stroke="#8a5a1c" stroke-width="7"/><path d="M-10 18Q600 110 1210 18" fill="none" stroke="#e9bd73" stroke-width="4" stroke-dasharray="9 5"/></svg>`;
  const peg = (x, y) => `<div class="pg" style="left:${x - 15}px;top:${y - 32}px">${PEG.replace('width="24" height="56"', 'width="28" height="62"')}</div>`, brand = `<div class="br"><img src="${logo}">guides.harshil-sri.in</div>`;
  const body = g ? `${rope}${cov(g, 372, 'left:752px;top:46px;transform:rotate(2deg)')}${peg(938, 48)}<div style="position:absolute;left:64px;top:122px;width:610px"><h1 style="font-size:${g.title.length > 38 ? 54 : g.title.length > 24 ? 64 : 78}px">${esc(g.title)}</h1><p style="margin-top:24px">${esc(g.line)}</p></div>${brand}`
    : `${rope}${all.slice(0, 4).map((x, i) => cov(x, 256, `left:${32 + i * 296}px;top:${[42, 60, 60, 42][i]}px;transform:rotate(${[-2, 1.4, -1, 2][i]}deg)`) + peg(160 + i * 296, [44, 62, 62, 44][i])).join('')}<div style="position:absolute;left:0;right:0;bottom:0;height:190px;background:#ffbfd2"></div><div style="position:absolute;left:64px;bottom:44px;right:64px;display:flex;justify-content:space-between;align-items:end"><h1 style="font-size:78px">Free guides.<br>Take one.</h1><div style="text-align:right"><p style="font-weight:700">by Harshil Srivastav</p><p>guides.harshil-sri.in</p></div></div>`;
  return `<!doctype html><meta charset="utf-8"><style>${css}</style><body>${body}</body>`;
}
