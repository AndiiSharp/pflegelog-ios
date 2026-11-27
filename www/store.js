/* PflegeLog – Datenhaltung (nur lokal), Einstellungen, PIN, Erinnerungen, Teilen. */
(function (global) {
  'use strict';
  const PL = global.PL;
  const Cap = global.Capacitor;
  const plug = (n) => (Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins[n]) || null;
  const Haptics = plug('Haptics'), LN = plug('LocalNotifications'), FS = plug('Filesystem'), Share = plug('Share');
  const safe = (fn) => { try { const r = fn(); return r && r.catch ? r.catch(() => null) : Promise.resolve(r); } catch (e) { return Promise.resolve(null); } };

  const KEY = 'pflegelog.data.v2', SKEY = 'pflegelog.settings.v1';
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  const empty = () => ({ persons: [], entries: [], events: [], medications: [], seq: 1 });
  let D = lsGet(KEY) || empty();
  ['persons', 'entries', 'events', 'medications'].forEach((k) => { if (!Array.isArray(D[k])) D[k] = []; });
  if (!(D.seq > 0)) D.seq = 1;
  const DEF = { onboarded: false, activePersonId: 0, reminderOn: false, reminderMinutes: 19 * 60, theme: 'system', fontScale: 1, lockOn: false, pinHash: null, pinSalt: null, pinLen: 4, haptics: true };
  let S = Object.assign({}, DEF, lsGet(SKEY) || {});
  const listeners = new Set();
  const changed = () => listeners.forEach((f) => f());
  function save() {
    if (!lsSet(KEY, D)) alert('Speichern fehlgeschlagen – der Speicher ist voll.');
    changed(); rescheduleReminder();
  }
  const saveSettings = () => { lsSet(SKEY, S); changed(); };
  const nextId = () => { const id = D.seq++; return id; };

  const Store = {
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    get settings() { return S; },
    setSetting(k, v) { S[k] = v; saveSettings(); if (k === 'reminderOn' || k === 'reminderMinutes') rescheduleReminder(); },
    persons: () => D.persons.slice().sort((a, b) => a.id - b.id),
    person() { return D.persons.find((p) => p.id === S.activePersonId) || D.persons.slice().sort((a, b) => a.id - b.id)[0] || null; },
    select(id) { S.activePersonId = id; saveSettings(); rescheduleReminder(); },
    savePerson(p, makeActive) {
      if (!p.id) { p.id = nextId(); D.persons.push(p); } else { const i = D.persons.findIndex((x) => x.id === p.id); if (i >= 0) D.persons[i] = p; else D.persons.push(p); }
      if (makeActive || !S.activePersonId) { S.activePersonId = p.id; lsSet(SKEY, S); }
      save(); return p.id;
    },
    updatePerson(fn) { const p = Store.person(); if (!p) return; Store.savePerson(fn(Object.assign({}, p))); },
    deletePerson(id) {
      D.persons = D.persons.filter((p) => p.id !== id); ['entries', 'events', 'medications'].forEach((k) => (D[k] = D[k].filter((x) => x.personId !== id)));
      if (S.activePersonId === id) { const f = D.persons[0]; S.activePersonId = f ? f.id : 0; lsSet(SKEY, S); }
      save();
    },
    entries() { const p = Store.person(); return p ? D.entries.filter((e) => e.personId === p.id).sort((a, b) => b.occurredAtEpochMs - a.occurredAtEpochMs) : []; },
    events() { const p = Store.person(); return p ? D.events.filter((e) => e.personId === p.id).sort((a, b) => b.occurredAtEpochMs - a.occurredAtEpochMs) : []; },
    medications() { const p = Store.person(); return p ? D.medications.filter((m) => m.personId === p.id).sort((a, b) => a.name.localeCompare(b.name, 'de')) : []; },
    entry: (id) => D.entries.find((e) => e.id === id) || null,
    event: (id) => D.events.find((e) => e.id === id) || null,
    saveEntry(e) { return upsert('entries', e); },
    saveEvent(e) { return upsert('events', e); },
    saveMedication(m) { return upsert('medications', m); },
    deleteEntry(id) { D.entries = D.entries.filter((e) => e.id !== id); save(); },
    deleteEvent(id) { D.events = D.events.filter((e) => e.id !== id); save(); },
    deleteMedication(id) { D.medications = D.medications.filter((e) => e.id !== id); save(); },
    snapshot: () => ({ persons: D.persons, entries: D.entries, events: D.events, medications: D.medications }),
    replaceAll(data) {
      const maxId = Math.max(0, ...data.persons.map((x) => x.id), ...data.entries.map((x) => x.id), ...data.events.map((x) => x.id), ...data.medications.map((x) => x.id));
      // Ids aus Android bleiben erhalten; neue Ids beginnen danach.
      D = { persons: data.persons, entries: data.entries.map((e) => Object.assign({}, e, { id: e.id || ++D.seq })), events: data.events, medications: data.medications, seq: maxId + 1000 };
      S.activePersonId = data.persons[0] ? data.persons[0].id : 0; lsSet(SKEY, S); save();
    },
    wipe() { D = empty(); lsSet(KEY, D); S = Object.assign({}, DEF); lsSet(SKEY, S); cancelReminders(); changed(); },
  };
  function upsert(k, x) {
    const p = Store.person();
    if (!x.personId && p) x.personId = p.id;
    if (!x.id) { x.id = nextId(); D[k].push(x); } else { const i = D[k].findIndex((y) => y.id === x.id); if (i >= 0) D[k][i] = x; else D[k].push(x); }
    save(); return x.id;
  }

  // ---------------- PIN (PBKDF2-SHA256, 120.000 Runden, zufälliges Salz) ----------------
  const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
  const unhex = (s) => new Uint8Array((s.match(/../g) || []).map((h) => parseInt(h, 16)));
  async function pbkdf2(pin, salt) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 120000 }, key, 256));
  }
  Store.pinValid = (pin) => /^\d{4,8}$/.test(pin);
  Store.setPin = async (pin) => { const salt = crypto.getRandomValues(new Uint8Array(16)); S.pinHash = await pbkdf2(pin, salt); S.pinSalt = hex(salt); S.pinLen = pin.length; S.lockOn = true; saveSettings(); };
  Store.clearPin = () => { S.pinHash = null; S.pinSalt = null; S.lockOn = false; saveSettings(); };
  Store.checkPin = async (pin) => {
    if (!S.pinHash || !S.pinSalt) return false;
    const h = await pbkdf2(pin, unhex(S.pinSalt));
    let diff = h.length ^ S.pinHash.length; for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ (S.pinHash.charCodeAt(i) || 0);
    return diff === 0;
  };

  // ---------------- Erinnerung: Einzel-Benachrichtigungen für die nächsten 7 Tage ----------------
  // iOS kann nicht im Hintergrund prüfen, ob das Tagesziel erreicht ist. Deshalb wird bei jedem Öffnen/Speichern
  // neu geplant: Ist das Ziel heute erreicht, entfällt die heutige Erinnerung.
  const RID = [9101, 9102, 9103, 9104, 9105, 9106, 9107];
  function cancelReminders() { if (LN) safe(() => LN.cancel({ notifications: RID.map((id) => ({ id })) })); }
  function rescheduleReminder() {
    if (!LN) return;
    cancelReminders();
    if (!S.reminderOn) return;
    const p = Store.person(), today = PL.todayKey(), all = Store.entries(), now = Date.now();
    const list = [];
    for (let i = 0; i < 7; i++) {
      const day = PL.addDays(today, i), at = PL.msAt(day, Math.floor(S.reminderMinutes / 60), S.reminderMinutes % 60);
      if (at <= now) continue;
      const count = i === 0 ? all.filter((e) => PL.dayKey(e.occurredAtEpochMs) === today).length : 0, goal = (p && p.dailyGoal) || 4;
      if (count >= goal) continue;
      const di = p && p.docStart ? PL.daysBetween(p.docStart, day) + 1 : 0, dd = (p && p.docDays) || 14;
      const body = count > 0 ? `Schon ${count} von ${goal} Einträgen heute – fast geschafft.` : di >= 1 && di <= dd
        ? `Tag ${di} von ${dd}: Kurz festhalten, wobei Sie heute geholfen haben. Jeder Eintrag zählt.` : 'Kurz festhalten, wobei Sie heute geholfen haben?';
      list.push({ id: RID[i], title: 'Pflegetagebuch', body, schedule: { at: new Date(at), allowWhileIdle: true } });
    }
    if (list.length) safe(() => LN.schedule({ notifications: list }));
  }
  Store.reschedule = rescheduleReminder;
  Store.askNotify = async () => {
    if (!LN) return true;
    const r = await safe(() => LN.requestPermissions());
    return !!(r && r.display === 'granted');
  };

  // ---------------- Teilen / Speichern ----------------
  function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
  Store.shareFile = async (name, data, mime, title) => {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    if (FS && Share) {
      const r = await FS.writeFile({ path: name, data: b64(bytes), directory: 'CACHE' });
      await Share.share({ title, url: r.uri, dialogTitle: title });
      return true;
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  };
  Store.buzz = (kind) => {
    if (!S.haptics) return;
    if (Haptics) safe(() => (kind === 'success' ? Haptics.notification({ type: 'SUCCESS' }) : Haptics.impact({ style: 'LIGHT' })));
    else if (navigator.vibrate) navigator.vibrate(kind === 'success' ? 30 : 10);
  };
  Store.native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  PL.Store = Store;
})(window);
