/* KB III · Reanimation (AB 1–3) – alle Texte für Handy und Beamer.
 * Quellen: Pflegias Bd. 2, Kap. 1.2 (S. 802–815); GRC „Reanimation 2025 – Leitlinien kompakt“;
 * Leitfall „Reanimation – und nicht nur ich war hilflos“ (Frau Maler), Text dort unverändert.
 * Kennungen (k1 … k10, Knopf-Kennungen) nicht ändern – Beamer und Worker zählen damit. */

/* ---------------- AB 1: „Christins Tag“ ---------------- */
// loesung: 'R' = richtig, 'F' = falsch. gruende[0] ist immer der richtige Grund (das Handy mischt).
export const TAG = {
  titel: 'Christins Tag',
  einleitung: 'Sie sehen 10 Momente aus Christins Tag mit Frau Maler. Entscheiden Sie: Hat Christin richtig oder falsch gehandelt? Danach wählen Sie den Grund.',
  herzen: 3,
  karten: [
    {
      id: 'k1', zeit: 'Morgens', bild: 'bilder/rea/k1_wade.jpg',
      text: 'Beim Anziehen sieht Christin: Die rechte Wade von Frau Maler ist dick und rot. Frau Maler hat Schmerzen. Christin sagt es niemandem.',
      loesung: 'F',
      gruende: [
        'Eine dicke, schmerzende Wade kann eine Thrombose sein. Das Blutgerinnsel kann in die Lunge wandern (Lungenembolie).',
        'Eine dicke Wade ist nach einer Hüft-OP normal. Man muss nichts tun.',
        'Christin hätte die Wade kräftig massieren sollen.',
      ],
    },
    {
      id: 'k2', zeit: 'Frühstück', bild: 'bilder/rea/k2_husten.jpg',
      text: 'Frau Maler verschluckt sich beim Frühstück und hustet kräftig. Christin bleibt bei ihr und sagt: „Husten Sie weiter!“',
      loesung: 'R',
      gruende: [
        'Kräftiges Husten ist die beste Hilfe. So kann Frau Maler das Essen selbst loswerden.',
        'Schläge auf den Rücken sind bei alten Menschen verboten.',
        'Beim Verschlucken ruft man immer erst nach 10 Minuten Hilfe.',
      ],
    },
    {
      id: 'k3', zeit: 'Vormittag', bild: 'bilder/rea/k3_tuer.jpg',
      text: 'Christin schaut am Vormittag 3- bis 4-mal bei Frau Maler ins Zimmer.',
      loesung: 'R',
      gruende: [
        'Frau Maler ist neu und frisch operiert. Wer oft nachsieht, bemerkt Veränderungen früh.',
        'Jede Bewohnerin muss genau alle 10 Minuten besucht werden.',
        'Dann muss Frau Maler nie mehr selbst klingeln.',
      ],
    },
    {
      id: 'k4', zeit: '11 Uhr', bild: 'bilder/rea/k4_atemnot.jpg',
      text: 'Frau Maler hat Atemnot. Sie ist blass und hat kalten Schweiß. Puls 118, Blutdruck 105/70. Christin denkt: „Sie ist nur aufgeregt.“ Sie meldet es nicht.',
      loesung: 'F',
      gruende: [
        'Das sind Warnzeichen für einen Notfall, z. B. eine Lungenembolie oder einen Schock. Christin muss sofort die Pflegefachkraft holen.',
        'Ein Puls von 118 ist bei alten Menschen normal.',
        'Christin hätte nur die Beine hochlegen müssen. Mehr ist nicht nötig.',
      ],
    },
    {
      id: 'k5', zeit: '12 Uhr', bild: 'bilder/rea/k5_rufen.jpg',
      text: 'Frau Maler reagiert nicht. Christin bleibt bei ihr und schickt ihre Mitschülerin los, um Hilfe zu holen.',
      loesung: 'R',
      gruende: [
        'Bei der Bewohnerin bleiben und sofort Hilfe holen lassen ist richtig. So geht keine Zeit verloren.',
        'Eine Auszubildende darf allein gar nichts tun.',
        'Die Mitschülerin kann schneller laufen als Christin.',
      ],
    },
    {
      id: 'k6', zeit: '12 Uhr', bild: 'bilder/rea/k6_flur.jpg',
      text: 'Christin ruft der Mitschülerin nur zu: „Hol eine Examinierte!“',
      loesung: 'F',
      gruende: [
        'Der Auftrag ist zu ungenau. Es fehlt: „Ruf 112 an und bring den AED und den Notfallkoffer!“ So geht Zeit verloren.',
        'Eine Auszubildende darf keine Pflegefachkraft holen.',
        'Christin hätte selbst losrennen und Frau Maler allein lassen sollen.',
      ],
    },
    {
      id: 'k7', zeit: '12 Uhr', bild: 'bilder/rea/k7_ansprechen.jpg',
      text: 'Christin spricht Frau Maler laut an und fasst sie an den Schultern.',
      loesung: 'R',
      gruende: [
        'So prüft sie das Bewusstsein. Das ist der erste Schritt: Prüfen.',
        'Eine laute Stimme bringt das Herz wieder in Gang.',
        'So prüft sie die Atmung.',
      ],
    },
    {
      id: 'k8', zeit: '12 Uhr', bild: 'bilder/rea/k8_puls.jpg',
      text: 'Christin fühlt den Puls am Hals von Frau Maler.',
      loesung: 'F',
      gruende: [
        'Sie muss die Atmung prüfen: Kopf überstrecken, sehen – hören – fühlen, höchstens 10 Sekunden. Den Puls zu fühlen ist unsicher und kostet Zeit.',
        'Den Puls darf nur eine Ärztin oder ein Arzt fühlen.',
        'Sie hätte den Puls am Handgelenk fühlen müssen.',
      ],
    },
    {
      id: 'k9', zeit: '12 Uhr', bild: 'bilder/rea/k9_warten.jpg',
      text: 'Christin wartet, bis die Pflegekräfte kommen. Sie beginnt nicht mit der Herzdruckmassage.',
      loesung: 'F',
      gruende: [
        'Ohne Herzdruckmassage bekommt das Gehirn keinen Sauerstoff. Schon nach wenigen Minuten wird es geschädigt. Jede Minute zählt.',
        'Auszubildende dürfen keine Herzdruckmassage machen.',
        'Man soll erst 5 Minuten warten, ob die Atmung von allein wiederkommt.',
      ],
    },
    {
      id: 'k10', zeit: '12 Uhr', bild: 'bilder/rea/k10_chaos.jpg',
      text: 'Eine Pflegefachkraft ruft laut in den Raum: „Holt mal jemand den Koffer! Ruft doch einer an!“ Sie sagt keinen Namen.',
      loesung: 'F',
      gruende: [
        'Ohne Namen fühlt sich niemand angesprochen. Vielleicht macht es keiner – oder zwei machen dasselbe.',
        'Im Notfall darf man keine Aufgaben verteilen.',
        'Sie hätte leiser sprechen sollen, damit niemand Angst bekommt.',
      ],
    },
  ],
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
  runde1: { titel: 'Runde 1: mit Takt', text: 'Hören Sie auf den Takt vom Beamer. Tippen Sie bei jedem Schlag auf den großen Knopf.' },
  runde2: { titel: 'Runde 2: ohne Takt', text: 'Jetzt gibt es keinen Takt. Halten Sie den Rhythmus allein.' },
  anleitung: 'Legen Sie das Handy flach auf den Tisch. Tippen Sie mit dem Zeigefinger – so, als ob Sie drücken. Nach 30-mal Drücken tippen Sie 2-mal „Beatmen“. Das Ganze 2-mal.',
  // Medaillen nach Qualität (Anteil der Drücke im Bereich 100–120 pro Minute, Abzug für zu lange Pausen)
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
      text: 'Herr Kraus bekommt Sauerstoff. Finden Sie die 6 Gefahren und tippen Sie darauf. Vorsicht: Ein Tipp auf etwas Harmloses kostet ein Herz. Tipp: Handy quer halten.',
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
      text: 'Herr Kraus ist wieder zu Hause. Er bekommt Sauerstoff aus einem Sauerstoffkonzentrator. Finden Sie die 6 Gefahren!',
      gefahren: [
        { id: 'kamin', name: 'Gerät direkt am Kamin', warum: 'Keine Wärmequellen und kein offenes Feuer in der Nähe von Sauerstoff.', r: [0.5, 33, 24.5, 84] },
        { id: 'kerzen2', name: 'Brennende Kerzen', warum: 'Offenes Feuer: Sauerstoff lässt Feuer viel stärker brennen.', r: [55, 47, 71, 66] },
        { id: 'rauchen2', name: 'Herr Kraus raucht', warum: 'Rauchen ist bei Sauerstoffgabe verboten – auch zu Hause!', r: [34, 17, 42.5, 33], rs: [[42, 59, 49.5, 68]] },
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
      { id: 'f2', patient: 'Herr Kraus (74), COPD', min: 1, max: 2, zielVon: 88, zielBis: 92, start: 0, basis: 85, plus: 3, loesung: 'einstellen',
        tipp: 'Bei COPD ist der Zielbereich niedriger: 88–92 %.' },
      { id: 'f3', patient: 'Frau Yilmaz – eine Stunde später', min: 1, max: 4, zielVon: 92, zielBis: 96, start: 4, basis: 89, plus: 2.5, loesung: 'einstellen',
        tipp: 'Die Sättigung ist zu hoch. Weniger Sauerstoff – aber nicht unter 1 l/min.' },
      { id: 'f4', patient: 'Herr Kraus – am Abend', min: 1, max: 2, zielVon: 88, zielBis: 92, start: 2, basis: 80, plus: 3, loesung: 'arzt',
        tipp: 'Mehr als 2 l/min ist nicht angeordnet. Wenn der Zielbereich nicht erreicht wird: Ärztin informieren!' },
    ],
  },
};
