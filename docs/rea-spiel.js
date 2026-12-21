/* KB III · Reanimation – Spiellogik für Handy, Beamer, Testseite und Worker (ein gemeinsamer Stand).
 *
 * Alles hier ist „rein“: Funktionen bekommen den Stand (ein JSON-Objekt) und die Uhrzeit und ändern den Stand.
 * Der Cloudflare-Worker benutzt genau diese Datei (worker/src/rea.js importiert sie), die Testseite auch.
 *
 * Teile der Stunde (phase): start · tag (Christins Tag) · takt1 · takt2 · taktergebnis · jacke
 *                          · rt (Rea-Team, Runden 1–3) · rtergebnis · o2 (AB 3, „Für die Schnellen“)
 */

export const VERSION = 1;
export const MAX_PERSONEN = 60;

/* Feste Klassenräume statt Raumcode: Die SuS wählen ihre Klasse, die Lehrkraft öffnet die Beamer-Seite der Klasse.
 * Der Raum entsteht von selbst und wird gelöscht, wenn er 4 Stunden nicht benutzt wurde.
 * Lehrkraft-Funktionen ohne Kennwort (Svens Wunsch) – der Schlüssel steht deshalb offen hier. */
export const KLASSEN = [{ raum: 'k1', name: '3BFP2/1' }, { raum: 'k2', name: '3BFP2/2' }];
export const KLASSEN_SCHLUESSEL = 'KlassenraumOhneKennwortKB3Rea2026';
export const KLASSEN_DAUER_MS = 4 * 3600000;
export function klasseName(raum) { const k = KLASSEN.find((x) => x.raum === raum); return k ? k.name : ''; }

/* ===================== Rea-Team: Knöpfe und Runden ===================== */

// Rollen: L = Teamleitung, D = Drücken, N = Notruf, A = AED/Koffer, H = Helfer (nur bei 5 Personen).
// Bei 3 Personen übernimmt eine Person N und A (Rolle „NA“).
export const ROLLEN = {
  L: { name: 'Teamleitung', emoji: '🧭', kurz: 'Sie leiten das Team: Sie sagen laut an, was zu tun ist. Sie gehören selbst zum Rettungsteam – manche Aufgaben machen Sie selbst.' },
  D: { name: 'Drücken', emoji: '🫀', kurz: 'Sie sind für die Herzdruckmassage zuständig: im Takt drücken und laut mitzählen.' },
  N: { name: 'Notruf', emoji: '📞', kurz: 'Sie rufen 112 an und holen den Rettungsdienst.' },
  A: { name: 'AED und Koffer', emoji: '⚡', kurz: 'Sie holen AED und Notfallkoffer und bedienen den AED.' },
  NA: { name: 'Notruf, AED und Koffer', emoji: '📞⚡', kurz: 'Sie rufen 112 an, holen AED und Notfallkoffer und bedienen den AED.' },
  H: { name: 'Helfer', emoji: '🤝', kurz: 'Sie helfen dort, wo die Teamleitung Sie braucht.' },
};

// Alle Knöpfe. falsch: true = gehört nicht in die Reanimation (kostet Punkte).
export const KNOEPFE = {
  ansprechen: { text: 'Ansprechen und an den Schultern rütteln' },
  atmung: { text: 'Atmung prüfen (höchstens 10 Sekunden)' },
  beatmen: { text: '2 × beatmen mit Beutel und Maske' },
  notruf: { text: '112 anrufen' },
  einweisen: { text: 'Rettungsdienst an der Tür abholen' },
  uebernehmen: { text: 'Herzdruckmassage übernehmen (Wechsel)' },
  betreuen: { text: 'Angehörige betreuen' },
  aed_holen: { text: 'AED und Notfallkoffer holen' },
  aed_kleben: { text: 'AED einschalten, Elektroden aufkleben' },
  wegtreten: { text: '„Alle weg vom Patienten!“ rufen' },
  schock: { text: 'Schock-Taste drücken' },
  doku: { text: 'Pflegedokumentation holen' },
  boden: { text: 'Flach auf den Boden legen (harte Unterlage)' },
  platz: { text: 'Tisch und Stühle wegschieben' },
  ziehen: { text: 'Aus dem engen Bad auf den Flur ziehen' },
  hdm_start: { text: 'Herzdruckmassage beginnen (30 ×)' },
  weiterdruecken: { text: 'Sofort weiterdrücken' },
  begleiten: { text: 'Andere Bewohner aus dem Raum begleiten' },
  // falsche Knöpfe
  puls_hand: { text: 'Puls am Handgelenk fühlen (30 Sekunden)', falsch: true },
  oberkoerper: { text: 'Oberkörper hoch lagern', falsch: true },
  bz: { text: 'Blutzucker messen', falsch: true },
  beine_hoch: { text: 'Beine hoch lagern', falsch: true },
  seitenlage: { text: 'In die stabile Seitenlage bringen', falsch: true },
  angehoerige: { text: 'Angehörige anrufen', falsch: true },
  hausarzt: { text: 'Hausarzt anrufen', falsch: true },
  wasser: { text: 'Ein Glas Wasser holen', falsch: true },
  rr: { text: 'Blutdruck messen', falsch: true },
  fenster: { text: 'Fenster öffnen', falsch: true },
};

const ROLLEN_KNOEPFE = {
  L: ['ansprechen', 'atmung', 'beatmen', 'wegtreten', 'puls_hand', 'oberkoerper', 'bz'],
  D: ['boden', 'platz', 'ziehen', 'hdm_start', 'weiterdruecken', 'uebernehmen', 'einweisen', 'betreuen', 'beine_hoch', 'seitenlage'],
  N: ['notruf', 'einweisen', 'uebernehmen', 'betreuen', 'angehoerige', 'hausarzt', 'wasser'],
  A: ['aed_holen', 'aed_kleben', 'schock', 'doku', 'uebernehmen', 'betreuen', 'rr', 'fenster'],
  NA: ['notruf', 'einweisen', 'uebernehmen', 'betreuen', 'aed_holen', 'aed_kleben', 'schock', 'doku', 'angehoerige', 'rr', 'fenster'],
  H: ['uebernehmen', 'betreuen', 'begleiten', 'wasser', 'beine_hoch', 'fenster'],
};

/* Mini-Aufgaben am Handy (nach dem richtigen Knopf):
 *   notruf     – 112 tippen und mit der Leitstelle sprechen (5 W nach Pflegias Bd. 2, S. 822). Das Team macht parallel weiter.
 *   aed_kleben – Elektroden an die richtigen Stellen kleben (anterior-apikal, Pflegias Bd. 2, S. 814). Das Team wartet.
 * Herzdruckmassage: Wer drückt, tippt auf dem Handy wirklich im Takt (100–120 pro Minute) und zählt laut mit. */
export const MINI = { notruf: { art: 'notruf', block: false }, aed_kleben: { art: 'aed', block: true } };

// Punkte: Jede erledigte Aufgabe +10, schnell umgesetzt (ab Ansage bis zum richtigen Knopf) bis +30.
export const PUNKTE = {
  aufgabe: 10, tempoMax: 30, tempoVoll: 3000, tempoNull: 15000, falsch: -20, miniFehler: -10,
  pauseProS: -2, beruehrt: -20, taktMax: 50, geschafft: 50,
};
// Steigerung über die 3 Runden
//   Runde 1 „Einstieg“: Jede Person sieht nur ihren nächsten Knopf. Keine falschen Knöpfe, keine Wendungen, Notruf ohne Parallel-Arbeit.
//   Runde 2 „Fortgeschritten“: Alle eigenen Knöpfe der Runde + 2 falsche. Neu: Angehörige kommen; Notruf läuft parallel.
//   Runde 3 „Profi“: Alle Knöpfe der Rolle, viele falsche. Neu: Wechsel beim Drücken.
const PROBE_HILFE_MS_ZAHL = 6000;
export const STUFEN = {
  0: { name: 'Proberunde', nurNaechster: true, falsche: 0, angehoerige: false, wechsel: false, notrufParallel: false, notrufKurz: true, probe: true, selbstMs: PROBE_HILFE_MS_ZAHL,
    text: 'Zum Üben (zählt nicht für die Rangliste): Jede Person hat genau eine Aufgabe. Das Handy hilft Ihnen Schritt für Schritt. Falsch tippen kostet aber schon Punkte!' },
  1: { name: 'Einstieg', nurNaechster: true, falsche: 0, angehoerige: false, wechsel: false, notrufParallel: false,
    text: 'Zum Reinkommen: Sie sehen immer nur Ihren nächsten Knopf. Hören Sie gut zu, wann er dran ist.' },
  2: { name: 'Fortgeschritten', falsche: 3, anzeige: 3, minFalsch: 1, angehoerige: true, wechsel: false, notrufParallel: true,
    text: 'Jetzt sehen Sie 3 Knöpfe: Ihre nächsten Aufgaben – und falsche. Neu: Angehörige kommen dazu.' },
  3: { name: 'Profi', alle: true, anzeige: 6, minFalsch: 2, angehoerige: true, wechsel: true, notrufParallel: true,
    text: 'Jetzt sehen Sie 6 Knöpfe, mehrere davon falsch. Neu: Wechsel beim Drücken – wer drückt, wird müde.' },
};
export const SELBST_HINWEIS_MS = 15000;  // Teamleitung: Hinweis „Das ist Ihre eigene Aufgabe“
export const WECHSEL_MS = 40000;        // Wechsel bei der Herzdruckmassage (im Spiel nach 40 s Drücken, in echt alle 2 Minuten)
export const BEATMEN_PAUSE_MS = 6000;   // so lange darf die Herzdruckmassage für 2 Beatmungen pausieren

// Notruf-Gespräch: je Frage die richtige Antwort zuerst, dann zwei falsche (das Handy mischt).
function notrufGespraech(o) {
  return [
    { frage: '„Notruf 112, Feuerwehr und Rettungsdienst. Wo genau ist der Notfall?“', antworten: o.wo },
    { frage: '„Was ist passiert?“', antworten: o.was },
    { frage: '„Wie viele Personen sind betroffen?“', antworten: o.wieviele },
    { frage: '„Welche Verletzungen sehen Sie?“', antworten: o.verletzungen || ['Keine sichtbaren Verletzungen. Mein Team hilft schon.', 'Starke Blutung am Kopf. Wir legen einen Verband an.', 'Das weiß ich nicht. Das soll der Notarzt ansehen.'] },
    // Letzte Frage: Alle Antworten sind wörtliche Rede. Richtig ist, nicht selbst aufzulegen (Warten auf Rückfragen).
    { frage: '„' + o.unterwegs + '“', antworten: ['Gut, ich bleibe dran und warte, ob Sie noch Fragen haben.', o.auflegen1, o.auflegen2],
      falsch: '„Nein! Bitte bleiben Sie …“ 📵 Die Verbindung ist unterbrochen. Die Leitstelle ruft zurück: „Bitte legen Sie nicht auf, bevor ich das Gespräch beende!“',
      danach: '„Gut. Stellen Sie Ihr Handy auf Freisprechen und helfen Sie Ihrem Team.“' },
  ];
}

