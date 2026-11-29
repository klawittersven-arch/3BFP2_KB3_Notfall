/* KB III · Woche 6 „Wer zuerst?“ – Beamer (Laptop der Lehrkraft).
 * Folien: Willkommen → Einstieg → Gruppen → Gruppenarbeit (Fortschritt) → Kurzvorträge → Kriterien → Kommunikation → Einzelaufgabe → Ende.
 * Bedienung: Weiter/Zurück unten (auch Pfeiltasten, Leertaste, Presenter), Menü ☰ unten links, Taste Q = QR-Code groß. */
(function () {
  'use strict';
  var K = window.KB3, C = window.CONFIG;
  var FOLIEN = [
    { id: 'willkommen', titel: 'Willkommen' }, { id: 'einstieg', titel: 'Notfall, MANV oder Katastrophe?' },
    { id: 'gruppen', titel: 'Gruppen' }, { id: 'arbeit', titel: 'Gruppenarbeit' }, { id: 'vortrag', titel: 'Kurzvorträge' },
    { id: 'kriterien', titel: 'Kriterien' }, { id: 'kommunikation', titel: 'Kommunikation' }, { id: 'einzel', titel: 'Einzelaufgabe' }, { id: 'ende', titel: 'Ende' },
  ];
  var OFFLINE_FOLIEN = ['vortrag', 'kriterien', 'kommunikation', 'einzel', 'ende'];
  var SPEICHER = 'kb3w6-beamer', GRUPPEN_SPEICHER = 'kb3w6-gruppen';
  var b = { raum: null, schluessel: null, verb: null, demo: null, offline: null, stand: null, namenAus: false, menue: false, qrGross: false, verbunden: true, meldung: '' };
  var buehne = document.getElementById('buehne'), leiste = document.getElementById('leiste'), menue = document.getElementById('menue');
  var uhrTimer = null;

  /* ---------- Hilfen ---------- */
  function el(tag, attr, kinder) {
    var e = document.createElement(tag);
    if (attr) Object.keys(attr).forEach(function (k) {
      var v = attr[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
      else if (k === 'onclick') e.addEventListener('click', v); else e.setAttribute(k, v);
    });
    (kinder || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function fett(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
  function gd(id) { return K.gruppen.filter(function (g) { return g.id === id; })[0]; }
  function mischen(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function jetzt() { return b.verb ? b.verb.jetzt() : Date.now(); }
  function stunde() { return (b.stand && b.stand.stunde) || { folie: 'willkommen', schritt: 0, themen: ['A', 'B', 'C', 'D', 'E', 'F'] }; }
  function handyUrl() { return C.HANDY_URL + '?raum=' + (b.raum || ''); }
  function namen() {
    var n = {};
    if (b.offline) return b.offline.namen;
    if (!b.stand) return n;
    (b.stand.geraete || []).forEach(function (g) { n[g.id] = g.name; });
    (b.stand.ohne || []).forEach(function (o) { n[o.id] = o.name; });
    return n;
  }
  function mitglieder(bu) { var g = b.stand && b.stand.gruppen; return g ? Object.keys(g.mitglied).filter(function (id) { return g.mitglied[id] === bu; }) : []; }
  function geraet(id) { return ((b.stand && b.stand.geraete) || []).filter(function (g) { return g.id === id; })[0]; }

  /* ---------- Verbindung ---------- */
  function lehrer(typ, d) {
    d = d || {};
    if (b.demo) return b.demo.lehrer(typ, d);
    if (b.offline) return offlineLehrer(typ, d);
    d.typ = typ; d.raum = b.raum; d.schluessel = b.schluessel;
    return KB3Verbindung.senden(C.WORKER_URL, '/api/lehrer', d).then(function (x) {
      if (x.status === 200 && x.d.ok) { b.stand = x.d; zeichnen(); }
      else if (x.status === 404) { b.meldung = 'Der Raum ist abgelaufen. Bitte einen neuen Raum starten.'; zeichnen(); }
      return x;
    }).catch(function () { b.meldung = 'Keine Verbindung zum Server – bitte WLAN prüfen.'; zeichnen(); });
  }
  function raumStarten() {
    b.meldung = 'Raum wird gestartet …'; zeichnen();
    KB3Verbindung.senden(C.WORKER_URL, '/api/raum', {}).then(function (x) {
      if (x.status === 200 && x.d.ok) {
        b.raum = x.d.raum; b.schluessel = x.d.schluessel; b.meldung = '';
        try { localStorage.setItem(SPEICHER, JSON.stringify({ raum: b.raum, schluessel: b.schluessel, bis: x.d.laeuftAb })); } catch (e) { /* egal */ }
        verbinden();
      } else { b.meldung = 'Der Raum konnte nicht gestartet werden.'; zeichnen(); }
    }).catch(function () { b.meldung = 'Keine Verbindung zum Server (' + C.WORKER_URL + '). Ist der Worker eingerichtet? Ohne Internet: Probestunde.'; zeichnen(); });
  }
  function verbinden() {
    if (b.verb) b.verb.stopp();
    b.verb = KB3Verbindung.starten({
      basis: C.WORKER_URL, raum: b.raum, schluessel: b.schluessel,
      onStand: function (st) { var k = {}; for (var x in st) if (x !== 'jetzt') k[x] = st[x]; k = JSON.stringify(k); b.stand = st; if (k === b.letzterStand) return; b.letzterStand = k; gruppenMerken(); zeichnen(); },
      onStatus: function (v) { b.verbunden = v; leisteZeichnen(); },
      onFehler: function () { b.raum = null; b.schluessel = null; b.stand = null; try { localStorage.removeItem(SPEICHER); } catch (e) { /* egal */ } b.meldung = 'Der Raum ist abgelaufen.'; zeichnen(); },
    });
  }
  function demoStarten(anzahl) {
    if (b.verb) { b.verb.stopp(); b.verb = null; }
    b.offline = null; b.raum = '0000';
    b.demo = KB3Demo.starten(anzahl, function (st) { b.stand = st; zeichnen(); });
  }

  /* ---------- Gruppen für Woche 7 merken (Präsentationsrunde ohne Handys) ---------- */
  function gruppenMerken() {
    var g = b.stand && b.stand.gruppen;
    if (!g || b.demo) return;
    var n = namen();
    var daten = { datum: new Date().toLocaleDateString('de-DE'), gruppen: g.buchstaben.map(function (bu) { return { b: bu, namen: mitglieder(bu).map(function (id) { return n[id] || '?'; }) }; }) };
    try { localStorage.setItem(GRUPPEN_SPEICHER, JSON.stringify(daten)); } catch (e) { /* egal */ }
  }
  function gemerkteGruppen() { try { return JSON.parse(localStorage.getItem(GRUPPEN_SPEICHER) || 'null'); } catch (e) { return null; } }
  function offlineStarten(daten) {
    if (b.verb) { b.verb.stopp(); b.verb = null; }
    b.demo = null; b.raum = null;
    var mitglied = {}, nm = {};
    daten.gruppen.forEach(function (g) { g.namen.forEach(function (name, i) { var id = 'p' + g.b + i; mitglied[id] = g.b; nm[id] = name; }); });
    var bs = daten.gruppen.map(function (g) { return g.b; });
    b.offline = { namen: nm };
    b.stand = { ok: true, offline: true, stunde: { folie: 'vortrag', schritt: 0, uhr: null, themen: bs, vortrag: { reihe: bs, aktuell: -1 } }, gruppen: { buchstaben: bs, mitglied: mitglied, status: {} }, geraete: [], ohne: [], stimmen: { n: 0, fragen: {} } };
    zeichnen();
  }
  function offlineLehrer(typ, d) {
    var st = b.stand.stunde;
    if (typ === 'folie') { st.folie = d.folie; st.schritt = d.schritt || 0; }
    else if (typ === 'uhr') st.uhr = d.uhr ? { start: Date.now(), dauer: d.uhr.dauer } : null;
    else if (typ === 'vortrag') st.vortrag = { reihe: d.reihe, aktuell: d.aktuell };
    zeichnen();
    return Promise.resolve({ status: 200, d: b.stand });
  }

  /* ---------- Navigation ---------- */
  function erlaubteFolien() { return b.offline ? FOLIEN.filter(function (f) { return OFFLINE_FOLIEN.indexOf(f.id) >= 0; }) : FOLIEN; }
  function index(f) { var l = erlaubteFolien(); for (var i = 0; i < l.length; i++) if (l[i].id === f) return i; return 0; }
  function maxSchritt(f) { return f === 'einstieg' ? 2 : (f === 'kriterien' || f === 'kommunikation') ? 4 : f === 'einzel' ? 1 : 0; }
  function geheZu(f, schritt) {
    var st = stunde();
    lehrer('folie', { folie: f, schritt: schritt || 0 }).then(function () {
      if (f === 'arbeit' && !stunde().uhr) uhrStarten(C.MINUTEN_GRUPPENARBEIT);
      if (f === 'vortrag') { var v = stunde().vortrag; var g = b.stand.gruppen; if ((!v || !v.reihe || !v.reihe.length) && g) lehrer('vortrag', { reihe: g.buchstaben.slice(), aktuell: -1 }); }
      if (f === 'einzel' || f === 'kriterien' || f === 'kommunikation') lehrer('uhr', { uhr: null });
    });
    if (st.folie !== f) window.scrollTo(0, 0);
  }
  function weiter() {
    var st = stunde();
    if (st.folie === 'vortrag' && st.vortrag && st.vortrag.reihe && st.vortrag.aktuell < st.vortrag.reihe.length - 1) return vortragSetzen(st.vortrag.aktuell + 1);
    if (st.schritt < maxSchritt(st.folie)) return lehrer('folie', { folie: st.folie, schritt: st.schritt + 1 });
    var l = erlaubteFolien(), i = index(st.folie);
    if (i < l.length - 1) geheZu(l[i + 1].id, 0);
  }
  function zurueck() {
    var st = stunde();
    if (st.folie === 'vortrag' && st.vortrag && st.vortrag.aktuell > -1) return vortragSetzen(st.vortrag.aktuell - 1);
    if (st.schritt > 0) return lehrer('folie', { folie: st.folie, schritt: st.schritt - 1 });
    var l = erlaubteFolien(), i = index(st.folie);
    if (i > 0) { var f = l[i - 1].id; geheZu(f, maxSchritt(f)); }
  }
  function vortragSetzen(aktuell) {
    var v = stunde().vortrag;
    lehrer('vortrag', { reihe: v.reihe, aktuell: aktuell }).then(function () { if (aktuell >= 0) uhrStarten(C.MINUTEN_VORTRAG); else lehrer('uhr', { uhr: null }); });
  }
  function uhrStarten(min) { return lehrer('uhr', { uhr: { dauer: Math.round(min * 60000) } }); }
  function naechsterTitel() {
    var st = stunde();
    if (st.folie === 'vortrag' && st.vortrag && st.vortrag.reihe && st.vortrag.aktuell < st.vortrag.reihe.length - 1) { var g = gd(st.vortrag.reihe[st.vortrag.aktuell + 1]); return g ? 'Gruppe ' + g.id : ''; }
    if (st.schritt < maxSchritt(st.folie)) return st.folie === 'einstieg' ? (st.schritt === 0 ? 'Ergebnis zeigen' : 'Auflösung') : st.folie === 'einzel' ? 'Musterlösung' : 'aufdecken';
    var l = erlaubteFolien(), i = index(st.folie);
    return i < l.length - 1 ? l[i + 1].titel : '';
  }
  document.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (['ArrowRight', 'PageDown', ' '].indexOf(e.key) >= 0) { e.preventDefault(); weiter(); }
    else if (['ArrowLeft', 'PageUp'].indexOf(e.key) >= 0) { e.preventDefault(); zurueck(); }
    else if (e.key === 'q' || e.key === 'Q') { b.qrGross = !b.qrGross; zeichnen(); }
    else if (e.key === 'Escape') { b.qrGross = false; b.menue = false; zeichnen(); }
  });

  /* ---------- Uhr ---------- */
  function uhrAnzeige(gross) {
    var u = stunde().uhr;
    var span = el('span', { class: gross ? 'uhr gross' : 'uhr' });
    clearInterval(uhrTimer);
    if (!u) { span.textContent = ''; return span; }
    function tick() { var r = Math.max(0, u.start + u.dauer - jetzt()); var m = Math.floor(r / 60000), s = Math.floor(r / 1000) % 60; span.textContent = '⏱ ' + m + ':' + (s < 10 ? '0' : '') + s; span.classList.toggle('vorbei', r === 0); }
    tick(); uhrTimer = setInterval(tick, 1000);
    return span;
  }
  function uhrKnoepfe(min) {
    return el('div', { class: 'uhr-knoepfe' }, [uhrAnzeige(true), el('button', { text: '▶ ' + min + ' min', onclick: function () { uhrStarten(min); } }), el('button', { text: '■', title: 'Uhr stoppen', onclick: function () { lehrer('uhr', { uhr: null }); } })]);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    buehne.innerHTML = '';
    if (!b.raum && !b.demo && !b.offline) { startseite(); leisteZeichnen(); menueZeichnen(); return; }
    var f = stunde().folie;
    ({ willkommen: fWillkommen, einstieg: fEinstieg, gruppen: fGruppen, arbeit: fArbeit, vortrag: fVortrag, kriterien: fKriterien, kommunikation: fKommunikation, einzel: fEinzel, ende: fEnde }[f] || fWillkommen)();
    if (b.meldung) buehne.appendChild(el('p', { class: 'meldung', text: b.meldung }));
    if (b.qrGross) qrUeberlagerung();
    leisteZeichnen(); menueZeichnen();
  }

  function startseite() {
    var gem = gemerkteGruppen();
    buehne.appendChild(el('section', { class: 'start' }, [
      el('h1', { text: 'Wer zuerst? – Entscheiden in der Krise' }),
      el('p', { class: 'unter', text: 'KB III · Themenblock 2 · Woche 6 · Gruppenarbeit mit Handy-Check und Kurzvorträgen' }),
      el('button', { class: 'gross', text: '▶ Neuen Raum starten', onclick: raumStarten }),
      el('div', { class: 'reihe' }, [
        el('button', { text: 'Probestunde mit 24 erfundenen SuS', onclick: function () { demoStarten(24); } }),
        el('button', { text: 'Probestunde mit 20 erfundenen SuS', onclick: function () { demoStarten(20); } }),
      ]),
      gem ? el('div', { class: 'woche7' }, [el('p', { html: '<b>Woche 7 (Klasse mit 45 Minuten):</b> Präsentationsrunde mit den Gruppen vom ' + gem.datum + ' – ohne Handys.' }), el('button', { text: '🎤 Präsentationsrunde starten', onclick: function () { offlineStarten(gem); } })]) : null,
      b.meldung ? el('p', { class: 'meldung', text: b.meldung }) : null,
    ]));
  }

  function qr(ziel, groesse) {
    var d = el('div', { class: 'qr' });
    if (typeof QRCode === 'undefined') { d.textContent = handyUrl(); return d; }
    new QRCode(d, { text: handyUrl(), width: groesse, height: groesse, correctLevel: QRCode.CorrectLevel.M });
    return d;
  }
  function qrUeberlagerung() {
    var o = el('div', { class: 'ueberlagerung', onclick: function () { b.qrGross = false; zeichnen(); } }, [
      el('div', { class: 'qr-gross' }, [el('h2', { text: 'Noch nicht dabei? QR-Code scannen!' }), qr(null, 420), el('p', { class: 'code', text: 'Raumcode ' + b.raum }), el('p', { class: 'url', text: C.HANDY_URL.replace(/^https:\/\//, '') })]),
    ]);
    buehne.appendChild(o);
  }

  function kopf(titel, unter) { return el('header', { class: 'folienkopf' }, [el('h1', { text: titel }), unter ? el('p', { class: 'unter', html: unter }) : null]); }

  function fWillkommen() {
    var st = stunde();
    var ger = (b.stand && b.stand.geraete) || [];
    var liste = el('div', { class: 'namen' });
    if (b.namenAus) liste.appendChild(el('p', { class: 'unter', text: 'Namen verborgen' }));
    else ger.concat((b.stand && b.stand.ohne) || []).forEach(function (g) { liste.appendChild(el('span', { class: 'name' + (g.online === false ? ' aus' : ''), text: g.name })); });
    var sechs = st.themen && st.themen.length === 6;
    buehne.appendChild(kopf('Wer zuerst? – Entscheiden in der Krise', 'Scannen Sie den QR-Code. Geben Sie Ihren <b>Vornamen</b> und den <b>Anfangsbuchstaben Ihres Nachnamens</b> ein.'));
    buehne.appendChild(el('section', { class: 'willkommen' }, [
      el('div', { class: 'qr-spalte' }, [qr(null, 300), el('p', { class: 'code', text: 'Raumcode ' + b.raum }), el('p', { class: 'url', text: C.HANDY_URL.replace(/^https:\/\//, '') })]),
      el('div', { class: 'namen-spalte' }, [
        el('h2', { text: 'Dabei: ' + (ger.length + ((b.stand && b.stand.ohne) || []).length) }), liste,
        el('div', { class: 'klasse' }, [el('p', { class: 'klein', text: 'Themen für die Gruppen:' }),
          el('button', { class: sechs ? 'an' : '', text: '6 Gruppen (A–F) · 3BFP2/1', onclick: function () { lehrer('themen', { themen: ['A', 'B', 'C', 'D', 'E', 'F'] }); } }),
          el('button', { class: !sechs ? 'an' : '', text: '5 Gruppen (ohne D) · 3BFP2/2', onclick: function () { lehrer('themen', { themen: ['A', 'B', 'C', 'E', 'F'] }); } })]),
      ]),
    ]));
  }

  function fEinstieg() {
    var st = stunde(), s = (b.stand && b.stand.stimmen) || { n: 0, fragen: {} };
    buehne.appendChild(kopf('Notfall, MANV oder Katastrophe?', 'Tippen Sie am Handy Ihre Vermutung an. Denken Sie an den Vortrag des THW. · <b>' + s.n + '</b> haben abgestimmt'));
    var raster = el('section', { class: 'einstieg' });
    K.einstieg.forEach(function (e, i) {
      var karte = el('div', { class: 'karte' }, [el('p', { class: 'ereignis', text: (i + 1) + '. ' + e.text })]);
      if (st.schritt >= 1) {
        var z = s.fragen[e.id] || { N: 0, G: 0, K: 0 }, summe = z.N + z.G + z.K || 1;
        ['N', 'G', 'K'].forEach(function (a) {
          var richtig = st.schritt >= 2 && a === e.r;
          karte.appendChild(el('div', { class: 'balken' + (richtig ? ' richtig' : '') }, [el('span', { class: 'b-text', text: K.antworten[a] }), el('span', { class: 'b-spur' }, [el('span', { class: 'b-voll', style: 'width:' + Math.round(100 * z[a] / summe) + '%' })]), el('span', { class: 'b-zahl', text: String(z[a]) })]));
        });
      }
      if (st.schritt >= 2) karte.appendChild(el('p', { class: 'erklaerung', text: '✓ ' + K.antworten[e.r] + ': ' + e.erkl }));
      raster.appendChild(karte);
    });
    buehne.appendChild(raster);
    if (st.schritt >= 2) buehne.appendChild(el('p', { class: 'hinweis', html: '<b>Internes Schadensereignis:</b> Gefahr in der eigenen Einrichtung (z. B. Brand) – es gilt der Notfallplan der Einrichtung.' }));
  }

  function gruppenKarte(bu, inhalt, klasse) {
    var g = gd(bu);
    return el('div', { class: 'gkarte ' + (klasse || ''), style: '--farbe:' + g.farbe + ';--hell:' + g.hell }, [el('div', { class: 'gkopf' }, [el('span', { class: 'gemoji', text: g.emoji }), el('span', { class: 'gtitel', html: '<b>Gruppe ' + g.id + '</b> · ' + fett(g.titel) })])].concat(inhalt));
  }

  function fGruppen() {
    var g = b.stand && b.stand.gruppen, n = namen();
    buehne.appendChild(kopf('Gruppen', g ? 'Setzen Sie sich zu Ihrer Gruppe. <b>Eine Person</b> holt vorne am Pult <b>für jede Person ein Blatt</b>.' : 'Alle angemeldet? Dann zufällig einteilen.'));
    if (!g) {
      var anz = ((b.stand && b.stand.geraete) || []).length + ((b.stand && b.stand.ohne) || []).length;
      buehne.appendChild(el('section', { class: 'mitte' }, [el('button', { class: 'gross', text: '🎲 Gruppen zufällig einteilen (' + anz + ' Personen)', onclick: function () { lehrer('einteilen'); } }), el('p', { class: 'unter', text: 'Vierergruppen; bei Rest Dreier- oder Fünfergruppen. Themen: ' + stunde().themen.join(', ') })]));
      return;
    }
    var raster = el('section', { class: 'graster' });
    g.buchstaben.forEach(function (bu) {
      var ul = el('ul', { class: 'gliste' });
      mitglieder(bu).forEach(function (id) { ul.appendChild(el('li', { class: 'klickbar', title: 'Klicken: in die nächste Gruppe schieben', text: b.namenAus ? '•••' : (n[id] || '?'), onclick: function () { lehrer('verschieben', { id: id }); } })); });
      var st = g.status[bu] || {};
      raster.appendChild(gruppenKarte(bu, [ul, el('p', { class: 'gstatus', text: st.abgeholt ? '📄 Blätter abgeholt ✓' : '📄 Blätter noch abholen' })]));
    });
    buehne.appendChild(raster);
    buehne.appendChild(el('div', { class: 'reihe' }, [el('button', { text: '🎲 Neu mischen', onclick: function () { lehrer('einteilen'); } }), el('span', { class: 'klein', text: 'Name anklicken = in die nächste Gruppe schieben. Wer später kommt, wird automatisch eingeteilt.' })]));
  }

  function checkZeichen(id) {
    if (id.indexOf('oh') === 0) return '📵';
    var c = (geraet(id) || {}).check;
    if (!c || c.status === 'offen') return '⬜';
    if (c.status === 'fertig') return '✅';
    if (c.status === 'pause') return '📖';
    return '⏳ ' + c.stand + '/' + c.gesamt + (c.leben < 2 ? ' ' + '❤️'.repeat(c.leben) : '');
  }

  function fArbeit() {
    var g = b.stand && b.stand.gruppen, n = namen();
    if (!g) { buehne.appendChild(kopf('Gruppenarbeit', 'Zuerst die Gruppen einteilen (Folie „Gruppen“).')); return; }
    var alle = g.buchstaben.every(function (bu) { return g.status[bu] && g.status[bu].bereit; });
    buehne.appendChild(el('header', { class: 'folienkopf zeile' }, [el('h1', { text: 'Gruppenarbeit' }), uhrKnoepfe(C.MINUTEN_GRUPPENARBEIT)]));
    if (alle) buehne.appendChild(el('p', { class: 'alle-bereit', text: '🎉 Alle Gruppen sind bereit – weiter mit den Kurzvorträgen ▶' }));
    var haupt = el('section', { class: 'arbeit' });
    var raster = el('div', { class: 'graster' });
    g.buchstaben.forEach(function (bu) {
      var st = g.status[bu] || {};
      var ids = mitglieder(bu);
      var mitHandy = ids.filter(function (id) { return id.indexOf('oh') !== 0; });
      var durch = mitHandy.filter(function (id) { var c = (geraet(id) || {}).check; return c && c.status === 'fertig'; }).length;
      function schritt(feld, zeichen, text, an) {
        return el('button', { class: 'gschritt' + (an ? ' an' : ''), title: 'Klicken: von Hand setzen/zurücknehmen', text: zeichen + ' ' + text, onclick: feld ? function () { lehrer('status', { buchstabe: bu, feld: feld, wert: !an }); } : null });
      }
      var schritte = el('div', { class: 'gschritte' }, [
        schritt('abgeholt', '📄', 'abgeholt', !!st.abgeholt), schritt('fertig', '✍️', 'Blatt fertig', !!st.fertig),
        schritt(null, '📱', 'Check ' + durch + '/' + mitHandy.length, mitHandy.length > 0 && durch === mitHandy.length), schritt('bereit', '🎤', 'bereit', !!st.bereit),
      ]);
      var ul = el('ul', { class: 'gliste klein' });
      ids.forEach(function (id) { ul.appendChild(el('li', {}, [el('span', { text: b.namenAus ? '•••' : (n[id] || '?') }), el('span', { class: 'cz', text: checkZeichen(id) })])); });
      raster.appendChild(gruppenKarte(bu, [schritte, ul], st.bereit ? 'fertig' : ''));
    });
    haupt.appendChild(raster);
    haupt.appendChild(fehlerSpalte());
    buehne.appendChild(haupt);
  }

  function fehlerSpalte() {
    var zaehl = {}, extra = 0;
    ((b.stand && b.stand.geraete) || []).forEach(function (gr) { (gr.fehler || []).forEach(function (q) { zaehl[q] = (zaehl[q] || 0) + 1; }); extra += gr.extra || 0; });
    var texte = {};
    K.gruppen.forEach(function (g) { g.check.forEach(function (q) { texte[q.id] = { g: g, q: q }; }); });
    var top = Object.keys(zaehl).filter(function (q) { return texte[q]; }).sort(function (x, y) { return zaehl[y] - zaehl[x]; }).slice(0, 5);
    var sp = el('aside', { class: 'fehler' }, [el('h2', { text: 'Häufige Fehler im Check' })]);
    if (!top.length) sp.appendChild(el('p', { class: 'klein', text: 'Noch keine Fehler gemeldet.' }));
    top.forEach(function (q) {
      var t = texte[q];
      sp.appendChild(el('div', { class: 'fzeile', style: '--farbe:' + t.g.farbe }, [el('span', { class: 'fzahl', text: zaehl[q] + '×' }), el('span', { html: '<b>' + t.g.emoji + ' ' + t.g.id + ':</b> ' + fett(t.q.f) + '<br><span class="klein">richtig: ' + fett(t.q.a[t.q.r]) + '</span>' })]));
    });
    sp.appendChild(el('p', { class: 'klein', text: '⭐ Zusatzfragen richtig: ' + extra }));
    sp.appendChild(el('p', { class: 'klein', text: '⬜ offen · ⏳ arbeitet · 📖 Lesepause · ✅ geschafft · 📵 ohne Handy' }));
    return sp;
  }

  function fVortrag() {
    var st = stunde(), v = st.vortrag, g = b.stand && b.stand.gruppen, n = namen();
    if (!g || !v || !v.reihe) { buehne.appendChild(kopf('Kurzvorträge', 'Zuerst die Gruppen einteilen.')); return; }
    if (v.aktuell < 0) {
      buehne.appendChild(kopf('Kurzvorträge', 'Jede Gruppe stellt ihr Ergebnis in <b>1–2 Minuten</b> vor. Alle schreiben auf dem <b>Mitschreibblatt</b> mit.'));
      var reihe = el('div', { class: 'vreihe' });
      v.reihe.forEach(function (bu, i) { var gg = gd(bu); reihe.appendChild(el('div', { class: 'vchip', style: 'background:' + gg.farbe, text: (i + 1) + '. ' + gg.emoji + ' ' + gg.id + ' – ' + gg.titel })); });
      buehne.appendChild(reihe);
      buehne.appendChild(el('div', { class: 'vortragskarte' }, [el('h2', { text: 'Ihr Kurzvortrag' }), el('ol', {}, K.vortrag.map(function (t) { return el('li', { text: t }); }))]));
      buehne.appendChild(el('div', { class: 'reihe' }, [el('button', { text: '🔀 Reihenfolge mischen', onclick: function () { lehrer('vortrag', { reihe: mischen(v.reihe), aktuell: -1 }); } }), el('span', { class: 'klein', text: 'Weiter ▶ ruft die erste Gruppe auf und startet die Uhr (' + C.MINUTEN_VORTRAG + ' min).' })]));
      return;
    }
    var bu = v.reihe[v.aktuell], gg = gd(bu);
    buehne.appendChild(el('section', { class: 'vbuehne', style: 'background:' + gg.farbe }, [
      el('div', { class: 'vgross' }, [el('span', { class: 'vemoji', text: gg.emoji }), el('div', {}, [el('p', { class: 'vbuchstabe', text: 'Gruppe ' + gg.id + ' präsentiert' }), el('p', { class: 'vtitel', text: gg.titel })])]),
      el('p', { class: 'vnamen', text: b.namenAus ? '' : mitglieder(bu).map(function (id) { return n[id] || '?'; }).join(' · ') }),
      uhrAnzeige(true),
    ]));
    buehne.appendChild(el('div', { class: 'vortragskarte klein' }, [el('ol', {}, K.vortrag.map(function (t) { return el('li', { text: t }); }))]));
    var reihe2 = el('div', { class: 'vreihe' });
    v.reihe.forEach(function (x, i) { var y = gd(x); reihe2.appendChild(el('div', { class: 'vchip' + (i < v.aktuell ? ' vorbei' : i === v.aktuell ? ' jetzt' : ''), style: 'background:' + y.farbe, text: (i < v.aktuell ? '✓ ' : '') + y.emoji + ' ' + y.id })); });
    buehne.appendChild(reihe2);
  }

  function aufdecken(titel, unter, punkte, nachher) {
    var st = stunde();
    buehne.appendChild(kopf(titel, unter));
    var ol = el('ol', { class: 'aufdecken' });
    punkte.forEach(function (p, i) {
      var offen = i < st.schritt;
      ol.appendChild(el('li', { class: offen ? 'offen' : 'zu', text: offen ? p : 'Klicken zum Aufdecken', onclick: offen ? null : function () { lehrer('folie', { folie: st.folie, schritt: i + 1 }); } }));
    });
    buehne.appendChild(ol);
    if (st.schritt >= punkte.length && nachher) buehne.appendChild(nachher);
  }
  function fKriterien() {
    aufdecken('Kriterien für die Reihenfolge', 'Welche Kriterien haben die Gruppen genannt? Tragen Sie sie in den Merkkasten auf dem Mitschreibblatt ein.', K.sicherung.kriterien,
      el('p', { class: 'hinweis', html: '<b>Wichtig bei Brand:</b> Menschen retten geht vor Löschen · Türen schließen · <b>nie den Aufzug</b> · zuerst waagerecht hinter die nächste Brandschutztür · Vollzähligkeit prüfen und melden.' }));
  }
  function fKommunikation() {
    aufdecken('Regeln für die Kommunikation in Krisen', 'Tragen Sie die Regeln in den zweiten Merkkasten ein.', K.sicherung.kommunikation, null);
  }
  function fEinzel() {
    var st = stunde(), e = K.einzel;
    buehne.appendChild(el('header', { class: 'folienkopf zeile' }, [el('h1', { text: 'Einzelaufgabe: ' + e.titel }), uhrKnoepfe(C.MINUTEN_EINZELAUFGABE)]));
    var tab = el('table', { class: 'personen' }, [el('tr', {}, [el('th', { text: 'Person' }), el('th', { text: 'Situation' })])]);
    e.personen.forEach(function (p) { tab.appendChild(el('tr', {}, [el('td', { html: '<b>' + p[0] + '</b>' }), el('td', { text: p[1] })])); });
    var fall = el('section', { class: 'einzel' }, e.situation.map(function (t) { return el('p', { text: t }); }).concat([tab, el('p', { class: 'aufgabe', html: '<b>' + e.aufgabe.nr + ' ' + e.aufgabe.op + '</b>' + fett(e.aufgabe.text) })]));
    if (st.schritt >= 1) {
      buehne.appendChild(el('div', { class: 'einzel-raster' }, [fall, el('section', { class: 'loesung' }, [el('h2', { text: 'Musterlösung' })].concat(e.loesung.map(function (t) { return el('p', { text: t }); })))]));
    } else {
      buehne.appendChild(fall);
      buehne.appendChild(el('p', { class: 'unter', text: 'Allein, ohne Unterlagen, 10 Minuten. Weiter ▶ zeigt die Musterlösung.' }));
    }
  }
  function fEnde() {
    buehne.appendChild(kopf('Danke!', 'Heute: Krisen einordnen – Reihenfolge mit Kriterien begründen – klar kommunizieren.'));
    buehne.appendChild(el('section', { class: 'mitte' }, [el('p', { class: 'gross-text', text: '🧯 🚌 🔌 🌊 💣 🏥' }), el('p', { text: 'Nächstes Mal: Nach dem Notfall – Belastungsreaktion und PTBS.' })]));
  }

  /* ---------- Leiste und Menü ---------- */
  function leisteZeichnen() {
    leiste.innerHTML = '';
    if (!b.raum && !b.demo && !b.offline) return;
    var st = stunde(), l = erlaubteFolien(), i = index(st.folie);
    leiste.appendChild(el('button', { class: 'menue-knopf', text: '☰', title: 'Menü', onclick: function () { b.menue = !b.menue; menueZeichnen(); } }));
    leiste.appendChild(el('button', { text: '◀ Zurück', onclick: zurueck }));
    leiste.appendChild(el('span', { class: 'mitte-text', text: (b.demo ? 'Probestunde · ' : b.offline ? 'ohne Handys · ' : '') + (i + 1) + '/' + l.length + ' ' + l[i].titel }));
    var nt = naechsterTitel();
    leiste.appendChild(el('button', { class: 'weiter', text: nt ? 'Weiter: ' + nt + ' ▶' : 'Ende', disabled: nt ? null : 'disabled', onclick: weiter }));
    if (b.raum && !b.offline && st.folie !== 'willkommen') leiste.appendChild(el('button', { class: 'mini-qr', text: '▦ ' + b.raum, title: 'QR-Code groß (Taste Q)', onclick: function () { b.qrGross = true; zeichnen(); } }));
    if (!b.demo && !b.offline) leiste.appendChild(el('span', { class: 'punkt ' + (b.verbunden ? 'an' : 'aus'), title: b.verbunden ? 'verbunden' : 'Verbindung unterbrochen' }));
  }

  function menueZeichnen() {
    menue.innerHTML = '';
    menue.hidden = !b.menue;
    if (!b.menue) return;
    var st = stunde();
    var liste = el('div', { class: 'm-folien' });
    erlaubteFolien().forEach(function (f, i) { liste.appendChild(el('button', { class: f.id === st.folie ? 'an' : '', text: (i + 1) + '. ' + f.titel, onclick: function () { b.menue = false; geheZu(f.id, 0); } })); });
    var feld = el('input', { placeholder: 'Name, z. B. Lea M.', maxlength: '24' });
    var personen = el('div', { class: 'm-personen' });
    ((b.stand && b.stand.geraete) || []).concat((b.stand && b.stand.ohne) || []).forEach(function (p) {
      personen.appendChild(el('span', { class: 'm-person' }, [p.name + ' ', el('button', { text: '✕', title: 'entfernen', onclick: function () { lehrer('entfernen', { id: p.id }); } })]));
    });
    menue.appendChild(el('div', { class: 'm-innen' }, [
      el('h2', { text: 'Folien' }), liste,
      el('h2', { text: 'Anzeige' }),
      el('div', { class: 'reihe' }, [
        el('button', { text: 'Vollbild', onclick: function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {}); } }),
        el('button', { text: b.namenAus ? 'Namen zeigen' : 'Namen verbergen', onclick: function () { b.namenAus = !b.namenAus; zeichnen(); } }),
        el('button', { text: 'QR-Code groß', onclick: function () { b.menue = false; b.qrGross = true; zeichnen(); } }),
      ]),
      b.offline ? null : el('h2', { text: 'Angemeldete' }), b.offline ? null : personen,
      b.offline ? null : el('div', { class: 'reihe' }, [feld, el('button', { text: '+ Person ohne Handy', onclick: function () { if (feld.value.trim().length >= 2) lehrer('ohneHandy', { name: feld.value.trim() }); } })]),
      el('h2', { text: 'Stunde' }),
      el('div', { class: 'reihe' }, [
        el('button', { text: 'Neuen Raum starten (Parallelklasse)', onclick: function () { if (b.demo) { b.demo.stopp(); b.demo = null; } b.offline = null; b.stand = null; b.menue = false; raumStarten(); } }),
        el('button', { text: 'Zur Startseite', onclick: function () { if (b.demo) { b.demo.stopp(); b.demo = null; } if (b.verb) { b.verb.stopp(); b.verb = null; } b.offline = null; b.raum = null; b.stand = null; b.menue = false; try { localStorage.removeItem(SPEICHER); } catch (e) { /* egal */ } zeichnen(); } }),
        el('button', { text: 'Menü schließen', onclick: function () { b.menue = false; menueZeichnen(); } }),
      ]),
    ]));
  }

  /* ---------- Start ---------- */
  var p = new URLSearchParams(location.search);
  if (p.get('demo')) demoStarten(Number(p.get('demo')) === 20 ? 20 : 24);
  else {
    var alt = null;
    try { alt = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch (e) { alt = null; }
    if (alt && alt.bis > Date.now()) { b.raum = alt.raum; b.schluessel = alt.schluessel; verbinden(); }
    zeichnen();
  }
})();
