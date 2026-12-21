/* KB III · Reanimation – Handy der Schülerinnen und Schüler.
 * Ohne Raumcode: Die SuS wählen einmal ihre Klasse und geben den Vornamen ein (das Handy merkt es sich).
 * QR-Codes auf den AB: ?teil=tag (AB 1, Christins Tag), ?teil=takt (AB 1, Takt-Trainer: wartet auf den gemeinsamen
 * Start am Beamer), ?teil=rt (AB 2, Rea-Team), ?teil=o2 (AB 3, Sauerstoff).
 * Solange die Beamer-Seite auf „Start“ steht, gilt der Teil aus dem QR-Code; schaltet die Lehrkraft am Beamer
 * weiter (Takt, Jacke, Rea-Team …), folgen die Handys dem Beamer. AB 3 (?teil=o2) bleibt immer bei Sauerstoff. */
import { TAG, TAKT } from './rea-inhalte.js';
import { ROLLEN, RUNDEN, KLASSEN, klasseName, rundeDaten } from './rea-spiel.js';
import { transport } from './rea-transport.js';
import { o2Zeigen } from './rea-o2.js';

const C = window.CONFIG;
const T = transport();
const PARAM = new URLSearchParams(location.search);
const SPEICHER = 'kb3rea' + (T.test ? '-t' + T.kennung : '');
const app = document.getElementById('app');
const leiste = document.getElementById('leiste');
const PERSON = SPEICHER + '-person';
const TEIL = ['tag', 'takt', 'rt', 'o2'].includes(PARAM.get('teil')) ? PARAM.get('teil') : '';
const s = { raum: '', geraeteId: '', name: '', eigen: false, anmeldend: false, stand: null, verb: null, verbunden: true, modul: null, tag: null, takt: {}, letzterStand: '' };
let uhrTimer = null;

/* ---------- Hilfen ---------- */
export function el(tag, attr, kinder) {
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
function mischen(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function zufallsId() { const z = 'abcdefghijkmnpqrstuvwxyz23456789'; const r = new Uint8Array(20); crypto.getRandomValues(r); let a = ''; for (let i = 0; i < 20; i++) a += z[r[i] % z.length]; return a; }
function woerter(t) { return String(t).split(/\s+/).filter(Boolean).length; }
export function lesezeit(text) { return Math.min(8000, 1000 + 150 * woerter(text)); }   // wie im ILS
function jetzt() { return s.verb ? s.verb.jetzt() : Date.now(); }
function mmss(ms) { ms = Math.max(0, ms); const m = Math.floor(ms / 60000), sek = Math.floor(ms / 1000) % 60; return m + ':' + (sek < 10 ? '0' : '') + sek; }
function speichern() {
  try {
    // eigen: Die Person hat bei einem ähnlichen Namen „Nein, ich bin jemand anderes“ getippt → beim stillen Anmelden nicht wieder fragen
    if (!T.test) localStorage.setItem(PERSON, JSON.stringify({ klasse: s.raum, name: s.name, geraeteId: s.geraeteId, eigen: s.eigen || undefined }));
    localStorage.setItem(SPEICHER, JSON.stringify({ raum: s.raum, geraeteId: s.geraeteId, name: s.name, um: Date.now(), tag: s.tag, takt: s.takt }));
  } catch (e) { /* privat */ }
}
function laden() {
  try {
    const d = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
    if (!d || Date.now() - d.um > 12 * 3600000) return null;   // Fortschritt gilt 12 Stunden
    return d;
  } catch (e) { return null; }
}
function person() {
  try { const p = JSON.parse(localStorage.getItem(PERSON) || 'null'); return p && p.name && KLASSEN.some((k) => k.raum === p.klasse) ? p : null; } catch (e) { return null; }
}
export function melden(daten) { if (!s.raum) return Promise.resolve(); return T.senden('/melden', Object.assign({ raum: s.raum, geraeteId: s.geraeteId }, daten)).catch(() => {}); }
function vibrieren(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* egal */ } }

/* ---------- Anmeldung (Klasse + Vorname, kein Raumcode) ---------- */
function anmeldung(fehler) {
  leiste.hidden = true;
  if (s.verb) { s.verb.stopp(); s.verb = null; }
  const p = person();
  const urlKlasse = KLASSEN.some((k) => k.raum === PARAM.get('klasse')) ? PARAM.get('klasse') : '';
  let klasse = T.test ? (PARAM.get('raum') || '0000') : (urlKlasse || (p && p.klasse) || '');
  const teile = String((p && p.name) || '').match(/^(.*?)(?: ([A-ZÄÖÜ])\.)?$/) || [];
  const vor = el('input', { id: 'vor', maxlength: '16', placeholder: 'z. B. Lea', autocomplete: 'given-name', value: teile[1] || '' });
  const nach = el('input', { id: 'nach', maxlength: '1', placeholder: 'z. B. M', autocomplete: 'off', style: 'width:4.5em;text-transform:uppercase', value: teile[2] || '' });
  const info = el('p', { class: 'fehler', text: fehler || '' });
  let anders = false;   // „Nein, ich bin jemand anderes“ getippt → mit Anfangsbuchstaben nicht noch einmal nach dem ähnlichen Namen fragen
  const kn = KLASSEN.map((k) => el('button', { class: 'zweit klasse' + (k.raum === klasse ? ' gewaehlt' : ''), 'data-raum': k.raum, text: k.name, onclick: () => {
    klasse = k.raum;
    kn.forEach((b) => b.classList.toggle('gewaehlt', b.getAttribute('data-raum') === klasse));
  } }));
  const knopf = el('button', { class: 'gross', text: 'Mitmachen', onclick: () => {
    const v = vor.value.trim().replace(/\s+/g, ' '), n = nach.value.trim().toUpperCase();
    if (!klasse) { info.textContent = 'Bitte zuerst Ihre Klasse antippen.'; return; }
    if (!/^[A-Za-zÄÖÜäöüßÀ-ÖØ-öø-ÿĀ-ž -]{2,16}$/.test(v)) { info.textContent = 'Bitte Ihren Vornamen eingeben (nur Buchstaben).'; return; }
    if (n && !/^[A-Za-zÄÖÜ]$/.test(n)) { info.textContent = 'Beim Nachnamen bitte nur den Anfangsbuchstaben eingeben.'; return; }
    const name = v + (n ? ' ' + n + '.' : '');
    const klein = name.toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/4/g, 'a');
    if (C.SPERRWOERTER.some((w) => klein.indexOf(w) >= 0)) { info.textContent = 'Bitte Ihren echten Vornamen eingeben.'; return; }
    knopf.disabled = true; info.textContent = 'Einen Moment …';
    if (s.raum && s.raum !== klasse) { s.tag = null; s.takt = {}; }
    s.raum = klasse; s.name = name; s.eigen = anders; s.geraeteId = s.geraeteId || zufallsId();
    anmelden(false, anders ? { aehnlichOk: true } : {});
    // extra.name: „Ja, ich bin …“ bei ähnlichem Namen → mit dem vorhandenen Namen anmelden; extra.aehnlichOk: „Nein, jemand anderes“
    function anmelden(bestaetigt, extra = {}) {
      const k = { raum: s.raum, geraeteId: s.geraeteId, name: extra.name || name };
      if (bestaetigt) k.bestaetigt = true;
      if (extra.aehnlichOk) k.aehnlichOk = true;
      T.senden('/anmelden', k).then((x) => {
        if (x.status === 409 && x.d && x.d.grund === 'aehnlich') {
          // Ähnlicher Name (z. B. „Angel“ ↔ „Angel K.“): meist dieselbe Person mit anderem Handy, Browser oder QR-Code
          knopf.disabled = false; info.textContent = '';
          const vorhanden = String(x.d.vorhanden || '');
          const frage = el('div', { class: 'namensfrage' }, [
            el('p', { text: 'In Ihrer Klasse ist schon „' + vorhanden + '“ angemeldet. Sind Sie das – zum Beispiel auf einem anderen Handy, in einem anderen Browser oder nach einem anderen QR-Code?' }),
            el('button', { class: 'gross', text: 'Ja, ich bin „' + vorhanden + '“', onclick: () => { frage.remove(); knopf.disabled = true; info.textContent = 'Einen Moment …'; anmelden(true, { name: vorhanden }); } }),
            el('button', { class: 'zweit', text: 'Nein, ich bin jemand anderes', onclick: () => { frage.remove(); knopf.disabled = true; info.textContent = 'Einen Moment …'; s.eigen = true; anmelden(false, { aehnlichOk: true }); } }),
          ]);
          const alt = app.querySelector('.namensfrage'); if (alt) alt.remove();
          knopf.parentNode.insertBefore(frage, knopf);
          return;
        }
        if (x.status === 409 && x.d && x.d.grund === 'name') {
          knopf.disabled = false; info.textContent = '';
          const frage = el('div', { class: 'namensfrage' }, [
            el('p', { text: 'Den Namen „' + (x.d.vorhanden || name) + '“ gibt es in Ihrer Klasse schon. Sind Sie das – zum Beispiel auf einem anderen Handy oder in einem anderen Browser?' }),
            el('button', { class: 'gross', text: 'Ja, das bin ich', onclick: () => { frage.remove(); knopf.disabled = true; info.textContent = 'Einen Moment …'; anmelden(true); } }),
            el('button', { class: 'zweit', text: 'Nein, ich bin jemand anderes', onclick: () => { frage.remove(); anders = true; nach.focus(); info.textContent = 'Dann ergänzen Sie bitte den Anfangsbuchstaben Ihres Nachnamens.'; } }),
          ]);
          const alt = app.querySelector('.namensfrage'); if (alt) alt.remove();
          knopf.parentNode.insertBefore(frage, knopf);
          return;
        }
        if (x.status === 200 && x.d && x.d.ok) {
          if (typeof x.d.geraeteId === 'string' && /^[a-z0-9]{8,40}$/.test(x.d.geraeteId)) s.geraeteId = x.d.geraeteId;
          s.name = x.d.ich && x.d.ich.name ? x.d.ich.name : k.name;
          speichern(); verbinden(); s.stand = x.d; zeigen(true); fortschrittNachmelden();
        } else {
          knopf.disabled = false;
          info.textContent = x.status === 410 ? 'Sie wurden von der Lehrkraft entfernt.' : 'Das hat nicht geklappt. Bitte noch einmal versuchen.';
        }
      }).catch(() => { knopf.disabled = false; info.textContent = 'Keine Verbindung. Bitte WLAN prüfen und noch einmal tippen.'; });
    }
  } });
  app.innerHTML = '';
  app.appendChild(el('section', { class: 'karte' }, [
    el('h1', { text: { o2: 'Sauerstoff – Für die Schnellen', tag: 'Christins Tag', takt: 'Takt-Trainer', rt: 'Rea-Team' }[TEIL] || 'Reanimation' }),
    el('p', { text: 'KB III · Notfallsituationen' }),
    T.test ? null : el('p', { class: 'label', style: 'font-weight:700;margin:14px 0 6px', text: 'Ihre Klasse' }),
    T.test ? null : el('div', { class: 'zweiknopf' }, kn),
    el('label', { for: 'vor', text: 'Ihr Vorname' }), vor,
    el('label', { for: 'nach', text: 'Anfangsbuchstabe Ihres Nachnamens (nur nötig, wenn es Ihren Vornamen in der Klasse zweimal gibt)' }), nach,
    knopf, info,
  ]));
  // Testseite: automatisch anmelden
  if (T.test && PARAM.get('name')) { vor.value = PARAM.get('name'); knopf.click(); }
}

