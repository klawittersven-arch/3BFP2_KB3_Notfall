/* KB III · Reanimation (AB 1–3) – alle Texte für Handy und Beamer.
 * Quellen: Pflegias Bd. 2, Kap. 1.2 (S. 802–815); GRC „Reanimation 2025 – Leitlinien kompakt“;
 * Leitfall „Reanimation – und nicht nur ich war hilflos“ (Frau Maler), Text dort unverändert.
 * Kennungen (k1 … k10, Knopf-Kennungen) nicht ändern – Beamer und Worker zählen damit. */

/* ---------------- AB 1: „Christins Tag“ ---------------- */
// loesung: 'R' = richtig, 'F' = falsch. gruende[0] ist immer der richtige Grund (das Handy mischt).
export const TAG = {
  titel: 'Christins Tag',
  einleitung: 'Sie sehen 10 Momente aus Christins Tag mit Frau Maler. Entscheiden Sie: Hat Christin richtig oder falsch gehandelt? Danach wählen Sie den Grund. Falsch beantwortete Karten kommen am Ende noch einmal.',
  sperreRF: 2000, sperreGrund: 3000, sperreInfo: 6000,   // Knöpfe so lange grau (keine Strafe)
  karten: [
    {
      id: 'k1', zeit: 'Morgens', bild: 'bilder/rea/k1_wade.jpg',
      text: 'Beim Anziehen sieht Christin: Die rechte Wade von Frau Maler ist dick und rot. Frau Maler hat Schmerzen. Christin sagt es niemandem.',
      loesung: 'F',
      gruende: [
        'Das kann eine Thrombose sein. Das Gerinnsel kann sich lösen und in die Lunge wandern.',
        'Das kann eine Thrombose sein. Christin hätte die Wade sofort kräftig massieren sollen.',
        'Das ist nach einer Hüft-OP normal. Christin hätte es nur am Abend kurz notieren sollen.',
      ],
    },
    {
      id: 'k2', zeit: 'Frühstück', bild: 'bilder/rea/k2_husten.jpg',
      text: 'Frau Maler verschluckt sich beim Frühstück und hustet kräftig. Christin bleibt bei ihr und sagt: „Husten Sie weiter!“',
      loesung: 'R',
      gruende: [
        'Wer kräftig hustet, wird den Bissen meist selbst los. Christin bleibt dabei und beobachtet.',
        'Wer hustet, braucht sofort den Heimlich-Griff. Christin steht schon bereit und kann gleich helfen.',
        'Husten beim Essen ist harmlos. Frau Maler kann gleich weiteressen, Christin muss nichts beobachten.',
      ],
    },
    {
      id: 'k3', zeit: 'Vormittag', bild: 'bilder/rea/k3_tuer.jpg',
      text: 'Christin schaut am Vormittag 3- bis 4-mal bei Frau Maler ins Zimmer.',
      loesung: 'R',
      gruende: [
        'Frau Maler ist neu und frisch operiert. Wer oft nachsieht, bemerkt Veränderungen früh.',
        'Das ist Pflicht: Jede Bewohnerin muss im Heim genau alle 10 Minuten besucht werden.',
        'So muss Frau Maler nicht mehr klingeln. Die Klingel braucht sie dann gar nicht mehr.',
      ],
    },
    {
      id: 'k4', zeit: '11 Uhr', bild: 'bilder/rea/k4_atemnot.jpg',
      text: 'Frau Maler hat Atemnot. Sie ist blass und hat kalten Schweiß. Puls 118, Blutdruck 105/70. Christin denkt: „Sie ist nur aufgeregt.“ Sie meldet es nicht.',
      loesung: 'F',
      gruende: [
        'Das sind Warnzeichen für einen Notfall, z. B. eine Lungenembolie. Sie muss sofort Hilfe holen.',
        'Ein Puls von 118 ist bei alten Menschen normal. Sie hätte nur ein Glas Wasser anbieten sollen.',
        'Das ist nur Aufregung. Sie hätte aber in einer Stunde noch einmal Puls und Blutdruck messen sollen.',
      ],
    },
    {
      id: 'k5', zeit: '12 Uhr', bild: 'bilder/rea/k5_rufen.jpg',
      text: 'Frau Maler reagiert nicht. Christin bleibt bei ihr und schickt ihre Mitschülerin los, um Hilfe zu holen.',
      loesung: 'R',
      gruende: [
        'Sie bleibt bei Frau Maler und lässt sofort Hilfe holen. So geht keine Zeit verloren.',
        'Sie bleibt bei Frau Maler, damit sie später im Bericht genau aufschreiben kann, was passiert ist.',
        'Sie bleibt bei Frau Maler. Hilfe braucht man erst, wenn Frau Maler auch nicht mehr atmet.',
      ],
    },
    {
      id: 'k6', zeit: '12 Uhr', bild: 'bilder/rea/k6_flur.jpg',
      text: 'Was sagt Christin genau? Sie ruft der Mitschülerin nur zu: „Hol eine Examinierte!“ Mehr sagt sie nicht.',
      kurz: 'Christin ruft nur: „Hol eine Examinierte!“',
      loesung: 'F',
      gruende: [
        'Der Auftrag ist zu ungenau. Besser: „Lea, ruf 112 an und bring den AED und den Notfallkoffer!“',
        'Der Auftrag ist zu lang. Im Notfall soll man nur ein einziges Wort rufen, zum Beispiel „Hilfe!“',
        'Eine Auszubildende darf keine Fachkraft holen. Sie hätte zuerst die Heimleitung anrufen müssen.',
      ],
    },
    {
      id: 'k7', zeit: '12 Uhr', bild: 'bilder/rea/k7_ansprechen.jpg',
      text: 'Während die Mitschülerin Hilfe holt, spricht Christin Frau Maler laut an und fasst sie an den Schultern.',
      loesung: 'R',
      gruende: [
        'So prüft sie, ob Frau Maler bei Bewusstsein ist. Das ist der erste Schritt: Prüfen.',
        'So prüft sie, ob Frau Maler Schmerzen in den Schultern hat. Das ist der erste Schritt: Prüfen.',
        'Laute Stimme und Rütteln bringen das Herz wieder in Gang. So beginnt die Wiederbelebung.',
      ],
    },
    {
      id: 'k8', zeit: '12 Uhr', bild: 'bilder/rea/k8_puls.jpg',
      text: 'Christin fühlt den Puls am Hals von Frau Maler.',
      loesung: 'F',
      gruende: [
        'Sie muss die Atmung prüfen: sehen, hören, fühlen, höchstens 10 Sekunden. Puls fühlen ist unsicher.',
        'Sie hätte zuerst Fieber messen müssen. Am Fieber sieht man, ob das Herz noch schlägt.',
        'Sie hätte den Puls eine volle Minute lang zählen müssen. 10 Sekunden sind dafür viel zu kurz.',
      ],
    },
    {
      id: 'k9', zeit: '12 Uhr', bild: 'bilder/rea/k9_warten.jpg',
      text: 'Christin wartet, bis die Pflegekräfte kommen. Sie beginnt nicht mit der Herzdruckmassage.',
      loesung: 'F',
      gruende: [
        'Ohne Herzdruckmassage bekommt das Gehirn keinen Sauerstoff. Nach wenigen Minuten wird es geschädigt.',
        'Sie hätte zuerst den Blutdruck messen müssen. Ohne Messwert darf man nicht mit dem Drücken beginnen.',
        'Sie hätte Frau Maler zuerst im Bett aufsetzen müssen. Im Sitzen fließt das Blut besser zum Herzen.',
      ],
    },
    {
      id: 'k10', zeit: '12 Uhr', bild: 'bilder/rea/k10_chaos.jpg',
      text: 'Eine Pflegefachkraft ruft laut in den Raum: „Holt mal jemand den Koffer! Ruft doch einer an!“ Sie sagt keinen Namen.',
      frage: 'Hat die Pflegefachkraft richtig gehandelt?',
      loesung: 'F',
      gruende: [
        'Ohne Namen fühlt sich niemand angesprochen. Vielleicht macht es keiner – oder zwei machen dasselbe.',
        'Sie hätte leiser sprechen sollen. Laute Anweisungen machen im Notfall allen nur Angst und Stress.',
        'Im Notfall soll jede Person selbst entscheiden, was sie tut. Aufgaben verteilen kostet zu viel Zeit.',
      ],
    },
  ],
  // Merkkarte vor der ersten 12-Uhr-Karte (Inhalt wie der Merkkasten auf dem AB, Seite 2)
  info12: {
    titel: '12 Uhr: Frau Maler reagiert nicht',
    einleitung: 'Lesen Sie zuerst, was man in so einem Notfall tut. Danach sehen Sie, was Christin gemacht hat.',
    schritte: [
      ['1. Prüfen', 'Laut ansprechen und an den Schultern rütteln. Keine Reaktion? Dann ist die Person bewusstlos.'],
      ['2. Rufen', 'Sofort Hilfe holen – mit Namen und klarem Auftrag: „Lea, ruf 112 an und bring den AED und den Notfallkoffer!“'],
      ['3. Atmung prüfen', 'Kopf überstrecken. Sehen, hören, fühlen – höchstens 10 Sekunden. Schnappatmung ist keine normale Atmung!'],
      ['4. Drücken', 'Keine normale Atmung? Sofort mit der Herzdruckmassage beginnen: 30 × drücken, 2 × beatmen.'],
    ],
  },
  frageRichtigFalsch: 'Hat Christin richtig gehandelt?',
  frageGrundR: 'Warum ist das richtig?',
  frageGrundF: 'Warum ist das falsch? Was kann passieren?',
  // Abschluss: nur Stichworte – „Richtig wäre“ und „Weil“ schreiben die SuS selbst auf das AB
  fehlerStichworte: [
    'Auftrag an die Mitschülerin zu ungenau',
    'Puls gefühlt statt Atmung geprüft',
    'Gewartet statt gedrückt',
    'Pflegekraft: Aufgaben ohne Namen',
  ],
  abschluss: 'Übertragen Sie die 4 Fehler in die Tabelle auf Ihrem Arbeitsblatt. Schreiben Sie selbst dazu: Was wäre richtig? Warum?',
};

