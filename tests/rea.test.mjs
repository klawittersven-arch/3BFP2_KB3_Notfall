/* Reanimation (AB 1–3): Spiellogik und Durable Object ohne wrangler prüfen.
 * node tests/rea.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
globalThis.WebSocketRequestResponsePair = class {};
const R = await import('../docs/rea-spiel.js');
const { ReaRaum } = await import('../worker/src/rea.js');
const I = await import('../docs/rea-inhalte.js');
const { neuerSpeicher } = await import('./speicher.mjs');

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
      let sicherheit = 0, fehlerGemacht = false, wechselGeprueft = false, angehoerigeGesehen = false;
      while (!g.r.ende && sicherheit++ < 100) {
        if (g.r.ereignis && g.r.ereignis.art === 'angehoerige') angehoerigeGesehen = true;
        // Drücken: Berichte vom Handy, bis nach 1 Minute der Wechsel kommt
        if (nr === 3 && !wechselGeprueft && g.r.hdm.an && !g.r.hdm.haendeWeg && !g.r.ereignis && !g.r.aktion) {
          wechselGeprueft = true;
          const p0 = g.r.hdm.person;
          for (let i = 0; i < 20 && !g.r.ereignis; i++) { t += 4000; R.spielen(st, p0, { typ: 'drueck', n: 8, imZiel: 7, pauseMs: 0, beruehrt: 0, freq: 110 }, t); }
          const kand = g.mitglieder.filter((m) => g.r.rollen[m] !== 'L' && m !== p0);
          if (kand.length) pruefe(g.r.ereignis && g.r.ereignis.art === 'wechsel', 'Wechsel nach 40 s Drücken (' + g.mitglieder.length + ')');
          else pruefe(!g.r.ereignis, 'kein Wechsel ohne zweite Person');
        }
        const auf = R.aktuellerAuftrag(st, g);
        pruefe(!!auf && !!auf.person, 'Gruppe ' + g.id + ' (' + g.mitglieder.length + '): jemand für ' + (auf && auf.knopf));
        if (!auf || !auf.person) break;
        const wer = auf.person;
        pruefe(g.r.knoepfe[wer].includes(auf.knopf), 'Gruppe ' + g.id + ': ' + wer + ' (' + g.r.rollen[wer] + ') hat Knopf ' + auf.knopf);
        const sicht = R.handyAnsicht(st, wer, t).rt.r;
        if (nr === 1 && auf.art === 'schritt') pruefe(sicht.knoepfe.length === 1 && sicht.knoepfe[0].k === auf.knopf, 'Runde 1: nur der nächste Knopf (' + auf.knopf + ')');
        if (nr === 2) pruefe(sicht.knoepfe.length <= 3, 'Runde 2: höchstens 3 Knöpfe');
        if (nr === 3) pruefe(sicht.knoepfe.length <= 6, 'Runde 3: höchstens 6 Knöpfe');
        pruefe(auf.art !== 'schritt' && auf.art !== 'ereignis' || sicht.knoepfe.some((k) => k.k === auf.knopf), 'Runde ' + nr + ': der richtige Knopf ist sichtbar (' + auf.knopf + ')');
        if (nr >= 2 && sicht.knoepfe.length >= 3) pruefe(sicht.knoepfe.some((k) => R.KNOEPFE[k.k].falsch || k.k !== auf.knopf), 'Runde ' + nr + ': nicht nur richtige Knöpfe');
        // Wer den angesagten Knopf hat, ist zuständig: Niemand sonst darf ihn sehen
        for (const m of g.mitglieder) {
          if (m === wer || (auf.art === 'ereignis' && g.mitglieder.length && R.handyAnsicht(st, m, t).rt.r.knoepfe.some((k) => k.k === auf.knopf) && m !== g.r.hdm.person && g.r.rollen[m] !== 'L')) continue;
          pruefe(!R.handyAnsicht(st, m, t).rt.r.knoepfe.some((k) => k.k === auf.knopf), 'Runde ' + nr + ': nur Zuständige sehen „' + auf.knopf + '“ (' + g.r.rollen[m] + ')');
        }
        const lt = R.handyAnsicht(st, g.r.leitung, t).rt.r.tipp;
        if (auf.art === 'schritt') pruefe(lt && lt.selbst === (wer === g.r.leitung), 'Teamleitung: „selbst machen“ nur bei eigener Aufgabe');
        t += 3000;
        if (falschEinmal && !fehlerGemacht && g.r.rollen[wer] !== 'L') {
          const e0 = R.spielen(st, wer, { typ: 'knopf', knopf: auf.knopf }, t);
          pruefe(e0.ergebnis === 'gesperrt', 'ohne „Verstanden“ gesperrt');
          R.spielen(st, wer, { typ: 'verstanden' }, t);
          const falsch = g.r.knoepfe[wer].find((k) => R.KNOEPFE[k].falsch);
          if (falsch) { const vor = R.punkteSumme(g.r); const e1 = R.spielen(st, wer, { typ: 'knopf', knopf: falsch }, t); pruefe(e1.ergebnis === 'falsch' && R.punkteSumme(g.r) === vor + R.PUNKTE.falsch, 'falscher Knopf: −20 Punkte'); }
          fehlerGemacht = true;
        }
        if (auf.knopf === 'weiterdruecken' && nr === 2) {
          // Druckfläche statt Knopf: zählt wie „Sofort weiterdrücken“
          pruefe(R.handyAnsicht(st, wer, t).rt.r.hdm.weiterErlaubt === true, 'Druckfläche zeigt „weiterdrücken“');
          const vorB = g.r.punkte.beruehrt;
          const ed = R.spielen(st, wer, { typ: 'drueck', n: 1, imZiel: 0, pauseMs: 0, beruehrt: 0, weiter: 1, freq: 0 }, t);
          pruefe(ed.weiter === true && !g.r.hdm.haendeWeg && g.r.punkte.beruehrt === vorB, 'Tippen auf die Druckfläche = sofort weiterdrücken (ohne Abzug)');
          continue;
        }
        if (g.r.rollen[wer] !== 'L') R.spielen(st, wer, { typ: 'verstanden' }, t);
        const e = R.spielen(st, wer, { typ: 'knopf', knopf: auf.knopf }, t);
        pruefe(e.ergebnis === 'richtig', 'Schritt ' + auf.knopf + ' richtig (' + JSON.stringify(e) + ')');
        if (e.mini === 'aed') {
          pruefe(R.aktuellerAuftrag(st, g) === null, 'Team wartet, bis die Elektroden kleben');
          const hv = R.handyAnsicht(st, g.r.leitung, t);
          pruefe(hv.rt.r.tipp && hv.rt.r.tipp.warten, 'Teamleitung sieht: warten');
          pruefe(R.handyAnsicht(st, wer, t).rt.r.mini.art === 'aed', 'AED-Aufgabe am Handy');
          R.spielen(st, wer, { typ: 'fertig', fehler: 1 }, t);
          pruefe(g.r.hdm.haendeWeg, 'AED analysiert: Hände weg');
          const p = g.r.hdm.person, vor = R.punkteSumme(g.r);
          R.spielen(st, p, { typ: 'drueck', n: 3, imZiel: 0, pauseMs: 0, beruehrt: 1, freq: 0 }, t);
          pruefe(R.punkteSumme(g.r) === vor + R.PUNKTE.beruehrt, 'Berühren während der Analyse: −20');
        }
        if (e.mini === 'notruf' && nr === 1) {
          pruefe(g.r.aktion && g.r.aktion.art === 'notruf' && R.aktuellerAuftrag(st, g) === null, 'Runde 1: Team wartet auf den Notruf');
          R.spielen(st, wer, { typ: 'fertig', fehler: 0 }, t);
          pruefe(!g.r.aktion && !g.r.hdm.haendeWeg, 'Notruf fertig (ohne „Hände weg“)');
        } else if (e.mini === 'notruf') {
          pruefe(!!g.r.laufend[wer] && R.handyAnsicht(st, wer, t).rt.r.mini.art === 'notruf', 'Notruf läuft am Handy, das Team macht weiter');
          R.spielen(st, wer, { typ: 'fertig', fehler: 0 }, t);
          pruefe(!g.r.laufend[wer], 'Notruf fertig');
        }
        if (auf.knopf === 'hdm_start') pruefe(R.handyAnsicht(st, wer, t).rt.r.hdm.ich === true, 'Druckfläche beim Drücken');
      }
      if (g.mitglieder.length >= 3 && nr >= 2) pruefe(angehoerigeGesehen || g.r.angehoerigeGemacht, 'Angehörige kommen (' + g.mitglieder.length + ')');
      if (nr === 1) pruefe(!angehoerigeGesehen && !g.r.angehoerigeGemacht, 'Runde 1: keine Wendungen');
      pruefe(!!g.r.ende, 'Gruppe ' + g.id + ' Runde ' + nr + ' fertig');
      pruefe(g.ergebnisse[nr] && g.ergebnisse[nr].fertig && g.ergebnisse[nr].punkte > 100, 'Ergebnis mit Punkten gespeichert (' + (g.ergebnisse[nr] && g.ergebnisse[nr].punkte) + ')');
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

/* ---------- Minuspunkte und Nachzügler ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 8; i++) R.anmelden(st, 'idx' + String(i).padStart(6, '0'), 'P' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0);
  R.lehrer(st, { typ: 'einteilen' }, 0);
  pruefe(st.rt.gruppen.length === 2, '8 → 2 Gruppen');
  R.anmelden(st, 'nachzuegler1', 'Neu', false, 0);
  pruefe(st.rt.gruppen.some((g) => g.mitglieder.includes('nachzuegler1')), 'Nachzügler eingeteilt');
  R.lehrer(st, { typ: 'runde', nr: 3 }, 0); R.lehrer(st, { typ: 'start' }, 0);
  const g = st.rt.gruppen[0];
  const l = g.r.leitung;
  R.spielen(st, l, { typ: 'ichleite' }, 50);
  for (const m of Object.keys(g.r.rollen)) if (m !== l) R.spielen(st, m, { typ: 'verstanden' }, 50);
  const e = R.spielen(st, l, { typ: 'knopf', knopf: 'puls_hand' }, 100);
  pruefe(e.ergebnis === 'falsch' && R.punkteSumme(g.r) === R.PUNKTE.falsch, 'Teamleitung: falscher Knopf = −20 Punkte');
  const tipp = R.handyAnsicht(st, l, 100).rt.r.tipp;
  pruefe(tipp && tipp.selbst === true && tipp.ab <= 100 && tipp.text === R.KNOEPFE.ansprechen.text, 'eigene Aufgabe sofort als „selbst machen“');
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

/* ---------- Punkte: Tempo-Bonus und Pausen beim Drücken ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 4; i++) R.anmelden(st, 'pkt' + String(i).padStart(6, '0'), 'P' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  R.lehrer(st, { typ: 'runde', nr: 1 }, 0); R.lehrer(st, { typ: 'start' }, 0);
  const g = st.rt.gruppen[0], l = g.r.leitung;
  R.spielen(st, l, { typ: 'ichleite' }, 0);
  for (const m of g.mitglieder) if (m !== l) R.spielen(st, m, { typ: 'verstanden' }, 0);
  const e1 = R.spielen(st, l, { typ: 'knopf', knopf: 'ansprechen' }, 3000);
  pruefe(e1.plus === 40 && e1.tempo === 30, 'schnell (3 s): +10 und +30');
  let a = R.aktuellerAuftrag(st, g);
  R.spielen(st, a.person, { typ: 'verstanden' }, 11000);
  const e2 = R.spielen(st, a.person, { typ: 'knopf', knopf: a.knopf }, 11000);
  pruefe(e2.plus === 10 + R.tempoBonus(8000) && R.tempoBonus(8000) === 17, 'mittel (8 s): +10 und +17');
  R.spielen(st, a.person, { typ: 'fertig', fehler: 2 }, 12000);
  pruefe(g.r.punkte.mini === 2 * R.PUNKTE.miniFehler, 'Notruf: 2 Fehler = −20');
  let t = 12000;
  for (let i = 0; i < 6 && !g.r.hdm.an; i++) { a = R.aktuellerAuftrag(st, g); t += 2000; if (g.r.rollen[a.person] !== 'L') R.spielen(st, a.person, { typ: 'verstanden' }, t); R.spielen(st, a.person, { typ: 'knopf', knopf: a.knopf }, t); if (a.mini) R.spielen(st, a.person, { typ: 'fertig', fehler: 0 }, t); }
  pruefe(g.r.hdm.an, 'Herzdruckmassage läuft');
  const p = g.r.hdm.person;
  t += 3000; R.spielen(st, p, { typ: 'drueck', n: 5, imZiel: 5, pauseMs: 2500, beruehrt: 0, freq: 110 }, t);
  pruefe(g.r.punkte.pause === -4, 'Pause beim Drücken: 2,5 s = −4');
  // Beatmen: kurze Pause erlaubt
  a = R.aktuellerAuftrag(st, g);
  pruefe(a.knopf === 'beatmen', 'jetzt beatmen');
  R.spielen(st, l, { typ: 'knopf', knopf: 'beatmen' }, t);
  R.spielen(st, p, { typ: 'drueck', n: 0, imZiel: 0, pauseMs: 3000, beruehrt: 0, freq: 0 }, t + 2000);
  pruefe(g.r.punkte.pause === -4, 'Pause zum Beatmen kostet nichts');
  pruefe(R.taktPunkte(g.r) === 0 || R.taktPunkte(g.r) <= 50, 'Takt-Punkte höchstens 50');
}

/* ---------- Proberunde (Runde 0) ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 4; i++) R.anmelden(st, 'prb' + String(i).padStart(6, '0'), 'Q' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  pruefe(st.rt.runde === null, 'vor der Proberunde: keine Runde');
  pruefe(R.lehrer(st, { typ: 'runde', nr: 0 }, 0) && st.rt.runde === 0, 'Proberunde vorbereitet');
  R.lehrer(st, { typ: 'start' }, 0);
  const g = st.rt.gruppen[0], l = g.r.leitung;
  R.spielen(st, l, { typ: 'ichleite' }, 0);
  for (const m of g.mitglieder) if (m !== l) R.spielen(st, m, { typ: 'verstanden' }, 0);
  for (const m of g.mitglieder) pruefe(R.handyAnsicht(st, m, 0).rt.r.knoepfe.length <= 1, 'Proberunde: höchstens ein Knopf');
  // Hilfe erst nach 6 s, nur für die zuständige Person
  let t = 0, falschGetestet = false;
  for (let k = 0; k < 10 && !g.r.ende; k++) {
    const a = R.aktuellerAuftrag(st, g);
    if (g.r.rollen[a.person] !== 'L') {
      const h = R.handyAnsicht(st, a.person, t).rt.r.hilfe;
      pruefe(h && h.meins && h.ab === g.r.seit + R.PROBE_HILFE_MS, 'Hilfe für die zuständige Person');
      const andere = g.mitglieder.find((m) => m !== a.person && g.r.rollen[m] !== 'L');
      if (andere) pruefe(!R.handyAnsicht(st, andere, t).rt.r.hilfe.meins, 'keine Hilfe für andere');
      if (!falschGetestet && andere && R.handyAnsicht(st, andere, t).rt.r.knoepfe.length) {
        const k2 = R.handyAnsicht(st, andere, t).rt.r.knoepfe[0].k;
        R.spielen(st, andere, { typ: 'verstanden' }, t);
        const vor = R.punkteSumme(g.r);
        const e = R.spielen(st, andere, { typ: 'knopf', knopf: k2 }, t);
        pruefe(e.ergebnis === 'falsch' && R.punkteSumme(g.r) === vor + R.PUNKTE.falsch, 'Proberunde: falscher Moment kostet sofort 20 Punkte');
        falschGetestet = true;
      }
    } else {
      pruefe(R.handyAnsicht(st, l, t).rt.r.tipp.selbst === true, 'Teamleitung: „Machen Sie das jetzt selbst“');
    }
    t += 2000;
    if (g.r.rollen[a.person] !== 'L') R.spielen(st, a.person, { typ: 'verstanden' }, t);
    const e = R.spielen(st, a.person, { typ: 'knopf', knopf: a.knopf }, t);
    pruefe(e.ergebnis === 'richtig', 'Probe-Schritt ' + a.knopf);
    if (a.knopf === 'notruf') pruefe(e.mini === 'notruf' && g.r.aktion, 'Proberunde: Notruf, Team wartet');
    if (a.knopf === 'hdm_start') pruefe(e.mini === 'takt' && g.r.aktion && !g.r.hdm.an, 'Proberunde: 10-mal im Takt drücken');
    if (e.mini) R.spielen(st, a.person, { typ: 'fertig', fehler: 0 }, t + 500);
  }
  pruefe(!!g.r.ende && g.ergebnisse[0] && g.ergebnisse[0].fertig, 'Proberunde geschafft');
  pruefe(falschGetestet, 'falscher Knopf getestet');
  pruefe(R.rangliste(st)[0].punkte === 0 && R.rangliste(st)[0].runden === 0, 'Proberunde zählt nicht für die Rangliste');
  R.lehrer(st, { typ: 'stopp' }, t + 1000);
  R.lehrer(st, { typ: 'runde', nr: 1 }, t + 2000);
  pruefe(g.r.nr === 1 && g.r.leitung !== l, 'Runde 1: andere Teamleitung als in der Proberunde');
}

/* ---------- Bots: Team auffüllen und ausgefallene Person ersetzen ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 3; i++) R.anmelden(st, 'bt' + String(i).padStart(7, '0'), 'B' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  const g = st.rt.gruppen[0];
  pruefe(g.mitglieder.length === 3, '3 Personen im Team');
  pruefe(R.lehrer(st, { typ: 'botDazu', id: g.id }, 0) && g.mitglieder.length === 4, 'Bot ergänzt das Team auf 4');
  const botId = g.mitglieder.find((m) => R.istBot(st, m));
  pruefe(!R.lehrer(st, { typ: 'botDazu', id: g.id }, 0), 'kein zweiter Bot bei 4 Personen');
  for (const nr of [0, 1, 2, 3]) {
    R.lehrer(st, { typ: 'runde', nr }, 0); R.lehrer(st, { typ: 'start' }, 0);
    pruefe(g.r.leitung !== botId, 'Runde ' + nr + ': Bot ist nie Teamleitung');
    let t = 0;
    for (let k = 0; k < 400 && !g.r.ende; k++) {
      t += 500;
      R.lehrer(st, { typ: 'bots' }, t);
      if (g.r.angetreten === false) {
        if (!R.istBot(st, g.r.leitung) && !g.r.ichLeite) R.spielen(st, g.r.leitung, { typ: 'ichleite' }, t);
        for (const m of g.mitglieder) if (!R.istBot(st, m) && m !== g.r.leitung && g.r.ichLeite) R.spielen(st, m, { typ: 'verstanden' }, t);
        continue;
      }
      // Menschen: Mini-Aufgaben sofort fertig, Drücken melden
      if (g.r.aktion && !R.istBot(st, g.r.aktion.id)) R.spielen(st, g.r.aktion.id, { typ: 'fertig', fehler: 0 }, t);
      for (const id of Object.keys(g.r.laufend)) if (!R.istBot(st, id)) R.spielen(st, id, { typ: 'fertig', fehler: 0 }, t);
      const a = R.aktuellerAuftrag(st, g);
      if (!a || !a.person) continue;
      let wer = a.person;
      if (a.art === 'ereignis') wer = g.mitglieder.find((m) => !R.istBot(st, m) && g.r.rollen[m] !== 'L' && m !== g.r.hdm.person && !g.r.laufend[m]) || null;
      if (!wer || R.istBot(st, wer) || t % 3000) continue;   // Menschen handeln alle 3 s, der Bot selbst
      if (g.r.rollen[wer] !== 'L') R.spielen(st, wer, { typ: 'verstanden' }, t);
      R.spielen(st, wer, { typ: 'knopf', knopf: a.knopf }, t);
    }
    pruefe(!!g.r.ende, 'Runde ' + nr + ' mit Bot geschafft');
    pruefe(g.r.meldungen.some((m) => m.text.startsWith('🤖')) || nr === 0, 'Runde ' + nr + ': Bot sagt etwas auf den Handys');
    R.lehrer(st, { typ: 'stopp' }, t + 1000);
  }
  // Teamleitung fällt aus: Bot übernimmt und sagt die Aufgaben auf den Handys an
  R.lehrer(st, { typ: 'runde', nr: 1 }, 0); R.lehrer(st, { typ: 'start' }, 0);
  const l = g.r.leitung;
  pruefe(R.lehrer(st, { typ: 'botAn', id: l }, 0) && R.istBot(st, l), 'Bot übernimmt die Teamleitung');
  let t = 0, ansage = false;
  for (let k = 0; k < 600 && !g.r.ende; k++) {
    t += 500; R.lehrer(st, { typ: 'bots' }, t);
    if (g.r.angetreten === false) { for (const m of g.mitglieder) if (!R.istBot(st, m) && g.r.ichLeite) R.spielen(st, m, { typ: 'verstanden' }, t); continue; }
    if (g.r.meldungen.some((m) => m.text.startsWith('🤖 B') && m.text.includes('!“') && !m.text.includes('Verstanden'))) ansage = true;
    if (g.r.aktion && !R.istBot(st, g.r.aktion.id)) R.spielen(st, g.r.aktion.id, { typ: 'fertig', fehler: 0 }, t);
    for (const id of Object.keys(g.r.laufend)) if (!R.istBot(st, id)) R.spielen(st, id, { typ: 'fertig', fehler: 0 }, t);
    const a = R.aktuellerAuftrag(st, g);
    if (!a || !a.person || R.istBot(st, a.person) || t % 3000) continue;
    R.spielen(st, a.person, { typ: 'verstanden' }, t); R.spielen(st, a.person, { typ: 'knopf', knopf: a.knopf }, t);
  }
  pruefe(!!g.r.ende && ansage, 'Runde mit Bot als Teamleitung geschafft, Ansagen auf den Handys');
  pruefe(R.lehrer(st, { typ: 'botAus', id: l }, t) && !R.istBot(st, l), 'Person übernimmt wieder selbst');
  R.lehrer(st, { typ: 'stopp' }, t + 1000);
  R.lehrer(st, { typ: 'einteilen' }, t + 2000);
  pruefe(!st.personen[botId], 'Neu auslosen: Ergänzungs-Bot fällt weg');
}

/* ---------- Bots machen wenige Fehler ---------- */
{
  let k = 0, m = 0;
  for (let i = 0; i < 4000; i++) { if (R.botWuerfel('s' + i + ':' + (1797150000000 + i * 977) + 'botabc' + 'f', R.BOT_FEHLER.knopf)) k++; if (R.botWuerfel('botabcm' + (1797150000000 + i * 3001), R.BOT_FEHLER.mini)) m++; }
  pruefe(k / 4000 > 0.08 && k / 4000 < 0.16, 'Bot: etwa jeder 8. Knopf zuerst falsch (' + (100 * k / 4000).toFixed(1) + ' %)');
  pruefe(m / 4000 > 0.2 && m / 4000 < 0.3, 'Bot: Notruf/AED etwa jedes 4. Mal mit einem Fehler (' + (100 * m / 4000).toFixed(1) + ' %)');
}