/* Gemerkte Person: still neu anmelden (z. B. neuer Tag oder „Neu beginnen“ am Beamer) */
function autoAnmelden() {
  if (s.anmeldend || !s.name) return;
  s.anmeldend = true;
  const k = { raum: s.raum, geraeteId: s.geraeteId, name: s.name };
  if (s.eigen) k.aehnlichOk = true;
  T.senden('/anmelden', k).then((x) => {
    s.anmeldend = false;
    if (x.status === 200 && x.d && x.d.ok) {
      const vorher = s.geraeteId;
      if (typeof x.d.geraeteId === 'string' && /^[a-z0-9]{8,40}$/.test(x.d.geraeteId)) s.geraeteId = x.d.geraeteId;
      if (x.d.ich && x.d.ich.name) s.name = x.d.ich.name;
      speichern(); s.stand = x.d; zeigen(false); fortschrittNachmelden();
      // Am Beamer zusammengeführt: Dieses Handy gehört jetzt zu einem anderen Eintrag → mit der neuen Kennung verbinden
      if (s.geraeteId !== vorher) verbinden(); else if (s.verb) s.verb.neu();
    } else if (x.status === 409) {
      anmeldung(x.d && x.d.grund === 'aehnlich'
        ? 'In Ihrer Klasse ist schon „' + (x.d.vorhanden || '') + '“ angemeldet. Tippen Sie auf „Mitmachen“.'
        : 'Den Namen „' + s.name + '“ gibt es in Ihrer Klasse schon. Tippen Sie auf „Mitmachen“.');
    } else if (x.status === 410) {
      anmeldung('Sie wurden von der Lehrkraft entfernt.');
    }
  }).catch(() => { s.anmeldend = false; });
}
/* Nach neuer Anmeldung den Stand vom Handy wieder an den Beamer schicken */
function fortschrittNachmelden() {
  if (s.tag) { tagStand(); if (s.tag.pos > 0 || s.tag.durchgang > 1 || s.tag.fertig) tagMelden(s.tag.fertig ? 'fertig' : 'arbeitet'); }
}

// Sicherheitsnetz: Das Handy fragt regelmäßig selbst nach dem aktuellen Stand (im Rea-Team alle 5 s, sonst alle 15 s).
// Hat der Server einmal vergessen, ein Handy zu benachrichtigen, hängt es so höchstens ein paar Sekunden.
let netzTimer = null, netzLetztes = 0;
function sicherheitsnetz() {
  if (netzTimer) return;
  netzTimer = setInterval(() => {
    if (!s.verb || document.visibilityState !== 'visible') return;
    const abstand = s.modul === 'rt' ? 5000 : 15000;
    if (Date.now() - netzLetztes < abstand - 200) return;
    netzLetztes = Date.now();
    s.verb.neu();
  }, 1000);
}

function verbinden() {
  sicherheitsnetz();
  if (s.verb) s.verb.stopp();
  s.verb = T.verbinden({
    raum: s.raum, geraeteId: s.geraeteId,
    onStand: (st) => {
      const k = JSON.stringify(Object.assign({}, st, { jetzt: 0 }));
      s.stand = st;
      if (!st.ich) autoAnmelden();
      if (k !== s.letzterStand) { s.letzterStand = k; zeigen(false); }
    },
    onStatus: (v) => { s.verbunden = v; leisteZeigen(); },
    onFehler: (g) => {
      if (g === 'entfernt') { anmeldung('Sie wurden von der Lehrkraft entfernt.'); return; }
      // Klassenraum war abgelaufen: Er entsteht beim nächsten Verbinden neu – still neu verbinden und anmelden
      if (s.verb) { s.verb.stopp(); s.verb = null; }
      setTimeout(() => { if (!s.verb && s.name) verbinden(); }, 1500);
    },
  });
}

function leisteZeigen() {
  leiste.hidden = false;
  leiste.innerHTML = '';
  leiste.appendChild(el('span', { class: 'wer', text: s.name + (klasseName(s.raum) ? ' · ' + klasseName(s.raum) : '') }));
  if (!T.test) leiste.appendChild(el('button', { class: 'nichtich', text: 'Nicht Sie?', onclick: () => { anmeldung('Bitte Klasse und Vornamen eingeben.'); } }));
  const rt = s.stand && s.stand.rt;
  if (rt && rt.gruppe) leiste.appendChild(el('span', { class: 'chip', style: 'background:' + rt.gruppe.farbe, text: (rt.gruppe.emoji || '') + ' ' + (rt.gruppe.name || 'Gruppe ' + rt.gruppe.id) }));
  leiste.appendChild(el('span', { class: 'punkt ' + (s.verbunden ? 'an' : 'aus'), title: s.verbunden ? 'verbunden' : 'Verbindung unterbrochen' }));
}

/* ---------- Welches Modul? ---------- */
function zeigen(neu) {
  leisteZeigen();
  const st = s.stand || {};
  let modul = st.phase || 'start';
  if (TEIL === 'takt' && (modul === 'start' || modul === 'tag')) modul = 'taktwarten';   // alle starten gemeinsam
  else if (modul === 'start' && TEIL) modul = TEIL;   // QR-Code vom AB: Übung startet sofort
  if (TEIL === 'o2') modul = 'o2';
  if (modul === 'takt1' || modul === 'takt2') modul = 'takt' + (modul === 'takt1' ? 1 : 2);
  if (modul === 'rtergebnis') modul = 'rt';
  const wechsel = modul !== s.modul;
  s.modul = modul;
  clearInterval(uhrTimer);
  // Module mit eigenem Ablauf nur bei Wechsel neu aufbauen (sonst springt die Seite)
  if (modul === 'tag') { if (wechsel || neu) tagZeigen(); return; }
  if (modul === 'takt1' || modul === 'takt2') { if (wechsel || neu) taktZeigen(modul === 'takt1' ? 1 : 2); return; }
  if (modul === 'o2') { if (wechsel || neu) o2Zeigen({ app, el, melden, lesezeit, mischen, schluessel: SPEICHER + '-o2' }); return; }
  if (modul !== 'rt') { padStopp(); miniStopp(); }
  if (modul === 'rt') { rtZeigen(); return; }
  app.innerHTML = '';
  if (modul === 'taktergebnis') { taktErgebnisZeigen(); return; }
  if (modul === 'taktwarten') {
    app.appendChild(el('section', { class: 'karte mitte' }, [
      el('div', { class: 'gross-emoji', text: '🫀' }), el('h2', { text: 'Takt-Trainer' }),
      el('p', { text: 'Sie sind angemeldet. Bitte warten Sie: Die Lehrkraft startet den Takt-Trainer am Beamer. Alle beginnen gemeinsam, weil der Takt vom Beamer kommt.' }),
      el('p', { class: 'klein', text: 'Die Übung erscheint dann von selbst.' }),
    ]));
    return;
  }
  if (modul === 'jacke') {
    app.appendChild(el('section', { class: 'karte mitte' }, [el('div', { class: 'gross-emoji', text: '🧥' }), el('h2', { text: 'Übung mit der Jacke' }), el('p', { text: 'Legen Sie das Handy weg und schauen Sie zum Beamer. Stellen Sie sich an den Tisch und legen Sie Ihre zusammengerollte Jacke vor sich.' })]));
    return;
  }
  app.appendChild(el('section', { class: 'karte mitte' }, [
    el('div', { class: 'gross-emoji', text: '👋' }), el('h2', { text: 'Willkommen, ' + s.name + '!' }),
    el('p', { text: 'Sie sind angemeldet. Gleich geht es los – schauen Sie zum Beamer.' }),
  ]));
}

/* ==================== Christins Tag ==================== */
// 10 Karten der Reihe nach; vor der ersten 12-Uhr-Karte eine Merkkarte (wie der Merkkasten auf dem AB).
// Keine Strafen: Antwortknöpfe sind nur kurz grau (Lesezeit). Falsch beantwortete Karten kommen am Ende noch einmal,
// bis alle stimmen. Fehler meldet nur der erste Durchgang (für die Beamer-Anzeige „x von y SuS“).
const INFO_VOR = TAG.karten.findIndex((k) => k.zeit === '12 Uhr');
function tagNeu() { return { v: 2, reihe: TAG.karten.map((_, i) => i), pos: 0, durchgang: 1, falsch: [], infoGesehen: false, stufe: 'rf', fertig: false, reihen: {}, wahlRF: null, wahlGrund: null, fehlerNeu: [] }; }
function tagStand() {   // alten Stand (Version mit Herzen) übernehmen
  const alt = s.tag;
  if (!alt || alt.v === 2) return;
  const t = tagNeu();
  t.reihen = alt.reihen || {};
  if (alt.fertig) t.fertig = true;
  else { t.pos = Math.max(0, Math.min(TAG.karten.length - 1, Number(alt.i) || 0)); t.infoGesehen = t.pos > INFO_VOR; }
  s.tag = t; speichern();
}

function tagMelden(status) {
  const t = s.tag;
  const f = t.fehlerNeu.splice(0);
  const erst = t.durchgang === 1 && !t.fertig;
  melden({ teil: 'tag', karte: erst ? t.pos : 10, wdh: erst || t.fertig ? 0 : t.reihe.length - t.pos, status, fehler: f });
}

// Knöpfe kurz grau mit Ladebalken – keine Warnung, keine Pause
function sperren(knoepfe, ms) {
  const balken = el('div', { class: 'lesebalken' }, [el('span', { style: 'animation-duration:' + ms + 'ms' })]);
  for (const k of knoepfe) { k.disabled = true; k.classList.add('gesperrt'); }
  setTimeout(() => { for (const k of knoepfe) { k.disabled = false; k.classList.remove('gesperrt'); } balken.classList.add('fertig'); }, ms);
  return balken;
}

