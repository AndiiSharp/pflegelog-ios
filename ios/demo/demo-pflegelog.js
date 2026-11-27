// PflegeLog-Rundgang fuer das Pruefvideo (nur im Simulator-Demo-Build): Onboarding, Eintrag in 3 Tipps mit Kriterien,
// Wiederholen, Vorkommnis, Tagebuch, Auswertung + Rechenweg, Begutachtung (Checkliste, Frage, Medikament), Export (PDF),
// Einstellungen (Dunkelmodus, Schriftgroesse, Hinweis "kein Medizinprodukt").
(function () {
  const D = window.DEMO;
  const sc = (dy) => () => D.scroll(dy, '#scroll');
  D.run([
    () => D.wait(800),
    // Onboarding
    () => D.tap('[data-a="oNext"]', { after: 1500 }),
    () => D.type('#f_oname', 'Erika Sommer', { after: 600 }),
    () => D.type('#f_oyear', '1941', { after: 600 }),
    () => D.tap('[data-a="oGrade"][data-n="2"]', { after: 700 }),
    () => D.type('#f_ocare', 'Lea Sommer', { after: 700 }),
    () => D.tap('[data-a="oNext"]', { after: 1500 }),
    () => D.tap('[data-a="oGoal"][data-n="4"]', { after: 700 }),
    () => D.tap('[data-a="oRem"]', { after: 700 }), // Erinnerung im Video aus, damit kein Systemdialog erscheint
    () => D.tap('[data-a="oNext"]', { after: 2200 }),
    // Eintrag in 3 Tipps
    () => D.tap('[data-a="pickModule"][data-n="4"]', { after: 1500 }),
    () => D.tap('[data-a="level"][data-n="2"]', { after: 900 }),
    () => D.tap('[data-a="crit"][data-c="4.1"]', { after: 600 }),
    () => D.tap('[data-a="crit"][data-c="4.5"]', { after: 600 }),
    () => D.tap('[data-a="minutes"][data-n="30"]', { after: 700 }),
    () => D.tap('[data-a="saveEntry"]', { after: 2600 }),
    // zweiter Eintrag: Medikamente
    () => D.tap('[data-a="pickModule"][data-n="5"]', { after: 1400 }),
    () => D.tap('[data-a="level"][data-n="3"]', { after: 800 }),
    () => D.tap('[data-a="crit"][data-c="5.1"]', { after: 600 }),
    () => D.type('#f_note', 'Tabletten gerichtet und Einnahme überwacht', { after: 700, speed: 60 }),
    () => D.tap('[data-a="saveEntry"]', { after: 2600 }),
    // Wiederholen mit einem Tipp
    sc(700),
    () => D.tap('[data-a="repeat"]', { after: 1800 }),
    // Vorkommnis
    () => D.tap('[data-a="newEvent"]', { after: 1400 }),
    () => D.tap('[data-a="evType"][data-c="night"]', { after: 700 }),
    () => D.type('#f_note', 'Von 2 bis 4 Uhr wach, wollte aufstehen', { after: 700, speed: 60 }),
    () => D.tap('[data-a="saveEvent"]', { after: 2600 }),
    sc(900), () => D.wait(1200), sc(-1600),
    // Tagebuch
    () => D.tap('[data-a="tab"][data-v="diary"]', { after: 1800 }),
    () => D.tap('[data-a="fMod"][data-n="4"]', { after: 1200 }),
    () => D.tap('[data-a="fMod"][data-n="0"]', { after: 1000 }),
    // Auswertung
    () => D.tap('[data-a="tab"][data-v="insights"]', { after: 1800 }),
    sc(700), sc(700),
    () => D.tap('[data-a="toggleMethod"]', { after: 1500 }),
    sc(600), () => D.wait(1000),
    // Begutachtung
    () => D.tap('[data-a="tab"][data-v="prep"]', { after: 1800 }),
    sc(500),
    () => D.tap('[data-a="check"][data-c="doc_meds"]', { after: 700 }),
    () => D.tap('[data-a="check"][data-c="doc_reports"]', { after: 700 }),
    sc(1300),
    () => D.type('#f_q', 'Nachts zweimal Hilfe – unbedingt erwähnen', { after: 700, speed: 50 }),
    () => D.tap('[data-a="addQ"]', { after: 1200 }),
    () => D.tap('[data-a="editMed"][data-id="0"]', { after: 1200 }),
    () => D.type('#f_mname', 'Ramipril', { after: 500 }),
    () => D.type('#f_mdose', '5 mg', { after: 500 }),
    () => D.type('#f_msched', 'morgens 1', { after: 500 }),
    () => D.tap('[data-a="medSave"]', { after: 1300 }),
    () => D.tap('[data-a="addAid"][data-c="Rollator"]', { after: 1000 }),
    sc(-3000),
    // Export
    () => D.tap('[data-a="go"][data-v="export"]', { after: 1800 }),
    sc(500), () => D.wait(800), sc(-500),
    () => D.tap('[data-a="back"]', { after: 1300 }),
    // Einstellungen
    () => D.tap('[data-a="go"][data-v="settings"]', { after: 1600 }),
    sc(250),
    () => D.tap('[data-a="theme"][data-c="dark"]', { after: 1300 }),
    () => D.tap('[data-a="font"][data-n="1.15"]', { after: 1300 }),
    sc(1400), () => D.wait(1500), sc(900), () => D.wait(1500), sc(-2600),
    () => D.tap('[data-a="theme"][data-c="light"]', { after: 800 }),
    () => D.tap('[data-a="font"][data-n="1"]', { after: 800 }),
    () => D.tap('[data-a="back"]', { after: 1500 }),
    // Zum Schluss: PDF erzeugen und den System-Teilen-Dialog zeigen
    () => D.tap('[data-a="tab"][data-v="prep"]', { after: 1300 }),
    () => D.tap('[data-a="go"][data-v="export"]', { after: 1500 }),
    () => D.tap('[data-a="pdf"]', { after: 4000 }),
  ]);
})();
