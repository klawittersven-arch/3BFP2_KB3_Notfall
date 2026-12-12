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
  L: { name: 'Teamleitung', emoji: '🧭', kurz: 'Sie leiten das Team. Sie sagen allen mit Namen, was zu tun ist – und machen selbst: ansprechen, Atmung prüfen, beatmen.' },
  D: { name: 'Drücken', emoji: '🫀', kurz: 'Sie sind für die Herzdruckmassage zuständig.' },
  N: { name: 'Notruf', emoji: '📞', kurz: 'Sie rufen 112 an und holen den Rettungsdienst.' },
  A: { name: 'AED und Koffer', emoji: '⚡', kurz: 'Sie holen AED und Notfallkoffer und bedienen den AED.' },
  NA: { name: 'Notruf, AED und Koffer', emoji: '📞⚡', kurz: 'Sie rufen 112 an, holen AED und Notfallkoffer und bedienen den AED.' },
  H: { name: 'Helfer', emoji: '🤝', kurz: 'Sie helfen dort, wo die Teamleitung Sie braucht.' },
};

// Alle Knöpfe. falsch: true = gehört nicht in die Reanimation (kostet Strafsekunden).
export const KNOEPFE = {
  ansprechen: { text: 'Ansprechen und an den Schultern rütteln' },
  atmung: { text: 'Atmung prüfen (höchstens 10 Sekunden)' },
  beatmen: { text: '2 × beatmen mit Beutel und Maske' },
  notruf: { text: '112 anrufen' },
  einweisen: { text: 'Rettungsdienst an der Tür abholen' },
  uebernehmen: { text: 'Herzdruckmassage übernehmen (Wechsel)' },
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
  L: ['ansprechen', 'atmung', 'beatmen', 'puls_hand', 'oberkoerper', 'bz'],
  D: ['boden', 'platz', 'ziehen', 'hdm_start', 'weiterdruecken', 'einweisen', 'beine_hoch', 'seitenlage'],
  N: ['notruf', 'einweisen', 'uebernehmen', 'angehoerige', 'hausarzt', 'wasser'],
  A: ['aed_holen', 'aed_kleben', 'wegtreten', 'schock', 'doku', 'rr', 'fenster'],
  NA: ['notruf', 'einweisen', 'uebernehmen', 'aed_holen', 'aed_kleben', 'wegtreten', 'schock', 'doku', 'angehoerige', 'rr', 'fenster'],
  H: ['uebernehmen', 'begleiten', 'wasser', 'beine_hoch', 'fenster'],
};

