/* KB III · Reanimation – Beamer (Laptop der Lehrkraft).
 * Kein Raumcode: Die Lehrkraft wählt die Klasse (oder öffnet rea-beamer.html?klasse=k1 bzw. k2).
 * Reiter unten: Start · Christins Tag · Takt 1 · Takt 2 · Takt-Ergebnis · Jacke · Rea-Team · Rangliste · AB 3.
 * Lehrkraft-Funktionen ohne PIN (der Beamer-Link geht nicht an die SuS). */
import { TAG, TAKT, JACKE, O2 } from './rea-inhalte.js';

// Lesbare Namen für „Häufige Fehler“ bei AB 3
const O2_NAMEN = { s1_leer: 'Suchbild Krankenhaus: Fehltipp', s2_leer: 'Suchbild Zuhause: Fehltipp' };
for (const f of O2.flow.faelle) O2_NAMEN[f.id] = 'Flowmeter: ' + f.patient + (f.loesung === 'arzt' ? ' (Ärztin informieren)' : '');
import { RUNDEN, ROLLEN, KNOEPFE, STUFEN, KLASSEN, KLASSEN_SCHLUESSEL, WEG_MS, klasseName, rundeDaten, namenAehnlich } from './rea-spiel.js';
import { transport } from './rea-transport.js';

const C = window.CONFIG;
const T = transport();
const SPEICHER = 'kb3rea-beamer' + (T.test ? '-t' : '');
const buehne = document.getElementById('buehne');
const reiter = document.getElementById('reiter');
const menue = document.getElementById('menue');
const b = { raum: '', schluessel: '', stand: null, verb: null, verbunden: true, jacke: null };
let uhrTimer = null;