/* ---------------- AB 1: Takt-Trainer ---------------- */
export const TAKT = {
  minFrequenz: 100, maxFrequenz: 120, beamerTakt: 110,   // Schläge pro Minute
  druecken: 30, beatmen: 2, zyklen: 2, maxPauseMs: 10000,
  tempoPunkte: 60, gleichPunkte: 40, streuungVoll: 0.04, streuungNull: 0.14,   // Punkte: Tempo + Gleichmäßigkeit
  runde1: { titel: 'Runde 1: mit Takt', text: 'Hören Sie auf den Takt vom Beamer. Tippen Sie bei jedem Schlag auf den großen Knopf.' },
  runde2: { titel: 'Runde 2: ohne Takt', text: 'Jetzt gibt es keinen Takt. Halten Sie den Rhythmus allein.' },
  anleitung: 'Legen Sie das Handy flach auf den Tisch. Tippen Sie mit dem Zeigefinger – so, als ob Sie drücken. Zählen Sie leise mit. Nach 30-mal Drücken wird der Knopf blau: Halten Sie „Beatmen“ gedrückt, bis die Leiste voll ist – 2-mal. Das Ganze 2-mal.',
  haltenMs: 1000, ausatmenMs: 700,   // eine Beatmung ca. 1 Sekunde halten, dann ausatmen lassen
  bald: 25,                          // ab hier „Gleich beatmen!“
  // Medaillen nach Punkten (Tempo bis 60 + Gleichmäßigkeit bis 40, Abzug für zu lange Pausen)
  medaillen: [{ ab: 85, zeichen: '🥇' }, { ab: 70, zeichen: '🥈' }, { ab: 50, zeichen: '🥉' }],
};

