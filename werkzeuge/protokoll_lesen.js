/* Rea-Protokoll lesbar machen (Fehlersuche).
 *   node werkzeuge/protokoll_lesen.js Rea-Protokoll_k1_2026-12-14_1602.json            → Auffälligkeiten + Zeitleiste
 *   node werkzeuge/protokoll_lesen.js Datei.json --team A --runde 1                       → nur dieses Team / diese Runde
 *   node werkzeuge/protokoll_lesen.js Datei.json --alles                                   → auch jede Drück-Meldung
 * Das Protokoll kommt vom Beamer: ☰ → „📋 Protokoll herunterladen (Fehlersuche)“. */
import { readFileSync } from 'node:fs';
import { KNOEPFE, namenAehnlich } from '../docs/rea-spiel.js';

const args = process.argv.slice(2);
const datei = args.find((a) => !a.startsWith('--') && !/^[A-F0-3]$/.test(a));
if (!datei) { console.log('Aufruf: node werkzeuge/protokoll_lesen.js <Protokoll.json> [--team A] [--runde 1] [--alles]'); process.exit(1); }
const opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : null; };
const P = JSON.parse(readFileSync(datei, 'utf8'));
const E = P.eintraege || [];
const nurTeam = opt('team'), nurRunde = opt('runde') !== null ? Number(opt('runde')) : null, alles = !!opt('alles');

// Am Beamer zusammengeführte Einträge stehen nicht mehr in „personen“ – ihr Name steht beim Eintrag „zusammen“
const altNamen = {};
for (const e of E) if (e.lehrer === 'zusammen' && e.mit && e.mitName) altNamen[e.mit] = e.mitName;
const name = (id) => (id && P.personen[id] ? P.personen[id].name : id && altNamen[id] ? altNamen[id] + ' (zusammengeführt)' : id ? '(' + String(id).slice(0, 6) + ')' : '–');
const zeit = (t) => { const d = new Date(t); return d.toLocaleTimeString('de-DE', { timeZone: 'Europe/Berlin' }) + '.' + String(Math.floor((t % 1000) / 100)); };
const sek = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
const knopf = (k) => (KNOEPFE[k] ? '„' + KNOEPFE[k].text + '“' : k);
const dran = (d) => { if (!d) return '–'; const [k, p] = d.split('@'); return d.startsWith('warten:') ? 'Team wartet (' + d.slice(7).split('@')[0] + ' von ' + name(p) + ')' : knopf(k) + (p ? ' → ' + name(p) : ''); };
const ROLLE = { L: 'Leitung', D: 'Drücken', N: 'Notruf', A: 'AED', NA: 'Notruf+AED', H: 'Helfer' };
const rundeName = (nr) => (nr === 0 ? 'Probe' : 'R' + nr);
const passt = (e) => (!nurTeam || e.team === nurTeam) && (nurRunde === null || e.nr === nurRunde);

console.log('Protokoll ' + P.raum + ' · exportiert ' + new Date(P.exportiert).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) + ' · ' + E.length + ' Einträge\n');