function el(tag, attr, kinder) {
  const e = document.createElement(tag);
  if (attr) for (const k of Object.keys(attr)) {
    const v = attr[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder || []) if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
  return e;
}
function mmss(ms) { ms = Math.max(0, ms); const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
function jetzt() { return b.verb ? b.verb.jetzt() : Date.now(); }
function handyUrl(teil) {
  const basis = T.test ? location.href.replace(/rea-beamer\.html.*$/, 'rea.html') : C.HANDY_URL.replace(/[^/]*$/, 'rea.html');
  return basis + (T.test ? '?raum=' + b.raum : '?klasse=' + b.raum) + (teil ? '&teil=' + teil : '');
}
function raumName() { return klasseName(b.raum) || 'Raum ' + b.raum; }
function lehrer(daten) {
  return T.senden('/lehrer', Object.assign({ raum: b.raum, schluessel: b.schluessel }, daten)).then((x) => {
    if (x.d && x.d.ok && x.d.typ === 'beamer') { b.stand = x.d; zeichnen(); }
    return x;
  });
}

/* ---------- Ton (Metronom) ---------- */
const ton = { ctx: null, timer: null, naechster: 0, an: false, schlag: null };
function tonStart(bpm) {
  try {
    if (!ton.ctx) ton.ctx = new (window.AudioContext || window.webkitAudioContext)();
    ton.ctx.resume();
  } catch (e) { return; }
  if (ton.an) return;
  ton.an = true;
  const abstand = 60 / bpm;
  ton.naechster = ton.ctx.currentTime + 0.1;
  ton.timer = setInterval(() => {
    while (ton.naechster < ton.ctx.currentTime + 0.2) {
      const o = ton.ctx.createOscillator(), g = ton.ctx.createGain();
      o.frequency.value = 1000; g.gain.setValueAtTime(0.6, ton.naechster); g.gain.exponentialRampToValueAtTime(0.001, ton.naechster + 0.06);
      o.connect(g); g.connect(ton.ctx.destination); o.start(ton.naechster); o.stop(ton.naechster + 0.07);
      const wann = (ton.naechster - ton.ctx.currentTime) * 1000;
      setTimeout(() => { if (ton.schlag) ton.schlag(); }, Math.max(0, wann));
      ton.naechster += abstand;
    }
  }, 50);
}
function tonStopp() { ton.an = false; clearInterval(ton.timer); }

/* ---------- Klasse wählen (kein Raumcode) ---------- */
function start() {
  let alt = null;
  try { alt = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch (e) { /* egal */ }
  buehne.innerHTML = '';
  reiter.innerHTML = '';
  if (T.test) { neuerRaum(); return; }
  const url = new URLSearchParams(location.search).get('klasse');
  if (KLASSEN.some((k) => k.raum === url)) { klasseOeffnen(url); return; }
  buehne.appendChild(el('div', { class: 'start' }, [
    el('h1', { text: 'Reanimation – Beamer' }),
    el('p', { class: 'unter', text: 'KB III · Notfallsituationen · Christins Tag, Takt-Trainer, Jacke, Rea-Team, Sauerstoff' }),
    el('p', { style: 'font-size:20px;margin:24px 0 8px', text: 'Welche Klasse?' }),
    el('div', { style: 'display:flex;gap:16px;justify-content:center' }, KLASSEN.map((k) => el('button', { class: 'gross' + (alt && alt.raum === k.raum ? ' an' : ''), text: k.name, onclick: () => klasseOeffnen(k.raum) }))),
    el('p', { class: 'unter', style: 'margin-top:18px', text: 'Kein Raumcode nötig: Die SuS wählen am Handy ihre Klasse und geben den Vornamen ein.' }),
  ]));
}
function klasseOeffnen(raum) {
  b.raum = raum; b.schluessel = KLASSEN_SCHLUESSEL;
  try { localStorage.setItem(SPEICHER, JSON.stringify({ raum, um: Date.now() })); } catch (e) { /* egal */ }
  verbinden();
}
function neuerRaum() {   // nur Testseite
  T.senden('/raum', {}).then((x) => {
    if (!x.d || !x.d.ok) return;
    b.raum = x.d.raum; b.schluessel = x.d.schluessel;
    verbinden();
  });
}
function verbinden() {
  if (b.verb) b.verb.stopp();
  b.verb = T.verbinden({
    raum: b.raum, schluessel: b.schluessel,
    onStand: (st) => { b.stand = st; zeichnen(); },
    onStatus: (v) => { b.verbunden = v; reiterZeichnen(); },
    // Klassenraum abgelaufen: entsteht beim Verbinden neu
    onFehler: () => { if (b.verb) { b.verb.stopp(); b.verb = null; } setTimeout(() => { if (!b.verb && b.raum) verbinden(); }, 1500); },
  });
}

/* ---------- Reiter ---------- */
const REITER = [
  ['start', '👋 Start'], ['tag', '🗓️ Christins Tag'], ['takt1', '🫀 Takt 1'], ['takt2', '🫀 Takt 2'], ['taktergebnis', '🏅 Takt-Ergebnis'],
  ['jacke', '🧥 Jacke'], ['rt', '👥 Rea-Team'], ['rtergebnis', '🏆 Rangliste'], ['o2', '🫁 AB 3'],
];
function reiterZeichnen() {
  reiter.innerHTML = '';
  const ph = b.stand ? b.stand.phase : '';
  for (const [k, t] of REITER) reiter.appendChild(el('button', { class: ph === k ? 'an' : '', text: t, onclick: () => phase(k) }));
  reiter.appendChild(el('span', { class: 'raum', text: (b.verbunden ? '🟢' : '🔴') + ' ' + raumName() }));
  reiter.appendChild(el('button', { text: '☰', onclick: menueZeigen }));
}
function phase(k) {
  if (k === 'takt1') tonStart(TAKT.beamerTakt); else tonStopp();
  if (k !== 'jacke') jackeStopp();
  lehrer({ typ: 'phase', phase: k });
}
// Protokoll für die Fehlersuche: alle Klicks, Verbindungen und Lehrkraft-Aktionen dieser Klasse als Datei
function protokollLaden(knopf) {
  const alt = knopf.textContent;
  knopf.textContent = '⏳ Protokoll wird geladen …';
  fetch(C.WORKER_URL + '/api/r/protokoll?raum=' + encodeURIComponent(b.raum) + '&schluessel=' + encodeURIComponent(b.schluessel), { cache: 'no-store', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then((r) => r.json())
    .then((d) => {
      if (!d || !d.ok) throw new Error((d && d.grund) || 'Fehler');
      const z = new Date(), zwei = (n) => String(n).padStart(2, '0');
      const datei = 'Rea-Protokoll_' + b.raum + '_' + z.getFullYear() + '-' + zwei(z.getMonth() + 1) + '-' + zwei(z.getDate()) + '_' + zwei(z.getHours()) + zwei(z.getMinutes()) + '.json';
      const url = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' }));
      const a = el('a', { href: url, download: datei });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      knopf.textContent = '✅ Gespeichert: ' + datei + ' (' + d.eintraege.length + ' Einträge)';
    })
    .catch((e) => { knopf.textContent = '⚠️ Protokoll nicht geladen (' + e.message + ') – nochmal tippen'; })
    .finally(() => { setTimeout(() => { if (knopf.isConnected) knopf.textContent = alt; }, 6000); });
}
function menueZeigen() {
  menue.hidden = !menue.hidden;
  menue.innerHTML = '';
  menue.appendChild(el('button', { text: '⛶ Vollbild', onclick: () => { menue.hidden = true; if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } }));
  menue.appendChild(el('button', { text: '🔗 QR-Code groß', onclick: () => { menue.hidden = true; qrGross(); } }));
  const neu = el('button', { text: '🔄 Neu beginnen (alle Namen löschen)', onclick: () => {
    if (!neu.dataset.sicher) { neu.dataset.sicher = '1'; neu.textContent = '⚠️ Wirklich alle Namen und Ergebnisse löschen? Nochmal tippen'; return; }
    menue.hidden = true; tonStopp(); jackeStopp(); lehrer({ typ: 'neu' });
  } });
  menue.appendChild(neu);
  if (!T.test) menue.appendChild(el('button', { text: '📋 Protokoll herunterladen (Fehlersuche)', onclick: (e) => protokollLaden(e.currentTarget) }));
  menue.appendChild(el('button', { text: '🏫 Andere Klasse', onclick: () => { menue.hidden = true; tonStopp(); jackeStopp(); if (b.verb) b.verb.stopp(); b.verb = null; b.stand = null; b.raum = ''; history.replaceState(null, '', location.pathname); start(); } }));
  menue.appendChild(el('button', { text: '✕ Schließen', onclick: () => { menue.hidden = true; } }));
}
function qr(groesse, teil) {
  const d = el('div', { class: 'qr' });
  if (typeof QRCode === 'undefined') { d.textContent = handyUrl(teil); return d; }
  new QRCode(d, { text: handyUrl(teil), width: groesse, height: groesse, correctLevel: QRCode.CorrectLevel.M });
  return d;
}
function qrKlein(teil) { return el('div', { class: 'qr-klein' }, [qr(150, teil), el('div', { class: 'code', text: raumName() })]); }
function qrGross() {
  buehne.innerHTML = '';
  buehne.appendChild(el('div', { class: 'mitte' }, [qr(420), el('div', { class: 'code', text: raumName() }), el('p', { class: 'url', text: handyUrl() }), el('button', { text: 'Zurück', onclick: zeichnen })]));
}

/* ---------- Personen: Medaillen nach Reihenfolge des Fertigwerdens ---------- */
const PLATZ = ['🥇', '🥈', '🥉', '👍'];   // Platz 1–3 Gold/Silber/Bronze, Platz 4 Daumen hoch, danach keins
function platzEmojis(personen, teil) {
  const fertig = personen.filter((p) => p[teil] && p[teil].status === 'fertig' && !p.keineMedaille).sort((a, c) => a[teil].fertigUm - c[teil].fertigUm);
  const m = {};
  fertig.forEach((p, i) => { m[p.id] = PLATZ[i] || ''; });
  personen.forEach((p) => { if (p.keineMedaille) m[p.id] = '⛔'; });
  return m;
}
function personMenue(p) {
  const st = b.stand;
  menue.hidden = false;
  menue.innerHTML = '';
  menue.appendChild(el('p', { style: 'margin:4px 0 8px;font-weight:700', text: p.name + (p.weg ? ' · 💤 nicht verbunden' : '') }));
  if (st && st.rt && st.rt.gruppen.length && p.bot !== 'fuell' && !teamVon(st, p.id)) menue.appendChild(el('button', { text: '➕ In ein Team setzen (kleinstes Team)', onclick: () => { menue.hidden = true; lehrer({ typ: 'dazu', id: p.id }); } }));
  if (p.bot !== 'fuell') menue.appendChild(el('button', { text: '🔗 Doppelt angemeldet …', onclick: () => doppeltMenue(p) }));
  menue.appendChild(el('button', { text: p.keineMedaille ? '✅ Medaille wieder erlauben' : '⛔ Keine Medaille', onclick: () => { menue.hidden = true; lehrer({ typ: 'medaille', id: p.id, keine: !p.keineMedaille }); } }));
  menue.appendChild(el('button', { text: '🗑️ Entfernen', onclick: () => { menue.hidden = true; lehrer({ typ: 'entfernen', id: p.id }); } }));
  menue.appendChild(el('button', { text: '✕ Schließen', onclick: () => { menue.hidden = true; } }));
}

/* ---------- Doppelt angemeldet (z. B. „Angel“ in Chrome und „Angel K.“ im Browser einer Scanner-App) ----------
 * Zusammenführen: Ein Eintrag bleibt (Name, Team, Ergebnisse), der andere wird gelöscht; dessen Handy meldet sich
 * still beim bleibenden Eintrag an und spielt dort weiter (ein Ersatz-Bot hört dann auf). */
function teamVon(st, id) { return st && st.rt ? st.rt.gruppen.find((g) => g.mitglieder.includes(id)) || null : null; }
function zusammen(st, bleibt, weg) {
  const t = teamVon(st, bleibt.id) || teamVon(st, weg.id);
  if (!window.confirm('„' + weg.name + '“ und „' + bleibt.name + '“ sind dieselbe Person?\n\nEs bleibt nur „' + bleibt.name + '“' + (t ? ' in ' + t.name : '') + '. Das Handy von „' + weg.name + '“ spielt danach als „' + bleibt.name + '“ weiter.')) return;
  lehrer({ typ: 'zusammen', id: bleibt.id, mit: weg.id });
}
// Welcher Eintrag bleibt, wenn es egal ist? Der mit Team, sonst der verbundene, sonst der zuletzt gesehene
function bleibtZuerst(st, a, c) {
  const wert = (p) => (teamVon(st, p.id) ? 4 : 0) + (p.online ? 2 : 0) + (p.weg ? 0 : 1);
  if (wert(a) !== wert(c)) return wert(a) > wert(c) ? [a, c] : [c, a];
  return (a.zuletzt || 0) >= (c.zuletzt || 0) ? [a, c] : [c, a];
}
// „Verschiedene Personen“ merkt sich dieser Laptop je Klasse, damit der Hinweis nicht wiederkommt
function verschiedenLesen() { try { return JSON.parse(localStorage.getItem(SPEICHER + '-verschieden-' + b.raum) || '[]'); } catch (e) { return []; } }
function verschiedenMerken(a, c) {
  const l = verschiedenLesen(); l.push([a, c].sort().join('|'));
  try { localStorage.setItem(SPEICHER + '-verschieden-' + b.raum, JSON.stringify(l.slice(-200))); } catch (e) { /* egal */ }
  zeichnen();
}
function doppeltHinweis(st) {
  const menschen = st.personen.filter((p) => p.bot !== 'fuell');
  const nein = new Set(verschiedenLesen());
  const paare = [];
  for (let i = 0; i < menschen.length; i++) for (let j = i + 1; j < menschen.length; j++) {
    const a = menschen[i], c = menschen[j];
    if (namenAehnlich(a.name, c.name) && !nein.has([a.id, c.id].sort().join('|'))) paare.push([a, c]);
  }
  if (!paare.length) return null;
  const kasten = el('div', { class: 'doppelt' }, [el('b', { text: '⚠️ Doppelt angemeldet? Ähnliche Namen:' })]);
  for (const [a, c] of paare) {
    const ta = teamVon(st, a.id), tc = teamVon(st, c.id);
    const zeile = el('div', { class: 'doppelt-zeile' }, [el('span', { class: 'paar', text: '„' + a.name + '“ und „' + c.name + '“' })]);
    if (ta && tc && ta !== tc) {
      // In zwei Teams: Die Lehrkraft sieht, wo die Person sitzt – dieser Eintrag bleibt
      zeile.appendChild(el('span', { class: 'klein', text: 'Sitzt bei:' }));
      for (const [p, q, t] of [[a, c, ta], [c, a, tc]]) zeile.appendChild(el('button', { style: 'border-left:8px solid ' + t.farbe, text: (t.emoji || '') + ' ' + t.name + ' (als „' + p.name + '“)', onclick: () => zusammen(st, p, q) }));
    } else {
      const [p, q] = bleibtZuerst(st, a, c);
      zeile.appendChild(el('button', { text: '🔗 Zusammenführen → „' + p.name + '“', onclick: () => zusammen(st, p, q) }));
    }
    zeile.appendChild(el('button', { class: 'leise', text: 'Verschiedene Personen', onclick: () => verschiedenMerken(a.id, c.id) }));
    kasten.appendChild(zeile);
  }
  return kasten;
}
// Menü: Mit welchem Eintrag zusammenführen? (ähnliche Namen oben)
function doppeltMenue(p) {
  const st = b.stand;
  if (!st) return;
  menue.innerHTML = '';
  const t = teamVon(st, p.id);
  menue.appendChild(el('p', { style: 'margin:4px 0 4px;font-weight:700', text: '🔗 „' + p.name + '“ ist doppelt angemeldet' }));
  menue.appendChild(el('p', { class: 'klein', style: 'margin:0 0 8px;max-width:360px', text: '„' + p.name + '“ bleibt' + (t ? ' (' + t.name + ')' : '') + '. Tippen Sie auf den zweiten Eintrag derselben Person: Er wird gelöscht, sein Handy spielt danach als „' + p.name + '“ weiter.' }));
  const aehnlich = (q) => (namenAehnlich(p.name, q.name) ? 1 : 0);
  const andere = st.personen.filter((q) => q.id !== p.id && q.bot !== 'fuell').sort((x, y) => (aehnlich(y) - aehnlich(x)) || x.name.localeCompare(y.name, 'de'));
  for (const q of andere) {
    const tq = teamVon(st, q.id);
    menue.appendChild(el('button', { text: (aehnlich(q) ? '⚠️ ' : '') + q.name + (tq ? ' · ' + tq.name : '') + (q.weg ? ' · 💤' : ''), onclick: () => { menue.hidden = true; zusammen(st, p, q); } }));
  }
  menue.appendChild(el('button', { text: '✕ Abbrechen', onclick: () => { menue.hidden = true; } }));
}
// Namen als Knöpfe: grau = gerade nicht verbunden, 💤 = seit über 10 Minuten nicht verbunden
function namensKnopf(p) {
  return el('span', { class: 'name' + (p.weg ? ' weg' : p.online ? '' : ' aus'), title: p.weg ? 'Seit über ' + Math.round(WEG_MS / 60000) + ' Minuten nicht verbunden' : '', text: p.name + (p.weg ? ' 💤' : ''), onclick: () => personMenue(p) });
}

/* ---------- Zeichnen ---------- */
function zeichnen() {
  if (!b.stand) return;
  reiterZeichnen();
  clearInterval(uhrTimer);
  const st = b.stand;
  buehne.innerHTML = '';
  ton.schlag = null;
  const f = { start: startSeite, tag: tagSeite, takt1: () => taktSeite(1), takt2: () => taktSeite(2), taktergebnis: taktErgebnis, jacke: jackeSeite, rt: rtSeite, rtergebnis: rangSeite, o2: o2Seite }[st.phase] || startSeite;
  // Ergänzungs-Bots gibt es nur im Rea-Team: in allen anderen Ansichten ausblenden
  f(st.phase === 'rt' || st.phase === 'rtergebnis' ? st : Object.assign({}, st, { personen: st.personen.filter((p) => p.bot !== 'fuell') }));
}

function startSeite(st) {
  buehne.appendChild(el('div', { class: 'willkommen' }, [
    el('div', { class: 'qr-spalte' }, [qr(300), el('div', { class: 'code', text: raumName() })]),
    el('div', {}, [
      el('h1', { text: 'Reanimation' }),
      el('p', { class: 'unter', text: 'Scannen Sie den QR-Code auf dem Arbeitsblatt. Wählen Sie Ihre Klasse und geben Sie Ihren Vornamen ein.' }),
      el('h2', { style: 'margin-top:24px', text: st.personen.length + ' angemeldet' }),
      el('div', { class: 'namen' }, st.personen.map(namensKnopf)),
      doppeltHinweis(st),
    ]),
  ]));
}

function tagSeite(st) {
  const platz = platzEmojis(st.personen, 'tag');
  const fertig = st.personen.filter((p) => p.tag && p.tag.status === 'fertig').length;
  buehne.appendChild(el('div', { class: 'kopf' }, [el('div', {}, [el('h1', { text: '🗓️ Christins Tag' }), el('p', { class: 'unter', text: 'Richtig oder falsch? Und warum? – ' + fertig + ' von ' + st.personen.length + ' fertig' })]), qrKlein()]));
  const liste = el('div', { class: 'liste' });
  for (const p of st.personen) {
    const t = p.tag;
    const text = !t ? 'noch nicht begonnen' : t.status === 'fertig' ? 'fertig' : t.status === 'pause' ? '⏸️ Pause'
      : t.wdh ? '🔁 Wiederholung – noch ' + t.wdh : 'Karte ' + Math.min(10, t.karte + 1) + '/10' + (t.herzen != null ? ' ' + '❤️'.repeat(t.herzen) : '');
    liste.appendChild(el('div', { class: 'person' + (t && t.status === 'fertig' ? ' fertig' : t && t.status === 'pause' ? ' pause' : '') + (p.online ? '' : ' aus'), onclick: () => personMenue(p) }, [el('span', { text: platz[p.id] || '' }), el('span', { class: 'n', text: p.name }), el('span', { class: 'st', text })]));
  }
  // häufige Fehler je Karte: wie viele SuS hatten die Karte beim ersten Versuch falsch (Richtig/Falsch bzw. Grund)?
  const begonnen = st.personen.filter((p) => p.tag).length;
  const zaehl = {};
  for (const p of st.personen) {
    const f = (p.tag && p.tag.fehler) || {};
    const ids = new Set(Object.keys(f).map((k) => k.replace(/[ab]$/, '')));
    for (const id of ids) {
      const z = zaehl[id] || (zaehl[id] = { personen: 0, a: 0, b: 0 });
      z.personen++; if (f[id + 'a']) z.a++; if (f[id + 'b']) z.b++;
    }
  }
  const top = Object.keys(zaehl).sort((a, c) => zaehl[c].personen - zaehl[a].personen).slice(0, 5);
  const fl = el('div', { class: 'fehlerliste' }, [el('h2', { text: 'Häufige Fehler' })].concat(top.length ? top.map((id) => {
    const k = TAG.karten.find((x) => x.id === id), z = zaehl[id];
    return el('div', { class: 'zeile' }, [
      el('span', {}, [document.createTextNode(k ? k.zeit + ': ' + (k.kurz || (k.text.slice(0, 60) + (k.text.length > 60 ? ' …' : ''))) : id),
        el('small', { class: 'fehlerteile', text: 'Richtig/Falsch: ' + z.a + ' · Grund: ' + z.b })]),
      el('b', { text: z.personen + ' von ' + begonnen }),
    ]);
  }) : [el('p', { class: 'klein', text: 'Noch keine Fehler.' })]).concat([el('p', { class: 'klein', text: 'Gezählt: SuS mit Fehler beim ersten Versuch.' })]));
  buehne.appendChild(el('div', { class: 'zwei' }, [liste, fl]));
}

function liveFreq(p, runde) {
  const l = p.takt && p.takt.live;
  if (!l || l.runde !== runde || jetzt() - l.um > 5000) return null;
  return l.freq;
}
function taktSeite(runde) {
  const st = b.stand;
  const herz = el('div', { class: 'herz', text: '🫀' });
  const kopf = el('div', { class: 'kopf' }, [el('div', {}, [el('h1', { text: runde === 1 ? '🫀 Takt-Trainer – Runde 1: mit Takt' : '🫀 Takt-Trainer – Runde 2: ohne Takt' }), el('p', { class: 'unter', text: 'Ziel: 100 bis 120 pro Minute · 30 × drücken, 2 × beatmen · 2 Durchgänge' })]), qrKlein()]);
  buehne.appendChild(kopf);
  if (runde === 1) {
    const knopf = el('button', { class: ton.an ? 'an' : '', text: ton.an ? '🔊 Takt läuft (' + TAKT.beamerTakt + ' pro Minute) – ausschalten' : '🔈 Takt einschalten', onclick: () => { if (ton.an) tonStopp(); else tonStart(TAKT.beamerTakt); zeichnen(); } });
    buehne.appendChild(el('div', { class: 'metronom' }, [herz, knopf]));
    ton.schlag = () => { herz.classList.add('schlag'); setTimeout(() => herz.classList.remove('schlag'), 90); };
  } else {
    buehne.appendChild(el('p', { class: 'meldung', text: 'Kein Takt vom Beamer. Halten Sie den Rhythmus allein!' }));
  }
  const liste = el('div', { class: 'liste' });
  for (const p of st.personen) {
    const f = liveFreq(p, runde);
    const e = p.takt && p.takt['r' + runde];
    const cls = f ? (f >= TAKT.minFrequenz && f <= TAKT.maxFrequenz ? 'gruen' : 'orange') : 'grau';
    liste.appendChild(el('div', { class: 'person' + (e ? ' fertig' : '') + (p.online ? '' : ' aus'), onclick: () => personMenue(p) }, [
      el('span', { class: 'n', text: p.name }),
      e ? el('span', { class: 'st', text: (p.keineMedaille ? '⛔' : medaille(e.score)) + ' ' + e.score + ' P.' }) : null,
      el('span', { class: 'live ' + cls, text: f ? String(f) : '–' }),
    ]));
  }
  buehne.appendChild(liste);
  // Live-Werte veralten → regelmäßig neu zeichnen
  uhrTimer = setInterval(() => { if (b.stand && b.stand.phase === 'takt' + runde) zeichnen(); }, 2500);
}
function medaille(score) { const m = TAKT.medaillen.find((x) => score >= x.ab); return m ? m.zeichen : '💪'; }
function taktErgebnis(st) {
  buehne.appendChild(el('h1', { text: '🏅 Takt-Trainer – Ergebnis' }));
  buehne.appendChild(el('p', { class: 'unter', text: 'Medaille nach Qualität in Runde 2 (ohne Takt): 🥇 ab 85, 🥈 ab 70, 🥉 ab 50 Punkten. Klick auf einen Namen: ⛔ keine Medaille.' }));
  const zeilen = st.personen.filter((p) => p.takt && (p.takt.r1 || p.takt.r2)).sort((a, c) => ((c.takt.r2 || {}).score || -1) - ((a.takt.r2 || {}).score || -1));
  const tab = el('table', { class: 'rang' }, [el('tr', {}, ['', 'Name', 'Runde 1 (mit Takt)', 'Runde 2 (ohne Takt)', 'Tempo Runde 2'].map((t) => el('th', { text: t })))]);
  zeilen.forEach((p) => {
    const r1 = p.takt.r1, r2 = p.takt.r2;
    tab.appendChild(el('tr', { class: p.keineMedaille ? 'keine' : '', onclick: () => personMenue(p) }, [
      el('td', { text: p.keineMedaille ? '⛔' : r2 ? medaille(r2.score) : '' }), el('td', { text: p.name }),
      el('td', { text: r1 ? r1.score + ' P.' : '–' }), el('td', { text: r2 ? r2.score + ' P.' : '–' }), el('td', { text: r2 ? r2.freq + ' /min' : '–' }),
    ]));
  });
  buehne.appendChild(tab);
  const ohne = st.personen.filter((p) => !(p.takt && (p.takt.r1 || p.takt.r2)));
  if (ohne.length) buehne.appendChild(el('p', { class: 'klein', text: 'Noch ohne Ergebnis: ' + ohne.map((p) => p.name).join(', ') }));
}

/* ---------- Bots und Failsafe: Die Beamer-Seite stößt sie jede Sekunde an ----------
 * Failsafe: Hängt ein Team 30 Sekunden an derselben Stelle, erledigt ein unsichtbarer Helfer sie (siehe rettungZug in rea-spiel.js).
 * Deshalb läuft der Takt immer, solange eine Runde läuft – auch ohne Bots. */
function botArt(st, id) { const p = st.personen.find((x) => x.id === id); return p ? p.bot : null; }
setInterval(() => {
  const st = b.stand, rt = st && st.rt;
  if (!rt || !rt.laeuft) return;
  if (!rt.gruppen.some((g) => g.r && !g.r.ende)) return;
  lehrer({ typ: 'bots' }).catch(() => {});
}, 1000);

/* ---------- Rea-Team: So geht's (Schleife) ---------- */
function schleifeBeamer() {
  const schritte = [['👂', 'Zuhören', 'Was sagt die Teamleitung?'], ['🔍', 'Mein Knopf?', 'Passt die Aufgabe zu einem Knopf auf meinem Handy?'],
    ['👍', '„Verstanden!“', 'Laut sagen und tippen'], ['👆', 'Knopf tippen', 'und die Aufgabe machen'], ['🔁', 'Wieder zuhören', 'Passt nichts? Nichts tippen!']];
  const reihe = el('div', { class: 'schleife-reihe' });
  schritte.forEach(([e, t, u], i) => {
    reihe.appendChild(el('div', { class: 'schleife-schritt' }, [el('div', { class: 's-emoji', text: e }), el('b', { text: t }), el('span', { text: u })]));
    if (i < schritte.length - 1) reihe.appendChild(el('div', { class: 'schleife-pfeil', text: '➜' }));
  });
  return el('div', { class: 'schleife-beamer' }, [reihe,
    el('div', { class: 'schleife-leitung', text: '🧭 Teamleitung: laut „Ich leite!“ – Aufgaben laut ansagen – eigene Aufgaben selbst machen (das Handy zeigt, welche).' })]);
}

/* ---------- Jacke (nur Beamer, 2 Minuten) ---------- */
function jackeStopp() { if (b.jacke) { clearInterval(b.jacke.timer); b.jacke = null; } tonStopp(); }
function jackeSeite() {
  const box = el('div', { class: 'jacke' });
  buehne.appendChild(box);
  const uhr = el('div', { class: 'uhr-gross' });
  const text = el('div', { class: 'phase' });
  const herz = el('div', { class: 'herz', text: '🫀' });
  box.appendChild(el('h1', { text: '🧥 Übung mit der Jacke – 2 Minuten' }));
  box.appendChild(el('p', { class: 'unter', text: 'Stehen Sie am Tisch. Jacke zusammenrollen. Arme gestreckt, Schultern über den Händen, Handballen in die Mitte. Drücken Sie kräftig!' }));
  // Links das Bild (so wird gedrückt), rechts Herz, Uhr und Anweisung
  const rechts = el('div', { class: 'jacke-rechts' }, [herz, uhr, text]);
  box.appendChild(el('div', { class: 'jacke-zeile' }, [el('img', { class: 'jacke-bild', src: 'bilder/rea/jacke_uebung.jpg', alt: 'Eine Pflegeschülerin drückt am Tisch mit gestreckten Armen auf eine zusammengerollte Jacke.' }), rechts]));
  ton.schlag = () => { herz.classList.add('schlag'); setTimeout(() => herz.classList.remove('schlag'), 90); };
  if (!b.jacke) {
    uhr.textContent = '2:00';
    text.textContent = 'Zählen Sie laut im Chor: 1 bis 30.';
    rechts.appendChild(el('button', { class: 'gross', text: '▶ Start (Takt kommt sofort)', onclick: () => {
      b.jacke = { start: Date.now(), timer: null, taktAn: null };
      b.jacke.timer = setInterval(jackeTick, 200);
      zeichnen();
    } }));
    return;
  }
  rechts.appendChild(el('button', { text: '⏹ Abbrechen', onclick: () => { jackeStopp(); zeichnen(); } }));
  function jackeTick() {
    if (!b.jacke) return;
    const t = Date.now() - b.jacke.start;
    const an = JACKE.taktAn.some(([a, e]) => t >= a && t < e);
    if (an && !ton.an) tonStart(TAKT.beamerTakt);
    if (!an && ton.an) tonStopp();
    const u = buehne.querySelector('.jacke .uhr-gross'), x = buehne.querySelector('.jacke .phase');
    if (!u) return;
    if (t >= JACKE.dauerMs) { tonStopp(); clearInterval(b.jacke.timer); u.textContent = '0:00'; x.className = 'phase'; x.textContent = JACKE.texte.ende; return; }
    u.textContent = mmss(JACKE.dauerMs - t + 999);
    x.className = 'phase' + (an ? '' : ' aus');
    x.textContent = t < JACKE.taktAn[0][1] ? JACKE.texte.an1 : an ? JACKE.texte.an2 : JACKE.texte.aus;
  }
  jackeTick();
}

/* ---------- Rea-Team ---------- */
function namen(st) { const m = {}; st.personen.forEach((p) => { m[p.id] = p.name; }); return m; }
function rtSeite(st) {
  const rt = st.rt;
  const n = namen(st);
  if (!rt || !rt.gruppen.length) {
    // Vor dem Auslosen: Wer ist da? Einträge, deren Handy seit über 10 Minuten nicht verbunden ist (💤), werden nicht ausgelost.
    const menschen = st.personen.filter((p) => p.bot !== 'fuell');
    const weg = menschen.filter((p) => p.weg);
    buehne.appendChild(el('div', { class: 'kopf' }, [el('div', {}, [el('h1', { text: '👥 Rea-Team' }), el('p', { class: 'unter', text: st.personen.length + ' angemeldet. Die App lost Gruppen zu viert aus (bei Bedarf 3 oder 5).' })]), qrKlein()]));
    buehne.appendChild(el('div', { class: 'namen' }, menschen.map(namensKnopf)));
    if (weg.length) buehne.appendChild(el('p', { class: 'klein', style: 'max-width:1100px', text: '💤 ' + weg.map((p) => p.name).join(', ') + ': Handy seit über ' + Math.round(WEG_MS / 60000) + ' Minuten nicht verbunden (doppelt angemeldet oder nicht da?) – wird nicht ausgelost. Öffnet das Handy die App wieder, kommt die Person automatisch ins kleinste Team.' }));
    const doppelt = doppeltHinweis(st);
    if (doppelt) buehne.appendChild(doppelt);
    buehne.appendChild(el('button', { class: 'gross', text: '🎲 Teams auslosen (' + (menschen.length - weg.length) + ' Personen)', onclick: () => lehrer({ typ: 'einteilen' }) }));
    return;
  }
  // Runde 0 = Proberunde. rt.runde ist null, solange noch keine Runde vorbereitet wurde.
  const nr = rt.runde;
  const aktiv = nr > 0 || (nr === 0 && (rt.vorbereitet || rt.laeuft || rt.gruppen.some((g) => g.r && g.r.nr === 0)));
  const R = aktiv ? rundeDaten(nr) : null;
  const titel = !aktiv ? '👥 Rea-Team – Teams' : nr === 0 ? '👥 Rea-Team – 🧪 Proberunde' : '👥 Rea-Team – Runde ' + nr + ': ' + R.ort;
  const kopf = el('div', { class: 'kopf' }, [el('div', {}, [el('h1', { text: titel }), aktiv && STUFEN[nr] ? el('div', { class: 'unter', text: (nr === 0 ? '' : 'Stufe „' + STUFEN[nr].name + '“: ') + STUFEN[nr].text }) : null]), qrKlein()]);
  buehne.appendChild(kopf);
  // Vor Runde 1 und in der Proberunde: So geht's (die Schleife)
  if (!aktiv || nr === 0) buehne.appendChild(schleifeBeamer());
  // Nach der letzten Runde: großer Knopf zur Siegerehrung
  const letzteFertig = nr === RUNDEN.length && rt.gruppen.every((g) => !g.r || g.r.ende) && (rt.laeuft || rt.rangliste.some((z) => z.je[RUNDEN.length]));
  if (letzteFertig) {
    buehne.appendChild(el('div', { class: 'ehrung-start' }, [
      el('p', { text: 'Alle 3 Runden sind geschafft!' }),
      el('button', { class: 'gross ehrung-knopf', text: '🏆 Siegerehrung starten', onclick: () => { if (rt.laeuft) lehrer({ typ: 'stopp' }); siegerehrung(); } }),
    ]));
  }
  const knoepfe = el('div', { class: 'reihe' });
  if (!rt.laeuft) {
    if (!aktiv) knoepfe.appendChild(el('button', { text: '🎲 Neu auslosen', onclick: () => lehrer({ typ: 'einteilen' }) }));
    knoepfe.appendChild(el('button', { class: nr === 0 && rt.vorbereitet ? 'an' : '', text: '🧪 Proberunde vorbereiten', onclick: () => lehrer({ typ: 'runde', nr: 0 }) }));
    for (let i = 1; i <= RUNDEN.length; i++) knoepfe.appendChild(el('button', { class: nr === i && rt.vorbereitet ? 'an' : '', text: 'Runde ' + i + ' vorbereiten', onclick: () => lehrer({ typ: 'runde', nr: i }) }));
    if (rt.vorbereitet) knoepfe.appendChild(el('button', { class: 'gross', style: 'margin:0', text: nr === 0 ? '▶ Proberunde starten' : '▶ Runde ' + nr + ' starten', onclick: () => lehrer({ typ: 'start' }) }));
  } else {
    const alleFertig = rt.gruppen.every((g) => !g.r || g.r.ende);
    knoepfe.appendChild(el('button', { class: alleFertig ? 'gross' : '', style: 'margin:0', text: alleFertig ? '✔ Runde abschließen' : '⏹ Runde beenden', onclick: () => lehrer({ typ: 'stopp' }) }));
  }
  buehne.appendChild(knoepfe);
  const doppelt = doppeltHinweis(st);
  if (doppelt) buehne.appendChild(doppelt);
  if (rt.vorbereitet && !rt.laeuft && R) {
    if (R.bild) buehne.appendChild(el('img', { class: 'rundenbild', src: R.bild, alt: '' }));
    buehne.appendChild(el('p', { class: 'lage', text: R.lage }));
  }
  const raster = el('div', { class: 'gruppen' });
  for (const g of rt.gruppen) {
    const r = g.r;
    const kasten = el('div', { class: 'gruppe', style: 'border-top-color:' + g.farbe }, [el('h3', { style: 'color:' + g.farbe, text: (g.emoji || '') + ' ' + (g.name || 'Gruppe ' + g.id) })]);
    for (const id of g.mitglieder) {
      const rolle = r && r.rollen ? r.rollen[id] : null;
      const bot = botArt(st, id);
      const zeile = el('div', { class: 'm' + (rolle === 'L' ? ' leitung' : '') + (bot ? ' bot' : ''), title: rt.laeuft ? '' : 'Klick: in die nächste Gruppe', onclick: () => { if (!rt.laeuft && bot !== 'fuell') lehrer({ typ: 'verschieben', id }); } },
        [(rolle ? (ROLLEN[rolle] || {}).emoji + ' ' : '') + (n[id] || '?') + (bot === 'ersatz' ? ' (🤖 Bot spielt)' : '') + (rolle === 'L' ? ' (Teamleitung)' : '')]);
      // Bot: ausgefallene Person ersetzen (jederzeit) oder Ergänzungs-Bot entfernen (vor der Runde)
      if (bot === 'fuell') { if (!rt.laeuft) zeile.appendChild(el('button', { class: 'mini-knopf', title: 'Bot entfernen', text: '✕', onclick: (e) => { e.stopPropagation(); lehrer({ typ: 'botWeg', id }); } })); }
      else zeile.appendChild(el('button', { class: 'mini-knopf', title: bot ? 'Die Person spielt wieder selbst' : 'Person fällt aus: Ein Bot spielt ihr Handy', text: bot ? '🙋' : '🤖', onclick: (e) => { e.stopPropagation(); if (bot || window.confirm('Fällt ' + (n[id] || 'diese Person') + ' aus? Dann spielt ein Bot ihr Handy (mit menschlicher Reaktionszeit).')) lehrer({ typ: bot ? 'botAus' : 'botAn', id }); } }));
      kasten.appendChild(zeile);
    }
    if (r && r.start != null && r.angetreten === false) {
      kasten.appendChild(el('div', { class: 'klein', style: 'font-weight:700', text: r.ichLeite ? '🧭 „Ich leite!“ – warten auf „Verstanden!“' + (r.offen && r.offen.length ? ' von ' + r.offen.join(', ') : '') : '⏳ Start: Wer sagt „Ich leite!“?' }));
    }
    if (!rt.laeuft && g.mitglieder.length < 4) kasten.appendChild(el('button', { class: 'bot-dazu', text: '🤖 Bot dazu (auf 4 auffüllen)', onclick: () => lehrer({ typ: 'botDazu', id: g.id }) }));
    if (r && r.start != null) {
      const ende = r.ende || jetzt();
      kasten.appendChild(el('div', { class: 'spur' }, [el('div', { style: 'width:' + Math.round(100 * r.schritt / r.gesamt) + '%' })]));
      kasten.appendChild(el('div', { class: 'klein', 'data-uhr': r.ende ? '' : String(r.start) }, [(r.ende ? '✅ ' : '⏱ ') + mmss(ende - r.start) + ' · Schritt ' + Math.min(r.schritt + 1, r.gesamt) + '/' + r.gesamt]));
      kasten.appendChild(el('div', { class: 'punkte-gross', text: '⭐ ' + r.punkte + ' Punkte' }));
      // Was gerade im Team passiert
      const lage = [];
      if (!r.ende && r.hdm && r.hdm.an) lage.push(r.hdm.haendeWeg ? '✋ Hände weg – AED analysiert' : '🫀 ' + (n[r.hdm.person] || '?') + ' drückt' + (r.hdm.freq ? ' (' + r.hdm.freq + '/min)' : ''));
      if (!r.ende && r.aktion) lage.push('⚡ ' + (n[r.aktion.id] || '?') + ' klebt die Elektroden');
      if (!r.ende && r.laufend) r.laufend.forEach((id) => lage.push('📞 ' + (n[id] || '?') + ' telefoniert mit der Leitstelle'));
      if (!r.ende && r.ereignis) lage.push(r.ereignis === 'wechsel' ? '🔁 Wendung: Wechsel beim Drücken' : '👪 Wendung: Angehörige kommen');
      lage.forEach((t) => kasten.appendChild(el('div', { class: 'klein', text: t })));
    }
    raster.appendChild(kasten);
  }
  buehne.appendChild(raster);
  // Beim Auslosen nicht verbunden: kommen von selbst ins kleinste Team, sobald das Handy die App öffnet
  const ohne = st.personen.filter((p) => p.bot !== 'fuell' && !teamVon(st, p.id));
  if (ohne.length) {
    buehne.appendChild(el('div', { class: 'ohne-team' }, [
      el('b', { text: '💤 Ohne Team: ' }), el('span', { class: 'namen', style: 'display:inline-flex;margin:0' }, ohne.map(namensKnopf)),
      el('div', { class: 'klein', text: 'Beim Auslosen nicht verbunden. Sobald das Handy die App öffnet, kommt die Person automatisch ins kleinste Team. Name antippen: „In ein Team setzen“ oder „Doppelt angemeldet“.' }),
    ]));
  }
  // „Das war knifflig“: Schritte mit den meisten Fehlern bzw. der längsten Zeit
  if (nr && rt.gruppen.some((g) => g.r && g.r.ende)) {
    const f = {}, z = {};
    for (const g of rt.gruppen) if (g.r) {
      const schritte = rundeDaten(nr).schritte;
      for (const i of Object.keys(g.r.fehler || {})) { const k = (schritte[i] || {}).knopf; if (k) f[k] = (f[k] || 0) + g.r.fehler[i]; }
      for (const i of Object.keys(g.r.zeiten || {})) { const k = (schritte[i] || {}).knopf; if (k) z[k] = (z[k] || 0) + g.r.zeiten[i]; }
    }
    const kf = Object.keys(f).sort((a, c) => f[c] - f[a]).slice(0, 2);
    const kz = Object.keys(z).sort((a, c) => z[c] - z[a]).slice(0, 2);
    const zeilen = kf.map((k) => '„' + KNOEPFE[k].text + '“ – ' + f[k] + ' falsche Knöpfe').concat(kz.map((k) => '„' + KNOEPFE[k].text + '“ hat lange gedauert'));
    if (zeilen.length) buehne.appendChild(el('div', { class: 'knifflig' }, [el('b', { text: '🤔 Das war knifflig:' }), el('ul', {}, zeilen.map((t) => el('li', { text: t })))]));
  }
  if (rt.laeuft) uhrTimer = setInterval(() => {
    for (const d of buehne.querySelectorAll('[data-uhr]')) { if (!d.dataset.uhr) continue; d.firstChild.textContent = d.firstChild.textContent.replace(/^⏱ \d+:\d+/, '⏱ ' + mmss(jetzt() - Number(d.dataset.uhr))); }
  }, 500);
}

/* ---------- Siegerehrung (nach Runde 3): Top 5 nacheinander, mit Trommelwirbel und Fanfare ---------- */
let ehrung = null;
function audio() {
  try { if (!ton.ctx) ton.ctx = new (window.AudioContext || window.webkitAudioContext)(); ton.ctx.resume(); return ton.ctx; } catch (e) { return null; }
}
function trommelwirbel(sek) {
  const ctx = audio(); if (!ctx || b.stumm) return;
  const len = Math.floor(ctx.sampleRate * 0.04), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const t0 = ctx.currentTime + 0.05;
  for (let t = 0; t < sek; t += 0.045) {
    const q = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    q.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900; g.gain.value = 0.15 + 0.45 * (t / sek);
    q.connect(f); f.connect(g); g.connect(ctx.destination); q.start(t0 + t);
  }
}
function tusch(gross) {
  const ctx = audio(); if (!ctx || b.stumm) return;
  const noten = gross ? [[523, 0, 0.18], [659, 0.18, 0.18], [784, 0.36, 0.18], [1047, 0.54, 0.7], [784, 0.54, 0.7], [659, 0.54, 0.7]] : [[523, 0, 0.35], [659, 0, 0.35], [784, 0, 0.35]];
  const t0 = ctx.currentTime + 0.03;
  for (const [hz, ab, dauer] of noten) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t0 + ab); g.gain.exponentialRampToValueAtTime(0.35, t0 + ab + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ab + dauer);
    o.connect(g); g.connect(ctx.destination); o.start(t0 + ab); o.stop(t0 + ab + dauer + 0.05);
  }
}
function siegerehrung() {
  if (ehrung) ehrungEnde();
  const box = el('div', { class: 'ehrung' });
  const titel = el('h1', { text: '🏆 Siegerehrung – Rea-Team' });
  const spannung = el('div', { class: 'ehrung-spannung' });
  const liste = el('div', { class: 'ehrung-liste' });
  const unten = el('div', { class: 'ehrung-unten' });
  box.append(titel, spannung, liste, unten);
  document.body.appendChild(box);
  ehrung = { box, timer: [] };
  unten.appendChild(el('button', { text: '⏭ Schneller', onclick: () => { ehrung.schnell = true; } }));
  unten.appendChild(el('button', { text: '✕ Schließen', onclick: ehrungEnde }));
  const st = b.stand, rt = st && st.rt;
  const n = namen(st);
  const plaetze = rt ? rt.rangliste.slice(0, 5).map((z, i) => ({ z, i, g: rt.gruppen.find((x) => x.id === z.id) })).filter((x) => x.g) : [];
  const warte = (ms) => new Promise((ok) => { const t = setTimeout(ok, ehrung && ehrung.schnell ? Math.min(ms, 400) : ms); ehrung.timer.push(t); });
  (async () => {
    spannung.textContent = 'Wer war das beste Rettungsteam?';
    await warte(2500);
    for (let k = plaetze.length - 1; k >= 0; k--) {
      if (!ehrung) return;
      const p = plaetze[k];
      spannung.textContent = k === 0 ? '🥁 Und der Sieg geht an …' : '🥁 Platz ' + (k + 1) + ' …';
      trommelwirbel(k === 0 ? 3 : 1.8);
      await warte(k === 0 ? 3200 : 2000);
      if (!ehrung) return;
      const karte = el('div', { class: 'ehrung-karte' + (k === 0 ? ' sieger' : ''), style: 'border-color:' + p.g.farbe }, [
        el('div', { class: 'e-platz', text: (PLATZ[k] || '') + ' Platz ' + (k + 1) }),
        el('div', { class: 'e-team', style: 'color:' + p.g.farbe, text: (p.g.emoji || '') + ' ' + (p.g.name || 'Gruppe ' + p.g.id) }),
        el('div', { class: 'e-namen', text: p.g.mitglieder.map((m) => n[m] || '?').join(' · ') }),
        el('div', { class: 'e-punkte' }, [el('span', { text: '⭐ ' + p.z.punkte + ' Punkte' }), p.z.gleichstand ? el('div', { class: 'e-zeit', text: '⚖️ Gleichstand – Zeit ' + mmss(p.z.zeit) }) : null]),
      ]);
      liste.prepend(karte);
      spannung.textContent = '';
      tusch(k === 0);
      if (k === 0) konfetti(box);
      await warte(k === 0 ? 1500 : 1800);
    }
    if (!ehrung) return;
    spannung.textContent = plaetze.length ? 'Herzlichen Glückwunsch an alle Teams! 👏' : 'Noch keine Ergebnisse.';
    unten.innerHTML = '';
    unten.appendChild(el('button', { class: 'gross', style: 'margin:0', text: '📊 Zur Rangliste (alle Teams)', onclick: () => { ehrungEnde(); phase('rtergebnis'); } }));
    unten.appendChild(el('button', { text: '✕ Schließen', onclick: ehrungEnde }));
  })();
}
function ehrungEnde() {
  if (!ehrung) return;
  ehrung.timer.forEach(clearTimeout);
  ehrung.box.remove();
  ehrung = null;
}
function konfetti(box) {
  const farben = ['#C0392B', '#2E75B6', '#E0A800', '#2E8B57', '#8E44AD', '#16A085'];
  for (let i = 0; i < 120; i++) {
    const c = el('span', { class: 'konfetti' });
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = farben[i % farben.length];
    c.style.animationDelay = (Math.random() * 1.2) + 's';
    c.style.animationDuration = (2.5 + Math.random() * 2) + 's';
    c.style.transform = 'rotate(' + Math.round(Math.random() * 360) + 'deg)';
    box.appendChild(c);
  }
}

function rangSeite(st) {
  const rt = st.rt;
  buehne.appendChild(el('h1', { text: '🏆 Rea-Team – Rangliste' }));
  if (!rt) { buehne.appendChild(el('p', { text: 'Noch keine Gruppen.' })); return; }
  buehne.appendChild(el('p', { class: 'unter', text: 'Punkte: jede erledigte Aufgabe +10 · Tempo-Bonus bis +30 (bis 3 s voll, ab 15 s nichts) · guter Drucktakt bis +50 · Runde geschafft +50 · falscher Knopf −20 · Fehler bei Notruf/AED −10 · Pause beim Drücken −2 pro Sekunde · Berühren während der AED-Analyse −20' }));
  const n = namen(st);
  const tab = el('table', { class: 'rang' }, [el('tr', {}, ['', 'Gruppe', 'Runde 1', 'Runde 2', 'Runde 3', 'Gesamt', 'Zeit'].map((t) => el('th', { text: t })))]);
  rt.rangliste.forEach((z, i) => {
    const g = rt.gruppen.find((x) => x.id === z.id);
    const zelle = (nr) => { const e = z.je[nr]; return e ? '⭐ ' + (e.punkte || 0) + (e.fertig ? '' : ' (nicht fertig)') : '–'; };
    tab.appendChild(el('tr', {}, [
      el('td', { text: PLATZ[i] || '' }),
      el('td', {}, [el('b', { style: 'color:' + g.farbe, text: (g.emoji || '') + ' ' + (g.name || 'Gruppe ' + g.id) + ' ' }), el('span', { class: 'klein', text: g.mitglieder.map((m) => n[m] || '?').join(', ') })]),
      el('td', { text: zelle(1) }), el('td', { text: zelle(2) }), el('td', { text: zelle(3) }),
      el('td', {}, [el('b', { text: '⭐ ' + z.punkte })]),
      el('td', { class: z.gleichstand ? 'gleich' : '', text: mmss(z.zeit) + (z.gleichstand ? ' ⚖️' : '') }),
    ]));
  });
  buehne.appendChild(tab);
  if (rt.rangliste.some((z) => z.gleichstand)) buehne.appendChild(el('p', { class: 'klein', text: '⚖️ Gleiche Punkte: Es gewinnt das Team mit der kürzeren Gesamtzeit.' }));
}

function o2Seite(st) {
  const platz = platzEmojis(st.personen, 'o2');
  buehne.appendChild(el('div', { class: 'kopf' }, [el('div', {}, [el('h1', { text: '🫁 Sauerstoff – Für die Schnellen' }), el('p', { class: 'unter', text: 'Freiwillig: erst das Arbeitsblatt, dann den QR-Code auf dem Arbeitsblatt scannen.' })]), qrKlein('o2')]));
  const liste = el('div', { class: 'liste' });
  for (const p of st.personen.filter((x) => x.o2)) {
    const o = p.o2;
    liste.appendChild(el('div', { class: 'person' + (o.status === 'fertig' ? ' fertig' : o.status === 'pause' ? ' pause' : ''), onclick: () => personMenue(p) }, [el('span', { text: platz[p.id] || '' }), el('span', { class: 'n', text: p.name }), el('span', { class: 'st', text: o.status === 'fertig' ? 'fertig' : o.status === 'pause' ? '⏸️' : o.stand + '/' + o.gesamt + ' ' + '❤️'.repeat(o.herzen) })]));
  }
  buehne.appendChild(liste);
  const zaehl = {};
  for (const p of st.personen) if (p.o2 && p.o2.fehler) for (const k of Object.keys(p.o2.fehler)) zaehl[k] = (zaehl[k] || 0) + p.o2.fehler[k];
  const top = Object.keys(zaehl).sort((a, c) => zaehl[c] - zaehl[a]).slice(0, 5);
  if (top.length) buehne.appendChild(el('div', { class: 'fehlerliste' }, [el('h2', { text: 'Häufige Fehler' })].concat(top.map((k) => el('div', { class: 'zeile' }, [el('span', { text: O2_NAMEN[k] || k }), el('b', { text: zaehl[k] + '×' })])))));
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menue.hidden = true; ehrungEnde(); } if (e.key === 'q' || e.key === 'Q') qrGross(); });
start();