function merkListe() {
  return el('div', { class: 'merkschritte' }, TAG.info12.schritte.map(([kopf, text]) => el('p', {}, [el('b', { text: kopf + ': ' }), document.createTextNode(text)])));
}

function tagInfo() {
  const t = s.tag;
  const weiter = el('button', { class: 'gross', text: 'Verstanden – weiter', onclick: () => { t.infoGesehen = true; speichern(); tagZeigen(); window.scrollTo(0, 0); } });
  app.appendChild(el('h1', { text: TAG.titel, style: 'font-size:22px;margin:8px 0 0' }));
  app.appendChild(el('section', { class: 'karte' }, [
    el('div', { class: 'fortschritt' }, [el('span', { text: 'Wichtig vor Karte ' + (INFO_VOR + 1) })]),
    el('h2', { text: '📋 ' + TAG.info12.titel }),
    el('p', { style: 'font-size:17px', text: TAG.info12.einleitung }),
    merkListe(),
    sperren([weiter], TAG.sperreInfo),
    weiter,
  ]));
}

function tagZeigen() {
  if (!s.tag) { s.tag = tagNeu(); speichern(); tagMelden('arbeitet'); }
  tagStand();
  const t = s.tag;
  app.innerHTML = '';
  if (t.fertig) return tagFertig();
  if (t.durchgang === 1 && t.pos === INFO_VOR && !t.infoGesehen) return tagInfo();
  const ki = t.reihe[t.pos];
  const karte = TAG.karten[ki];
  if (!t.reihen[karte.id]) { t.reihen[karte.id] = mischen([0, 1, 2]); speichern(); }
  const links = t.durchgang === 1 ? 'Karte ' + (t.pos + 1) + ' von ' + TAG.karten.length : '🔁 Noch einmal: ' + (t.pos + 1) + ' von ' + t.reihe.length;
  const kopf = el('div', { class: 'fortschritt' }, [el('span', { text: links })]);
  const box = el('section', { class: 'karte' }, [kopf]);
  if (t.durchgang > 1 && t.stufe === 'rf') box.appendChild(el('p', { class: 'wdh-hinweis', text: 'Diese Karte war noch nicht ganz richtig. Lesen Sie in Ruhe und versuchen Sie es noch einmal.' }));
  box.appendChild(el('img', { class: 'bildkarte', src: karte.bild, alt: '' }));
  box.appendChild(el('span', { class: 'zeitchip', text: karte.zeit }));
  box.appendChild(el('p', { style: 'font-size:18px;margin:6px 0 0', text: karte.text }));
  if (karte.zeit === '12 Uhr') box.appendChild(el('details', { class: 'merk' }, [el('summary', { text: '📋 Merkkarte: Prüfen – Rufen – Drücken' }), merkListe()]));
  app.appendChild(el('h1', { text: TAG.titel, style: 'font-size:22px;margin:8px 0 0' }));
  app.appendChild(box);

  if (t.stufe === 'rf') {
    box.appendChild(el('h2', { class: 'frage', style: 'margin-top:12px', text: karte.frage || TAG.frageRichtigFalsch }));
    const wahl = (w) => {
      t.wahlRF = w;
      if (w !== karte.loesung) { if (t.durchgang === 1) t.fehlerNeu.push(karte.id + 'a'); vibrieren(200); }
      t.stufe = 'grund'; speichern(); tagMelden('arbeitet'); tagZeigen();
    };
    const kr = el('button', { class: 'k-richtig', text: '✔ Richtig', onclick: () => wahl('R') });
    const kf = el('button', { class: 'k-falsch', text: '✘ Falsch', onclick: () => wahl('F') });
    box.appendChild(sperren([kr, kf], TAG.sperreRF));
    box.appendChild(el('div', { class: 'zweiknopf' }, [kr, kf]));
    return;
  }
  // Rückmeldung zu Richtig/Falsch
  const rfGut = t.wahlRF === karte.loesung;
  const wer = karte.frage ? 'Die Pflegefachkraft hat' : 'Christin hat';
  box.appendChild(el('div', { class: 'rueck ' + (rfGut ? 'gut' : 'schlecht') }, [
    el('b', { text: rfGut ? 'Stimmt!' : 'Leider nein.' }),
    document.createTextNode(wer + ' hier ' + (karte.loesung === 'R' ? 'richtig' : 'falsch') + ' gehandelt.'),
  ]));
  const frage = karte.loesung === 'R' ? TAG.frageGrundR : TAG.frageGrundF;
  box.appendChild(el('h2', { class: 'frage', text: frage }));
  const reihe = t.reihen[karte.id];
  if (t.stufe === 'grund') {
    const knoepfe = reihe.map((x) => el('button', { class: 'antwort', text: karte.gruende[x], onclick: () => {
      t.wahlGrund = x;
      if (x !== 0) { if (t.durchgang === 1) t.fehlerNeu.push(karte.id + 'b'); vibrieren(200); }
      t.stufe = 'erklaert'; speichern(); tagMelden('arbeitet'); tagZeigen();
    } }));
    box.appendChild(sperren(knoepfe, TAG.sperreGrund));
    for (const k of knoepfe) box.appendChild(k);
    return;
  }
  // erklärt: richtigen Grund zeigen, „Weiter“ nach kurzer Lesezeit
  for (const x of reihe) {
    const cls = x === 0 ? 'antwort grund-richtig' : (x === t.wahlGrund ? 'antwort grund-falsch' : 'antwort');
    box.appendChild(el('button', { class: cls, disabled: true, text: (x === 0 ? '✔ ' : x === t.wahlGrund ? '✘ ' : '') + karte.gruende[x] }));
  }
  const allesRichtig = rfGut && t.wahlGrund === 0;
  const letzte = t.pos + 1 >= t.reihe.length;
  const nochFalsch = t.falsch.length > 0 || !allesRichtig;
  if (!allesRichtig) box.appendChild(el('p', { class: 'klein', text: '🔁 Diese Karte kommt am Ende noch einmal.' }));
  const weiter = el('button', { class: 'gross', text: letzte && !nochFalsch ? 'Fertig' : 'Weiter', onclick: () => {
    if (!allesRichtig && !t.falsch.includes(ki)) t.falsch.push(ki);
    t.pos++; t.stufe = 'rf'; t.wahlRF = null; t.wahlGrund = null;
    if (t.pos >= t.reihe.length) {
      if (t.falsch.length) {
        t.reihe = t.falsch.slice().sort((a, c) => a - c);
        for (const i of t.reihe) delete t.reihen[TAG.karten[i].id];   // Gründe neu mischen
        t.falsch = []; t.pos = 0; t.durchgang++;
      } else t.fertig = true;
    }
    speichern(); tagMelden(t.fertig ? 'fertig' : 'arbeitet');
    tagZeigen(); window.scrollTo(0, 0);
  } });
  box.appendChild(sperren([weiter], allesRichtig ? 1200 : Math.min(4000, lesezeit(karte.gruende[0]))));
  box.appendChild(weiter);
}

function tagFertig() {
  app.appendChild(el('section', { class: 'karte' }, [
    el('div', { class: 'gross-emoji', style: 'text-align:center', text: '🎉' }),
    el('h2', { text: 'Geschafft!' }),
    el('p', { html: '<b>Christins Fehler um 12 Uhr:</b>' }),
    el('ol', { class: 'stichworte' }, TAG.fehlerStichworte.map((f) => el('li', { text: f }))),
    el('p', { class: 'rueck gut', text: TAG.abschluss }),
    el('p', { class: 'klein', text: 'Danach geht es am Beamer weiter.' }),
  ]));
}

/* ==================== Takt-Trainer ==================== */
// Punkte (0–100): Tempo bis 60 – Anteil der einzelnen Abstände im Ziel 100–120/min (ohne Glättung);
// Gleichmäßigkeit bis 40 – Streuung der Abstände (≤ 4 % volle Punkte, ab 14 % keine); je Beatmungspause > 10 s −15.
function taktAuswerten(r) {
  const iv = [];
  for (const z of r.d) for (let i = 1; i < z.length; i++) iv.push(z[i] - z[i - 1]);
  const lange = r.pausen.filter((p) => p > TAKT.maxPauseMs).length;
  if (!iv.length) return { score: 0, freq: 0, langePausen: lange, imZiel: 0, tempoP: 0, gleichP: 0 };
  const mittel = iv.reduce((a, c) => a + c, 0) / iv.length;
  const imZiel = iv.filter((d) => { const f = 60000 / d; return f >= TAKT.minFrequenz && f <= TAKT.maxFrequenz; }).length / iv.length;
  const sd = Math.sqrt(iv.reduce((a, c) => a + (c - mittel) ** 2, 0) / iv.length);
  const cv = sd / mittel;
  const gleich = Math.max(0, Math.min(1, (TAKT.streuungNull - cv) / (TAKT.streuungNull - TAKT.streuungVoll)));
  const tempoP = Math.round(TAKT.tempoPunkte * imZiel), gleichP = Math.round(TAKT.gleichPunkte * gleich);
  const score = Math.max(0, tempoP + gleichP - 15 * lange);
  return { score, freq: Math.round(60000 / mittel), langePausen: lange, imZiel: Math.round(100 * imZiel), tempoP, gleichP };
}
function medaille(score) { const m = TAKT.medaillen.find((x) => score >= x.ab); return m ? m.zeichen : '💪'; }

