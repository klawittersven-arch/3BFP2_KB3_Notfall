/* Rea-Team: Failsafe – kein Team hängt länger als RETTUNG_MS an derselben Stelle.
 * node tests/rettung.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
globalThis.WebSocketRequestResponsePair = class {};
const R = await import('../docs/rea-spiel.js');
const { ReaRaum } = await import('../worker/src/rea.js');
const { neuerSpeicher } = await import('./speicher.mjs');

let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
const T = R.RETTUNG_MS;

function klasse(n, nr, t0 = 1000) {
  const st = R.neuerStand();
  for (let i = 0; i < n; i++) R.anmelden(st, 'rett' + String(i).padStart(6, '0'), 'P' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  R.lehrer(st, { typ: 'runde', nr }, t0); R.lehrer(st, { typ: 'start' }, t0);
  return { st, g: st.rt.gruppen[0] };
}
const tick = (st, t) => R.lehrer(st, { typ: 'bots' }, t);   // so stößt der Beamer jede Sekunde an
function angetreten(st, g, t) {
  R.spielen(st, g.r.leitung, { typ: 'ichleite' }, t);
  for (const m of g.mitglieder) if (m !== g.r.leitung) R.spielen(st, m, { typ: 'verstanden' }, t);
}

/* ---------- Start: „Ich leite!“ fehlt, dann fehlt ein „Verstanden!“ ---------- */
{
  const { st, g } = klasse(4, 1, 1000);
  pruefe(!tick(st, 1000 + T - 1000), 'Start: vor 30 s keine Hilfe');
  pruefe(tick(st, 1000 + T) && g.r.ichLeite, 'Start: nach 30 s ohne „Ich leite!“ übernimmt der Failsafe');
  pruefe(g.r.meldungen.some((m) => m.text.includes('„Ich leite!“')), 'Start: Meldung wie sonst auch');
  const andere = g.mitglieder.filter((m) => m !== g.r.leitung);
  R.spielen(st, andere[0], { typ: 'verstanden' }, 1000 + T + 2000);
  R.spielen(st, andere[1], { typ: 'verstanden' }, 1000 + T + 3000);
  pruefe(!tick(st, 1000 + 2 * T - 1000) && g.r.angetreten === false, 'Start: ein „Verstanden!“ fehlt, vor 30 s keine Hilfe');
  pruefe(tick(st, 1000 + 2 * T) && g.r.angetreten === true, 'Start: nach 30 s ohne „Verstanden!“ geht es los');
  pruefe(R.punkteSumme(g.r) === 0, 'Start: keine Punkte und keine Strafe');
}

/* ---------- Schritt hängt: ohne Punkte weiter, später Klick ohne Strafe ---------- */
{
  const { st, g } = klasse(4, 1, 0);
  angetreten(st, g, 100);
  const r = g.r;
  R.spielen(st, r.leitung, { typ: 'knopf', knopf: 'ansprechen' }, 2000);   // Schritt 1 richtig
  const punkte = R.punkteSumme(r), seit = r.seit;
  const n = R.personFuerRolle(r.rollen, 'N');
  pruefe(r.schritt === 1 && R.aktuellerAuftrag(st, g).knopf === 'notruf', 'Schritt 2 (Notruf) ist dran');
  pruefe(!tick(st, seit + T - 1), 'Schritt: vor 30 s keine Hilfe');
  // Tom hat gerade „Verstanden“ getippt: Der Failsafe wartet, bis die Freigabe abgelaufen ist
  R.spielen(st, n, { typ: 'verstanden' }, seit + T - 500);
  pruefe(!tick(st, seit + T + 1000) && r.schritt === 1, 'Schritt: Person hat gerade „Verstanden“ getippt → noch keine Hilfe');
  const t2 = seit + T - 500 + R.FREIGABE_MS + 10;
  pruefe(tick(st, t2) && !r.aktion, 'Schritt: danach hilft der Failsafe (Notruf in Runde 1 ohne Warten auf das Gespräch)');
  pruefe(r.schritt === 2, 'Schritt: weiter zu Schritt 3');
  pruefe(R.punkteSumme(r) === punkte, 'Schritt: keine Punkte für den Failsafe');
  pruefe(r.meldungen.some((m) => m.text.includes('Notruf ist abgesetzt')), 'Schritt: Meldung wie sonst auch');
  R.spielen(st, n, { typ: 'verstanden' }, t2 + 1000);
  const spaet = R.spielen(st, n, { typ: 'knopf', knopf: 'notruf' }, t2 + 1500);
  pruefe(spaet.ergebnis === 'richtig' && spaet.plus === 0 && R.punkteSumme(r) === punkte, 'später Klick der Person: „richtig“, ohne Punkte und ohne Strafe');
  pruefe(r.rettungen === 1, 'Failsafe-Hilfen werden gezählt');
}

