/* KB III · Reanimation (AB 1–3) – Räume für Beamer und Handys (Christins Tag, Takt-Trainer, Rea-Team, AB 3).
 * Ein Raum = ein Durable Object „ReaRaum“ (vierstelliger Code, 6 Stunden gültig). Die Spiellogik steht in
 * docs/rea-spiel.js und ist dieselbe wie auf der Testseite.
 *
 *   POST /api/r/raum                                → { raum, schluessel }
 *   GET  /api/r/ws?raum=&schluessel= | &geraeteId=  Live-Verbindung (Beamer bzw. Handy)
 *   GET  /api/r/stand?raum=&schluessel=             Beamer-Stand (Reserve)
 *   GET  /api/r/zustand?raum=&geraeteId=            Handy-Stand (Reserve)
 *   POST /api/r/anmelden { raum, geraeteId, name, bestaetigt?, aehnlichOk? }   409 „name“ (gleicher Name) bzw. „aehnlich“ (Angel ↔ Angel K.)
 *   POST /api/r/lehrer   { raum, schluessel, typ, … }   phase, takt, jacke, einteilen, verschieben, runde, start, stopp, medaille, entfernen,
 *                                                       zusammen { id, mit }, dazu { id }, bot…
 *   POST /api/r/melden   { raum, geraeteId, teil: 'tag'|'takt'|'o2', … }
 *   POST /api/r/spiel    { raum, geraeteId, typ: 'verstanden'|'knopf', knopf? }
 *   GET  /api/r/protokoll?raum=&schluessel=         Protokoll für die Fehlersuche (alle Klicks, Verbindungen, Lehrkraft-Aktionen + ganzer Stand)
 *
 * Datensparsamkeit wie in Woche 6: Zufalls-Geräte-ID, Vorname (ggf. + Anfangsbuchstabe), Stand der Übungen.
 * Nach LEBENSDAUER_MINUTEN löscht ein Alarm den Raum. Alle Namen sieht nur der Laptop mit dem Schlüssel;
 * ein Handy sieht nur die Namen der eigenen Gruppe. */
import { DurableObject } from 'cloudflare:workers';
import * as R from '../../docs/rea-spiel.js';

const RAUM_MUSTER = /^(\d{4}|k[12])$/;
const KLASSENRAUM = /^k[12]$/;
const ID_MUSTER = /^[a-z0-9]{8,40}$/;
const SCHLUESSEL_MUSTER = /^[A-Za-z0-9]{20,64}$/;
const NAME_MUSTER = /^[A-Za-z0-9ÄÖÜäöüßÀ-ÖØ-öø-ÿĀ-ž _.-]+$/;
const MAX_KOERPER = 2000;
const ONLINE_ABFRAGE_MS = 12000;
const KONTAKT_MERKEN_MS = 60000;   // „zuletzt gesehen“ bei Abfragen höchstens einmal pro Minute speichern
const LOG_BLOCK = 200;          // Protokoll: so viele Einträge je gespeichertem Block
const LOG_MAX_BLOECKE = 300;    // höchstens 60 000 Einträge je Raum (danach wird nichts mehr protokolliert)

// Gerät kurz beschreiben (für „bei mir geht es technisch nicht“): z. B. „Android 13 Chrome 120“, „iOS 17.1 Safari 17“
export function kurzGeraet(ua) {
  ua = String(ua || '');
  const ios = ua.match(/(?:iPhone|iPad).*? OS (\d+)[_.](\d+)/);
  const os = ios ? 'iOS ' + ios[1] + '.' + ios[2] : /Android/.test(ua) ? 'Android ' + ((ua.match(/Android (\d+)/) || [])[1] || '') : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '?';
  const br = ua.match(/(SamsungBrowser|EdgA|Edg|OPR|Firefox|FxiOS|CriOS|Chrome|Version)\/(\d+)/) || [];
  const name = { Version: 'Safari', CriOS: 'Chrome', FxiOS: 'Firefox', EdgA: 'Edge', Edg: 'Edge', OPR: 'Opera', SamsungBrowser: 'Samsung' }[br[1]] || br[1] || '';
  return (os + ' ' + name + (br[2] ? ' ' + br[2] : '')).replace(/\s+/g, ' ').trim().slice(0, 40);
}

