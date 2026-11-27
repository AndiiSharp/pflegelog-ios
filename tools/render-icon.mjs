// Rendert tools/icon.svg zu icon-1024.png und ein Startbild splash-2732.png (Symbol mittig auf Papierfarbe).
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const require = createRequire('C:/Users/Andrej/projekte/test1/boardgames/tools/webkit-test/package.json');
const { webkit } = require('playwright');
const dir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
const br = await webkit.launch();
const pg = await br.newPage({ viewport: { width: 1024, height: 1024 } });
await pg.setContent(`<html><body style="margin:0">${svg}</body></html>`); await pg.screenshot({ path: path.join(dir, 'icon-1024.png'), clip: { x: 0, y: 0, width: 1024, height: 1024 } });
const pg2 = await br.newPage({ viewport: { width: 2732, height: 2732 } });
await pg2.setContent(`<html><body style="margin:0;background:#FBF6EF;width:2732px;height:2732px;display:grid;place-items:center"><div style="width:520px;height:520px;border-radius:118px;overflow:hidden">${svg.replace('width="1024" height="1024"', 'width="520" height="520"')}</div></body></html>`);
await pg2.screenshot({ path: path.join(dir, 'splash-2732.png') });
await br.close(); console.log('ok', pathToFileURL(dir).href);
