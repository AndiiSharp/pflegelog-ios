/* PflegeLog – PDF-Erzeugung ohne Bibliothek (Helvetica, WinAnsi). Gleiches Layout wie die Android-App. */
(function (global) {
  'use strict';
  const PL = global.PL;
  const SPECIAL = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
    '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };
  const REV = Object.fromEntries(Object.entries(SPECIAL).map(([k, v]) => [v, k]));
  function winAnsi(ch) { const c = ch.charCodeAt(0); if ((c >= 32 && c <= 126) || (c >= 0xa0 && c <= 0xff)) return c; return SPECIAL[ch] == null ? null : SPECIAL[ch]; }
  function encodeLiteral(text) {
    let body = '';
    for (const ch of String(text).replace(/\r\n?/g, '\n')) {
      let piece;
      if (ch === '\n') piece = '\\n';
      else if (ch === '\t') piece = ' ';
      else {
        const code = winAnsi(ch) == null ? 63 : winAnsi(ch);
        piece = code === 40 ? '\\(' : code === 41 ? '\\)' : code === 92 ? '\\\\' : code >= 32 && code <= 126 ? String.fromCharCode(code) : '\\' + code.toString(8).padStart(3, '0');
      }
      for (const o of piece) {
        const tail = body.slice(-16) + o;
        if (tail.endsWith('endstream') || tail.endsWith('endobj')) body += '\\\n';
        body += o;
      }
    }
    return '(' + body + ')';
  }
  function decodeLiteral(lit) {
    const b = lit.slice(1, -1); let out = '';
    for (let i = 0; i < b.length;) {
      const ch = b[i];
      if (ch !== '\\') { const c = ch.charCodeAt(0); out += REV[c] || ch; i++; continue; }
      const nx = b[i + 1];
      if (nx === 'n') { out += '\n'; i += 2; } else if (nx === '\n') i += 2;
      else if (nx >= '0' && nx <= '7') { let j = i + 1, v = 0, k = 0; while (j < b.length && k < 3 && b[j] >= '0' && b[j] <= '7') { v = v * 8 + (b.charCodeAt(j) - 48); j++; k++; } out += REV[v] || String.fromCharCode(v); i = j; }
      else { out += nx; i += 2; }
    }
    return out;
  }
  function charUnits(ch) {
    if (ch === ' ') return 300; if ('ilIjìíîï'.includes(ch)) return 278; if ('ftr'.includes(ch)) return 340; if (',.:;\'|'.includes(ch)) return 300; if ('-/()'.includes(ch)) return 340;
    if (ch === 'm') return 860; if (ch === 'w') return 760; if (ch === 'M' || ch === 'W') return 960; if ('ÄÖÜ'.includes(ch)) return 760;
    if (ch >= 'A' && ch <= 'Z') return 720; if (ch >= '0' && ch <= '9') return 556; return 580;
  }
  function textWidth(t, size, bold) { let u = 0; for (const ch of t) u += charUnits(ch); const w = (u / 1000) * size; return bold ? w * 1.07 : w; }
  function wrap(text, size, maxW, bold) {
    const res = [];
    for (const para of String(text).replace(/\r\n?/g, '\n').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { res.push(''); continue; }
      let line = '';
      for (const w of words) {
        const cand = line ? line + ' ' + w : w;
        if (textWidth(cand, size, bold) <= maxW) { line = cand; continue; }
        if (line) { res.push(line); line = ''; }
        let rest = w;
        while (textWidth(rest, size, bold) > maxW && rest.length > 1) {
          let cut = rest.length - 1; while (cut > 1 && textWidth(rest.slice(0, cut), size, bold) > maxW) cut--;
          res.push(rest.slice(0, cut)); rest = rest.slice(cut);
        }
        line = rest;
      }
      if (line) res.push(line);
    }
    return res.length ? res : [''];
  }

  const PAGE_W = 595.28, PAGE_H = 841.89, MARGIN = 40, CW = PAGE_W - 80, TOP = PAGE_H - 52, BOTTOM = 54;
  const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  const INK = rgb(0x1f1b16), SOFT = rgb(0x574e45), WHITE = [1, 1, 1], PRIMARY = rgb(0x1b6b63), HONEY = rgb(0xf4b942), TINT = rgb(0xddefeb),
    TILE = rgb(0xfbf6ef), BANNER = rgb(0xfff1d6), HEADER = rgb(0xe7e3dc), ZEBRA = rgb(0xf9f7f4), RULE = rgb(0xccc4ba);
  const MOD_RGB = { 1: rgb(0x2f62b8), 2: rgb(0x6a4bb0), 3: rgb(0xb33a5e), 4: rgb(0x19786e), 5: rgb(0xa8520e), 6: rgb(0x3f7d2a) };
  const n2 = (v) => v.toFixed(2);

  function generate(r) {
    const pages = []; let page = -1, y = 0, cols = [], inTable = false, stripe = false;
    const person = r.person, opt = Object.assign({ orientation: true, events: true, meds: true, questions: true }, r.options || {});
    const title = 'Pflegetagebuch' + (person ? ' – ' + person.caredForName : '');
    const put = (s) => { pages[page] += s; };
    const text = (x, base, v, size, bold, c) => { if (!v) return; put(`BT\n/${bold ? 'F2' : 'F1'} ${n2(size)} Tf\n${n2(c[0])} ${n2(c[1])} ${n2(c[2])} rg\n1 0 0 1 ${n2(x)} ${n2(base)} Tm\n${encodeLiteral(v)} Tj\nET\n`); };
    const fill = (x, yb, w, h, c) => put(`q\n${n2(c[0])} ${n2(c[1])} ${n2(c[2])} rg\n${n2(x)} ${n2(yb)} ${n2(w)} ${n2(h)} re\nf\nQ\n`);
    const stroke = (x, yb, w, h, c, s) => put(`q\n${n2(s)} w\n${n2(c[0])} ${n2(c[1])} ${n2(c[2])} RG\n${n2(x)} ${n2(yb)} ${n2(w)} ${n2(h)} re\nS\nQ\n`);
    const line = (x1, y1, x2, y2, s, c, pg) => { const t = `q\n${n2(s)} w\n${n2(c[0])} ${n2(c[1])} ${n2(c[2])} RG\n${n2(x1)} ${n2(y1)} m\n${n2(x2)} ${n2(y2)} l\nS\nQ\n`; if (pg == null) put(t); else pages[pg] += t; };
    function newPage() {
      pages.push(''); page = pages.length - 1;
      fill(0, PAGE_H - 10, PAGE_W, 10, PRIMARY); fill(0, PAGE_H - 13, PAGE_W, 3, HONEY);
      text(MARGIN, PAGE_H - 30, 'PflegeLog DE', 9, true, PRIMARY);
      text(PAGE_W - MARGIN - textWidth(title, 9, false), PAGE_H - 30, title, 9, false, SOFT);
      line(MARGIN, PAGE_H - 38, PAGE_W - MARGIN, PAGE_H - 38, 0.6, RULE);
      y = TOP;
    }
    const need = (h) => { if (y - h >= BOTTOM) return; newPage(); if (inTable) header(); };
    const gap = (h) => { if (y - h < BOTTOM) { need(h); return; } y -= h; };
    const tline = (v, size, bold, c) => { need(size + 4); text(MARGIN, y - size, v, size, bold, c || INK); y -= size + 4; };
    const para = (v, size, bold, c) => wrap(v, size, CW, bold).forEach((l) => (l ? tline(l, size, bold, c) : gap(size * 0.6)));
    function section(t) { need(60); gap(6); tline(t, 14, true, PRIMARY); line(MARGIN, y, PAGE_W - MARGIN, y, 1, PRIMARY); gap(7); }
    function infoBox(head, rows) {
      const lw = 150, size = 11, wr = rows.map(([k, v]) => [k, wrap(v, size, CW - lw - 24, true)]);
      const h = 26 + wr.reduce((s, x) => s + x[1].length, 0) * (size + 5) + 8; need(h);
      fill(MARGIN, y - h, CW, h, TINT); fill(MARGIN, y - h, 4, h, PRIMARY);
      text(MARGIN + 14, y - 17, head.toUpperCase(), 8.5, true, PRIMARY);
      let b = y - 26 - size;
      wr.forEach(([k, ls]) => { text(MARGIN + 14, b, k, size - 1, false, SOFT); ls.forEach((l) => { text(MARGIN + lw, b, l, size, true, INK); b -= size + 5; }); });
      y -= h;
    }
    function tiles(items) {
      const w = (CW - 20) / 3, h = 54;
      for (let i = 0; i < items.length; i += 3) {
        need(h + 8);
        items.slice(i, i + 3).forEach(([v, l], j) => { const x = MARGIN + j * (w + 10); fill(x, y - h, w, h, TILE); stroke(x, y - h, w, h, RULE, 0.6); text(x + 10, y - 24, v, 15, true, PRIMARY); text(x + 10, y - 42, l, 8.5, false, SOFT); });
        y -= h + 8;
      }
    }
    function banner(v) {
      const ls = wrap(v, 9.5, CW - 20, false), h = ls.length * 12.5 + 14; need(h);
      fill(MARGIN, y - h, CW, h, BANNER); fill(MARGIN, y - h, 4, h, HONEY);
      let b = y - 9 - 9.5; ls.forEach((l) => { text(MARGIN + 12, b, l, 9.5, false, INK); b -= 12.5; }); y -= h;
    }
    function header() { fill(MARGIN, y - 17, CW, 17, PRIMARY); let x = MARGIN; cols.forEach((c) => { text(x + 4, y - 12, c[0], 8.5, true, WHITE); x += c[1]; }); y -= 17; }
    function table(c) { cols = c; if (y - 40 < BOTTOM) newPage(); inTable = true; header(); }
    function endTable() { inTable = false; cols = []; gap(4); }
    function ellipsize(l, f, w) { if (textWidth(l + '…', f, false) <= w) return l + '…'; let c = l; while (c && textWidth(c + '…', f, false) > w) c = c.slice(0, -1); return c + '…'; }
    function row(cells, o) {
      o = o || {}; const f = 8.5, max = o.max || 4;
      const wr = cells.map((cell, i) => { const w = (cols[i] ? cols[i][1] : 40) - 8; const ls = wrap(cell, f, w, !!o.bold); return ls.length <= max ? ls : ls.slice(0, max - 1).concat([ellipsize(ls[max - 1], f, w)]); });
      const h = Math.max(...wr.map((x) => Math.max(1, x.length))) * (f + 2.5) + 7;
      if (y - h < BOTTOM) { newPage(); header(); }
      stripe = !stripe; const bg = o.fill || (stripe ? ZEBRA : null);
      if (bg) fill(MARGIN, y - h, CW, h, bg); if (o.accent) fill(MARGIN, y - h, 3, h, o.accent);
      let x = MARGIN;
      wr.forEach((ls, i) => { let t = y - 3; ls.forEach((l) => { text(x + 4 + (i === 0 && o.accent ? 2 : 0), t - f, l, f, !!o.bold, INK); t -= f + 2.5; }); x += cols[i][1]; });
      line(MARGIN, y - h, PAGE_W - MARGIN, y - h, 0.3, RULE); y -= h;
    }
    function dayRow(v) { const h = 16; if (y - h - 30 < BOTTOM) { newPage(); header(); } fill(MARGIN, y - h, CW, h, TINT); text(MARGIN + 6, y - 11.5, v, 9, true, PRIMARY); y -= h; stripe = false; }

    const F = PL.F;
    const byT = (a, b) => a.occurredAtEpochMs - b.occurredAtEpochMs || a.id - b.id;
    const entries = r.entries.slice().sort(byT), events = (r.events || []).slice().sort(byT), meds = r.medications || [];
    const st = PL.stats(entries);
    const from = r.from || (entries[0] && PL.dayKey(entries[0].occurredAtEpochMs)), to = r.to || (entries.length && PL.dayKey(entries[entries.length - 1].occurredAtEpochMs));
    const dlist = from && to ? PL.days(entries, events, from, to) : [];

    // Deckblatt
    newPage(); gap(10);
    tline('Pflegetagebuch', 26, true, PRIMARY);
    tline('für die Begutachtung durch den Medizinischen Dienst', 13, true, INK); gap(6);
    para(`Erstellt am ${F.dateTime(r.generatedAt || Date.now())} Uhr mit PflegeLog DE ${r.appVersion || '1.0.0'}. Alle Angaben wurden von der Pflegeperson im Alltag auf dem eigenen Gerät erfasst.`, 9.5, false, SOFT);
    gap(10);
    infoBox('Angaben', person ? [['Gepflegte Person', person.caredForName], ['Geburtsjahr', F.birthYear(person.birthYear)], ['Bisheriger Pflegegrad', F.pgLong(person.pflegegrad)]]
      .concat(person.insurer ? [['Pflegekasse', person.insurer]] : []).concat([['Pflegeperson', person.caregiverName || 'keine Angabe']])
      .concat(person.appointment ? [['Begutachtungstermin', F.longDate(person.appointment)]] : []) : [['Gepflegte Person', 'keine Angabe']]);
    gap(10);
    infoBox('Dokumentationszeitraum', [['Zeitraum', from && to ? `${F.date(from)} bis ${F.date(to)}` : 'Gesamtes Tagebuch'], ['Auswahl', r.periodLabel || '']]);
    gap(12); tline('Auf einen Blick', 13, true, PRIMARY); gap(4);
    tiles([[F.int(st.count), 'Einträge'], [F.duration(st.minutes), 'Hilfe insgesamt'], [F.duration(dlist.length ? Math.floor(st.minutes / dlist.length) : 0), 'Hilfe pro Tag (Ø)'],
      [F.int(st.nights), 'Nachteinsätze (22–6 Uhr)'], [dlist.length ? `${dlist.filter((d) => d.count > 0).length} von ${dlist.length}` : '–', 'Tage mit Einträgen'], [F.int(events.length), 'Besondere Vorkommnisse']]);
    gap(12); banner(PL.LEGAL.NOT_A_DEVICE); gap(8); para(PL.LEGAL.MINUTES_VS_GRADE, 9, false, SOFT);

    // 1. Module
    newPage(); section('1. Zusammenfassung nach Modulen');
    para('Die sechs Module entsprechen den Bereichen der Begutachtung (§ 14 Abs. 2 SGB XI). Ø Hilfe: 0 selbstständig, 1 überwiegend selbstständig, 2 überwiegend unselbstständig, 3 unselbstständig. Bei „Häufig dokumentiert“ steht die Nummer des Kriteriums nach Anlage 1 zu § 15 SGB XI.', 9, false, SOFT);
    gap(4);
    table([['Modul', 108], ['Einträge', 44], ['Zeit', 78], ['Nacht', 36], ['Ø Hilfe', 40], ['Häufig dokumentiert', CW - 306]]);
    st.byModule.forEach((m) => row([m.module.pdf, F.int(m.count), m.minutes ? F.duration(m.minutes) : '–', F.int(m.nights), m.avg == null ? '–' : F.dec1(m.avg),
      m.top.slice(0, 4).map((x) => `${x.c.code} ${x.c.official} (${x.n}×)`).join(', ') || '–'], { max: 6, accent: MOD_RGB[m.module.n] }));
    row(['Gesamt', F.int(st.count), F.duration(st.minutes), F.int(st.nights), '', ''], { bold: true, fill: HEADER });
    endTable();

    // 2. Tage
    if (dlist.length) {
      gap(6); section('2. Tagesübersicht');
      table([['Tag', 82], ['Einträge', 50], ['Zeit', 70], ['Nacht', 42], ['Vorkomm.', 52], ['Bereiche', CW - 296]]);
      dlist.forEach((d) => row([F.shortDay(d.day), d.count ? F.int(d.count) : '–', d.minutes ? F.duration(d.minutes) : '–', d.nights ? F.int(d.nights) : '–', d.events ? F.int(d.events) : '–',
        d.modules.map((n) => PL.moduleOf(n).pdf).join(', ') || 'keine Einträge']));
      row(['Summe', F.int(st.count), F.duration(st.minutes), F.int(st.nights), F.int(events.length), ''], { bold: true, fill: HEADER });
      endTable();
    }

    // 3. Nacht
    gap(6); section('3. Hilfe in der Nacht (22–6 Uhr)');
    const nights = entries.filter((e) => e.nightShift);
    if (!nights.length) para('Im Zeitraum wurden keine Nachteinsätze dokumentiert.', 10);
    else {
      para(`${F.int(nights.length)} Nachteinsätze an ${new Set(nights.map((e) => PL.dayKey(e.occurredAtEpochMs))).size} Tagen · zusammen ${F.duration(nights.reduce((s, e) => s + e.durationMinutes, 0))}`, 10, true);
      gap(2); table([['Datum', 56], ['Zeit', 34], ['Modul', 94], ['Was', 132], ['Dauer', 48], ['Notiz', CW - 364]]);
      nights.forEach((e) => row([F.dateMs(e.occurredAtEpochMs), F.time(e.occurredAtEpochMs), PL.moduleOf(e.module).pdf, PL.critLabels(e).join(', ') || '–', F.duration(e.durationMinutes), e.note || '–'], { max: 5 }));
      endTable();
    }

    // 4. Vorkommnisse
    if (opt.events) {
      gap(6); section('4. Besondere Vorkommnisse');
      if (!events.length) para('Keine besonderen Vorkommnisse dokumentiert (z. B. Stürze, Krankenhaus, Abwehr).', 10);
      else {
        table([['Datum', 56], ['Zeit', 34], ['Art', 110], ['Dauer', 50], ['Beschreibung', CW - 250]]);
        events.forEach((e) => row([F.dateMs(e.occurredAtEpochMs), F.time(e.occurredAtEpochMs), PL.eventOf(e.type).title, e.durationMinutes > 0 ? F.duration(e.durationMinutes) : '–', e.note || '–'], { max: 6 }));
        endTable();
      }
    }

    // 5. Medikamente
    if (opt.meds) {
      gap(6); section('5. Medikamente, Hilfsmittel und Behandlungen');
      if (!meds.length) para('Kein Medikamentenplan hinterlegt.', 10);
      else {
        table([['Medikament', 120], ['Dosis', 70], ['Einnahme', 120], ['Hilfe nötig', 60], ['Hinweis', CW - 370]]);
        meds.forEach((m) => row([m.name, m.dose || '–', m.schedule || '–', m.needsHelp ? 'Ja' : 'Nein', m.note || '–']));
        endTable();
      }
      gap(4); para('Hilfsmittel: ' + ((person && person.aids && person.aids.join(', ')) || 'keine angegeben'), 10);
      if (person && person.doctors) { gap(2); para('Ärzte, Therapien und Pflegedienst: ' + person.doctors, 10); }
    }

    // 6. Fragen
    if (opt.questions && person && person.questions && person.questions.length) {
      gap(6); section('6. Notizen und Fragen für den Termin'); person.questions.forEach((q) => para('•  ' + q, 10.5));
    }

    // 7. Chronologie
    gap(6); section('7. Alle Einträge in zeitlicher Reihenfolge');
    para('Hilfe: 0 selbstständig, 1 überwiegend selbstständig, 2 überwiegend unselbstständig, 3 unselbstständig. Nacht = Einsatz zwischen 22 und 6 Uhr.', 9, false, SOFT); gap(4);
    if (!entries.length) para('Keine Einträge im gewählten Zeitraum.', 11);
    else {
      table([['Zeit', 34], ['Modul', 94], ['Was', 124], ['Hilfe', 34], ['Min.', 30], ['Nacht', 36], ['Notiz', CW - 352]]);
      const groups = {}; entries.forEach((e) => (groups[PL.dayKey(e.occurredAtEpochMs)] = groups[PL.dayKey(e.occurredAtEpochMs)] || []).push(e));
      Object.keys(groups).forEach((k) => {
        const l = groups[k]; dayRow(`${F.weekday(k)}, ${F.date(k)} · ${F.entries(l.length)} · ${F.duration(l.reduce((s, e) => s + e.durationMinutes, 0))}`);
        l.forEach((e) => row([F.time(e.occurredAtEpochMs), PL.moduleOf(e.module).pdf, PL.critLabels(e).join(', ') || '–', String(e.independence), String(e.durationMinutes), e.nightShift ? 'Ja' : '–', e.note || '–'],
          { max: 8, accent: MOD_RGB[e.module] }));
      });
      endTable();
    }

    // 8. Orientierung
    if (opt.orientation) {
      gap(6); section('8. Unverbindliche Orientierung zum Pflegegrad'); banner(PL.LEGAL.DISCLAIMER); gap(6);
      const p = PL.preview(entries);
      if (!p.has) para('Keine Orientierung, weil in diesem Zeitraum keine Einträge vorliegen.', 11);
      else {
        para(`Vereinfachte Rechnung aus den Einträgen: ${F.orientation(p.grade)}, ${F.dec1(p.points)} gewichtete Punkte.`, 11.5, true);
        if (p.counted) para(`Bei Modul 2 und 3 zählt nur der höhere Wert. Gezählt: Modul ${p.counted}.`, 9.5);
        if (p.missing.length) para('Ohne Einträge und deshalb mit 0 Punkten: ' + p.missing.map((m) => 'Modul ' + m.n).join(', ') + '.', 9.5);
        gap(4); para(PL.LEGAL.METHOD, 8.5, false, SOFT);
      }
    }

    // Unterschrift
    gap(10); need(110); section('Bestätigung der Pflegeperson'); para(PL.LEGAL.PDF_SIGNATURE, 10); gap(36);
    const half = (CW - 30) / 2;
    line(MARGIN, y, MARGIN + half, y, 0.8, INK); line(MARGIN + half + 30, y, PAGE_W - MARGIN, y, 0.8, INK);
    text(MARGIN, y - 12, 'Ort, Datum', 9, false, SOFT);
    text(MARGIN + half + 30, y - 12, 'Unterschrift' + (person && person.caregiverName ? ` (${person.caregiverName})` : ' der Pflegeperson'), 9, false, SOFT);

    // Fußzeilen
    const total = pages.length;
    pages.forEach((_, i) => {
      line(MARGIN, 40, PAGE_W - MARGIN, 40, 0.6, RULE, i);
      const keep = page; page = i;
      text(MARGIN, 26, 'Privates Pflegetagebuch. Keine Begutachtung, keine medizinische oder rechtliche Beratung.', 8, false, SOFT);
      const lab = `Seite ${i + 1} von ${total}`; text(PAGE_W - MARGIN - textWidth(lab, 8, true), 26, lab, 8, true, INK);
      page = keep;
    });
    return { bytes: assemble(pages, title), pages: total };
  }

  function assemble(pages, title) {
    const parts = []; let size = 0; const offsets = [];
    const add = (s) => { parts.push(s); size += s.length; };
    add('%PDF-1.4\n%âãÏÓ\n');
    const obj = (body) => { offsets.push(size); add(`${offsets.length} 0 obj\n${body}${body.endsWith('\n') ? '' : '\n'}endobj\n`); };
    obj('<< /Type /Catalog /Pages 2 0 R /PageLayout /OneColumn >>');
    obj(`<< /Type /Pages /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`);
    obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    obj(`<< /Title ${encodeLiteral(title)} /Creator (PflegeLog DE) /Producer (PflegeLog DE) >>`);
    pages.forEach((c, i) => {
      obj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents ${7 + i * 2} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`);
      offsets.push(size); add(`${offsets.length} 0 obj\n<< /Length ${c.length + 1} >>\nstream\n${c}\nendstream\nendobj\n`);
    });
    const xref = size;
    add(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
    add(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    // Alle Teile bestehen nur aus Zeichen 0..255 (Latin-1) – Byte für Byte übernehmen.
    const s = parts.join(''), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
    return out;
  }

  function extractText(bytes) {
    let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    const out = []; let i = 0;
    while (i < s.length) {
      if (s[i] !== '(') { i++; continue; }
      let d = 0, j = i, esc = false;
      for (; j < s.length; j++) { const c = s[j]; if (esc) { esc = false; continue; } if (c === '\\') { esc = true; continue; } if (c === '(') d++; else if (c === ')') { d--; if (d === 0) { j++; break; } } }
      out.push(decodeLiteral(s.slice(i, j))); i = j;
    }
    return out.join('\n');
  }

  PL.pdf = { generate, encodeLiteral, decodeLiteral, textWidth, wrap, extractText };
})(typeof window !== 'undefined' ? window : globalThis);
