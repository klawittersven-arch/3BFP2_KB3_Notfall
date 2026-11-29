// Baut docs/inhalte.js (Texte der App) aus inhalt_gruppen.js – derselben Quelle wie die Arbeitsblätter.
//   node werkzeuge/inhalte_bauen.js
const fs = require('fs');
const path = require('path');
const { BEGRIFFE, VORTRAG, GRUPPEN, EINZEL, SICHERUNG } = require('./inhalt_gruppen');

const EINSTIEG = [
  { id: 'E1', text: 'Ein Bewohner verschluckt sich beim Essen und bekommt keine Luft. Der Rettungsdienst kommt.', r: 'N', erkl: 'Ein Mensch ist in Lebensgefahr – die normale Hilfe reicht aus.' },
  { id: 'E2', text: 'Ein Reisebus verunglückt: 35 Menschen sind verletzt. Die Kliniken der Region nehmen alle auf.', r: 'G', erkl: 'Viele Verletzte gleichzeitig, aber die Infrastruktur funktioniert: Großschadensereignis (MANV).' },
  { id: 'E3', text: 'Hochwasser in mehreren Landkreisen. Der Strom fällt tagelang aus. Hilfe kommt aus anderen Bundesländern.', r: 'K', erkl: 'Die Mittel der Region reichen nicht – Hilfe von außen ist nötig: Katastrophe.' },
];
const ANTWORTEN = { N: 'Notfall', G: 'Großschadensereignis (MANV)', K: 'Katastrophe' };

const ZUSATZ = [
  { f: 'Ein Brand im eigenen Pflegeheim ist …', a: ['ein internes Schadensereignis.', 'immer eine Katastrophe.', 'ein MANV.'], r: 0 },
  { f: 'Was bedeutet SK II (gelb)?', a: ['schwer verletzt – dringliche Behandlung', 'vital bedroht – Sofortbehandlung', 'leicht verletzt – nicht dringlich'], r: 0 },
  { f: 'Wofür steht das G in der GAMS-Regel?', a: ['Gefahren erkennen', 'Gruppen bilden', 'Grün markieren'], r: 0 },
  { f: 'Ein Reporter ruft an. Was tun Sie?', a: ['An die Leitung verweisen', 'Selbst Auskunft geben', 'Fotos schicken'], r: 0 },
  { f: 'Was gilt beim Brand für die Türen?', a: ['Schließen – sonst breitet sich der Rauch aus.', 'Offen lassen, damit der Rauch abzieht.', 'Aushängen.'], r: 0 },
  { f: 'Was ist das Ziel der Sichtung beim MANV?', a: ['Möglichst viele Menschen sollen überleben.', 'Wer zuerst kommt, wird zuerst behandelt.', 'Alle werden gleichzeitig behandelt.'], r: 0 },
  { f: 'Wann ist ein Ereignis eine Katastrophe?', a: ['Wenn die Mittel der Region nicht reichen und Hilfe von außen nötig ist.', 'Sobald mehr als zehn Menschen verletzt sind.', 'Immer, wenn es brennt.'], r: 0 },
  { f: 'Was brauchen Menschen mit Demenz bei einer Räumung?', a: ['Eine Begleitperson – nicht allein lassen.', 'Eine schriftliche Anleitung.', 'Nichts – sie gehen allein.'], r: 0 },
  { f: 'Wann wird die Sichtung wiederholt?', a: ['Wenn sich der Zustand oder die Hilfe vor Ort ändert.', 'Nie.', 'Erst am nächsten Tag.'], r: 0 },
  { f: 'Was ist der richtige Weg bei einer Räumung?', a: ['Zuerst waagerecht hinter die nächste Brandschutztür.', 'Immer sofort mit dem Aufzug nach unten.', 'Über das Fenster nach draußen.'], r: 0 },
];

// Schutz gegen Raten (wie im ILS und in der KB-I-Stunde)
const SCHUTZ = { leben: 2, lesepauseSek: 20, minSek: 1, jeWortSek: 0.15, maxSek: 8, warnungen: 3, warnPauseSek: 15, sperreNachFehlerSek: 3 };

const daten = {
  begriffe: BEGRIFFE, vortrag: VORTRAG, einstieg: EINSTIEG, antworten: ANTWORTEN, zusatz: ZUSATZ, schutz: SCHUTZ,
  sicherung: SICHERUNG,
  einzel: EINZEL,
  gruppen: GRUPPEN.map((g) => ({
    id: g.id, emoji: g.emoji, farbe: '#' + g.farbe, hell: '#' + g.hell, titel: g.titel, nurGross: !!g.nurGross,
    vortragLoesung: g.vortragLoesung,
    check: g.check.map((c, i) => ({ id: g.id.toLowerCase() + (i + 1), f: c.f, a: c.a, r: c.r })),
  })),
};
const ziel = path.join(__dirname, '..', 'docs', 'inhalte.js');
fs.writeFileSync(ziel, '/* Automatisch erzeugt aus werkzeuge/inhalt_gruppen.js – nicht von Hand ändern (node werkzeuge/inhalte_bauen.js). */\nwindow.KB3 = ' + JSON.stringify(daten, null, 1) + ';\n');
console.log('geschrieben:', ziel);