function taktZeigen(runde) {
  const R = s.takt['r' + runde] || (s.takt['r' + runde] = { status: 'bereit', d: [[]], pausen: [], beatmen: 0, letzte: 0, ergebnis: null, besteScore: null });
  const info = runde === 1 ? TAKT.runde1 : TAKT.runde2;
  app.innerHTML = '';
  const sek = el('section', { class: 'karte' });
  app.appendChild(sek);
  sek.appendChild(el('h2', { text: '🫀 ' + info.titel }));
  if (R.status === 'fertig' && R.ergebnis) {
    const e = R.ergebnis;
    sek.appendChild(el('div', { class: 'ergebnis' }, [
      el('div', { class: 'medaille', text: medaille(e.score) }),
      el('p', { html: '<b>' + e.score + ' von 100 Punkten</b>' }),
      el('p', { text: 'Ihr Tempo: ' + e.freq + ' pro Minute (Ziel: 100–120)' }),
      el('p', { text: e.imZiel + ' % Ihrer Drücke waren im richtigen Tempo.' }),
      e.tempoP !== undefined ? el('div', { class: 'teilpunkte' }, [
        el('span', { text: '⏱️ Tempo: ' + e.tempoP + ' / ' + TAKT.tempoPunkte }),
        el('span', { text: '〰️ Gleichmäßig: ' + e.gleichP + ' / ' + TAKT.gleichPunkte }),
      ]) : null,
      e.langePausen ? el('p', { class: 'warnung', text: 'Zu lange Pause beim Beatmen (mehr als 10 Sekunden): ' + e.langePausen + '×' }) : null,
      el('p', { class: 'klein', text: e.freq > TAKT.maxFrequenz ? 'Tipp: Etwas langsamer!' : e.freq < TAKT.minFrequenz ? 'Tipp: Etwas schneller!'
        : e.gleichP !== undefined && e.gleichP < TAKT.gleichPunkte * 0.7 ? 'Tipp: Gleichmäßiger drücken – zählen Sie leise mit!' : 'Super Tempo!' }),
      R.d && R.d.length ? tempoKurve(R.d) : null,
    ]));
    sek.appendChild(el('button', { class: 'zweit', text: 'Noch einmal versuchen', onclick: () => { s.takt['r' + runde] = null; speichern(); taktZeigen(runde); } }));
    sek.appendChild(el('p', { class: 'klein', text: 'Gezählt wird Ihr bester Versuch.' }));
    return;
  }
  sek.appendChild(el('p', { text: info.text }));
  sek.appendChild(el('p', { class: 'klein', text: TAKT.anleitung }));
  const zaehler = el('div', { class: 'zaehler' });
  const hinweis = el('div', { class: 'takt-hinweis' });
  const freq = el('div', { class: 'freq grau' });
  const knopf = el('button', { class: 'taktknopf' });
  sek.appendChild(zaehler); sek.appendChild(knopf); sek.appendChild(hinweis); sek.appendChild(freq);
  let letzteMeldung = 0, halt = null, ausatmenBis = 0, fuell = null;
  const imBeatmen = () => R.d[R.d.length - 1].length >= TAKT.druecken;
  function anzeigen() {
    const z = R.d[R.d.length - 1];
    const zyk = R.d.length;
    if (imBeatmen()) {
      knopf.className = 'taktknopf beatmen';
      knopf.innerHTML = '<div class="fuell"></div><span class="tk-zahl">🫁</span><span class="tk-text">Beatmen ' + (R.beatmen + 1) + ' / ' + TAKT.beatmen + '</span><small>gedrückt halten</small>';
      fuell = knopf.querySelector('.fuell');
      zaehler.textContent = 'Durchgang ' + zyk + ' von ' + TAKT.zyklen + ' · Beatmen ' + R.beatmen + ' / ' + TAKT.beatmen;
      if (!halt) hinweis.textContent = 'Halten Sie den Knopf gedrückt, bis die Leiste voll ist.';
    } else {
      knopf.className = 'taktknopf';
      knopf.innerHTML = z.length ? '<span class="tk-zahl">' + z.length + '</span><small>Drücken</small>' : '<span class="tk-text">Drücken</span>';
      fuell = null;
      zaehler.textContent = 'Durchgang ' + zyk + ' von ' + TAKT.zyklen + ' · Drücken ' + z.length + ' / ' + TAKT.druecken;
      hinweis.textContent = z.length >= TAKT.bald ? '🫁 Gleich beatmen!' : '';
      hinweis.className = 'takt-hinweis' + (z.length >= TAKT.bald ? ' bald' : '');
    }
    let f = 0;
    if (z.length >= 4) f = 60000 * 3 / (z[z.length - 1] - z[z.length - 4]);
    if (runde === 2) { freq.className = 'freq grau'; freq.innerHTML = '<small>Ohne Hilfe: Ihr Tempo sehen Sie am Ende.</small>'; }
    else if (f) {
      freq.className = 'freq ' + (f >= TAKT.minFrequenz && f <= TAKT.maxFrequenz ? 'gruen' : 'orange');
      freq.innerHTML = Math.round(f) + '<small>pro Minute ' + (f > TAKT.maxFrequenz ? '– langsamer!' : f < TAKT.minFrequenz ? '– schneller!' : '– gut!') + '</small>';
    } else { freq.className = 'freq grau'; freq.innerHTML = '–<small>pro Minute</small>'; }
    const jetztMs = Date.now();
    if (f && jetztMs - letzteMeldung > 1500) { letzteMeldung = jetztMs; melden({ teil: 'takt', runde, live: { freq: Math.round(f), n: z.length + (zyk - 1) * TAKT.druecken } }); }
  }
  function zyklusFertig() {
    const z = R.d[R.d.length - 1];
    R.beatmen = 0; R.letzte = z[z.length - 1];
    if (R.d.length >= TAKT.zyklen) {
      // fertig: die Pause nach dem letzten Beatmen zählt nicht
      R.status = 'fertig';
      R.ergebnis = taktAuswerten(R);
      melden({ teil: 'takt', runde, ergebnis: R.ergebnis });
      speichern();
      taktZeigen(runde);
      return;
    }
    R.d.push([]);
    speichern();
    anzeigen();
  }
  function fuellen() {
    if (!halt || !fuell) return;
    const p = Math.min(1, (performance.now() - halt.start) / TAKT.haltenMs);
    fuell.style.transition = 'none';
    fuell.style.height = (p * 100) + '%';
    if (p >= 1) { halt.voll = true; vibrieren(30); hinweis.textContent = '✔ Der Brustkorb hebt sich. Jetzt loslassen.'; hinweis.className = 'takt-hinweis gut'; return; }
    requestAnimationFrame(fuellen);
  }
  function runter(ev) {
    ev.preventDefault();
    if (R.status === 'fertig') return;
    R.status = 'laeuft';
    if (imBeatmen()) {
      if (halt || performance.now() < ausatmenBis) return;
      try { knopf.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      halt = { start: performance.now(), voll: false };
      hinweis.textContent = 'Halten … einatmen lassen'; hinweis.className = 'takt-hinweis';
      fuellen();
      return;
    }
    const t = performance.now();
    knopf.classList.add('gedrueckt'); setTimeout(() => knopf.classList.remove('gedrueckt'), 80);
    vibrieren(15);
    const z = R.d[R.d.length - 1];
    if (z.length === 0 && R.d.length > 1 && R.letzte) R.pausen.push(t - R.letzte);   // Pause fürs Beatmen
    z.push(t);
    anzeigen();
  }
  function hoch() {
    if (!halt) return;
    const h = halt; halt = null;
    if (!h.voll) {
      if (fuell) { fuell.style.transition = 'height .2s'; fuell.style.height = '0%'; }
      hinweis.textContent = 'Zu kurz! Halten Sie, bis die Leiste ganz voll ist.'; hinweis.className = 'takt-hinweis schlecht';
      vibrieren([60, 40, 60]);
      return;
    }
    R.beatmen++;
    ausatmenBis = performance.now() + TAKT.ausatmenMs;
    if (fuell) { fuell.style.transition = 'height ' + TAKT.ausatmenMs + 'ms linear'; fuell.style.height = '0%'; }
    hinweis.textContent = 'Ausatmen lassen …'; hinweis.className = 'takt-hinweis';
    setTimeout(() => { if (R.beatmen >= TAKT.beatmen) zyklusFertig(); else anzeigen(); }, TAKT.ausatmenMs);
  }
  knopf.addEventListener('pointerdown', runter);
  knopf.addEventListener('pointerup', hoch);
  knopf.addEventListener('pointercancel', hoch);
  knopf.addEventListener('contextmenu', (ev) => ev.preventDefault());
  anzeigen();
}

// Tempo-Kurve fürs Ergebnis: geglättetes Tempo je Druck, grünes Band = Zielbereich, gestrichelt = Beatmen
function tempoKurve(d) {
  const W = 320, H = 160, L = 34, yMin = 60, yMax = 160;
  const reihen = []; const trenner = []; let x = 0;
  d.forEach((z, zi) => {
    if (zi > 0) { trenner.push(x + 1.5); x += 3; }
    const r = [];
    for (let i = 3; i < z.length; i++) r.push([x + i, 60000 * 3 / (z[i] - z[i - 3])]);
    reihen.push(r); x += z.length;
  });
  if (!reihen.some((r) => r.length > 1)) return null;
  const sx = (v) => (L + (W - L - 6) * v / x).toFixed(1);
  const sy = (f) => (8 + (H - 28) * (1 - (Math.max(yMin, Math.min(yMax, f)) - yMin) / (yMax - yMin))).toFixed(1);
  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="tempokurve" role="img" aria-label="Tempo-Kurve">';
  svg += '<rect x="' + L + '" y="' + sy(TAKT.maxFrequenz) + '" width="' + (W - L - 6) + '" height="' + (sy(TAKT.minFrequenz) - sy(TAKT.maxFrequenz)).toFixed(1) + '" fill="#D9F2DD"/>';
  for (const f of [TAKT.minFrequenz, TAKT.maxFrequenz]) svg += '<text x="' + (L - 4) + '" y="' + (Number(sy(f)) + 4) + '" text-anchor="end" font-size="11" fill="#1E7B34">' + f + '</text>';
  svg += '<text x="' + (L - 4) + '" y="' + (Number(sy(yMax)) + 8) + '" text-anchor="end" font-size="10" fill="#7A8792">' + yMax + '</text>';
  svg += '<text x="' + (L - 4) + '" y="' + sy(yMin) + '" text-anchor="end" font-size="10" fill="#7A8792">' + yMin + '</text>';
  for (const t of trenner) svg += '<line x1="' + sx(t) + '" x2="' + sx(t) + '" y1="6" y2="' + (H - 20) + '" stroke="#2E75B6" stroke-dasharray="4 3"/><text x="' + sx(t) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#2E75B6">Beatmen</text>';
  for (const r of reihen) if (r.length > 1) svg += '<polyline fill="none" stroke="#C0392B" stroke-width="2.5" stroke-linejoin="round" points="' + r.map(([v, f]) => sx(v) + ',' + sy(f)).join(' ') + '"/>';
  svg += '</svg>';
  return el('div', { class: 'kurvenbox' }, [
    el('div', { html: svg }),
    el('p', { class: 'klein', text: 'Rote Linie = Ihr Tempo. Grünes Band = richtig (100–120 pro Minute).' }),
  ]);
}

function taktErgebnisZeigen() {
  const r1 = s.takt.r1 && s.takt.r1.ergebnis, r2 = s.takt.r2 && s.takt.r2.ergebnis;
  app.appendChild(el('section', { class: 'karte mitte' }, [
    el('h2', { text: 'Ihre Ergebnisse' }),
    el('p', { text: 'Runde 1 (mit Takt): ' + (r1 ? medaille(r1.score) + ' ' + r1.score + ' Punkte, ' + r1.freq + ' pro Minute' : '–') }),
    el('p', { text: 'Runde 2 (ohne Takt): ' + (r2 ? medaille(r2.score) + ' ' + r2.score + ' Punkte, ' + r2.freq + ' pro Minute' : '–') }),
    el('p', { class: 'klein', text: 'Schauen Sie zum Beamer.' }),
  ]));
}

/* ==================== Rea-Team ==================== */
let rtFeedback = null;     // { art: 'gut'|'schlecht'|…, bis, plus, tempo }
function rtSpielen(daten) {
  return T.senden('/spiel', Object.assign({ raum: s.raum, geraeteId: s.geraeteId }, daten)).then((x) => {
    const d = x.d || {};
    if (d.ergebnis === 'falsch') { rtFeedback = { art: 'schlecht', bis: Date.now() + 1800, plus: d.plus }; vibrieren([80, 60, 80]); }
    else if (d.ergebnis === 'richtig') { rtFeedback = { art: 'gut', bis: Date.now() + 1400, plus: d.plus, tempo: d.tempo }; vibrieren(30); }
    else if (d.ergebnis === 'gesperrt') { rtFeedback = { art: 'gesperrt', bis: Date.now() + 2500 }; }
    else if (d.ergebnis === 'laeuft') { rtFeedback = { art: 'laeuft', bis: Date.now() + 2500, warte: d.art, wer: typeof d.wer === 'string' ? d.wer : '' }; }
    else if (d.ergebnis === 'warten' || d.ergebnis === 'nochnicht') { rtFeedback = { art: 'warten', bis: Date.now() + 2500 }; }
    else if (d.ergebnis === 'start') { vibrieren(30); }
    rtZeigen();
  }).catch(() => {});
}
function plusText(p) { return p > 0 ? '+' + p : p < 0 ? '−' + Math.abs(p) : ''; }
function feedbackText(f) {
  if (f.art === 'gut') return '✔ Richtig! ' + plusText(f.plus || 0) + ' Punkte' + (f.tempo >= 25 ? ' ⚡ sehr schnell!' : f.tempo > 0 ? ' ⚡ schnell!' : '');
  if (f.art === 'gesperrt') return 'Erst die Anweisung abwarten und „Verstanden“ tippen.';
  if (f.art === 'warten') return 'Warten Sie, bis die Teamleitung laut „Ich leite!“ sagt.';
  if (f.art === 'laeuft') {
    const wer = f.wer || 'Jemand';
    if (f.warte === 'notruf') return 'Warten Sie: ' + wer + ' telefoniert gerade mit der Leitstelle.';
    if (f.warte === 'takt') return 'Warten Sie: ' + wer + ' drückt gerade 10-mal im Takt.';
    return 'Warten Sie: ' + wer + ' schließt gerade den AED an.';
  }
  return '✘ Das war nicht richtig: ' + plusText(f.plus || -20) + ' Punkte.';
}

// „So geht’s“: Die Schleife, nach der jede Runde funktioniert
function schleifeKarte(leitung) {
  const schritte = leitung
    ? [['🧭', 'Laut „Ich leite!“ sagen und tippen.'], ['📣', '„Sagen Sie jetzt laut an“: Aufgabe laut ansagen.'], ['👂', 'Warten, bis jemand laut „Verstanden!“ sagt.'], ['👆', '„Machen Sie das jetzt selbst“: eigenen Knopf tippen.'], ['🔁', 'Dann kommt die nächste Aufgabe.']]
    : [['👂', 'Zuhören: Was sagt die Teamleitung?'], ['🔍', 'Passt die Aufgabe zu einem Knopf auf Ihrem Handy?'], ['👍', 'Ja? Laut „Verstanden!“ sagen und „Verstanden“ tippen.'], ['👆', 'Ihren Knopf tippen und die Aufgabe machen.'], ['🔁', 'Wieder zuhören. Passt nichts? Dann nichts tippen!']];
  return el('div', { class: 'schleife' }, [
    el('div', { class: 'schleife-titel', text: leitung ? 'So geht’s für die Teamleitung' : 'So geht’s' }),
    el('ol', {}, schritte.map(([e, t]) => el('li', {}, [el('span', { class: 's-emoji', text: e }), el('span', { text: t })]))),
  ]);
}

// Hinweis für die Teamleitung zu Beginn jeder Runde
function leitungHinweis() {
  return el('div', { class: 'tipp leitung-hinweis' }, [
    el('div', { style: 'font-weight:700', text: '💡 Denken Sie daran:' }),
    el('div', { text: 'Sie geben nicht nur Aufgaben weiter. Sie gehören selbst zum Rettungsteam: Manche Aufgaben machen Sie selbst. Ihr Handy zeigt Ihnen jedes Mal, ob Sie ansagen oder selbst machen.' }),
  ]);
}

/* ---------- Herzdruckmassage: Wer drückt, tippt im Takt (100–120 pro Minute) und zählt laut mit ---------- */
let pad = null;
function padStopp() {
  if (!pad) return;
  clearInterval(pad.timer); clearInterval(pad.berichtTimer);
  padBericht();
  pad = null;
}
function padBericht() {
  const P = pad;
  if (!P || (!P.nSeit && !P.pauseMs && !P.beruehrt && Date.now() - P.letzterBericht < 2500)) return;
  const d = { typ: 'drueck', n: P.nSeit, imZiel: P.imZielSeit, pauseMs: Math.round(P.pauseMs), beruehrt: P.beruehrt, weiter: P.weiter ? 1 : 0, freq: P.freq };
  P.nSeit = 0; P.imZielSeit = 0; P.pauseMs = 0; P.beruehrt = 0; P.weiter = false; P.letzterBericht = Date.now();
  T.senden('/spiel', Object.assign({ raum: s.raum, geraeteId: s.geraeteId }, d)).then((x) => {
    const e = x && x.d;
    if (e && e.weiter) { rtFeedback = { art: 'gut', bis: Date.now() + 1400, plus: e.plus, tempo: e.tempo }; if (s.modul === 'rt') rtZeigen(); }
  }).catch(() => {});
}
function padHolen(r) {
  if (pad && pad.nr === r.nr) { padStand(r.hdm); return pad.el; }
  padStopp();
  const P = { nr: r.nr, zaehler: 0, intervalle: [], letzterTipp: 0, aktivSeit: Date.now(), letzterTick: Date.now(), pauseMs: 0, beruehrt: 0, beruehrtUm: 0,
    nSeit: 0, imZielSeit: 0, freq: 0, letzterBericht: Date.now(), stand: {}, neu: true };
  pad = P;
  P.titel = el('div', { class: 'padtitel' });
  P.zahl = el('span', { class: 'padzahl', text: '1' });
  P.sub = el('span', { class: 'padsub', text: 'Tippen Sie im Takt!' });
  P.knopf = el('button', { class: 'pad' }, [P.zahl, P.sub]);
  P.info = el('div', { class: 'padinfo' });
  P.el = el('div', { class: 'padbox' }, [P.titel, P.knopf, P.info]);
  P.knopf.addEventListener('pointerdown', (e) => { e.preventDefault(); padTipp(); });
  P.knopf.addEventListener('contextmenu', (e) => e.preventDefault());
  P.timer = setInterval(padTick, 250);
  P.berichtTimer = setInterval(padBericht, 3000);
  padStand(r.hdm);
  return P.el;
}
function padPause(P) { return !!(P.stand.pauseBis && jetzt() < P.stand.pauseBis); }
function padStand(h) {
  const P = pad;
  const alt = P.stand;
  P.stand = h || {};
  // Nach „Hände weg“ oder nach dem Beatmen: neu beginnen, kurze Schonfrist
  if ((alt.haendeWeg && !P.stand.haendeWeg) || (P.stand.pauseBis && P.stand.pauseBis !== alt.pauseBis)) { P.aktivSeit = Date.now(); P.intervalle = []; P.letzterTipp = 0; }
  padZeichnen();
}
function padZeichnen() {
  const P = pad;
  if (!P) return;
  const bereit = !!(P.stand.haendeWeg && P.stand.weiterErlaubt);
  const rot = !!P.stand.haendeWeg && !bereit, blau = !rot && !bereit && padPause(P);
  P.el.className = 'padbox' + (bereit ? ' bereit' : rot ? ' rot' : blau ? ' blau' : '');
  if (bereit) {
    P.titel.textContent = '⚡ Der AED ist fertig: Gleich geht es weiter!';
    P.zahl.textContent = '▶'; P.sub.textContent = 'Weiterdrücken';
    P.info.textContent = 'Sagt die Teamleitung „Sofort weiterdrücken!“? Dann tippen Sie hier.';
    P.info.className = 'padinfo';
    return;
  }
  if (rot) {
    P.titel.textContent = '✋ Hände weg! Der AED analysiert.';
    P.zahl.textContent = '✋'; P.sub.textContent = 'Nicht berühren!';
    P.info.textContent = 'Erst wieder drücken, wenn die Teamleitung es ansagt.';
    return;
  }
  if (blau) {
    P.titel.textContent = '🫁 Kurze Pause: Die Teamleitung beatmet 2-mal.';
    P.zahl.textContent = '🫁'; P.sub.textContent = 'Gleich weiter!';
    P.info.textContent = 'Danach sofort weiterdrücken: 1, 2, 3 …';
    return;
  }
  P.titel.textContent = '🫀 Sie drücken! Tippen Sie im Takt und zählen Sie laut mit.';
  P.zahl.textContent = String(P.zaehler || '–'); P.sub.textContent = P.zaehler ? 'von 30' : 'Los!';
  const ohne = Date.now() - Math.max(P.letzterTipp, P.aktivSeit);
  if (ohne > 1500) { P.info.textContent = '⚠️ Weiterdrücken! Pausen kosten Punkte.'; P.info.className = 'padinfo warn'; return; }
  if (P.intervalle.length < 2) { P.info.textContent = 'Ziel: 100–120 pro Minute'; P.info.className = 'padinfo'; return; }
  const f = P.freq;
  P.info.textContent = f + ' pro Minute · ' + (f < 98 ? 'zu langsam – schneller!' : f > 122 ? 'zu schnell – langsamer!' : 'gut ✔');
  P.info.className = 'padinfo ' + (f >= 98 && f <= 122 ? 'gut' : 'warn');
}
function padTipp() {
  const P = pad;
  if (!P) return;
  const t = Date.now();
  if (P.stand.haendeWeg && P.stand.weiterErlaubt) {
    // AED fertig, „Sofort weiterdrücken“ ist dran: Tippen = weiterdrücken
    P.weiter = true;
    P.stand = Object.assign({}, P.stand, { haendeWeg: false, weiterErlaubt: false, pauseBis: 0 });
    P.aktivSeit = t; P.intervalle = []; P.letzterTipp = 0;
    padBericht();
  } else if (P.stand.haendeWeg) {
    if (t - P.beruehrtUm > 2000) { P.beruehrt++; P.beruehrtUm = t; vibrieren([120, 60, 120]); P.el.classList.add('blitz-schlecht'); setTimeout(() => P.el.classList.remove('blitz-schlecht'), 600); padBericht(); }
    return;
  }
  if (padPause(P)) return;
  if (P.letzterTipp) {
    const d = t - P.letzterTipp;
    if (d < 1500) { P.intervalle.push(d); if (P.intervalle.length > 4) P.intervalle.shift(); } else P.intervalle = [];
  }
  P.letzterTipp = t;
  P.zaehler = (P.zaehler % 30) + 1;
  P.nSeit++;
  if (P.intervalle.length >= 2) {
    const m = P.intervalle.reduce((a, b) => a + b, 0) / P.intervalle.length;
    P.freq = Math.round(60000 / m);
    if (P.freq >= 98 && P.freq <= 122) P.imZielSeit++;
  }
  vibrieren(8);
  padZeichnen();
}
function padTick() {
  const P = pad;
  if (!P) return;
  const t = Date.now();
  const dt = t - P.letzterTick;
  P.letzterTick = t;
  if (!P.stand.haendeWeg && !padPause(P)) {
    const ohne = t - Math.max(P.letzterTipp, P.aktivSeit);
    if (ohne > 1500) P.pauseMs += Math.min(dt, ohne - 1500);
  }
  padZeichnen();
}

/* ---------- Mini-Aufgaben: Notruf (Ziffernfeld + Leitstelle) und AED (Elektroden aufkleben) ---------- */
let mini = null;
function miniStopp() { mini = null; }
function miniHolen(r) {
  const key = r.nr + ':' + r.mini.art + ':' + r.mini.seit;
  if (mini && mini.key === key) return mini.el;
  mini = { key, fehler: 0, gesendet: false, neu: true };
  mini.el = r.mini.art === 'notruf' ? notrufBauen(r) : r.mini.art === 'takt' ? taktBauen() : aedBauen();
  return mini.el;
}
function miniSenden() {
  if (!mini || mini.gesendet) return;
  mini.gesendet = true;
  T.senden('/spiel', { raum: s.raum, geraeteId: s.geraeteId, typ: 'fertig', fehler: mini.fehler }).then(() => rtZeigen()).catch(() => { mini.gesendet = false; });
}

// Grüner Hörer zum Anrufen (das rote Telefon-Emoji sieht aus wie Auflegen)
const HOERER_SVG = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#fff" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>';
function notrufBauen(r) {
  const M = mini;
  const fragen = (rundeDaten(r.nr) || RUNDEN[0]).notruf;
  const box = el('div', { class: 'mini' });
  box.appendChild(el('div', { class: 'minititel', text: 'Notruf 112 absetzen' }));
  const inhalt = el('div');
  box.appendChild(inhalt);
  let nummer = '';
  function waehlen(meldung) {
    inhalt.innerHTML = '';
    inhalt.appendChild(el('p', { text: 'Welche Nummer wählen Sie? Tippen Sie die Nummer und dann „Anrufen“.' }));
    const anzeige = el('div', { class: 'nummer', text: nummer || ' ' });
    inhalt.appendChild(anzeige);
    if (meldung) inhalt.appendChild(el('div', { class: 'rueck schlecht', text: meldung }));
    const feld = el('div', { class: 'ziffern' });
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].forEach((z) => {
      if (z === '✓') { const k = el('button', { class: 'anrufen', 'aria-label': 'Anrufen', onclick: anrufen }); k.innerHTML = HOERER_SVG; feld.appendChild(k); return; }
      feld.appendChild(el('button', { text: z, onclick: () => { nummer = z === '⌫' ? nummer.slice(0, -1) : (nummer + z).slice(0, 6); anzeige.textContent = nummer || ' '; } }));
    });
    inhalt.appendChild(feld);
    const gross = el('button', { class: 'gross anrufen-gross', style: 'margin-top:10px', onclick: anrufen });
    gross.innerHTML = HOERER_SVG + '<span>Anrufen</span>';
    inhalt.appendChild(gross);
  }
  function anrufen() {
    if (nummer === '112' && r.stufe && r.stufe.notrufKurz) {
      // Proberunde: nur wählen, kein Gespräch
      inhalt.innerHTML = '';
      inhalt.appendChild(el('div', { class: 'rueck gut', text: '✔ Richtig: 112! Sie sind verbunden.' }));
      inhalt.appendChild(el('p', { class: 'klein', text: 'In den echten Runden sprechen Sie jetzt mit der Leitstelle.' }));
      inhalt.appendChild(el('button', { class: 'verstanden', text: '✔ Zurück zum Team', onclick: miniSenden }));
      return;
    }
    if (nummer === '112') { gespraech(0, null); return; }
    M.fehler++;
    const m = nummer === '110' ? '110 ist die Polizei. Für Rettungsdienst und Notarzt: 112.' : 'Falsche Nummer. Der Notruf für Rettungsdienst und Notarzt ist 112.';
    nummer = '';
    vibrieren([80, 60, 80]);
    waehlen(m + ' (−10 Punkte)');
  }
  const verlauf = [];
  function gespraech(i, falsch) {
    inhalt.innerHTML = '';
    const chat = el('div', { class: 'chat' });
    verlauf.slice(-2).forEach((b) => chat.appendChild(el('div', { class: 'blase ' + b.wer, text: b.text })));
    if (i >= fragen.length) {
      const schluss = fragen[fragen.length - 1].danach || '„Danke. Bleiben Sie ruhig, Hilfe ist unterwegs.“';
      chat.appendChild(el('div', { class: 'blase ls', text: 'Leitstelle: ' + schluss }));
      inhalt.appendChild(chat);
      inhalt.appendChild(el('p', { class: 'klein', text: 'Richtig: Nicht selbst auflegen – Warten auf Rückfragen.' }));
      inhalt.appendChild(el('button', { class: 'verstanden', text: '✔ Zurück zum Team', onclick: miniSenden }));
      return;
    }
    const f = fragen[i];
    if (falsch) chat.appendChild(el('div', { class: 'blase ls falsch', text: 'Leitstelle: ' + (f.falsch || '„Das hilft mir so nicht weiter. Bitte noch einmal.“') + ' (−10 Punkte)' }));
    chat.appendChild(el('div', { class: 'blase ls', text: 'Leitstelle: ' + f.frage }));
    inhalt.appendChild(chat);
    inhalt.appendChild(el('div', { class: 'klein', style: 'font-weight:700;margin-top:6px', text: 'Was sagen Sie?' }));
    const ant = el('div', { class: 'antworten' });
    mischen(f.antworten.map((t, k) => ({ t, k }))).forEach((x) => ant.appendChild(el('button', { text: '„' + x.t + '“', onclick: () => {
      if (x.k === 0) { verlauf.push({ wer: 'ls', text: 'Leitstelle: ' + f.frage }, { wer: 'ich', text: 'Sie: „' + x.t + '“' }); vibrieren(20); gespraech(i + 1, false); }
      else { M.fehler++; vibrieren([80, 60, 80]); gespraech(i, true); }
    } })));
    inhalt.appendChild(ant);
  }
  waehlen('');
  return box;
}

