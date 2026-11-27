/* PflegeLog – Oberfläche (iOS/Web). Gleiche Bildschirme und Abläufe wie die Android-App. */
(function () {
  'use strict';
  const PL = window.PL, S = PL.Store, F = PL.F;
  const VERSION = '1.0.0';
  const root = document.getElementById('app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ---------------- Symbole (eigene, einfache Linienzeichnungen) ----------------
  const P = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/><path d="M8 7h8M8 11h6"/>',
    chart: '<path d="M3 20h18"/><path d="M4 16l5-6 4 4 7-8"/><circle cx="20" cy="6" r="1"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M8.5 10h7M8.5 14h7M8.5 18h4"/>',
    gear: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5 10 17.5 19 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 5l7 7-7 7"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    warn: '<path d="M12 3.5 22 20H2z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    share: '<path d="M12 15V3.5M8 7.5l4-4 4 4"/><path d="M6 11H5v9.5h14V11h-1"/>',
    table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.5 3-5.5 3.5-9 2 1.2 3.2 3 3.4 4.8 1-1 1.6-2.2 1.8-3.6 2.4 2 4.3 4.7 4.3 7.8 0 3.4-2.5 6-6.5 6z"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
    pill: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.8 8.9l4.4 6.2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M10 3.5h4M6 7l1 13.5h10L18 7"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    hand: '<path d="M9 11V5a1.5 1.5 0 0 1 3 0v5"/><path d="M12 10V4a1.5 1.5 0 0 1 3 0v6"/><path d="M15 10V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-2.5-4.5a1.5 1.5 0 0 1 2.6-1.5L9 14V11"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
    m1: '<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2.2-6.2L15 17v4M12.2 14.8 11 9.5l-3.5 2V15M11 9.5l3.5-1 1.5 3.5 2.5 1"/>',
    m2: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.3-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    m3: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2M9 9.5v.5M15 9.5v.5"/>',
    m4: '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
    m5: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
    m6: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  };
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
  const mv = (n) => `--mc:var(--m${n});--mt:var(--m${n}t)`;
  const badge = (n, small) => `<span class="badge${small ? ' s40' : ''}" style="${mv(n)}">${ic('m' + n)}</span>`;
  const ring = (frac, size, stroke, color, track, inner, label) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    return `<div class="ring" style="width:${size}px;height:${size}px" ${label ? `role="img" aria-label="${esc(label)}"` : ''}><svg width="${size}" height="${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${track}" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.max(0, Math.min(1, frac)))}" ${frac <= 0 ? 'opacity="0"' : ''}/></svg>
      <div class="in">${inner || ''}</div></div>`;
  };

  // ---------------- Zustand ----------------
  const st = { tab: 'today', stack: [], form: null, dialog: null, locked: !!S.settings.lockOn, pin: '', pinErr: '', fails: 0, waitUntil: 0, success: null, onb: 0, onbForm: null, filters: { days: 14, module: 0, span: -1 } };
  const view = () => (st.stack.length ? st.stack[st.stack.length - 1] : { v: st.tab });
  function go(v) { st.stack.push(v); st.form = null; render(true); }
  function back() { st.stack.pop(); st.form = null; st.dialog = null; render(true); }
  function tab(t) { st.tab = t; st.stack = []; st.form = null; render(true); }
  let toastTimer = null;
  function toast(msg) {
    const t = document.getElementById('toast'); t.innerHTML = `<span>${esc(msg)}</span>`; t.className = 'on';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = ''), 3200);
  }

  // Sperre: erst nach mehr als 60 s im Hintergrund (Teilen-Dialoge sollen nicht sperren).
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else {
      if (S.settings.lockOn && hiddenAt && Date.now() - hiddenAt > 60000) { st.locked = true; st.pin = ''; render(); }
      S.reschedule();
    }
  });

  function applyTheme() {
    const s = S.settings, dark = s.theme === 'dark' || (s.theme === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.setProperty('--fs', String(s.fontScale || 1));
  }
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());

  // ---------------- Rendern ----------------
  const scrolls = {};
  function render(resetScroll) {
    applyTheme();
    const old = root.querySelector('.scroll'), key = JSON.stringify(view());
    if (old && !resetScroll) scrolls[root.dataset.key] = old.scrollTop;
    let html;
    const s = S.settings, persons = S.persons();
    if (!s.onboarded || !persons.length) html = VIEWS._onboarding();
    else {
      const v = view(), top = topbar(v), body = VIEWS[v.v] ? VIEWS[v.v](v) : '';
      const tabs = st.stack.length ? '' : tabbar();
      const fab = !st.stack.length && (st.tab === 'today' || st.tab === 'diary') ? `<button class="fab" data-a="newEntry" data-n="0">${ic('plus')}Eintrag</button>` : '';
      const sticky = st.stickyHtml || '';
      st.stickyHtml = '';
      html = `${top}<div class="scroll" id="scroll"><div class="page">${body}</div></div>${sticky}${fab}${tabs}`;
    }
    root.innerHTML = html;
    root.dataset.key = key;
    const sc = root.querySelector('.scroll');
    if (sc) sc.scrollTop = resetScroll ? 0 : scrolls[key] || 0;
    renderOverlays();
  }
  function renderOverlays() {
    document.querySelectorAll('.overlay,.success,.lock').forEach((n) => n.remove());
    if (st.dialog) document.body.insertAdjacentHTML('beforeend', `<div class="overlay" data-a="dlgBg"><div class="dialog" role="dialog" aria-modal="true">${st.dialog}</div></div>`);
    if (st.success) document.body.insertAdjacentHTML('beforeend', `<div class="success" role="status" aria-live="polite" style="${st.success.style || ''}"><div><div class="c">${ic('check')}</div><h3>${esc(st.success.title)}</h3><p class="soft">${esc(st.success.text)}</p></div></div>`);
    if (S.settings.lockOn && st.locked && S.settings.onboarded) document.body.insertAdjacentHTML('beforeend', VIEWS._lock());
  }
  const TITLES = { today: 'PflegeLog', diary: 'Tagebuch', insights: 'Auswertung', prep: 'Begutachtung', entry: 'Eintrag', event: 'Vorkommnis', export: 'PDF und Export', settings: 'Einstellungen', person: 'Person', licenses: 'Quellen und Lizenzen' };
  function topbar(v) {
    const t = v.v === 'entry' ? (v.id ? 'Eintrag ändern' : 'Neuer Eintrag') : TITLES[v.v];
    return `<header class="top">${st.stack.length ? `<button class="ib" data-a="back" aria-label="Zurück">${ic('back')}</button>` : ''}<h1>${esc(t)}</h1>${st.stack.length ? '' : `<button class="ib" data-a="go" data-v="settings" aria-label="Einstellungen">${ic('gear')}</button>`}</header>`;
  }
  function tabbar() {
    const T = [['today', 'Heute', 'home'], ['diary', 'Tagebuch', 'book'], ['insights', 'Auswertung', 'chart'], ['prep', 'Begutachtung', 'clip']];
    return `<nav class="tabs">${T.map(([k, l, i]) => `<button data-a="tab" data-v="${k}" ${st.tab === k ? 'aria-current="page"' : ''}><span class="pill">${ic(i)}</span>${l}</button>`).join('')}</nav>`;
  }
  const chip = (label, on, a, extra, style) => `<button class="chip" aria-pressed="${!!on}" data-a="${a}" ${extra || ''} ${style ? `style="${style}"` : ''}>${esc(label)}</button>`;
  const sw = (label, on, a, extra) => `<button class="switch" role="switch" aria-checked="${!!on}" data-a="${a}" ${extra || ''}><span class="grow">${esc(label)}</span><span class="tg"></span></button>`;
  const field = (label, key, val, o) => {
    o = o || {}; const id = 'f_' + key;
    const input = o.area ? `<textarea id="${id}" data-f="${key}" maxlength="${o.max || 500}" placeholder="${esc(o.ph || '')}">${esc(val)}</textarea>`
      : `<input id="${id}" data-f="${key}" value="${esc(val)}" ${o.type ? `type="${o.type}"` : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} maxlength="${o.max || 120}" placeholder="${esc(o.ph || '')}" ${o.attr || ''}>`;
    return `<div class="field"><label for="${id}">${esc(label)}</label>${input}${o.help ? `<div class="soft small">${esc(o.help)}</div>` : ''}</div>`;
  };
  const banner = (text, title) => `<div class="banner">${ic('info')}<div>${title ? `<b>${esc(title)}</b><br>` : ''}${esc(text)}</div></div>`;
  const empty = (icon, title, text) => `<div class="center" style="padding:28px 12px"><div class="logo" style="width:72px;height:72px;border-radius:50%;background:var(--primary-tint);color:var(--primary)">${ic(icon)}</div><h3 style="margin-top:10px">${esc(title)}</h3><p class="soft">${esc(text)}</p></div>`;

  function entryRow(e, showDate) {
    const m = PL.moduleOf(e.module), labels = PL.critLabels(e);
    return `<button class="list-item" data-a="editEntry" data-id="${e.id}">${badge(e.module, true)}<span class="grow">
      <span class="meta">${showDate ? F.shortDay(PL.dayKey(e.occurredAtEpochMs)) + ', ' : ''}${F.time(e.occurredAtEpochMs)} Uhr · ${esc(m.short)}</span><br>
      <span class="main">${esc(labels.join(', ') || m.hint)}</span><br><span class="sub">${esc(PL.indOf(e.independence).plain)} · ${F.duration(e.durationMinutes)}</span>
      ${e.note ? `<span class="note">${esc(e.note)}</span>` : ''}</span>${e.nightShift ? `<span aria-label="Nachteinsatz" style="color:var(--primary)">${ic('moon')}</span>` : ''}</button>`;
  }
  function eventRow(e, showDate) {
    return `<button class="list-item ev" data-a="editEvent" data-id="${e.id}"><span class="badge s40" style="--mc:var(--honey)">${ic('warn')}</span><span class="grow">
      <span class="meta">${showDate ? F.shortDay(PL.dayKey(e.occurredAtEpochMs)) + ', ' : ''}${F.time(e.occurredAtEpochMs)} Uhr · Vorkommnis</span><br><span class="main">${esc(PL.eventOf(e.type).title)}</span>
      ${e.note ? `<span class="note">${esc(e.note)}</span>` : ''}</span></button>`;
  }
  function moduleGrid(sel) {
    return `<div class="grid2">${PL.MODULES.map((m) => `<button class="tile${sel === m.n ? ' sel' : ''}" style="${mv(m.n)}" data-a="pickModule" data-n="${m.n}" aria-label="Modul ${m.n}: ${esc(m.short)}. ${esc(m.hint)}">
      ${badge(m.n)}<b>${esc(m.short)}</b><span>${esc(m.hint)}</span></button>`).join('')}</div>`;
  }

  const VIEWS = {};
  window.PLUI = { VIEWS, st, render, go, back, tab, toast, esc, ic, badge, ring, chip, sw, field, banner, empty, entryRow, eventRow, moduleGrid, mv, VERSION };
})();
