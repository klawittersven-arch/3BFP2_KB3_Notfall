/* Rea-Team: Bekommt jedes Handy nach jeder Aktion den neuen Stand?
 * Nachbau des Durable Objects mit unechten WebSockets: Jedes Handy merkt sich die letzte Nachricht.
 * Nach jeder Aktion (+ Wartezeit für das gebündelte Senden) muss jedes Handy denselben Stand sehen
 * wie eine frische Abfrage beim Server. Sonst zeigt ein Handy etwas Veraltetes an („es geht nicht weiter“).
 * node tests/push.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
globalThis.WebSocketRequestResponsePair = class {};
const R = await import('../docs/rea-spiel.js');
const { ReaRaum } = await import('../worker/src/rea.js');

let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

function neuerRaum() {
  const m = new Map();
  const sockets = [];
  const storage = { get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async (k) => m.delete(k), deleteAll: async () => m.clear(), setAlarm: async () => {} };
  const ctx = {
    storage, setWebSocketAutoResponse: () => {},
    getWebSockets: (tag) => sockets.filter((s) => !tag || s.tags.includes(tag)),
  };
  const raum = new ReaRaum(ctx, {});
  const handy = (id) => {
    const s = { tags: ['tn', 'tn:' + id], att: { rolle: 'tn', id }, letzte: null, send(t) { this.letzte = JSON.parse(t); }, deserializeAttachment() { return this.att; } };
    sockets.push(s);
    return s;
  };
  return { raum, handy, storage: m };
}

// Was ein Handy anzeigt, ohne Uhrzeiten (die ändern sich ständig)
function kern(v) {
  const r = v && v.rt && v.rt.r;
  if (!r) return JSON.stringify({ phase: v && v.phase, rt: !!(v && v.rt) });
  return JSON.stringify({ angetreten: r.angetreten, ichLeite: r.ichLeite, ichBestaetigt: r.ichBestaetigt, offen: r.offen, schritt: r.schritt, knoepfe: r.knoepfe, tipp: r.tipp ? r.tipp.text : null, ende: r.ende });
}

async function vergleiche(raum, handys, st, wann) {
  await warte(80);   // Handys werden nach 30 ms gebündelt beliefert
  const d = await raum.laden();
  for (const [id, s] of Object.entries(handys)) {
    const soll = kern(R.handyAnsicht(d.st, id, Date.now()));
    const ist = kern(s.letzte);
    pruefe(soll === ist, wann + ': Handy von ' + d.st.personen[id].name + ' ist veraltet\n      zeigt: ' + ist + '\n      richtig: ' + soll);
  }
}

/* ---------- Start einer Runde: „Ich leite!“ – alle „Verstanden!“ (4er-Team, nur Menschen) ---------- */
{
  const { raum, handy } = neuerRaum();
  const S = R.KLASSEN_SCHLUESSEL;
  await raum.sicherstellen('k1', S, 3600000);
  const namen = ['Lea', 'Ben', 'Ida', 'Tom'];
  const ids = namen.map((_, i) => 'geraet' + String(i).padStart(4, '0'));
  for (let i = 0; i < 4; i++) await raum.anmelden(ids[i], namen[i], false);
  await raum.lehrer(S, { typ: 'phase', phase: 'rt' });
  await raum.lehrer(S, { typ: 'einteilen' });
  await raum.lehrer(S, { typ: 'runde', nr: 1 });
  const handys = {};
  for (const id of ids) handys[id] = handy(id);
  await raum.lehrer(S, { typ: 'start' });
  await vergleiche(raum, handys, null, 'nach Rundenstart');

  const st = (await raum.laden()).st;
  const g = st.rt.gruppen[0];
  const leitung = g.r.leitung;
  const andere = ids.filter((x) => x !== leitung);
  await raum.spiel(leitung, { typ: 'ichleite' });
  await vergleiche(raum, handys, null, 'nach „Ich leite!“');
  for (let i = 0; i < andere.length; i++) {
    await raum.spiel(andere[i], { typ: 'verstanden' });
    await vergleiche(raum, handys, null, 'nach „Verstanden!“ Nr. ' + (i + 1));
  }
  const d = await raum.laden();
  pruefe(d.st.rt.gruppen[0].r.angetreten === true, 'Server: Runde läuft nach allen „Verstanden!“');
  const lHandy = handys[leitung].letzte.rt.r;
  pruefe(lHandy.angetreten === true, 'Handy der Teamleitung zeigt die laufende Runde (sonst: „Warten Sie, bis alle Verstanden sagen“ – obwohl alle getippt haben)');
}

