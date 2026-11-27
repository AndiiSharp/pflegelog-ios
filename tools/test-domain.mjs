// Prüft Fachlogik und PDF der iOS-Version mit denselben Fällen wie die Android-Tests.
// Aufruf: node tools/test-domain.mjs [pfad-zu-android-sicherung.json]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
process.env.TZ = 'Europe/Berlin';
const require = createRequire(import.meta.url);
const root = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'www');
globalThis.PL = undefined;
require(path.join(root, 'domain.js')); require(path.join(root, 'pdf.js'));
const PL = globalThis.PL;
let ok = 0, fail = 0;
const t = (name, cond) => { if (cond) ok++; else { fail++; console.log('FEHLER:', name); } };
const eq = (name, a, b) => t(`${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`, JSON.stringify(a) === JSON.stringify(b));

// Module & Kriterien
eq('Kriterien je Modul', PL.MODULES.map((m) => PL.CRITERIA[m.n].length), [5, 11, 13, 13, 16, 6]);
PL.MODULES.forEach((m) => PL.CRITERIA[m.n].forEach((c, i) => eq('Code', c.code, `${m.n}.${i + 1}`)));
eq('normCrit', PL.normCrit(4, ['4.10', '1.1', '4.1', '4.10', 'x']), ['4.1', '4.10']);

// Rechner: gleiche Schwellenfälle wie DomainTest.kt
const sc = (o) => { const s = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }; for (const k in o) s[k] = Math.round(o[k] * 10000); return PL.previewFromScores(s); };
[[{ 4: 31.25 }, 12.5, 1], [{ 4: 31 }, 12.4, 0], [{ 4: 67.5 }, 27, 2], [{ 4: 100, 1: 75 }, 47.5, 3], [{ 4: 100, 5: 100, 1: 100 }, 70, 4],
  [{ 4: 100, 5: 100, 6: 100, 2: 100 }, 90, 5], [{ 4: 100, 5: 100, 6: 100, 2: 99.3333 }, 89.9, 4]].forEach(([o, p, g]) => { const r = sc(o); eq('Punkte', r.points, p); eq('Grad', r.grade, g); });
const E = (m, g, min, at, night, crit) => ({ id: at, personId: 1, occurredAtEpochMs: at, module: m, independence: g, durationMinutes: min, note: '', nightShift: !!night, criteria: crit || [] });
eq('Minuten egal', PL.preview([E(4, 1, 5, 1), E(4, 2, 5, 2)]).points, PL.preview([E(4, 1, 60, 1), E(4, 2, 120, 2)]).points);
eq('20 Punkte', PL.preview([E(4, 1, 5, 1), E(4, 2, 5, 2)]).points, 20);
eq('Maximal', PL.preview([1, 2, 3, 4, 5, 6].map((m) => E(m, 3, 5, m))).grade, 5);
eq('Verhalten zählt', sc({ 3: 80, 2: 10 }).counted, 3);
eq('Gleichstand', sc({ 2: 40, 3: 40 }).counted, 2);

// Fortschritt & Serie
const start = '2026-11-20', today = PL.addDays(start, 4);
const at = (k) => E(4, 2, 10, PL.msAt(k, 9, 0));
const pr = PL.progress({ docStart: start, docDays: 14, dailyGoal: 3 }, [at(start), at(PL.addDays(start, 2)), at(PL.addDays(start, 3)), at(today), at(today), at(PL.addDays(start, -3))], today);
eq('Tag', pr.dayIndex, 5); eq('dokumentiert', pr.documented, 4); eq('heute', pr.todayCount, 2); eq('Serie', pr.streak, 3);
eq('Format', [PL.F.duration(75), PL.F.duration(120), PL.F.entries(1234), PL.F.shortDay('2026-11-27')], ['1 Std. 15 Min.', '2 Std.', '1.234 Einträge', 'Fr. 27.11.']);

