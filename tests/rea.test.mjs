/* Reanimation (AB 1–3): Spiellogik und Durable Object ohne wrangler prüfen.
 * node tests/rea.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
globalThis.WebSocketRequestResponsePair = class {};
const R = await import('../docs/rea-spiel.js');
const { ReaRaum } = await import('../worker/src/rea.js');
const I = await import('../docs/rea-inhalte.js');

let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };

/* ---------- Gruppengrößen ---------- */
for (const [n, erw] of [[20, [4, 4, 4, 4, 4]], [24, [4, 4, 4, 4, 4, 4]], [22, [4, 4, 4, 4, 3, 3]], [21, [5, 4, 4, 4, 4]], [19, [4, 4, 4, 4, 3]], [4, [4]], [7, [4, 3]], [3, [3]]]) {
  const g = R.gruppenGroessen(n);
  pruefe(JSON.stringify(g) === JSON.stringify(erw), n + ' Personen → ' + JSON.stringify(g));
  pruefe(g.every((x) => x >= 3 && x <= 5) || n < 3, n + ': alle Gruppen 3–5');
}

/* ---------- Inhalte ---------- */
pruefe(I.TAG.karten.length === 10, '10 Karten');
pruefe(I.TAG.karten.every((k) => k.gruende.length === 3 && ['R', 'F'].includes(k.loesung)), 'Karten vollständig');
for (const r of R.RUNDEN) for (const s of r.schritte) pruefe(!!R.KNOEPFE[s.knopf] && !R.KNOEPFE[s.knopf].falsch, 'Runde ' + r.nr + ': Knopf ' + s.knopf);

