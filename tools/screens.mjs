// Echte App-Ansichten (WebKit) mit Beispieldaten für die Store-Grafiken: iPhone 6,9" und iPad 13".
// Aufruf: node tools/screens.mjs <beispiel-sicherung.json> <ausgabe-ordner>
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire('C:/Users/Andrej/projekte/test1/boardgames/tools/webkit-test/package.json');
const { webkit } = require('playwright');
const WWW = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'www');
const [, , BACKUP, OUT] = process.argv;
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.join(WWW, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => srv.listen(5193, '127.0.0.1', r));
const DEV = { iphone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 }, ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2 } };
const backup = fs.readFileSync(BACKUP, 'utf8');
const br = await webkit.launch();
for (const [dev, cfg] of Object.entries(DEV)) {
  const ctx = await br.newContext({ ...cfg, isMobile: dev === 'iphone', hasTouch: true, locale: 'de-DE', timezoneId: 'Europe/Berlin', colorScheme: 'light', reducedMotion: 'reduce' });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  const dir = path.join(OUT, dev); fs.mkdirSync(dir, { recursive: true });
  // Sauberer Zustand: Einblendungen vor Status-Leiste (Uhrzeit) wie im Store-Bild fixieren
  await pg.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ':root{--safe-t:47px;--safe-b:20px}'; document.head.appendChild(s); }));
  await pg.goto('http://127.0.0.1:5193/'); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(300);
  await pg.evaluate((b) => { const r = PL.parseBackup(b); PL.Store.replaceAll(r.data); PL.Store.setSetting('onboarded', true); PL.Store.setSetting('reminderOn', true); }, backup);
  await pg.reload(); await pg.waitForTimeout(500);
  const shot = async (n) => { await pg.evaluate(() => { const t = document.getElementById('toast'); if (t) t.className = ''; }); await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(dir, n + '.png') }); console.log(dev, n); };
  const click = async (s) => { await pg.locator(s).first().click(); await pg.waitForTimeout(250); };
  const scrollTo = async (sel) => { await pg.evaluate((s) => { const el = document.querySelector(s); const sc = document.getElementById('scroll'); if (el && sc) sc.scrollTop = el.getBoundingClientRect().top + sc.scrollTop - 120; }, sel); await pg.waitForTimeout(300); };
  await shot('01-heute');
  await click('[data-a="pickModule"][data-n="4"]'); await click('[data-a="level"][data-n="2"]'); await click('[data-a="crit"][data-c="4.1"]'); await click('[data-a="crit"][data-c="4.3"]');
  await shot('02-eintrag'); await click('[data-a="back"]');
  await click('[data-a="tab"][data-v="insights"]'); await shot('03-auswertung');
  await scrollTo('.card .bar'); await shot('04-bereiche');
  await click('[data-a="tab"][data-v="prep"]'); await scrollTo('.check'); await pg.evaluate(() => { document.getElementById('scroll').scrollTop -= 260; }); await shot('05-begutachtung');
  await click('[data-a="tab"][data-v="diary"]'); await shot('06-tagebuch');
  await click('[data-a="tab"][data-v="prep"]'); await click('[data-a="go"][data-v="export"]'); await shot('07-export');
  await ctx.close();
}
await br.close(); srv.close();
