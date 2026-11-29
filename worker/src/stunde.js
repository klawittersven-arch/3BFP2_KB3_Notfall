/* KB III · Woche 6 „Wer zuerst?“ – Stundenlogik ohne Speicher (testbar mit node).
 *
 * Gruppen: Vierergruppen mit Themen-Buchstaben A–F. Welche Buchstaben es gibt, legt die Lehrkraft fest
 * (Klasse mit 6 Gruppen: A–F · Klasse mit 5 Gruppen: ohne D). Reichen die Personen nicht für alle Themen,
 * werden die Themen in dieser Reihenfolge vergeben: A (KA-Bezug Räumung) – C – E – B – F – D.
 */

export const FOLIEN = ['willkommen', 'einstieg', 'gruppen', 'arbeit', 'vortrag', 'kriterien', 'kommunikation', 'einzel', 'ende'];
export const FOLIE_MUSTER = /^(willkommen|einstieg|gruppen|arbeit|vortrag|kriterien|kommunikation|einzel|ende)$/;
export const ALLE_BUCHSTABEN = ['A', 'B', 'C', 'D', 'E', 'F'];
export const VORRANG = ['A', 'C', 'E', 'B', 'F', 'D'];
export const GRUPPEN_GROESSE = 4;
export const STATUS_FELDER = ['abgeholt', 'fertig', 'bereit'];

export function neueStunde() {
  return { folie: 'willkommen', schritt: 0, uhr: null, version: 1, themen: ALLE_BUCHSTABEN.slice() };
}

export function themenPruefen(t) {
  if (!Array.isArray(t) || !t.length || t.length > 6) return null;
  const aus = [];
  for (const b of t) {
    const x = String(b);
    if (!ALLE_BUCHSTABEN.includes(x) || aus.includes(x)) return null;
    aus.push(x);
  }
  return ALLE_BUCHSTABEN.filter((b) => aus.includes(b));
}

// Uhr: { start, dauer } in ms, oder null (aus)
export function uhrPruefen(u, jetzt) {
  if (u === null) return null;
  if (!u || typeof u !== 'object') return undefined;
  const dauer = Number(u.dauer);
  if (!Number.isInteger(dauer) || dauer < 10000 || dauer > 60 * 60000) return undefined;
  return { start: jetzt, dauer };
}

function mischen(a, zufall = Math.random) {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

// Wie viele Gruppen bei n Personen? Möglichst Vierergruppen, höchstens so viele wie Themen, mindestens Dreier.
export function gruppenZahl(n, themen) {
  if (n <= 0) return 0;
  let k = Math.round(n / GRUPPEN_GROESSE);
  k = Math.max(1, Math.min(k, themen.length));
  while (k > 1 && Math.floor(n / k) < 3) k--;
  return k;
}

// Teilt Personen zufällig ein → { buchstaben: [...], mitglied: { id: 'A' }, status: { A: { abgeholt, fertig, bereit } } }
export function einteilen(ids, themen, zufall = Math.random) {
  const k = gruppenZahl(ids.length, themen);
  const buchstaben = VORRANG.filter((b) => themen.includes(b)).slice(0, k).sort();
  const gemischt = mischen(ids, zufall);
  const mitglied = {};
  gemischt.forEach((id, i) => { mitglied[id] = buchstaben[i % buchstaben.length]; });
  const status = {};
  for (const b of buchstaben) status[b] = { abgeholt: 0, fertig: 0, bereit: 0 };
  return { buchstaben, mitglied, status };
}

export function mitglieder(g, b) {
  return g ? Object.keys(g.mitglied).filter((id) => g.mitglied[id] === b) : [];
}

// Nachzügler kommt in die kleinste Gruppe
export function nachzueglerEinteilen(g, id) {
  if (!g || !g.buchstaben.length || g.mitglied[id]) return false;
  let beste = g.buchstaben[0];
  for (const b of g.buchstaben) if (mitglieder(g, b).length < mitglieder(g, beste).length) beste = b;
  g.mitglied[id] = beste;
  return true;
}

// Person in die nächste Gruppe schieben (Klick auf den Namen am Beamer)
export function verschieben(g, id) {
  if (!g || !g.mitglied[id]) return false;
  const i = g.buchstaben.indexOf(g.mitglied[id]);
  g.mitglied[id] = g.buchstaben[(i + 1) % g.buchstaben.length];
  return true;
}

export function entfernen(g, id) {
  if (!g || !g.mitglied[id]) return false;
  delete g.mitglied[id];
  return true;
}

export function statusSetzen(g, b, feld, wert, jetzt) {
  if (!g || !g.status[b] || !STATUS_FELDER.includes(feld)) return false;
  g.status[b][feld] = wert ? jetzt : 0;
  // Reihenfolge der Schritte einhalten: wer „fertig“ zurücknimmt, ist auch nicht „bereit“
  if (!wert && feld === 'abgeholt') { g.status[b].fertig = 0; g.status[b].bereit = 0; }
  if (!wert && feld === 'fertig') g.status[b].bereit = 0;
  if (wert && feld === 'fertig' && !g.status[b].abgeholt) g.status[b].abgeholt = jetzt;
  if (wert && feld === 'bereit') { g.status[b].fertig = g.status[b].fertig || jetzt; g.status[b].abgeholt = g.status[b].abgeholt || jetzt; }
  return true;
}

// Was ein Handy über seine Gruppe erfährt (nur Vornamen der eigenen Gruppe)
export function gruppeFuerHandy(g, id, namen, checks) {
  if (!g || !g.mitglied[id]) return null;
  const b = g.mitglied[id];
  const ids = mitglieder(g, b);
  return {
    buchstabe: b,
    mitglieder: ids.map((x) => ({ name: namen[x] || '?', ich: x === id, check: x.startsWith('oh') ? 'ohne' : ((checks[x] && checks[x].status) || 'offen') })),
    status: g.status[b],
  };
}

export function alleBereit(g) {
  return !!g && g.buchstaben.length > 0 && g.buchstaben.every((b) => g.status[b] && g.status[b].bereit);
}