/* ---------- Ganzes Spiel mit 4er-, 3er- und 5er-Gruppen ---------- */
function spieleDurch(n, falschEinmal) {
  const st = R.neuerStand();
  let t = 1000;
  const ids = [];
  for (let i = 0; i < n; i++) { const id = 'geraet' + String(i).padStart(4, '0'); ids.push(id); pruefe(R.anmelden(st, id, 'Person' + i, false, t).ok, 'Anmeldung ' + i); }
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, t);
  R.lehrer(st, { typ: 'einteilen' }, t);
  for (let nr = 1; nr <= 3; nr++) {
    pruefe(R.lehrer(st, { typ: 'runde', nr }, t), 'Runde ' + nr + ' vorbereiten');
    pruefe(R.lehrer(st, { typ: 'start' }, t), 'Runde ' + nr + ' starten');
    for (const g of st.rt.gruppen) {
      // Start-Handschlag: vorher geht kein Schritt
      const andere = Object.keys(g.r.rollen).filter((m) => g.r.rollen[m] !== 'L');
      const s0 = R.RUNDEN[nr - 1].schritte[0];
      pruefe(R.spielen(st, R.personFuerRolle(g.r.rollen, s0.rolle), { typ: 'knopf', knopf: s0.knopf }, t).ergebnis === 'nochnicht', 'vor „Ich leite!“ kein Schritt');
      pruefe(R.spielen(st, andere[0], { typ: 'verstanden' }, t).ergebnis === 'warten', '„Verstanden“ erst nach „Ich leite!“');
      const hv0 = R.handyAnsicht(st, g.r.leitung, t);
      pruefe(hv0.rt.r.angetreten === false && !hv0.rt.r.tipp, 'vor dem Start keine Ansage');
      R.spielen(st, g.r.leitung, { typ: 'ichleite' }, t);
      andere.forEach((m, i) => { R.spielen(st, m, { typ: 'verstanden' }, t); if (i < andere.length - 1) pruefe(!g.r.angetreten, 'wartet auf alle'); });
      pruefe(g.r.angetreten === true, 'Team angetreten');
      const hv1 = R.handyAnsicht(st, g.r.leitung, t);
      pruefe(hv1.rt.r.tipp && hv1.rt.r.tipp.ab <= t && !('name' in hv1.rt.r.tipp) && !('rolle' in hv1.rt.r.tipp), 'Ansage sofort, ohne Namen und Rolle');
      let sicherheit = 0, fehlerGemacht = false;
      while (!g.r.ende && sicherheit++ < 60) {
        const schritte = R.RUNDEN[nr - 1].schritte.filter((s) => !s.nurMitH || Object.values(g.r.rollen).includes('H'));
        const s = schritte[g.r.schritt];
        const wer = R.personFuerRolle(g.r.rollen, s.rolle);
        pruefe(!!wer, 'Gruppe ' + g.id + ' (' + g.mitglieder.length + '): jemand für ' + s.rolle);
        pruefe(g.r.knoepfe[wer].includes(s.knopf), 'Gruppe ' + g.id + ': ' + wer + ' (' + g.r.rollen[wer] + ') hat Knopf ' + s.knopf);
        t += 3000;
        if (falschEinmal && !fehlerGemacht && g.r.rollen[wer] !== 'L') {
          const e0 = R.spielen(st, wer, { typ: 'knopf', knopf: s.knopf }, t);
          pruefe(e0.ergebnis === 'gesperrt', 'ohne „Verstanden“ gesperrt');
          R.spielen(st, wer, { typ: 'verstanden' }, t);
          const falsch = g.r.knoepfe[wer].find((k) => R.KNOEPFE[k].falsch);
          if (falsch) { const e1 = R.spielen(st, wer, { typ: 'knopf', knopf: falsch }, t); pruefe(e1.ergebnis === 'falsch', 'falscher Knopf erkannt'); }
          fehlerGemacht = true;
        }
        if (g.r.rollen[wer] !== 'L') R.spielen(st, wer, { typ: 'verstanden' }, t);
        const e = R.spielen(st, wer, { typ: 'knopf', knopf: s.knopf }, t);
        pruefe(e.ergebnis === 'richtig', 'Schritt ' + s.knopf + ' richtig (' + JSON.stringify(e) + ')');
      }
      pruefe(!!g.r.ende, 'Gruppe ' + g.id + ' Runde ' + nr + ' fertig');
      pruefe(g.ergebnisse[nr] && g.ergebnisse[nr].fertig, 'Ergebnis gespeichert');
      // Handy-Ansicht der Teamleitung
      const hv = R.handyAnsicht(st, g.r.leitung, t);
      pruefe(hv.rt && hv.rt.r && hv.rt.r.rolle === 'L', 'Teamleitung sieht ihre Rolle');
      pruefe(hv.rt.gruppe.mitglieder.length === g.mitglieder.length, 'nur eigene Gruppe');
    }
    R.lehrer(st, { typ: 'stopp' }, t);
  }
  // jede Person höchstens einmal Teamleitung, solange möglich
  for (const g of st.rt.gruppen) {
    const l = g.leitungen;
    pruefe(new Set(l).size === Math.min(3, g.mitglieder.length), 'Gruppe ' + g.id + ': ' + l.length + ' verschiedene Teamleitungen');
  }
  const rl = R.rangliste(st);
  pruefe(rl.length === st.rt.gruppen.length && rl.every((z) => z.runden === 3), 'Rangliste mit 3 Runden');
  const bv = R.beamerAnsicht(st, t, new Set());
  pruefe(bv.rt.gruppen.length === st.rt.gruppen.length, 'Beamer-Ansicht');
  return st;
}
spieleDurch(20, false);
spieleDurch(22, true);
spieleDurch(21, true);
spieleDurch(3, false);
spieleDurch(7, true);

