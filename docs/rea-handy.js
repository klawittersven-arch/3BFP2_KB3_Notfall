/* KB III · Reanimation – Handy der Schülerinnen und Schüler.
 * Ohne Raumcode: Die SuS wählen einmal ihre Klasse und geben den Vornamen ein (das Handy merkt es sich).
 * QR-Codes auf den AB: ?teil=tag (AB 1, Christins Tag), ?teil=takt (AB 1, Takt-Trainer: wartet auf den gemeinsamen
 * Start am Beamer), ?teil=rt (AB 2, Rea-Team), ?teil=o2 (AB 3, Sauerstoff).
 * Solange die Beamer-Seite auf „Start“ steht, gilt der Teil aus dem QR-Code; schaltet die Lehrkraft am Beamer
 * weiter (Takt, Jacke, Rea-Team …), folgen die Handys dem Beamer. AB 3 (?teil=o2) bleibt immer bei Sauerstoff. */
import { TAG, TAKT } from './rea-inhalte.js';
import { ROLLEN, RUNDEN, KLASSEN, klasseName } from './rea-spiel.js';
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
const s = { raum: '', geraeteId: '', name: '', anmeldend: false, stand: null, verb: null, verbunden: true, modul: null, tag: null, takt: {}, letzterStand: '' };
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
    if (!T.test) localStorage.setItem(PERSON, JSON.stringify({ klasse: s.raum, name: s.name, geraeteId: s.geraeteId }));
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
    s.raum = klasse; s.name = name; s.geraeteId = s.geraeteId || zufallsId();
    anmelden(false);
    function anmelden(bestaetigt) {
      const k = { raum: s.raum, geraeteId: s.geraeteId, name };
      if (bestaetigt) k.bestaetigt = true;
      T.senden('/anmelden', k).then((x) => {
        if (x.status === 409 && x.d && x.d.grund === 'name') {
          knopf.disabled = false; info.textContent = '';
          const frage = el('div', { class: 'namensfrage' }, [
            el('p', { text: 'Den Namen „' + (x.d.vorhanden || name) + '“ gibt es in Ihrer Klasse schon. Sind Sie das – zum Beispiel auf einem anderen Handy oder in einem anderen Browser?' }),
            el('button', { class: 'gross', text: 'Ja, das bin ich', onclick: () => { frage.remove(); knopf.disabled = true; info.textContent = 'Einen Moment …'; anmelden(true); } }),
            el('button', { class: 'zweit', text: 'Nein, ich bin jemand anderes', onclick: () => { frage.remove(); nach.focus(); info.textContent = 'Dann ergänzen Sie bitte den Anfangsbuchstaben Ihres Nachnamens.'; } }),
          ]);
          const alt = app.querySelector('.namensfrage'); if (alt) alt.remove();
          knopf.parentNode.insertBefore(frage, knopf);
          return;
        }
        if (x.status === 200 && x.d && x.d.ok) {
          if (typeof x.d.geraeteId === 'string' && /^[a-z0-9]{8,40}$/.test(x.d.geraeteId)) s.geraeteId = x.d.geraeteId;
          if (x.d.ich && x.d.ich.name) s.name = x.d.ich.name;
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
  T.senden('/anmelden', { raum: s.raum, geraeteId: s.geraeteId, name: s.name }).then((x) => {
    s.anmeldend = false;
    if (x.status === 200 && x.d && x.d.ok) {
      if (typeof x.d.geraeteId === 'string' && /^[a-z0-9]{8,40}$/.test(x.d.geraeteId)) s.geraeteId = x.d.geraeteId;
      if (x.d.ich && x.d.ich.name) s.name = x.d.ich.name;
      speichern(); s.stand = x.d; zeigen(false); fortschrittNachmelden();
      if (s.verb) s.verb.neu();
    } else if (x.status === 409) {
      anmeldung('Den Namen „' + s.name + '“ gibt es in Ihrer Klasse schon. Tippen Sie auf „Mitmachen“.');
    } else if (x.status === 410) {
      anmeldung('Sie wurden von der Lehrkraft entfernt.');
    }
  }).catch(() => { s.anmeldend = false; });
}
/* Nach neuer Anmeldung den Stand vom Handy wieder an den Beamer schicken */
function fortschrittNachmelden() {
  if (s.tag && (s.tag.i > 0 || s.tag.fertig)) tagMelden(s.tag.fertig ? 'fertig' : 'arbeitet');
}

function verbinden() {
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
function tagNeu() { return { i: 0, stufe: 'rf', herzen: TAG.herzen, warnungen: 0, pauseBis: 0, pauseArt: '', fertig: false, reihen: {}, wahlRF: null, wahlGrund: null, fehlerNeu: [] }; }

function tagMelden(status) {
  const t = s.tag;
  const f = t.fehlerNeu.splice(0);
  melden({ teil: 'tag', karte: t.fertig ? 10 : t.i, herzen: t.herzen, status, fehler: f });
}

function tagZeigen() {
  if (!s.tag) { s.tag = tagNeu(); speichern(); tagMelden('arbeitet'); }
  const t = s.tag;
  app.innerHTML = '';
  if (t.pauseBis > Date.now()) return tagPause();
  if (t.fertig) return tagFertig();
  const karte = TAG.karten[t.i];
  if (!t.reihen[karte.id]) { t.reihen[karte.id] = mischen([0, 1, 2]); speichern(); }
  const kopf = el('div', { class: 'fortschritt' }, [el('span', { text: 'Karte ' + (t.i + 1) + ' von ' + TAG.karten.length }), el('span', { class: 'herzen', text: '❤️'.repeat(t.herzen) + '🤍'.repeat(TAG.herzen - t.herzen) })]);
  const box = el('section', { class: 'karte' }, [
    kopf,
    el('img', { class: 'bildkarte', src: karte.bild, alt: '' }),
    el('span', { class: 'zeitchip', text: karte.zeit }),
    el('p', { style: 'font-size:18px;margin:6px 0 0', text: karte.text }),
  ]);
  app.appendChild(el('h1', { text: TAG.titel, style: 'font-size:22px;margin:8px 0 0' }));
  app.appendChild(box);
  const gezeigt = Date.now();
  const warn = el('p', { class: 'warnung' });

  function zuSchnell(mindestText) {
    if (Date.now() - gezeigt >= lesezeit(mindestText)) return false;
    t.warnungen++;
    warn.textContent = 'Zu schnell! Lesen Sie erst alles in Ruhe. (' + t.warnungen + ' von 3)';
    if (t.warnungen >= 3) { t.warnungen = 0; t.pauseBis = Date.now() + 15000; t.pauseArt = 'schnell'; speichern(); tagMelden('pause'); tagZeigen(); }
    return true;
  }
  function herzWeg() {
    t.herzen--;
    vibrieren(200);
    if (t.herzen <= 0) {
      t.pauseBis = Date.now() + 20000; t.pauseArt = 'herzen';
      speichern(); tagMelden('pause');
      return true;
    }
    return false;
  }

  if (t.stufe === 'rf') {
    box.appendChild(el('h2', { class: 'frage', style: 'margin-top:12px', text: karte.frage || TAG.frageRichtigFalsch }));
    const wahl = (w) => {
      if (zuSchnell(karte.text + ' ' + (karte.frage || TAG.frageRichtigFalsch))) return;
      t.wahlRF = w;
      if (w !== karte.loesung) { t.fehlerNeu.push(karte.id + 'a'); if (herzWeg()) { tagZeigen(); return; } }
      t.stufe = 'grund'; speichern(); tagMelden('arbeitet'); tagZeigen();
    };
    box.appendChild(el('div', { class: 'zweiknopf' }, [
      el('button', { class: 'k-richtig', text: '✔ Richtig', onclick: () => wahl('R') }),
      el('button', { class: 'k-falsch', text: '✘ Falsch', onclick: () => wahl('F') }),
    ]));
    box.appendChild(warn);
    return;
  }
  // Rückmeldung zu Richtig/Falsch
  const rfGut = t.wahlRF === karte.loesung;
  box.appendChild(el('div', { class: 'rueck ' + (rfGut ? 'gut' : 'schlecht') }, [
    el('b', { text: rfGut ? 'Stimmt!' : 'Leider nein.' }),
    document.createTextNode('Christin hat hier ' + (karte.loesung === 'R' ? 'richtig' : 'falsch') + ' gehandelt.'),
  ]));
  const frage = karte.loesung === 'R' ? TAG.frageGrundR : TAG.frageGrundF;
  box.appendChild(el('h2', { class: 'frage', text: frage }));
  const reihe = t.reihen[karte.id];
  if (t.stufe === 'grund') {
    const alleTexte = reihe.map((x) => karte.gruende[x]).join(' ');
    for (const x of reihe) {
      box.appendChild(el('button', { class: 'antwort', text: karte.gruende[x], onclick: () => {
        if (zuSchnell(frage + ' ' + alleTexte)) return;
        t.wahlGrund = x;
        if (x !== 0) { t.fehlerNeu.push(karte.id + 'b'); if (herzWeg()) { tagZeigen(); return; } }
        t.stufe = 'erklaert'; speichern(); tagMelden('arbeitet'); tagZeigen();
      } }));
    }
    box.appendChild(warn);
    return;
  }
  // erklärt: richtigen Grund zeigen, „Weiter“ erst nach Lesezeit
  for (const x of reihe) {
    const cls = x === 0 ? 'antwort grund-richtig' : (x === t.wahlGrund ? 'antwort grund-falsch' : 'antwort');
    box.appendChild(el('button', { class: cls, disabled: true, text: (x === 0 ? '✔ ' : x === t.wahlGrund ? '✘ ' : '') + karte.gruende[x] }));
  }
  const weiter = el('button', { class: 'gross', text: t.i + 1 < TAG.karten.length ? 'Weiter' : 'Fertig', disabled: true, onclick: () => {
    t.i++; t.stufe = 'rf'; t.wahlRF = null; t.wahlGrund = null;
    if (t.i >= TAG.karten.length) { t.fertig = true; speichern(); tagMelden('fertig'); }
    else { speichern(); tagMelden('arbeitet'); }
    tagZeigen(); window.scrollTo(0, 0);
  } });
  box.appendChild(weiter);
  setTimeout(() => { weiter.disabled = false; }, t.wahlGrund === 0 ? 1200 : lesezeit(karte.gruende[0]));
}

function tagPause() {
  const t = s.tag;
  const zahl = el('div', { class: 'gross-zahl' });
  const text = t.pauseArt === 'herzen'
    ? 'Keine Herzen mehr. Lesen Sie die Karten gleich noch einmal ganz genau. Es geht von vorn los.'
    : 'Sie haben zu schnell getippt. Kurze Lesepause.';
  app.appendChild(el('section', { class: 'karte' }, [el('div', { class: 'pause' }, [el('div', { text: '⏸️ Lesepause' }), zahl, el('p', { text })])]));
  const tick = () => {
    const rest = t.pauseBis - Date.now();
    if (rest <= 0) {
      clearInterval(uhrTimer);
      if (t.pauseArt === 'herzen') { const alt = t.reihen; s.tag = tagNeu(); s.tag.reihen = alt; }
      else { t.pauseBis = 0; }
      speichern(); tagMelden('arbeitet'); tagZeigen();
      return;
    }
    zahl.textContent = Math.ceil(rest / 1000);
  };
  tick(); uhrTimer = setInterval(tick, 250);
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
function taktAuswerten(r) {
  // r.d = [[Zeiten Zyklus 1], [Zeiten Zyklus 2]]; r.pausen = [ms]
  let imZiel = 0, gezaehlt = 0, summe = 0, n = 0;
  for (const z of r.d) {
    for (let i = 1; i < z.length; i++) { summe += z[i] - z[i - 1]; n++; }
    for (let i = 3; i < z.length; i++) {
      const f = 60000 * 3 / (z[i] - z[i - 3]);   // über 3 Abstände geglättet
      gezaehlt++;
      if (f >= TAKT.minFrequenz && f <= TAKT.maxFrequenz) imZiel++;
    }
  }
  const freq = n ? 60000 / (summe / n) : 0;
  const anteil = gezaehlt ? Math.round(100 * imZiel / gezaehlt) : 0;
  const lange = r.pausen.filter((p) => p > TAKT.maxPauseMs).length;
  const score = Math.max(0, anteil - 15 * lange);
  return { score, freq: Math.round(freq), langePausen: lange, imZiel: anteil };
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
      e.langePausen ? el('p', { class: 'warnung', text: 'Zu lange Pause beim Beatmen (mehr als 10 Sekunden): ' + e.langePausen + '×' }) : null,
      el('p', { class: 'klein', text: e.freq > TAKT.maxFrequenz ? 'Tipp: Etwas langsamer!' : e.freq < TAKT.minFrequenz ? 'Tipp: Etwas schneller!' : 'Super Tempo!' }),
    ]));
    sek.appendChild(el('button', { class: 'zweit', text: 'Noch einmal versuchen', onclick: () => { s.takt['r' + runde] = null; speichern(); taktZeigen(runde); } }));
    sek.appendChild(el('p', { class: 'klein', text: 'Gezählt wird Ihr bester Versuch.' }));
    return;
  }
  sek.appendChild(el('p', { text: info.text }));
  sek.appendChild(el('p', { class: 'klein', text: TAKT.anleitung }));
  const zaehler = el('div', { class: 'zaehler' });
  const freq = el('div', { class: 'freq grau' });
  const knopf = el('button', { class: 'taktknopf', text: 'Drücken' });
  sek.appendChild(zaehler); sek.appendChild(knopf); sek.appendChild(freq);
  let letzteMeldung = 0;
  function anzeigen() {
    const z = R.d[R.d.length - 1];
    const zyk = R.d.length;
    if (R.beatmen > 0 || (z.length >= TAKT.druecken)) {
      knopf.textContent = 'Beatmen'; knopf.classList.add('beatmen');
      zaehler.textContent = 'Durchgang ' + zyk + ' von ' + TAKT.zyklen + ' · Beatmen ' + R.beatmen + ' / ' + TAKT.beatmen;
    } else {
      knopf.textContent = 'Drücken'; knopf.classList.remove('beatmen');
      zaehler.textContent = 'Durchgang ' + zyk + ' von ' + TAKT.zyklen + ' · Drücken ' + z.length + ' / ' + TAKT.druecken;
    }
    let f = 0;
    if (z.length >= 4) f = 60000 * 3 / (z[z.length - 1] - z[z.length - 4]);
    if (f) {
      freq.className = 'freq ' + (f >= TAKT.minFrequenz && f <= TAKT.maxFrequenz ? 'gruen' : 'orange');
      freq.innerHTML = Math.round(f) + '<small>pro Minute ' + (f > TAKT.maxFrequenz ? '– langsamer!' : f < TAKT.minFrequenz ? '– schneller!' : '– gut!') + '</small>';
    } else { freq.className = 'freq grau'; freq.innerHTML = '–<small>pro Minute</small>'; }
    const jetztMs = Date.now();
    if (f && jetztMs - letzteMeldung > 1500) { letzteMeldung = jetztMs; melden({ teil: 'takt', runde, live: { freq: Math.round(f), n: z.length + (zyk - 1) * TAKT.druecken } }); }
  }
  function tippen(ev) {
    ev.preventDefault();
    const t = performance.now();
    knopf.classList.add('gedrueckt'); setTimeout(() => knopf.classList.remove('gedrueckt'), 80);
    vibrieren(15);
    R.status = 'laeuft';
    const z = R.d[R.d.length - 1];
    if (z.length < TAKT.druecken) {
      if (z.length === 0 && R.d.length > 1 && R.letzte) R.pausen.push(t - R.letzte);   // Pause fürs Beatmen
      z.push(t);
    } else {
      R.beatmen++;
      if (R.beatmen >= TAKT.beatmen) {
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
      }
    }
    anzeigen();
  }
  knopf.addEventListener('pointerdown', tippen);
  anzeigen();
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
let rtFeedback = null;     // { art: 'gut'|'schlecht', bis }
function rtSpielen(daten) {
  return T.senden('/spiel', Object.assign({ raum: s.raum, geraeteId: s.geraeteId }, daten)).then((x) => {
    if (x.d && x.d.ergebnis === 'falsch') { rtFeedback = { art: 'schlecht', bis: Date.now() + 1500 }; vibrieren([80, 60, 80]); }
    else if (x.d && x.d.ergebnis === 'richtig') { rtFeedback = { art: 'gut', bis: Date.now() + 900 }; vibrieren(30); }
    else if (x.d && x.d.ergebnis === 'gesperrt') { rtFeedback = { art: 'gesperrt', bis: Date.now() + 2500 }; }
    else if (x.d && (x.d.ergebnis === 'warten' || x.d.ergebnis === 'nochnicht')) { rtFeedback = { art: 'warten', bis: Date.now() + 2500 }; }
    else if (x.d && x.d.ergebnis === 'start') { vibrieren(30); }
    rtZeigen();
  }).catch(() => {});
}

// Hinweis für die Teamleitung zu Beginn jeder Runde
function leitungHinweis() {
  return el('div', { class: 'tipp leitung-hinweis' }, [
    el('div', { style: 'font-weight:700', text: '💡 Denken Sie daran:' }),
    el('div', { text: 'Sie geben nicht nur Aufgaben weiter. Sie gehören selbst zum Rettungsteam: Manche Aufgaben machen Sie selbst (Knöpfe unter „Das machen Sie selbst“).' }),
  ]);
}

function rtZeigen() {
  clearInterval(uhrTimer);
  const rt = s.stand && s.stand.rt;
  app.innerHTML = '';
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
  if (!r || !rt.runde) {
    app.appendChild(kopf);
    app.appendChild(el('section', { class: 'karte mitte' }, [el('p', { text: 'Setzen Sie sich zu Ihrer Gruppe. Gleich geht es los.' })]));
    return;
  }
  const rolle = ROLLEN[r.rolle] || ROLLEN.H;
  const rollenBox = el('div', { class: 'rolle ' + r.rolle }, [el('div', { class: 'r-name', text: rolle.emoji + ' Sie: ' + rolle.name }), el('p', { text: rolle.kurz })]);
  if (r.start == null) {
    // vorbereitet: Bild, Lage, Rolle
    const R = RUNDEN[r.nr - 1];
    app.appendChild(el('section', { class: 'karte' }, [
      el('h2', { text: 'Runde ' + r.nr + (R ? ': ' + R.ort : '') }),
      R ? el('img', { class: 'bildkarte', src: R.bild, alt: '' }) : null,
      R ? el('p', { text: R.lage }) : null,
      rollenBox,
      el('p', { class: 'klein', text: r.rolle === 'L' ? 'Wichtig: Sagen Sie zu Beginn laut „Ich leite!“ und tippen Sie den Knopf. Danach zeigt Ihr Handy, was Sie ansagen. Sagen Sie jede Aufgabe laut an. Achtung: Sie gehören selbst zum Rettungsteam. Manche Aufgaben machen die anderen, manche machen Sie selbst. Das müssen Sie selbst erkennen.' : 'Wichtig: Wenn die Teamleitung „Ich leite!“ sagt, antworten Sie laut „Verstanden!“ und tippen. Danach hören Sie genau zu: Passt die Aufgabe zu Ihrer Rolle? Dann sagen Sie laut „Verstanden!“, tippen „Verstanden“ und dann den richtigen Knopf.' }),
      el('p', { class: 'hinweis', style: 'margin-top:10px', text: 'Die Lehrkraft startet die Runde am Beamer.' }),
    ]));
    return;
  }
  if (r.ende) {
    const e = rt.ergebnisse && rt.ergebnisse[r.nr];
    const R = RUNDEN[r.nr - 1];
    app.appendChild(el('section', { class: 'karte mitte' }, [
      el('div', { class: 'gross-emoji', text: r.abgebrochen ? '⏹️' : '✅' }),
      el('h2', { text: r.abgebrochen ? 'Runde beendet' : 'Geschafft!' }),
      e ? el('p', { html: 'Zeit: <b>' + mmss(e.zeit) + '</b> · Strafe: <b>' + e.straf + ' s</b>' }) : null,
      R && !r.abgebrochen ? el('p', { text: R.schluss }) : null,
      el('p', { class: 'klein', text: 'Die Rangliste sehen Sie am Beamer.' }),
    ]));
    return;
  }
  // Start: „Ich leite!“ – „Verstanden!“
  if (r.angetreten === false) {
    const box = el('section', { class: 'karte mitte' });
    box.appendChild(el('div', { class: 'uhrzeile' }, [el('span', { text: 'Runde ' + r.nr + ' · Start' }), el('span', { text: '⏱ ' + mmss(jetzt() - r.start) })]));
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
    app.appendChild(box);
    const uhr0 = box.querySelector('.uhrzeile');
    uhrTimer = setInterval(() => { uhr0.lastChild.textContent = '⏱ ' + mmss(jetzt() - r.start); }, 500);
    return;
  }
  // Runde läuft
  const sek = el('section', { class: 'karte' });
  const uhr = el('div', { class: 'uhrzeile' }, [el('span', { text: 'Runde ' + r.nr + ' · Schritt ' + (r.schritt + 1) + '/' + r.gesamt }), el('span', { text: '' })]);
  sek.appendChild(uhr);
  sek.appendChild(el('div', { class: 'rolle schmal ' + r.rolle }, [el('div', { class: 'r-name', text: rolle.emoji + ' Sie: ' + rolle.name })]));
  if (rtFeedback && rtFeedback.bis > Date.now()) {
    sek.appendChild(el('div', { class: 'rueck ' + (rtFeedback.art === 'gut' ? 'gut' : 'schlecht'), text: rtFeedback.art === 'gut' ? '✔ Richtig!' : rtFeedback.art === 'gesperrt' ? 'Erst die Anweisung abwarten und „Verstanden“ tippen.' : rtFeedback.art === 'warten' ? 'Warten Sie, bis die Teamleitung laut „Ich leite!“ sagt.' : '✘ Das war nicht richtig: +10 Sekunden.' }));
    setTimeout(() => { if (s.modul === 'rt') rtZeigen(); }, rtFeedback.bis - Date.now() + 50);
  }
  if (r.aed) sek.appendChild(el('div', { class: 'aed', html: '<b>⚡ AED:</b> ' + r.aed.replace(/[<>&]/g, '') }));
  const feed = el('ul', { class: 'feed' });
  r.meldungen.slice().reverse().slice(0, 2).forEach((m) => feed.appendChild(el('li', { class: m.art, text: m.text })));
  if (!r.meldungen.length) feed.appendChild(el('li', { class: 'wendung', text: (RUNDEN[r.nr - 1] || {}).lage || 'Los geht’s!' }));
  sek.appendChild(feed);
  let tippBox = null;
  if (r.rolle === 'L') {
    tippBox = el('div', { class: 'tipp ansage', hidden: true });
    sek.appendChild(tippBox);
    sek.appendChild(el('p', { style: 'margin:10px 0 0;font-weight:700', text: 'Das machen Sie selbst:' }));
    sek.appendChild(el('div', { class: 'knoepfe' }, r.knoepfe.map((k) => el('button', { text: k.text, onclick: () => rtSpielen({ typ: 'knopf', knopf: k.k }) }))));
  } else {
    const frei = r.frei > jetzt();
    if (!frei) sek.appendChild(el('button', { class: 'verstanden', text: '👍 Verstanden!', onclick: () => { vibrieren(20); rtSpielen({ typ: 'verstanden' }); } }));
    const leiste2 = el('div', { class: 'freileiste', style: 'width:' + (frei ? 100 : 0) + '%' });
    if (frei) sek.appendChild(el('p', { class: 'ok', style: 'margin:8px 0 0', text: 'Jetzt den richtigen Knopf tippen:' }));
    if (frei) sek.appendChild(leiste2);
    sek.appendChild(el('div', { class: 'knoepfe' + (frei ? '' : ' gesperrt') }, r.knoepfe.map((k) => el('button', { text: k.text, onclick: () => rtSpielen({ typ: 'knopf', knopf: k.k }) }))));
    if (frei) {
      const bis = r.frei;
      const t = () => { const rest = bis - jetzt(); leiste2.style.width = Math.max(0, 100 * rest / 15000) + '%'; if (rest <= 0 && s.modul === 'rt') rtZeigen(); };
      setTimeout(t, 30);
    }
  }
  app.appendChild(sek);
  // Neuer Schritt → nach oben, damit die neue Lage sichtbar ist
  const marke = r.nr + ':' + r.schritt;
  if (marke !== s.rtMarke) { s.rtMarke = marke; window.scrollTo(0, 0); }
  const tick = () => {
    uhr.lastChild.textContent = '⏱ ' + mmss(jetzt() - r.start) + (r.straf ? ' +' + r.straf + ' s' : '');
    if (tippBox && r.tipp) {
      if (jetzt() >= r.tipp.ab) {
        if (tippBox.dataset.text !== r.tipp.ab + r.tipp.text) {
          tippBox.dataset.text = r.tipp.ab + r.tipp.text;
          tippBox.hidden = false;
          tippBox.innerHTML = '';
          // Immer gleich aufgebaut: Die Teamleitung muss selbst erkennen, ob sie die Aufgabe weitergibt oder selbst macht
          tippBox.appendChild(el('div', { class: 'klein', text: '📣 Sagen Sie jetzt laut an:' }));
          tippBox.appendChild(el('div', { class: 'ansage-text', text: '„' + r.tipp.text + '!“' }));
          tippBox.appendChild(el('div', { class: 'klein', text: 'Wer zuständig ist, antwortet „Verstanden!“ – oder Sie machen es selbst.' }));
        }
      } else tippBox.hidden = true;
    }
    if (r.rolle !== 'L' && r.frei && r.frei > jetzt()) {
      const lb = app.querySelector('.freileiste');
      if (lb) lb.style.width = Math.max(0, 100 * (r.frei - jetzt()) / 15000) + '%';
    } else if (r.rolle !== 'L' && app.querySelector('.freileiste')) { rtZeigen(); }
  };
  tick();
  uhrTimer = setInterval(tick, 250);
}

/* ---------- Start ---------- */
const alt = laden();
const p0 = person();
const urlK = PARAM.get('klasse');
if (!T.test && p0 && (!urlK || urlK === p0.klasse)) {
  Object.assign(s, { raum: p0.klasse, geraeteId: p0.geraeteId || zufallsId(), name: p0.name });
  if (alt && alt.raum === p0.klasse) Object.assign(s, { tag: alt.tag || null, takt: alt.takt || {} });
  verbinden();
  app.innerHTML = '<p class="hinweis">Verbinde …</p>';
} else {
  if (p0 && p0.geraeteId) s.geraeteId = p0.geraeteId;
  else if (alt && alt.geraeteId) s.geraeteId = alt.geraeteId;
  anmeldung('');
}
