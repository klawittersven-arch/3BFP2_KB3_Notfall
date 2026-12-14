/* Rea-Team: Protokoll für die Fehlersuche und Bots im Durable Object.
 * node tests/protokoll.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
globalThis.WebSocketRequestResponsePair = class {};
const R = await import('../docs/rea-spiel.js');
const { ReaRaum, kurzGeraet } = await import('../worker/src/rea.js');
const { neuerSpeicher } = await import('./speicher.mjs');

let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
const S = R.KLASSEN_SCHLUESSEL;
const ctx = (storage) => ({ storage, getWebSockets: () => [], setWebSocketAutoResponse: () => {} });

// Uhr zum Vorspulen (die Spiellogik rechnet mit Date.now())
const echteUhr = Date.now;
let uhr = echteUhr();
Date.now = () => uhr;

async function klasse(n, storage = neuerSpeicher()) {
  const raum = new ReaRaum(ctx(storage), {});
  await raum.sicherstellen('k1', S, R.KLASSEN_DAUER_MS);
  const ids = [];
  for (let i = 0; i < n; i++) { const id = 'geraet' + String(i).padStart(4, '0'); ids.push(id); await raum.anmelden(id, 'P' + i, false); }
  await raum.lehrer(S, { typ: 'phase', phase: 'rt' });
  await raum.lehrer(S, { typ: 'einteilen' });
  return { raum, ids, storage };
}
const stand = async (raum) => (await raum.laden()).st;

/* ---------- Protokoll: Start-Handschlag und Knöpfe ---------- */
{
  const { raum, ids, storage } = await klasse(4);
  await raum.lehrer(S, { typ: 'runde', nr: 1 });
  await raum.lehrer(S, { typ: 'start' });
  let st = await stand(raum);
  const g = st.rt.gruppen[0];
  const L = g.r.leitung, andere = ids.filter((x) => x !== L);
  uhr += 1000; await raum.spiel(L, R.aktionAusDaten({ typ: 'ichleite' }));
  for (const a of andere) { uhr += 500; await raum.spiel(a, R.aktionAusDaten({ typ: 'verstanden' })); }
  // falscher Moment: jemand anderes tippt seinen Knopf, ohne dass er dran ist
  st = await stand(raum);
  const n1 = st.rt.gruppen[0].r.knoepfe[andere[0]][0];
  uhr += 300; await raum.spiel(andere[0], R.aktionAusDaten({ typ: 'verstanden' }));
  await raum.spiel(andere[0], R.aktionAusDaten({ typ: 'knopf', knopf: n1 }));
  uhr += 2000; await raum.spiel(L, R.aktionAusDaten({ typ: 'knopf', knopf: 'ansprechen' }));

  const p = await raum.protokoll(S);
  pruefe(p.ok && p.typ === 'protokoll', 'Protokoll abrufbar');
  pruefe((await raum.protokoll('X'.repeat(32))).grund === 'schluessel', 'Protokoll nur mit Schlüssel');
  const e = p.eintraege;
  pruefe(e.filter((x) => x.anmelden === 'ok').length === 4, '4 Anmeldungen protokolliert');
  pruefe(e.some((x) => x.lehrer === 'runde' && x.nr === 1) && e.some((x) => x.lehrer === 'start'), 'Lehrkraft-Aktionen protokolliert');
  const vs = e.filter((x) => x.typ === 'verstanden' && x.start);
  pruefe(vs.length === 3 && vs[0].start === 'offen' && vs[2].start === 'los', 'Start: erst „offen“, beim letzten „Verstanden“ „los“');
  const falsch = e.find((x) => x.typ === 'knopf' && x.id === andere[0]);
  pruefe(falsch && falsch.erg === 'falsch' && falsch.dran === 'ansprechen@' + L && Array.isArray(falsch.sah) && falsch.freiMs > 0, 'falscher Knopf mit „dran“, „sah“ und Freigabe');
  const richtig = e.find((x) => x.typ === 'knopf' && x.id === L);
  pruefe(richtig && richtig.erg === 'richtig' && richtig.schritt === 0 && richtig.schrittDanach === 1 && richtig.plus > 0, 'richtiger Knopf mit Schritt davor/danach');
  pruefe(p.personen[L] && p.personen[L].name.startsWith('P'), 'Export enthält Namen');
  pruefe(p.stand && p.stand.rt && p.stand.rt.gruppen[0].r.bestaetigt, 'Export enthält den ganzen Stand');
  pruefe(e.every((x, i) => i === 0 || x.t >= e[i - 1].t), 'Einträge zeitlich sortiert');

  // „Neu beginnen“ löscht das Protokoll
  await raum.lehrer(S, { typ: 'neu' });
  const p2 = await raum.protokoll(S);
  pruefe(p2.eintraege.length === 1 && p2.eintraege[0].lehrer === 'neu', '„Neu beginnen“ löscht das Protokoll');
  pruefe([...storage.karte.keys()].filter((k) => k.startsWith('log:')).length === 1, 'nur noch ein Protokoll-Block');
}