/* ---------- Strafsekunden und Nachzügler ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 8; i++) R.anmelden(st, 'idx' + String(i).padStart(6, '0'), 'P' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0);
  R.lehrer(st, { typ: 'einteilen' }, 0);
  pruefe(st.rt.gruppen.length === 2, '8 → 2 Gruppen');
  R.anmelden(st, 'nachzuegler1', 'Neu', false, 0);
  pruefe(st.rt.gruppen.some((g) => g.mitglieder.includes('nachzuegler1')), 'Nachzügler eingeteilt');
  R.lehrer(st, { typ: 'runde', nr: 1 }, 0); R.lehrer(st, { typ: 'start' }, 0);
  const g = st.rt.gruppen[0];
  const l = g.r.leitung;
  R.spielen(st, l, { typ: 'ichleite' }, 50);
  for (const m of Object.keys(g.r.rollen)) if (m !== l) R.spielen(st, m, { typ: 'verstanden' }, 50);
  const e = R.spielen(st, l, { typ: 'knopf', knopf: 'puls_hand' }, 100);
  pruefe(e.ergebnis === 'falsch' && g.r.straf === R.STRAFE_S, 'Teamleitung: falscher Knopf = Strafe');
  const tipp = R.handyAnsicht(st, l, 100).rt.r.tipp;
  pruefe(tipp && !('selbst' in tipp) && tipp.ab <= 100 && tipp.text === R.KNOEPFE.ansprechen.text, 'Ansage sofort, auch bei eigener Aufgabe – ohne Hinweis „selbst“');
}

/* ---------- Start: entfernte Person blockiert das Team nicht ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 4; i++) R.anmelden(st, 'ent' + String(i).padStart(6, '0'), 'E' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0);
  R.lehrer(st, { typ: 'einteilen' }, 0);
  R.lehrer(st, { typ: 'runde', nr: 1 }, 0); R.lehrer(st, { typ: 'start' }, 0);
  const g = st.rt.gruppen[0];
  const l = g.r.leitung;
  const andere = Object.keys(g.r.rollen).filter((m) => m !== l);
  R.spielen(st, l, { typ: 'ichleite' }, 10);
  for (const m of andere.slice(1)) R.spielen(st, m, { typ: 'verstanden' }, 20);
  pruefe(g.r.angetreten === false, 'eine Person fehlt noch → kein Start');
  pruefe(R.beamerAnsicht(st, 25, new Set()).rt.gruppen[0].r.offen.length === 1, 'Beamer zeigt, wer noch bestätigen muss');
  R.lehrer(st, { typ: 'entfernen', id: andere[0] }, 30);
  pruefe(g.r.angetreten === true && g.r.seit === 30, 'nach Entfernen startet die Runde');
}

/* ---------- Name doppelt ---------- */
{
  const st = R.neuerStand();
  R.anmelden(st, 'aaaaaaaa1', 'Lena', false, 0);
  const e = R.anmelden(st, 'bbbbbbbb2', 'lena', false, 0);
  pruefe(!e.ok && e.grund === 'name', 'gleicher Name → Rückfrage');
  const e2 = R.anmelden(st, 'bbbbbbbb2', 'lena', true, 0);
  pruefe(e2.ok && e2.geraeteId === 'aaaaaaaa1', '„Das bin ich“ übernimmt Eintrag');
}

/* ---------- Meldungen ---------- */
{
  const st = R.neuerStand();
  R.anmelden(st, 'cccccccc1', 'Ali', false, 0);
  pruefe(R.melden(st, 'cccccccc1', { teil: 'tag', karte: 10, herzen: 2, status: 'fertig', fehler: ['k8a'] }, 5), 'Tag fertig');
  pruefe(R.melden(st, 'cccccccc1', { teil: 'tag', karte: 0, herzen: 3, status: 'arbeitet' }, 6) && st.personen.cccccccc1.tag.status === 'fertig', 'Stand geht nie zurück');
  pruefe(R.melden(st, 'cccccccc1', { teil: 'takt', runde: 1, live: { freq: 112, n: 10 } }, 7), 'Takt live');
  pruefe(R.melden(st, 'cccccccc1', { teil: 'takt', runde: 1, ergebnis: { score: 80, freq: 111, langePausen: 0, imZiel: 85 } }, 8), 'Takt Ergebnis');
  pruefe(!R.melden(st, 'cccccccc1', { teil: 'takt', runde: 3 }, 8), 'falsche Runde abgelehnt');
}

/* ---------- Durable Object ---------- */
{
  const m = new Map();
  const storage = { get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async (k) => m.delete(k), deleteAll: async () => m.clear(), setAlarm: async () => {} };
  const raum = new ReaRaum({ storage, getWebSockets: () => [], setWebSocketAutoResponse: () => {} }, {});
  const S = 'S'.repeat(32);
  pruefe((await raum.anlegen('1234', S, 3600000)).ok, 'Raum angelegt');
  const a = await raum.anmelden('dddddddd1', 'Mia', false);
  pruefe(a.ok && a.geraeteId === 'dddddddd1', 'DO: Anmeldung');
  pruefe((await raum.lehrer(S, { typ: 'phase', phase: 'tag' })).phase === 'tag', 'DO: Phase');
  pruefe((await raum.lehrer('X'.repeat(32), { typ: 'phase', phase: 'tag' })).grund === 'schluessel', 'DO: falscher Schlüssel');
  pruefe((await raum.melden('dddddddd1', { teil: 'tag', karte: 3, herzen: 3, status: 'arbeitet' })).ok, 'DO: melden');
  pruefe((await raum.zustand('dddddddd1')).phase === 'tag', 'DO: Handy-Stand');
}

console.log((nok ? '✗ ' : '✓ ') + ok + ' Prüfungen bestanden, ' + nok + ' fehlgeschlagen');
process.exit(nok ? 1 : 0);