/* ---------- Mini-Aufgabe, auf die das Team wartet: AED 30 s, Notruf-Gespräch 90 s, Proberunde-Notruf 30 s ---------- */
{
  const { st, g } = klasse(4, 1, 0);
  angetreten(st, g, 100);
  const r = g.r;
  let t = 1000;
  // Bis zum Notruf spielen, Notruf antippen (Runde 1: Team wartet), aber nicht fertig machen
  R.spielen(st, r.leitung, { typ: 'knopf', knopf: 'ansprechen' }, t);
  const n = R.personFuerRolle(r.rollen, 'N');
  R.spielen(st, n, { typ: 'verstanden' }, t += 1000); R.spielen(st, n, { typ: 'knopf', knopf: 'notruf' }, t);
  pruefe(r.aktion && r.aktion.art === 'notruf', 'Runde 1: Team wartet auf das Notruf-Gespräch');
  pruefe(!tick(st, t + T + 5000) && r.aktion, 'Notruf-Gespräch: nach 35 s noch keine Hilfe (5 Fragen brauchen Zeit)');
  pruefe(tick(st, t + R.RETTUNG_NOTRUF_MS) && !r.aktion && r.schritt === 2, 'Notruf-Gespräch: nach 90 s gilt es als erledigt');
  // AED holen, atmung, boden, hdm_start, beatmen richtig – dann AED kleben ohne fertig
  t += R.RETTUNG_NOTRUF_MS;
  for (let i = 0; i < 20 && R.aktuellerAuftrag(st, g) && R.aktuellerAuftrag(st, g).knopf !== 'aed_kleben'; i++) {
    const a = R.aktuellerAuftrag(st, g);
    t += 1000;
    if (r.rollen[a.person] !== 'L') R.spielen(st, a.person, { typ: 'verstanden' }, t);
    R.spielen(st, a.person, { typ: 'knopf', knopf: a.knopf }, t);
  }
  const a = R.aktuellerAuftrag(st, g);
  R.spielen(st, a.person, { typ: 'verstanden' }, t += 1000); R.spielen(st, a.person, { typ: 'knopf', knopf: 'aed_kleben' }, t);
  pruefe(r.aktion && r.aktion.art === 'aed', 'AED: Team wartet auf die Elektroden');
  pruefe(tick(st, t + T) && !r.aktion && r.hdm.haendeWeg, 'AED: nach 30 s gelten die Elektroden als geklebt (Analyse: Hände weg)');
  // Proberunde: Notruf nur wählen → 30 s
  const p = klasse(4, 0, 0);
  angetreten(p.st, p.g, 100);
  R.spielen(p.st, p.g.r.leitung, { typ: 'knopf', knopf: 'ansprechen' }, 500);
  const pn = R.personFuerRolle(p.g.r.rollen, 'N');
  R.spielen(p.st, pn, { typ: 'verstanden' }, 600); R.spielen(p.st, pn, { typ: 'knopf', knopf: 'notruf' }, 700);
  pruefe(tick(p.st, 700 + T) && !p.g.r.aktion, 'Proberunde: 112 wählen gilt nach 30 s als erledigt');
}

/* ---------- Wendung ohne freie Person entfällt ---------- */
{
  const { st, g } = klasse(4, 2, 0);
  angetreten(st, g, 100);
  const r = g.r;
  r.ereignis = { art: 'angehoerige', knopf: 'betreuen', seit: 1000 };
  for (const m of g.mitglieder) if (r.rollen[m] !== 'L') r.laufend[m] = { knopf: 'notruf', art: 'notruf', seit: 1000 };
  pruefe(tick(st, 1000 + T) && !r.ereignis && r.angehoerigeGemacht, 'Wendung: niemand frei → entfällt nach 30 s');
}