// Schritte: rolle = wer drückt den Knopf. W = Wechsel (H, sonst N bzw. NA). nurMitH = Schritt fällt ohne Helfer weg.
// vorher = neue Lage, die alle sehen, sobald der Schritt dran ist. info = was danach passiert ist. aed = Anzeige des AED.
export const RUNDEN = [
  {
    nr: 1, ort: 'Zimmer von Frau Maler', person: 'Frau Maler', bild: 'bilder/rea/r1_zimmer.jpg',
    lage: 'Mittag im Pflegeheim Sonnenhalde. Frau Maler (71) liegt im Bett und reagiert nicht. Ihr Team ist im Zimmer.',
    schluss: 'Der Notarzt übernimmt. Jetzt kommt die Übergabe – auf Ihrem Arbeitsblatt.',
    schritte: [
      { rolle: 'L', knopf: 'ansprechen', info: 'Frau Maler reagiert nicht.' },
      { rolle: 'N', knopf: 'notruf', info: '{N} ruft 112 an. Rettungsdienst und Notarzt kommen.' },
      { rolle: 'A', knopf: 'aed_holen', info: '{A} holt AED und Notfallkoffer.' },
      { rolle: 'L', knopf: 'atmung', info: 'Keine normale Atmung – nur Schnappatmung. Das ist ein Kreislaufstillstand!' },
      { rolle: 'D', knopf: 'boden', info: 'Frau Maler liegt flach auf dem Boden – auf einer harten Unterlage.' },
      { rolle: 'D', knopf: 'hdm_start', info: '{D} drückt: 100–120 pro Minute, 5–6 cm tief.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske. Dann drückt {D} weiter.' },
      { rolle: 'A', knopf: 'aed_kleben', info: 'Der AED ist an. {D} drückt weiter, während {A} die Elektroden aufklebt.', aed: 'Analyse läuft. Patientin nicht berühren!' },
      { rolle: 'A', knopf: 'wegtreten', info: 'Niemand berührt Frau Maler.', aed: 'Kein Schock empfohlen. Beginnen Sie sofort mit der Herzdruckmassage.' },
      { rolle: 'D', knopf: 'weiterdruecken', info: '{D} drückt sofort weiter.' },
      { rolle: 'A', knopf: 'doku', info: '{A} holt die Pflegedokumentation für den Notarzt.' },
      { rolle: 'N', knopf: 'einweisen', info: '{N} holt den Notarzt an der Tür ab und bringt ihn ins Zimmer.' },
    ],
  },
  {
    nr: 2, ort: 'Speisesaal', person: 'Herr Brenner', bild: 'bilder/rea/r2_speisesaal.jpg',
    lage: 'Mittagessen im Speisesaal. Herr Brenner (84) sackt vom Stuhl und liegt auf dem Boden. Andere Bewohnerinnen und Bewohner schauen erschrocken.',
    schluss: 'Der Rettungsdienst übernimmt Herrn Brenner.',
    schritte: [
      { rolle: 'L', knopf: 'ansprechen', info: 'Herr Brenner reagiert nicht.' },
      { rolle: 'N', knopf: 'notruf', info: '{N} ruft 112 an. Der Rettungsdienst kommt.' },
      { rolle: 'A', knopf: 'aed_holen', info: '{A} holt AED und Notfallkoffer.' },
      { rolle: 'L', knopf: 'atmung', info: 'Herr Brenner atmet nicht normal. Kreislaufstillstand!' },
      { rolle: 'D', knopf: 'platz', info: 'Tisch und Stühle sind weg. Jetzt ist Platz zum Arbeiten.' },
      { rolle: 'H', knopf: 'begleiten', nurMitH: true, info: '{H} begleitet die anderen Bewohnerinnen und Bewohner aus dem Raum.' },
      { rolle: 'D', knopf: 'hdm_start', info: '{D} drückt: 100–120 pro Minute, 5–6 cm tief.' },
      { rolle: 'A', knopf: 'aed_kleben', info: 'Der AED ist an. {D} drückt weiter, während {A} die Elektroden aufklebt.', aed: 'Analyse läuft. Patient nicht berühren!' },
      { rolle: 'A', knopf: 'wegtreten', info: 'Niemand berührt Herrn Brenner.', aed: 'Schock empfohlen. Niemand berührt den Patienten! Drücken Sie die Schock-Taste.' },
      { rolle: 'A', knopf: 'schock', info: 'Der Schock ist abgegeben.', aed: 'Schock abgegeben. Beginnen Sie sofort mit der Herzdruckmassage.' },
      { rolle: 'D', knopf: 'weiterdruecken', info: '{D} drückt sofort weiter.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske.' },
      { rolle: 'N', knopf: 'einweisen', info: '{N} holt den Rettungsdienst an der Tür ab.' },
    ],
  },
  {
    nr: 3, ort: 'Bad von Frau Lutz', person: 'Frau Lutz', bild: 'bilder/rea/r3_bad.jpg',
    lage: 'Frau Lutz (79) liegt im kleinen Bad auf dem Boden. Es ist sehr eng.',
    schluss: 'Der Rettungsdienst übernimmt Frau Lutz.',
    schritte: [
      { rolle: 'L', knopf: 'ansprechen', info: 'Frau Lutz reagiert nicht.' },
      { rolle: 'N', knopf: 'notruf', info: '{N} ruft 112 an. Der Rettungsdienst kommt.' },
      { rolle: 'A', knopf: 'aed_holen', info: '{A} holt AED und Notfallkoffer.' },
      { rolle: 'L', knopf: 'atmung', info: 'Frau Lutz atmet nicht normal. Kreislaufstillstand!' },
      { rolle: 'D', knopf: 'ziehen', info: 'Frau Lutz liegt jetzt auf dem Flur. Dort ist Platz für alle.' },
      { rolle: 'D', knopf: 'hdm_start', info: '{D} drückt: 100–120 pro Minute, 5–6 cm tief.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske.' },
      { rolle: 'A', knopf: 'aed_kleben', info: 'Der AED ist an. {D} drückt weiter, während {A} die Elektroden aufklebt.', aed: 'Analyse läuft. Patientin nicht berühren!' },
      { rolle: 'A', knopf: 'wegtreten', info: 'Niemand berührt Frau Lutz.', aed: 'Schock empfohlen. Niemand berührt die Patientin! Drücken Sie die Schock-Taste.' },
      { rolle: 'A', knopf: 'schock', info: 'Der Schock ist abgegeben.', aed: 'Schock abgegeben. Beginnen Sie sofort mit der Herzdruckmassage.' },
      { rolle: 'W', knopf: 'uebernehmen', vorher: 'Wendung: 2 Minuten sind vorbei. {D} ist erschöpft. Die Herzdruckmassage muss jetzt gewechselt werden – ohne Pause!', info: '{W} übernimmt die Herzdruckmassage. {D} ruht sich kurz aus.' },
      { rolle: 'L', knopf: 'beatmen', info: '{L} beatmet 2-mal mit Beutel und Maske.' },
      { rolle: 'D', knopf: 'einweisen', info: '{D} holt den Rettungsdienst an der Tür ab.' },
    ],
  },
];