// Sicherung: v1 vom Prototyp, v2 Rundweg, Android-Datei
const v1 = '{"format":"pflegelog-backup","version":1,"exportedAt":"x","profile":{"caredForName":"Erika","birthYear":1940,"pflegegrad":2,"caregiverName":"Tim"},"entries":[{"id":5,"occurredAtEpochMs":1763000000000,"module":4,"independence":2,"durationMinutes":15,"note":"Anziehen","nightShift":false}]}';
const p1 = PL.parseBackup(v1); eq('v1 Person', p1.data.persons[0].caredForName, 'Erika'); eq('v1 personId', p1.data.entries[0].personId, 1);
t('kaputt', PL.parseBackup('{').error); t('leer', PL.parseBackup('  ').error.includes('leer'));
t('Version 9', PL.parseBackup(v1.replace('"version":1', '"version":9')).error.includes('Version'));
const andro = process.argv[2];
if (andro && fs.existsSync(andro)) {
  const a = PL.parseBackup(fs.readFileSync(andro, 'utf8'));
  t('Android-Sicherung lesbar: ' + a.error, !a.error);
  const again = PL.parseBackup(PL.encodeBackup(a.data));
  eq('Rundweg Einträge', again.data.entries.length, a.data.entries.length);
  const norm = (p) => Object.assign({}, p, { checklist: [...p.checklist].sort() });
  eq('Rundweg Person', norm(again.data.persons[0]), norm(a.data.persons[0]));
  const s = PL.stats(a.data.entries); console.log('Android-Daten:', s.count, 'Einträge,', s.minutes, 'Min.,', s.nights, 'Nächte; Orientierung', PL.preview(a.data.entries).points);
  const pdf = PL.pdf.generate({ person: a.data.persons[0], entries: a.data.entries, events: a.data.events, medications: a.data.medications, from: a.data.persons[0].docStart,
    to: PL.addDays(a.data.persons[0].docStart, 13), periodLabel: 'Dokumentationszeitraum (14 Tage)', generatedAt: Date.UTC(2026, 10, 27, 11), appVersion: '1.0.0' });
  const raw = Buffer.from(pdf.bytes).toString('latin1');
  t('PDF Ende', raw.trimEnd().endsWith('%%EOF'));
  eq('PDF Seitenzahl', (raw.match(/\/Type \/Page \/Parent/g) || []).length, pdf.pages);
  const xr = raw.slice(raw.indexOf('xref\n')); let i = 0;
  for (const m of xr.matchAll(/(\d{10}) 00000 n/g)) { i++; t('xref ' + i, raw.startsWith(`${i} 0 obj`, Number(m[1]))); }
  const txt = PL.pdf.extractText(pdf.bytes);
  ['Erika Sommer', 'Auf einen Blick', '1. Zusammenfassung nach Modulen', '2. Tagesübersicht', '3. Hilfe in der Nacht', '4. Besondere Vorkommnisse', 'Ramipril',
    '6. Notizen und Fragen', '7. Alle Einträge', '8. Unverbindliche Orientierung', 'Unterschrift (Lea Sommer)', 'Seite 1 von'].forEach((s) => t('PDF enthält ' + s, txt.includes(s)));
  fs.mkdirSync(path.join(root, '..', 'build'), { recursive: true });
  fs.writeFileSync(path.join(root, '..', 'build', 'pflegetagebuch-ios.pdf'), pdf.bytes);
  console.log('PDF:', pdf.pages, 'Seiten,', pdf.bytes.length, 'Bytes');
}
// Literal-Rundweg
const lit = 'für (Test) \\ ß – € × Ø\nendstream endobj';
eq('Literal', PL.pdf.decodeLiteral(PL.pdf.encodeLiteral(lit)), lit);
t('kein endstream', !PL.pdf.encodeLiteral(lit).includes('endstream'));
// CSV
const csv = PL.csv([E(4, 2, 10, PL.msAt('2026-11-20', 8, 0), false, ['4.2'])].map((e) => Object.assign(e, { note: '=HYPERLINK("x")' })), []);
t('CSV BOM', csv.startsWith('﻿Art;Datum;'));
t('CSV Formel entschärft', csv.includes("\"'=HYPERLINK(\"\"x\"\")\""));
console.log(`${ok} ok, ${fail} Fehler`);
process.exit(fail ? 1 : 0);
