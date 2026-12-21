/* Doppelt angemeldet (Test 3BFP2/2, 21.12.2026): „Angel“ meldet sich in Chrome an, später nach einem anderen QR-Code
 * im Browser einer Scanner-App als „Angel K.“ – zwei Einträge, das alte Konto wird ausgelost, die Person sitzt im
 * falschen Team. Geprüft werden die drei Gegenmittel:
 *   1. ähnlicher Name → Rückfrage „Sind Sie Angel?“
 *   2. Auslosen nur mit Handys, die in den letzten 10 Minuten verbunden waren; Nachzügler rücken von selbst nach
 *   3. Zusammenführen am Beamer (das Handy des gelöschten Eintrags meldet sich still beim bleibenden an)
 * node tests/doppelt.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
globalThis.WebSocketRequestResponsePair = class {};
const R = await import('../docs/rea-spiel.js');
const { ReaRaum } = await import('../worker/src/rea.js');
const { neuerSpeicher } = await import('./speicher.mjs');

let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
const S = R.KLASSEN_SCHLUESSEL;
const MIN = 60000;

// Uhr zum Vorspulen (Spiellogik und Worker rechnen mit Date.now())
const echteUhr = Date.now;
let uhr = echteUhr();
Date.now = () => uhr;

/* ---------- 1. Ähnliche Namen ---------- */
{
  const a = R.namenAehnlich;
  pruefe(a('Angel', 'Angel K.'), 'Angel ↔ Angel K. ist ähnlich');
  pruefe(a('Jacy', 'Jacky'), 'Jacy ↔ Jacky ist ähnlich (ein Buchstabe)');
  pruefe(a('Nam N.', 'nam'), 'Nam N. ↔ nam ist ähnlich');
  pruefe(a('Lena K', 'Lena K.'), 'Lena K ↔ Lena K. ist ähnlich');
  pruefe(!a('Lena K.', 'Lena M.'), 'Lena K. ↔ Lena M. sind verschieden (Anfangsbuchstabe)');
  pruefe(!a('Herr K', 'Herr M'), 'Herr K ↔ Herr M sind verschieden');
  pruefe(!a('Tom', 'Tim'), 'Tom ↔ Tim: zu kurz für die Tippfehler-Regel');
  pruefe(!a('Person1', 'Person2'), 'Testnamen mit Ziffern sind verschieden');
  pruefe(!a('Anna', 'Annika'), 'Anna ↔ Annika sind verschieden');
  pruefe(!a('Angel', 'Amel'), 'Angel ↔ Amel sind verschieden');

  const st = R.neuerStand();
  pruefe(R.anmelden(st, 'angel0001', 'Angel', false, 1).ok, 'Angel meldet sich an');
  let e = R.anmelden(st, 'angel0002', 'Angel K.', false, 2);
  pruefe(!e.ok && e.grund === 'aehnlich' && e.vorhanden === 'Angel', 'zweites Handy „Angel K.“ → Rückfrage „Sind Sie Angel?“');
  e = R.anmelden(st, 'angel0002', 'Angel', true, 3);
  pruefe(e.ok && e.geraeteId === 'angel0001' && Object.keys(st.personen).length === 1, '„Ja, ich bin Angel“ → übernimmt den Eintrag (keine zweite Angel)');
  e = R.anmelden(st, 'angel0001', 'Angel K.', false, 4);
  pruefe(e.ok && e.geraeteId === 'angel0001', 'bekanntes Handy meldet sich still neu an → keine Rückfrage');
  e = R.anmelden(st, 'andere001', 'Angel M.', false, 5);
  pruefe(!e.ok && e.grund === 'aehnlich', 'andere „Angel M.“ → erst Rückfrage');
  e = R.anmelden(st, 'andere001', 'Angel M.', false, 6, { aehnlichOk: true });
  pruefe(e.ok && e.geraeteId === 'andere001' && Object.keys(st.personen).length === 2, '„Nein, ich bin jemand anderes“ → eigener Eintrag');
  // gleicher Name, „Nein“, dann mit Anfangsbuchstaben: Das Handy schickt aehnlichOk mit → keine zweite Rückfrage
  R.anmelden(st, 'lena00001', 'Lena', false, 7);
  pruefe(R.anmelden(st, 'lena00002', 'Lena', false, 8).grund === 'name', 'gleicher Name → Rückfrage wie bisher');
  pruefe(R.anmelden(st, 'lena00002', 'Lena K.', false, 9, { aehnlichOk: true }).ok, 'nach „Nein“ mit Anfangsbuchstaben → angemeldet');
  // Ersatz-Bot hört auf, sobald die Person sich mit „Das bin ich“ wieder anmeldet
  st.personen.angel0001.bot = 'ersatz';
  e = R.anmelden(st, 'angel0003', 'Angel', true, 10);
  pruefe(e.ok && !st.personen.angel0001.bot, '„Das bin ich“ auf neuem Handy → Ersatz-Bot aus');
}