/* ---------- Auffälligkeiten ---------- */
const hinweise = [];
// Runden-Starts der Lehrkraft (für den Start-Handschlag)
const starts = E.filter((e) => e.lehrer === 'start').map((e) => e.t);
const startVor = (t) => starts.filter((s) => s <= t).pop() || null;
// je Team und Runde
const gruppen = new Map();
for (const e of E) if (e.team && e.nr !== undefined && e.typ) { const k = e.team + '|' + e.nr; if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(e); }
for (const [k, liste] of gruppen) {
  const [team, nrS] = k.split('|'); const nr = Number(nrS);
  if (!passt({ team, nr })) continue;
  const titel = 'Team ' + team + ' ' + rundeName(nr);
  // 1) Start: „Ich leite!“ → letztes „Verstanden“ → erster Klick der Teamleitung
  const il = liste.find((e) => e.typ === 'ichleite' && e.start), los = liste.find((e) => e.start === 'los');
  const s0 = il ? startVor(il.t) : null;
  if (il && s0 && il.t - s0 > 20000) hinweise.push(titel + ': „Ich leite!“ erst ' + sek(il.t - s0) + ' nach dem Rundenstart (' + name(il.id) + ')');
  if (il && !los) hinweise.push(titel + ': Start nie abgeschlossen – offen blieb, wer kein „Verstanden“ getippt hat');
  if (los) {
    const leitung = il ? il.id : null;
    const erster = liste.find((e) => e.t > los.t && e.typ === 'knopf' && e.id === leitung);
    const egal = liste.find((e) => e.t > los.t && e.typ === 'knopf');
    if (erster && erster.t - los.t > 8000) hinweise.push(titel + ': Teamleitung ' + name(leitung) + ' tippt erst ' + sek(erster.t - los.t) + ' nach dem letzten „Verstanden“ (Handy nicht aktualisiert? Erster Klick im Team: ' + (egal ? name(egal.id) + ' ' + knopf(egal.knopf) + ' → ' + egal.erg : '–') + ')');
  }
  // 2) Lange Wartezeiten zwischen zwei Schritten
  const fertig = liste.filter((e) => e.schrittDanach !== undefined);
  let vorher = los || il;
  for (const f of fertig) {
    if (vorher && f.t - vorher.t > 30000) {
      const dazw = liste.filter((e) => e.t > vorher.t && e.t < f.t && e.typ === 'knopf');
      const zaehl = (erg) => dazw.filter((e) => e.erg === erg).length;
      hinweise.push(titel + ', Schritt ' + (f.schritt + 1) + ' ' + dran(f.dran) + ': ' + sek(f.t - vorher.t) + ' gewartet · dazwischen ' + zaehl('falsch') + '× falsch, ' + zaehl('gesperrt') + '× ohne „Verstanden“, ' + zaehl('laeuft') + '× „AED läuft“');
    }
    vorher = f;
  }
  // 3) Falsche Knöpfe genauer
  for (const e of liste.filter((x) => x.typ === 'knopf' && x.erg === 'falsch')) {
    const [dk, dp] = String(e.dran || '').split('@');
    if (e.knopf === dk && dp && dp !== e.id) e.art = 'richtiger Knopf, aber ' + name(dp) + ' ist zuständig';
    else if (KNOEPFE[e.knopf] && KNOEPFE[e.knopf].falsch) e.art = 'Ablenker';
    else e.art = 'eigene Aufgabe, aber noch nicht dran';
  }
  const arten = {};
  for (const e of liste.filter((x) => x.art)) { const s = name(e.id) + ': ' + e.art; arten[s] = (arten[s] || 0) + 1; }
  for (const [s, n] of Object.entries(arten)) if (n >= 3) hinweise.push(titel + ': ' + n + '× falsch – ' + s);
  // 4) Gesperrte Klicks (Knopf ohne „Verstanden“)
  const gesp = {};
  for (const e of liste.filter((x) => x.erg === 'gesperrt')) gesp[e.id] = (gesp[e.id] || 0) + 1;
  for (const [id, n] of Object.entries(gesp)) if (n >= 3) hinweise.push(titel + ': ' + name(id) + ' tippt ' + n + '× einen Knopf ohne vorher „Verstanden“');
}
// 5) Failsafe: Wo hat der unsichtbare Helfer übernommen (Team hing 30 s an derselben Stelle)?
const rett = new Map();
for (const e of E.filter((x) => x.rettung && x.team && passt(x))) {
  const k = 'Team ' + e.team + ' ' + rundeName(e.nr);
  if (!rett.has(k)) rett.set(k, []);
  rett.get(k).push(e.typ === 'knopf' ? knopf(e.knopf) + ' (für ' + name(e.id) + ')' : String(e.rettung).replace('mini:', 'Mini-Aufgabe ') + (e.id ? ' (' + name(e.id) + ')' : ''));
}
for (const [k, l] of rett) hinweise.push('🛟 ' + k + ': Failsafe hat ' + l.length + '× übernommen – ' + l.join(', '));
// 6) Verbindungen
const verb = {};
for (const e of E.filter((x) => x.verbindung && x.id)) { const v = verb[e.id] || (verb[e.id] = { auf: 0, zu: 0, abfrage: 0, geraet: new Set() }); if (e.verbindung === 'ws') v.auf++; if (e.verbindung === 'zu') v.zu++; if (e.verbindung === 'abfrage') v.abfrage++; if (e.geraet) v.geraet.add(e.geraet); }
for (const [id, v] of Object.entries(verb)) {
  if (v.zu >= 5 || v.abfrage >= 3) hinweise.push('Verbindung ' + name(id) + ' (' + [...v.geraet].join(', ') + '): ' + v.auf + '× verbunden, ' + v.zu + '× getrennt' + (v.abfrage ? ', ' + v.abfrage + '× nur Abfrage (WebSocket gesperrt?)' : ''));
}
// 7) Doppelt angemeldet? Ähnliche Namen („Angel“ ↔ „Angel K.“, „Jacy“ ↔ „Jacky“) mit Gerät und letzter Verbindung
const menschen = Object.keys(P.personen).filter((id) => P.personen[id].bot !== 'fuell');
const zuletzt = (id) => { let t = 0; for (const e of E) if (e.id === id && !e.bot && !e.rettung && !e.lehrer && e.t > t) t = e.t; return t; };   // nur das Handy selbst (ohne Bot, Failsafe, Lehrkraft)
for (let i = 0; i < menschen.length; i++) for (let j = i + 1; j < menschen.length; j++) {
  const a = menschen[i], c = menschen[j];
  if (!namenAehnlich(P.personen[a].name, P.personen[c].name)) continue;
  const info = (id) => name(id) + ' (' + ([...((verb[id] || {}).geraet || [])].join(', ') || '?') + ', zuletzt ' + (zuletzt(id) ? zeit(zuletzt(id)) : '–') + (P.personen[id].bot ? ', 🤖 ' + P.personen[id].bot : '') + ')';
  hinweise.push('Doppelt angemeldet? ' + info(a) + ' und ' + info(c));
}
console.log('AUFFÄLLIGKEITEN (' + hinweise.length + ')');
for (const h of hinweise) console.log(' • ' + h);
if (!hinweise.length) console.log(' – keine –');

