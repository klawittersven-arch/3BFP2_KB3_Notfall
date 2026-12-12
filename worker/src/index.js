/* KB III · Notfallsituationen (3BFP2) · Woche 6 „Wer zuerst?“ – Cloudflare-Worker für die Beamer-Stunde.
 * (Aufbau wie der Worker kb1-notfall der KB-I-Stunden.)
 *
 * Ein Raum = ein Durable Object „Raum“ (vierstelliger Code, 6 Stunden gültig).
 *
 *   POST /api/raum                          neuen Raum anlegen → { raum, schluessel }
 *   GET  /api/ws?raum=&schluessel=          Live-Verbindung des Beamers
 *   GET  /api/ws?raum=&geraeteId=           Live-Verbindung eines Handys
 *   GET  /api/stand?raum=&schluessel=       Beamer-Stand (Reserve ohne Live-Verbindung)
 *   GET  /api/zustand?raum=&geraeteId=      Handy-Stand (Reserve)
 *   POST /api/lehrer   { raum, schluessel, typ, … }   folie, uhr, themen, einteilen, verschieben, ohneHandy, entfernen, status, vortrag
 *   POST /api/anmelden { raum, geraeteId, name, bestaetigt? }   gleicher Name schon im Raum → 409 { grund: 'name', vorhanden };
 *                      mit bestaetigt („Das bin ich“) übernimmt das Handy den vorhandenen Eintrag → { geraeteId }
 *   POST /api/aktion   { raum, geraeteId, typ: 'abgeholt'|'fertig'|'bereit', wert }   Schritt der eigenen Gruppe
 *   POST /api/melden   { raum, geraeteId, name, check: { stand, gesamt, status, leben, neu }, fehler?, extra? }
 *   POST /api/stimme   { raum, geraeteId, antworten: { E1: 'N'|'G'|'K', … } }   Einstieg, ohne Namen
 *
 * Datensparsamkeit: Zufalls-Geräte-ID, Name (Vorname, ggf. + Anfangsbuchstabe), Gruppe, Stand des Handy-Checks.
 * Nach LEBENSDAUER_MINUTEN löscht ein Alarm den ganzen Raum. Alle Namen bekommt nur der Laptop mit dem
 * geheimen Schlüssel des Raums; ein Handy sieht nur die Namen der eigenen Gruppe.
 */
import { DurableObject } from 'cloudflare:workers';
import * as S from './stunde.js';
import { reaAnfrage, ReaRaum } from './rea.js';
export { ReaRaum };

const MAX_GERAETE = 80;
const MAX_OHNE_HANDY = 20;
const MAX_KOERPER = 2000;
const RAUM_MUSTER = /^\d{4}$/;
const ID_MUSTER = /^[a-z0-9]{8,40}$/;
const PERSON_MUSTER = /^[a-z0-9]{8,40}$/;
const SCHLUESSEL_MUSTER = /^[A-Za-z0-9]{20,64}$/;
const NAME_MUSTER = /^[A-Za-z0-9ÄÖÜäöüßÀ-ÖØ-öø-ÿĀ-ž _.-]+$/;
const FEHLER_MUSTER = /^[a-f][0-9]{1,2}$/;
const CHECK_STATUS = ['offen', 'arbeitet', 'pause', 'fertig'];
const FRAGE_MUSTER = /^E[1-9]$/;
const ANTWORT_MUSTER = /^[NGK]$/;
const ONLINE_ABFRAGE_MS = 12000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};

