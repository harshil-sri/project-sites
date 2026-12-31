#!/usr/bin/env node
// Hang a new guide on the line. Needs Node 22 or newer and nothing else.
//   node add.mjs "<notion url>" "<title>" "<one line>" --topic projects --slug my-guide
//        [--short "<cover title>"] [--for "<I am ... sentence>"] [--why "<reason>"] [--note "<small print>"] [--count 3] [--public]
//   node add.mjs --edit my-guide [--title ..] [--line ..] [--notion ..] [--short ..] [--for ..] [--why ..] [--note ..] [--public]
//   --public means: I opened this Notion page signed out and could read all of it. Only then does the page say "Free to read".
//   node add.mjs --build        write every page again from guides.json
//   node add.mjs --highlight my-guide --from 2027-01-01T17:00:00+05:30     put a guide on top of the home page from that moment
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { TOPICS, drawCover } from './lib/covers.mjs';
import { guidePage, homePage, missingPage, coverFiles, sitemap, ogPage } from './lib/pages.mjs';
import { pictures } from './lib/chrome.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), at = (...p) => path.join(ROOT, ...p);
const read = f => JSON.parse(fs.readFileSync(at(f), 'utf8')), stop = m => { console.error('Stopped. ' + m); process.exit(1); };
const FIELDS = ['slug', 'title', 'short', 'topic', 'palette', 'count', 'line', 'for', 'why', 'note', 'date', 'public', 'notion'];
const RESERVED = ['index', '404', 'api', 'og', 'covers', 'fonts', 'lib', 'vendor', 'build', 'data', 'home', 'boot', 'styles', 'highlight', 'logo', 'favicon', 'sitemap', 'robots', 'add', 'guides', 'sources'];

export function notionUrl(s) {
  let u; try { u = new URL(s); } catch { stop(`"${s}" is not a web address.`); }
  const h = u.hostname.toLowerCase(), ok = ['notion.so', 'www.notion.so', 'notion.com', 'www.notion.com', 'app.notion.com'].includes(h) || /^[a-z0-9-]+\.notion\.site$/.test(h);
  if (u.protocol !== 'https:' || !ok || u.username || u.port) stop(`"${s}" is not an https Notion address.`);
  if (!/[0-9a-f]{32}/i.test(u.pathname.replaceAll('-', ''))) stop('That Notion address does not point at a page. It should end in a 32-character id.');
  return u.href;
}
function check(all, lock) {
  const seen = new Set();
  for (const g of all) {
    const extra = Object.keys(g).filter(k => !FIELDS.includes(k)); if (extra.length) stop(`"${g.slug}" has fields that must not be published: ${extra.join(', ')}.`);
    for (const k of ['slug', 'title', 'line', 'topic', 'notion']) if (typeof g[k] !== 'string' || !g[k].trim()) stop(`"${g.slug || g.title}" has no ${k}.`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(g.slug) || g.slug.length > 40) stop(`"${g.slug}" cannot be an address. Use small letters, numbers and single dashes.`);
    if (RESERVED.includes(g.slug)) stop(`"${g.slug}" is used by the site itself. Pick another slug.`);
    if (seen.has(g.slug)) stop(`"${g.slug}" is already a guide. Published addresses are never reused.`); seen.add(g.slug);
    if (!TOPICS[g.topic]) stop(`Topic "${g.topic}" is unknown. Use one of: ${Object.keys(TOPICS).join(', ')}.`);
    if (g.count !== undefined && !(Number.isInteger(g.count) && g.count > 0 && g.count < 13)) stop(`"${g.slug}": count must be a whole number from 1 to 12.`);
    if (g.public !== undefined && g.public !== true) stop(`"${g.slug}": public must be true or left out.`);
    notionUrl(g.notion);
  }
  for (const s of lock.slugs) if (!seen.has(s)) stop(`/${s} is a published address and is missing from guides.json. Put it back. To rename a guide, change its title and keep its slug.`);
}
const args = process.argv.slice(2), words = [], flag = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); if (['build', 'no-pictures', 'public'].includes(k)) flag[k] = true; else { if (args[i + 1] === undefined) stop(`${args[i]} needs a value.`); flag[k] = args[++i]; } } else words.push(args[i]);
const known = ['build', 'no-pictures', 'edit', 'highlight', 'from', ...FIELDS]; for (const k of Object.keys(flag)) if (!known.includes(k)) stop(`--${k} is not an option.`);