export const STRAFE_S = 10;          // falscher Knopf
export const FREIGABE_MS = 15000;    // so lange sind die Knöpfe nach „Verstanden“ offen
export const TIPP_NACH_MS = 15000;   // Tipp für die Teamleitung

/* ===================== Hilfen ===================== */

export function neuerStand() {
  return { v: VERSION, phase: 'start', phasenNr: 0, personen: {}, entfernt: {}, rt: null, takt: { an: false }, jacke: null };
}

function zufall(n) { return Math.floor(Math.random() * n); }
export function mischen(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = zufall(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const PHASEN = ['start', 'tag', 'takt1', 'takt2', 'taktergebnis', 'jacke', 'rt', 'rtergebnis', 'o2'];

/* ===================== Personen ===================== */

export function anmelden(st, id, name, bestaetigt, jetzt) {
  if (st.entfernt[id]) return { ok: false, grund: 'entfernt' };
  const klein = name.toLocaleLowerCase('de');
  const anderer = Object.keys(st.personen).find((pid) => pid !== id && String(st.personen[pid].name).toLocaleLowerCase('de') === klein);
  if (anderer && !bestaetigt) return { ok: false, grund: 'name', vorhanden: st.personen[anderer].name };
  const ziel = anderer || id;
  if (!st.personen[ziel]) {
    if (Object.keys(st.personen).length >= MAX_PERSONEN) return { ok: false, grund: 'voll' };
    st.personen[ziel] = { name, um: jetzt };
    if (st.rt && st.rt.gruppen.length) nachzuegler(st, ziel);
  }
  st.personen[ziel].um = jetzt;
  return { ok: true, geraeteId: ziel };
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
    const karte = zahl(m.karte, 0, 10), herzen = zahl(m.herzen, 0, 3);
    if (karte === null || herzen === null || !STATUS.includes(m.status)) return false;
    const alt = p.tag || {};
    if (alt.status === 'fertig' && m.status !== 'fertig') { p.tag = { ...alt, um: jetzt }; return true; }   // Stand geht nie zurück
    p.tag = { karte, herzen, status: m.status, um: jetzt, fertigUm: alt.fertigUm || (m.status === 'fertig' ? jetzt : null), fehler: alt.fehler || {} };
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
  const reihe = mischen(ids);
  const groessen = gruppenGroessen(reihe.length);
  const gruppen = [];
  let pos = 0;
  const tiere = mischen(TIERE.map((t, i) => i));
  groessen.forEach((gr, i) => { gruppen.push({ id: BUCHSTABEN[i], tier: tiere[i], mitglieder: reihe.slice(pos, pos + gr), leitungen: [], ergebnisse: {}, r: null }); pos += gr; });
  st.rt = { gruppen, runde: 0, laeuft: false, startUm: null, vorbereitet: false };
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
function rollenVerteilen(g) {
  const m = g.mitglieder.slice();
  if (!m.length) return null;
  const nochNicht = m.filter((x) => !g.leitungen.includes(x));
  const leitung = (nochNicht.length ? nochNicht : m)[zufall((nochNicht.length ? nochNicht : m).length)];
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
  if (rolle === 'D' && !ids.includes('N') && !ids.includes('NA') && !ids.includes('A')) liste = liste.concat(['notruf', 'aed_holen', 'aed_kleben', 'wegtreten', 'schock', 'doku', 'uebernehmen']);
  if (rolle === 'L' && ids.length === 1) liste = Object.keys(KNOEPFE);
  return mischen(Array.from(new Set(liste)));
}

function schritteFuer(runde, g) {
  const mitH = Object.values(g.r.rollen).includes('H');
  return RUNDEN[runde - 1].schritte.filter((s) => !s.nurMitH || mitH);
}

export function rundeVorbereiten(st, nr) {
  if (!st.rt || nr < 1 || nr > RUNDEN.length) return false;
  st.rt.runde = nr; st.rt.laeuft = false; st.rt.startUm = null; st.rt.vorbereitet = true;
  for (const g of st.rt.gruppen) {
    const v = rollenVerteilen(g);
    if (!v) { g.r = null; continue; }
    const knoepfe = {};
    for (const id of Object.keys(v.rollen)) knoepfe[id] = knoepfeFuer(v.rollen[id], v.rollen);
    g.r = { nr, leitung: v.leitung, rollen: v.rollen, knoepfe, schritt: 0, start: null, ende: null, straf: 0, frei: {}, meldungen: [], aed: null, seit: null, fehler: {}, zeiten: {}, ichLeite: false, bestaetigt: {}, angetreten: false };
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
      g.ergebnisse[g.r.nr] = { zeit: jetzt - g.r.start, straf: g.r.straf, fertig: false, schritte: g.r.schritt };
      g.r.ende = jetzt; g.r.abgebrochen = true;
    }
  }
  return true;
}

function namenErsetzen(text, st, g) {
  return String(text).replace(/\{([LDNAHW])\}/g, (_, r) => {
    const id = personFuerRolle(g.r.rollen, r);
    return id && st.personen[id] ? st.personen[id].name : (r === 'L' ? 'Die Teamleitung' : 'Jemand');
  });
}

function lageMelden(st, g) {
  const sch = schritteFuer(g.r.nr, g)[g.r.schritt];
  if (sch && sch.vorher) g.r.meldungen.push({ text: namenErsetzen(sch.vorher, st, g), art: 'wendung' });
}

// Aktion eines Handys im Rea-Team: { typ: 'verstanden' } oder { typ: 'knopf', knopf }
export function spielen(st, id, a, jetzt) {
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
      if (!r.ichLeite) { r.ichLeite = true; r.meldungen.push({ text: name + ': „Ich leite!“', art: 'wendung' }); }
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
  if (a.typ !== 'knopf' || !KNOEPFE[a.knopf] || !r.knoepfe[id] || !r.knoepfe[id].includes(a.knopf)) return { ok: false, grund: 'ungueltig' };
  if (rolle !== 'L' && !(r.frei[id] > jetzt)) return { ok: true, ergebnis: 'gesperrt' };
  const schritte = schritteFuer(r.nr, g);
  const sch = schritte[r.schritt];
  const richtigePerson = sch ? personFuerRolle(r.rollen, sch.rolle) : null;
  if (rolle !== 'L') r.frei[id] = 0;          // nach jedem Knopf wieder sperren (neue Anweisung abwarten)
  if (sch && sch.knopf === a.knopf && richtigePerson === id) {
    r.zeiten[r.schritt] = jetzt - r.seit;
    if (sch.aed) r.aed = sch.aed;
    r.meldungen.push({ text: namenErsetzen(sch.info, st, g), art: 'ok' });
    if (r.meldungen.length > 30) r.meldungen.splice(0, r.meldungen.length - 30);
    r.schritt++;
    r.seit = jetzt;
    if (r.schritt >= schritte.length) {
      r.ende = jetzt;
      g.ergebnisse[r.nr] = { zeit: jetzt - r.start, straf: r.straf, fertig: true, schritte: schritte.length };
      return { ok: true, ergebnis: 'richtig', fertig: true };
    }
    lageMelden(st, g);
    return { ok: true, ergebnis: 'richtig' };
  }
  r.straf += STRAFE_S;
  r.fehler[r.schritt] = (r.fehler[r.schritt] || 0) + 1;
  const knopf = KNOEPFE[a.knopf];
  r.meldungen.push({ text: (st.personen[id] ? st.personen[id].name : 'Jemand') + ': „' + knopf.text + '“ – ' + (knopf.falsch ? 'das hilft hier nicht.' : 'das ist jetzt nicht dran.') + ' +' + STRAFE_S + ' s', art: 'falsch' });
  return { ok: true, ergebnis: 'falsch', falscherKnopf: !!knopf.falsch };
}

/* ===================== Ansichten ===================== */

export function rangliste(st) {
  if (!st.rt) return [];
  const zeilen = st.rt.gruppen.map((g) => {
    let summe = 0, runden = 0;
    const je = {};
    for (const nr of Object.keys(g.ergebnisse)) { const e = g.ergebnisse[nr]; je[nr] = e; if (e.fertig) { summe += e.zeit + e.straf * 1000; runden++; } else summe += 10 * 60000; }
    return { id: g.id, runden, summe, je };
  });
  zeilen.sort((a, b) => (b.runden - a.runden) || (a.summe - b.summe));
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
    const sch = schritte[r.schritt];
    const rolle = r.rollen[id];
    aus.r = {
      nr: r.nr, rolle, leitung: r.leitung,
      team: g.mitglieder.map((m) => ({ id: m, name: st.personen[m] ? st.personen[m].name : '?', rolle: r.rollen[m] })),
      knoepfe: (r.knoepfe[id] || []).map((k) => ({ k, text: KNOEPFE[k].text })),
      frei: r.frei[id] || 0, start: r.start, ende: r.ende, straf: r.straf, schritt: r.schritt, gesamt: schritte.length,
      meldungen: r.meldungen.slice(-6), aed: r.aed, seit: r.seit, abgebrochen: !!r.abgebrochen,
      angetreten: r.angetreten !== false, ichLeite: !!r.ichLeite, ichBestaetigt: !!(r.bestaetigt && r.bestaetigt[id]),
      offen: r.angetreten === false ? nochOffen(g).map((m) => (st.personen[m] ? st.personen[m].name : '?')) : [],
    };
    // Die Teamleitung sieht sofort, was jetzt anzusagen ist – aber nicht, wer zuständig ist
    if (rolle === 'L' && sch && r.start != null && !r.ende && r.angetreten !== false) {
      const wer = personFuerRolle(r.rollen, sch.rolle);
      aus.r.tipp = { ab: r.seit, selbst: wer === id, text: KNOEPFE[sch.knopf].text };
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
    return { id, name: p.name, tag: p.tag || null, takt: p.takt || null, o2: p.o2 || null, keineMedaille: !!p.keineMedaille, online: online ? online.has(id) : false };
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
          r: r ? { leitung: r.leitung, rollen: r.rollen, schritt: r.schritt, gesamt, start: r.start, angetreten: r.angetreten !== false, ichLeite: !!r.ichLeite, offen: r.angetreten === false ? nochOffen(g).map((m) => (st.personen[m] ? st.personen[m].name : '?')) : [], ende: r.ende, straf: r.straf, fehler: r.fehler, zeiten: r.zeiten, aktuell: r.schritt < gesamt ? schritteFuer(r.nr, g)[r.schritt].knopf : null } : null,
        };
      }),
      rangliste: rangliste(st),
    };
  }
  return { ok: true, typ: 'beamer', jetzt, phase: st.phase, phasenNr: st.phasenNr, takt: st.takt, jacke: st.jacke, personen, rt };
}

/* ===================== Lehrkraft ===================== */

export function lehrer(st, m, jetzt) {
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
    case 'einteilen': einteilen(st, Object.keys(st.personen)); return true;
    case 'verschieben': return verschieben(st, String(m.id || ''));
    case 'runde': return rundeVorbereiten(st, Number(m.nr));
    case 'start': return rundeStarten(st, jetzt);
    case 'stopp': return rundeBeenden(st, jetzt);
    case 'medaille': { const p = st.personen[String(m.id || '')]; if (!p) return false; p.keineMedaille = !!m.keine; return true; }
    case 'entfernen': return entfernen(st, String(m.id || ''), jetzt);
    case 'abfrage': return true;
    default: return false;
  }
}
