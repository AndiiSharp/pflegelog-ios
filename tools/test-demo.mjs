// Spielt den Demo-Rundgang (ios/demo) lokal in WebKit ab und meldet nicht gefundene Schritte.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire('C:/Users/Andrej/projekte/test1/boardgames/tools/webkit-test/package.json');
const { webkit } = require('playwright');
const base = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const WWW = path.join(base, 'www'), DEMO = path.join(base, 'ios', 'demo');
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html';
  let f = path.join(p.startsWith('/demo-') ? DEMO : WWW, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  if (p === '/index.html') body = Buffer.from(body.toString().replace('</body>', '<script src="/demo-core.js"></script><script src="/demo-pflegelog.js"></script></body>'));
  r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(body);
});
await new Promise((r) => srv.listen(5192, '127.0.0.1', r));
const br = await webkit.launch();
const pg = await br.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto('http://127.0.0.1:5192/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
const t0 = Date.now();
while (!(await pg.evaluate(() => window.DEMO && window.DEMO.done)) && Date.now() - t0 < 240000) await pg.waitForTimeout(1000);
const log = await pg.evaluate(() => window.DEMO.log);
const bad = log.filter((l) => /NICHT|FEHLER/.test(l));
console.log('Dauer', Math.round((Date.now() - t0) / 1000), 's,', log.length, 'Schritte,', bad.length, 'Probleme', bad, 'JS-Fehler', errs);
await pg.screenshot({ path: path.join(base, 'build', 'demo-ende.png') });
await br.close(); srv.close(); process.exit(bad.length || errs.length ? 1 : 0);