/* ---------- Tempo-Bonus und Gleichstand ---------- */
{
  pruefe(R.tempoBonus(2000) === 30 && R.tempoBonus(3000) === 30 && R.tempoBonus(9000) === 15 && R.tempoBonus(15000) === 0 && R.tempoBonus(20000) === 0, 'Tempo-Bonus: 30 bis 3 s, 15 bei 9 s, 0 ab 15 s');
  pruefe(R.tempoBonus(4000) === 28 && R.tempoBonus(4500) === 26, 'Tempo-Bonus fein abgestuft');
  const st = R.neuerStand();
  for (let i = 0; i < 8; i++) R.anmelden(st, 'gl' + String(i).padStart(7, '0'), 'G' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  const [a, b] = st.rt.gruppen;
  a.ergebnisse = { 1: { punkte: 500, fertig: true, zeit: 100000 }, 2: { punkte: 500, fertig: true, zeit: 100000 }, 3: { punkte: 500, fertig: true, zeit: 100001 } };
  b.ergebnisse = { 1: { punkte: 500, fertig: true, zeit: 100000 }, 2: { punkte: 500, fertig: true, zeit: 100000 }, 3: { punkte: 500, fertig: true, zeit: 100000 } };
  const rl = R.rangliste(st);
  pruefe(rl[0].id === b.id && rl[0].gleichstand && rl[1].gleichstand, 'Gleiche Punkte: schnellere Gesamtzeit gewinnt (1 ms reicht)');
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
  R.anmelden(st, 'cccccccc2', 'Bea', false, 0);
  pruefe(R.melden(st, 'cccccccc2', { teil: 'tag', karte: 10, wdh: 2, status: 'arbeitet', fehler: ['k6a', 'k6b'] }, 7) && st.personen.cccccccc2.tag.wdh === 2 && st.personen.cccccccc2.tag.herzen === null, 'Tag neue Version: Wiederholung ohne Herzen');
  pruefe(!R.melden(st, 'cccccccc2', { teil: 'tag', karte: 3, wdh: 99, status: 'arbeitet' }, 8), 'Tag: wdh begrenzt');
  pruefe(R.melden(st, 'cccccccc1', { teil: 'takt', runde: 1, live: { freq: 112, n: 10 } }, 7), 'Takt live');
  pruefe(R.melden(st, 'cccccccc1', { teil: 'takt', runde: 1, ergebnis: { score: 80, freq: 111, langePausen: 0, imZiel: 85 } }, 8), 'Takt Ergebnis');
  pruefe(!R.melden(st, 'cccccccc1', { teil: 'takt', runde: 3 }, 8), 'falsche Runde abgelehnt');
}

/* ---------- Proberunde im 3er-Team: jede Person genau eine Aufgabe (ohne „AED holen“); 4er-Team mit ---------- */
for (const n of [3, 4, 5]) {
  const st = R.neuerStand();
  for (let i = 0; i < n; i++) R.anmelden(st, 'drei' + n + String(i).padStart(5, '0'), 'D' + n + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  R.lehrer(st, { typ: 'runde', nr: 0 }, 0);
  const g = st.rt.gruppen[0], r = g.r;
  const schritte = R.PROBE.schritte.filter((s) => (!s.nurMitH || Object.values(r.rollen).includes('H')) && (!s.nurMitA || Object.values(r.rollen).includes('A')));
  const wer = schritte.map((s) => R.personFuerRolle(r.rollen, s.rolle === 'P' ? 'D' : s.rolle));
  pruefe(new Set(wer).size === wer.length && wer.length === n, n + 'er-Team, Proberunde: jede Person genau eine Aufgabe (' + schritte.map((s) => s.knopf).join(', ') + ')');
  pruefe(n === 3 ? !schritte.some((s) => s.knopf === 'aed_holen') : schritte.some((s) => s.knopf === 'aed_holen'), n + 'er-Team: „AED holen“ ' + (n === 3 ? 'fällt weg' : 'bleibt'));
  // ganz durchspielen
  R.lehrer(st, { typ: 'start' }, 0);
  R.spielen(st, r.leitung, { typ: 'ichleite' }, 1);
  for (const m of g.mitglieder) if (m !== r.leitung) R.spielen(st, m, { typ: 'verstanden' }, 2);
  for (let t = 3; t < 60 && !r.ende; t++) {
    if (r.aktion) { R.spielen(st, r.aktion.id, { typ: 'fertig', fehler: 0 }, t); continue; }
    const a = R.aktuellerAuftrag(st, g);
    if (r.rollen[a.person] !== 'L') R.spielen(st, a.person, { typ: 'verstanden' }, t);
    R.spielen(st, a.person, { typ: 'knopf', knopf: a.knopf }, t);
  }
  pruefe(!!r.ende && g.ergebnisse[0].fertig && g.ergebnisse[0].schritte === n, n + 'er-Team: Proberunde geschafft');
}

/* ---------- Wartemeldung: worauf wartet das Team? ---------- */
{
  const st = R.neuerStand();
  for (let i = 0; i < 4; i++) R.anmelden(st, 'warte' + String(i).padStart(5, '0'), 'W' + i, false, 0);
  R.lehrer(st, { typ: 'phase', phase: 'rt' }, 0); R.lehrer(st, { typ: 'einteilen' }, 0);
  R.lehrer(st, { typ: 'runde', nr: 1 }, 0); R.lehrer(st, { typ: 'start' }, 0);
  const g = st.rt.gruppen[0], r = g.r;
  R.spielen(st, r.leitung, { typ: 'ichleite' }, 1);
  for (const m of g.mitglieder) if (m !== r.leitung) R.spielen(st, m, { typ: 'verstanden' }, 2);
  const arten = {};
  for (let t = 3; t < 80 && !r.ende; t++) {
    const a = R.aktuellerAuftrag(st, g);
    if (r.aktion) {
      const andere = g.mitglieder.find((m) => m !== r.aktion.id && r.rollen[m] !== 'L');
      R.spielen(st, andere, { typ: 'verstanden' }, t);
      const e = R.spielen(st, andere, { typ: 'knopf', knopf: r.knoepfe[andere][0] }, t);
      if (e.ergebnis === 'laeuft') arten[e.art] = e.wer;
      R.spielen(st, r.aktion.id, { typ: 'fertig', fehler: 0 }, t);
      continue;
    }
    if (r.rollen[a.person] !== 'L') R.spielen(st, a.person, { typ: 'verstanden' }, t);
    R.spielen(st, a.person, { typ: 'knopf', knopf: a.knopf }, t);
  }
  const nName = st.personen[R.personFuerRolle(r.rollen, 'N')].name, aName = st.personen[R.personFuerRolle(r.rollen, 'A')].name;
  pruefe(arten.notruf === nName, 'Runde 1: Warten auf den Notruf meldet „notruf“ und den Namen (' + arten.notruf + ')');
  pruefe(arten.aed === aName, 'Warten auf den AED meldet „aed“ und den Namen (' + arten.aed + ')');
}

/* ---------- Durable Object ---------- */
{
  const storage = neuerSpeicher();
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
