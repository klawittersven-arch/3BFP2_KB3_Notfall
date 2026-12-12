/* KB III · Reanimation – Beamer (Laptop der Lehrkraft).
 * Reiter unten: Start · Christins Tag · Takt 1 · Takt 2 · Takt-Ergebnis · Jacke · Rea-Team · Rangliste · AB 3.
 * Mit ?nur=eth nur das ETH-Quiz „Krise und Glaube“ (Fortschritt, Medaillen, häufige Fehler).
 * Lehrkraft-Funktionen ohne PIN (der Beamer-Link geht nicht an die SuS). */
import { TAG, TAKT, JACKE, O2 } from './rea-inhalte.js';
import { ETH_NAMEN } from './eth-quiz.js';

const NUR = new URLSearchParams(location.search).get('nur') === 'eth' ? 'eth' : '';
if (NUR) document.title = 'Krise und Glaube – Quiz (Beamer)';

// Lesbare Namen für „Häufige Fehler“ bei AB 3
const O2_NAMEN = { s1_leer: 'Suchbild Krankenhaus: Fehltipp', s2_leer: 'Suchbild Zuhause: Fehltipp' };
for (const f of O2.flow.faelle) O2_NAMEN[f.id] = 'Flowmeter: ' + f.patient + (f.loesung === 'arzt' ? ' (Ärztin informieren)' : '');
import { RUNDEN, ROLLEN, KNOEPFE } from './rea-spiel.js';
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
  return basis + '?raum=' + b.raum + (teil ? '&teil=' + teil : '');
}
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