const all = read('guides.json'), lock = fs.existsSync(at('slugs.lock.json')) ? read('slugs.lock.json') : { slugs: [], pictures: {} };
check(all, lock);
if (flag.edit) {
  const g = all.find(x => x.slug === flag.edit); if (!g) stop(`There is no guide at /${flag.edit}.`);
  if (flag.slug) stop('A published address cannot change. Edit the title instead.');
  if (flag.notion && !flag.public) delete g.public; // a new page has to be checked again
  for (const k of FIELDS) if (flag[k] !== undefined) g[k] = k === 'count' ? +flag[k] : k === 'notion' ? notionUrl(flag[k]) : flag[k];
} else if (flag.highlight) {
  if (!all.some(g => g.slug === flag.highlight)) stop(`There is no guide at /${flag.highlight}.`);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(flag.from || '') || isNaN(Date.parse(flag.from))) stop('--from needs a moment with its time zone, like 2027-01-01T17:00:00+05:30.');
} else if (!flag.build) {
  if (words.length !== 3 || !flag.topic || !flag.slug) stop('Use: node add.mjs "<notion url>" "<title>" "<one line>" --topic <topic> --slug <slug>\nTopics: ' + Object.keys(TOPICS).join(', '));
  if (lock.slugs.includes(flag.slug) || all.some(g => g.slug === flag.slug)) stop(`/${flag.slug} is already published. Published addresses are never changed or reused.`);
  const [notion, title, line] = words, g = {}; const v = { ...flag, notion: notionUrl(notion), title, line, count: flag.count && +flag.count };
  if (all.some(x => x.notion === v.notion)) stop('That Notion page is already on the line.');
  for (const k of FIELDS) if (v[k] !== undefined) g[k] = v[k];
  all.push(g); if (TOPICS[g.topic]) g.palette ||= drawCover(g, all).palette;
}
check(all, lock);

const put = (f, s) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), s); };
const { css, svg } = coverFiles(all);
put('covers.css', css); for (const [s, x] of Object.entries(svg)) put(`covers/${s}.svg`, x);
for (const g of all) put(`${g.slug}.html`, guidePage(g, all));
const hi = flag.highlight ? { slug: flag.highlight, from: flag.from } : fs.existsSync(at('highlight.json')) ? read('highlight.json') : null;
if (flag.highlight) put('highlight.json', JSON.stringify(hi) + '\n');
put('index.html', homePage(all, hi)); put('404.html', missingPage(all)); put('sitemap.xml', sitemap(all));
put('robots.txt', 'User-agent: *\nAllow: /\nSitemap: https://guides.harshil-sri.in/sitemap.xml\n');
put('guides.json', '[\n' + all.map(g => '  ' + JSON.stringify(g, FIELDS.filter(k => k in g))).join(',\n') + '\n]\n');
lock.slugs = all.map(g => g.slug); const save = () => put('slugs.lock.json', JSON.stringify(lock, null, 1) + '\n'); save();

if (!flag['no-pictures']) {
  const b64 = (f, t) => `data:${t};base64,${fs.readFileSync(at(f)).toString('base64')}`;
  const kit = { font: b64('fonts/shrikhand.woff2', 'font/woff2'), text: b64('fonts/rethink-sans.woff2', 'font/woff2'), logo: b64('logo.svg', 'image/svg+xml'), art: g => 'data:image/svg+xml;base64,' + Buffer.from(svg[g.slug]).toString('base64') };
  const touch = `<!doctype html><style>*{margin:0}body{background:#ffbfd2}img{width:180px;display:block}</style><img src="${kit.logo}">`;
  const jobs = [{ out: 'og.png', html: ogPage(null, all, kit) }, ...all.map(g => ({ out: `og/${g.slug}.png`, html: ogPage(g, all, kit) })), { out: 'apple-touch-icon.png', html: touch, width: 180, height: 180 }]
    .map(j => ({ width: 1200, height: 630, ...j, hash: createHash('sha1').update(j.html).digest('hex').slice(0, 12) })).filter(j => lock.pictures[j.out] !== j.hash || !fs.existsSync(at(j.out)));
  try { if (jobs.length) await pictures(jobs.map(j => ({ ...j, out: at(j.out) }))); for (const j of jobs) lock.pictures[j.out] = j.hash; save(); console.log(`${jobs.length} pictures drawn.`); }
  catch (e) { console.error('The pages are written, but the sharing pictures are not: ' + e.message); process.exitCode = 1; }
}
console.log(`${all.length} guides on the line.` + (flag.build || flag.edit || flag.highlight ? '' : ` New address: https://guides.harshil-sri.in/${flag.slug}`));
const unseen = all.filter(g => !g.public).map(g => g.slug);
if (unseen.length) console.log(`Not marked as public: ${unseen.join(', ')}. Open the Notion link in a private window. If you can read all of it, run: node add.mjs --edit ${unseen[0]} --public`);