function antwort(daten, status = 200) {
  return new Response(JSON.stringify(daten), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
}
function fehlerStatus(erg) {
  if (erg.ok) return 200;
  return { unbekannt: 404, schluessel: 403, entfernt: 410, voll: 409, ungueltig: 400 }[erg.grund] || 409;
}
function lebensdauerMs(env) {
  const min = Number(env.LEBENSDAUER_MINUTEN);
  return (Number.isFinite(min) && min > 0 ? min : 360) * 60000;
}
function zufall(laenge, zeichen) {
  const z = new Uint8Array(laenge);
  crypto.getRandomValues(z);
  let aus = '';
  for (let i = 0; i < laenge; i++) aus += zeichen[z[i] % zeichen.length];
  return aus;
}
async function jsonLesen(request) {
  const text = await request.text();
  if (text.length > MAX_KOERPER) return null;
  try { return JSON.parse(text); } catch (e) { return null; }
}
function ganzzahl(w, min, max) {
  const n = Number(w);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}
export function namePruefen(n) {
  const name = String(n ?? '').trim().replace(/\s+/g, ' ');
  return name.length >= 2 && name.length <= 24 && NAME_MUSTER.test(name) ? name : null;
}
export function meldungPruefen(d) {
  if (!d || typeof d !== 'object') return null;
  const raum = String(d.raum ?? '');
  const geraeteId = String(d.geraeteId ?? '');
  const name = namePruefen(d.name);
  if (!RAUM_MUSTER.test(raum) || !ID_MUSTER.test(geraeteId) || !name) return null;
  const m = { raum, geraeteId, name };
  if (d.check !== undefined) {
    const c = d.check || {};
    const stand = ganzzahl(c.stand, 0, 10), gesamt = ganzzahl(c.gesamt, 1, 10), leben = ganzzahl(c.leben ?? 0, 0, 3), neu = ganzzahl(c.neu ?? 0, 0, 99);
    if (stand === null || gesamt === null || stand > gesamt || leben === null || neu === null || !CHECK_STATUS.includes(c.status)) return null;
    m.check = { stand, gesamt, status: c.status, leben, neu };
  }
  if (d.fehler !== undefined) {
    if (!Array.isArray(d.fehler) || d.fehler.length > 10) return null;
    const f = [];
    for (const x of d.fehler) { const k = String(x); if (!FEHLER_MUSTER.test(k)) return null; if (!f.includes(k)) f.push(k); }
    m.fehler = f;
  }
  if (d.extra !== undefined) {
    const e = ganzzahl(d.extra, 0, 500);
    if (e === null) return null;
    m.extra = e;
  }
  return m;
}
export function stimmePruefen(d) {
  if (!d || typeof d !== 'object') return null;
  const raum = String(d.raum ?? '');
  const geraeteId = String(d.geraeteId ?? '');
  if (!RAUM_MUSTER.test(raum) || !ID_MUSTER.test(geraeteId) || !d.antworten || typeof d.antworten !== 'object') return null;
  const antworten = {};
  const fragen = Object.keys(d.antworten);
  if (!fragen.length || fragen.length > 9) return null;
  for (const f of fragen) {
    const a = String(d.antworten[f]);
    if (!FRAGE_MUSTER.test(f) || !ANTWORT_MUSTER.test(a)) return null;
    antworten[f] = a;
  }
  return { raum, geraeteId, antworten };
}
function gleich(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let u = 0;
  for (let i = 0; i < a.length; i++) u |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return u === 0;
}
function senden(ws, daten) {
  try { ws.send(typeof daten === 'string' ? daten : JSON.stringify(daten)); } catch (e) { /* schon zu */ }
}
function anhang(ws) {
  try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; }
}
const raumStub = (env, raum) => env.RAUM.get(env.RAUM.idFromName('raum-' + raum));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const weg = url.pathname.replace(/\/+$/, '') || '/';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      if (weg === '/' && request.method === 'GET') return antwort({ dienst: 'KB III Notfallsituationen (3BFP2) – Woche 6 „Wer zuerst?“ und Reanimation (AB 1–3)', ok: true });
      // Reanimation (AB 1–3): eigene Räume unter /api/r/…
      const rea = await reaAnfrage(request, env, weg, url, antwort, fehlerStatus, lebensdauerMs);
      if (rea) return rea;
      if (weg === '/api/ws') {
        const raum = url.searchParams.get('raum') || '';
        if (!RAUM_MUSTER.test(raum)) return new Response('ungültig', { status: 400 });
        return raumStub(env, raum).fetch(request);
      }
      if (weg === '/api/raum' && request.method === 'POST') {
        const schluessel = zufall(32, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
        for (let v = 0; v < 12; v++) {
          const raum = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
          const erg = await raumStub(env, raum).anlegen(raum, schluessel, lebensdauerMs(env));
          if (erg.ok) return antwort({ ok: true, raum, schluessel, laeuftAb: erg.laeuftAb });
        }
        return antwort({ ok: false, grund: 'kein-code-frei' }, 503);
      }
      if (weg === '/api/stand' && request.method === 'GET') {
        const raum = url.searchParams.get('raum') || '', schluessel = url.searchParams.get('schluessel') || '';
        if (!RAUM_MUSTER.test(raum) || !SCHLUESSEL_MUSTER.test(schluessel)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const erg = await raumStub(env, raum).stand(schluessel);
        return antwort(erg, fehlerStatus(erg));
      }
      if (weg === '/api/zustand' && request.method === 'GET') {
        const raum = url.searchParams.get('raum') || '', geraeteId = url.searchParams.get('geraeteId') || '';
        if (!RAUM_MUSTER.test(raum) || !ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const erg = await raumStub(env, raum).zustand(geraeteId);
        return antwort(erg, fehlerStatus(erg));
      }
      if (request.method === 'POST' && ['/api/lehrer', '/api/anmelden', '/api/aktion', '/api/melden', '/api/stimme'].includes(weg)) {
        const d = await jsonLesen(request);
        if (!d || typeof d !== 'object') return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const raum = String(d.raum ?? '');
        if (!RAUM_MUSTER.test(raum)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const stub = raumStub(env, raum);
        let erg;
        if (weg === '/api/lehrer') {
          if (!SCHLUESSEL_MUSTER.test(String(d.schluessel ?? ''))) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          erg = await stub.lehrer(String(d.schluessel), d);
        } else if (weg === '/api/anmelden') {
          const name = namePruefen(d.name), geraeteId = String(d.geraeteId ?? '');
          if (!name || !ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          erg = await stub.anmelden(geraeteId, name, d.bestaetigt === true);
        } else if (weg === '/api/aktion') {
          const geraeteId = String(d.geraeteId ?? '');
          if (!ID_MUSTER.test(geraeteId) || !S.STATUS_FELDER.includes(d.typ)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          erg = await stub.aktion(geraeteId, String(d.typ), d.wert !== false);
        } else if (weg === '/api/melden') {
          const m = meldungPruefen(d);
          if (!m) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          erg = await stub.melden(m);
        } else {
          const st = stimmePruefen(d);
          if (!st) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          erg = await stub.stimmen(st);
        }
        return antwort(erg, fehlerStatus(erg));
      }
      return antwort({ ok: false, grund: 'nicht-gefunden' }, 404);
    } catch (e) {
      return antwort({ ok: false, grund: 'serverfehler' }, 500);
    }
  }
};

/* Speicher eines Raums:
 *   meta    { raum, schluessel, angelegt, laeuftAb }
 *   stunde  { folie, schritt, uhr, version, themen, vortrag: { reihe, aktuell } }
 *   gruppen { buchstaben, mitglied, status }   (siehe stunde.js)
 *   ohne    [{ id, name }]  Personen ohne Handy
 *   g:<id>  { name, check, fehler, extra, um }
 *   x:<id>  true (entfernt)
 *   e:<id>  { E1: 'N', … }  Einstieg (ohne Namen ausgewertet) */
export class Raum extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.abfragen = new Map();
    this.timer = null;
    this.alleOffen = false;
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } catch (e) { /* alt */ }
  }

  async gueltigeMeta() {
    const meta = await this.ctx.storage.get('meta');
    if (!meta || Date.now() >= meta.laeuftAb) return null;
    return meta;
  }

  async anlegen(raum, schluessel, dauerMs) {
    if (await this.gueltigeMeta()) return { ok: false, grund: 'belegt' };
    await this.ctx.storage.deleteAll();
    const jetzt = Date.now();
    const meta = { raum, schluessel, angelegt: jetzt, laeuftAb: jetzt + dauerMs };
    await this.ctx.storage.put('meta', meta);
    await this.ctx.storage.put('stunde', S.neueStunde());
    await this.ctx.storage.setAlarm(meta.laeuftAb);
    return { ok: true, laeuftAb: meta.laeuftAb };
  }

  async laden() {
    const meta = await this.gueltigeMeta();
    if (!meta) return null;
    const stunde = (await this.ctx.storage.get('stunde')) || S.neueStunde();
    const gruppen = (await this.ctx.storage.get('gruppen')) || null;
    const ohne = (await this.ctx.storage.get('ohne')) || [];
    const geraete = new Map();
    const namen = {}, checks = {};
    for (const [k, v] of await this.ctx.storage.list({ prefix: 'g:' })) {
      const id = k.slice(2);
      geraete.set(id, v);
      namen[id] = v.name;
      if (v.check) checks[id] = v.check;
    }
    for (const o of ohne) namen[o.id] = o.name;
    return { meta, stunde, gruppen, ohne, geraete, namen, checks };
  }

  online() {
    const s = new Set();
    for (const ws of this.ctx.getWebSockets('tn')) { const a = anhang(ws); if (a.id) s.add(a.id); }
    const jetzt = Date.now();
    for (const [id, t] of this.abfragen) { if (jetzt - t < ONLINE_ABFRAGE_MS) s.add(id); else this.abfragen.delete(id); }
    return s;
  }

  handyAnsicht(id, d) {
    const g = d.geraete.get(id);
    const st = d.stunde;
    const v = st.vortrag || null;
    return {
      ok: true, typ: 'stand', jetzt: Date.now(),
      folie: st.folie, schritt: st.schritt, uhr: st.uhr, version: st.version,
      ich: g ? { name: g.name } : null,
      gruppe: S.gruppeFuerHandy(d.gruppen, id, d.namen, d.checks),
      vortrag: v && v.reihe ? { aktuell: v.reihe[v.aktuell] || null, reihe: v.reihe } : null,
    };
  }

  async beamerAnsicht(d) {
    const online = this.online();
    const geraete = [];
    for (const [id, v] of d.geraete) geraete.push({ id, name: v.name, check: v.check || null, fehler: v.fehler || [], extra: v.extra || 0, online: online.has(id) });
    const stimmen = { n: 0, fragen: {} };
    for (const [, v] of await this.ctx.storage.list({ prefix: 'e:' })) {
      stimmen.n++;
      for (const f of Object.keys(v)) { stimmen.fragen[f] = stimmen.fragen[f] || { N: 0, G: 0, K: 0 }; stimmen.fragen[f][v[f]]++; }
    }
    return { ok: true, typ: 'beamer', jetzt: Date.now(), raum: d.meta.raum, laeuftAb: d.meta.laeuftAb, stunde: d.stunde, geraete, ohne: d.ohne, gruppen: d.gruppen, stimmen };
  }

  planen(alle) {
    this.alleOffen = this.alleOffen || !!alle;
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      const a = this.alleOffen;
      this.alleOffen = false;
      this.verteilen(a).catch(() => {});
    }, alle ? 30 : 400);
  }

  async verteilen(alle) {
    const d = await this.laden();
    if (!d) return;
    const lehrer = this.ctx.getWebSockets('lehrer');
    if (lehrer.length) { const t = JSON.stringify(await this.beamerAnsicht(d)); lehrer.forEach((ws) => senden(ws, t)); }
    if (!alle) return;
    for (const ws of this.ctx.getWebSockets('tn')) { const a = anhang(ws); if (a.id) senden(ws, this.handyAnsicht(a.id, d)); }
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
    const url = new URL(request.url);
    const d = await this.laden();
    if (!d) return new Response('unbekannt', { status: 404 });
    const schluessel = url.searchParams.get('schluessel');
    const id = url.searchParams.get('geraeteId') || '';
    if (schluessel ? !gleich(d.meta.schluessel, schluessel) : !ID_MUSTER.test(id)) return new Response('ungültig', { status: 403 });
    const [client, server] = Object.values(new WebSocketPair());
    if (schluessel) {
      this.ctx.acceptWebSocket(server, ['lehrer']);
      server.serializeAttachment({ rolle: 'lehrer' });
      senden(server, await this.beamerAnsicht(d));
    } else {
      this.ctx.acceptWebSocket(server, ['tn', 'tn:' + id]);
      server.serializeAttachment({ rolle: 'tn', id });
      senden(server, this.handyAnsicht(id, d));
      this.planen(false);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, nachricht) {
    let m = null;
    try { m = JSON.parse(typeof nachricht === 'string' ? nachricht : new TextDecoder().decode(nachricht)); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    const a = anhang(ws);
    const d = await this.laden();
    if (!d) { try { ws.close(4004, 'unbekannt'); } catch (e) { /* zu */ } return; }
    if (a.rolle === 'tn' && m.typ === 'hallo') senden(ws, this.handyAnsicht(a.id, d));
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 ? 1000 : code, 'tschüss'); } catch (e) { /* zu */ } this.planen(false); }
  async webSocketError() { this.planen(false); }

  async stand(schluessel) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (!gleich(d.meta.schluessel, schluessel)) return { ok: false, grund: 'schluessel' };
    return this.beamerAnsicht(d);
  }

  async zustand(id) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (await this.ctx.storage.get('x:' + id)) return { ok: false, grund: 'entfernt' };
    const neu = !this.online().has(id);
    this.abfragen.set(id, Date.now());
    if (neu) this.planen(false);
    return this.handyAnsicht(id, d);
  }

  async anmelden(id, name, bestaetigt) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (await this.ctx.storage.get('x:' + id)) return { ok: false, grund: 'entfernt' };
    // Gleicher Name auf einem anderen Handy (zweiter Browser, Scanner-App …): erst nachfragen.
    // „Das bin ich“ → dieses Handy übernimmt den vorhandenen Eintrag (gleiche Kennung, gleiche Gruppe, gleicher Stand).
    const klein = name.toLocaleLowerCase('de');
    let anderer = null;
    for (const [gid, v] of d.geraete) if (gid !== id && String(v.name).toLocaleLowerCase('de') === klein) { anderer = gid; break; }
    if (anderer && !bestaetigt) return { ok: false, grund: 'name', vorhanden: d.geraete.get(anderer).name };
    if (anderer) {
      const erg = await this.eintragen(anderer, d.geraete.get(anderer).name, d);
      if (erg.ok) erg.geraeteId = anderer;
      return erg;
    }
    return this.eintragen(id, name, d);
  }

  async eintragen(id, name, d) {
    let g = d.geraete.get(id);
    if (!g) {
      if (d.geraete.size >= MAX_GERAETE) return { ok: false, grund: 'voll' };
      g = { name, um: Date.now() };
    }
    g.name = name;
    g.um = Date.now();
    await this.ctx.storage.put('g:' + id, g);
    d.geraete.set(id, g);
    d.namen[id] = name;
    let alle = false;
    if (d.gruppen && S.nachzueglerEinteilen(d.gruppen, id)) { await this.ctx.storage.put('gruppen', d.gruppen); alle = true; }
    this.planen(alle);
    return this.handyAnsicht(id, d);
  }

  async aktion(id, typ, wert) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    const g = d.gruppen;
    if (!g || !g.mitglied[id]) return { ok: false, grund: 'ungueltig' };
    S.statusSetzen(g, g.mitglied[id], typ, wert, Date.now());
    await this.ctx.storage.put('gruppen', g);
    this.planen(true);
    return this.handyAnsicht(id, d);
  }

  async melden(m) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (await this.ctx.storage.get('x:' + m.geraeteId)) return { ok: false, grund: 'entfernt' };
    let e = d.geraete.get(m.geraeteId);
    if (!e) {
      if (d.geraete.size >= MAX_GERAETE) return { ok: false, grund: 'voll' };
      e = { name: m.name };
    }
    const vorher = e.check && e.check.status;
    // Stand des Handy-Checks geht nie zurück: erneut geöffnet (0 von n) → bleibt „fertig“ bzw. beim höheren Stand
    const alt = e.check;
    const zurueck = alt && m.check && alt.gesamt === m.check.gesamt &&
      (alt.stand > m.check.stand || (alt.status === 'fertig' && m.check.status !== 'fertig'));
    if (m.check && !zurueck) e.check = { ...m.check, um: Date.now() };
    else if (m.check) e.check = { ...alt, um: Date.now() };
    if (m.fehler && !zurueck) e.fehler = m.fehler;
    if (m.extra !== undefined) e.extra = m.extra;
    e.um = Date.now();
    await this.ctx.storage.put('g:' + m.geraeteId, e);
    // Status des Checks sehen auch die anderen Handys der Gruppe (✓ bei den Namen)
    this.planen(!!(m.check && m.check.status !== vorher));
    return { ok: true };
  }

  async stimmen(st) {
    if (!(await this.gueltigeMeta())) return { ok: false, grund: 'unbekannt' };
    const schl = 'e:' + st.geraeteId;
    if (!(await this.ctx.storage.get(schl))) {
      if ((await this.ctx.storage.list({ prefix: 'e:' })).size >= MAX_GERAETE) return { ok: false, grund: 'voll' };
    }
    await this.ctx.storage.put(schl, st.antworten);
    this.planen(false);
    return { ok: true };
  }

  async lehrer(schluessel, m) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (!gleich(d.meta.schluessel, schluessel)) return { ok: false, grund: 'schluessel' };
    const st = d.stunde;
    let stundeNeu = false, gruppenNeu = false, ohneNeu = false;
    switch (m.typ) {
      case 'folie': {
        const folie = String(m.folie ?? ''), schritt = ganzzahl(m.schritt ?? 0, 0, 60);
        if (!S.FOLIE_MUSTER.test(folie) || schritt === null) return { ok: false, grund: 'ungueltig' };
        st.folie = folie; st.schritt = schritt; st.version++; stundeNeu = true;
        break;
      }
      case 'uhr': {
        const uhr = S.uhrPruefen(m.uhr, Date.now());
        if (uhr === undefined) return { ok: false, grund: 'ungueltig' };
        st.uhr = uhr; stundeNeu = true;
        break;
      }
      case 'themen': {
        const t = S.themenPruefen(m.themen);
        if (!t) return { ok: false, grund: 'ungueltig' };
        st.themen = t; stundeNeu = true;
        break;
      }
      case 'einteilen': {
        const ids = Array.from(d.geraete.keys()).concat(d.ohne.map((o) => o.id));
        d.gruppen = S.einteilen(ids, st.themen || S.ALLE_BUCHSTABEN);
        st.vortrag = null; stundeNeu = true;
        gruppenNeu = true;
        break;
      }
      case 'verschieben': {
        if (!S.verschieben(d.gruppen, String(m.id ?? ''))) return { ok: false, grund: 'ungueltig' };
        gruppenNeu = true;
        break;
      }
      case 'status': {
        if (!S.statusSetzen(d.gruppen, String(m.buchstabe ?? ''), String(m.feld ?? ''), !!m.wert, Date.now())) return { ok: false, grund: 'ungueltig' };
        gruppenNeu = true;
        break;
      }
      case 'vortrag': {
        const reihe = Array.isArray(m.reihe) ? m.reihe.map(String).filter((b) => S.ALLE_BUCHSTABEN.includes(b)).slice(0, 6) : [];
        const aktuell = ganzzahl(m.aktuell ?? 0, -1, 6);
        if (aktuell === null) return { ok: false, grund: 'ungueltig' };
        st.vortrag = { reihe, aktuell }; stundeNeu = true;
        break;
      }
      case 'ohneHandy': {
        const name = namePruefen(m.name);
        if (!name || d.ohne.length >= MAX_OHNE_HANDY) return { ok: false, grund: 'ungueltig' };
        const id = 'oh' + zufall(10, 'abcdefghijkmnpqrstuvwxyz23456789');
        d.ohne.push({ id, name });
        d.namen[id] = name;
        ohneNeu = true;
        if (d.gruppen) gruppenNeu = S.nachzueglerEinteilen(d.gruppen, id);
        break;
      }
      case 'entfernen': {
        const id = String(m.id ?? '');
        if (!PERSON_MUSTER.test(id)) return { ok: false, grund: 'ungueltig' };
        if (id.startsWith('oh')) { d.ohne = d.ohne.filter((o) => o.id !== id); ohneNeu = true; }
        else {
          await this.ctx.storage.delete('g:' + id);
          await this.ctx.storage.put('x:' + id, true);
          d.geraete.delete(id);
          for (const ws of this.ctx.getWebSockets('tn:' + id)) { try { ws.close(4010, 'entfernt'); } catch (e) { /* zu */ } }
        }
        gruppenNeu = S.entfernen(d.gruppen, id);
        break;
      }
      case 'abfrage': break;
      default: return { ok: false, grund: 'ungueltig' };
    }
    if (stundeNeu) await this.ctx.storage.put('stunde', st);
    if (gruppenNeu) await this.ctx.storage.put('gruppen', d.gruppen);
    if (ohneNeu) await this.ctx.storage.put('ohne', d.ohne);
    if (stundeNeu || gruppenNeu || ohneNeu) this.planen(true);
    return this.beamerAnsicht(d);
  }

  async alarm() {
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(4004, 'abgelaufen'); } catch (e) { /* zu */ } }
    await this.ctx.storage.deleteAll();
  }
}