// Schritte: rolle = wer drückt den Knopf (P = wer gerade drückt). nurMitH = Schritt fällt ohne Helfer weg,
// nurMitA = Schritt fällt weg, wenn niemand nur für den AED zuständig ist (3er-Team in der Proberunde: sonst hätte eine Person zwei Aufgaben).
// vorher = neue Lage, die alle sehen, sobald der Schritt dran ist. beginn = Meldung, wenn eine Mini-Aufgabe beginnt.
// info = was danach passiert ist. aed = Anzeige des AED.
export const RUNDEN = [
  {
    nr: 1, ort: 'Zimmer von Frau Maler', person: 'Frau Maler', bild: 'bilder/rea/r1_zimmer.jpg',
    lage: 'Mittag im Pflegeheim Sonnenhalde. Frau Maler (71) liegt im Bett und reagiert nicht. Ihr Team ist im Zimmer.',
    schluss: 'Der Notarzt übernimmt. Jetzt kommt die Übergabe – auf Ihrem Arbeitsblatt.',
    angehoerige: { vorher: 'Wendung: Die Tochter von Frau Maler kommt ins Zimmer. Sie weint und ruft: „Mama!“', info: '{X} bleibt bei der Tochter, erklärt ihr ruhig, was passiert, und betreut sie.' },
    notrufFertig: '{X}: Der Notruf ist abgesetzt. Rettungsdienst und Notarzt sind unterwegs.',
    // Runde 1 ist sehr einfach: Die falschen Antworten passen zu einem ganz anderen Notfall oder gar nicht zu einem Notruf.
    notruf: notrufGespraech({
      wo: ['Pflegeheim Sonnenhalde, Wohnbereich 2, Zimmer von Frau Maler.', 'Im Fußballstadion, Block C, ganz oben auf der Tribüne.', 'Am Badesee, direkt neben dem Eiscafé.'],
      was: ['Eine Bewohnerin ist bewusstlos und reagiert nicht.', 'Mein Fahrrad ist weg. Ich glaube, es wurde gestohlen.', 'Mein Hund ist weggelaufen und kommt nicht zurück.'],
      wieviele: ['Eine Person ist betroffen: Frau Maler, 71 Jahre.', 'Ein ganzer Schulbus mit 40 Kindern.', 'Niemand. Ich wollte nur fragen, wie spät es ist.'],
      verletzungen: ['Keine sichtbaren Verletzungen. Mein Team hilft schon.', 'Mein Auto hat einen platten Reifen.', 'Mein Handy-Display ist kaputt.'],
      unterwegs: 'Rettungsdienst und Notarzt sind unterwegs.', auflegen1: 'Alles klar, vielen Dank, bis später. Ich lege dann jetzt auf.', auflegen2: 'Tschüss! Ich lege jetzt auf und mache erst mal eine Pause.',
    }),
    schritte: [
      { rolle: 'L', knopf: 'ansprechen', info: 'Frau Maler reagiert nicht.' },
      { rolle: 'N', knopf: 'notruf', info: '{N} wählt 112 und spricht mit der Leitstelle.' },
      { rolle: 'A', knopf: 'aed_holen', info: '{A} holt AED und Notfallkoffer.' },
      { rolle: 'L', knopf: 'atmung', info: 'Keine normale Atmung – nur Schnappatmung. Das ist ein Kreislaufstillstand!' },
      { rolle: 'D', knopf: 'boden', info: 'Frau Maler liegt flach auf dem Boden – auf einer harten Unterlage.' },
      { rolle: 'D', knopf: 'hdm_start', info: '{D} drückt: 100–120 pro Minute, 5–6 cm tief – und zählt laut mit.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske. Dann drückt {P} sofort weiter.' },
      { rolle: 'A', knopf: 'aed_kleben', beginn: '{A} schaltet den AED ein und klebt die Elektroden auf. {P} drückt weiter.', info: 'Die Elektroden kleben richtig. Der AED analysiert den Herzrhythmus.', aed: 'Analyse läuft. Patientin nicht berühren!' },
      { rolle: 'L', knopf: 'wegtreten', info: 'Niemand berührt Frau Maler.', aed: 'Kein Schock empfohlen. Beginnen Sie sofort mit der Herzdruckmassage.' },
      { rolle: 'P', knopf: 'weiterdruecken', info: '{P} drückt sofort weiter.' },
      { rolle: 'A', knopf: 'doku', info: '{A} holt die Pflegedokumentation für den Notarzt.' },
      { rolle: 'N', knopf: 'einweisen', info: '{N} holt den Notarzt an der Tür ab und bringt ihn ins Zimmer.' },
    ],
  },
  {
    nr: 2, ort: 'Speisesaal', person: 'Herr Brenner', bild: 'bilder/rea/r2_speisesaal.jpg',
    lage: 'Mittagessen im Speisesaal. Herr Brenner (84) sackt vom Stuhl und liegt auf dem Boden. Andere Bewohnerinnen und Bewohner schauen erschrocken.',
    schluss: 'Der Rettungsdienst übernimmt Herrn Brenner.',
    angehoerige: { vorher: 'Wendung: Die Ehefrau von Herrn Brenner ist zu Besuch. Sie steht neben ihm und weint laut.', info: '{X} kümmert sich um Frau Brenner und erklärt ihr ruhig, was passiert.' },
    notrufFertig: '{X}: Der Notruf ist abgesetzt. Der Rettungsdienst ist unterwegs.',
    // Runde 2 ist die Zwischenstufe: Die falschen Antworten passen zum Pflegeheim, widersprechen aber klar dem Fall
    // (Herr Brenner liegt im Speisesaal auf dem Boden und reagiert nicht).
    notruf: notrufGespraech({
      wo: ['Pflegeheim Sonnenhalde, im Speisesaal im Erdgeschoss.', 'Pflegeheim Sonnenhalde, im Garten hinter dem Haus.', 'Pflegeheim Sonnenhalde, im Bad von Herrn Brenner.'],
      was: ['Ein Bewohner ist bewusstlos und reagiert nicht.', 'Ein Bewohner hat sich verschluckt und hustet kräftig.', 'Ein Bewohner hat Bauchweh und möchte sich hinlegen.'],
      wieviele: ['Eine Person ist betroffen: Herr Brenner, 84 Jahre.', 'Drei Bewohner sind gleichzeitig vom Stuhl gefallen.', 'Alle Bewohner im Speisesaal sind plötzlich krank.'],
      verletzungen: ['Keine sichtbaren Verletzungen. Mein Team hilft schon.', 'Er hat sich das Knie gestoßen und sitzt wieder am Tisch.', 'Er hat sich den Finger geklemmt und schimpft laut.'],
      unterwegs: 'Der Rettungsdienst ist unterwegs.', auflegen1: 'Alles klar, vielen Dank, bis später. Ich lege dann jetzt auf.', auflegen2: 'Danke! Dann lege ich jetzt auf und rufe noch seine Ehefrau an.',
    }),
    schritte: [
      { rolle: 'L', knopf: 'ansprechen', info: 'Herr Brenner reagiert nicht.' },
      { rolle: 'N', knopf: 'notruf', info: '{N} wählt 112 und spricht mit der Leitstelle.' },
      { rolle: 'A', knopf: 'aed_holen', info: '{A} holt AED und Notfallkoffer.' },
      { rolle: 'L', knopf: 'atmung', info: 'Herr Brenner atmet nicht normal. Kreislaufstillstand!' },
      { rolle: 'D', knopf: 'platz', info: 'Tisch und Stühle sind weg. Jetzt ist Platz zum Arbeiten.' },
      { rolle: 'H', knopf: 'begleiten', nurMitH: true, info: '{H} begleitet die anderen Bewohnerinnen und Bewohner aus dem Raum.' },
      { rolle: 'D', knopf: 'hdm_start', info: '{D} drückt: 100–120 pro Minute, 5–6 cm tief – und zählt laut mit.' },
      { rolle: 'A', knopf: 'aed_kleben', beginn: '{A} schaltet den AED ein und klebt die Elektroden auf. {P} drückt weiter.', info: 'Die Elektroden kleben richtig. Der AED analysiert den Herzrhythmus.', aed: 'Analyse läuft. Patient nicht berühren!' },
      { rolle: 'L', knopf: 'wegtreten', info: 'Niemand berührt Herrn Brenner.', aed: 'Schock empfohlen. Niemand berührt den Patienten! Drücken Sie die Schock-Taste.' },
      { rolle: 'A', knopf: 'schock', info: 'Der Schock ist abgegeben.', aed: 'Schock abgegeben. Beginnen Sie sofort mit der Herzdruckmassage.' },
      { rolle: 'P', knopf: 'weiterdruecken', info: '{P} drückt sofort weiter.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske. Dann drückt {P} sofort weiter.' },
      { rolle: 'N', knopf: 'einweisen', info: '{N} holt den Rettungsdienst an der Tür ab.' },
    ],
  },
  {
    nr: 3, ort: 'Bad von Frau Lutz', person: 'Frau Lutz', bild: 'bilder/rea/r3_bad.jpg',
    lage: 'Frau Lutz (79) liegt im kleinen Bad auf dem Boden. Es ist sehr eng.',
    schluss: 'Der Rettungsdienst übernimmt Frau Lutz.',
    angehoerige: { vorher: 'Wendung: Der Sohn von Frau Lutz kommt in den Flur. Er ist aufgeregt und fragt: „Was ist mit Mama?“', info: '{X} betreut den Sohn und erklärt ihm ruhig, was passiert.' },
    notrufFertig: '{X}: Der Notruf ist abgesetzt. Der Rettungsdienst ist unterwegs.',
    notruf: notrufGespraech({
      wo: ['Pflegeheim Sonnenhalde, Wohnbereich 1, im Bad von Frau Lutz.', 'Bei uns im Heim, im Bad! Bitte kommen Sie ganz schnell!', 'Frau Lutz, 79 Jahre alt, sie wohnt hier bei uns im Heim.'],
      was: ['Eine Bewohnerin ist bewusstlos und reagiert nicht.', 'Eine Bewohnerin ist im Bad gestürzt. Mehr wissen wir nicht.', 'Eine Bewohnerin hat Fieber und ist heute sehr müde.'],
      wieviele: ['Eine Person ist betroffen: Frau Lutz, 79 Jahre.', 'Das kann ich nicht sagen, hier ist es sehr hektisch.', 'Zwei Personen: Frau Lutz und eine Pflegekraft.'],
      unterwegs: 'Der Rettungsdienst ist unterwegs.', auflegen1: 'Alles klar, vielen Dank, bis später. Ich lege dann jetzt auf.', auflegen2: 'Danke! Dann lege ich jetzt auf und rufe noch ihren Sohn an.',
    }),
    schritte: [
      { rolle: 'L', knopf: 'ansprechen', info: 'Frau Lutz reagiert nicht.' },
      { rolle: 'N', knopf: 'notruf', info: '{N} wählt 112 und spricht mit der Leitstelle.' },
      { rolle: 'A', knopf: 'aed_holen', info: '{A} holt AED und Notfallkoffer.' },
      { rolle: 'L', knopf: 'atmung', info: 'Frau Lutz atmet nicht normal. Kreislaufstillstand!' },
      { rolle: 'D', knopf: 'ziehen', info: 'Frau Lutz liegt jetzt auf dem Flur. Dort ist Platz für alle.' },
      { rolle: 'D', knopf: 'hdm_start', info: '{D} drückt: 100–120 pro Minute, 5–6 cm tief – und zählt laut mit.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske. Dann drückt {P} sofort weiter.' },
      { rolle: 'A', knopf: 'aed_kleben', beginn: '{A} schaltet den AED ein und klebt die Elektroden auf. {P} drückt weiter.', info: 'Die Elektroden kleben richtig. Der AED analysiert den Herzrhythmus.', aed: 'Analyse läuft. Patientin nicht berühren!' },
      { rolle: 'L', knopf: 'wegtreten', info: 'Niemand berührt Frau Lutz.', aed: 'Schock empfohlen. Niemand berührt die Patientin! Drücken Sie die Schock-Taste.' },
      { rolle: 'A', knopf: 'schock', info: 'Der Schock ist abgegeben.', aed: 'Schock abgegeben. Beginnen Sie sofort mit der Herzdruckmassage.' },
      { rolle: 'P', knopf: 'weiterdruecken', info: '{P} drückt sofort weiter.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske. Dann drückt {P} sofort weiter.' },
      { rolle: 'N', knopf: 'einweisen', info: '{N} holt den Rettungsdienst an der Tür ab.' },
    ],
  },
];

// Proberunde (vor Runde 1, zählt nicht für die Rangliste): Jede Person hat genau eine Aufgabe, die Handys helfen Schritt für Schritt.
export const PROBE = {
  nr: 0, ort: 'Proberunde im Aufenthaltsraum', person: 'Herr Albers', bild: null, probe: true,
  lage: 'Proberunde zum Üben: Herr Albers (80) sitzt im Aufenthaltsraum im Sessel und reagiert nicht. Jede Person hat genau eine Aufgabe.',
  schluss: 'Gut gemacht! So funktioniert jede Runde. Gleich beginnt Runde 1.',
  notrufFertig: '{X} hat 112 angerufen. Der Rettungsdienst kommt.',
  schritte: [
    { rolle: 'L', knopf: 'ansprechen', info: 'Herr Albers reagiert nicht.' },
    { rolle: 'N', knopf: 'notruf', info: '{N} ruft 112 an.' },
    { rolle: 'A', knopf: 'aed_holen', nurMitA: true, info: '{A} holt AED und Notfallkoffer.' },
    { rolle: 'H', knopf: 'begleiten', nurMitH: true, info: '{H} begleitet die anderen Bewohnerinnen und Bewohner aus dem Raum.' },
    { rolle: 'D', knopf: 'hdm_start', beginn: '{D} beginnt mit der Herzdruckmassage: 10-mal im Takt drücken!', info: '{D} hat 10-mal im Takt gedrückt. Die Proberunde ist geschafft!' },
  ],
};
export const PROBE_HILFE_MS = 6000;       // Proberunde: nach so vielen Sekunden zeigt das Handy, wer gemeint ist
export function rundeDaten(nr) { return nr === 0 ? PROBE : RUNDEN[nr - 1]; }