// Proberunde: 10-mal im Takt drücken (wie später bei der Herzdruckmassage)
function taktBauen() {
  const box = el('div', { class: 'mini' });
  box.appendChild(el('div', { class: 'minititel', text: '🫀 Herzdruckmassage üben' }));
  box.appendChild(el('p', { text: 'Tippen Sie 10-mal im Takt auf die Fläche und zählen Sie laut mit. In den echten Runden drücken Sie so die ganze Zeit.' }));
  const zahl = el('span', { class: 'padzahl', text: '0' });
  const sub = el('span', { class: 'padsub', text: 'von 10' });
  const knopf = el('button', { class: 'pad' }, [zahl, sub]);
  const info = el('div', { class: 'padinfo', text: 'Ziel: 100–120 pro Minute' });
  let n = 0, letzt = 0;
  const iv = [];
  knopf.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!mini || mini.gesendet) return;
    const t = Date.now();
    if (letzt && t - letzt < 1500) { iv.push(t - letzt); if (iv.length > 4) iv.shift(); }
    letzt = t; n++;
    zahl.textContent = String(n);
    vibrieren(8);
    if (iv.length >= 2) { const f = Math.round(60000 / (iv.reduce((a, b) => a + b, 0) / iv.length)); info.textContent = f + ' pro Minute · ' + (f < 98 ? 'schneller!' : f > 122 ? 'langsamer!' : 'gut ✔'); }
    if (n >= 10) { info.textContent = '✔ Super! So geht die Herzdruckmassage.'; miniSenden(); }
  });
  box.appendChild(el('div', { class: 'padbox' }, [knopf, info]));
  return box;
}

