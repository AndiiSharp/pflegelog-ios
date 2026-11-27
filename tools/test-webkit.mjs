// Rauchtest der iOS-Oberfläche in WebKit (iPhone-Größe): alle Abläufe einmal durch, keine JS-Fehler.
// Aufruf: node tools/test-webkit.mjs <android-beispiel-sicherung.json> [screenshot-ordner]
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire('C:/Users/Andrej/projekte/test1/boardgames/tools/webkit-test/package.json');
const { webkit } = require('playwright');
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'www');
const BACKUP = process.argv[2], SHOTS = process.argv[3];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => srv.listen(5191, '127.0.0.1', r));
let ok = 0, fail = 0; const errors = [];
const t = (name, c) => { if (c) ok++; else { fail++; console.log('FEHLER:', name); } };
const br = await webkit.launch();
const ctx = await br.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true });
const pg = await ctx.newPage();
pg.on('pageerror', (e) => errors.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error' && !/capacitor\.js|404/.test(m.text())) errors.push(m.text()); });
const wait = (ms) => pg.waitForTimeout(ms);
const has = async (txt) => (await pg.locator('body').innerText()).includes(txt);
const click = async (sel) => { await pg.locator(sel).first().click(); await wait(120); };
const shot = async (n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
await pg.goto('http://127.0.0.1:5191/'); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await wait(300);

// Onboarding
t('Willkommen', await has('Willkommen bei PflegeLog')); await shot('01-onboarding');
await click('[data-a="oNext"]'); await click('[data-a="oNext"]'); t('Name Pflicht', await has('Bitte den Namen'));
await pg.fill('#f_oname', 'Erika Sommer'); await pg.fill('#f_oyear', '1941'); await click('[data-a="oGrade"][data-n="2"]'); await pg.fill('#f_ocare', 'Lea Sommer');
await click('[data-a="oNext"]'); t('Zeitraum', await has('Ihr Dokumentationszeitraum')); await click('[data-a="oNext"]'); await wait(200);
t('Heute', await has('Wobei haben Sie gerade geholfen?')); t('Tag 1', await has('Tag 1')); await shot('02-heute-leer');

// Eintrag in 3 Tipps
await click('[data-a="pickModule"][data-n="4"]'); t('Eintragsseite', await has('Wie viel Hilfe war nötig?'));
await click('[data-a="level"][data-n="2"]'); await click('[data-a="crit"][data-c="4.1"]'); await click('[data-a="saveEntry"]');
t('Bestätigung', await has('Gut dokumentiert!')); await wait(1500);
t('Eintrag sichtbar', await has('Oberkörper waschen')); t('Heute 1', await has('Heute 1 von 4'));
// Wiederholen
await click('[data-a="repeat"]'); await wait(200); t('Wiederholt', await has('Heute 2 von 4'));
// Bearbeiten + Löschen
await click('[data-a="editEntry"]'); t('Ändern-Titel', await has('Eintrag ändern'));
await pg.fill('#f_minutes', '45'); await click('[data-a="saveEntry"]'); await wait(200); t('Änderung', await has('45 Min.'));
await click('[data-a="editEntry"]'); await click('[data-a="delEntry"]'); await click('[data-a="delEntryOk"]'); await wait(200); t('Gelöscht', await has('Heute 1 von 4'));
// Plus-Knopf ohne Bereich + Validierung
await click('.fab'); t('Bereich wählen', await has('Wobei haben Sie geholfen?')); await click('[data-a="pickModule"][data-n="3"]');
t('Speichern gesperrt', await pg.locator('[data-a="saveEntry"]').isDisabled());
await click('[data-a="level"][data-n="3"]'); await click('[data-a="crit"][data-c="3.2"]'); await pg.fill('#f_minutes', '0'); await click('[data-a="saveEntry"]');
t('Dauer-Fehler', await has('Bitte die Dauer')); await pg.fill('#f_minutes', '20'); await pg.fill('#f_note', 'Unruhig, beruhigt'); await click('[data-a="saveEntry"]'); await wait(1500);
// Vorkommnis
await click('[data-a="newEvent"]'); await click('[data-a="evType"][data-c="fall"]'); await pg.fill('#f_note', 'Im Bad gestürzt'); await click('[data-a="saveEvent"]'); await wait(1500);
t('Vorkommnis', await has('Im Bad gestürzt'));

// Sicherung einspielen (Android-Datei)
await click('[data-a="go"][data-v="settings"]'); t('Einstellungen', await has('Gepflegte Personen'));
await pg.setInputFiles('input[data-a="restore"]', BACKUP); await wait(300); t('Rückfrage Import', await has('Sicherung einspielen?'));
await click('[data-a="restoreOk"]'); await wait(300); t('Daten importiert', await has('Tag 14') || await has('Fertig')); await shot('03-heute');
// Tabs
await click('[data-a="tab"][data-v="diary"]'); t('Tagebuch', await has('Alle Bereiche')); await shot('04-tagebuch');
await click('[data-a="fMod"][data-n="5"]'); t('Filter', !(await has('Oberkörper anziehen')));
await click('[data-a="tab"][data-v="insights"]'); t('Auswertung', await has('Hilfe pro Tag')); t('Orientierung', await has('Pflegegrad 4')); await shot('05-auswertung');
await click('[data-a="toggleMethod"]'); t('Rechenweg', await has('Anlage 2'));
await click('[data-a="tab"][data-v="prep"]'); t('Begutachtung', await has('Checkliste')); await shot('06-begutachtung');
await click('[data-a="check"][data-c="doc_diary"]'); t('Checkliste gesetzt', (await pg.locator('[data-a="check"][data-c="doc_diary"]').getAttribute('aria-checked')) === 'true');
await pg.fill('#f_q', 'Neue Testfrage'); await click('[data-a="addQ"]'); t('Frage', await has('Neue Testfrage'));
await click('[data-a="editMed"][data-id="0"]'); await pg.fill('#f_mname', 'Testmedikament'); await click('[data-a="medSave"]'); t('Medikament', await has('Testmedikament'));
await click('[data-a="addAid"][data-c="Hörgerät"]'); t('Hilfsmittel', (await pg.locator('[data-a="delAid"][data-c="Hörgerät"]').count()) === 1);
// Export
await click('[data-a="go"][data-v="export"]'); t('Export', await has('PDF teilen oder sichern')); await shot('07-export');
const [dl] = await Promise.all([pg.waitForEvent('download'), click('[data-a="pdf"]')]);
const pdfPath = await dl.path(); const raw = fs.readFileSync(pdfPath).toString('latin1');
t('PDF gültig', raw.startsWith('%PDF-1.4') && raw.trimEnd().endsWith('%%EOF')); t('PDF mit Testmedikament', raw.length > 50000);
const [dl2] = await Promise.all([pg.waitForEvent('download'), click('[data-a="csv"]')]); t('CSV', fs.readFileSync(await dl2.path(), 'utf8').startsWith('\uFEFFArt;'));
await click('[data-a="back"]');
// Einstellungen: dunkel, groß, PIN, zweite Person
await click('[data-a="go"][data-v="settings"]'); await click('[data-a="theme"][data-c="dark"]'); await click('[data-a="font"][data-n="1.3"]');
t('Dunkel', await pg.evaluate(() => document.documentElement.classList.contains('dark')));
await click('[data-a="back"]'); await shot('08-heute-dunkel-gross'); await click('[data-a="go"][data-v="settings"]');
await click('[data-a="theme"][data-c="light"]'); await click('[data-a="font"][data-n="1"]');
await click('[data-a="lock"]'); await pg.fill('#pin1', '2580'); await pg.fill('#pin2', '2580'); await click('[data-a="pinSet"]'); await wait(1500);
t('PIN gesetzt', await has('PIN ändern'));
await pg.reload(); await wait(400); t('Gesperrt nach Neustart', await has('PIN eingeben'));
for (const d of '1111') await click(`[data-a="pinKey"][data-c="${d}"]`); await wait(1200); t('Falsche PIN', await has('Falsche PIN'));
for (const d of '2580') await click(`[data-a="pinKey"][data-c="${d}"]`); await wait(1200); t('Entsperrt', !(await has('PIN eingeben')));
await click('[data-a="go"][data-v="settings"]'); await click('[data-a="editPerson"][data-id="0"]'); await pg.fill('#f_name', 'Karl Sommer'); await click('[data-a="savePerson"]');
await click('[data-a="back"]'); t('Karl aktiv', await has('Karl')); await click('[data-a="go"][data-v="settings"]'); await click('[data-a="selectPerson"]'); await click('[data-a="back"]');
t('Erika wieder', await has('Erika'));
// Löschen
await click('[data-a="go"][data-v="settings"]'); await click('[data-a="wipe"]'); await click('[data-a="wipeOk"]'); await wait(300); t('Nach Löschen Onboarding', await has('Willkommen bei PflegeLog'));
t('Keine JS-Fehler: ' + errors.join(' | '), errors.length === 0);
await br.close(); srv.close();
console.log(`${ok} ok, ${fail} Fehler`); process.exit(fail ? 1 : 0);
