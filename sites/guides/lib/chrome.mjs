// Takes pictures with the Chrome or Edge that is already installed. Nothing to install.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const PLACES = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
export async function pictures(jobs) {
  const exe = PLACES.find(p => p && fs.existsSync(p));
  if (!exe) throw new Error('No Chrome or Edge found. Set CHROME_PATH and run: node add.mjs --build');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-og-')), pf = path.join(dir, 'DevToolsActivePort');
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  const nap = ms => new Promise(r => setTimeout(r, ms));
  let ws;
  try {
    for (let i = 0; i < 100 && !(fs.existsSync(pf) && fs.readFileSync(pf, 'utf8').includes('\n')); i++) await nap(100);
    const port = fs.readFileSync(pf, 'utf8').split('\n')[0], page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
    ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } };
    const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
    const frame = (await send('Page.getFrameTree')).frameTree.frame.id;
    for (const j of jobs) {
      await send('Emulation.setDeviceMetricsOverride', { width: j.width, height: j.height, deviceScaleFactor: 1, mobile: false });
      await send('Page.setDocumentContent', { frameId: frame, html: j.html });
      await send('Runtime.evaluate', { expression: 'Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode())]).then(()=>new Promise(r=>setTimeout(r,150)))', awaitPromise: true });
      const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: j.width, height: j.height, scale: 1 } });
      fs.mkdirSync(path.dirname(j.out), { recursive: true }); fs.writeFileSync(j.out, Buffer.from(shot.data, 'base64'));
    }
  } finally { ws?.close(); const gone = new Promise(r => proc.once('exit', r)); proc.kill(); await Promise.race([gone, nap(4000)]); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* a leftover temp folder is harmless */ } }
}