/* ---------------- AB 1: Übung mit der Jacke (nur Beamer) ---------------- */
export const JACKE = {
  dauerMs: 120000,
  // Takt an in den ersten 30 s und den letzten 30 s
  taktAn: [[0, 30000], [90000, 120000]],
  texte: {
    an1: 'Drücken Sie im Takt! Zählen Sie laut mit: 1, 2, 3 … 30 – dann 2 × Beatmen andeuten.',
    aus: 'Jetzt ohne Takt! Zählen Sie im Chor weiter und halten Sie den Rhythmus.',
    an2: 'Der Takt ist wieder da: Sind Sie noch im Takt?',
    ende: 'Geschafft! Wie anstrengend war das? Wann sind Sie langsamer geworden?',
  },
};

/* ---------------- AB 3: Sauerstoff – „Für die Schnellen“ ---------------- */
// Suchbilder: Gefahren als Rechtecke in Prozent des Bildes (x1, y1, x2, y2). Fehltipp = 1 Herz.
export const O2 = {
  titel: 'Sauerstoff – Für die Schnellen',
  herzen: 3,
  suchbilder: [
    {
      id: 's1', titel: 'Suchbild 1: Im Krankenhaus', bild: 'bilder/rea/such1.jpg',
      text: 'Herr Horn bekommt Sauerstoff. Finden Sie die 6 Gefahren und tippen Sie darauf. Vorsicht: Ein Tipp auf etwas Harmloses kostet ein Herz. Tipp: Handy quer halten.',
      gefahren: [
        { id: 'kerzen', name: 'Brennende Kerzen', warum: 'Offenes Feuer: Sauerstoff lässt Feuer viel stärker brennen.', r: [8, 26, 24.5, 44] },
        { id: 'rauchen', name: 'Zigarette', warum: 'Rauchen ist bei Sauerstoffgabe verboten – Brandgefahr!', r: [83, 6, 97, 30] },
        { id: 'vaseline', name: 'Vaseline an der Nase', warum: 'Fett und Öl können mit Sauerstoff brennen. Nur fettfreie Nasenpflege!', r: [47, 17, 57, 48] },
        { id: 'flasche', name: 'Flasche nicht gesichert', warum: 'Sauerstoffflaschen müssen gegen Umfallen gesichert sein.', r: [0.5, 36, 14, 95] },
        { id: 'heizung', name: 'Heizlüfter neben der Flasche', warum: 'Keine Wärmequellen in der Nähe von Sauerstoff.', r: [14, 60, 27, 87] },
        { id: 'schlauch', name: 'Schlauch auf dem Boden', warum: 'Der Schlauch darf nicht auf dem Boden liegen: Stolperfalle!', r: [26, 77, 70, 99] },
      ],
    },
    {
      id: 's2', titel: 'Suchbild 2: Zu Hause', bild: 'bilder/rea/such2.jpg',
      text: 'Herr Horn ist wieder zu Hause. Er bekommt Sauerstoff aus einem Sauerstoffkonzentrator. Finden Sie die 6 Gefahren!',
      gefahren: [
        { id: 'kamin', name: 'Gerät direkt am Kamin', warum: 'Keine Wärmequellen und kein offenes Feuer in der Nähe von Sauerstoff.', r: [0.5, 33, 24.5, 84] },
        { id: 'kerzen2', name: 'Brennende Kerzen', warum: 'Offenes Feuer: Sauerstoff lässt Feuer viel stärker brennen.', r: [55, 47, 71, 66] },
        { id: 'rauchen2', name: 'Herr Horn raucht', warum: 'Rauchen ist bei Sauerstoffgabe verboten – auch zu Hause!', r: [34, 17, 42.5, 33], rs: [[42, 59, 49.5, 68]] },
        { id: 'schlauch2', name: 'Schlauch quer über den Boden', warum: 'Stolperfalle! Der Schlauch soll nicht quer durch den Raum liegen.', r: [74, 54.5, 93.5, 75], rs: [[63, 75, 82, 99.5]] },
        { id: 'gasherd', name: 'Gasherd mit offener Flamme', warum: 'Offenes Feuer in der Nähe von Sauerstoff ist gefährlich.', r: [68.5, 18, 79.5, 30] },
        { id: 'flasche2', name: 'Flasche nicht gesichert', warum: 'Auch zu Hause muss eine Sauerstoffflasche gegen Umfallen gesichert sein.', r: [79.5, 18, 89.5, 54.5] },
      ],
    },
  ],
  flow: {
    titel: 'Flowmeter: Den Zielbereich treffen',
    text: 'Stellen Sie den Sauerstoff so ein, wie die Ärztin es angeordnet hat. Warten Sie nach jeder Änderung, bis sich die Sättigung eingestellt hat.',
    faelle: [
      { id: 'f1', patient: 'Frau Yilmaz (68), Lungenentzündung', min: 1, max: 4, zielVon: 92, zielBis: 96, start: 0, basis: 89, plus: 2.5, loesung: 'einstellen',
        tipp: 'Zielbereich 92–96 %: z. B. 2 l/min.' },
      { id: 'f2', patient: 'Herr Horn (74), COPD', min: 1, max: 2, zielVon: 88, zielBis: 92, start: 0, basis: 85, plus: 3, loesung: 'einstellen',
        tipp: 'Bei COPD ist der Zielbereich niedriger: 88–92 %.' },
      { id: 'f3', patient: 'Frau Yilmaz – eine Stunde später', min: 1, max: 4, zielVon: 92, zielBis: 96, start: 4, basis: 89, plus: 2.5, loesung: 'einstellen',
        tipp: 'Die Sättigung ist zu hoch. Weniger Sauerstoff – aber nicht unter 1 l/min.' },
      { id: 'f4', patient: 'Herr Horn – am Abend', min: 1, max: 2, zielVon: 88, zielBis: 92, start: 2, basis: 80, plus: 3, loesung: 'arzt',
        tipp: 'Mehr als 2 l/min ist nicht angeordnet. Wenn der Zielbereich nicht erreicht wird: Ärztin informieren!' },
    ],
  },
};
