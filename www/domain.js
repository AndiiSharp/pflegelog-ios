/* PflegeLog – Fachlogik (gleiches Verhalten wie die Android-App: Module, Kriterien, Statistik,
   Fortschritt, Pflegegrad-Orientierung, Prüfungen, Sicherung v1/v2, CSV). Keine Abhängigkeiten. */
(function (global) {
  'use strict';
  const PL = global.PL || (global.PL = {});

  // ---------------- Module & Kriterien (Anlage 1 zu § 15 SGB XI, amtliches Werk) ----------------
  const MODULES = [
    { n: 1, key: 'MOBILITY', title: 'Mobilität', short: 'Mobilität', hint: 'Aufstehen, Umsetzen, Gehen, Treppen', pdf: '1 Mobilität' },
    { n: 2, key: 'COGNITION', title: 'Kognitive und kommunikative Fähigkeiten', short: 'Verstehen & Orientierung', hint: 'Erkennen, Erinnern, Entscheiden, Verstehen', pdf: '2 Kognition' },
    { n: 3, key: 'BEHAVIOR', title: 'Verhaltensweisen und psychische Problemlagen', short: 'Verhalten & Psyche', hint: 'Unruhe, Ängste, Abwehr, Aggression', pdf: '3 Verhalten' },
    { n: 4, key: 'SELF_CARE', title: 'Selbstversorgung', short: 'Selbstversorgung', hint: 'Waschen, Anziehen, Essen, Toilette', pdf: '4 Selbstversorgung' },
    { n: 5, key: 'HEALTH', title: 'Umgang mit krankheits- und therapiebedingten Anforderungen', short: 'Krankheit & Therapie', hint: 'Medikamente, Messen, Verbände, Arztbesuche', pdf: '5 Anforderungen' },
    { n: 6, key: 'DAILY_LIFE', title: 'Gestaltung des Alltagslebens und sozialer Kontakte', short: 'Alltag & Kontakte', hint: 'Tagesablauf, Schlaf, Beschäftigung, Kontakte', pdf: '6 Alltag' },
  ];
  const C = (code, label, official) => ({ code, label, official });
  const CRITERIA = {
    1: [C('1.1', 'Im Bett umdrehen', 'Positionswechsel im Bett'), C('1.2', 'Sitzen halten', 'Halten einer stabilen Sitzposition'), C('1.3', 'Umsetzen / Aufstehen', 'Umsetzen'),
      C('1.4', 'Gehen in der Wohnung', 'Fortbewegen innerhalb des Wohnbereichs'), C('1.5', 'Treppen', 'Treppensteigen')],
    2: [C('2.1', 'Personen erkennen', 'Erkennen von Personen aus dem näheren Umfeld'), C('2.2', 'Örtliche Orientierung', 'Örtliche Orientierung'), C('2.3', 'Zeitliche Orientierung', 'Zeitliche Orientierung'),
      C('2.4', 'Erinnern', 'Erinnern an wesentliche Ereignisse oder Beobachtungen'), C('2.5', 'Abläufe steuern', 'Steuern von mehrschrittigen Alltagshandlungen'),
      C('2.6', 'Entscheiden', 'Treffen von Entscheidungen im Alltagsleben'), C('2.7', 'Verstehen', 'Verstehen von Sachverhalten und Informationen'),
      C('2.8', 'Gefahren erkennen', 'Erkennen von Risiken und Gefahren'), C('2.9', 'Bedürfnisse mitteilen', 'Mitteilen von elementaren Bedürfnissen'),
      C('2.10', 'Aufforderungen verstehen', 'Verstehen von Aufforderungen'), C('2.11', 'Gespräch führen', 'Beteiligen an einem Gespräch')],
    3: [C('3.1', 'Umherlaufen / Unruhe', 'Motorisch geprägte Verhaltensauffälligkeiten'), C('3.2', 'Nächtliche Unruhe', 'Nächtliche Unruhe'),
      C('3.3', 'Selbstverletzung', 'Selbstschädigendes und autoaggressives Verhalten'), C('3.4', 'Dinge beschädigen', 'Beschädigen von Gegenständen'),
      C('3.5', 'Körperliche Aggression', 'Physisch aggressives Verhalten gegenüber anderen Personen'), C('3.6', 'Verbale Aggression', 'Verbale Aggression'),
      C('3.7', 'Rufen / Schreien', 'Andere pflegerelevante vokale Auffälligkeiten'), C('3.8', 'Abwehr bei Pflege', 'Abwehr pflegerischer und anderer unterstützender Maßnahmen'),
      C('3.9', 'Wahnvorstellungen', 'Wahnvorstellungen'), C('3.10', 'Ängste', 'Ängste'), C('3.11', 'Antriebslos / niedergeschlagen', 'Antriebslosigkeit bei depressiver Stimmungslage'),
      C('3.12', 'Unpassendes Verhalten', 'Sozial inadäquate Verhaltensweisen'), C('3.13', 'Sonstiges unpassendes Handeln', 'Sonstige pflegerelevante inadäquate Handlungen')],
    4: [C('4.1', 'Oberkörper waschen', 'Waschen des vorderen Oberkörpers'), C('4.2', 'Kopf pflegen (Zähne, Haare, Rasur)', 'Körperpflege im Bereich des Kopfes'),
      C('4.3', 'Intimbereich waschen', 'Waschen des Intimbereichs'), C('4.4', 'Duschen / Baden', 'Duschen und Baden einschließlich Waschen der Haare'),
      C('4.5', 'Oberkörper anziehen', 'An- und Auskleiden des Oberkörpers'), C('4.6', 'Unterkörper anziehen', 'An- und Auskleiden des Unterkörpers'),
      C('4.7', 'Essen zubereiten / Getränk eingießen', 'Mundgerechtes Zubereiten der Nahrung und Eingießen von Getränken'), C('4.8', 'Essen', 'Essen'), C('4.9', 'Trinken', 'Trinken'),
      C('4.10', 'Toilette', 'Benutzen einer Toilette oder eines Toilettenstuhls'),
      C('4.11', 'Harninkontinenz / Katheter', 'Bewältigen der Folgen einer Harninkontinenz und Umgang mit Dauerkatheter und Urostoma'),
      C('4.12', 'Stuhlinkontinenz / Stoma', 'Bewältigen der Folgen einer Stuhlinkontinenz und Umgang mit Stoma'), C('4.13', 'Sondenernährung', 'Ernährung parenteral oder über Sonde')],
    5: [C('5.1', 'Medikamente', 'Medikation'), C('5.2', 'Spritzen', 'Injektionen'), C('5.3', 'Infusion / Zugang', 'Versorgung intravenöser Zugänge'),
      C('5.4', 'Absaugen / Sauerstoff', 'Absaugen und Sauerstoffgabe'), C('5.5', 'Einreiben / Kälte / Wärme', 'Einreibungen sowie Kälte- und Wärmeanwendungen'),
      C('5.6', 'Messen (Blutdruck, Zucker …)', 'Messung und Deutung von Körperzuständen'), C('5.7', 'Hilfsmittel am Körper', 'Körpernahe Hilfsmittel'),
      C('5.8', 'Verband / Wunde', 'Verbandswechsel und Wundversorgung'), C('5.9', 'Stoma versorgen', 'Versorgung mit Stoma'),
      C('5.10', 'Katheter / Abführen', 'Regelmäßige Einmalkatheterisierung und Nutzung von Abführmethoden'), C('5.11', 'Therapie zu Hause', 'Therapiemaßnahmen in häuslicher Umgebung'),
      C('5.12', 'Aufwendige Behandlung', 'Zeit- und technikintensive Maßnahmen in häuslicher Umgebung'), C('5.13', 'Arztbesuch', 'Arztbesuche'),
      C('5.14', 'Therapie / Einrichtung (bis 3 Std.)', 'Besuch anderer medizinischer oder therapeutischer Einrichtungen (bis zu drei Stunden)'),
      C('5.15', 'Lange Termine (über 3 Std.)', 'Zeitlich ausgedehnte Besuche medizinischer oder therapeutischer Einrichtungen (länger als drei Stunden)'),
      C('5.16', 'Diät / Vorschriften', 'Einhalten einer Diät oder anderer krankheits- oder therapiebedingter Verhaltensvorschriften')],
    6: [C('6.1', 'Tagesablauf gestalten', 'Gestaltung des Tagesablaufs und Anpassung an Veränderungen'), C('6.2', 'Ruhen und Schlafen', 'Ruhen und Schlafen'),
      C('6.3', 'Sich beschäftigen', 'Sichbeschäftigen'), C('6.4', 'Planen', 'Vornehmen von in die Zukunft gerichteten Planungen'),
      C('6.5', 'Umgang mit anderen', 'Interaktion mit Personen im direkten Kontakt'), C('6.6', 'Kontakte pflegen', 'Kontaktpflege zu Personen außerhalb des direkten Umfelds')],
  };
  const INDEPENDENCE = [
    { level: 0, label: 'selbstständig', plain: 'Allein geschafft', hint: 'keine Hilfe nötig', pdf: '0 selbstständig' },
    { level: 1, label: 'überwiegend selbstständig', plain: 'Etwas Hilfe', hint: 'erinnern, bereitlegen, kurz stützen', pdf: '1 überw. selbst.' },
    { level: 2, label: 'überwiegend unselbstständig', plain: 'Viel Hilfe', hint: 'größerer Teil durch mich', pdf: '2 überw. unselbst.' },
    { level: 3, label: 'unselbstständig', plain: 'Komplett übernommen', hint: 'ich habe es ganz gemacht', pdf: '3 unselbstständig' },
  ];
  const EVENT_TYPES = [
    { code: 'fall', title: 'Sturz' }, { code: 'night', title: 'Nächtliche Unruhe' }, { code: 'refusal', title: 'Abwehr bei der Pflege' },
    { code: 'danger', title: 'Gefährliche Situation' }, { code: 'doctor', title: 'Arzt- oder Therapietermin' }, { code: 'hospital', title: 'Krankenhaus' },
    { code: 'other', title: 'Sonstiges Vorkommnis' },
  ];
  const CHECKLIST = [
    { title: 'Unterlagen bereitlegen', items: [['doc_meds', 'Aktueller Medikamentenplan'], ['doc_reports', 'Arzt- und Krankenhausberichte der letzten Zeit'],
      ['doc_notices', 'Bescheide, z. B. Schwerbehindertenausweis oder frühere Pflegegutachten'], ['doc_therapy', 'Liste regelmäßiger Behandlungen und Therapien'],
      ['doc_aids', 'Liste der Hilfsmittel (z. B. Rollator, Pflegebett, Inkontinenzmaterial)'], ['doc_diary', 'Dieses Pflegetagebuch als PDF oder Ausdruck'],
      ['doc_service', 'Pflegedokumentation des Pflegedienstes, falls vorhanden']] },
    { title: 'Vor dem Termin', items: [['pre_period', 'Mindestens 7, besser 14 Tage regelmäßig dokumentiert'], ['pre_problems', 'Überlegt, wobei im Alltag Hilfe nötig ist und was noch allein geht'],
      ['pre_questions', 'Eigene Fragen und wichtige Beispiele notiert'], ['pre_present', 'Pflegeperson ist beim Termin dabei (bei Demenz besonders wichtig)'],
      ['pre_guardian', 'Rechtliche Betreuung oder Bevollmächtigte informiert, falls vorhanden'], ['pre_language', 'Übersetzung organisiert, falls nötig']] },
    { title: 'Beim Termin', items: [['at_honest', 'Den Alltag so schildern, wie er wirklich ist – nichts beschönigen'], ['at_normal', 'Wohnung und Erscheinungsbild im normalen Alltagszustand lassen'],
      ['at_examples', 'Schwierige Situationen mit konkreten Beispielen ansprechen'], ['at_private', 'Bei Bedarf um ein Gespräch unter vier Augen bitten'],
      ['at_night', 'Nächtliche Hilfe und Unruhe ausdrücklich erwähnen']] },
    { title: 'Nach dem Termin', items: [['post_report', 'Gutachten prüfen (kommt mit dem Bescheid oder bei der Pflegekasse anfordern)'],
      ['post_deadline', 'Frist für einen Widerspruch notiert (in der Regel ein Monat nach Bescheid)'], ['post_advice', 'Bei Unklarheiten Pflegeberatung oder Pflegestützpunkt fragen']] },
  ];
  const CHECK_IDS = CHECKLIST.flatMap((s) => s.items.map((i) => i[0]));
  const LEGAL = {
    DISCLAIMER: 'Unverbindliche Orientierung – ersetzt keine Begutachtung durch den Medizinischen Dienst. Über den Pflegegrad entscheidet allein die Pflegekasse auf Grundlage des Gutachtens.',
    PRIVACY: 'Alle Daten bleiben ausschließlich auf diesem Gerät.',
    NOT_A_DEVICE: 'PflegeLog DE ist kein Medizinprodukt. Die App stellt keine Diagnose, gibt keine Behandlungsempfehlung und keine Rechtsberatung und ersetzt keine Beratung durch eine Ärztin, einen Arzt, eine Pflegefachperson, eine Pflegeberatung oder den Medizinischen Dienst. Aus der Orientierung entsteht kein Anspruch auf einen Pflegegrad.',
    MINUTES_VS_GRADE: 'Die Minuten beschreiben den Aufwand der Pflegeperson. Der Selbstständigkeitsgrad beschreibt, wie selbstständig die Person bei diesem Anlass war. In die Orientierung zum Pflegegrad gehen nur die Grade ein, nicht die Minuten und nicht die Nachteinsätze.',
    CHECKLIST_NOTE: 'Allgemeine Hinweise zur Vorbereitung, angelehnt an öffentliche Informationen (u. a. gesund.bund.de). Keine Rechtsberatung. Bei Fragen helfen Pflegestützpunkte und die Pflegeberatung der Pflegekasse.',
    PDF_SIGNATURE: 'Ich versichere, dass die Angaben nach bestem Wissen aus dem Pflegealltag stammen.',
    METHOD: 'Vereinfachung gegenüber dem Neuen Begutachtungsassessment nach § 15 SGB XI: Einzelkriterien und die Punktetabellen der Anlage 2 werden nicht verwendet. Je Modul wird der Mittelwert der dokumentierten Selbstständigkeitsgrade von 0 bis 3 gebildet und linear auf 0 bis 100 Punkte umgerechnet (Mittelwert geteilt durch 3, mal 100). Gewichtung: Mobilität 10 Prozent, der höhere Wert aus Kognition (Modul 2) und Verhalten (Modul 3) 15 Prozent, Selbstversorgung 40 Prozent, krankheitsbedingte Anforderungen 20 Prozent, Alltag und soziale Kontakte 15 Prozent. Bei Gleichstand von Modul 2 und 3 wird Modul 2 gezählt; der Zahlenwert ändert sich dadurch nicht. Module ohne Einträge gehen mit 0 Punkten ein und können den Wert senken. Die gewichteten Punkte werden auf eine Nachkommastelle gerundet. Schwellen: ab 12,5 Pflegegrad 1, ab 27 Pflegegrad 2, ab 47,5 Pflegegrad 3, ab 70 Pflegegrad 4, ab 90 Pflegegrad 5. Darunter liegt das Ergebnis unter Pflegegrad 1. Minuten und Nachteinsätze verändern die Punkte nicht. Besondere Bedarfskonstellationen nach § 15 Absatz 4 SGB XI werden nicht geprüft.',
  };

  const moduleOf = (n) => MODULES.find((m) => m.n === n) || null;
  const indOf = (l) => INDEPENDENCE.find((i) => i.level === l) || null;
  const eventOf = (c) => EVENT_TYPES.find((e) => e.code === c) || null;
  const criterion = (code) => { for (const k in CRITERIA) { const c = CRITERIA[k].find((x) => x.code === code); if (c) return c; } return null; };
  /** Nur Codes des Moduls, ohne Dubletten, in amtlicher Reihenfolge. */
  const normCrit = (n, codes) => { const s = new Set(codes || []); return (CRITERIA[n] || []).filter((c) => s.has(c.code)).map((c) => c.code); };
  const critLabels = (e) => normCrit(e.module, e.criteria).map((c) => criterion(c).label);

  // ---------------- Zeit (Ortszeit des Geräts) ----------------
  const pad = (x) => String(x).padStart(2, '0');
  const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d.getTime()); };
  const todayKey = () => dayKey(Date.now());
  const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
  const isNight = (h, m) => { const x = h * 60 + m; return x >= 22 * 60 || x < 6 * 60; };
  const msAt = (k, h, m) => { const d = parseDay(k); d.setHours(h, m, 0, 0); return d.getTime(); };

  // ---------------- Format ----------------
  const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const WDS = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const F = {
    int: (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
    dec1: (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ','),
    date: (k) => { const d = parseDay(k); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; },
    dateMs: (ms) => F.date(dayKey(ms)),
    time: (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; },
    longDate: (k) => { const d = parseDay(k); return `${WD[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]} ${d.getFullYear()}`; },
    shortDay: (k) => { const d = parseDay(k); return `${WDS[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`; },
    weekday: (k) => WD[parseDay(k).getDay()],
    dayMonth: (k) => { const d = parseDay(k); return `${d.getDate()}. ${MON[d.getMonth()]}`; },
    dateTime: (ms) => `${F.dateMs(ms)} ${F.time(ms)}`,
    duration: (m) => { const h = Math.floor(m / 60), r = m % 60; return h === 0 ? `${r} Min.` : r === 0 ? `${h} Std.` : `${h} Std. ${r} Min.`; },
    entries: (n) => (n === 1 ? '1 Eintrag' : `${F.int(n)} Einträge`),
    pgLong: (g) => (g === 0 ? 'Kein Pflegegrad' : `Pflegegrad ${g}`),
    orientation: (g) => (g == null ? 'Keine Berechnung' : g === 0 ? 'Unter Pflegegrad 1' : `Pflegegrad ${g}`),
    birthYear: (y) => (y > 0 ? String(y) : 'nicht angegeben'),
  };

  // ---------------- Statistik ----------------
  function stats(entries) {
    const byModule = MODULES.map((m) => {
      const list = entries.filter((e) => e.module === m.n);
      const counts = {};
      list.forEach((e) => (e.criteria || []).forEach((c) => (counts[c] = (counts[c] || 0) + 1)));
      const top = CRITERIA[m.n].map((c, i) => ({ c, n: counts[c.code] || 0, i })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.i - b.i);
      const gradeSum = list.reduce((s, e) => s + e.independence, 0);
      return { module: m, count: list.length, minutes: list.reduce((s, e) => s + e.durationMinutes, 0), nights: list.filter((e) => e.nightShift).length,
        avg: list.length ? Math.round((gradeSum / list.length) * 10) / 10 : null, top };
    });
    return { count: entries.length, minutes: entries.reduce((s, e) => s + e.durationMinutes, 0), nights: entries.filter((e) => e.nightShift).length, byModule };
  }
  function days(entries, events, from, to) {
    if (daysBetween(from, to) < 0) return [];
    const out = [];
    for (let k = from; daysBetween(k, to) >= 0; k = addDays(k, 1)) {
      const list = entries.filter((e) => dayKey(e.occurredAtEpochMs) === k);
      out.push({ day: k, count: list.length, minutes: list.reduce((s, e) => s + e.durationMinutes, 0), nights: list.filter((e) => e.nightShift).length,
        events: events.filter((e) => dayKey(e.occurredAtEpochMs) === k).length, modules: [...new Set(list.map((e) => e.module))].sort() });
    }
    return out;
  }
  function streak(daySet, today) {
    let d = daySet.has(today) ? today : addDays(today, -1), n = 0;
    while (daySet.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function progress(person, entries, today) {
    const set = new Set(entries.map((e) => dayKey(e.occurredAtEpochMs)));
    const start = person && person.docStart, len = (person && person.docDays) || 14;
    const end = start ? addDays(start, len - 1) : null;
    const inP = (k) => start && daysBetween(start, k) >= 0 && daysBetween(k, end) >= 0;
    const dayIndex = start ? Math.max(0, daysBetween(start, today) + 1) : 0;
    const documented = start ? [...set].filter((k) => inP(k) && daysBetween(k, today) >= 0).length : 0;
    const covered = new Set((start ? entries.filter((e) => inP(dayKey(e.occurredAtEpochMs))) : entries).map((e) => e.module));
    const todayCount = entries.filter((e) => dayKey(e.occurredAtEpochMs) === today).length;
    const goal = (person && person.dailyGoal) || 4;
    return { dayIndex, docDays: len, documented, todayCount, goal, streak: streak(set, today), covered,
      todayFrac: Math.min(1, todayCount / goal), periodFrac: Math.min(1, documented / len), goalReached: todayCount >= goal,
      finished: dayIndex > len, running: dayIndex >= 1 && dayIndex <= len };
  }

  // ---------------- Pflegegrad-Orientierung (exakt wie BigDecimal-Variante, ganzzahlig) ----------------
  const W = { 1: 10, 2: 15, 3: 15, 4: 40, 5: 20, 6: 15 };
  const divHalfUp = (a, b) => Math.floor((2 * a + b) / (2 * b)); // a,b >= 0
  function previewFromScores(score4) { // score4[n] = Punkte * 10000 (ganzzahlig) oder null
    const cog = score4[2], beh = score4[3];
    const counted = cog == null && beh == null ? null : cog == null ? 3 : beh == null ? 2 : beh > cog ? 3 : 2;
    let total = 0; // Einheiten 1e-6 Punkte
    const modules = MODULES.map((m) => {
      const included = m.n === 2 || m.n === 3 ? m.n === counted : true;
      const s = score4[m.n];
      const contrib = included ? (s || 0) * W[m.n] : 0;
      total += contrib;
      return { module: m, score: s == null ? null : s / 10000, included, weight: included ? W[m.n] : 0 };
    });
    const rounded10 = divHalfUp(total, 100000); // Punkte * 10
    const pts = rounded10 / 10;
    const grade = pts < 12.5 ? 0 : pts < 27 ? 1 : pts < 47.5 ? 2 : pts < 70 ? 3 : pts < 90 ? 4 : 5;
    return { has: true, points: pts, grade, modules, counted, missing: modules.filter((x) => x.score == null).map((x) => x.module) };
  }
  function preview(entries) {
    if (!entries.length) return { has: false, points: 0, grade: null, modules: MODULES.map((m) => ({ module: m, score: null, included: false, weight: 0 })), counted: null, missing: MODULES.slice() };
    const s = {};
    MODULES.forEach((m) => {
      const g = entries.filter((e) => e.module === m.n).map((e) => e.independence);
      s[m.n] = g.length ? divHalfUp(g.reduce((a, b) => a + b, 0) * 100 * 10000, g.length * 3) : null;
    });
    return previewFromScores(s);
  }

  // ---------------- Prüfungen ----------------
  const MAX_NOTE = 500;
  const sanitizeNote = (t) => String(t || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, MAX_NOTE);
  const sanitizeLine = (t, max = 120) => String(t || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max);
  const parseMinutes = (t) => { const s = String(t || '').trim(); if (!/^\d+$/.test(s)) return null; const v = Number(s); return v >= 1 && v <= 1440 ? v : null; };
  function checkPerson(name, yearText, grade, year) {
    const err = [], n = sanitizeLine(name, 200), yt = String(yearText || '').trim();
    if (!n) err.push('Bitte den Namen der gepflegten Person eintragen.');
    if (n.length > 80) err.push('Der Name der gepflegten Person ist zu lang.');
    if (yt && (!/^\d{4}$/.test(yt) || Number(yt) < 1900 || Number(yt) > year)) err.push(`Bitte das Geburtsjahr vierstellig eintragen, zwischen 1900 und ${year}.`);
    if (!(grade >= 0 && grade <= 5)) err.push('Bitte den aktuellen Pflegegrad wählen.');
    return err;
  }

  // ---------------- Sicherung (gleiches Format wie Android, Version 2; liest auch Version 1) ----------------
  function berlinIso(ms) { const d = new Date(ms), o = -d.getTimezoneOffset(), s = o >= 0 ? '+' : '-';
    return `${dayKey(ms)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${s}${pad(Math.floor(Math.abs(o) / 60))}:${pad(Math.abs(o) % 60)}`; }
  function encodeBackup(data, appVersion) {
    const byT = (a, b) => a.occurredAtEpochMs - b.occurredAtEpochMs || a.id - b.id;
    return JSON.stringify({
      format: 'pflegelog-backup', version: 2, exportedAt: new Date().toISOString(), appVersion: appVersion || '1.0.0',
      persons: data.persons.map((p) => ({ id: p.id, caredForName: p.caredForName, birthYear: p.birthYear || 0, pflegegrad: p.pflegegrad, caregiverName: p.caregiverName || '',
        insurer: p.insurer || '', docStart: p.docStart || null, docDays: p.docDays, dailyGoal: p.dailyGoal, aids: p.aids || [], questions: p.questions || [],
        checklist: [...(p.checklist || [])].sort(), appointment: p.appointment || null, doctors: p.doctors || '' })),
      entries: data.entries.slice().sort(byT).map((e) => ({ id: e.id, personId: e.personId, occurredAtEpochMs: e.occurredAtEpochMs, occurredAtBerlin: berlinIso(e.occurredAtEpochMs),
        module: e.module, independence: e.independence, durationMinutes: e.durationMinutes, note: e.note || '', nightShift: !!e.nightShift, criteria: normCrit(e.module, e.criteria) })),
      events: data.events.slice().sort(byT).map((e) => ({ id: e.id, personId: e.personId, occurredAtEpochMs: e.occurredAtEpochMs, occurredAtBerlin: berlinIso(e.occurredAtEpochMs),
        type: e.type, note: e.note || '', durationMinutes: e.durationMinutes || 0 })),
      medications: data.medications.map((m) => ({ id: m.id, personId: m.personId, name: m.name, dose: m.dose || '', schedule: m.schedule || '', needsHelp: !!m.needsHelp, note: m.note || '' })),
    }, null, 1);
  }
  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseDay(s));
  const validTime = (ms) => Number.isFinite(ms) && ms > 0 && ms < Date.UTC(2100, 0, 1);
  function parseBackup(raw) {
    const text = String(raw || '').replace(/^﻿/, '').trim();
    if (!text) return { error: 'Die Datei ist leer.' };
    if (text.length > 5000000) return { error: 'Die Datei ist ungewöhnlich groß.' };
    let f; try { f = JSON.parse(text); } catch (e) { return { error: 'Die Datei ist kein gültiges PflegeLog-Backup.' }; }
    if (!f || typeof f !== 'object') return { error: 'Die Datei ist kein gültiges PflegeLog-Backup.' };
    if (f.format !== 'pflegelog-backup') return { error: 'Die Datei ist kein PflegeLog-Backup.' };
    if (!(f.version >= 1 && f.version <= 2)) return { error: `Diese Sicherung hat Version ${f.version} und kann hier nicht gelesen werden.` };
    const E = Array.isArray(f.entries) ? f.entries : [], V = Array.isArray(f.events) ? f.events : [], M = Array.isArray(f.medications) ? f.medications : [];
    if (E.length + V.length + M.length > 20000) return { error: 'Die Sicherung enthält zu viele Einträge.' };
    const persons = [];
    const vp = (r) => {
      const n = String(r.caredForName || '').trim();
      if (!n || n.length > 80 || String(r.caregiverName || '').trim().length > 80) return null;
      const by = r.birthYear || 0; if (by !== 0 && (by < 1900 || by > 2100)) return null;
      if (!(r.pflegegrad >= 0 && r.pflegegrad <= 5) || !(r.id > 0)) return null;
      const dd = r.docDays == null ? 14 : r.docDays, dg = r.dailyGoal == null ? 4 : r.dailyGoal;
      if (!(dd >= 1 && dd <= 60) || !(dg >= 1 && dg <= 30)) return null;
      if (r.docStart != null && !isDay(r.docStart)) return null;
      if (r.appointment != null && !isDay(r.appointment)) return null;
      return { id: r.id, caredForName: n, birthYear: by, pflegegrad: r.pflegegrad, caregiverName: String(r.caregiverName || '').trim(), insurer: String(r.insurer || '').trim().slice(0, 80),
        docStart: r.docStart || null, docDays: dd, dailyGoal: dg, aids: (r.aids || []).map((x) => String(x).trim().slice(0, 120)).filter(Boolean),
        questions: (r.questions || []).map((x) => String(x).trim().slice(0, 300)).filter(Boolean), checklist: (r.checklist || []).filter((x) => CHECK_IDS.includes(x)),
        appointment: r.appointment || null, doctors: String(r.doctors || '').trim().slice(0, 500) };
    };
    if (f.version === 1) {
      if (f.profile) { const p = vp(Object.assign({ id: 1 }, f.profile)); if (!p) return { error: 'Das Profil in der Sicherung ist ungültig.' }; persons.push(p); }
      else if (E.length) persons.push(vp({ id: 1, caredForName: 'Gepflegte Person', pflegegrad: 0 }));
    } else {
      for (const r of (f.persons || [])) { const p = vp(r || {}); if (!p) return { error: 'Eine Person in der Sicherung ist ungültig.' }; persons.push(p); }
      if (new Set(persons.map((p) => p.id)).size !== persons.length) return { error: 'Die Sicherung enthält doppelte Personen.' };
    }
    const ids = new Set(persons.map((p) => p.id)), seen = new Set(), entries = [];
    for (let i = 0; i < E.length; i++) {
      const r = E[i] || {}, pid = f.version === 1 ? 1 : r.personId == null ? 1 : r.personId;
      const ok = moduleOf(r.module) && indOf(r.independence) && r.durationMinutes >= 1 && r.durationMinutes <= 1440 && String(r.note || '').length <= 500 && r.id >= 0 && validTime(r.occurredAtEpochMs);
      if (!ok) return { error: `Eintrag ${i + 1} in der Sicherung ist ungültig.` };
      if (!ids.has(pid)) return { error: `Eintrag ${i + 1} gehört zu keiner Person.` };
      if (r.id !== 0 && seen.has(r.id)) return { error: 'Die Sicherung enthält eine doppelte Eintragsnummer.' };
      seen.add(r.id);
      entries.push({ id: r.id, personId: pid, occurredAtEpochMs: r.occurredAtEpochMs, module: r.module, independence: r.independence, durationMinutes: r.durationMinutes,
        note: String(r.note || '').trim(), nightShift: !!r.nightShift, criteria: normCrit(r.module, r.criteria) });
    }
    const events = [];
    for (let i = 0; i < V.length; i++) {
      const r = V[i] || {};
      if (!eventOf(r.type) || !ids.has(r.personId) || String(r.note || '').length > 500 || !validTime(r.occurredAtEpochMs) || !((r.durationMinutes || 0) >= 0 && (r.durationMinutes || 0) <= 1440)) {
        return { error: `Vorkommnis ${i + 1} in der Sicherung ist ungültig.` };
      }
      events.push({ id: r.id, personId: r.personId, occurredAtEpochMs: r.occurredAtEpochMs, type: r.type, note: String(r.note || '').trim(), durationMinutes: r.durationMinutes || 0 });
    }
    const medications = [];
    for (let i = 0; i < M.length; i++) {
      const r = M[i] || {}, n = String(r.name || '').trim();
      if (!ids.has(r.personId) || !n || n.length > 120 || String(r.dose || '').length > 120 || String(r.schedule || '').length > 200 || String(r.note || '').length > 500) {
        return { error: `Medikament ${i + 1} in der Sicherung ist ungültig.` };
      }
      medications.push({ id: r.id, personId: r.personId, name: n, dose: String(r.dose || '').trim(), schedule: String(r.schedule || '').trim(), needsHelp: r.needsHelp !== false, note: String(r.note || '').trim() });
    }
    return { data: { persons, entries, events, medications } };
  }

  // ---------------- CSV ----------------
  function csvCell(raw) { let v = String(raw).replace(/\r\n|\r|\n/g, ' '); if (v && '=+-@\t'.includes(v[0])) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }
  function csv(entries, events) {
    const rows = entries.map((e) => [e.occurredAtEpochMs, ['Eintrag', F.dateMs(e.occurredAtEpochMs), F.time(e.occurredAtEpochMs), moduleOf(e.module).title,
      normCrit(e.module, e.criteria).map((c) => `${c} ${criterion(c).official}`).join(', '), String(e.independence), indOf(e.independence).label, String(e.durationMinutes),
      e.nightShift ? 'ja' : 'nein', e.note || '']])
      .concat(events.map((e) => [e.occurredAtEpochMs, ['Vorkommnis', F.dateMs(e.occurredAtEpochMs), F.time(e.occurredAtEpochMs), eventOf(e.type).title, '', '', '',
        e.durationMinutes > 0 ? String(e.durationMinutes) : '', '', e.note || '']]))
      .sort((a, b) => a[0] - b[0]);
    return '﻿' + ['Art', 'Datum', 'Uhrzeit', 'Modul', 'Kriterien', 'Hilfe (0-3)', 'Hilfe', 'Minuten', 'Nacht', 'Notiz'].join(';') + '\r\n' +
      rows.map((r) => r[1].map(csvCell).join(';')).join('\r\n') + (rows.length ? '\r\n' : '');
  }

  Object.assign(PL, { MODULES, CRITERIA, INDEPENDENCE, EVENT_TYPES, CHECKLIST, CHECK_IDS, LEGAL, moduleOf, indOf, eventOf, criterion, normCrit, critLabels,
    dayKey, parseDay, addDays, todayKey, daysBetween, isNight, msAt, pad, F, stats, days, streak, progress, preview, previewFromScores, divHalfUp,
    MAX_NOTE, sanitizeNote, sanitizeLine, parseMinutes, checkPerson, encodeBackup, parseBackup, csv, csvCell });
  if (typeof module !== 'undefined') module.exports = PL;
})(typeof window !== 'undefined' ? window : globalThis);