/* ---------- 2. + 3. Die Stunde nachgespielt (Durable Object) ---------- */
function neuerRaum() {
  const raum = new ReaRaum({ storage: neuerSpeicher(), getWebSockets: () => [], setWebSocketAutoResponse: () => {} }, {});
  return raum;
}
const stand = async (raum) => (await raum.laden()).st;
const teamVon = (st, id) => (st.rt ? st.rt.gruppen.find((g) => g.mitglieder.includes(id)) || null : null);
const wsZu = (id) => ({ close() {}, deserializeAttachment: () => ({ rolle: 'tn', id }) });

{
  const raum = neuerRaum();
  await raum.sicherstellen('k2', S, R.KLASSEN_DAUER_MS);
  const namen = ['Angel', 'Duyen', 'Chaima', 'Promise', 'Roshni', 'Natasha', 'Charles', 'Amel', 'Anuska', 'Mazembe', 'Jacy', 'Ahmad'];
  const id = {};
  for (const n of namen) { id[n] = (n.toLowerCase() + '00000000').slice(0, 10); pruefe((await raum.anmelden(id[n], n, false)).ok, n + ' meldet sich an (15:03)'); }
  // Takt-Trainer, dann Pause: Angel und Jacy schließen ihren Browser (15:13) – die anderen kommen nach der Pause wieder
  uhr += 10 * MIN;
  await raum.webSocketClose(wsZu(id.Angel), 1006);
  await raum.webSocketClose(wsZu(id.Jacy), 1006);
  pruefe((await stand(raum)).personen[id.Angel].da === uhr, 'Verbindung zu → „zuletzt gesehen“ gespeichert');
  uhr += 50 * MIN;   // 16:03
  const zurueck = namen.filter((n) => !['Angel', 'Jacy', 'Amel'].includes(n));   // Amel öffnet die App erst nach dem Auslosen
  for (const n of zurueck) await raum.zustand(id[n]);
  await raum.lehrer(S, { typ: 'phase', phase: 'rt' });
  let b = await raum.stand(S);
  const weg = b.personen.filter((p) => p.weg).map((p) => p.name).sort();
  pruefe(JSON.stringify(weg) === JSON.stringify(['Amel', 'Angel', 'Jacy']), 'Beamer vor dem Auslosen: 💤 Amel, Angel, Jacy (ist: ' + weg.join(', ') + ')');
  pruefe(R.istWeg(await stand(raum), id.Duyen, uhr, new Set()) === false, 'vor 1 Minute gesehen → nicht weg, auch wenn gerade nicht verbunden');

  // 16:06 Teams auslosen
  await raum.lehrer(S, { typ: 'einteilen' });
  let st = await stand(raum);
  pruefe(!teamVon(st, id.Angel) && !teamVon(st, id.Jacy) && !teamVon(st, id.Amel), 'nicht verbundene Einträge werden nicht ausgelost');
  pruefe(zurueck.every((n) => teamVon(st, id[n])), 'alle verbundenen Handys sind in einem Team');
  pruefe(st.rt.gruppen.map((g) => g.mitglieder.length).sort().join(',') === '4,5', '9 Personen → Teams mit 5 und 4');
  let p = await raum.protokoll(S);
  const ein = p.eintraege.find((e) => e.lehrer === 'einteilen');
  pruefe(ein && ein.ohne && ein.ohne.length === 3, 'Protokoll: einteilen nennt die 3 nicht ausgelosten');

  // 16:06:36 Amel öffnet die App → rückt ins kleinste Team nach
  uhr += 3000;
  await raum.zustand(id.Amel);
  st = await stand(raum);
  pruefe(teamVon(st, id.Amel) && teamVon(st, id.Amel).mitglieder.length === 5, 'Amel kommt zurück → automatisch ins kleinste Team');
  p = await raum.protokoll(S);
  pruefe(p.eintraege.some((e) => e.nachruecken && e.id === id.Amel), 'Protokoll: Amel rückt nach');

  // 16:07:59 Angel scannt den anderen QR-Code – neuer Browser, kennt sie nicht – und tippt „Angel K.“
  uhr += 80000;
  await raum.lehrer(S, { typ: 'runde', nr: 0 });
  const angelNeu = 'angelscan1';
  let e = await raum.anmelden(angelNeu, 'Angel K.', false, false);
  pruefe(!e.ok && e.grund === 'aehnlich' && e.vorhanden === 'Angel', '„Angel K.“ → Rückfrage „Sind Sie Angel?“');
  e = await raum.anmelden(angelNeu, 'Angel', true, false);   // „Ja, ich bin Angel“
  st = await stand(raum);
  pruefe(e.ok && e.geraeteId === id.Angel, '„Ja“ → das neue Handy übernimmt Angels Eintrag');
  pruefe(Object.values(st.personen).filter((x) => /angel/i.test(x.name)).length === 1, 'nur ein Eintrag „Angel“');
  pruefe(teamVon(st, id.Angel), 'Angel kommt sofort ins kleinste Team (nicht in ein Team ihres alten Kontos)');
  p = await raum.protokoll(S);
  pruefe(p.eintraege.some((x) => x.anmelden === 'aehnlich' && x.vorhanden === 'Angel'), 'Protokoll: Rückfrage mit vorhandenem Namen');
  pruefe(p.eintraege.some((x) => x.anmelden === 'bestaetigt' && x.id === id.Angel && x.von === angelNeu), 'Protokoll: „bestätigt“ mit dem neuen Handy');

  // Jacy: neues Handy, tippt „Jacky“ und sagt fälschlich „Nein, ich bin jemand anderes“ → eigener Eintrag, Nachzüglerin
  const jacky = 'jackyhandy';
  e = await raum.anmelden(jacky, 'Jacky', false, true);
  st = await stand(raum);
  pruefe(e.ok && e.geraeteId === jacky && teamVon(st, jacky), 'Jacky (aehnlichOk) → eigener Eintrag im kleinsten Team');
  b = await raum.stand(S);
  pruefe(b.personen.some((x) => x.name === 'Jacy' && x.weg), 'Beamer: alter Eintrag „Jacy“ ist 💤');

  // Runde 1 läuft schon, als die Lehrkraft zusammenführt: „Jacy“ bleibt (ohne Team) → übernimmt Jackys Platz und Rolle
  await raum.lehrer(S, { typ: 'runde', nr: 1 });
  await raum.lehrer(S, { typ: 'start' });
  st = await stand(raum);
  const gJ = teamVon(st, jacky), rolleVorher = gJ.r.rollen[jacky];
  b = await raum.lehrer(S, { typ: 'zusammen', id: id.Jacy, mit: jacky });
  st = await stand(raum);
  const gNach = teamVon(st, id.Jacy);
  pruefe(b.ok !== false && !st.personen[jacky] && st.personen[id.Jacy], 'zusammengeführt: nur noch „Jacy“');
  pruefe(gNach && gNach.id === gJ.id && gNach.r.rollen[id.Jacy] === rolleVorher && !(jacky in gNach.r.rollen), 'Jacy übernimmt Jackys Platz und Rolle in der laufenden Runde');
  pruefe(st.weiter[jacky] === id.Jacy, 'Weiterleitung für Jackys Handy gespeichert');
  // Jackys Handy kennt der Server nicht mehr → meldet sich still an und landet bei „Jacy“
  e = await raum.anmelden(jacky, 'Jacky', false, false);
  pruefe(e.ok && e.geraeteId === id.Jacy, 'Jackys Handy meldet sich still an → spielt als Jacy weiter');
  pruefe((await raum.zustand(id.Jacy)).ich.name === 'Jacy', 'Handy zeigt jetzt den Namen „Jacy“');
  p = await raum.protokoll(S);
  pruefe(p.eintraege.some((x) => x.lehrer === 'zusammen' && x.id === id.Jacy && x.mit === jacky && x.mitName === 'Jacky'), 'Protokoll: zusammen mit Name des gelöschten Eintrags');
  pruefe(p.eintraege.some((x) => x.anmelden === 'weiter' && x.id === id.Jacy && x.von === jacky), 'Protokoll: Anmeldung über die Weiterleitung');
  await raum.lehrer(S, { typ: 'stopp' });

  // Beide in Teams, Ersatz-Bot am alten Eintrag (wie Angel in Team E): Lehrkraft tippt „sitzt bei Team …“ des alten Eintrags
  const mia1 = 'miaalt0001', mia2 = 'mianeu0001';
  await raum.anmelden(mia1, 'Mia', false, false);
  await raum.anmelden(mia2, 'Mia K.', false, true);
  st = await stand(raum);
  // beide in verschiedene Teams bringen
  if (teamVon(st, mia1).id === teamVon(st, mia2).id) await raum.lehrer(S, { typ: 'verschieben', id: mia2 });
  await raum.lehrer(S, { typ: 'botAn', id: mia1 });
  await raum.lehrer(S, { typ: 'runde', nr: 2 });
  st = await stand(raum);
  const teamMia = teamVon(st, mia1).id, teamMiaK = teamVon(st, mia2).id;
  pruefe(teamMia !== teamMiaK, 'Mia und Mia K. sind in verschiedenen Teams');
  await raum.lehrer(S, { typ: 'zusammen', id: mia1, mit: mia2 });
  st = await stand(raum);
  pruefe(!st.personen[mia2] && teamVon(st, mia1).id === teamMia && !st.rt.gruppen.some((g) => g.mitglieder.includes(mia2)), 'Mia bleibt in ihrem Team, „Mia K.“ ist aus dem anderen Team raus');
  pruefe(st.rt.gruppen.every((g) => !g.r || g.mitglieder.every((m) => g.r.rollen[m])), 'vorbereitete Runde: Rollen neu verteilt, jede Person hat eine Rolle');
  pruefe(st.personen[mia1].bot === 'ersatz', 'Bot spielt weiter, bis das Handy da ist');
  e = await raum.anmelden(mia2, 'Mia K.', false, false);
  st = await stand(raum);
  pruefe(e.ok && e.geraeteId === mia1 && !st.personen[mia1].bot, 'Handy von „Mia K.“ meldet sich an → spielt als Mia, Bot aus');

  // „In ein Team setzen“ (Lehrkraft) und Grenzen
  await raum.anmelden('spaet00001', 'Zoe', false, false);
  st = await stand(raum);
  pruefe(teamVon(st, 'spaet00001'), 'neue Anmeldung nach dem Auslosen → kleinstes Team (wie bisher)');
  pruefe((await raum.lehrer(S, { typ: 'dazu', id: 'spaet00001' })).ok === false, '„In ein Team setzen“ bei Person mit Team → abgelehnt');
  pruefe((await raum.lehrer(S, { typ: 'zusammen', id: id.Duyen, mit: id.Duyen })).ok === false, 'Zusammenführen mit sich selbst → abgelehnt');
}

/* ---------- Testseite: ohne Angaben zur Verbindung gelten alle als da ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 4; i++) R.anmelden(st, 'ts' + String(i).padStart(8, '0'), ['Lea', 'Tom', 'Elif', 'Jonas'][i], false, 0);
  R.lehrer(st, { typ: 'einteilen' }, 99 * MIN);
  pruefe(st.rt.gruppen[0].mitglieder.length === 4, 'Testseite: alle 4 werden ausgelost (keine Verbindungsangaben)');
}

Date.now = echteUhr;
console.log((nok ? '✗ ' : '✓ ') + ok + ' Prüfungen bestanden, ' + nok + ' fehlgeschlagen');
process.exit(nok ? 1 : 0);