/* ---------- Protokoll: viele Einträge in Blöcken, auch nach Neustart des Durable Objects ---------- */
{
  const { raum, ids, storage } = await klasse(4);
  for (let i = 0; i < 230; i++) { uhr += 10; await raum.melden(ids[i % 4], { teil: 'tag', karte: i % 10, wdh: 0, status: 'arbeitet' }); }
  const raum2 = new ReaRaum(ctx(storage), {});      // Neustart: Speicher bleibt, Arbeitsspeicher ist leer
  for (let i = 0; i < 230; i++) { uhr += 10; await raum2.melden(ids[i % 4], { teil: 'tag', karte: i % 10, wdh: 0, status: 'arbeitet' }); }
  const p = await raum2.protokoll(S);
  const bloecke = [...storage.karte.keys()].filter((k) => k.startsWith('log:'));
  pruefe(bloecke.length === 3, 'Protokoll in Blöcken gespeichert (' + bloecke.length + ')');
  pruefe(p.eintraege.filter((x) => x.melden === 'tag').length === 460, 'alle 460 Meldungen im Export');
  pruefe(p.eintraege.every((x, i) => i === 0 || x.t >= p.eintraege[i - 1].t), 'Reihenfolge stimmt über Blöcke und Neustart');
  pruefe(Math.max(...[...storage.karte.entries()].filter(([k]) => k.startsWith('log:')).map(([, v]) => JSON.stringify(v).length)) < 100000, 'Blöcke bleiben klein');
}

/* ---------- Bot drückt: Drück-Meldungen werden gespeichert ---------- */
{
  const { raum, ids } = await klasse(3);
  let st = await stand(raum);
  await raum.lehrer(S, { typ: 'botDazu', id: st.rt.gruppen[0].id });
  st = await stand(raum);
  const bot = st.rt.gruppen[0].mitglieder.find((m) => R.istBot(st, m));
  pruefe(!!bot, 'Bot im Team');
  // Runde vorbereiten, bis der Bot fürs Drücken zuständig ist
  for (let v = 0; v < 50; v++) { await raum.lehrer(S, { typ: 'runde', nr: 1 }); st = await stand(raum); if (st.rt.gruppen[0].r.rollen[bot] === 'D') break; }
  pruefe(st.rt.gruppen[0].r.rollen[bot] === 'D', 'Bot drückt');
  await raum.lehrer(S, { typ: 'start' });
  let gedrueckt = 0, botEintraege = 0;
  for (let s = 0; s < 400; s++) {
    uhr += 1000;
    st = await stand(raum);
    const g = st.rt.gruppen[0], r = g.r;
    if (r.ende) break;
    if (r.hdm.an && r.hdm.person === bot) { gedrueckt++; if (gedrueckt > 25) break; await raum.lehrer(S, { typ: 'bots' }); continue; }   // Bot drückt allein weiter
    // Menschen machen ihre Aufgaben sofort
    if (r.angetreten === false) {
      if (!R.istBot(st, r.leitung) && !r.ichLeite) await raum.spiel(r.leitung, R.aktionAusDaten({ typ: 'ichleite' }));
      for (const m of g.mitglieder) if (!R.istBot(st, m) && m !== r.leitung && !r.bestaetigt[m]) await raum.spiel(m, R.aktionAusDaten({ typ: 'verstanden' }));
    } else if (r.aktion && !R.istBot(st, r.aktion.id)) {
      await raum.spiel(r.aktion.id, R.aktionAusDaten({ typ: 'fertig', fehler: 0 }));
    } else {
      for (const id of Object.keys(r.laufend)) if (!R.istBot(st, id)) await raum.spiel(id, R.aktionAusDaten({ typ: 'fertig', fehler: 0 }));
      const a = R.aktuellerAuftrag(st, g);
      if (a && a.person && !R.istBot(st, a.person)) {
        if (r.rollen[a.person] !== 'L') await raum.spiel(a.person, R.aktionAusDaten({ typ: 'verstanden' }));
        await raum.spiel(a.person, R.aktionAusDaten({ typ: 'knopf', knopf: a.knopf }));
      }
    }
    await raum.lehrer(S, { typ: 'bots' });   // so stößt die Beamer-Seite die Bots jede Sekunde an
  }
  st = await stand(raum);
  const r = st.rt.gruppen[0].r;
  pruefe(gedrueckt > 20, 'Bot hat lange gedrückt (' + gedrueckt + ' s)');
  pruefe(r.druck.n >= 15, 'Drück-Meldungen des Bots gespeichert (n = ' + r.druck.n + ', vorher gingen die meisten verloren → Takt-Punkte 0)');
  pruefe(r.hdm.laufMs > 10000, 'Drückzeit des Bots gespeichert (wichtig für den Wechsel in Runde 3)');
  const p = await raum.protokoll(S);
  botEintraege = p.eintraege.filter((x) => x.bot && x.typ === 'drueck').length;
  pruefe(botEintraege >= 5, 'Bot-Aktionen im Protokoll (' + botEintraege + ' Drück-Meldungen)');
}

/* ---------- Geräte kurz beschreiben ---------- */
pruefe(kurzGeraet('Mozilla/5.0 (Linux; Android 13; SM-A536B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36') === 'Android 13 Samsung 23', 'Gerät Samsung');
pruefe(kurzGeraet('Mozilla/5.0 (iPhone; CPU iPhone OS 17_1_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1') === 'iOS 17.1 Safari 17', 'Gerät iPhone');
pruefe(kurzGeraet('Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36') === 'Android 14 Chrome 120', 'Gerät Android Chrome');
pruefe(kurzGeraet('') === '?', 'Gerät unbekannt');

Date.now = echteUhr;
console.log((nok ? '✗ ' : '✓ ') + ok + ' Prüfungen bestanden, ' + nok + ' fehlgeschlagen');
process.exit(nok ? 1 : 0);