export function namePruefen(n) {
  const name = String(n ?? '').trim().replace(/\s+/g, ' ');
  return name.length >= 2 && name.length <= 24 && NAME_MUSTER.test(name) ? name : null;
}
function gleich(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let u = 0;
  for (let i = 0; i < a.length; i++) u |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return u === 0;
}
function senden(ws, daten) { try { ws.send(typeof daten === 'string' ? daten : JSON.stringify(daten)); } catch (e) { /* zu */ } }
function anhang(ws) { try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; } }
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
const stub = (env, raum) => env.REA.get(env.REA.idFromName('rea-' + raum));
/* Klassenraum: entsteht von selbst, Ablauf verschiebt sich bei jeder Nutzung (4 Stunden Ruhe → gelöscht) */
async function holen(env, raum) {
  const s = stub(env, raum);
  if (KLASSENRAUM.test(raum)) await s.sicherstellen(raum, R.KLASSEN_SCHLUESSEL, R.KLASSEN_DAUER_MS);
  return s;
}

/* Anfragen unter /api/r/… – gibt null zurück, wenn der Weg nicht hierher gehört */
export async function reaAnfrage(request, env, weg, url, antwort, fehlerStatus, lebensdauerMs) {
  if (!weg.startsWith('/api/r/')) return null;
  if (weg === '/api/r/ws') {
    const raum = url.searchParams.get('raum') || '';
    if (!RAUM_MUSTER.test(raum)) return new Response('ungültig', { status: 400 });
    return (await holen(env, raum)).fetch(request);
  }
  if (weg === '/api/r/raum' && request.method === 'POST') {
    const schluessel = zufall(32, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
    for (let v = 0; v < 12; v++) {
      const raum = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
      const erg = await stub(env, raum).anlegen(raum, schluessel, lebensdauerMs(env));
      if (erg.ok) return antwort({ ok: true, raum, schluessel, laeuftAb: erg.laeuftAb });
    }
    return antwort({ ok: false, grund: 'kein-code-frei' }, 503);
  }
  if (weg === '/api/r/stand' && request.method === 'GET') {
    const raum = url.searchParams.get('raum') || '', schluessel = url.searchParams.get('schluessel') || '';
    if (!RAUM_MUSTER.test(raum) || !SCHLUESSEL_MUSTER.test(schluessel)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
    const erg = await (await holen(env, raum)).stand(schluessel);
    return antwort(erg, fehlerStatus(erg));
  }
  if (weg === '/api/r/protokoll' && request.method === 'GET') {
    const raum = url.searchParams.get('raum') || '', schluessel = url.searchParams.get('schluessel') || '';
    if (!RAUM_MUSTER.test(raum) || !SCHLUESSEL_MUSTER.test(schluessel)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
    const erg = await stub(env, raum).protokoll(schluessel);
    return antwort(erg, fehlerStatus(erg));
  }
  if (weg === '/api/r/zustand' && request.method === 'GET') {
    const raum = url.searchParams.get('raum') || '', geraeteId = url.searchParams.get('geraeteId') || '';
    if (!RAUM_MUSTER.test(raum) || !ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
    const erg = await (await holen(env, raum)).zustand(geraeteId);
    return antwort(erg, fehlerStatus(erg));
  }
  if (request.method === 'POST' && ['/api/r/anmelden', '/api/r/lehrer', '/api/r/melden', '/api/r/spiel'].includes(weg)) {
    const d = await jsonLesen(request);
    if (!d || typeof d !== 'object') return antwort({ ok: false, grund: 'ungueltig' }, 400);
    const raum = String(d.raum ?? '');
    if (!RAUM_MUSTER.test(raum)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
    const s = await holen(env, raum);
    let erg;
    if (weg === '/api/r/lehrer') {
      if (!SCHLUESSEL_MUSTER.test(String(d.schluessel ?? ''))) return antwort({ ok: false, grund: 'ungueltig' }, 400);
      erg = await s.lehrer(String(d.schluessel), d);
    } else {
      const geraeteId = String(d.geraeteId ?? '');
      if (!ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
      if (weg === '/api/r/anmelden') {
        const name = namePruefen(d.name);
        if (!name) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        erg = await s.anmelden(geraeteId, name, d.bestaetigt === true, d.aehnlichOk === true);
      } else if (weg === '/api/r/melden') {
        erg = await s.melden(geraeteId, d);
      } else {
        erg = await s.spiel(geraeteId, R.aktionAusDaten(d));
      }
    }
    return antwort(erg, fehlerStatus(erg));
  }
  return antwort({ ok: false, grund: 'nicht-gefunden' }, 404);
}

export class ReaRaum extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.abfragen = new Map();
    this.timerL = null;
    this.timerT = null;
    this.tnZiel = null;     // null = keine; 'alle' oder Set von IDs
    this.log = null;        // Protokoll: aktueller Block { nr, e: [], offen, voll } (wird beim ersten Laden gelesen)
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } catch (e) { /* alt */ }
  }

  async meta() {
    const m = await this.ctx.storage.get('meta');
    if (!m || Date.now() >= m.laeuftAb) return null;
    return m;
  }
  async laden() {
    const meta = await this.meta();
    if (!meta) return null;
    await this.logLaden();
    const st = (await this.ctx.storage.get('stand')) || R.neuerStand();
    return { meta, st };
  }
  // Stand und neue Protokoll-Einträge gemeinsam speichern
  async sichern(st) { await this.ctx.storage.put({ stand: st, ...this.logTeil() }); this.logGeschrieben(); }

  /* ---------- Protokoll (Fehlersuche): Blöcke „log:00000“, „log:00001“ … im selben Speicher, gelöscht mit dem Raum ---------- */
  logSchluessel(nr) { return 'log:' + String(nr).padStart(5, '0'); }
  async logLaden() {
    if (this.log) return;
    let nr = 0, e = [];
    const m = await this.ctx.storage.list({ prefix: 'log:', reverse: true, limit: 1 });
    for (const [k, v] of m) { nr = Number(k.slice(4)) || 0; e = Array.isArray(v) ? v : []; }
    this.log = { nr, e, offen: false, voll: false };
    if (e.length >= LOG_BLOCK) this.logGeschrieben(true);
  }
  notieren(eintrag) {
    if (!this.log || this.log.voll) return;
    this.log.e.push(eintrag);
    this.log.offen = true;
  }
  logTeil() { return this.log && this.log.offen ? { [this.logSchluessel(this.log.nr)]: this.log.e } : {}; }
  logGeschrieben(immer) {
    if (!this.log || (!this.log.offen && !immer)) return;
    this.log.offen = false;
    if (this.log.e.length >= LOG_BLOCK) {
      if (this.log.nr + 1 >= LOG_MAX_BLOECKE) this.log.voll = true;
      else { this.log.nr++; this.log.e = []; }
    }
  }
  async logSichern() {
    const t = this.logTeil();
    if (!Object.keys(t).length) return;
    await this.ctx.storage.put(t);
    this.logGeschrieben();
  }
  // Einzelner Eintrag außerhalb einer Spielaktion (Verbindungen)
  async logEintrag(eintrag) {
    if (!(await this.meta())) return;
    await this.logLaden();
    this.notieren(eintrag);
    await this.logSichern();
  }
  async logLoeschen() {
    const m = await this.ctx.storage.list({ prefix: 'log:' });
    const k = [...m.keys()];
    for (let i = 0; i < k.length; i += 128) await this.ctx.storage.delete(k.slice(i, i + 128));
    this.log = { nr: 0, e: [], offen: false, voll: false };
  }
  async protokoll(schluessel) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (!gleich(d.meta.schluessel, schluessel)) return { ok: false, grund: 'schluessel' };
    await this.logSichern();
    const m = await this.ctx.storage.list({ prefix: 'log:' });
    const eintraege = [];
    for (const [, v] of [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (Array.isArray(v)) eintraege.push(...v);
    const personen = {};
    for (const id of Object.keys(d.st.personen)) personen[id] = { name: d.st.personen[id].name, bot: d.st.personen[id].bot || null };
    return { ok: true, typ: 'protokoll', version: 1, raum: d.meta.raum, exportiert: Date.now(), angelegt: d.meta.angelegt, personen, eintraege, stand: d.st };
  }

  async anlegen(raum, schluessel, dauerMs) {
    if (await this.meta()) return { ok: false, grund: 'belegt' };
    await this.ctx.storage.deleteAll();
    this.log = null;
    const jetzt = Date.now();
    const meta = { raum, schluessel, angelegt: jetzt, laeuftAb: jetzt + dauerMs };
    await this.ctx.storage.put('meta', meta);
    await this.ctx.storage.put('stand', R.neuerStand());
    await this.ctx.storage.setAlarm(meta.laeuftAb);
    return { ok: true, laeuftAb: meta.laeuftAb };
  }

  async sicherstellen(raum, schluessel, dauerMs) {
    const m = await this.meta();
    const jetzt = Date.now();
    if (!m) return this.anlegen(raum, schluessel, dauerMs);
    if (m.laeuftAb - jetzt < dauerMs - 600000) {   // höchstens alle 10 Minuten schreiben
      m.laeuftAb = jetzt + dauerMs;
      await this.ctx.storage.put('meta', m);
      await this.ctx.storage.setAlarm(m.laeuftAb);
    }
    return { ok: true, laeuftAb: m.laeuftAb };
  }

  online() {
    const s = new Set();
    for (const ws of this.ctx.getWebSockets('tn')) { const a = anhang(ws); if (a.id) s.add(a.id); }
    const jetzt = Date.now();
    for (const [id, t] of this.abfragen) { if (jetzt - t < ONLINE_ABFRAGE_MS) s.add(id); else this.abfragen.delete(id); }
    return s;
  }

  /* Verteilen: Beamer gebündelt (400 ms), Handys schnell (30 ms) – nur die betroffenen */
  planen(tn) {
    if (tn) {
      if (tn === 'alle' || this.tnZiel === 'alle') this.tnZiel = 'alle';
      else { this.tnZiel = this.tnZiel || new Set(); for (const id of tn) this.tnZiel.add(id); }
      if (!this.timerT) this.timerT = setTimeout(() => { this.timerT = null; const z = this.tnZiel; this.tnZiel = null; this.anHandys(z).catch(() => {}); }, 30);
    }
    if (!this.timerL) this.timerL = setTimeout(() => { this.timerL = null; this.anBeamer().catch(() => {}); }, tn ? 120 : 400);
  }
  async anBeamer() {
    const d = await this.laden();
    if (!d) return;
    const l = this.ctx.getWebSockets('lehrer');
    if (!l.length) return;
    const t = JSON.stringify(R.beamerAnsicht(d.st, Date.now(), this.online()));
    l.forEach((ws) => senden(ws, t));
  }
  async anHandys(ziel) {
    if (!ziel) return;
    const d = await this.laden();
    if (!d) return;
    const jetzt = Date.now();
    for (const ws of this.ctx.getWebSockets('tn')) {
      const a = anhang(ws);
      if (a.id && (ziel === 'alle' || ziel.has(a.id))) senden(ws, R.handyAnsicht(d.st, a.id, jetzt));
    }
  }
  // Protokoll: Person ist (als Nachzüglerin) ins kleinste Team gekommen
  nachgerueckt(st, id) {
    const g = st.rt ? st.rt.gruppen.find((x) => x.mitglieder.includes(id)) : null;
    this.notieren({ t: Date.now(), id, nachruecken: g ? g.id : '' });
  }
  gruppeVon(st, id) {
    if (!st.rt) return [id];
    const g = st.rt.gruppen.find((x) => x.mitglieder.includes(id));
    return g ? g.mitglieder.slice() : [id];
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
    const url = new URL(request.url);
    const d = await this.laden();
    if (!d) return new Response('unbekannt', { status: 404 });
    const schluessel = url.searchParams.get('schluessel');
    const id = url.searchParams.get('geraeteId') || '';
    if (schluessel ? !gleich(d.meta.schluessel, schluessel) : !ID_MUSTER.test(id)) return new Response('ungültig', { status: 403 });
    if (!schluessel && d.st.entfernt[id]) return new Response('entfernt', { status: 410 });
    const [client, server] = Object.values(new WebSocketPair());
    if (schluessel) {
      this.ctx.acceptWebSocket(server, ['lehrer']);
      server.serializeAttachment({ rolle: 'lehrer' });
      senden(server, R.beamerAnsicht(d.st, Date.now(), this.online()));
      this.notieren({ t: Date.now(), verbindung: 'beamer' });
    } else {
      this.ctx.acceptWebSocket(server, ['tn', 'tn:' + id]);
      server.serializeAttachment({ rolle: 'tn', id });
      this.notieren({ t: Date.now(), id, verbindung: 'ws', geraet: kurzGeraet(request.headers.get('User-Agent')) });
      await this.kontakt(d, id, true);
      senden(server, R.handyAnsicht(d.st, id, Date.now()));
      this.planen(null);
    }
    await this.logSichern();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, nachricht) {
    let m = null;
    try { m = JSON.parse(typeof nachricht === 'string' ? nachricht : new TextDecoder().decode(nachricht)); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    const a = anhang(ws);
    const d = await this.laden();
    if (!d) { try { ws.close(4004, 'unbekannt'); } catch (e) { /* zu */ } return; }
    if (a.rolle === 'tn' && m.typ === 'hallo') senden(ws, R.handyAnsicht(d.st, a.id, Date.now()));
    if (a.rolle === 'lehrer' && m.typ === 'puls') senden(ws, R.beamerAnsicht(d.st, Date.now(), this.online()));
  }
  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 ? 1000 : code, 'tschüss'); } catch (e) { /* zu */ }
    this.planen(null);
    const a = anhang(ws);
    if (a.rolle !== 'tn' || !a.id) { await this.logEintrag({ t: Date.now(), verbindung: 'beamer-zu', code }); return; }
    const d = await this.laden();
    if (!d) return;
    this.notieren({ t: Date.now(), id: a.id, verbindung: 'zu', code });
    await this.kontakt(d, a.id, false);   // „zuletzt gesehen“ = jetzt (sonst gälte ein langes offenes Handy gleich als weg)
  }

  /* Ein Handy hat sich gemeldet: „zuletzt gesehen“ merken; ohne Team (beim Auslosen nicht verbunden) → ins kleinste Team.
   * Speichert Stand und Protokoll. */
  async kontakt(d, id, nachruecken) {
    if (!d.st.personen[id]) { await this.logSichern(); return false; }
    const neu = R.kontakt(d.st, id, Date.now(), nachruecken);
    if (neu) this.nachgerueckt(d.st, id);
    await this.sichern(d.st);
    if (neu) this.planen(this.gruppeVon(d.st, id));
    return neu;
  }
  async webSocketError() { this.planen(null); }

  async stand(schluessel) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (!gleich(d.meta.schluessel, schluessel)) return { ok: false, grund: 'schluessel' };
    return R.beamerAnsicht(d.st, Date.now(), this.online());
  }

  async zustand(id) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (d.st.entfernt[id]) return { ok: false, grund: 'entfernt' };
    const neu = !this.online().has(id);
    this.abfragen.set(id, Date.now());
    if (neu) { this.planen(null); this.notieren({ t: Date.now(), id, verbindung: 'abfrage' }); }
    const p = d.st.personen[id];
    if (neu || (p && Date.now() - (p.da || 0) > KONTAKT_MERKEN_MS)) await this.kontakt(d, id, true);
    return R.handyAnsicht(d.st, id, Date.now());
  }

  async anmelden(id, name, bestaetigt, aehnlichOk) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    const erg = R.anmelden(d.st, id, name, bestaetigt, Date.now(), { aehnlichOk });
    const e = { t: Date.now(), id: erg.geraeteId || id, anmelden: erg.ok ? (erg.weiter ? 'weiter' : bestaetigt ? 'bestaetigt' : aehnlichOk ? 'anders' : 'ok') : erg.grund };
    if (erg.geraeteId && erg.geraeteId !== id) e.von = id;   // anderes Handy übernimmt den Eintrag
    if (erg.vorhanden) e.vorhanden = erg.vorhanden;          // Rückfrage: Diesen Namen gibt es (so ähnlich) schon
    this.notieren(e);
    if (!erg.ok) { await this.logSichern(); return erg; }
    // Bekannter Eintrag ohne Team (beim Auslosen nicht verbunden, z. B. „Ja, ich bin Angel“) → ins kleinste Team
    if (R.kontakt(d.st, erg.geraeteId, Date.now(), true)) this.nachgerueckt(d.st, erg.geraeteId);
    await this.sichern(d.st);
    this.planen(d.st.rt ? this.gruppeVon(d.st, erg.geraeteId) : null);
    return { ...R.handyAnsicht(d.st, erg.geraeteId, Date.now()), geraeteId: erg.geraeteId };
  }

  async melden(id, m) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (d.st.entfernt[id]) return { ok: false, grund: 'entfernt' };
    if (!R.melden(d.st, id, m, Date.now())) return { ok: false, grund: 'ungueltig' };
    const neu = R.kontakt(d.st, id, Date.now(), true);
    if (neu) this.nachgerueckt(d.st, id);
    if (!m.live) {   // Takt-Live-Meldungen (sehr häufig) nicht protokollieren
      const e = { t: Date.now(), id, melden: String(m.teil || '').slice(0, 10) };
      if (typeof m.status === 'string') e.status = m.status.slice(0, 12);
      if (Number.isFinite(Number(m.karte))) e.karte = Number(m.karte);
      if (m.ergebnis && Number.isFinite(Number(m.ergebnis.score))) e.score = Number(m.ergebnis.score);
      this.notieren(e);
    }
    await this.sichern(d.st);
    this.planen(neu ? this.gruppeVon(d.st, id) : null);
    return { ok: true };
  }

  async spiel(id, a) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (d.st.entfernt[id]) return { ok: false, grund: 'entfernt' };
    const erg = R.mitProtokoll((e) => this.notieren(e), () => R.spielen(d.st, id, a, Date.now()));
    if (!erg.ok) { await this.logSichern(); return erg; }
    R.kontakt(d.st, id, Date.now(), false);
    // „Verstanden“ in der laufenden Runde betrifft nur das eigene Handy. Beim Start („Ich leite!“ – „Verstanden!“)
    // müssen alle im Team den neuen Stand sehen: die Teamleitung die Liste „Noch nicht bestätigt“ und alle den Rundenbeginn.
    if (a.typ === 'verstanden') { await this.sichern(d.st); this.planen(erg.ergebnis === 'start' ? this.gruppeVon(d.st, id) : [id]); return erg; }
    if (a.typ === 'drueck') { await this.sichern(d.st); this.planen(erg.geaendert ? this.gruppeVon(d.st, id) : null); return erg; }
    await this.sichern(d.st);
    this.planen(this.gruppeVon(d.st, id));
    return erg;
  }

  async lehrer(schluessel, m) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (!gleich(d.meta.schluessel, schluessel)) return { ok: false, grund: 'schluessel' };
    const typ = String(m.typ || '');
    if (typ === 'neu') {   // „Neu beginnen“: alle Namen, Ergebnisse und das Protokoll löschen; offene Handys melden sich von selbst neu an
      d.st = R.neuerStand();
      await this.logLoeschen();
      this.notieren({ t: Date.now(), lehrer: 'neu' });
      await this.sichern(d.st);
      this.planen('alle');
      return R.beamerAnsicht(d.st, Date.now(), this.online());
    }
    const erlaubt = ['phase', 'takt', 'jacke', 'einteilen', 'verschieben', 'runde', 'start', 'stopp', 'medaille', 'entfernen', 'zusammen', 'dazu', 'abfrage', 'botDazu', 'botWeg', 'botAn', 'botAus', 'bots'];
    if (!erlaubt.includes(typ)) return { ok: false, grund: 'ungueltig' };
    const k = { typ, phase: String(m.phase || ''), an: m.an === true, start: m.start === true, id: String(m.id || ''), mit: String(m.mit || ''), nr: Number(m.nr), keine: m.keine === true };
    const mitName = typ === 'zusammen' && d.st.personen[k.mit] ? d.st.personen[k.mit].name : null;   // fürs Protokoll (Eintrag ist danach weg)
    // Bots spielen über dieselbe Spiellogik – ihre Aktionen landen mit „bot: 1“ im Protokoll
    let aktionen = 0;
    if (!R.mitProtokoll((e) => { aktionen++; this.notieren(e); }, () => R.lehrer(d.st, k, Date.now(), this.online()))) {
      // Ein Bot kann etwas getan haben, das niemand sehen muss (z. B. Drück-Meldung alle 3 s): trotzdem speichern
      if (typ === 'bots' && aktionen) await this.sichern(d.st);
      return { ok: false, grund: 'ungueltig' };
    }
    if (typ !== 'abfrage' && typ !== 'bots') {
      const e = { t: Date.now(), lehrer: typ };
      if (k.id) e.id = k.id;
      if (typ === 'runde') e.nr = k.nr;
      if (typ === 'phase') e.phase = k.phase;
      if (typ === 'takt' || typ === 'jacke' || typ === 'medaille') e.an = typ === 'jacke' ? k.start : typ === 'medaille' ? !k.keine : k.an;
      if (typ === 'zusammen') { e.mit = k.mit; e.mitName = mitName; }
      if (typ === 'einteilen') e.ohne = Object.keys(d.st.personen).filter((id) => !d.st.rt.gruppen.some((g) => g.mitglieder.includes(id)));   // nicht verbunden → nicht ausgelost
      this.notieren(e);
    }
    if (typ !== 'abfrage') await this.sichern(d.st);
    if (typ === 'entfernen') for (const ws of this.ctx.getWebSockets('tn:' + k.id)) { try { ws.close(4010, 'entfernt'); } catch (e) { /* zu */ } }
    if (typ !== 'abfrage' && typ !== 'medaille') this.planen('alle');
    return R.beamerAnsicht(d.st, Date.now(), this.online());
  }

  async alarm() {
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(4004, 'abgelaufen'); } catch (e) { /* zu */ } }
    await this.ctx.storage.deleteAll();
    this.log = null;
  }
}