export const WECHSEL_TEXT = { vorher: 'Wendung: {P} drückt schon lange und wird müde. Die Herzdruckmassage muss gewechselt werden – ohne Pause! (Im Spiel geht das schneller – in echt wird alle 2 Minuten gewechselt.)', info: '{X} übernimmt die Herzdruckmassage ohne Pause. {Q} ruht sich kurz aus.' };

export const FREIGABE_MS = 15000;    // so lange sind die Knöpfe nach „Verstanden“ offen
// Failsafe: Hängt ein Team so lange an derselben Stelle, erledigt ein unsichtbarer Helfer den Schritt (ohne Punkte, ohne Hinweis).
export const RETTUNG_MS = 30000;
export const RETTUNG_NOTRUF_MS = 90000;   // das Notruf-Gespräch (5 Fragen) darf länger dauern
export const TIPP_NACH_MS = 15000;   // Tipp für die Teamleitung

/* ===================== Hilfen ===================== */

export function neuerStand() {
  return { v: VERSION, phase: 'start', phasenNr: 0, personen: {}, entfernt: {}, weiter: {}, rt: null, takt: { an: false }, jacke: null };
}

function zufall(n) { return Math.floor(Math.random() * n); }
export function mischen(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = zufall(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const PHASEN = ['start', 'tag', 'takt1', 'takt2', 'taktergebnis', 'jacke', 'rt', 'rtergebnis', 'o2'];

/* ===================== Personen ===================== */

/* Doppelte Anmeldung verhindern (Test 3BFP2/2, 21.12.2026: „Angel“ in Chrome, später „Angel K.“ im Browser einer
 * Scanner-App – zwei Einträge, zwei Teams). Ähnlich heißt: gleicher Vorname, wobei höchstens einer der beiden einen
 * Anfangsbuchstaben hat („Angel“ ↔ „Angel K.“), oder ein Buchstabe Unterschied ab 4 Buchstaben („Jacy“ ↔ „Jacky“).
 * „Lena K.“ und „Lena M.“ sind verschiedene Personen – dafür gibt es den Anfangsbuchstaben. */
function namensTeile(n) {
  const w = String(n || '').toLocaleLowerCase('de').replace(/[.]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const ini = w.length >= 2 && w[w.length - 1].length === 1 ? w.pop() : '';
  return { vor: w.join(' '), ini };
}
function abstand(a, b) {   // Levenshtein (kurze Namen)
  let vorher = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const zeile = [i];
    for (let j = 1; j <= b.length; j++) zeile[j] = Math.min(vorher[j] + 1, zeile[j - 1] + 1, vorher[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    vorher = zeile;
  }
  return vorher[b.length];
}
export function namenAehnlich(a, b) {
  const x = namensTeile(a), y = namensTeile(b);
  if (!x.vor || !y.vor) return false;
  if (x.ini && y.ini && x.ini !== y.ini) return false;
  if (x.vor === y.vor) return true;
  // Tippfehler-Regel nur für echte Namen (nur Buchstaben) – Testnamen wie „Person1“/„Person2“ sind verschieden
  const nurBuchstaben = (t) => /^[\p{L} -]+$/u.test(t);
  return nurBuchstaben(x.vor) && nurBuchstaben(y.vor) && Math.min(x.vor.length, y.vor.length) >= 4 && abstand(x.vor, y.vor) <= 1;
}
// Gibt es schon jemanden mit ähnlichem Namen? (ohne Ergänzungs-Bots) – erst gleicher Vorname, dann ein Buchstabe Unterschied
export function aehnlicherName(st, id, name) {
  const kandidaten = Object.keys(st.personen).filter((pid) => pid !== id && st.personen[pid].bot !== 'fuell' && namenAehnlich(name, st.personen[pid].name));
  const vor = namensTeile(name).vor;
  return kandidaten.find((pid) => namensTeile(st.personen[pid].name).vor === vor) || kandidaten[0] || null;
}
// Zusammengeführt: Zu welchem Eintrag gehört dieses Handy jetzt? (Kette höchstens 10 Schritte)
function weiterleitung(st, id) {
  let ziel = null, x = id;
  for (let i = 0; i < 10 && st.weiter && st.weiter[x]; i++) { x = st.weiter[x]; if (st.personen[x]) ziel = x; }
  return ziel;
}

// opt.aehnlichOk: „Nein, ich bin jemand anderes“ (ähnlicher Name ist eine andere Person)
export function anmelden(st, id, name, bestaetigt, jetzt, opt = {}) {
  if (st.entfernt[id]) return { ok: false, grund: 'entfernt' };
  // Dieses Handy wurde am Beamer mit einem anderen Eintrag zusammengeführt → still dorthin
  const umzug = st.personen[id] ? null : weiterleitung(st, id);
  if (umzug) {
    const p = st.personen[umzug];
    if (p.bot === 'ersatz') delete p.bot;   // ein Handy spielt wieder selbst
    p.um = jetzt; p.da = jetzt;
    return { ok: true, geraeteId: umzug, weiter: true };
  }
  const klein = name.toLocaleLowerCase('de');
  const anderer = Object.keys(st.personen).find((pid) => pid !== id && String(st.personen[pid].name).toLocaleLowerCase('de') === klein);
  if (anderer && !bestaetigt) return { ok: false, grund: 'name', vorhanden: st.personen[anderer].name };
  if (!anderer && !st.personen[id] && !opt.aehnlichOk) {
    const aehnlich = aehnlicherName(st, id, name);
    if (aehnlich) return { ok: false, grund: 'aehnlich', vorhanden: st.personen[aehnlich].name };
  }
  const ziel = anderer || id;
  if (!st.personen[ziel]) {
    if (Object.keys(st.personen).length >= MAX_PERSONEN) return { ok: false, grund: 'voll' };
    st.personen[ziel] = { name, um: jetzt };
    if (st.rt && st.rt.gruppen.length) nachzuegler(st, ziel);
  }
  if (anderer && st.personen[ziel].bot === 'ersatz') delete st.personen[ziel].bot;   // „Das bin ich“: Das Handy übernimmt wieder vom Bot
  st.personen[ziel].um = jetzt;
  st.personen[ziel].da = jetzt;
  return { ok: true, geraeteId: ziel };
}

/* Wer ist da? Ein Handy gilt als „weg“, wenn es gerade nicht verbunden ist und sich seit WEG_MS nicht gemeldet hat.
 * Beim Auslosen bleiben solche Einträge draußen (z. B. das alte Konto einer doppelt angemeldeten Person) – meldet sich
 * das Handy wieder, kommt die Person automatisch ins kleinste Team (kontakt). */
export const WEG_MS = 10 * 60000;
export function istWeg(st, id, jetzt, online) {
  const p = st.personen[id];
  if (!p || p.bot || !online) return false;   // Bots spielen immer; ohne Angaben (Testseite) gelten alle als da
  if (online.has(id)) return false;
  return jetzt - (p.da || p.um || 0) > WEG_MS;
}
// Das Handy meldet sich (Verbindung, Abfrage, Meldung). nachruecken: ohne Team → ins kleinste Team.
// Rückgabe: true, wenn die Person dadurch in ein Team gekommen ist.
export function kontakt(st, id, jetzt, nachruecken = true) {
  const p = st.personen[id];
  if (!p) return false;
  p.da = jetzt;
  if (!nachruecken || p.bot === 'fuell' || !st.rt || !st.rt.gruppen.length || st.rt.gruppen.some((g) => g.mitglieder.includes(id))) return false;
  nachzuegler(st, id);
  return true;
}
// Lehrkraft: Person ohne Team ins kleinste Team setzen
export function dazuSetzen(st, id) {
  if (!st.personen[id] || !st.rt || !st.rt.gruppen.length || st.rt.gruppen.some((g) => g.mitglieder.includes(id))) return false;
  nachzuegler(st, id);
  return true;
}

/* Lehrkraft: „mit“ ist ein zweiter Eintrag derselben Person. „id“ bleibt (Name, Team, Rolle, Ergebnisse);
 * Ergebnisse, die nur „mit“ hat, werden übernommen. Das Handy von „mit“ meldet sich danach still bei „id“ an
 * (weiterleitung) und spielt dort weiter; ein Ersatz-Bot hört dann auf. Hat „id“ kein Team, nimmt es den Platz von „mit“ ein. */
export function zusammenfuehren(st, id, mit, jetzt) {
  const p = st.personen[id], q = st.personen[mit];
  if (!p || !q || id === mit || p.bot === 'fuell' || q.bot === 'fuell') return false;
  for (const k of ['tag', 'takt', 'o2']) if (!p[k] && q[k]) p[k] = q[k];
  p.keineMedaille = !!(p.keineMedaille || q.keineMedaille);
  p.um = Math.max(p.um || 0, q.um || 0);
  p.da = Math.max(p.da || p.um || 0, q.da || q.um || 0);
  delete st.personen[mit];
  st.weiter = st.weiter || {};
  for (const k of Object.keys(st.weiter)) if (st.weiter[k] === mit) st.weiter[k] = id;
  st.weiter[mit] = id;
  if (st.rt) {
    const eigenes = st.rt.gruppen.find((g) => g.mitglieder.includes(id));
    for (const g of st.rt.gruppen) {
      if (!g.mitglieder.includes(mit)) continue;
      if (!eigenes) {
        // Platz (und Rolle in der Runde) von „mit“ übernehmen – Kennungen sind zufällig, Ersetzen im Text ist eindeutig
        const tausch = (x) => JSON.parse(JSON.stringify(x).split(mit).join(id));
        g.mitglieder = tausch(g.mitglieder); g.leitungen = tausch(g.leitungen); if (g.r) g.r = tausch(g.r);
      } else {
        g.mitglieder = g.mitglieder.filter((m) => m !== mit);
        antreten(g, jetzt);
      }
    }
    if (eigenes && st.rt.vorbereitet && !st.rt.laeuft) rundeVorbereiten(st, st.rt.runde);   // Rollen passen wieder (wie bei „Bot dazu“)
  }
  return true;
}

export function entfernen(st, id, jetzt = Date.now()) {
  if (!st.personen[id]) return false;
  delete st.personen[id];
  st.entfernt[id] = true;
  if (st.rt) for (const g of st.rt.gruppen) { g.mitglieder = g.mitglieder.filter((m) => m !== id); antreten(g, jetzt); }
  return true;
}

// Wer im Team noch „Verstanden!“ sagen muss (nur Personen, die noch im Team sind)
function nochOffen(g) {
  const r = g.r;
  return Object.keys(r.rollen).filter((m) => r.rollen[m] !== 'L' && g.mitglieder.includes(m) && !(r.bestaetigt && r.bestaetigt[m]));
}
// Startet die Runde, sobald die Teamleitung „Ich leite!“ gesagt hat und alle anderen bestätigt haben
function antreten(g, jetzt) {
  const r = g.r;
  if (!r || r.angetreten !== false || !r.ichLeite || r.start == null || r.ende) return false;
  if (nochOffen(g).length) return false;
  r.angetreten = true; r.seit = jetzt;
  r.meldungen.push({ text: 'Alle sind bereit. Los geht’s!', art: 'wendung' });
  return true;
}

/* ===================== Meldungen der Handys (Christins Tag, Takt, AB 3) ===================== */

const STATUS = ['arbeitet', 'pause', 'fertig'];
function zahl(w, min, max) { const n = Number(w); return Number.isFinite(n) && n >= min && n <= max ? n : null; }

export function melden(st, id, m, jetzt) {
  const p = st.personen[id];
  if (!p || !m || typeof m !== 'object') return false;
  if (m.teil === 'tag') {
    // herzen: nur alte Handy-Version; wdh: Karten, die in der Wiederholung noch offen sind
    const karte = zahl(m.karte, 0, 10), herzen = m.herzen === undefined ? null : zahl(m.herzen, 0, 3), wdh = m.wdh === undefined ? 0 : zahl(m.wdh, 0, 10);
    if (karte === null || wdh === null || (m.herzen !== undefined && herzen === null) || !STATUS.includes(m.status)) return false;
    const alt = p.tag || {};
    if (alt.status === 'fertig' && m.status !== 'fertig') { p.tag = { ...alt, um: jetzt }; return true; }   // Stand geht nie zurück
    p.tag = { karte, herzen, wdh, status: m.status, um: jetzt, fertigUm: alt.fertigUm || (m.status === 'fertig' ? jetzt : null), fehler: alt.fehler || {} };
    if (Array.isArray(m.fehler)) for (const k of m.fehler.slice(0, 4)) { if (/^k\d{1,2}[ab]$/.test(String(k))) p.tag.fehler[k] = (p.tag.fehler[k] || 0) + 1; }
    return true;
  }
  if (m.teil === 'takt') {
    const runde = zahl(m.runde, 1, 2);
    if (runde === null) return false;
    p.takt = p.takt || {};
    if (m.live) {
      const f = zahl(m.live.freq, 0, 300), n = zahl(m.live.n, 0, 100);
      if (f === null || n === null) return false;
      p.takt.live = { runde, freq: Math.round(f), n, um: jetzt };
    }
    if (m.ergebnis) {
      const e = m.ergebnis, score = zahl(e.score, 0, 100), freq = zahl(e.freq, 0, 300), lang = zahl(e.langePausen, 0, 10), imZiel = zahl(e.imZiel, 0, 100);
      if (score === null || freq === null || lang === null || imZiel === null) return false;
      const key = 'r' + runde;
      const alt = p.takt[key];
      if (!alt || score >= alt.score) p.takt[key] = { score: Math.round(score), freq: Math.round(freq), langePausen: lang, imZiel: Math.round(imZiel), um: jetzt };
      p.takt.live = null;
    }
    return true;
  }
  if (m.teil === 'o2') {
    const stand = zahl(m.stand, 0, 20), gesamt = zahl(m.gesamt, 1, 20), herzen = zahl(m.herzen, 0, 5);
    if (stand === null || gesamt === null || herzen === null || !STATUS.includes(m.status)) return false;
    const alt = p.o2 || {};
    if (alt.status === 'fertig' && m.status !== 'fertig') return true;
    p.o2 = { stand, gesamt, herzen, status: m.status, um: jetzt, fertigUm: alt.fertigUm || (m.status === 'fertig' ? jetzt : null), fehler: alt.fehler || {} };
    if (Array.isArray(m.fehler)) for (const k of m.fehler.slice(0, 6)) { if (/^[a-z0-9_]{1,20}$/.test(String(k))) p.o2.fehler[k] = (p.o2.fehler[k] || 0) + 1; }
    return true;
  }
  return false;
}

/* ===================== Rea-Team ===================== */

const BUCHSTABEN = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'];
/* Teamnamen: Jede Gruppe bekommt beim Auslosen zufällig ein Tier („Team Frosch 🐸“) mit eigener Farbe. */
export const TIERE = [
  { name: 'Frosch', emoji: '🐸', farbe: '#2E8B57' }, { name: 'Fuchs', emoji: '🦊', farbe: '#D35400' },
  { name: 'Panda', emoji: '🐼', farbe: '#34495E' }, { name: 'Löwe', emoji: '🦁', farbe: '#9A7D0A' },
  { name: 'Pinguin', emoji: '🐧', farbe: '#1F618D' }, { name: 'Eule', emoji: '🦉', farbe: '#7F6000' },
  { name: 'Krake', emoji: '🐙', farbe: '#8E44AD' }, { name: 'Delfin', emoji: '🐬', farbe: '#2E75B6' },
  { name: 'Papagei', emoji: '🦜', farbe: '#C0392B' }, { name: 'Igel', emoji: '🦔', farbe: '#6E2C00' },
  { name: 'Biene', emoji: '🐝', farbe: '#B9770E' }, { name: 'Elefant', emoji: '🐘', farbe: '#5D6D7E' },
  { name: 'Giraffe', emoji: '🦒', farbe: '#A04000' }, { name: 'Koala', emoji: '🐨', farbe: '#566573' },
  { name: 'Schildkröte', emoji: '🐢', farbe: '#196F3D' },
];
export function team(g, i) {
  const t = TIERE[Number.isInteger(g.tier) ? g.tier : i % TIERE.length];
  return { name: 'Team ' + t.name, emoji: t.emoji, farbe: t.farbe };
}
export const GRUPPEN_FARBEN = ['#C0392B', '#2E75B6', '#2E8B57', '#8E44AD', '#D35400', '#16A085', '#7F6000', '#B03A75', '#34495E', '#5D6D7E', '#A04000', '#1F618D', '#196F3D', '#6C3483', '#873600'];

export function gruppenGroessen(n) {
  if (n <= 0) return [];
  if (n <= 5) return [n];
  const g = Math.max(1, Math.round(n / 4));
  const groessen = Array(g).fill(Math.floor(n / g));
  for (let i = 0; i < n % g; i++) groessen[i]++;
  return groessen;
}

export function einteilen(st, ids) {
  for (const id of Object.keys(st.personen)) if (st.personen[id].bot === 'fuell') delete st.personen[id];
  const reihe = mischen(ids.filter((id) => st.personen[id]));
  const groessen = gruppenGroessen(reihe.length);
  const gruppen = [];
  let pos = 0;
  const tiere = mischen(TIERE.map((t, i) => i));
  groessen.forEach((gr, i) => { gruppen.push({ id: BUCHSTABEN[i], tier: tiere[i], mitglieder: reihe.slice(pos, pos + gr), leitungen: [], ergebnisse: {}, r: null }); pos += gr; });
  st.rt = { gruppen, runde: null, laeuft: false, startUm: null, vorbereitet: false };
  return st.rt;
}

function nachzuegler(st, id) {
  const gs = st.rt.gruppen;
  if (!gs.length) return;
  let ziel = gs[0];
  for (const g of gs) if (g.mitglieder.length < ziel.mitglieder.length) ziel = g;
  if (ziel.mitglieder.length >= 5) { // neue Gruppe nur, wenn alle voll sind
    if (gs.length < BUCHSTABEN.length) {
      const frei = TIERE.map((t, i) => i).filter((i) => !gs.some((x) => x.tier === i));
      ziel = { id: BUCHSTABEN[gs.length], tier: frei.length ? frei[0] : gs.length % TIERE.length, mitglieder: [], leitungen: [], ergebnisse: {}, r: null }; gs.push(ziel);
    }
  }
  ziel.mitglieder.push(id);
}

export function verschieben(st, id) {
  if (!st.rt) return false;
  const gs = st.rt.gruppen;
  const i = gs.findIndex((g) => g.mitglieder.includes(id));
  if (i < 0 || gs.length < 2) return false;
  gs[i].mitglieder = gs[i].mitglieder.filter((m) => m !== id);
  gs[(i + 1) % gs.length].mitglieder.push(id);
  return true;
}

// Rollen für eine Gruppe: Teamleitung zufällig, möglichst jemand, der noch nicht geleitet hat.
function rollenVerteilen(g, istBot = () => false) {
  const m = g.mitglieder.slice();
  if (!m.length) return null;
  const menschen = m.filter((x) => !istBot(x));
  const nochNicht = (menschen.length ? menschen : m).filter((x) => !g.leitungen.includes(x));
  const pool = nochNicht.length ? nochNicht : (menschen.length ? menschen : m);
  const leitung = pool[zufall(pool.length)];
  g.leitungen.push(leitung);
  const rest = mischen(m.filter((x) => x !== leitung));
  const rollen = { [leitung]: 'L' };
  const folge = rest.length >= 4 ? ['D', 'N', 'A', 'H'] : rest.length === 3 ? ['D', 'N', 'A'] : rest.length === 2 ? ['D', 'NA'] : rest.length === 1 ? ['D'] : [];
  rest.forEach((x, i) => { rollen[x] = folge[i] || 'H'; });
  return { leitung, rollen };
}

// Wer übernimmt einen Schritt? (Rolle → Person)
export function personFuerRolle(rollen, rolle) {
  const ids = Object.keys(rollen);
  const hat = (r) => ids.find((x) => rollen[x] === r);
  if (rolle === 'L' || rolle === 'D') return hat(rolle) || hat('L');
  if (rolle === 'H') return hat('H') || null;
  if (rolle === 'W') return hat('H') || hat('N') || hat('NA') || hat('L');
  if (rolle === 'N' || rolle === 'A') return hat(rolle) || hat('NA') || hat('D') || hat('L');
  return null;
}

// Knöpfe, die eine Person sieht (mit Kennung), gemischt, aber für die Runde fest
function knoepfeFuer(rolle, rollenAlle) {
  let liste = ROLLEN_KNOEPFE[rolle] ? ROLLEN_KNOEPFE[rolle].slice() : [];
  const ids = Object.values(rollenAlle);
  // Bei 2 Personen (L + D) bekommt D zusätzlich die Notruf-/AED-Knöpfe
  if (rolle === 'D' && !ids.includes('N') && !ids.includes('NA') && !ids.includes('A')) liste = liste.concat(['notruf', 'aed_holen', 'aed_kleben', 'schock', 'doku', 'uebernehmen']);
  if (rolle === 'L' && ids.length === 1) liste = Object.keys(KNOEPFE);
  return mischen(Array.from(new Set(liste)));
}

function schritteFuer(runde, g, rollen) {
  const mitH = Object.values(rollen || g.r.rollen).includes('H');
  const mitA = Object.values(rollen || g.r.rollen).includes('A');
  return rundeDaten(runde).schritte.filter((s) => (!s.nurMitH || mitH) && (!s.nurMitA || mitA));
}

// Knöpfe je Stufe: Runde 3 alle Knöpfe der Rolle, sonst nur die eigenen Aufgaben dieser Runde (+ falsche)
function knoepfeStufe(nr, g, id, rollen) {
  const rolle = rollen[id];
  const stufe = STUFEN[nr] || STUFEN[3];
  if (stufe.alle) return knoepfeFuer(rolle, rollen);
  const eigene = [];
  for (const sch of schritteFuer(nr, g, rollen)) {
    const wer = sch.rolle === 'P' ? personFuerRolle(rollen, 'D') : personFuerRolle(rollen, sch.rolle);
    if (wer === id && !eigene.includes(sch.knopf)) eigene.push(sch.knopf);
  }
  if (stufe.angehoerige && rolle !== 'L') eigene.push('betreuen');
  const falsche = mischen((ROLLEN_KNOEPFE[rolle] || []).filter((k) => KNOEPFE[k].falsch)).slice(0, stufe.falsche || 0);
  return stufe.nurNaechster ? eigene : mischen(eigene.concat(falsche));
}

// Runde 1: Welcher Knopf ist für diese Person als Nächstes dran?
function naechsterKnopf(r, g, id) {
  if (r.ereignis) return null;
  const schritte = schritteFuer(r.nr, g);
  for (let i = r.schritt; i < schritte.length; i++) {
    const sch = schritte[i];
    const wer = sch.rolle === 'P' ? (r.hdm.person || personFuerRolle(r.rollen, 'D')) : personFuerRolle(r.rollen, sch.rolle);
    if (i === r.schritt && r.aktion) continue;
    if (wer === id) return sch.knopf;
  }
  return null;
}

export function rundeVorbereiten(st, nr) {
  if (!st.rt || !Number.isInteger(nr) || nr < 0 || nr > RUNDEN.length) return false;
  st.rt.runde = nr; st.rt.laeuft = false; st.rt.startUm = null; st.rt.vorbereitet = true;
  for (const g of st.rt.gruppen) {
    const v = rollenVerteilen(g, (x) => istBot(st, x));
    if (!v) { g.r = null; continue; }
    const knoepfe = {};
    for (const id of Object.keys(v.rollen)) knoepfe[id] = knoepfeStufe(nr, g, id, v.rollen);
    g.r = {
      nr, leitung: v.leitung, rollen: v.rollen, knoepfe, schritt: 0, start: null, ende: null, frei: {}, meldungen: [], aed: null, seit: null, fehler: {}, zeiten: {},
      ichLeite: false, bestaetigt: {}, angetreten: false,
      punkte: neuePunkte(), druck: { n: 0, imZiel: 0 }, pauseMs: 0, beruehrt: 0,
      hdm: { an: false, person: null, haendeWeg: false, pauseBis: 0, laufMs: 0, letzter: 0, freq: 0, wechselGemacht: false },
      aktion: null, laufend: {}, ereignis: null, ereignisWartet: null, angehoerigeGemacht: false,
    };
  }
  return true;
}

export function rundeStarten(st, jetzt) {
  if (!st.rt || !st.rt.vorbereitet || st.rt.laeuft) return false;
  st.rt.laeuft = true; st.rt.startUm = jetzt;
  for (const g of st.rt.gruppen) if (g.r) { g.r.start = jetzt; g.r.seit = jetzt; lageMelden(st, g); }
  return true;
}

export function rundeBeenden(st, jetzt) {
  if (!st.rt) return false;
  st.rt.laeuft = false; st.rt.vorbereitet = false;
  for (const g of st.rt.gruppen) {
    if (g.r && !g.r.ende && g.r.start != null) {
      g.r.ende = jetzt; g.r.abgebrochen = true; g.r.hdm.an = false; g.r.ereignis = null; g.r.aktion = null;
      g.ergebnisse[g.r.nr] = { zeit: jetzt - g.r.start, punkte: punkteSumme(g.r), teile: punkteTeile(g.r), fertig: false, schritte: g.r.schritt, rettungen: g.r.rettungen || 0 };
    }
  }
  return true;
}

function namenErsetzen(text, st, g, extra) {
  const r = g.r;
  const name = (id) => (id && st.personen[id] ? st.personen[id].name : null);
  return String(text).replace(/\{([LDNAHWPXQ])\}/g, (_, k) => {
    if (extra && extra[k]) return extra[k];
    if (k === 'P') return name(r.hdm && r.hdm.person) || name(personFuerRolle(r.rollen, 'D')) || 'Jemand';
    if (k === 'X' || k === 'Q') return 'Jemand';
    const id = personFuerRolle(r.rollen, k);
    return name(id) || (k === 'L' ? 'Die Teamleitung' : 'Jemand');
  });
}

function lageMelden(st, g) {
  const sch = schritteFuer(g.r.nr, g)[g.r.schritt];
  if (sch && sch.vorher) g.r.meldungen.push({ text: namenErsetzen(sch.vorher, st, g), art: 'wendung' });
}

function melden2(r, text, art, plus) {
  const m = { text, art };
  if (plus) m.plus = plus;
  r.meldungen.push(m);
  if (r.meldungen.length > 30) r.meldungen.splice(0, r.meldungen.length - 30);
}

/* ---------- Punkte ---------- */
function neuePunkte() { return { aufgaben: 0, tempo: 0, fehler: 0, mini: 0, pause: 0, beruehrt: 0 }; }
export function taktPunkte(r) { const d = r.druck || { n: 0, imZiel: 0 }; return d.n >= 15 ? Math.round(PUNKTE.taktMax * d.imZiel / d.n) : 0; }
export function punkteTeile(r) {
  const p = r.punkte || neuePunkte();
  return { ...p, takt: taktPunkte(r), geschafft: r.ende && !r.abgebrochen ? PUNKTE.geschafft : 0 };
}
export function punkteSumme(r) { const t = punkteTeile(r); return Object.values(t).reduce((a, b) => a + b, 0); }
// Tempo-Bonus: gemessen ab dem Moment, in dem die Aufgabe dran ist (die Teamleitung sieht sie), bis zum richtigen Knopf.
// Bis 3 s: +30, danach jede Sekunde 2,5 Punkte weniger, ab 15 s: 0. (Feine Abstufung, damit Gleichstände sehr selten sind.)
export function tempoBonus(ms) {
  const P = PUNKTE;
  if (ms <= P.tempoVoll) return P.tempoMax;
  if (ms >= P.tempoNull) return 0;
  return Math.round(P.tempoMax * (1 - (ms - P.tempoVoll) / (P.tempoNull - P.tempoVoll)));
}

/* ---------- Was ist gerade dran? ---------- */
// Ein Ereignis (Wechsel, Angehörige) geht vor dem nächsten Schritt.
function auftrag(r, g) {
  if (r.ereignis) return { art: 'ereignis', ereignis: r.ereignis.art, knopf: r.ereignis.knopf, seit: r.ereignis.seit };
  const sch = schritteFuer(r.nr, g)[r.schritt];
  return sch ? { art: 'schritt', knopf: sch.knopf, rolle: sch.rolle, sch, seit: r.seit } : null;
}
// Wer darf das Ereignis übernehmen? Alle außer Teamleitung und der Person, die gerade drückt.
function ereignisKandidaten(r, g) {
  return g.mitglieder.filter((m) => r.rollen[m] && r.rollen[m] !== 'L' && m !== r.hdm.person && !r.laufend[m] && !(r.aktion && r.aktion.id === m));
}
function zustaendig(r, g, id, a) {
  if (!a) return false;
  if (a.art === 'ereignis') return ereignisKandidaten(r, g).includes(id);
  if (a.rolle === 'P') return id === r.hdm.person;
  return personFuerRolle(r.rollen, a.rolle) === id;
}
// Für Tests und Testseiten: Wer soll jetzt welchen Knopf drücken?
export function aktuellerAuftrag(st, g) {
  const r = g.r;
  if (!r || r.ende || r.aktion) return null;
  const a = auftrag(r, g);
  if (!a) return null;
  const person = a.art === 'ereignis' ? ereignisKandidaten(r, g)[0] : a.rolle === 'P' ? r.hdm.person : personFuerRolle(r.rollen, a.rolle);
  return { art: a.art, ereignis: a.ereignis || null, knopf: a.knopf, person: person || null, mini: MINI[a.knopf] ? MINI[a.knopf].art : null };
}

// Darf die Person, die drückt, gerade loslassen? (eigene Aufgabe dran oder Mini-Aufgabe am Handy)
function befreit(r, g, id) {
  if (r.laufend[id] || (r.aktion && r.aktion.id === id)) return true;
  const a = auftrag(r, g);
  return !!(a && a.art === 'schritt' && a.rolle !== 'P' && a.knopf !== 'weiterdruecken' && personFuerRolle(r.rollen, a.rolle) === id);
}

// Knöpfe, die das Handy zeigt (Runde 1: nur der nächste eigene Knopf)
// Runde 2: 3 Knöpfe, Runde 3: 6 Knöpfe – alle passen ohne Scrollen auf das Handy.
// Gezeigt werden die nächsten eigenen Aufgaben (und ein laufendes Ereignis), der Rest sind falsche Knöpfe. Die Reihenfolge bleibt fest.
function knoepfeAnzeigen(r, g, id) {
  // Regel aus dem Tutorial: Wer den angesagten Knopf hat, ist zuständig. Deshalb sieht niemand Knöpfe für Aufgaben,
  // die in dieser Runde jemand anderes erledigt, und Ereignis-Knöpfe nur die Personen, die dafür frei sind.
  const alle = (r.knoepfe[id] || []).filter((k) => !fremdeAufgabe(r, g, id, k));
  const stufe = STUFEN[r.nr] || STUFEN[3];
  if (stufe.nurNaechster) {
    const k = naechsterKnopf(r, g, id);
    return k && alle.includes(k) ? [k] : [];
  }
  const max = stufe.anzeige || alle.length;
  if (alle.length <= max) return alle;
  const wahl = [];
  const dazu = (k) => { if (k && alle.includes(k) && !wahl.includes(k) && wahl.length < max) wahl.push(k); };
  if (r.ereignis && ereignisKandidaten(r, g).includes(id)) dazu(r.ereignis.knopf);
  const eigene = eigeneOffen(r, g, id);
  eigene.slice(0, Math.max(1, max - (stufe.minFalsch || 0))).forEach(dazu);
  alle.filter((k) => !eigene.includes(k)).forEach(dazu);   // falsche Knöpfe (feste Reihenfolge)
  return alle.filter((k) => wahl.includes(k));
}

// Gehört der Knopf in dieser Runde zur Aufgabe einer anderen Person?
function fremdeAufgabe(r, g, id, k) {
  if (r.ereignis && r.ereignis.knopf === k) return !ereignisKandidaten(r, g).includes(id);
  if (k === 'uebernehmen' && id === r.hdm.person) return true;      // wer drückt, übernimmt nicht von sich selbst
  let andere = false;
  for (const sch of schritteFuer(r.nr, g)) {
    if (sch.knopf !== k) continue;
    const wer = sch.rolle === 'P' ? (r.hdm.person || personFuerRolle(r.rollen, 'D')) : personFuerRolle(r.rollen, sch.rolle);
    if (wer === id) return false;
    andere = true;
  }
  return andere;
}

// Die noch offenen eigenen Aufgaben dieser Person, in der Reihenfolge der Runde
function eigeneOffen(r, g, id) {
  const schritte = schritteFuer(r.nr, g);
  const aus = [];
  for (let i = r.schritt; i < schritte.length; i++) {
    if (i === r.schritt && r.aktion) continue;
    const sch = schritte[i];
    const wer = sch.rolle === 'P' ? (r.hdm.person || personFuerRolle(r.rollen, 'D')) : personFuerRolle(r.rollen, sch.rolle);
    if (wer === id && !aus.includes(sch.knopf)) aus.push(sch.knopf);
  }
  return aus;
}

function knopfGeben(r, id, knopf) {
  const k = r.knoepfe[id];
  if (!k || k.includes(knopf)) return;
  k.splice(zufall(k.length + 1), 0, knopf);
}

/* ---------- Ereignisse: Angehörige (einmal, nach Beginn der Herzdruckmassage) und Wechsel (nach 1 Minute Drücken) ---------- */
function ereignisPruefen(st, g, jetzt) {
  const r = g.r;
  if (!r || r.ende || r.ereignis || r.aktion || r.angetreten === false) return false;
  const R = rundeDaten(r.nr);
  const stufe = STUFEN[r.nr] || STUFEN[3];
  if (r.ereignisWartet === 'angehoerige' && stufe.angehoerige) {
    const alle = g.mitglieder.filter((m) => r.rollen[m] && r.rollen[m] !== 'L' && m !== r.hdm.person);
    if (!alle.length) { r.ereignisWartet = null; return false; }      // zu kleines Team: keine Angehörigen
    if (ereignisKandidaten(r, g).length) {
      r.ereignisWartet = null;
      r.ereignis = { art: 'angehoerige', knopf: 'betreuen', seit: jetzt };
      melden2(r, namenErsetzen(R.angehoerige.vorher, st, g), 'wendung');
      return true;
    }
    return false;
  }
  const h = r.hdm;
  if (stufe.wechsel && h.an && !h.haendeWeg && !h.wechselGemacht && h.laufMs >= WECHSEL_MS && ereignisKandidaten(r, g).length) {
    r.ereignis = { art: 'wechsel', knopf: 'uebernehmen', seit: jetzt };
    melden2(r, namenErsetzen(WECHSEL_TEXT.vorher, st, g), 'wendung');
    return true;
  }
  return false;
}

/* ---------- Abschluss von Schritten ---------- */
function rundeFertig(g, jetzt) {
  const r = g.r;
  r.ende = jetzt; r.hdm.an = false; r.ereignis = null;
  g.ergebnisse[r.nr] = { zeit: jetzt - r.start, punkte: punkteSumme(r), teile: punkteTeile(r), fertig: true, schritte: r.schritt, rettungen: r.rettungen || 0 };
}

function schrittFertig(st, g, sch, jetzt, plus, infoText) {
  const r = g.r;
  if (sch.aed) r.aed = sch.aed;
  melden2(r, infoText || namenErsetzen(sch.info, st, g), 'ok', plus);
  r.schritt++;
  r.seit = jetzt;
  if (r.schritt >= schritteFuer(r.nr, g).length) { rundeFertig(g, jetzt); return true; }
  lageMelden(st, g);
  ereignisPruefen(st, g, jetzt);
  return false;
}

/* ---------- Protokoll für die Fehlersuche ----------
 * Der Worker setzt mit mitProtokoll() ein Ziel; dann wird jede Aktion (auch von Bots) mit Lage davor und Ergebnis gemeldet:
 *   { t, id, typ, team, nr, rolle, schritt, schrittDanach?, dran ('knopf@id' = was gerade dran ist und wer zuständig ist),
 *     knopf?, sah? (Knöpfe, die das Handy laut Server zeigt), freiMs? (Rest der Freigabe nach „Verstanden“), start? ('offen'|'los'),
 *     erg (richtig, falsch, gesperrt, start, warten, …), plus?, bot? }
 * Ohne Ziel (Testseiten) passiert nichts. */
let protokollZiel = null;
export function mitProtokoll(ziel, aufgabe) {
  const alt = protokollZiel;
  protokollZiel = ziel;
  try { return aufgabe(); } finally { protokollZiel = alt; }
}

// Aktion eines Handys im Rea-Team:
//   { typ: 'ichleite' } · { typ: 'verstanden' } · { typ: 'knopf', knopf } · { typ: 'fertig', fehler } (Mini-Aufgabe)
//   { typ: 'drueck', n, imZiel, pauseMs, beruehrt, freq } (Bericht der Person, die drückt – etwa alle 3 Sekunden)
export function spielen(st, id, a, jetzt) {
  if (!protokollZiel || !a) return spielenOhneProtokoll(st, id, a, jetzt);
  const g = st.rt ? st.rt.gruppen.find((x) => x.mitglieder.includes(id)) : null;
  const r = g && g.r && g.r.nr === st.rt.runde ? g.r : null;
  const vor = r ? { schritt: r.schritt, angetreten: r.angetreten !== false, auf: aktuellerAuftrag(st, g) } : null;
  let sah = null, freiMs = null;
  if (r && a.typ === 'knopf') {
    try { sah = knoepfeAnzeigen(r, g, id); } catch (e) { sah = null; }
    if (r.rollen[id] !== 'L') freiMs = Math.max(0, (r.frei[id] || 0) - jetzt);
  }
  const erg = spielenOhneProtokoll(st, id, a, jetzt);
  try {
    const e = { t: jetzt, id, typ: a.typ };
    if (istBot(st, id)) e.bot = 1;
    if (a._rettung) e.rettung = 1;
    if (g) e.team = g.id;
    if (r) {
      e.nr = r.nr; e.rolle = r.rollen[id] || null; e.schritt = vor.schritt;
      if (r.schritt !== vor.schritt) e.schrittDanach = r.schritt;
      if (vor.auf) e.dran = vor.auf.knopf + (vor.auf.person ? '@' + vor.auf.person : '');
      else if (r.aktion) e.dran = 'warten:' + r.aktion.art + '@' + r.aktion.id;
      if (!vor.angetreten) e.start = r.angetreten === false ? 'offen' : 'los';
    }
    if (a.typ === 'knopf') { e.knopf = a.knopf; e.sah = sah; if (freiMs !== null) e.freiMs = freiMs; }
    if (a.typ === 'drueck') { e.n = a.n; e.imZiel = a.imZiel; if (a.pauseMs) e.pauseMs = a.pauseMs; if (a.beruehrt) e.beruehrt = a.beruehrt; if (a.weiter) e.weiter = 1; if (a.freq) e.freq = a.freq; }
    if (a.typ === 'fertig') e.fehler = a.fehler;
    e.erg = erg ? (erg.ergebnis || (erg.ok ? 'ok' : erg.grund)) : null;
    if (erg && erg.plus) e.plus = erg.plus;
    protokollZiel(e);
  } catch (x) { /* Protokoll darf das Spiel nie stören */ }
  return erg;
}

function spielenOhneProtokoll(st, id, a, jetzt) {
  if (!st.rt || !st.rt.laeuft || !a) return { ok: false, grund: 'ungueltig' };
  const g = st.rt.gruppen.find((x) => x.mitglieder.includes(id));
  if (!g || !g.r || g.r.start == null || g.r.ende) return { ok: false, grund: 'ungueltig' };
  const r = g.r;
  const rolle = r.rollen[id];
  if (!rolle) return { ok: false, grund: 'ungueltig' };
  const name = st.personen[id] ? st.personen[id].name : 'Jemand';
  // Start jeder Runde: Teamleitung sagt „Ich leite!“, alle anderen „Verstanden!“ – erst dann geht es los
  if (r.angetreten === false) {
    if (a.typ === 'ichleite' && rolle === 'L') {
      if (!r.ichLeite) { r.ichLeite = true; r.ichLeiteUm = jetzt; r.meldungen.push({ text: name + ': „Ich leite!“', art: 'wendung' }); }
    } else if (a.typ === 'verstanden' && rolle !== 'L') {
      if (!r.ichLeite) return { ok: true, ergebnis: 'warten' };
      if (!r.bestaetigt[id]) { r.bestaetigt[id] = true; r.meldungen.push({ text: name + ': „Verstanden!“', art: 'ok' }); }
    } else {
      return { ok: true, ergebnis: 'nochnicht' };
    }
    antreten(g, jetzt);
    return { ok: true, ergebnis: 'start' };
  }
  if (a.typ === 'ichleite') return { ok: true };
  if (a.typ === 'verstanden') {
    if (rolle === 'L') return { ok: true };
    r.frei[id] = jetzt + FREIGABE_MS;
    return { ok: true, frei: r.frei[id] };
  }
  if (a.typ === 'drueck') return druckMelden(st, g, id, a, jetzt);
  if (a.typ === 'fertig') return miniFertig(st, g, id, a, jetzt);
  const rettung = a._rettung === true;      // Failsafe (nur intern, nie vom Handy: aktionAusDaten kennt das Feld nicht)
  if (a.typ !== 'knopf' || !KNOEPFE[a.knopf] || (!rettung && (!r.knoepfe[id] || !r.knoepfe[id].includes(a.knopf)))) return { ok: false, grund: 'ungueltig' };
  if (!rettung && rolle !== 'L' && !(r.frei[id] > jetzt)) return { ok: true, ergebnis: 'gesperrt' };
  if (rolle !== 'L') r.frei[id] = 0;          // nach jedem Knopf wieder sperren (neue Anweisung abwarten)
  // Der Failsafe hat diesen Schritt gerade für diese Person erledigt: Ihr später Klick zählt als richtig (ohne Punkte, ohne Strafe)
  if (!rettung && r.gerettet && r.gerettet.id === id && r.gerettet.knopf === a.knopf && jetzt - r.gerettet.um < 10000) {
    r.gerettet = null;
    return { ok: true, ergebnis: 'richtig', plus: 0, tempo: 0 };
  }
  // Das Team wartet auf eine Mini-Aufgabe (AED, Notruf in Proberunde/Runde 1, 10-mal Drücken in der Proberunde): wer und was?
  if (r.aktion) return { ok: true, ergebnis: 'laeuft', art: r.aktion.art, wer: st.personen[r.aktion.id] ? st.personen[r.aktion.id].name : null };
  const auf = auftrag(r, g);
  if (auf && auf.knopf === a.knopf && (rettung || zustaendig(r, g, id, auf))) {
    const dt = jetzt - auf.seit;
    const tempo = rettung ? 0 : tempoBonus(dt);
    if (rettung) { r.rettungen = (r.rettungen || 0) + 1; r.gerettet = { id, knopf: a.knopf, um: jetzt }; }
    else { r.punkte.aufgaben += PUNKTE.aufgabe; r.punkte.tempo += tempo; }
    const plus = rettung ? 0 : PUNKTE.aufgabe + tempo;
    if (auf.art === 'ereignis') {
      const R = rundeDaten(r.nr);
      let text;
      if (auf.ereignis === 'wechsel') {
        const alt = r.hdm.person;
        r.hdm.person = id; r.hdm.wechselGemacht = true; r.hdm.letzter = jetzt;
        knopfGeben(r, id, 'weiterdruecken');
        text = namenErsetzen(WECHSEL_TEXT.info, st, g, { X: name, Q: st.personen[alt] ? st.personen[alt].name : 'Jemand' });
      } else {
        r.angehoerigeGemacht = true;
        text = namenErsetzen(R.angehoerige.info, st, g, { X: name });
      }
      r.ereignis = null;
      r.seit = jetzt;                          // der nächste Schritt wird jetzt angesagt
      melden2(r, text, 'ok', plus);
      ereignisPruefen(st, g, jetzt);
      return { ok: true, ergebnis: 'richtig', plus, tempo };
    }
    const sch = auf.sch;
    r.zeiten[r.schritt] = dt;
    const stufe = STUFEN[r.nr] || STUFEN[3];
    const mini = MINI[a.knopf] || (stufe.probe && a.knopf === 'hdm_start' ? { art: 'takt', block: true } : null);
    const blockiert = mini && (mini.block || (mini.art === 'notruf' && !stufe.notrufParallel));
    if (blockiert && rettung) {                // Failsafe: Mini-Aufgabe gleich als erledigt werten
      if (mini.art === 'aed' && r.hdm.an) { r.hdm.haendeWeg = true; r.hdm.pauseBis = 0; }
      const info = mini.art === 'notruf' ? namenErsetzen(rundeDaten(r.nr).notrufFertig, st, g, { X: name }) : null;
      const fertig = schrittFertig(st, g, sch, jetzt, 0, info);
      return { ok: true, ergebnis: 'richtig', plus: 0, tempo: 0, fertig, rettung: true };
    }
    if (blockiert) {                           // AED (und Notruf in Runde 1): Das Team wartet
      r.aktion = { id, knopf: a.knopf, art: mini.art, seit: jetzt };
      melden2(r, namenErsetzen(sch.beginn || sch.info, st, g), 'ok', plus);
      return { ok: true, ergebnis: 'richtig', plus, tempo, mini: mini.art };
    }
    if (mini && !rettung) r.laufend[id] = { knopf: a.knopf, art: mini.art, seit: jetzt };   // Notruf: Das Team macht weiter
    if (a.knopf === 'hdm_start') {
      r.hdm.an = true; r.hdm.person = id; r.hdm.letzter = jetzt; r.hdm.haendeWeg = false;
      knopfGeben(r, id, 'weiterdruecken');
      if (!r.angehoerigeGemacht && rundeDaten(r.nr).angehoerige && (STUFEN[r.nr] || STUFEN[3]).angehoerige) r.ereignisWartet = 'angehoerige';
    }
    if (a.knopf === 'beatmen' && r.hdm.an && !r.hdm.haendeWeg) r.hdm.pauseBis = jetzt + BEATMEN_PAUSE_MS;
    if (a.knopf === 'weiterdruecken') { r.hdm.haendeWeg = false; r.hdm.pauseBis = 0; r.hdm.letzter = jetzt; }
    const fertig = schrittFertig(st, g, sch, jetzt, plus);
    return { ok: true, ergebnis: 'richtig', plus, tempo, fertig, mini: mini ? mini.art : null };
  }
  r.punkte.fehler += PUNKTE.falsch;
  const key = auf && auf.art === 'ereignis' ? 'e_' + auf.ereignis : r.schritt;
  r.fehler[key] = (r.fehler[key] || 0) + 1;
  const knopf = KNOEPFE[a.knopf];
  melden2(r, name + ': „' + knopf.text + '“ – ' + (knopf.falsch ? 'das hilft hier nicht.' : 'das ist jetzt nicht dran.'), 'falsch', PUNKTE.falsch);
  return { ok: true, ergebnis: 'falsch', falscherKnopf: !!knopf.falsch, plus: PUNKTE.falsch };
}

// Mini-Aufgabe am Handy ist fertig (fehler = falsche Nummer, falsche Antworten oder falsche Stellen)
function miniFertig(st, g, id, a, jetzt) {
  const r = g.r;
  const fehler = Math.max(0, Math.min(20, Math.round(Number(a.fehler) || 0)));
  if (r.aktion && r.aktion.id === id) {
    r.punkte.mini += PUNKTE.miniFehler * fehler;
    const art = r.aktion.art;
    r.aktion = null;
    const sch = schritteFuer(r.nr, g)[r.schritt];
    if (art === 'aed' && r.hdm.an) { r.hdm.haendeWeg = true; r.hdm.pauseBis = 0; }     // AED analysiert: Hände weg!
    const name = st.personen[id] ? st.personen[id].name : 'Jemand';
    const info = art === 'notruf' ? namenErsetzen(rundeDaten(r.nr).notrufFertig, st, g, { X: name }) : null;
    const fertig = schrittFertig(st, g, sch, jetzt, fehler ? PUNKTE.miniFehler * fehler : 0, info);
    return { ok: true, ergebnis: 'fertig', fertig };
  }
  if (r.laufend[id]) {
    delete r.laufend[id];
    r.punkte.mini += PUNKTE.miniFehler * fehler;
    const name = st.personen[id] ? st.personen[id].name : 'Jemand';
    melden2(r, namenErsetzen(rundeDaten(r.nr).notrufFertig, st, g, { X: name }), 'ok', fehler ? PUNKTE.miniFehler * fehler : 0);
    ereignisPruefen(st, g, jetzt);
    return { ok: true, ergebnis: 'fertig' };
  }
  return { ok: true, ergebnis: 'nichts' };
}

// Bericht vom Handy der Person, die drückt
function druckMelden(st, g, id, a, jetzt) {
  const r = g.r, h = r.hdm;
  if (!h.an || id !== h.person) return { ok: true, ergebnis: 'drueck', geaendert: false };
  const zahl = (w, max) => Math.max(0, Math.min(max, Math.round(Number(w) || 0)));
  const n = zahl(a.n, 100), imZiel = Math.min(n, zahl(a.imZiel, 100)), pauseMs = zahl(a.pauseMs, 10000), beruehrt = zahl(a.beruehrt, 10);
  let geaendert = false;
  if (!h.haendeWeg) {
    r.druck.n += n; r.druck.imZiel += imZiel;
    h.laufMs += Math.min(5000, Math.max(0, jetzt - (h.letzter || jetzt)));
    if (pauseMs && jetzt >= h.pauseBis && !befreit(r, g, id)) {
      r.pauseMs += pauseMs;
      const neu = PUNKTE.pauseProS * Math.floor(r.pauseMs / 1000);
      if (neu !== r.punkte.pause) { r.punkte.pause = neu; geaendert = true; }
    }
  }
  h.letzter = jetzt;
  h.freq = zahl(a.freq, 300);
  // Der AED sagt „Beginnen Sie sofort mit der Herzdruckmassage“: Auf der Druckfläche tippen zählt wie der Knopf „Sofort weiterdrücken“
  if ((zahl(a.weiter, 1) || beruehrt) && h.haendeWeg && weiterDran(r, g)) {
    r.frei[id] = jetzt + 1000;
    const e = spielen(st, id, { typ: 'knopf', knopf: 'weiterdruecken' }, jetzt);
    return { ok: true, ergebnis: 'drueck', geaendert: true, weiter: e.ergebnis === 'richtig', plus: e.plus, tempo: e.tempo };
  }
  if (beruehrt && h.haendeWeg) {
    r.beruehrt += beruehrt;
    r.punkte.beruehrt = PUNKTE.beruehrt * r.beruehrt;
    const name = st.personen[id] ? st.personen[id].name : 'Jemand';
    melden2(r, name + ' hat ' + rundeDaten(r.nr).person + ' während der AED-Analyse berührt!', 'falsch', PUNKTE.beruehrt * beruehrt);
    geaendert = true;
  }
  if (ereignisPruefen(st, g, jetzt)) geaendert = true;
  return { ok: true, ergebnis: 'drueck', geaendert };
}

// Ist gerade „Sofort weiterdrücken“ dran (AED-Analyse vorbei)?
function weiterDran(r, g) {
  if (r.ereignis || r.aktion) return false;
  const a = auftrag(r, g);
  return !!(a && a.art === 'schritt' && a.knopf === 'weiterdruecken');
}

/* ===================== Failsafe =====================
 * Hängt ein Team zu lange an derselben Stelle (RETTUNG_MS, beim Notruf-Gespräch RETTUNG_NOTRUF_MS), erledigt ein unsichtbarer
 * Helfer diese Stelle, damit das Spiel für die anderen weitergeht: kein Team hängt mehr Minuten in einer Runde.
 *   Start: „Ich leite!“ bzw. fehlende „Verstanden!“ · Schritt: wie der richtige Knopf der zuständigen Person (ohne Punkte)
 *   Mini-Aufgabe, auf die das Team wartet (AED, Notruf in Proberunde/Runde 1, 10-mal Drücken): gilt als erledigt
 *   Wendung (Angehörige, Wechsel): übernimmt eine freie Person; ist niemand frei, entfällt sie
 * Auf Handys und Beamer sieht es aus wie sonst auch (dieselben Meldungen). Im Protokoll steht „rettung“.
 * Läuft mit dem Takt der Beamer-Seite (jede Sekunde, Lehrkraft-Aktion „bots“). */
export function rettungZug(st, jetzt) {
  if (!st.rt || !st.rt.laeuft) return false;
  let geaendert = false;
  const name = (id) => (st.personen[id] ? st.personen[id].name : 'Jemand');
  const notiz = (g, was, id) => { if (protokollZiel) { try { protokollZiel({ t: jetzt, id: id || null, team: g.id, nr: g.r.nr, schritt: g.r.schritt, rettung: was }); } catch (e) { /* egal */ } } };
  for (const g of st.rt.gruppen) {
    const r = g.r;
    if (!r || r.start == null || r.ende || r.nr !== st.rt.runde) continue;
    // Start: „Ich leite!“ fehlt – oder „Verstanden!“ von jemandem
    if (r.angetreten === false) {
      if (!r.ichLeite) {
        if (jetzt - r.start < RETTUNG_MS) continue;
        r.ichLeite = true; r.ichLeiteUm = jetzt;
        r.meldungen.push({ text: name(r.leitung) + ': „Ich leite!“', art: 'wendung' });
        r.rettungen = (r.rettungen || 0) + 1;
        notiz(g, 'ichleite', r.leitung);
        geaendert = true;
      } else if (jetzt - (r.ichLeiteUm || r.start) >= RETTUNG_MS) {
        for (const m of nochOffen(g)) { r.bestaetigt[m] = true; r.meldungen.push({ text: name(m) + ': „Verstanden!“', art: 'ok' }); notiz(g, 'verstanden', m); }
        r.rettungen = (r.rettungen || 0) + 1;
        antreten(g, jetzt);
        geaendert = true;
      }
      continue;
    }
    // Das Team wartet auf eine Mini-Aufgabe
    if (r.aktion) {
      const lang = r.aktion.art === 'notruf' && !(STUFEN[r.nr] || {}).notrufKurz;
      if (jetzt - r.aktion.seit < (lang ? RETTUNG_NOTRUF_MS : RETTUNG_MS)) continue;
      const id = r.aktion.id, art = r.aktion.art;
      miniFertig(st, g, id, { fehler: 0 }, jetzt);
      r.rettungen = (r.rettungen || 0) + 1;
      notiz(g, 'mini:' + art, id);
      geaendert = true;
      continue;
    }
    // Ein Schritt oder eine Wendung ist zu lange dran
    const a = auftrag(r, g);
    if (!a || jetzt - a.seit < RETTUNG_MS) continue;
    const imTeam = (x) => x && g.mitglieder.includes(x) && r.rollen[x];
    let wer = a.art === 'ereignis' ? ereignisKandidaten(r, g).find(imTeam) : a.rolle === 'P' ? (r.hdm.person || personFuerRolle(r.rollen, 'D')) : personFuerRolle(r.rollen, a.rolle);
    if (wer && imTeam(wer) && r.frei[wer] > jetzt) continue;      // hat gerade „Verstanden“ getippt: gleich kommt der Knopf
    if (!imTeam(wer)) {
      if (a.art === 'ereignis') {                                 // niemand frei für die Wendung: Sie entfällt
        if (a.ereignis === 'wechsel') r.hdm.wechselGemacht = true; else r.angehoerigeGemacht = true;
        r.ereignis = null; r.seit = jetzt;
        notiz(g, 'wendung-entfaellt');
        geaendert = true;
        continue;
      }
      wer = imTeam(r.leitung) ? r.leitung : g.mitglieder.find(imTeam);   // zuständige Person nicht mehr im Team
      if (!wer) continue;
    }
    const e = spielen(st, wer, { typ: 'knopf', knopf: a.knopf, _rettung: true }, jetzt);
    if (e && e.ok && e.ergebnis === 'richtig') geaendert = true;
  }
  return geaendert;
}

/* ===================== Bots =====================
 * Ein Bot spielt ein Handy, wie ein Mensch es täte: mit Reaktionszeit (meist 4–9 Sekunden) und ab und zu einem Fehler:
 *   „Ergänzung“ (bot: 'fuell'): Die Lehrkraft füllt ein Team mit weniger als 4 Personen auf (Knopf „🤖 Bot dazu“).
 *   „Ersatz“ (bot: 'ersatz'): Ein Bot übernimmt das Handy einer Person, die ausfällt (Akku leer, muss gehen …).
 * Bots sind nie Teamleitung, solange ein Mensch im Team ist. Ist die Teamleitung ausgefallen, sagt der Bot die Aufgaben
 * auf den Handys des Teams an („🤖 …: „112 anrufen!““). Was ein Bot sagt, erscheint auf den Handys, denn er kann nicht sprechen.
 * Die Beamer-Seite stößt die Bots jede Sekunde an (Lehrkraft-Aktion „bots“). */
const BOT_NAMEN = ['Robo', 'Rita', 'Rudi', 'Rosa', 'Rolf', 'Ronja', 'Ralf', 'Rieke'];
export function istBot(st, id) { return !!(st.personen[id] && st.personen[id].bot); }
function botVerzug(text, min, spanne) { let h = 0; for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h = (h ^ (h >>> 15)) >>> 0; return min + (h % spanne); }
// Bots machen wenige Fehler, damit Teams mit Bot keinen Vorteil haben:
// etwa jeder 8. Knopf zuerst falsch, Notruf/AED manchmal mit einem Fehler, Drucktakt nicht perfekt, ab und zu eine kurze Pause.
export const BOT_FEHLER = { knopf: 12, mini: 25, pause: 10 };   // Prozent
export function botWuerfel(text, prozent) { return botVerzug(text, 0, 100) < prozent; }

export function botDazu(st, gruppenId, jetzt) {
  if (!st.rt || st.rt.laeuft) return false;
  const g = st.rt.gruppen.find((x) => x.id === gruppenId);
  if (!g || g.mitglieder.length >= 4) return false;
  const vergeben = new Set(Object.values(st.personen).map((p) => p.name));
  const name = (BOT_NAMEN.find((n) => !vergeben.has(n + ' 🤖')) || 'Bot' + Object.keys(st.personen).length) + ' 🤖';
  const id = 'bot' + Math.random().toString(36).slice(2, 12);
  st.personen[id] = { name, um: jetzt, bot: 'fuell' };
  g.mitglieder.push(id);
  if (st.rt.vorbereitet) rundeVorbereiten(st, st.rt.runde);   // Rollen neu verteilen
  return true;
}
function botWeg(st, id) {
  const p = st.personen[id];
  if (!p || p.bot !== 'fuell' || !st.rt || st.rt.laeuft) return false;
  delete st.personen[id];
  for (const g of st.rt.gruppen) g.mitglieder = g.mitglieder.filter((m) => m !== id);
  if (st.rt.vorbereitet) rundeVorbereiten(st, st.rt.runde);
  return true;
}
function botUmschalten(st, id, an) {
  const p = st.personen[id];
  if (!p || p.bot === 'fuell') return false;
  if (an) p.bot = 'ersatz'; else delete p.bot;
  return true;
}

// Alle fälligen Bot-Züge ausführen. Rückgabe: true, wenn sich etwas geändert hat.
export function botZug(st, jetzt) {
  if (!st.rt || !st.rt.laeuft) return false;
  let geaendert = false;
  for (const g of st.rt.gruppen) {
    const r = g.r;
    if (!r || r.start == null || r.ende) continue;
    const bot = (id) => istBot(st, id);
    const bots = g.mitglieder.filter(bot);
    if (!bots.length) continue;
    const name = (id) => (st.personen[id] ? st.personen[id].name : 'Bot');
    const sag = (id, text) => melden2(r, '🤖 ' + name(id).replace(/ 🤖$/, '') + ': „' + text + '“', 'ok');
    // Start: „Ich leite!“ – „Verstanden!“
    if (r.angetreten === false) {
      for (const b of bots) {
        if (r.rollen[b] === 'L' && !r.ichLeite && jetzt - r.start >= botVerzug(b + 'il', 2000, 2000)) { spielen(st, b, { typ: 'ichleite' }, jetzt); geaendert = true; }
        else if (r.rollen[b] !== 'L' && r.ichLeite && !r.bestaetigt[b] && jetzt - (r.ichLeiteUm || r.start) >= botVerzug(b + 'vs', 1500, 2000)) { spielen(st, b, { typ: 'verstanden' }, jetzt); geaendert = true; }
      }
      continue;
    }
    // Mini-Aufgaben eines Bots: nach angemessener Zeit fertig
    const miniFehler = (id, seit) => (botWuerfel(id + 'm' + seit, BOT_FEHLER.mini) ? 1 : 0);
    if (r.aktion && bot(r.aktion.id)) {
      const dauer = r.aktion.art === 'aed' ? 8000 : r.aktion.art === 'takt' ? 7000 : 14000;
      if (jetzt - r.aktion.seit >= dauer) { spielen(st, r.aktion.id, { typ: 'fertig', fehler: r.aktion.art === 'takt' ? 0 : miniFehler(r.aktion.id, r.aktion.seit) }, jetzt); geaendert = true; }
    }
    for (const id of Object.keys(r.laufend)) if (bot(id) && jetzt - r.laufend[id].seit >= 14000) { spielen(st, id, { typ: 'fertig', fehler: miniFehler(id, r.laufend[id].seit) }, jetzt); geaendert = true; }
    if (r.ende) continue;
    // Drücken: Bot drückt gleichmäßig im Takt
    const h = r.hdm;
    if (h.an && bot(h.person) && !h.haendeWeg && jetzt - (h.letzter || 0) >= 3000) {
      const ausrutscher = botWuerfel(h.person + 'p' + jetzt, BOT_FEHLER.pause);
      const e = spielen(st, h.person, { typ: 'drueck', n: 5, imZiel: 4, pauseMs: ausrutscher ? 1500 : 0, beruehrt: 0, freq: ausrutscher ? 96 : 112 }, jetzt);
      if (e.geaendert) geaendert = true;
    }
    if (r.aktion) continue;
    const a = auftrag(r, g);
    if (!a) continue;
    const key = a.art === 'ereignis' ? 'e' + a.seit : 's' + r.schritt + ':' + a.seit;
    // Teamleitung ist ein Bot: Ansage auf den Handys
    if (bot(r.leitung) && !zustaendig(r, g, r.leitung, a) && r.botAnsage !== key && jetzt - a.seit >= botVerzug(key, 1500, 1000)) {
      r.botAnsage = key;
      sag(r.leitung, (KNOEPFE[a.knopf].text.startsWith('„') ? KNOEPFE[a.knopf].text : KNOEPFE[a.knopf].text) + '!');
      geaendert = true;
    }
    // Wer ist dran? Bei Ereignissen haben Menschen Vorrang; ein Bot springt erst später ein.
    // Reaktionszeit wie bei Menschen: meist 4–9 s (also nicht immer der volle Tempo-Bonus)
    let wer = null, ab = 0;
    if (a.art === 'ereignis') {
      const kand = ereignisKandidaten(r, g).filter(bot);
      if (kand.length) { wer = kand[0]; ab = botVerzug(key + wer, 7000, 3000); }
    } else {
      const p = a.rolle === 'P' ? h.person : personFuerRolle(r.rollen, a.rolle);
      if (bot(p)) { wer = p; ab = botVerzug(key + wer, 4000, 5000) + (bot(r.leitung) ? 2000 : 0); }
    }
    if (!wer || jetzt - a.seit < ab) continue;
    // Ab und zu erst ein falscher Knopf (kostet wie bei Menschen 20 Punkte), dann nach 2–4 s der richtige
    r.botFehler = r.botFehler || {};
    const falsch = botWuerfel(key + wer + 'f', BOT_FEHLER.knopf) ? knoepfeAnzeigen(r, g, wer).find((k) => k !== a.knopf) : null;
    if (falsch && !r.botFehler[key]) {
      r.botFehler[key] = jetzt;
      if (r.rollen[wer] !== 'L') spielen(st, wer, { typ: 'verstanden' }, jetzt);
      spielen(st, wer, { typ: 'knopf', knopf: falsch }, jetzt);
      geaendert = true;
      continue;
    }
    if (r.botFehler[key] && jetzt - r.botFehler[key] < botVerzug(key + 'k2', 2000, 2000)) continue;
    if (r.rollen[wer] !== 'L') { spielen(st, wer, { typ: 'verstanden' }, jetzt); sag(wer, 'Verstanden!'); }
    spielen(st, wer, { typ: 'knopf', knopf: a.knopf }, jetzt);
    geaendert = true;
  }
  return geaendert;
}

// Daten eines Handys für spielen() prüfen (Worker und Testseiten)
export function aktionAusDaten(d) {
  const z = (w) => { const n = Number(w); return Number.isFinite(n) ? n : 0; };
  return { typ: String(d.typ || '').slice(0, 20), knopf: String(d.knopf || '').slice(0, 30), n: z(d.n), imZiel: z(d.imZiel), pauseMs: z(d.pauseMs), beruehrt: z(d.beruehrt), weiter: z(d.weiter), freq: z(d.freq), fehler: z(d.fehler) };
}

/* ===================== Ansichten ===================== */

export function rangliste(st) {
  if (!st.rt) return [];
  const zeilen = st.rt.gruppen.map((g) => {
    let punkte = 0, runden = 0, zeit = 0;
    const je = {};
    let fehler = 0;
    for (const nr of Object.keys(g.ergebnisse)) { if (Number(nr) === 0) continue; const e = g.ergebnisse[nr]; je[nr] = e; punkte += e.punkte || 0; zeit += e.zeit || 0; if (e.fertig) runden++; fehler += e.teile ? -(e.teile.fehler || 0) / 20 : 0; }
    return { id: g.id, runden, punkte, zeit, fehler, je };
  });
  // Gleiche Punkte: Es gewinnt das Team mit mehr geschafften Runden, dann mit der kürzeren Gesamtzeit (auf die Millisekunde), dann mit weniger falschen Knöpfen
  zeilen.sort((a, b) => (b.punkte - a.punkte) || (b.runden - a.runden) || (a.zeit - b.zeit) || (a.fehler - b.fehler));
  zeilen.forEach((z) => { z.gleichstand = zeilen.some((x) => x !== z && x.punkte === z.punkte); });
  return zeilen;
}

function rtFuerHandy(st, id, jetzt) {
  if (!st.rt) return null;
  const gi = st.rt.gruppen.findIndex((x) => x.mitglieder.includes(id));
  if (gi < 0) return { runde: st.rt.runde, laeuft: st.rt.laeuft, gruppe: null };
  const g = st.rt.gruppen[gi];
  const aus = {
    runde: st.rt.runde, laeuft: st.rt.laeuft, vorbereitet: st.rt.vorbereitet,
    gruppe: { id: g.id, ...team(g, gi), mitglieder: g.mitglieder.map((m) => ({ id: m, name: st.personen[m] ? st.personen[m].name : '?' })) },
    ergebnisse: g.ergebnisse,
  };
  const r = g.r;
  if (r && r.nr === st.rt.runde) {
    const schritte = schritteFuer(r.nr, g);
    const rolle = r.rollen[id];
    aus.r = {
      nr: r.nr, rolle, leitung: r.leitung,
      team: g.mitglieder.map((m) => ({ id: m, name: st.personen[m] ? st.personen[m].name : '?', rolle: r.rollen[m] })),
      knoepfe: knoepfeAnzeigen(r, g, id).map((k) => ({ k, text: KNOEPFE[k].text })),
      stufe: { nr: r.nr, name: (STUFEN[r.nr] || STUFEN[3]).name, text: (STUFEN[r.nr] || STUFEN[3]).text, nurNaechster: !!(STUFEN[r.nr] || {}).nurNaechster, probe: !!(STUFEN[r.nr] || {}).probe, notrufKurz: !!(STUFEN[r.nr] || {}).notrufKurz },
      frei: r.frei[id] || 0, start: r.start, ende: r.ende, punkte: punkteSumme(r), schritt: r.schritt, gesamt: schritte.length, botSpielt: istBot(st, id),
      meldungen: r.meldungen.slice(-6), aed: r.aed, seit: r.seit, abgebrochen: !!r.abgebrochen,
      angetreten: r.angetreten !== false, ichLeite: !!r.ichLeite, ichBestaetigt: !!(r.bestaetigt && r.bestaetigt[id]),
      offen: r.angetreten === false ? nochOffen(g).map((m) => (st.personen[m] ? st.personen[m].name : '?')) : [],
    };
    // Herzdruckmassage: Nur das Handy der Person, die drückt, zeigt die Druckfläche
    const h = r.hdm;
    aus.r.hdm = { an: h.an, ich: h.person === id, wer: h.person && st.personen[h.person] ? st.personen[h.person].name : null, haendeWeg: h.haendeWeg, pauseBis: h.pauseBis, weiterErlaubt: h.haendeWeg && weiterDran(r, g) };
    // Mini-Aufgabe dieses Handys (Notruf, AED)
    const meine = r.aktion && r.aktion.id === id ? r.aktion : r.laufend[id] || null;
    aus.r.mini = meine ? { art: meine.art, seit: meine.seit } : null;
    if (r.ende) aus.r.teile = punkteTeile(r);
    // Die Teamleitung sieht sofort, ob sie die Aufgabe ansagen oder selbst machen soll – aber nicht, wer sonst zuständig ist
    if (rolle === 'L' && r.start != null && !r.ende && r.angetreten !== false) {
      const auf = auftrag(r, g);
      if (r.aktion) aus.r.tipp = { ab: r.aktion.seit, text: KNOEPFE[r.aktion.knopf].text, warten: true };
      else if (auf) aus.r.tipp = { ab: auf.seit, text: KNOEPFE[auf.knopf].text, selbst: zustaendig(r, g, id, auf) };   // eigene Aufgabe: selbst machen
    }
    // Proberunde: Nach ein paar Sekunden zeigt das Handy der zuständigen Person, dass sie gemeint ist
    if ((STUFEN[r.nr] || {}).probe && rolle !== 'L' && r.start != null && !r.ende && r.angetreten !== false) {
      const auf = auftrag(r, g);
      aus.r.hilfe = { ab: auf ? auf.seit + PROBE_HILFE_MS : null, meins: !!(auf && !r.aktion && zustaendig(r, g, id, auf)) };
    }
  }
  return aus;
}

export function handyAnsicht(st, id, jetzt) {
  const p = st.personen[id];
  return {
    ok: true, typ: 'stand', jetzt,
    phase: st.phase, phasenNr: st.phasenNr,
    ich: p ? { name: p.name } : null,
    takt: { an: !!(st.takt && st.takt.an) },
    rt: st.phase === 'rt' || st.phase === 'rtergebnis' ? rtFuerHandy(st, id, jetzt) : null,
  };
}

export function beamerAnsicht(st, jetzt, online) {
  const personen = Object.keys(st.personen).map((id) => {
    const p = st.personen[id];
    return { id, name: p.name, bot: p.bot || null, tag: p.tag || null, takt: p.takt || null, o2: p.o2 || null, keineMedaille: !!p.keineMedaille, online: online ? online.has(id) : false, weg: istWeg(st, id, jetzt, online), zuletzt: p.da || p.um || 0 };
  });
  let rt = null;
  if (st.rt) {
    rt = {
      runde: st.rt.runde, laeuft: st.rt.laeuft, vorbereitet: st.rt.vorbereitet, startUm: st.rt.startUm,
      gruppen: st.rt.gruppen.map((g, i) => {
        const r = g.r && g.r.nr === st.rt.runde ? g.r : null;
        const gesamt = r ? schritteFuer(r.nr, g).length : 0;
        return {
          id: g.id, ...team(g, i), mitglieder: g.mitglieder, ergebnisse: g.ergebnisse,
          r: r ? {
            leitung: r.leitung, rollen: r.rollen, schritt: r.schritt, gesamt, start: r.start, angetreten: r.angetreten !== false, ichLeite: !!r.ichLeite,
            offen: r.angetreten === false ? nochOffen(g).map((m) => (st.personen[m] ? st.personen[m].name : '?')) : [],
            ende: r.ende, punkte: punkteSumme(r), fehler: r.fehler, zeiten: r.zeiten, aktuell: r.schritt < gesamt ? schritteFuer(r.nr, g)[r.schritt].knopf : null,
            hdm: { an: r.hdm.an, person: r.hdm.person, haendeWeg: r.hdm.haendeWeg, freq: r.hdm.freq },
            ereignis: r.ereignis ? r.ereignis.art : null, aktion: r.aktion ? { id: r.aktion.id, art: r.aktion.art } : null, laufend: Object.keys(r.laufend),
          } : null,
        };
      }),
      rangliste: rangliste(st),
    };
  }
  return { ok: true, typ: 'beamer', jetzt, phase: st.phase, phasenNr: st.phasenNr, takt: st.takt, jacke: st.jacke, personen, rt };
}

/* ===================== Lehrkraft ===================== */

// online: Kennungen der Handys, die gerade verbunden sind (nur für „einteilen“; ohne Angabe gelten alle als da)
export function lehrer(st, m, jetzt, online) {
  switch (m && m.typ) {
    case 'phase': {
      if (!PHASEN.includes(m.phase)) return false;
      st.phase = m.phase; st.phasenNr++;
      if (m.phase !== 'takt1') st.takt.an = false;
      if (m.phase === 'takt1') st.takt.an = true;
      return true;
    }
    case 'takt': st.takt.an = !!m.an; return true;
    case 'jacke': st.jacke = m.start ? { start: jetzt } : null; return true;
    case 'einteilen': einteilen(st, Object.keys(st.personen).filter((id) => !istWeg(st, id, jetzt, online))); return true;
    case 'verschieben': return verschieben(st, String(m.id || ''));
    case 'runde': return rundeVorbereiten(st, Number(m.nr));
    case 'start': return rundeStarten(st, jetzt);
    case 'stopp': return rundeBeenden(st, jetzt);
    case 'medaille': { const p = st.personen[String(m.id || '')]; if (!p) return false; p.keineMedaille = !!m.keine; return true; }
    case 'entfernen': return entfernen(st, String(m.id || ''), jetzt);
    case 'zusammen': return zusammenfuehren(st, String(m.id || ''), String(m.mit || ''), jetzt);
    case 'dazu': return dazuSetzen(st, String(m.id || ''));
    case 'botDazu': return botDazu(st, String(m.id || ''), jetzt);
    case 'botWeg': return botWeg(st, String(m.id || ''));
    case 'botAn': return botUmschalten(st, String(m.id || ''), true);
    case 'botAus': return botUmschalten(st, String(m.id || ''), false);
    case 'bots': { const b = botZug(st, jetzt); const f = rettungZug(st, jetzt); return b || f; }
    case 'abfrage': return true;
    default: return false;
  }
}
