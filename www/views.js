/* PflegeLog – Bildschirme und Aktionen (iOS/Web) */
(function () {
  'use strict';
  const PL = window.PL, S = PL.Store, F = PL.F, U = window.PLUI, st = U.st, esc = U.esc, ic = U.ic, V = U.VIEWS;
  const MIN = [5, 10, 15, 30, 45, 60];
  const NOTE_EX = { 1: 'z. B. Beim Aufstehen aus dem Sessel gestützt, Beine zittern', 2: 'z. B. Hat mich nicht erkannt, fragte dreimal nach dem Tag',
    3: 'z. B. Von 2 bis 4 Uhr wach, unruhig, wollte aus dem Haus', 4: 'z. B. Hat sich beim Waschen gewehrt, dauerte doppelt so lang',
    5: 'z. B. Tabletten gerichtet und Einnahme überwacht, Blutzucker gemessen', 6: 'z. B. Tagesablauf erklärt, zum Spaziergang motiviert' };
  const EV_HINT = { fall: 'Wo und wie ist es passiert? Verletzt? Wer hat geholfen?', night: 'Von wann bis wann? Was war los, was hat geholfen?',
    refusal: 'Wobei wurde Hilfe abgewehrt? Wie haben Sie reagiert?', danger: 'z. B. Herd angelassen, Wohnung verlassen, falsche Tabletten',
    doctor: 'Welche Praxis oder Therapie? Begleitung nötig? Wartezeit?', hospital: 'Grund, Dauer, was hat sich danach verändert?', other: 'Was ist passiert?' };
  const AIDS = ['Rollator', 'Rollstuhl', 'Gehstock', 'Pflegebett', 'Toilettenstuhl', 'Duschhocker', 'Badewannenlifter', 'Inkontinenzmaterial', 'Hausnotruf', 'Hörgerät', 'Brille', 'Haltegriffe', 'Treppenlift'];
  const hhmm = (ms) => F.time(ms);
  const nowHM = () => { const d = new Date(); return PL.pad(d.getHours()) + ':' + PL.pad(d.getMinutes()); };

  // ================= Heute =================
  V.today = function () {
    const p = S.person(), all = S.entries(), evs = S.events(), today = PL.todayKey(), pr = PL.progress(p, all, today);
    const todays = all.filter((e) => PL.dayKey(e.occurredAtEpochMs) === today).sort((a, b) => a.occurredAtEpochMs - b.occurredAtEpochMs);
    const tEv = evs.filter((e) => PL.dayKey(e.occurredAtEpochMs) === today);
    const seen = new Set(), templates = [];
    all.forEach((e) => { const k = e.module + '|' + [...(e.criteria || [])].sort().join(',') + '|' + e.independence; if (!seen.has(k) && templates.length < 3) { seen.add(k); templates.push(e); } });
    const h = new Date().getHours(), greet = h >= 5 && h <= 10 ? 'Guten Morgen' : h <= 17 && h > 10 ? 'Guten Tag' : h <= 22 && h > 17 ? 'Guten Abend' : 'Gute Nacht';
    const headline = pr.dayIndex === 0 ? 'Legen Sie fest, ab wann Sie dokumentieren.' : pr.finished ? `Geschafft! ${pr.documented} von ${pr.docDays} Tagen dokumentiert.`
      : pr.goalReached ? 'Tagesziel erreicht – das hilft bei der Begutachtung.' : pr.todayCount === 0 ? 'Ein neuer Tag. Jeder Eintrag zählt.' : `Gut dabei! Noch ${pr.goal - pr.todayCount} bis zum Tagesziel.`;
    const missing = PL.MODULES.filter((m) => !pr.covered.has(m.n));
    return `<div class="row"><div class="grow"><h2 style="font-size:calc(26px*var(--fs));margin:0">${greet}</h2><div class="soft">${F.longDate(today)}</div></div>
      <button class="chip" data-a="go" data-v="settings" style="background:var(--primary-tint);border:0" aria-label="Gepflegte Person: ${esc(p.caredForName)}. Person wechseln oder bearbeiten">
      <span class="badge s40" style="--mc:var(--primary);width:32px;height:32px;font-weight:700">${esc(p.caredForName.slice(0, 1).toUpperCase())}</span>${esc(p.caredForName.split(' ')[0])}${S.persons().length > 1 ? ic('swap') : ''}</button></div>
      <div class="hero"><div class="row">${U.ring(pr.running || pr.finished ? pr.periodFrac : 0, 104, 12, 'var(--honey)', 'rgba(255,255,255,.28)',
        `<b>${pr.running ? 'Tag ' + pr.dayIndex : pr.finished ? 'Fertig' : 'Start'}</b><span class="small">von ${pr.docDays}</span>`, `${pr.documented} von ${pr.docDays} Tagen dokumentiert`)}
        <div class="grow" style="display:flex;flex-direction:column;gap:8px"><div class="t">${esc(headline)}</div>
        <div class="l">${U.ring(pr.todayFrac, 30, 5, 'var(--honey)', 'rgba(255,255,255,.28)', '')}Heute ${pr.todayCount} von ${pr.goal}</div>
        <div class="l"><span style="color:var(--honey)">${ic('flame')}</span>${pr.streak === 1 ? '1 Tag in Folge' : pr.streak + ' Tage in Folge'}</div></div></div>
        ${pr.finished || !pr.running ? `<div class="btns">${pr.finished ? `<button class="btn" style="background:var(--honey);color:#1F1B16" data-a="go" data-v="export">${ic('doc')}PDF erstellen</button>` : ''}
        <button class="btn" style="background:rgba(255,255,255,.18);color:inherit" data-a="editPerson" data-id="${p.id}">${pr.finished ? 'Neuer Zeitraum' : 'Zeitraum festlegen'}</button></div>` : ''}</div>
      <h2>Wobei haben Sie gerade geholfen?</h2>${U.moduleGrid()}
      ${templates.length ? `<h2>Mit einem Tipp wiederholen</h2><div class="soft">Gleicher Bereich, gleiche Hilfe – mit der aktuellen Uhrzeit gespeichert.</div>
        ${templates.map((t) => `<button class="list-item" data-a="repeat" data-id="${t.id}" aria-label="Nochmal eintragen: ${esc(PL.moduleOf(t.module).short)}, ${esc(PL.critLabels(t).join(', '))}, ${esc(PL.indOf(t.independence).plain)}, ${t.durationMinutes} Minuten">
          ${U.badge(t.module, true)}<span class="grow"><span class="main">${esc(PL.critLabels(t).join(', ') || PL.moduleOf(t.module).short)}</span><br><span class="sub">${esc(PL.indOf(t.independence).plain)} · ${F.duration(t.durationMinutes)}</span></span>
          <span style="color:var(--m${t.module})">${ic('replay')}</span></button>`).join('')}` : ''}
      <button class="card honey row" data-a="newEvent" style="flex-direction:row"><span style="width:28px">${ic('warn')}</span><span class="grow"><b>Besonderes Vorkommnis</b><br><span class="soft">Sturz, nächtliche Unruhe, Arzttermin, Abwehr …</span></span>${ic('chev')}</button>
      ${all.length >= 5 && missing.length && missing.length < 6 ? U.banner('Noch keine Einträge zu: ' + missing.map((m) => m.short).join(', ') + '. Wenn dort Hilfe nötig ist, lohnt sich ein Eintrag – der Medizinische Dienst bewertet alle Bereiche.', 'Tipp für ein vollständiges Bild') : ''}
      <h2>Heute dokumentiert</h2>
      ${todays.length || tEv.length ? todays.map((e) => U.entryRow(e)).join('') + tEv.map((e) => U.eventRow(e)).join('') +
        `<div class="soft">Heute zusammen ${F.duration(todays.reduce((s, e) => s + e.durationMinutes, 0))} Hilfe, ${F.entries(todays.length)}.</div>`
        : U.empty('book', 'Noch nichts eingetragen', 'Tippen Sie oben auf einen Bereich oder unten auf „Eintrag“. Das dauert weniger als eine Minute.')}`;
  };

  // ================= Eintrag =================
  function entryForm(v) {
    if (st.form && st.form.kind === 'entry') return st.form;
    const e = v.id ? S.entry(v.id) : null, now = new Date();
    st.form = e ? { kind: 'entry', id: e.id, personId: e.personId, module: e.module, criteria: (e.criteria || []).slice(), level: e.independence, minutes: String(e.durationMinutes),
      date: PL.dayKey(e.occurredAtEpochMs), time: hhmm(e.occurredAtEpochMs), night: e.nightShift, nightTouched: true, note: e.note || '', errors: [] }
      : { kind: 'entry', id: 0, module: v.n || 0, criteria: [], level: -1, minutes: '15', date: PL.todayKey(), time: nowHM(), night: PL.isNight(now.getHours(), now.getMinutes()), nightTouched: false, note: '', errors: [] };
    return st.form;
  }
  V.entry = function (v) {
    const f = entryForm(v);
    if (!f.module) return `<h2 style="margin-top:0">Wobei haben Sie geholfen?</h2><div class="soft">Wählen Sie den Bereich. Im nächsten Schritt geht es um die Einzelheiten.</div>${U.moduleGrid()}`;
    const m = PL.moduleOf(f.module);
    st.stickyHtml = `<div class="sticky"><button class="btn" style="background:var(--m${m.n});color:var(--on-module)" data-a="saveEntry" ${f.level < 0 ? 'disabled' : ''}>${ic('check')}${f.id ? 'Änderung speichern' : 'Speichern'}</button></div>`;
    return `<button class="card row" style="flex-direction:row;background:var(--m${m.n}t);border:0" data-a="changeModule" aria-label="Bereich ${esc(m.short)}. Tippen, um den Bereich zu wechseln">${U.badge(m.n)}
        <span class="grow"><span class="soft small">Modul ${m.n}</span><br><b style="font-size:calc(20px*var(--fs))">${esc(m.short)}</b></span><span style="color:var(--primary);font-weight:650">Ändern</span></button>
      <h2>Wie viel Hilfe war nötig?</h2>
      <div role="radiogroup" aria-label="Wie viel Hilfe war nötig?" style="display:flex;flex-direction:column;gap:10px">${PL.INDEPENDENCE.map((i) => `<button class="help" role="radio" aria-checked="${f.level === i.level}" style="${U.mv(m.n)}" data-a="level" data-n="${i.level}">
        <span class="num">${i.level}</span><span class="grow"><b>${esc(i.plain)}</b><br><span class="h">${esc(i.hint)}</span></span>${f.level === i.level ? ic('check') : ''}</button>`).join('')}</div>
      <h2>Was genau? <span class="soft">(freiwillig, mehrere möglich)</span></h2>
      <div class="chips">${PL.CRITERIA[m.n].map((c) => U.chip(c.label, f.criteria.includes(c.code), 'crit', `data-c="${c.code}"`, `--c:var(--m${m.n});--oc:var(--on-module)`)).join('')}</div>
      <h2>Wie lange haben Sie geholfen?</h2>
      <div class="chips">${MIN.map((x) => U.chip(F.duration(x), f.minutes === String(x), 'minutes', `data-n="${x}"`)).join('')}</div>
      ${U.field('Andere Dauer in Minuten', 'minutes', f.minutes, { mode: 'numeric', max: 4 })}
      <h2>Wann?</h2>
      <div class="btns">${U.field('Datum', 'date', f.date, { type: 'date', attr: `max="${PL.todayKey()}"` })}${U.field('Uhrzeit', 'time', f.time, { type: 'time' })}</div>
      ${U.sw('Nachteinsatz (22–6 Uhr) – wird nach der Uhrzeit vorgeschlagen', f.night, 'night')}
      <h2>Notiz <span class="soft">(freiwillig)</span></h2>
      ${U.field('Was ist passiert?', 'note', f.note, { area: true, ph: NOTE_EX[m.n], max: PL.MAX_NOTE, help: 'Konkrete Beispiele helfen dem Medizinischen Dienst.' })}
      ${f.errors.map((e) => `<div class="err">${esc(e)}</div>`).join('')}
      ${f.id ? `<button class="btn link" style="color:var(--danger);justify-content:center;width:100%" data-a="delEntry">Eintrag löschen</button>` : ''}`;
  };

  // ================= Vorkommnis =================
  function eventForm(v) {
    if (st.form && st.form.kind === 'event') return st.form;
    const e = v.id ? S.event(v.id) : null;
    st.form = e ? { kind: 'event', id: e.id, personId: e.personId, type: e.type, date: PL.dayKey(e.occurredAtEpochMs), time: hhmm(e.occurredAtEpochMs), minutes: e.durationMinutes ? String(e.durationMinutes) : '', note: e.note, errors: [] }
      : { kind: 'event', id: 0, type: 'fall', date: PL.todayKey(), time: nowHM(), minutes: '', note: '', errors: [] };
    return st.form;
  }
  V.event = function (v) {
    const f = eventForm(v);
    st.stickyHtml = `<div class="sticky"><button class="btn" data-a="saveEvent">${ic('check')}${f.id ? 'Änderung speichern' : 'Speichern'}</button></div>`;
    return `<h2 style="margin-top:0">Was ist passiert?</h2><div class="soft">Besondere Ereignisse zeigen dem Medizinischen Dienst, was im Alltag wirklich los ist.</div>
      <div class="chips">${PL.EVENT_TYPES.map((t) => U.chip(t.title, f.type === t.code, 'evType', `data-c="${t.code}"`)).join('')}</div>
      <h2>Wann?</h2><div class="btns">${U.field('Datum', 'date', f.date, { type: 'date', attr: `max="${PL.todayKey()}"` })}${U.field('Uhrzeit', 'time', f.time, { type: 'time' })}</div>
      ${U.field('Dauer in Minuten (freiwillig)', 'minutes', f.minutes, { mode: 'numeric', max: 4 })}
      <h2>Beschreibung</h2>${U.field('Was genau?', 'note', f.note, { area: true, ph: EV_HINT[f.type], max: PL.MAX_NOTE })}
      ${f.errors.map((e) => `<div class="err">${esc(e)}</div>`).join('')}
      ${f.id ? `<button class="btn link" style="color:var(--danger);justify-content:center;width:100%" data-a="delEvent">Vorkommnis löschen</button>` : ''}`;
  };

  // ================= Tagebuch =================
  V.diary = function () {
    const fl = st.filters, all = S.entries(), evs = S.events(), today = PL.todayKey(), from = fl.days ? PL.addDays(today, -(fl.days - 1)) : null;
    const items = all.filter((e) => !fl.module || e.module === fl.module).map((e) => ({ t: 'e', x: e })).concat(fl.module ? [] : evs.map((e) => ({ t: 'v', x: e })))
      .filter((i) => !from || PL.daysBetween(from, PL.dayKey(i.x.occurredAtEpochMs)) >= 0).sort((a, b) => b.x.occurredAtEpochMs - a.x.occurredAtEpochMs);
    const groups = []; items.forEach((i) => { const k = PL.dayKey(i.x.occurredAtEpochMs); let g = groups[groups.length - 1]; if (!g || g.k !== k) groups.push(g = { k, l: [] }); g.l.push(i); });
    const title = (k) => (k === today ? 'Heute, ' : k === PL.addDays(today, -1) ? 'Gestern, ' : F.weekday(k) + ', ') + F.dayMonth(k);
    return `<div class="chips scrollx">${[[7, '7 Tage'], [14, '14 Tage'], [30, '30 Tage'], [0, 'Alles']].map(([d, l]) => U.chip(l, fl.days === d, 'fDays', `data-n="${d}"`)).join('')}</div>
      <div class="chips scrollx">${U.chip('Alle Bereiche', !fl.module, 'fMod', 'data-n="0"')}${PL.MODULES.map((m) => U.chip(m.short, fl.module === m.n, 'fMod', `data-n="${m.n}"`, `--c:var(--m${m.n});--oc:var(--on-module)`)).join('')}</div>
      ${groups.length ? groups.map((g) => { const es = g.l.filter((i) => i.t === 'e'); return `<div class="row" style="margin-top:10px;align-items:flex-end"><h3 class="grow">${title(g.k)}</h3><span class="soft small">${F.entries(es.length)} · ${F.duration(es.reduce((s, i) => s + i.x.durationMinutes, 0))}</span></div>` +
        g.l.map((i) => (i.t === 'e' ? U.entryRow(i.x) : U.eventRow(i.x))).join(''); }).join('')
        : U.empty('book', 'Keine Einträge', all.length ? 'Für diesen Filter gibt es keine Einträge.' : 'Ihr Tagebuch ist noch leer. Auf „Heute“ geht es los.')}`;
  };

  // ================= Auswertung =================
  V.insights = function () {
    const p = S.person(), all = S.entries(), evs = S.events(), today = PL.todayKey(), fl = st.filters;
    let span = fl.span; if (span === -1 && !p.docStart) span = 14;
    let from, to = today;
    if (span === -1) { from = p.docStart; const end = PL.addDays(p.docStart, p.docDays - 1); to = PL.daysBetween(end, today) < 0 ? end : today; }
    else if (span === 0) from = all.length ? PL.dayKey(all[all.length - 1].occurredAtEpochMs) : today;
    else from = PL.addDays(today, -(span - 1));
    const inR = (ms) => { const k = PL.dayKey(ms); return PL.daysBetween(from, k) >= 0 && PL.daysBetween(k, to) >= 0; };
    const sel = all.filter((e) => inR(e.occurredAtEpochMs)), sev = evs.filter((e) => inR(e.occurredAtEpochMs));
    const s = PL.stats(sel), days = PL.days(sel, sev, from, to), pv = PL.preview(sel);
    const chips = `<div class="chips scrollx">${p.docStart ? U.chip('Mein Zeitraum', span === -1, 'fSpan', 'data-n="-1"') : ''}${U.chip('7 Tage', span === 7, 'fSpan', 'data-n="7"')}${U.chip('14 Tage', span === 14, 'fSpan', 'data-n="14"')}${U.chip('Alles', span === 0, 'fSpan', 'data-n="0"')}</div><div class="soft">${F.date(from)} bis ${F.date(to)}</div>`;
    if (!sel.length) return chips + U.empty('chart', 'Noch keine Auswertung', 'Sobald Einträge da sind, sehen Sie hier, wie viel Hilfe nötig ist und in welchen Bereichen.');
    const tile = (v, l) => `<div class="card"><b style="font-size:calc(22px*var(--fs));color:var(--primary)">${v}</b><span class="soft">${l}</span></div>`;
    const maxD = Math.max(30, ...days.map((d) => d.minutes)), maxM = Math.max(1, ...s.byModule.map((m) => m.minutes));
    return chips + `<div class="grid2">${tile(F.duration(s.minutes), 'Hilfe gesamt')}${tile(F.duration(days.length ? Math.floor(s.minutes / days.length) : 0), 'pro Tag (Ø)')}${tile(F.int(s.count), 'Einträge')}${tile(F.int(s.nights), 'Nachteinsätze')}</div>
      <h2>Hilfe pro Tag</h2><div class="card"><div class="days">${days.slice(-14).map((d) => `<div role="img" aria-label="${F.shortDay(d.day)}: ${F.duration(d.minutes)}, ${d.nights} Nachteinsätze">
        ${d.nights ? '<span style="color:var(--primary)">☾</span>' : ''}<i class="${d.minutes ? '' : 'z'}" style="height:${Math.max(2, (d.minutes / maxD) * 82)}%"></i>${PL.parseDay(d.day).getDate()}</div>`).join('')}</div>
        <div class="soft small">Balken = Minuten Hilfe am Tag · ☾ = Nachteinsatz</div></div>
      <h2>Nach Bereichen</h2><div class="card">${s.byModule.map((m) => `<div class="row" style="align-items:flex-start">${U.badge(m.module.n, true)}<div class="grow">
        <div class="row"><b class="grow">${esc(m.module.short)}</b><b class="small">${m.minutes ? F.duration(m.minutes) : '–'}</b></div>
        <div class="bar" style="height:10px;margin:4px 0;--c:var(--m${m.module.n})"><i style="width:${(m.minutes / maxM) * 100}%"></i></div>
        <div class="soft small">${F.entries(m.count)}${m.avg != null ? ` · Ø Hilfe ${F.dec1(m.avg)} von 3` : ''}${m.top.length ? ' · ' + m.top.slice(0, 3).map((x) => `${esc(x.c.label)} (${x.n}×)`).join(', ') : ''}</div></div></div>`).join('')}</div>
      <h2>Orientierung zum Pflegegrad</h2>
      <div class="card tint"><span class="soft small" style="font-weight:600">Unverbindliche Orientierung</span><b style="font-size:calc(26px*var(--fs))">${F.orientation(pv.grade)}</b>
        <span>${F.dec1(pv.points)} von 100 gewichteten Punkten (vereinfachte Rechnung)</span><div class="bar" style="height:14px"><i style="width:${pv.points}%"></i></div>
        <div class="scale">${[[12.5, 1], [27, 2], [47.5, 3], [70, 4], [90, 5]].map(([x, g]) => `<span style="left:${x}%">PG ${g}</span>`).join('')}</div>
        ${pv.missing.length ? `<span class="soft small">Ohne Einträge (zählen als 0): ${pv.missing.map((m) => esc(m.short)).join(', ')}.</span>` : ''}</div>
      ${U.banner(PL.LEGAL.DISCLAIMER + ' Die App fragt nicht alle Einzelheiten der Begutachtung ab und rechnet stark vereinfacht. Nutzen Sie das Ergebnis nur als groben Anhaltspunkt.', 'Wichtig')}
      <button class="btn link" data-a="toggleMethod">${st.showMethod ? 'Rechenweg ausblenden' : 'Wie wird gerechnet?'}</button>
      ${st.showMethod ? `<div class="card">${pv.modules.map((x) => `<div class="row"><span class="grow">Modul ${x.module.n} ${esc(x.module.short)}</span><span class="soft">${x.included ? (x.score == null ? '0,0' : F.dec1(x.score)) + ' × ' + x.weight + ' %' : 'nicht gezählt'}</span></div>`).join('')}<div class="soft small">${esc(PL.LEGAL.METHOD)}</div></div>` : ''}`;
  };

  // ================= Begutachtung =================
  V.prep = function () {
    const p = S.person(), meds = S.medications(), today = PL.todayKey(), done = p.checklist.filter((x) => PL.CHECK_IDS.includes(x)).length, total = PL.CHECK_IDS.length;
    let apptText = 'Der Medizinische Dienst kündigt den Termin schriftlich an.';
    if (p.appointment) { const d = PL.daysBetween(today, p.appointment); apptText = d > 1 ? `Noch ${d} Tage. Sie sind gut vorbereitet, wenn Checkliste und PDF fertig sind.` : d === 1 ? 'Morgen ist der Termin. PDF ausdrucken oder auf dem Handy bereithalten.' : d === 0 ? 'Heute ist der Termin. Viel Erfolg!' : 'Der Termin ist vorbei. Prüfen Sie später das Gutachten.'; }
    return `<div class="card tint"><span class="soft small" style="font-weight:600">Begutachtungstermin</span><b style="font-size:calc(20px*var(--fs))">${p.appointment ? F.longDate(p.appointment) : 'Noch kein Termin eingetragen'}</b><span>${esc(apptText)}</span>
        ${U.field(p.appointment ? 'Termin ändern' : 'Termin eintragen', 'appt', p.appointment || '', { type: 'date' })}${p.appointment ? '<button class="btn ghost" data-a="clearAppt">Termin entfernen</button>' : ''}</div>
      <button class="btn" data-a="go" data-v="export">${ic('doc')}Pflegetagebuch als PDF</button>
      <div class="row"><h2 class="grow">Checkliste</h2>${U.ring(done / total, 44, 6, 'var(--primary)', 'var(--track)', `<b style="font-size:15px">${done}</b>`, `${done} von ${total} erledigt`)}</div>
      <div class="soft">${esc(PL.LEGAL.CHECKLIST_NOTE)}</div>
      ${PL.CHECKLIST.map((s) => `<div class="card" style="padding:8px"><h3 style="padding:6px 8px 0">${esc(s.title)}</h3>${s.items.map(([id, t]) => `<button class="check" role="checkbox" aria-checked="${p.checklist.includes(id)}" data-a="check" data-c="${id}"><span class="box">${p.checklist.includes(id) ? ic('check') : ''}</span><span class="txt">${esc(t)}</span></button>`).join('')}</div>`).join('')}
      <h2>Meine Fragen und Notizen</h2><div class="soft">Was möchten Sie beim Termin unbedingt sagen oder fragen? Erscheint im PDF.</div>
      ${p.questions.map((q, i) => `<div class="card row" style="flex-direction:row;padding:10px 6px 10px 14px"><span class="grow">• ${esc(q)}</span><button class="ib" data-a="delQ" data-n="${i}" aria-label="Notiz entfernen: ${esc(q)}">${ic('x')}</button></div>`).join('')}
      ${U.field('Neue Frage oder Notiz', 'q', (st.prepForm && st.prepForm.q) || '', { area: true, max: 300, ph: 'z. B. Nachts 3× Hilfe beim Toilettengang erwähnen' })}
      <button class="btn ghost" data-a="addQ">${ic('plus')}Hinzufügen</button>
      <h2>Medikamentenplan</h2>${meds.length ? '' : '<div class="soft">Noch keine Medikamente eingetragen. Ein aktueller Plan gehört zu den wichtigsten Unterlagen.</div>'}
      ${meds.map((m) => `<button class="list-item" data-a="editMed" data-id="${m.id}"><span style="color:var(--m5);width:30px">${ic('pill')}</span><span class="grow"><span class="main">${esc(m.name)}${m.dose ? ' · ' + esc(m.dose) : ''}</span><br><span class="sub">${esc([m.schedule, m.needsHelp ? 'Hilfe beim Richten/Geben' : ''].filter(Boolean).join(' · '))}</span></span>${ic('edit')}</button>`).join('')}
      <button class="btn ghost" data-a="editMed" data-id="0">${ic('plus')}Medikament hinzufügen</button>
      <h2>Hilfsmittel</h2><div class="chips">${p.aids.map((a) => U.chip(a + '  ✕', true, 'delAid', `data-c="${esc(a)}"`)).join('')}</div>
      <div class="soft">Vorschläge – zum Hinzufügen antippen:</div><div class="chips">${AIDS.filter((a) => !p.aids.includes(a)).map((a) => U.chip(a, false, 'addAid', `data-c="${esc(a)}"`)).join('')}</div>
      ${U.field('Anderes Hilfsmittel', 'aid', (st.prepForm && st.prepForm.aid) || '', {})}<button class="btn ghost" data-a="addAidText">${ic('plus')}Hilfsmittel hinzufügen</button>
      <h2>Ärzte, Therapien, Pflegedienst</h2>${U.field('Wer ist beteiligt?', 'doctors', st.prepForm && st.prepForm.doctors != null ? st.prepForm.doctors : p.doctors, { area: true, max: 500, ph: 'z. B. Hausarzt Dr. Lang, Physiotherapie 2× pro Woche, Pflegedienst morgens' })}
      <button class="btn ghost" data-a="saveDoctors">Speichern</button>`;
  };

  // ================= Export =================
  V.export = function () {
    const p = S.person(), all = S.entries(), evs = S.events(), today = PL.todayKey();
    const x = st.exp || (st.exp = { span: p.docStart ? -1 : 14, from: PL.addDays(today, -13), to: today, orientation: true, events: true, meds: true, questions: true });
    const r = exportRange(x, p, all, today);
    const sel = all.filter((e) => r.inR(e.occurredAtEpochMs)), sev = evs.filter((e) => r.inR(e.occurredAtEpochMs)), s = PL.stats(sel);
    return `<h2 style="margin-top:0">Pflegetagebuch für den Medizinischen Dienst</h2><div class="soft">Das PDF entsteht auf Ihrem Gerät. Sie entscheiden, wem Sie es geben – ausdrucken, per E-Mail senden oder zum Termin mitnehmen.</div>
      <h2>Zeitraum</h2><div class="chips">${p.docStart ? U.chip('Mein Zeitraum', x.span === -1, 'xSpan', 'data-n="-1"') : ''}${[7, 14, 30].map((d) => U.chip(d + ' Tage', x.span === d, 'xSpan', `data-n="${d}"`)).join('')}${U.chip('Alles', x.span === 0, 'xSpan', 'data-n="0"')}${U.chip('Eigener', x.span === -2, 'xSpan', 'data-n="-2"')}</div>
      ${x.span === -2 ? `<div class="btns">${U.field('Von', 'xfrom', x.from, { type: 'date', attr: `max="${today}"` })}${U.field('Bis', 'xto', x.to, { type: 'date', attr: `max="${today}"` })}</div>` : ''}
      <div class="card tint"><b>${F.date(r.from)} bis ${F.date(r.to)}</b><span>${F.entries(s.count)} · ${F.duration(s.minutes)} Hilfe · ${s.nights} Nachteinsätze · ${sev.length} Vorkommnisse</span>${sel.length ? '' : '<span class="soft">In diesem Zeitraum gibt es noch keine Einträge. Das PDF sagt das dann deutlich.</span>'}</div>
      <h2>Inhalt</h2>${U.sw('Besondere Vorkommnisse', x.events, 'xOpt', 'data-c="events"')}${U.sw('Medikamente, Hilfsmittel, Behandler', x.meds, 'xOpt', 'data-c="meds"')}${U.sw('Meine Fragen und Notizen', x.questions, 'xOpt', 'data-c="questions"')}${U.sw('Unverbindliche Orientierung zum Pflegegrad', x.orientation, 'xOpt', 'data-c="orientation"')}
      <div class="soft">Immer enthalten: Deckblatt, Zusammenfassung nach Modulen, Tages- und Nachtübersicht, alle Einträge und ein Feld für Ihre Unterschrift.</div>
      <button class="btn" data-a="pdf">${ic('share')}PDF teilen oder sichern</button><button class="btn ghost" data-a="csv">${ic('table')}Tabelle (CSV) teilen</button>`;
  };
  function exportRange(x, p, all, today) {
    let from, to = today, label;
    if (x.span === -1 && p.docStart) { from = p.docStart; to = PL.addDays(p.docStart, p.docDays - 1); label = `Dokumentationszeitraum (${p.docDays} Tage)`; }
    else if (x.span === 0) { from = all.length ? PL.dayKey(all[all.length - 1].occurredAtEpochMs) : today; to = all.length ? PL.dayKey(all[0].occurredAtEpochMs) : today; label = 'Gesamtes Tagebuch'; }
    else if (x.span === -2) { from = x.from < x.to ? x.from : x.to; to = x.from < x.to ? x.to : x.from; label = 'Eigener Zeitraum'; }
    else { const d = x.span > 0 ? x.span : 14; from = PL.addDays(today, -(d - 1)); label = `${d} Tage`; }
    return { from, to, label, inR: (ms) => { const k = PL.dayKey(ms); return PL.daysBetween(from, k) >= 0 && PL.daysBetween(k, to) >= 0; } };
  }

  // ================= Einstellungen =================
  V.settings = function () {
    const s = S.settings, act = S.person();
    return `<h2 style="margin-top:0">Gepflegte Personen</h2>
      ${S.persons().map((p) => `<div class="card row" style="flex-direction:row;padding:12px;${p.id === act.id ? 'background:var(--primary-tint);border:0' : ''}">
        <button class="row grow" style="text-align:left" data-a="selectPerson" data-id="${p.id}"><span class="badge s40" style="--mc:var(--primary);font-weight:700">${esc(p.caredForName.slice(0, 1).toUpperCase())}</span>
        <span class="grow"><b>${esc(p.caredForName)}</b><br><span class="soft small">${F.pgLong(p.pflegegrad)}${p.docStart ? ` · ab ${F.date(p.docStart)}, ${p.docDays} Tage` : ''}</span></span>${p.id === act.id ? `<span style="color:var(--primary)" aria-label="ausgewählt">${ic('check')}</span>` : ''}</button>
        <button class="ib" data-a="editPerson" data-id="${p.id}" aria-label="${esc(p.caredForName)} bearbeiten">${ic('edit')}</button></div>`).join('')}
      <button class="btn ghost" data-a="editPerson" data-id="0">${ic('plus')}Weitere Person hinzufügen</button>
      <h2>Erinnerung</h2>${U.sw('Tägliche Erinnerung', s.reminderOn, 'reminder')}
      ${s.reminderOn ? U.field('Uhrzeit', 'remTime', PL.pad(Math.floor(s.reminderMinutes / 60)) + ':' + PL.pad(s.reminderMinutes % 60), { type: 'time' }) + '<div class="soft">Die Erinnerung entfällt, wenn das Tagesziel schon erreicht ist (wird beim Öffnen der App neu geplant).</div>' : ''}
      <h2>Darstellung</h2><b>Design</b><div class="chips">${[['system', 'Wie das Gerät'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, l]) => U.chip(l, s.theme === k, 'theme', `data-c="${k}"`)).join('')}</div>
      <b>Schriftgröße</b><div class="chips">${[[1, 'Normal'], [1.15, 'Groß'], [1.3, 'Sehr groß']].map(([k, l]) => U.chip(l, Math.abs(s.fontScale - k) < 0.01, 'font', `data-n="${k}"`)).join('')}</div>
      ${U.sw('Kurze Vibration beim Speichern', s.haptics, 'haptics')}
      <h2>App-Sperre</h2>${U.sw('Mit PIN schützen', s.lockOn, 'lock')}
      ${s.lockOn ? '<button class="btn ghost" data-a="pinDlg">PIN ändern</button><div class="soft">Die App sperrt sich, wenn sie länger als eine Minute im Hintergrund war. Wer die PIN vergisst, kann die App nur löschen und neu installieren – dabei gehen die Daten verloren. Machen Sie deshalb regelmäßig eine Sicherung.</div>' : ''}
      <h2>Sicherung</h2><div class="soft">Die Sicherung enthält alle Personen, Einträge, Vorkommnisse und Medikamente als Datei – auch zum Umzug zwischen iPhone und Android. Bewahren Sie sie sicher auf, sie enthält Gesundheitsdaten.</div>
      <button class="btn ghost" data-a="backup">${ic('share')}Sicherung teilen oder sichern</button>
      <label class="btn ghost" style="cursor:pointer">${ic('replay')}Sicherung wiederherstellen<input type="file" accept="application/json,.json,text/plain" data-a="restore" class="sr"></label>
      <button class="btn danger" data-a="wipe">Alle Daten löschen</button>
      <h2>Über PflegeLog DE</h2>${U.banner(PL.LEGAL.NOT_A_DEVICE)}
      <div>${esc(PL.LEGAL.PRIVACY)} Es gibt kein Konto, keine Cloud, keine Werbung und keine Auswertung. Die App nutzt kein Internet.</div>
      <button class="btn link" data-a="go" data-v="licenses">Quellen und Lizenzen</button><div class="soft">Version ${U.VERSION} · Lumvero Digital</div>`;
  };

  // ================= Person =================
  V.person = function (v) {
    if (!st.form || st.form.kind !== 'person') {
      const p = v.id ? S.persons().find((x) => x.id === v.id) : null;
      st.form = p ? { kind: 'person', base: p, name: p.caredForName, year: p.birthYear ? String(p.birthYear) : '', grade: p.pflegegrad, caregiver: p.caregiverName, insurer: p.insurer, start: p.docStart || '', days: p.docDays, goal: p.dailyGoal, errors: [] }
        : { kind: 'person', base: null, name: '', year: '', grade: 0, caregiver: '', insurer: '', start: PL.todayKey(), days: 14, goal: 4, errors: [] };
    }
    const f = st.form;
    return `<h2 style="margin-top:0">${v.id ? 'Angaben bearbeiten' : 'Neue Person'}</h2>
      ${U.field('Name der gepflegten Person', 'name', f.name, { max: 80 })}${U.field('Geburtsjahr (freiwillig)', 'year', f.year, { mode: 'numeric', max: 4 })}
      <b>Aktueller Pflegegrad</b><div class="chips">${[0, 1, 2, 3, 4, 5].map((g) => U.chip(g ? 'PG ' + g : 'Keiner', f.grade === g, 'pGrade', `data-n="${g}"`)).join('')}</div>
      ${U.field('Name der Pflegeperson (freiwillig)', 'caregiver', f.caregiver, { max: 80 })}${U.field('Pflegekasse (freiwillig)', 'insurer', f.insurer, { max: 80, ph: 'z. B. AOK Bayern' })}
      <h2>Dokumentationszeitraum</h2>${U.field('Beginn', 'start', f.start, { type: 'date' })}
      <div class="chips">${[7, 14, 21, 28].map((d) => U.chip(d + ' Tage', f.days === d, 'pDays', `data-n="${d}"`)).join('')}</div>
      ${f.start ? `<div class="soft">Ende: ${F.longDate(PL.addDays(f.start, f.days - 1))}</div>` : ''}
      <b>Tagesziel (Einträge pro Tag)</b><div class="chips">${[2, 3, 4, 6, 8, 10].map((g) => U.chip(String(g), f.goal === g, 'pGoal', `data-n="${g}"`)).join('')}</div>
      ${f.start && f.start !== PL.todayKey() ? '<button class="btn link" data-a="pToday">Neuen Zeitraum ab heute beginnen</button>' : ''}
      ${f.errors.map((e) => `<div class="err">${esc(e)}</div>`).join('')}
      <button class="btn" data-a="savePerson">${ic('check')}Speichern</button>
      ${v.id && S.persons().length > 1 ? '<button class="btn danger" data-a="delPerson">Person und alle ihre Daten löschen</button>' : ''}`;
  };

  V.licenses = function () {
    const card = (t, d) => `<div class="card"><b>${esc(t)}</b><span class="soft">${esc(d)}</span></div>`;
    return `<h2 style="margin-top:0">Quellen und Lizenzen</h2><div class="soft">PflegeLog DE ist eine eigenständige App von Lumvero Digital. Fremder Quelltext wurde nicht übernommen; das PDF wird mit eigenem Code erzeugt.</div>
      <h2>Fachliche Quellen</h2>${card('Einzelkriterien der Module', 'Anlage 1 zu § 15 SGB XI. Amtliches Werk, nach § 5 UrhG gemeinfrei. Die Kurzbezeichnungen in der App sind eigene Formulierungen.')}
      ${card('Gewichte und Schwellen der Orientierung', '§ 15 SGB XI (10 / 15 / 40 / 20 / 15 Prozent; 12,5 / 27 / 47,5 / 70 / 90 Punkte). Die Rechnung der App ist eine eigene, vereinfachte Umsetzung.')}
      ${card('Checkliste zur Begutachtung', 'Eigene Formulierungen, inhaltlich angelehnt an öffentliche Informationen wie gesund.bund.de (Bundesministerium für Gesundheit).')}
      <h2>Verwendete Software</h2>${card('Capacitor (Core, iOS, Haptics, Local Notifications, Filesystem, Share)', 'MIT-Lizenz, © Ionic')}
      <div class="soft">Die Symbole wurden für diese App gezeichnet.</div>`;
  };

  // ================= Onboarding =================
  V._onboarding = function () {
    const o = st.onbForm || (st.onbForm = { name: '', year: '', grade: 0, caregiver: '', days: 14, start: PL.todayKey(), goal: 4, reminder: true, rem: '19:00', errors: [] });
    const step = st.onb;
    let body;
    if (step === 0) body = `<div class="logo">${ic('doc')}</div><h2 class="center" style="font-size:calc(30px*var(--fs))">Willkommen bei PflegeLog</h2>
      <p class="soft center" style="margin:0">Ihr Pflegetagebuch für die Begutachtung durch den Medizinischen Dienst – einfach, schnell und privat.</p>
      ${[['hand', 'In drei Tipps eingetragen', 'Bereich wählen, Hilfe angeben, speichern. Häufiges mit einem Tipp wiederholen.'], ['doc', 'Ein PDF, das überzeugt', 'Übersichtlich nach den sechs Modulen der Begutachtung, mit Tages- und Nachtübersicht.'],
        ['lock', 'Bleibt auf Ihrem Gerät', 'Kein Konto, keine Cloud, keine Werbung. Die App nutzt kein Internet.']].map(([i, t, d]) => `<div class="feat"><span class="ic">${ic(i)}</span><div><b>${t}</b><div class="soft">${d}</div></div></div>`).join('')}`;
    else if (step === 1) body = `<h2 style="font-size:calc(26px*var(--fs));margin-top:0">Für wen dokumentieren Sie?</h2><div class="soft">Diese Angaben stehen auf dem Deckblatt des PDFs. Sie können sie später ändern.</div>
      ${U.field('Name der gepflegten Person', 'oname', o.name, { max: 80, ph: 'z. B. Erika Sommer' })}${U.field('Geburtsjahr (freiwillig)', 'oyear', o.year, { mode: 'numeric', max: 4 })}
      <b>Aktueller Pflegegrad</b><div class="chips">${[0, 1, 2, 3, 4, 5].map((g) => U.chip(g ? 'PG ' + g : 'Keiner', o.grade === g, 'oGrade', `data-n="${g}"`)).join('')}</div>
      ${U.field('Ihr Name als Pflegeperson (freiwillig)', 'ocare', o.caregiver, { max: 80 })}${o.errors.map((e) => `<div class="err">${esc(e)}</div>`).join('')}`;
    else body = `<h2 style="font-size:calc(26px*var(--fs));margin-top:0">Ihr Dokumentationszeitraum</h2><div class="soft">Für die Begutachtung helfen 7 bis 14 Tage, in denen Sie den Alltag festhalten. Die App zeigt Ihnen jeden Tag, wie weit Sie sind.</div>
      <b>Wie lange?</b><div class="chips">${U.chip('7 Tage', o.days === 7, 'oDays', 'data-n="7"')}${U.chip('14 Tage (empfohlen)', o.days === 14, 'oDays', 'data-n="14"')}</div>
      ${U.field('Beginn', 'ostart', o.start, { type: 'date' })}
      <b>Tagesziel: Einträge pro Tag</b><div class="chips">${[3, 4, 6, 8].map((g) => U.chip(String(g), o.goal === g, 'oGoal', `data-n="${g}"`)).join('')}</div>
      <div class="card">${U.sw('Tägliche Erinnerung – nur wenn das Tagesziel noch offen ist', o.reminder, 'oRem')}${o.reminder ? U.field('Uhrzeit', 'orem', o.rem, { type: 'time' }) : ''}</div>`;
    return `<div class="onb"><div class="steps" aria-label="Schritt ${step + 1} von 3">${[0, 1, 2].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}<span class="soft small" style="margin-left:4px">${step + 1}/3</span></div>
      <div class="scroll"><div class="page" style="padding-bottom:24px">${body}</div></div>
      <div class="sticky btns">${step ? '<button class="btn ghost" data-a="oBack">Zurück</button>' : ''}<button class="btn" data-a="oNext">${step === 0 ? 'Los geht’s' : step === 1 ? 'Weiter' : 'Fertig'}</button></div></div>`;
  };

  // ================= Sperre =================
  V._lock = function () {
    const len = S.settings.pinLen || 4;
    return `<div class="lock" role="dialog" aria-label="App gesperrt"><div style="display:flex;flex-direction:column;align-items:center;gap:16px">
      <div class="logo" style="width:72px;height:72px;border-radius:50%">${ic('lock')}</div><h3>PIN eingeben</h3>
      <div class="dots" aria-label="${st.pin.length} Ziffern eingegeben">${Array.from({ length: len }, (_, i) => `<i class="${i < st.pin.length ? 'on' : ''}"></i>`).join('')}</div>
      ${st.pinErr ? `<div class="err">${esc(st.pinErr)}</div>` : ''}
      <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) => k === '' ? '<span></span>' : k === 'del'
        ? `<button class="n" data-a="pinDel" aria-label="Ziffer löschen">⌫</button>` : `<button data-a="pinKey" data-c="${k}">${k}</button>`).join('')}</div>
      <div class="soft">Die App entsperrt sich, sobald die PIN vollständig ist.</div></div></div>`;
  };
})();