/* ---------- Geräte ---------- */
console.log('\nGERÄTE');
for (const [id, v] of Object.entries(verb)) console.log(' ' + name(id).padEnd(18) + [...v.geraet].join(', ').padEnd(28) + v.auf + '× verbunden, ' + v.zu + '× getrennt' + (v.abfrage ? ', ' + v.abfrage + '× Abfrage' : ''));

/* ---------- Zeitleiste ---------- */
console.log('\nZEITLEISTE' + (nurTeam ? ' Team ' + nurTeam : '') + (nurRunde !== null ? ' ' + rundeName(nurRunde) : ''));
let druecken = 0;
for (const e of E) {
  if ((nurTeam || nurRunde !== null) && !(e.team && passt(e)) && !e.lehrer) continue;
  if (e.typ === 'drueck' && !alles) { druecken++; continue; }
  let z = zeit(e.t) + ' ';
  if (e.lehrer) z += '👩‍🏫 Lehrkraft: ' + e.lehrer + (e.nr !== undefined ? ' ' + e.nr : '') + (e.phase ? ' ' + e.phase : '') + (e.id ? ' ' + name(e.id) : '') + (e.mit ? ' ← ' + name(e.mit) : '')
    + (e.ohne && e.ohne.length ? ' (nicht ausgelost, weil nicht verbunden: ' + e.ohne.map(name).join(', ') + ')' : '');
  else if (e.nachruecken !== undefined) z += '➕ ' + name(e.id) + ' rückt nach → Team ' + e.nachruecken;
  else if (e.verbindung) z += '📶 ' + (e.id ? name(e.id) : 'Beamer') + ': ' + e.verbindung + (e.geraet ? ' (' + e.geraet + ')' : '') + (e.code ? ' Code ' + e.code : '');
  else if (e.anmelden) z += '👋 ' + name(e.id) + ' meldet sich an: ' + e.anmelden + (e.vorhanden ? ' (Rückfrage: „' + e.vorhanden + '“ gibt es schon)' : '') + (e.von ? ' – von anderem Handy (' + String(e.von).slice(0, 6) + ')' : '');
  else if (e.rettung && !e.typ) z += '🛟 Team ' + e.team + ' ' + rundeName(e.nr) + ' S' + ((e.schritt || 0) + 1) + ' · Failsafe: ' + e.rettung + (e.id ? ' (' + name(e.id) + ')' : '');
  else if (e.melden) z += '📝 ' + name(e.id) + ' ' + e.melden + (e.karte !== undefined ? ' Karte ' + e.karte : '') + (e.status ? ' ' + e.status : '') + (e.score !== undefined ? ' ' + e.score + ' P.' : '');
  else {
    z += 'Team ' + e.team + ' ' + rundeName(e.nr) + ' S' + ((e.schritt || 0) + 1) + ' · ' + name(e.id) + (e.bot ? ' 🤖' : '') + ' (' + (ROLLE[e.rolle] || e.rolle || '?') + ') ';
    if (e.rettung) z += '🛟 Failsafe: ';
    if (e.typ === 'knopf') z += knopf(e.knopf) + ' → ' + e.erg + (e.plus ? ' (' + (e.plus > 0 ? '+' : '') + e.plus + ')' : '') + ' | dran: ' + dran(e.dran) + (e.sah ? ' | sah: ' + e.sah.join(', ') : '') + (e.freiMs !== undefined ? ' | frei noch ' + sek(e.freiMs) : '');
    else if (e.typ === 'drueck') z += 'drückt n=' + e.n + ' im Ziel ' + e.imZiel + (e.pauseMs ? ' Pause ' + e.pauseMs + ' ms' : '') + (e.beruehrt ? ' berührt!' : '');
    else if (e.typ === 'fertig') z += 'Mini-Aufgabe fertig, ' + e.fehler + ' Fehler → ' + e.erg;
    else z += e.typ + ' → ' + e.erg + (e.start ? ' [Start ' + e.start + ']' : '');
    if (e.schrittDanach !== undefined) z += '  ✅ weiter zu S' + (e.schrittDanach + 1);
  }
  console.log(z);
}
if (druecken) console.log('(' + druecken + ' Drück-Meldungen ausgeblendet – mit --alles anzeigen)');
