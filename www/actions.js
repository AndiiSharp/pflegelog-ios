/* PflegeLog – Bedienung: Klicks, Eingaben, Dialoge (iOS/Web) */
(function () {
  'use strict';
  const PL = window.PL, S = PL.Store, F = PL.F, U = window.PLUI, st = U.st, esc = U.esc;
  const render = U.render;
  const view = () => (st.stack.length ? st.stack[st.stack.length - 1] : { v: st.tab });
  const toMin = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const success = (title, text, n, after) => {
    st.success = { title, text, style: n ? `--mc:var(--m${n})` : '' }; S.buzz('success'); render();
    setTimeout(() => { st.success = null; after(); }, 1300);
  };
  const dialog = (html) => { st.dialog = html; render(); };
  const confirmDlg = (title, text, label, action, danger) => dialog(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="acts"><button data-a="dlgClose">Abbrechen</button><button class="${danger ? 'dng' : ''}" data-a="${action}">${esc(label)}</button></div>`);
  const pinDialog = (err) => dialog(`<h3>PIN festlegen</h3><p class="soft">4 bis 8 Ziffern. Bitte gut merken.</p>
    <div class="field"><label for="pin1">Neue PIN</label><input id="pin1" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></div>
    <div class="field"><label for="pin2">PIN wiederholen</label><input id="pin2" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></div>
    ${err ? `<div class="err">${esc(err)}</div>` : ''}<div class="acts"><button data-a="dlgClose">Abbrechen</button><button data-a="pinSet">Speichern</button></div>`);
  function medDialog(id) {
    const m = id ? S.medications().find((x) => x.id === id) : { id: 0, name: '', dose: '', schedule: '', needsHelp: true, note: '' };
    st.med = Object.assign({}, m);
    dialog(`<h3>${id ? 'Medikament bearbeiten' : 'Medikament hinzufügen'}</h3>
      ${U.field('Name', 'mname', m.name)}${U.field('Dosis', 'mdose', m.dose, { ph: 'z. B. 5 mg' })}${U.field('Einnahme', 'msched', m.schedule, { ph: 'z. B. morgens 1, abends 1', max: 200 })}
      ${U.sw('Braucht Hilfe beim Richten oder Einnehmen', m.needsHelp, 'medHelp')}${U.field('Hinweis (freiwillig)', 'mnote', m.note, { max: 500 })}
      <div class="acts">${id ? '<button class="dng" data-a="medDel">Löschen</button>' : ''}<button data-a="dlgClose">Abbrechen</button><button data-a="medSave">Speichern</button></div>`);
  }

  const A = {
    tab: (d) => U.tab(d.v), go: (d) => U.go({ v: d.v }), back: () => U.back(),
    newEntry: (d) => U.go({ v: 'entry', n: Number(d.n) || 0 }), pickModule: (d) => {
      const v = view();
      if (v.v === 'entry') { st.form.module = Number(d.n); st.form.criteria = []; render(true); } else U.go({ v: 'entry', n: Number(d.n) });
    },
    editEntry: (d) => U.go({ v: 'entry', id: Number(d.id) }), newEvent: () => U.go({ v: 'event' }), editEvent: (d) => U.go({ v: 'event', id: Number(d.id) }),
    changeModule: () => { st.form.module = 0; render(true); },
    level: (d) => { st.form.level = Number(d.n); S.buzz(); render(); },
    crit: (d) => { const f = st.form, i = f.criteria.indexOf(d.c); if (i >= 0) f.criteria.splice(i, 1); else f.criteria.push(d.c); render(); },
    minutes: (d) => { st.form.minutes = d.n; render(); },
    night: () => { st.form.night = !st.form.night; st.form.nightTouched = true; render(); },
    saveEntry: () => {
      const f = st.form, min = PL.parseMinutes(f.minutes), errs = [];
      if (f.level < 0) errs.push('Bitte wählen, wie viel Hilfe nötig war.');
      if (min == null) errs.push('Bitte die Dauer in Minuten eintragen, zwischen 1 und 1440.');
      if (!f.date || PL.daysBetween(f.date, PL.todayKey()) < 0) errs.push('Das Datum liegt in der Zukunft.');
      if (errs.length) { f.errors = errs; render(); return; }
      const [h, m] = f.time.split(':').map(Number);
      S.saveEntry({ id: f.id, personId: f.personId || 0, occurredAtEpochMs: PL.msAt(f.date, h || 0, m || 0), module: f.module, independence: f.level, durationMinutes: min,
        note: PL.sanitizeNote(f.note), nightShift: !!f.night, criteria: PL.normCrit(f.module, f.criteria) });
      if (f.id) { U.back(); U.toast('Änderung gespeichert.'); } else success('Gut dokumentiert!', 'Das hilft bei der Begutachtung.', f.module, () => U.back());
    },
    delEntry: () => confirmDlg('Eintrag löschen?', 'Der Eintrag wird von diesem Gerät entfernt.', 'Löschen', 'delEntryOk', true),
    delEntryOk: () => { S.deleteEntry(st.form.id); st.dialog = null; U.back(); U.toast('Eintrag gelöscht.'); },
    repeat: (d) => {
      const t = S.entry(Number(d.id)); if (!t) return; const now = new Date();
      S.saveEntry({ id: 0, personId: t.personId, occurredAtEpochMs: now.getTime(), module: t.module, independence: t.independence, durationMinutes: t.durationMinutes, note: '',
        nightShift: PL.isNight(now.getHours(), now.getMinutes()), criteria: t.criteria.slice() });
      S.buzz('success'); U.toast(`Gespeichert: ${PL.moduleOf(t.module).short}. Gut dokumentiert!`); render();
    },
    evType: (d) => { st.form.type = d.c; render(); },
    saveEvent: () => {
      const f = st.form, min = f.minutes ? Number(f.minutes) : 0;
      if (f.minutes && !(min >= 1 && min <= 1440)) { f.errors = ['Bitte eine Dauer zwischen 1 und 1440 Minuten eintragen.']; render(); return; }
      if (PL.daysBetween(f.date, PL.todayKey()) < 0) { f.errors = ['Das Datum liegt in der Zukunft.']; render(); return; }
      const [h, m] = f.time.split(':').map(Number);
      S.saveEvent({ id: f.id, personId: f.personId || 0, occurredAtEpochMs: PL.msAt(f.date, h || 0, m || 0), type: f.type, note: PL.sanitizeNote(f.note), durationMinutes: min });
      if (f.id) { U.back(); U.toast('Änderung gespeichert.'); } else success('Festgehalten', 'Solche Ereignisse sind für die Begutachtung besonders wichtig.', 0, () => U.back());
    },
    delEvent: () => confirmDlg('Vorkommnis löschen?', 'Das Vorkommnis wird von diesem Gerät entfernt.', 'Löschen', 'delEventOk', true),
    delEventOk: () => { S.deleteEvent(st.form.id); st.dialog = null; U.back(); U.toast('Vorkommnis gelöscht.'); },
    fDays: (d) => { st.filters.days = Number(d.n); render(); }, fMod: (d) => { const n = Number(d.n); st.filters.module = st.filters.module === n ? 0 : n; render(); },
    fSpan: (d) => { st.filters.span = Number(d.n); render(); }, toggleMethod: () => { st.showMethod = !st.showMethod; render(); },
    // Begutachtung
    clearAppt: () => S.updatePerson((p) => Object.assign(p, { appointment: null })),
    check: (d) => S.updatePerson((p) => { const s = new Set(p.checklist); if (s.has(d.c)) s.delete(d.c); else s.add(d.c); p.checklist = [...s]; return p; }),
    addQ: () => { const q = PL.sanitizeLine(st.prepForm && st.prepForm.q, 300); if (!q) return; st.prepForm.q = ''; S.updatePerson((p) => Object.assign(p, { questions: p.questions.concat([q]) })); },
    delQ: (d) => S.updatePerson((p) => Object.assign(p, { questions: p.questions.filter((_, i) => i !== Number(d.n)) })),
    addAid: (d) => S.updatePerson((p) => Object.assign(p, { aids: p.aids.concat([d.c]) })),
    delAid: (d) => S.updatePerson((p) => Object.assign(p, { aids: p.aids.filter((a) => a !== d.c) })),
    addAidText: () => { const a = PL.sanitizeLine(st.prepForm && st.prepForm.aid); if (!a) return; st.prepForm.aid = ''; S.updatePerson((p) => Object.assign(p, { aids: p.aids.includes(a) ? p.aids : p.aids.concat([a]) })); },
    saveDoctors: () => { const t = PL.sanitizeNote(st.prepForm && st.prepForm.doctors); S.updatePerson((p) => Object.assign(p, { doctors: t })); st.prepForm.doctors = null; U.toast('Gespeichert.'); },
    editMed: (d) => medDialog(Number(d.id)),
    medHelp: () => { st.med.needsHelp = !st.med.needsHelp; const b = document.querySelector('[data-a="medHelp"]'); if (b) b.setAttribute('aria-checked', String(st.med.needsHelp)); },
    medSave: () => {
      const m = st.med, name = PL.sanitizeLine(m.name);
      if (!name) return;
      S.saveMedication({ id: m.id, personId: m.personId || 0, name, dose: PL.sanitizeLine(m.dose), schedule: PL.sanitizeLine(m.schedule, 200), needsHelp: !!m.needsHelp, note: PL.sanitizeNote(m.note) });
      st.dialog = null; render();
    },
    medDel: () => { S.deleteMedication(st.med.id); st.dialog = null; render(); },
    // Export
    xSpan: (d) => { st.exp.span = Number(d.n); render(); }, xOpt: (d) => { st.exp[d.c] = !st.exp[d.c]; render(); },
    pdf: async () => {
      const p = S.person(), all = S.entries(), x = st.exp, today = PL.todayKey();
      const r = exportRangeFor(x, p, all, today);
      const pdf = PL.pdf.generate({ person: p, entries: all.filter((e) => r.inR(e.occurredAtEpochMs)), events: S.events().filter((e) => r.inR(e.occurredAtEpochMs)), medications: S.medications(),
        from: r.from, to: r.to, periodLabel: r.label, options: { orientation: x.orientation, events: x.events, meds: x.meds, questions: x.questions }, generatedAt: Date.now(), appVersion: U.VERSION });
      try { await S.shareFile(fileBase(p) + '.pdf', pdf.bytes, 'application/pdf', 'Pflegetagebuch'); } catch (e) { if (!/cancel/i.test(String(e && e.message))) U.toast('Das PDF konnte nicht geteilt werden.'); }
    },
    csv: async () => {
      const p = S.person(), all = S.entries(), r = exportRangeFor(st.exp, p, all, PL.todayKey());
      try { await S.shareFile(fileBase(p) + '.csv', PL.csv(all.filter((e) => r.inR(e.occurredAtEpochMs)), S.events().filter((e) => r.inR(e.occurredAtEpochMs))), 'text/csv', 'Pflegetagebuch (Tabelle)'); }
      catch (e) { if (!/cancel/i.test(String(e && e.message))) U.toast('Die Tabelle konnte nicht geteilt werden.'); }
    },
    // Einstellungen
    selectPerson: (d) => { const id = Number(d.id); if (id !== S.person().id) { S.select(id); U.toast(`${S.person().caredForName} ist jetzt ausgewählt.`); } render(); },
    editPerson: (d) => U.go({ v: 'person', id: Number(d.id) }),
    pGrade: (d) => { st.form.grade = Number(d.n); render(); }, pDays: (d) => { st.form.days = Number(d.n); render(); }, pGoal: (d) => { st.form.goal = Number(d.n); render(); },
    pToday: () => { st.form.start = PL.todayKey(); render(); },
    savePerson: () => {
      const f = st.form, errs = PL.checkPerson(f.name, f.year, f.grade, new Date().getFullYear());
      if (errs.length) { f.errors = errs; render(); return; }
      const base = f.base ? Object.assign({}, f.base) : { id: 0, aids: [], questions: [], checklist: [], appointment: null, doctors: '' };
      S.savePerson(Object.assign(base, { caredForName: PL.sanitizeLine(f.name, 80), birthYear: f.year ? Number(f.year) : 0, pflegegrad: f.grade, caregiverName: PL.sanitizeLine(f.caregiver, 80),
        insurer: PL.sanitizeLine(f.insurer, 80), docStart: f.start || null, docDays: f.days, dailyGoal: f.goal }), !f.base);
      U.back(); U.toast('Gespeichert.');
    },
    delPerson: () => confirmDlg(`${st.form.base.caredForName} löschen?`, 'Alle Einträge, Vorkommnisse und Medikamente dieser Person werden entfernt. Das kann nicht rückgängig gemacht werden.', 'Endgültig löschen', 'delPersonOk', true),
    delPersonOk: () => { S.deletePerson(st.form.base.id); st.dialog = null; U.back(); U.toast('Person gelöscht.'); },
    reminder: async () => {
      const on = !S.settings.reminderOn;
      if (on && !(await S.askNotify())) { U.toast('Ohne Erlaubnis für Mitteilungen kann die Erinnerung nicht erscheinen.'); }
      S.setSetting('reminderOn', on); render();
    },
    theme: (d) => { S.setSetting('theme', d.c); render(); }, font: (d) => { S.setSetting('fontScale', Number(d.n)); render(); },
    haptics: () => { S.setSetting('haptics', !S.settings.haptics); render(); },
    lock: () => { if (S.settings.lockOn) { S.clearPin(); U.toast('App-Sperre ausgeschaltet.'); render(); } else pinDialog(); },
    pinDlg: () => pinDialog(),
    pinSet: async () => {
      const a = document.getElementById('pin1').value, b = document.getElementById('pin2').value;
      if (!S.pinValid(a)) return pinDialog('Die PIN muss aus 4 bis 8 Ziffern bestehen.');
      if (a !== b) return pinDialog('Die beiden Eingaben stimmen nicht überein.');
      await S.setPin(a); st.dialog = null; st.locked = false; render(); U.toast('PIN gespeichert. Die App ist jetzt geschützt.');
    },
    backup: async () => {
      try { await S.shareFile(`PflegeLog_Sicherung_${PL.todayKey()}.json`, PL.encodeBackup(S.snapshot(), U.VERSION), 'application/json', 'PflegeLog Sicherung'); }
      catch (e) { if (!/cancel/i.test(String(e && e.message))) U.toast('Die Sicherung konnte nicht geteilt werden.'); }
    },
    restoreOk: () => { S.replaceAll(st.staged); st.staged = null; st.dialog = null; U.tab('today'); U.toast(`Sicherung eingespielt: ${F.entries(S.entries().length)}.`); },
    wipe: () => confirmDlg('Alle Daten löschen?', 'Alle Personen, Einträge, Vorkommnisse, Medikamente und Einstellungen werden von diesem Gerät entfernt. Das kann nicht rückgängig gemacht werden. Eine Sicherung bleibt nur erhalten, wenn Sie sie vorher gespeichert haben.', 'Endgültig löschen', 'wipeOk', true),
    wipeOk: () => { S.wipe(); st.dialog = null; st.stack = []; st.tab = 'today'; st.onb = 0; st.onbForm = null; st.locked = false; render(true); },
    dlgClose: () => { st.dialog = null; render(); }, dlgBg: () => {},
    // Onboarding
    oGrade: (d) => { st.onbForm.grade = Number(d.n); render(); }, oDays: (d) => { st.onbForm.days = Number(d.n); render(); }, oGoal: (d) => { st.onbForm.goal = Number(d.n); render(); },
    oRem: () => { st.onbForm.reminder = !st.onbForm.reminder; render(); }, oBack: () => { st.onb--; render(true); },
    oNext: async () => {
      const o = st.onbForm;
      if (st.onb === 1) { o.errors = PL.checkPerson(o.name, o.year, o.grade, new Date().getFullYear()); if (o.errors.length) { render(); return; } }
      if (st.onb < 2) { st.onb++; render(true); return; }
      S.savePerson({ id: 0, caredForName: PL.sanitizeLine(o.name, 80), birthYear: o.year ? Number(o.year) : 0, pflegegrad: o.grade, caregiverName: PL.sanitizeLine(o.caregiver, 80), insurer: '',
        docStart: o.start || PL.todayKey(), docDays: o.days, dailyGoal: o.goal, aids: [], questions: [], checklist: [], appointment: null, doctors: '' }, true);
      S.setSetting('reminderMinutes', toMin(o.rem));
      if (o.reminder) await S.askNotify();
      S.setSetting('reminderOn', o.reminder);
      S.setSetting('onboarded', true);
      st.onb = 0; st.onbForm = null; U.tab('today');
    },
    // Sperre
    pinKey: async (d) => {
      if (Date.now() < st.waitUntil) return;
      const len = S.settings.pinLen || 4; if (st.pin.length >= len) return;
      st.pin += d.c; st.pinErr = ''; render();
      if (st.pin.length < len) return;
      if (await S.checkPin(st.pin)) { st.locked = false; st.pin = ''; st.fails = 0; render(); return; }
      st.fails++; st.pin = ''; st.pinErr = 'Falsche PIN.';
      if (st.fails >= 5) { st.waitUntil = Date.now() + 30000; st.pinErr = 'Zu viele Versuche. Bitte 30 Sekunden warten.'; }
      render();
    },
    pinDel: () => { st.pin = st.pin.slice(0, -1); render(); },
  };
  function exportRangeFor(x, p, all, today) {
    let from, to = today, label;
    if (x.span === -1 && p.docStart) { from = p.docStart; to = PL.addDays(p.docStart, p.docDays - 1); label = `Dokumentationszeitraum (${p.docDays} Tage)`; }
    else if (x.span === 0) { from = all.length ? PL.dayKey(all[all.length - 1].occurredAtEpochMs) : today; to = all.length ? PL.dayKey(all[0].occurredAtEpochMs) : today; label = 'Gesamtes Tagebuch'; }
    else if (x.span === -2) { from = x.from < x.to ? x.from : x.to; to = x.from < x.to ? x.to : x.from; label = 'Eigener Zeitraum'; }
    else { const d = x.span > 0 ? x.span : 14; from = PL.addDays(today, -(d - 1)); label = `${d} Tage`; }
    return { from, to, label, inR: (ms) => { const k = PL.dayKey(ms); return PL.daysBetween(from, k) >= 0 && PL.daysBetween(k, to) >= 0; } };
  }
  const fileBase = (p) => 'Pflegetagebuch_' + (p ? p.caredForName.replace(/[^A-Za-zÄÖÜäöüß0-9]+/g, '_').replace(/^_|_$/g, '') + '_' : '') + PL.todayKey();

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]'); if (!el) return;
    if (el.tagName === 'INPUT') return; // Datei-Auswahl
    if (el.dataset.a === 'dlgBg' && ev.target !== el) return;
    const fn = A[el.dataset.a]; if (!fn) return;
    ev.preventDefault();
    Promise.resolve(fn(el.dataset)).catch((e) => U.toast(String((e && e.message) || e)));
  });
  const FORM_KEYS = { minutes: 'form', date: 'form', time: 'form', note: 'form', name: 'form', year: 'form', caregiver: 'form', insurer: 'form', start: 'form' };
  document.addEventListener('input', (ev) => {
    const k = ev.target.dataset && ev.target.dataset.f; if (!k) return;
    const v = ev.target.value;
    if (k[0] === 'o' && st.onbForm) { const map = { oname: 'name', oyear: 'year', ocare: 'caregiver', ostart: 'start', orem: 'rem' }; if (map[k]) st.onbForm[map[k]] = k === 'oyear' ? v.replace(/\D/g, '').slice(0, 4) : v; return; }
    if (k[0] === 'm' && st.med) { const map = { mname: 'name', mdose: 'dose', msched: 'schedule', mnote: 'note' }; if (map[k]) st.med[map[k]] = v; return; }
    if (k === 'q' || k === 'aid' || k === 'doctors') { st.prepForm = st.prepForm || {}; st.prepForm[k] = v; return; }
    if (FORM_KEYS[k] && st.form) {
      st.form[k] = k === 'minutes' || k === 'year' ? v.replace(/\D/g, '').slice(0, 4) : v;
      if (k === 'minutes') document.querySelectorAll('[data-a="minutes"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.n === st.form.minutes)));
    }
  });
  document.addEventListener('change', async (ev) => {
    const t = ev.target, k = t.dataset && t.dataset.f;
    if (t.dataset && t.dataset.a === 'restore') {
      const file = t.files && t.files[0]; if (!file) return;
      if (file.size > 5000000) { U.toast('Die Datei ist ungewöhnlich groß.'); return; }
      const r = PL.parseBackup(await file.text()); t.value = '';
      if (r.error) { U.toast(r.error); return; }
      st.staged = r.data; const d = r.data;
      confirmDlg('Sicherung einspielen?', `Die Datei enthält ${d.persons.length} Person(en), ${F.entries(d.entries.length)}, ${d.events.length} Vorkommnisse und ${d.medications.length} Medikamente. Alle Daten auf diesem Gerät werden dadurch ersetzt.`, 'Ersetzen', 'restoreOk', true);
      return;
    }
    if (!k) return;
    if (k === 'time' && st.form && st.form.kind === 'entry' && !st.form.nightTouched) { const [h, m] = t.value.split(':').map(Number); st.form.night = PL.isNight(h || 0, m || 0); render(); }
    else if (k === 'appt') { S.updatePerson((p) => Object.assign(p, { appointment: t.value || null })); }
    else if (k === 'remTime') { S.setSetting('reminderMinutes', toMin(t.value)); }
    else if (k === 'xfrom' || k === 'xto') { st.exp[k === 'xfrom' ? 'from' : 'to'] = t.value || PL.todayKey(); render(); }
    else if (k === 'start' || k === 'ostart' || k === 'date') render();
  });
  S.on(() => { if (!st.dialog || !document.activeElement || document.activeElement.tagName !== 'INPUT') render(); });
  S.reschedule();
  render(true);
})();
