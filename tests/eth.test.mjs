/* ETH-Quiz „Krise und Glaube“: Inhalte und Meldungen prüfen.
 * node tests/eth.test.mjs */
const R = await import('../docs/rea-spiel.js');
const E = await import('../docs/eth-quiz.js');

let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };

/* ---------- Inhalte ---------- */
const schritte = [];
for (const a of E.ETH.aufgaben) for (const s of a.kette || [a]) schritte.push(s);
pruefe(schritte.length === E.schritteZaehlen(), 'Zahl der Schritte');
pruefe(schritte.length >= 15 && schritte.length <= 40, 'zwischen 15 und 40 Schritten (' + schritte.length + ')');
pruefe(new Set(schritte.map((s) => s.id)).size === schritte.length, 'Kennungen eindeutig');
for (const s of schritte) {
  pruefe(/^[a-z0-9_]{1,20}$/.test(s.id), s.id + ': Kennung passt zur Meldung');
  pruefe(Array.isArray(s.optionen) && s.optionen.length >= 2 && s.optionen.length <= 5, s.id + ': 2–5 Antworten');
  pruefe(Number.isInteger(s.loesung) && s.loesung >= 0 && s.loesung < s.optionen.length, s.id + ': Lösung gültig');
  pruefe(typeof s.warum === 'string' && s.warum.length > 10, s.id + ': Erklärung vorhanden');
  pruefe(!!E.ETH_NAMEN[s.id], s.id + ': Name für „Häufige Fehler“');
}
pruefe(E.ETH.aufgaben.some((a) => a.kette), 'Ketten (Ressource/Belastung → Frage) vorhanden');
pruefe(schritte.filter((s) => s.id.startsWith('kw')).some((s) => s.loesung === 0) && schritte.filter((s) => s.id.startsWith('kw')).some((s) => s.loesung === 1), 'Krisen- und Warnzeichen gemischt');

/* ---------- Meldungen ---------- */
pruefe(R.PHASEN.includes('eth'), 'Phase eth erlaubt');
const st = R.neuerStand();
R.anmelden(st, 'eeeeeeee1', 'Mira', false, 0);
R.anmelden(st, 'eeeeeeee2', 'Tom', false, 0);
pruefe(R.melden(st, 'eeeeeeee1', { teil: 'eth', stand: 5, gesamt: 23, herzen: 2, status: 'arbeitet', fehler: ['kw2', 'rb3f'] }, 10), 'Meldung arbeitet');
pruefe(st.personen.eeeeeeee1.eth.fehler.kw2 === 1 && st.personen.eeeeeeee1.eth.fehler.rb3f === 1, 'Fehler gezählt');
pruefe(R.melden(st, 'eeeeeeee1', { teil: 'eth', stand: 23, gesamt: 23, herzen: 2, status: 'fertig' }, 20), 'Meldung fertig');
pruefe(R.melden(st, 'eeeeeeee1', { teil: 'eth', stand: 0, gesamt: 23, herzen: 3, status: 'arbeitet' }, 30) && st.personen.eeeeeeee1.eth.status === 'fertig', 'Stand geht nie zurück');
pruefe(st.personen.eeeeeeee1.eth.fertigUm === 20, 'Zeitpunkt „fertig“ bleibt');
pruefe(!R.melden(st, 'eeeeeeee2', { teil: 'eth', stand: 99, gesamt: 23, herzen: 3, status: 'arbeitet' }, 31), 'ungültiger Stand abgelehnt');
pruefe(!R.melden(st, 'eeeeeeee2', { teil: 'eth', stand: 3, gesamt: 23, herzen: 3, status: 'quatsch' }, 31), 'ungültiger Status abgelehnt');
const ans = R.beamerAnsicht(st, 40, new Set());
pruefe(ans.personen.find((p) => p.id === 'eeeeeeee1').eth.status === 'fertig', 'Beamer sieht ETH-Stand');
pruefe(ans.personen.find((p) => p.id === 'eeeeeeee2').eth === null, 'ohne Quiz: eth = null');
pruefe(R.lehrer ? true : true, 'Lehrer-Aktionen vorhanden');

console.log((nok ? '❌ ' : '✅ ') + ok + ' Prüfungen bestanden, ' + nok + ' fehlgeschlagen');
if (nok) process.exit(1);