/* ---------- Zufallsspiel: 2 Teams spielen Proberunde und Runden 1–3 mit richtigen und falschen Aktionen ----------
 * Nach jeder Aktion wird geprüft, ob alle Handys den richtigen Stand zeigen und ob keine Runde hängen bleibt. */
{
  const { raum, handy } = neuerRaum();
  const S = R.KLASSEN_SCHLUESSEL;
  await raum.sicherstellen('k2', S, 3600000);
  const anzahl = Number(process.env.PERSONEN || 7);       // 7 → ein 4er- und ein 3er-Team
  const ids = [];
  for (let i = 0; i < anzahl; i++) { const id = 'zufall' + String(i).padStart(4, '0'); ids.push(id); await raum.anmelden(id, 'P' + i, false); }
  await raum.lehrer(S, { typ: 'phase', phase: 'rt' });
  await raum.lehrer(S, { typ: 'einteilen' });
  const handys = {};
  for (const id of ids) handys[id] = handy(id);
  const zufall = (n) => Math.floor(Math.random() * n);
  const veraltet = new Set();
  let schritteGesamt = 0;
  for (const nr of [0, 1, 2, 3]) {
    await raum.lehrer(S, { typ: 'runde', nr });
    await raum.lehrer(S, { typ: 'start' });
    let aktionen = 0;
    while (aktionen < 400) {
      await warte(45);   // Handys werden nach 30 ms beliefert
      const st = (await raum.laden()).st;
      if (st.rt.gruppen.every((g) => !g.r || g.r.ende)) break;
      aktionen++;
      const g = st.rt.gruppen[zufall(st.rt.gruppen.length)];
      const r = g.r;
      if (!r || r.ende) continue;
      // Die Person handelt nach dem, was IHR Handy zeigt (wie im Unterricht)
      const auf = R.aktuellerAuftrag(st, g);
      const richtig = Math.random() < 0.7;
      const id = richtig && auf && auf.person ? auf.person : g.mitglieder[zufall(g.mitglieder.length)];
      const v = handys[id].letzte && handys[id].letzte.rt && handys[id].letzte.rt.r;
      if (!v) continue;
      const sende = (d) => raum.spiel(id, R.aktionAusDaten(d));
      if (!v.angetreten) await sende({ typ: v.rolle === 'L' ? 'ichleite' : 'verstanden' });
      else if (v.mini) await sende({ typ: 'fertig', fehler: zufall(2) });
      else if (v.hdm && v.hdm.ich && v.hdm.an && Math.random() < 0.3) await sende({ typ: 'drueck', n: 5, imZiel: 4, pauseMs: 0, beruehrt: 0, freq: 110, weiter: v.hdm.weiterErlaubt ? 1 : 0 });
      else {
        const k = richtig && auf && auf.person === id && v.knoepfe.some((x) => x.k === auf.knopf) ? auf.knopf : (v.knoepfe.length ? v.knoepfe[zufall(v.knoepfe.length)].k : null);
        if (!k) continue;
        if (v.rolle !== 'L') await sende({ typ: 'verstanden' });
        await sende({ typ: 'knopf', knopf: k });
      }
      await warte(45);
      const d = await raum.laden();
      for (const hid of ids) {
        const soll = kern(R.handyAnsicht(d.st, hid, Date.now())), ist = kern(handys[hid].letzte);
        if (soll !== ist && !veraltet.has(nr + hid)) { veraltet.add(nr + hid); pruefe(false, (nr ? 'Runde ' + nr : 'Proberunde') + ', Aktion ' + aktionen + ': Handy ' + d.st.personen[hid].name + ' veraltet\n      zeigt: ' + ist + '\n      richtig: ' + soll); }
      }
    }
    const st = (await raum.laden()).st;
    for (const g of st.rt.gruppen) {
      const r = g.r;
      pruefe(r && r.ende, (nr ? 'Runde ' + nr : 'Proberunde') + ', Team ' + g.id + ' (' + g.mitglieder.length + ' Personen): Runde nach ' + aktionen + ' Zufallsaktionen fertig (hängt sonst bei Schritt ' + (r && r.schritt) + ', Auftrag ' + JSON.stringify(R.aktuellerAuftrag(st, g)) + ')');
      if (r) schritteGesamt += r.schritt;
    }
    await raum.lehrer(S, { typ: 'stopp' });
  }
  pruefe(schritteGesamt > 0, 'Zufallsspiel hat Schritte geschafft');
}

console.log((nok ? '✗ ' : '✓ ') + ok + ' Prüfungen bestanden, ' + nok + ' fehlgeschlagen');
process.exit(nok ? 1 : 0);