/* ---------- Niemand tippt etwas: Jede Runde endet trotzdem (3er-, 4er- und 5er-Teams, alle Runden) ---------- */
for (const n of [3, 4, 5]) {
  const st = R.neuerStand();
  for (let i = 0; i < n; i++) R.anmelden(st, 'still' + n + String(i).padStart(5, '0'), 'S' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  for (let nr = 0; nr <= 3; nr++) {
    const t0 = 1e6 * (nr + 1);
    R.lehrer(st, { typ: 'runde', nr }, t0); R.lehrer(st, { typ: 'start' }, t0);
    const g = st.rt.gruppen[0];
    let t = t0;
    while (!g.r.ende && t - t0 < 15 * 60000) { t += 1000; tick(st, t); }
    const dauer = (t - t0) / 1000, schritte = R.rundeDaten(nr).schritte.length;
    pruefe(!!g.r.ende && g.ergebnisse[nr].fertig, n + 'er-Team, ' + (nr ? 'Runde ' + nr : 'Proberunde') + ': endet auch ohne einen Klick (' + Math.round(dauer) + ' s)');
    const wendungen = (R.STUFEN[nr] || {}).angehoerige ? 1 : 0;   // Angehörige (Runde 2 und 3) sind eine Stelle mehr
    if (process.env.ZEIGEN) console.log('   ', n, nr, Math.round(dauer), 's, Stellen:', schritte + 2 + wendungen);
    pruefe(dauer <= (schritte + 2 + wendungen) * T / 1000 + 5, n + 'er-Team, ' + (nr ? 'Runde ' + nr : 'Proberunde') + ': höchstens 30 s je Stelle');
    pruefe(g.ergebnisse[nr].punkte === 50 && g.ergebnisse[nr].rettungen >= 3, 'ohne Klick: nur die 50 Punkte für „Runde geschafft“, keine Aufgabenpunkte');
    R.lehrer(st, { typ: 'stopp' }, t);
  }
}

/* ---------- Zuständige Person wurde entfernt ---------- */
{
  const { st, g } = klasse(4, 1, 0);
  angetreten(st, g, 100);
  R.spielen(st, g.r.leitung, { typ: 'knopf', knopf: 'ansprechen' }, 1000);
  const n = R.personFuerRolle(g.r.rollen, 'N');
  R.lehrer(st, { typ: 'entfernen', id: n }, 1500);
  pruefe(tick(st, 1000 + T) && g.r.schritt === 2, 'entfernte Person: Schritt wird trotzdem erledigt');
}

/* ---------- Durable Object: Takt des Beamers speichert und benachrichtigt ---------- */
{
  const echt = Date.now;
  let uhr = echt();
  Date.now = () => uhr;
  const raum = new ReaRaum({ storage: neuerSpeicher(), getWebSockets: () => [], setWebSocketAutoResponse: () => {} }, {});
  const S = R.KLASSEN_SCHLUESSEL;
  await raum.sicherstellen('k1', S, R.KLASSEN_DAUER_MS);
  for (let i = 0; i < 4; i++) await raum.anmelden('dorett' + i + '0000', 'D' + i, false);
  await raum.lehrer(S, { typ: 'phase', phase: 'rt' }); await raum.lehrer(S, { typ: 'einteilen' });
  await raum.lehrer(S, { typ: 'runde', nr: 1 }); await raum.lehrer(S, { typ: 'start' });
  uhr += 5000;
  pruefe((await raum.lehrer(S, { typ: 'bots' })).grund === 'ungueltig', 'DO: ohne Hänger kein Speichern');
  uhr += T;
  const v = await raum.lehrer(S, { typ: 'bots' });
  pruefe(v.ok && v.rt.gruppen[0].r.ichLeite, 'DO: Failsafe über den Takt des Beamers, Stand gespeichert');
  const p = await raum.protokoll(S);
  pruefe(p.eintraege.some((e) => e.rettung === 'ichleite'), 'DO: Failsafe steht im Protokoll');
  Date.now = echt;
}

console.log((nok ? '✗ ' : '✓ ') + ok + ' Prüfungen bestanden, ' + nok + ' fehlgeschlagen');
process.exit(nok ? 1 : 0);
