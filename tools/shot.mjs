// Usage: node tools/shot.mjs <folder|url> <outDir> [--steps file.mjs] [--reduced]
// Serves a folder on a free port, captures 1440/768/390 widths, and reports console errors,
// failed requests, sideways scrolling and transferred size. Uses the installed Chrome.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [target, out = 'shots', ...rest] = process.argv.slice(2);
const steps = rest.includes('--steps') ? (await import(pathToFileURL(path.resolve(rest[rest.indexOf('--steps') + 1])))).default : null;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.vtt': 'text/vtt', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
let base = target, srv;
if (!/^https?:/.test(target)) {
  const root = path.resolve(target);
  // Send the site's own vercel.json headers so a blocked script or style fails here too.
  const vj = path.join(root, 'vercel.json');
  const extra = Object.fromEntries((fs.existsSync(vj) ? JSON.parse(fs.readFileSync(vj, 'utf8')).headers || [] : []).filter(h => h.source === '/(.*)').flatMap(h => h.headers.map(x => [x.key.toLowerCase(), x.value])));
  srv = http.createServer((q, r) => {
    let p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!p.startsWith(root)) return r.writeHead(403).end();
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p) && fs.existsSync(p + '.html')) p += '.html';
    if (q.url === '/_vercel/insights/script.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(); // only exists on Vercel
    if (!fs.existsSync(p)) return r.writeHead(404).end();
    const size = fs.statSync(p).size, h = { 'content-type': T[path.extname(p)] || 'application/octet-stream', 'accept-ranges': 'bytes', ...extra };
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
    if (m) { const a = +m[1], b = m[2] ? +m[2] : size - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); fs.createReadStream(p, { start: a, end: b }).pipe(r); }
    else { r.writeHead(200, { ...h, 'content-length': size }); fs.createReadStream(p).pipe(r); }
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); base = `http://127.0.0.1:${srv.address().port}/`;
}
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
await Promise.all([[1440, 900], [768, 1024], [390, 844]].map(async ([width, height]) => {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1, hasTouch: width < 500, isMobile: width < 500, reducedMotion: rest.includes('--reduced') ? 'reduce' : 'no-preference' });
  const p = await c.newPage(); const errs = []; let bytes = 0;
  p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text())); p.on('pageerror', e => errs.push('page: ' + e.message));
  p.on('response', async r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); bytes += +(r.headers()['content-length'] || 0); });
  await p.goto(base, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${width}-first.png` });
  if (steps) await steps(p, { width, shot: n => p.screenshot({ path: `${out}/${width}-${n}.png` }) }).catch(e => errs.push('steps: ' + e.message));
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0, i = 0; y < H && i < 14; y += height * 0.9, i++) { await p.evaluate(v => scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${width}-s${String(i).padStart(2, '0')}.png` }); }
  const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)) - width;
  if (errs.length || over > 1) bad++;
  console.log(JSON.stringify({ width, pageHeight: H, sidewaysOverflowPx: over, kB: Math.round(bytes / 1024), errors: [...new Set(errs)].slice(0, 12) }));
  await c.close();
}));
await b.close(); srv?.close(); process.exit(bad ? 1 : 0);