// Elektroden: anterior-apikal (rechts unter dem Schlüsselbein, links seitlich unter der Achsel) – Pflegias Bd. 2, S. 814.
// Die beiden Stellen sind rot markiert: Die SuS sehen, wohin die Elektroden gehören, und kleben sie dorthin.
const AED_STELLEN = [{ id: 'r_oben', x: 100, y: 96, text: 'rechts unter dem Schlüsselbein' }, { id: 'l_seite', x: 238, y: 200, text: 'links seitlich unter der Achsel' }];
function aedBauen() {
  const box = el('div', { class: 'mini' });
  box.appendChild(el('div', { class: 'minititel', text: '⚡ AED: Elektroden aufkleben' }));
  box.appendChild(el('p', { text: 'Kleben Sie die 2 Elektroden auf die rot markierten Stellen: Tippen Sie auf beide roten Kreise.' }));
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 300 330');
  svg.setAttribute('class', 'torso');
  const teil = (tag, a) => { const e = document.createElementNS(ns, tag); for (const k of Object.keys(a)) e.setAttribute(k, a[k]); svg.appendChild(e); return e; };
  teil('rect', { x: 128, y: 0, width: 44, height: 40, rx: 10, fill: '#F2D3B8', stroke: '#8A6A50', 'stroke-width': 2 });
  teil('path', { d: 'M62 48 Q150 30 238 48 L272 92 L258 318 L42 318 L28 92 Z', fill: '#F6DEC8', stroke: '#8A6A50', 'stroke-width': 3 });
  teil('path', { d: 'M150 66 L80 58 M150 66 L220 58', stroke: '#B08A6A', 'stroke-width': 3, fill: 'none' });
  teil('path', { d: 'M150 70 L150 196', stroke: '#C9A588', 'stroke-width': 2, fill: 'none' });
  teil('circle', { cx: 112, cy: 150, r: 4, fill: '#B08A6A' }); teil('circle', { cx: 188, cy: 150, r: 4, fill: '#B08A6A' });
  teil('circle', { cx: 150, cy: 288, r: 4, fill: '#B08A6A' });
  const txt = (x, y, t) => { const e = teil('text', { x, y, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: '#1F4E78' }); e.textContent = t; };
  txt(60, 326, 'rechte Seite'); txt(240, 326, 'linke Seite');
  const gesetzt = {};
  const meldung = el('div', { class: 'klein', style: 'min-height:22px;margin-top:6px', text: '' });
  AED_STELLEN.forEach((p) => {
    const c = teil('circle', { cx: p.x, cy: p.y, r: 24, fill: 'rgba(192,57,43,.18)', stroke: '#C0392B', 'stroke-width': 4, class: 'stelle ziel' });
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (gesetzt[p.id] || !mini || mini.gesendet) return;
      gesetzt[p.id] = true;
      c.setAttribute('class', 'stelle'); c.setAttribute('fill', '#FFFFFF'); c.setAttribute('stroke', '#2E8B57');
      const z = teil('text', { x: p.x, y: p.y + 7, 'text-anchor': 'middle', 'font-size': 20 }); z.textContent = '⚡';
      vibrieren(25);
      if (Object.keys(gesetzt).length === 2) {
        meldung.className = 'rueck gut';
        meldung.textContent = '✔ Die Elektroden kleben: rechts unter dem Schlüsselbein und links seitlich unter der Achsel. Der AED analysiert jetzt.';
        miniSenden();
      } else { meldung.className = 'klein'; meldung.textContent = 'Gut: ' + p.text + '. Jetzt die zweite Elektrode!'; }
    });
  });
  box.appendChild(svg);
  box.appendChild(meldung);
  return box;
}