/* ---------- Raum ---------- */
function start() {
  let alt = null;
  try { alt = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch (e) { /* egal */ }
  buehne.innerHTML = '';
  const box = el('div', { class: 'start' }, [
    el('h1', { text: NUR ? 'Krise und Glaube – Quiz (Beamer)' : 'Reanimation – Beamer' }),
    el('p', { class: 'unter', text: NUR ? 'ETH · Abschlussaufgabe: Quiz am Handy für alle · Fortschritt und Medaillen' : 'KB III · Notfallsituationen · Christins Tag, Takt-Trainer, Jacke, Rea-Team, Sauerstoff' }),
    el('button', { class: 'gross', text: 'Neuen Raum starten', onclick: neuerRaum }),
    alt && Date.now() - alt.um < 6 * 3600000 ? el('div', { class: 'woche7' }, [el('p', { text: 'Raum ' + alt.raum + ' von vorhin läuft noch.' }), el('button', { class: 'an', text: 'Weiter mit Raum ' + alt.raum, onclick: () => { b.raum = alt.raum; b.schluessel = alt.schluessel; verbinden(); } })]) : null,
    T.test ? el('p', { class: 'testhinweis', text: 'Testseite – alles läuft nur in diesem Browser.' }) : null,
  ]);
  buehne.appendChild(box);
  reiter.innerHTML = '';
  if (T.test) neuerRaum();
}
function neuerRaum() {
  T.senden('/raum', {}).then((x) => {
    if (!x.d || !x.d.ok) { buehne.appendChild(el('p', { class: 'meldung', text: 'Der Raum konnte nicht angelegt werden. Ist das WLAN an?' })); return; }
    b.raum = x.d.raum; b.schluessel = x.d.schluessel;
    try { localStorage.setItem(SPEICHER, JSON.stringify({ raum: b.raum, schluessel: b.schluessel, um: Date.now() })); } catch (e) { /* egal */ }
    verbinden();
  }).catch(() => buehne.appendChild(el('p', { class: 'meldung', text: 'Keine Verbindung zum Server.' })));
}
function verbinden() {
  if (b.verb) b.verb.stopp();
  b.verb = T.verbinden({
    raum: b.raum, schluessel: b.schluessel,
    onStand: (st) => { b.stand = st; if (NUR && st.phase !== NUR && !b.phaseGesetzt) { b.phaseGesetzt = true; lehrer({ typ: 'phase', phase: NUR }); } zeichnen(); },
    onStatus: (v) => { b.verbunden = v; reiterZeichnen(); },
    onFehler: () => { try { localStorage.removeItem(SPEICHER); } catch (e) { /* egal */ } b.stand = null; start(); },
  });
}

/* ---------- Reiter ---------- */
const REITER = [
  ['start', '👋 Start'], ['tag', '🗓️ Christins Tag'], ['takt1', '🫀 Takt 1'], ['takt2', '🫀 Takt 2'], ['taktergebnis', '🏅 Takt-Ergebnis'],
  ['jacke', '🧥 Jacke'], ['rt', '👥 Rea-Team'], ['rtergebnis', '🏆 Rangliste'], ['o2', '🫁 AB 3'],
];
const REITER_ETH = [['eth', '🕊️ ETH-Quiz „Krise und Glaube“']];
function reiterZeichnen() {
  reiter.innerHTML = '';
  const ph = b.stand ? b.stand.phase : '';
  for (const [k, t] of (NUR ? REITER_ETH : REITER)) reiter.appendChild(el('button', { class: ph === k ? 'an' : '', text: t, onclick: () => phase(k) }));
  reiter.appendChild(el('span', { class: 'raum', text: (b.verbunden ? '🟢' : '🔴') + ' Raum ' + b.raum }));
  reiter.appendChild(el('button', { text: '☰', onclick: menueZeigen }));
}
function phase(k) {
  if (k === 'takt1') tonStart(TAKT.beamerTakt); else tonStopp();
  if (k !== 'jacke') jackeStopp();
  lehrer({ typ: 'phase', phase: k });
}
function menueZeigen() {
  menue.hidden = !menue.hidden;
  menue.innerHTML = '';
  menue.appendChild(el('button', { text: '⛶ Vollbild', onclick: () => { menue.hidden = true; if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } }));
  menue.appendChild(el('button', { text: '🔗 QR-Code groß', onclick: () => { menue.hidden = true; qrGross(); } }));
  menue.appendChild(el('button', { text: '🆕 Neuer Raum', onclick: () => { menue.hidden = true; try { localStorage.removeItem(SPEICHER); } catch (e) { /* egal */ } if (b.verb) b.verb.stopp(); b.stand = null; start(); } }));
  menue.appendChild(el('button', { text: '✕ Schließen', onclick: () => { menue.hidden = true; } }));
}
function qr(groesse, teil) {
  const d = el('div', { class: 'qr' });
  if (typeof QRCode === 'undefined') { d.textContent = handyUrl(teil); return d; }
  new QRCode(d, { text: handyUrl(teil), width: groesse, height: groesse, correctLevel: QRCode.CorrectLevel.M });
  return d;
}
function qrKlein(teil) { return el('div', { class: 'qr-klein' }, [qr(150, teil), el('div', { class: 'code', text: b.raum })]); }
function qrGross() {
  buehne.innerHTML = '';
  buehne.appendChild(el('div', { class: 'mitte' }, [qr(420, NUR || undefined), el('div', { class: 'code', text: 'Raumcode ' + b.raum }), el('p', { class: 'url', text: handyUrl(NUR) }), el('button', { text: 'Zurück', onclick: zeichnen })]));
}

/* ---------- Personen: Medaillen nach Reihenfolge des Fertigwerdens ---------- */
const PLATZ = ['🏆', '🥇', '🥈', '🥉', '👍'];
function platzEmojis(personen, teil) {
  const fertig = personen.filter((p) => p[teil] && p[teil].status === 'fertig' && !p.keineMedaille).sort((a, c) => a[teil].fertigUm - c[teil].fertigUm);
  const m = {};
  fertig.forEach((p, i) => { m[p.id] = PLATZ[i] || ''; });
  personen.forEach((p) => { if (p.keineMedaille) m[p.id] = '⛔'; });
  return m;
}
function personMenue(p) {
  menue.hidden = false;
  menue.innerHTML = '';
  menue.appendChild(el('p', { style: 'margin:4px 0 8px;font-weight:700', text: p.name }));
  menue.appendChild(el('button', { text: p.keineMedaille ? '✅ Medaille wieder erlauben' : '⛔ Keine Medaille', onclick: () => { menue.hidden = true; lehrer({ typ: 'medaille', id: p.id, keine: !p.keineMedaille }); } }));
  menue.appendChild(el('button', { text: '🗑️ Entfernen', onclick: () => { menue.hidden = true; lehrer({ typ: 'entfernen', id: p.id }); } }));
  menue.appendChild(el('button', { text: '✕ Schließen', onclick: () => { menue.hidden = true; } }));
}

/* ---------- Zeichnen ---------- */
function zeichnen() {
  if (!b.stand) return;
  reiterZeichnen();
  clearInterval(uhrTimer);
  const st = b.stand;
  buehne.innerHTML = '';
  ton.schlag = null;
  const f = NUR ? ethSeite : ({ start: startSeite, tag: tagSeite, takt1: () => taktSeite(1), takt2: () => taktSeite(2), taktergebnis: taktErgebnis, jacke: jackeSeite, rt: rtSeite, rtergebnis: rangSeite, o2: o2Seite, eth: ethSeite }[st.phase] || startSeite);
  f(st);
}

function startSeite(st) {
  buehne.appendChild(el('div', { class: 'willkommen' }, [
    el('div', { class: 'qr-spalte' }, [qr(300), el('div', { class: 'code', text: b.raum }), el('p', { class: 'url', text: 'Raumcode' })]),
    el('div', {}, [
      el('h1', { text: 'Reanimation' }),
      el('p', { class: 'unter', text: 'Scannen Sie den QR-Code und geben Sie Ihren Vornamen ein.' }),
      el('h2', { style: 'margin-top:24px', text: st.personen.length + ' angemeldet' }),
      el('div', { class: 'namen' }, st.personen.map((p) => el('span', { class: 'name' + (p.online ? '' : ' aus'), text: p.name, onclick: () => personMenue(p) }))),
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
    const text = !t ? 'noch nicht begonnen' : t.status === 'fertig' ? 'fertig' : t.status === 'pause' ? '⏸️ Lesepause' : 'Karte ' + Math.min(10, t.karte + 1) + '/10 ' + '❤️'.repeat(t.herzen);
    liste.appendChild(el('div', { class: 'person' + (t && t.status === 'fertig' ? ' fertig' : t && t.status === 'pause' ? ' pause' : '') + (p.online ? '' : ' aus'), onclick: () => personMenue(p) }, [el('span', { text: platz[p.id] || '' }), el('span', { class: 'n', text: p.name }), el('span', { class: 'st', text })]));
  }
  // häufige Fehler je Karte
  const zaehl = {};
  for (const p of st.personen) if (p.tag && p.tag.fehler) for (const k of Object.keys(p.tag.fehler)) { const id = k.replace(/[ab]$/, ''); zaehl[id] = (zaehl[id] || 0) + p.tag.fehler[k]; }
  const top = Object.keys(zaehl).sort((a, c) => zaehl[c] - zaehl[a]).slice(0, 5);
  const fl = el('div', { class: 'fehlerliste' }, [el('h2', { text: 'Häufige Fehler' })].concat(top.length ? top.map((id) => {
    const k = TAG.karten.find((x) => x.id === id);
    return el('div', { class: 'zeile' }, [el('span', { text: (k ? k.zeit + ': ' + k.text.slice(0, 60) + (k.text.length > 60 ? ' …' : '') : id) }), el('b', { text: zaehl[id] + '×' })]);
  }) : [el('p', { class: 'klein', text: 'Noch keine Fehler.' })]));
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
  box.appendChild(herz); box.appendChild(uhr); box.appendChild(text);
  ton.schlag = () => { herz.classList.add('schlag'); setTimeout(() => herz.classList.remove('schlag'), 90); };
  if (!b.jacke) {
    uhr.textContent = '2:00';
    text.textContent = 'Zählen Sie laut im Chor: 1 bis 30 – dann 2 × Beatmen andeuten.';
    box.appendChild(el('button', { class: 'gross', text: '▶ Start (Takt kommt sofort)', onclick: () => {
      b.jacke = { start: Date.now(), timer: null, taktAn: null };
      b.jacke.timer = setInterval(jackeTick, 200);
      zeichnen();
    } }));
    return;
  }
  box.appendChild(el('button', { text: '⏹ Abbrechen', onclick: () => { jackeStopp(); zeichnen(); } }));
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
    buehne.appendChild(el('div', { class: 'kopf' }, [el('div', {}, [el('h1', { text: '👥 Rea-Team' }), el('p', { class: 'unter', text: st.personen.length + ' angemeldet. Die App lost Gruppen zu viert aus (bei Bedarf 3 oder 5).' })]), qrKlein()]));
    buehne.appendChild(el('button', { class: 'gross', text: '🎲 Gruppen auslosen', onclick: () => lehrer({ typ: 'einteilen' }) }));
    return;
  }
  const nr = rt.runde;
  const R = nr ? RUNDEN[nr - 1] : null;
  const kopf = el('div', { class: 'kopf' }, [el('div', {}, [el('h1', { text: nr ? '👥 Rea-Team – Runde ' + nr + ': ' + R.ort : '👥 Rea-Team – Gruppen' })]), qrKlein()]);
  buehne.appendChild(kopf);
  const knoepfe = el('div', { class: 'reihe' });
  if (!rt.laeuft) {
    if (!nr) knoepfe.appendChild(el('button', { text: '🎲 Neu auslosen', onclick: () => lehrer({ typ: 'einteilen' }) }));
    for (let i = 1; i <= RUNDEN.length; i++) knoepfe.appendChild(el('button', { class: nr === i && rt.vorbereitet ? 'an' : '', text: 'Runde ' + i + ' vorbereiten', onclick: () => lehrer({ typ: 'runde', nr: i }) }));
    if (rt.vorbereitet) knoepfe.appendChild(el('button', { class: 'gross', style: 'margin:0', text: '▶ Runde ' + nr + ' starten', onclick: () => lehrer({ typ: 'start' }) }));
  } else {
    const alleFertig = rt.gruppen.every((g) => !g.r || g.r.ende);
    knoepfe.appendChild(el('button', { class: alleFertig ? 'gross' : '', style: 'margin:0', text: alleFertig ? '✔ Runde abschließen' : '⏹ Runde beenden', onclick: () => lehrer({ typ: 'stopp' }) }));
  }
  buehne.appendChild(knoepfe);
  if (rt.vorbereitet && !rt.laeuft && R) {
    buehne.appendChild(el('img', { class: 'rundenbild', src: R.bild, alt: '' }));
    buehne.appendChild(el('p', { class: 'lage', text: R.lage }));
  }
  const raster = el('div', { class: 'gruppen' });
  for (const g of rt.gruppen) {
    const r = g.r;
    const kasten = el('div', { class: 'gruppe', style: 'border-top-color:' + g.farbe }, [el('h3', { style: 'color:' + g.farbe, text: 'Gruppe ' + g.id })]);
    for (const id of g.mitglieder) {
      const rolle = r && r.rollen ? r.rollen[id] : null;
      kasten.appendChild(el('div', { class: 'm' + (rolle === 'L' ? ' leitung' : ''), title: rt.laeuft ? '' : 'Klick: in die nächste Gruppe', onclick: () => { if (!rt.laeuft) lehrer({ typ: 'verschieben', id }); } }, [(rolle ? (ROLLEN[rolle] || {}).emoji + ' ' : '') + (n[id] || '?') + (rolle === 'L' ? ' (Teamleitung)' : '')]));
    }
    if (r && r.start != null) {
      const ende = r.ende || jetzt();
      kasten.appendChild(el('div', { class: 'spur' }, [el('div', { style: 'width:' + Math.round(100 * r.schritt / r.gesamt) + '%' })]));
      kasten.appendChild(el('div', { class: 'klein', 'data-uhr': r.ende ? '' : String(r.start) }, [(r.ende ? '✅ ' : '⏱ ') + mmss(ende - r.start) + ' · Schritt ' + Math.min(r.schritt + 1, r.gesamt) + '/' + r.gesamt + (r.straf ? ' · +' + r.straf + ' s Strafe' : '')]));
    }
    raster.appendChild(kasten);
  }
  buehne.appendChild(raster);
  // „Das war knifflig“: Schritte mit den meisten Fehlern bzw. der längsten Zeit
  if (nr && rt.gruppen.some((g) => g.r && g.r.ende)) {
    const f = {}, z = {};
    for (const g of rt.gruppen) if (g.r) {
      const schritte = RUNDEN[nr - 1].schritte;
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

function rangSeite(st) {
  const rt = st.rt;
  buehne.appendChild(el('h1', { text: '🏆 Rea-Team – Rangliste' }));
  if (!rt) { buehne.appendChild(el('p', { text: 'Noch keine Gruppen.' })); return; }
  buehne.appendChild(el('p', { class: 'unter', text: 'Gezählt werden fertige Runden, dann die Zeit mit Strafsekunden (10 s je falschem Knopf).' }));
  const n = namen(st);
  const tab = el('table', { class: 'rang' }, [el('tr', {}, ['', 'Gruppe', 'Runde 1', 'Runde 2', 'Runde 3', 'Gesamt'].map((t) => el('th', { text: t })))]);
  rt.rangliste.forEach((z, i) => {
    const g = rt.gruppen.find((x) => x.id === z.id);
    const zelle = (nr) => { const e = z.je[nr]; return e ? (e.fertig ? mmss(e.zeit + e.straf * 1000) : '—') + (e.straf ? ' (+' + e.straf + ' s)' : '') : '–'; };
    tab.appendChild(el('tr', {}, [
      el('td', { text: PLATZ[i] || '' }),
      el('td', {}, [el('b', { style: 'color:' + g.farbe, text: 'Gruppe ' + g.id + ' ' }), el('span', { class: 'klein', text: g.mitglieder.map((m) => n[m] || '?').join(', ') })]),
      el('td', { text: zelle(1) }), el('td', { text: zelle(2) }), el('td', { text: zelle(3) }),
      el('td', { text: z.runden ? mmss(z.summe) + ' (' + z.runden + (z.runden === 1 ? ' Runde)' : ' Runden)') : '–' }),
    ]));
  });
  buehne.appendChild(tab);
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

/* ---------- ETH-Quiz „Krise und Glaube“ (alle, Abschlussaufgabe) ---------- */
function ethSeite(st) {
  const platz = platzEmojis(st.personen, 'eth');
  const mit = st.personen.filter((x) => x.eth);
  const fertig = mit.filter((x) => x.eth.status === 'fertig').length;
  buehne.appendChild(el('div', { class: 'kopf' }, [
    el('div', {}, [
      el('h1', { text: '🕊️ Krise und Glaube – Quiz' }),
      el('p', { class: 'unter', text: 'QR-Code auf dem Arbeitsblatt scannen, Raumcode und Vornamen eingeben. Ohne Unterlagen!' }),
      el('h2', { style: 'margin-top:10px', text: fertig + ' von ' + st.personen.length + ' fertig' }),
    ]),
    el('div', { class: 'qr-klein' }, [qr(190, 'eth'), el('div', { class: 'code', text: b.raum })]),
  ]));
  const liste = el('div', { class: 'liste' });
  const sortiert = st.personen.slice().sort((a, c) => {
    const fa = a.eth && a.eth.status === 'fertig' ? a.eth.fertigUm : Infinity, fc = c.eth && c.eth.status === 'fertig' ? c.eth.fertigUm : Infinity;
    if (fa !== fc) return fa - fc;
    return ((c.eth && c.eth.stand) || 0) - ((a.eth && a.eth.stand) || 0);
  });
  for (const p of sortiert) {
    const o = p.eth;
    const text = !o ? 'angemeldet' : o.status === 'fertig' ? 'fertig' : o.status === 'pause' ? '⏸️ Lesepause' : o.stand + '/' + o.gesamt + ' ' + '❤️'.repeat(o.herzen);
    liste.appendChild(el('div', { class: 'person' + (o && o.status === 'fertig' ? ' fertig' : o && o.status === 'pause' ? ' pause' : ''), onclick: () => personMenue(p) }, [el('span', { text: platz[p.id] || '' }), el('span', { class: 'n', text: p.name }), el('span', { class: 'st', text: text })]));
  }
  buehne.appendChild(liste);
  const zaehl = {};
  for (const p of st.personen) if (p.eth && p.eth.fehler) for (const k of Object.keys(p.eth.fehler)) zaehl[k] = (zaehl[k] || 0) + p.eth.fehler[k];
  const top = Object.keys(zaehl).sort((a, c) => zaehl[c] - zaehl[a]).slice(0, 5);
  if (top.length) buehne.appendChild(el('div', { class: 'fehlerliste' }, [el('h2', { text: 'Häufige Fehler' })].concat(top.map((k) => el('div', { class: 'zeile' }, [el('span', { text: ETH_NAMEN[k] || k }), el('b', { text: zaehl[k] + '×' })])))));
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menue.hidden = true; if (e.key === 'q' || e.key === 'Q') qrGross(); });
start();