function rtZeigen() {
  clearInterval(uhrTimer);
  const rt = s.stand && s.stand.rt;
  app.innerHTML = '';
  const r0 = rt && rt.r;
  if (!r0 || !r0.hdm || !r0.hdm.ich || !r0.hdm.an || r0.ende || r0.start == null) padStopp();
  if (!r0 || !r0.mini || r0.ende) miniStopp();
  if (!rt || !rt.gruppe) {
    app.appendChild(el('section', { class: 'karte mitte' }, [el('div', { class: 'gross-emoji', text: '🎲' }), el('h2', { text: 'Rea-Team' }), el('p', { text: 'Gleich werden die Teams ausgelost. Schauen Sie zum Beamer.' })]));
    return;
  }
  const g = rt.gruppe;
  const kopf = el('section', { class: 'karte' }, [
    el('span', { class: 'gruppenchip', style: 'background:' + g.farbe, text: (g.emoji || '') + ' ' + (g.name || 'Gruppe ' + g.id) }),
    el('p', { class: 'klein', style: 'margin:8px 0 0', text: 'Ihr Team: ' + g.mitglieder.map((m) => m.name).join(', ') }),
  ]);
  const r = rt.r;
  if (!r || rt.runde == null) {
    app.appendChild(kopf);
    app.appendChild(el('section', { class: 'karte mitte' }, [el('p', { text: 'Setzen Sie sich zu Ihrer Gruppe. Gleich geht es los.' }), schleifeKarte(false)]));
    return;
  }
  const rolle = ROLLEN[r.rolle] || ROLLEN.H;
  const rollenBox = el('div', { class: 'rolle ' + r.rolle }, [el('div', { class: 'r-name', text: rolle.emoji + ' Sie: ' + rolle.name }), el('p', { text: rolle.kurz })]);
  if (r.start == null) {
    // vorbereitet: Bild, Lage, Rolle
    const R = rundeDaten(r.nr);
    app.appendChild(el('section', { class: 'karte' }, [
      el('h2', { text: r.nr === 0 ? '🧪 Proberunde' : 'Runde ' + r.nr + (R ? ': ' + R.ort : '') }),
      R && R.bild ? el('img', { class: 'bildkarte', src: R.bild, alt: '' }) : null,
      R ? el('p', { text: R.lage }) : null,
      rollenBox,
      r.nr === 0 ? schleifeKarte(r.rolle === 'L') : null,
      el('p', { class: 'klein', text: r.rolle === 'L' ? 'Wichtig: Sagen Sie zu Beginn laut „Ich leite!“ und tippen Sie den Knopf. Danach zeigt Ihr Handy, was Sie ansagen. Sagen Sie jede Aufgabe laut an. Achtung: Sie gehören selbst zum Rettungsteam. Manche Aufgaben machen Sie selbst – dann steht da „Machen Sie das jetzt selbst“.' : 'Wichtig: Wenn die Teamleitung „Ich leite!“ sagt, antworten Sie laut „Verstanden!“ und tippen. Danach hören Sie genau zu: Passt die Aufgabe zu Ihnen? Dann sagen Sie laut „Verstanden!“, tippen „Verstanden“ und dann den richtigen Knopf.' }),
      r.stufe ? el('div', { class: 'stufe' }, [el('b', { text: (r.nr === 0 ? '' : 'Runde ' + r.nr + ' – ') + r.stufe.name + ': ' }), el('span', { text: r.stufe.text })]) : null,
      el('p', { class: 'klein', text: '⭐ Punkte: Jede erledigte Aufgabe +10. Schnell umgesetzt: bis zu +30 extra. Falscher Knopf: −20.' }),
      el('p', { class: 'hinweis', style: 'margin-top:10px', text: 'Die Lehrkraft startet die Runde am Beamer.' }),
    ]));
    return;
  }
  if (r.ende) {
    const e = rt.ergebnisse && rt.ergebnisse[r.nr];
    const R = rundeDaten(r.nr);
    const t = r.teile || (e && e.teile) || null;
    const zeile = (txt, w) => (w ? el('li', {}, [el('span', { text: txt }), el('b', { class: w > 0 ? 'pos' : 'neg', text: plusText(w) })]) : null);
    app.appendChild(el('section', { class: 'karte mitte' }, [
      el('div', { class: 'gross-emoji', text: r.abgebrochen ? '⏹️' : '✅' }),
      el('h2', { text: r.abgebrochen ? 'Runde beendet' : r.nr === 0 ? 'Proberunde geschafft!' : 'Geschafft!' }),
      e ? el('p', { html: '⭐ <b>' + e.punkte + ' Punkte</b> · Zeit: ' + mmss(e.zeit) }) : null,
      t ? el('ul', { class: 'punkteliste' }, [
        zeile('Aufgaben', t.aufgaben), zeile('Tempo-Bonus ⚡', t.tempo), zeile('Guter Drucktakt', t.takt), zeile('Runde geschafft', t.geschafft),
        zeile('Falsche Knöpfe', t.fehler), zeile('Fehler bei Notruf und AED', t.mini), zeile('Pausen beim Drücken', t.pause), zeile('Berührt während der Analyse', t.beruehrt),
      ]) : null,
      R && !r.abgebrochen ? el('p', { text: R.schluss }) : null,
      r.nr === 0 ? el('p', { class: 'klein', text: 'Die Proberunde zählt nicht für die Rangliste.' }) : null,
      el('p', { class: 'klein', text: 'Die Rangliste sehen Sie am Beamer.' }),
    ]));
    return;
  }
  // Ein Bot spielt gerade dieses Handy (Person war ausgefallen)
  if (r.botSpielt && !r.ende) {
    app.appendChild(kopf);
    app.appendChild(el('section', { class: 'karte mitte' }, [el('div', { class: 'gross-emoji', text: '🤖' }), el('h2', { text: 'Ein Bot spielt gerade für Sie' }),
      el('p', { text: 'Sie wollen wieder mitspielen? Sagen Sie der Lehrkraft Bescheid. Sie tippt am Beamer auf 🙋.' })]));
    return;
  }
  // Start: „Ich leite!“ – „Verstanden!“
  if (r.angetreten === false) {
    const box = el('section', { class: 'karte mitte' });
    box.appendChild(el('div', { class: 'uhrzeile' }, [el('span', { text: (r.nr === 0 ? 'Proberunde' : 'Runde ' + r.nr) + ' · Start' }), el('span', { text: '⏱ ' + mmss(jetzt() - r.start) })]));
    box.appendChild(el('div', { class: 'rolle schmal ' + r.rolle }, [el('div', { class: 'r-name', text: rolle.emoji + ' Sie: ' + rolle.name })]));
    if (rtFeedback && rtFeedback.bis > Date.now()) {
      box.appendChild(el('div', { class: 'rueck schlecht', text: 'Warten Sie, bis die Teamleitung laut „Ich leite!“ sagt.' }));
      setTimeout(() => { if (s.modul === 'rt') rtZeigen(); }, rtFeedback.bis - Date.now() + 50);
    }
    if (r.rolle === 'L') {
      if (!r.ichLeite) {
        box.appendChild(el('p', { style: 'font-size:18px', text: 'Übernehmen Sie die Leitung: Sagen Sie laut „Ich leite!“ und tippen Sie.' }));
        box.appendChild(el('button', { class: 'verstanden', text: '🧭 Ich leite!', onclick: () => { vibrieren(20); rtSpielen({ typ: 'ichleite' }); } }));
        box.appendChild(leitungHinweis());
      } else {
        box.appendChild(el('p', { style: 'font-size:18px', text: 'Warten Sie, bis alle „Verstanden!“ sagen und tippen.' }));
        box.appendChild(el('p', { class: 'klein', text: 'Noch nicht bestätigt: ' + (r.offen.join(', ') || '–') }));
        box.appendChild(leitungHinweis());
      }
    } else if (!r.ichLeite) {
      box.appendChild(el('p', { style: 'font-size:18px', text: 'Warten Sie, bis die Teamleitung laut „Ich leite!“ sagt.' }));
    } else if (!r.ichBestaetigt) {
      box.appendChild(el('p', { style: 'font-size:18px', text: 'Die Teamleitung hat „Ich leite!“ gesagt. Antworten Sie laut und tippen Sie:' }));
      box.appendChild(el('button', { class: 'verstanden', text: '👍 Verstanden!', onclick: () => { vibrieren(20); rtSpielen({ typ: 'verstanden' }); } }));
    } else {
      box.appendChild(el('p', { style: 'font-size:18px', text: 'Gut! Gleich geht es los – die anderen bestätigen noch.' }));
    }
    const feed0 = el('ul', { class: 'feed' });
    r.meldungen.slice().reverse().slice(0, 3).forEach((m) => feed0.appendChild(el('li', { class: m.art, text: m.text })));
    box.appendChild(feed0);
    // Stufe und „So geht’s“ unter den Start-Knöpfen
    if (r.stufe) box.appendChild(el('div', { class: 'stufe', style: 'text-align:left' }, [el('b', { text: (r.nr === 0 ? '' : 'Runde ' + r.nr + ' – ') + r.stufe.name + ': ' }), el('span', { text: r.stufe.text })]));
    if (r.nr === 0) box.appendChild(schleifeKarte(r.rolle === 'L'));
    app.appendChild(box);
    const uhr0 = box.querySelector('.uhrzeile');
    uhrTimer = setInterval(() => { uhr0.lastChild.textContent = '⏱ ' + mmss(jetzt() - r.start); }, 500);
    return;
  }
  // Runde läuft – kompakt, damit alle Knöpfe ohne Scrollen sichtbar sind
  const sek = el('section', { class: 'karte lauf' });
  const uhr = el('div', { class: 'kopfzeile' }, [
    el('span', { class: 'rollenchip ' + r.rolle, text: rolle.emoji + ' ' + ({ L: 'Leitung', D: 'Drücken', N: 'Notruf', A: 'AED', NA: 'Notruf+AED', H: 'Helfer' }[r.rolle] || rolle.name) }),
    el('span', { class: 'schrittinfo', text: (r.nr === 0 ? 'Probe' : 'R' + r.nr) + ' · ' + Math.min(r.schritt + 1, r.gesamt) + '/' + r.gesamt }),
    el('span', { class: 'uhrinfo', text: '' }),
  ]);
  sek.appendChild(uhr);
  // Rückmeldung als Einblendung oben (schiebt nichts nach unten)
  if (rtFeedback && rtFeedback.bis > Date.now()) {
    app.appendChild(el('div', { class: 'toast rueck ' + (rtFeedback.art === 'gut' ? 'gut' : 'schlecht'), text: feedbackText(rtFeedback) }));
    setTimeout(() => { if (s.modul === 'rt') rtZeigen(); }, rtFeedback.bis - Date.now() + 50);
  }
  if (r.aed) sek.appendChild(el('div', { class: 'aed', html: '<b>⚡ AED:</b> ' + r.aed.replace(/[<>&]/g, '') }));
  // Druckfläche für die Person, die gerade drückt
  const druecke = r.hdm && r.hdm.ich && r.hdm.an;
  if (druecke) sek.appendChild(padHolen(r));
  if (druecke && r.knoepfe.length > 3) sek.classList.add('viele');   // kleinere Druckfläche, damit alle Knöpfe passen
  const feed = el('ul', { class: 'feed' });
  r.meldungen.slice().reverse().slice(0, 1).forEach((m) => feed.appendChild(el('li', { class: m.art }, [el('span', { text: m.text }), m.plus ? el('b', { class: 'plus ' + (m.plus > 0 ? 'pos' : 'neg'), text: ' ' + plusText(m.plus) }) : null])));
  if (!r.meldungen.length) feed.appendChild(el('li', { class: 'wendung', text: (rundeDaten(r.nr) || {}).lage || 'Los geht’s!' }));
  sek.appendChild(feed);
  let tippBox = null;
  if (r.mini) {
    // Notruf oder AED: Mini-Aufgabe statt der Knöpfe
    sek.appendChild(miniHolen(r));
  } else if (r.rolle === 'L') {
    tippBox = el('div', { class: 'tipp ansage', hidden: true });
    sek.appendChild(tippBox);
    sek.appendChild(el('p', { style: 'margin:6px 0 0;font-weight:700', text: r.stufe && r.stufe.nurNaechster ? 'Ihre nächste eigene Aufgabe:' : 'Das machen Sie selbst:' }));
    if (!r.knoepfe.length) sek.appendChild(el('p', { class: 'klein', text: 'Gerade keine eigene Aufgabe. Sagen Sie die Aufgaben an.' }));
    sek.appendChild(el('div', { class: 'knoepfe' + (druecke || r.knoepfe.length > 3 ? ' kompakt' : '') }, r.knoepfe.map((k) => el('button', { text: k.text, 'data-k': k.k, onclick: () => rtSpielen({ typ: 'knopf', knopf: k.k }) }))));
  } else {
    const frei = r.frei > jetzt();
    // Proberunde: Hilfe Schritt für Schritt
    let zeigeVerstanden = false, zeigeKnopf = false;
    if (r.hilfe) {
      const meins = r.hilfe.meins && r.hilfe.ab && jetzt() >= r.hilfe.ab;
      zeigeVerstanden = meins && !frei; zeigeKnopf = meins && frei;
      sek.appendChild(el('div', { class: 'hilfe' + (meins ? ' meins' : '') }, [el('span', { text: meins
        ? (frei ? '👆 Jetzt tippen Sie Ihren Knopf.' : '👉 Die Teamleitung meint Sie! Sagen Sie laut „Verstanden!“ und tippen Sie.')
        : '👂 Hören Sie zu: Was sagt die Teamleitung? Passt es zu Ihrem Knopf? Dann „Verstanden!“ – sonst nichts tippen.' })]));
      if (r.hilfe.meins && r.hilfe.ab && jetzt() < r.hilfe.ab) setTimeout(() => { if (s.modul === 'rt') rtZeigen(); }, r.hilfe.ab - jetzt() + 50);
    }
    if (!frei) sek.appendChild(el('button', { class: 'verstanden' + (druecke ? ' klein' : '') + (zeigeVerstanden ? ' hervor' : ''), text: '👍 Verstanden!', onclick: () => { vibrieren(20); rtSpielen({ typ: 'verstanden' }); } }));
    const leiste2 = el('div', { class: 'freileiste', style: 'width:' + (frei ? 100 : 0) + '%' });
    if (frei) sek.appendChild(el('p', { class: 'ok', style: 'margin:8px 0 0', text: 'Jetzt den richtigen Knopf tippen:' }));
    if (frei) sek.appendChild(leiste2);
    if (r.stufe && r.stufe.nurNaechster) sek.appendChild(el('p', { style: 'margin:10px 0 0;font-weight:700', text: r.knoepfe.length ? 'Ihre nächste Aufgabe:' : 'Gerade keine Aufgabe für Sie. Hören Sie gut zu.' }));
    sek.appendChild(el('div', { class: 'knoepfe' + (druecke || r.knoepfe.length > 3 ? ' kompakt' : '') + (frei ? '' : ' gesperrt') }, r.knoepfe.map((k) => el('button', { class: zeigeKnopf ? 'hervor' : '', text: k.text, onclick: () => rtSpielen({ typ: 'knopf', knopf: k.k }) }))));
    if (frei) {
      const bis = r.frei;
      const t = () => { const rest = bis - jetzt(); leiste2.style.width = Math.max(0, 100 * rest / 15000) + '%'; if (rest <= 0 && s.modul === 'rt') rtZeigen(); };
      setTimeout(t, 30);
    }
  }
  app.appendChild(sek);
  // Druckfläche oder Mini-Aufgabe neu? Dann dorthin scrollen
  if (druecke && pad && pad.neu) { pad.neu = false; window.scrollTo(0, 0); }
  if (r.mini && mini && mini.neu) { mini.neu = false; setTimeout(() => { try { mini.el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { /* alt */ } }, 50); }
  // Neuer Schritt → nach oben, damit die neue Lage sichtbar ist (nicht beim Drücken: dort bleibt die Fläche stehen)
  const marke = r.nr + ':' + r.schritt;
  if (marke !== s.rtMarke) { s.rtMarke = marke; if (!druecke) window.scrollTo(0, 0); }
  const tick = () => {
    uhr.lastChild.textContent = '⏱ ' + mmss(jetzt() - r.start) + ' ⭐ ' + (r.punkte || 0);
    if (tippBox && r.tipp) {
      if (jetzt() >= r.tipp.ab) {
        const selbst = !!r.tipp.selbst;
        if (tippBox.dataset.text !== r.tipp.ab + r.tipp.text + !!r.tipp.warten + selbst) {
          tippBox.dataset.text = r.tipp.ab + r.tipp.text + !!r.tipp.warten + selbst;
          tippBox.hidden = false;
          tippBox.innerHTML = '';
          tippBox.classList.toggle('selbst', selbst && !r.tipp.warten);
          const aufgabe = r.tipp.text.startsWith('„') ? r.tipp.text + '!' : '„' + r.tipp.text + '!“';
          if (r.tipp.warten) {
            tippBox.appendChild(el('div', { class: 'klein', text: '⏳ Bitte kurz warten:' }));
            tippBox.appendChild(el('div', { class: 'ansage-text', text: '„' + r.tipp.text + '“ läuft gerade.' }));
          } else if (selbst) {
            // Eigene Aufgabe der Teamleitung: selbst machen
            tippBox.appendChild(el('div', { class: 'klein', text: '👆 Ihre Aufgabe – machen Sie das jetzt selbst:' }));
            tippBox.appendChild(el('div', { class: 'ansage-text', text: r.tipp.text }));
            tippBox.appendChild(el('div', { class: 'klein', text: 'Tippen Sie unten auf den markierten Knopf.' }));
          } else {
            // Aufgabe für jemand anderen: laut ansagen
            tippBox.appendChild(el('div', { class: 'klein', text: '📣 Sagen Sie jetzt laut an:' }));
            tippBox.appendChild(el('div', { class: 'ansage-text', text: aufgabe }));
            tippBox.appendChild(el('div', { class: 'klein', text: 'Wer zuständig ist, antwortet „Verstanden!“.' }));
          }
          app.querySelectorAll('.knoepfe button').forEach((b) => b.classList.toggle('hervor', selbst && !r.tipp.warten && b.textContent === r.tipp.text));
        }
      } else tippBox.hidden = true;
    }
    if (r.rolle !== 'L' && !r.mini && r.frei && r.frei > jetzt()) {
      const lb = app.querySelector('.freileiste');
      if (lb) lb.style.width = Math.max(0, 100 * (r.frei - jetzt()) / 15000) + '%';
    } else if (r.rolle !== 'L' && !r.mini && app.querySelector('.freileiste')) { rtZeigen(); }
  };
  tick();
  uhrTimer = setInterval(tick, 250);
}

/* ---------- Start ---------- */
const alt = laden();
const p0 = person();
const urlK = PARAM.get('klasse');
if (!T.test && p0 && (!urlK || urlK === p0.klasse)) {
  Object.assign(s, { raum: p0.klasse, geraeteId: p0.geraeteId || zufallsId(), name: p0.name, eigen: p0.eigen === true });
  if (alt && alt.raum === p0.klasse) Object.assign(s, { tag: alt.tag || null, takt: alt.takt || {} });
  verbinden();
  app.innerHTML = '<p class="hinweis">Verbinde …</p>';
} else {
  if (p0 && p0.geraeteId) s.geraeteId = p0.geraeteId;
  else if (alt && alt.geraeteId) s.geraeteId = alt.geraeteId;
  anmeldung('');
}
