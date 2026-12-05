/* KB III · Woche 6 „Wer zuerst?“ – Handy der Schülerinnen und Schüler.
 * Folgt automatisch dem Beamer: Anmeldung → Gruppe → Blatt abholen → Blatt fertig → Handy-Check (allein)
 * → Vortragskarte → „Wir sind bereit“ → Präsentationsrunde. Texte: inhalte.js (window.KB3), Einstellungen: config.js. */
(function () {
  'use strict';
  var K = window.KB3, C = window.CONFIG;
  var SPEICHER = 'kb3w6';
  var app = document.getElementById('app');
  var leiste = document.getElementById('leiste');
  var s = { raum: '', geraeteId: '', name: '', stand: null, verb: null, verbunden: true, check: null, zusatz: null, extra: 0, einstieg: {}, einstiegGesendet: false, bestaetigen: false, meldung: '' };
  var uhrTimer = null;

  /* ---------- Hilfen ---------- */
  function el(tag, attr, kinder) {
    var e = document.createElement(tag);
    if (attr) Object.keys(attr).forEach(function (k) {
      if (attr[k] === null || attr[k] === undefined) return;
      if (k === 'text') e.textContent = attr[k];
      else if (k === 'html') e.innerHTML = attr[k];
      else if (k === 'onclick') e.addEventListener('click', attr[k]);
      else if (k === 'style') e.setAttribute('style', attr[k]);
      else e.setAttribute(k, attr[k]);
    });
    (kinder || []).forEach(function (k) { if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return e;
  }
  function fett(t) { // **fett** → <b>
    return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  }
  function mischen(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function zufallsId() { var z = 'abcdefghijkmnpqrstuvwxyz23456789', a = ''; var r = new Uint8Array(20); crypto.getRandomValues(r); for (var i = 0; i < 20; i++) a += z[r[i] % z.length]; return a; }
  function gruppeDaten(b) { return K.gruppen.filter(function (g) { return g.id === b; })[0]; }
  function jetzt() { return s.verb ? s.verb.jetzt() : Date.now(); }
  function speichern() {
    try { localStorage.setItem(SPEICHER, JSON.stringify({ raum: s.raum, geraeteId: s.geraeteId, name: s.name, um: Date.now(), check: s.check, extra: s.extra, einstieg: s.einstieg, einstiegGesendet: s.einstiegGesendet })); } catch (e) { /* privat */ }
  }
  function laden() {
    try {
      var d = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
      if (!d || Date.now() - d.um > C.RAUMCODE_GUELTIG_STUNDEN * 3600000) return null;
      return d;
    } catch (e) { return null; }
  }
  // Nur neu zeichnen, wenn sich wirklich etwas geändert hat (sonst springt die Seite beim Tippen)
  function schluessel(st) { var k = {}; for (var x in st) if (x !== 'jetzt') k[x] = st[x]; return JSON.stringify(k); }
  function senden(weg, k) { k.raum = s.raum; k.geraeteId = s.geraeteId; return KB3Verbindung.senden(C.WORKER_URL, weg, k); }

  /* ---------- Anmeldung ---------- */
  function anmeldung(fehler) {
    leiste.hidden = true;
    var urlRaum = new URLSearchParams(location.search).get('raum') || '';
    var raumFeld = el('input', { id: 'raum', inputmode: 'numeric', maxlength: '4', placeholder: '4 Ziffern', value: urlRaum, autocomplete: 'off' });
    var vor = el('input', { id: 'vor', maxlength: '16', placeholder: 'z. B. Lea', autocomplete: 'given-name' });
    var nach = el('input', { id: 'nach', maxlength: '1', placeholder: 'z. B. M', autocomplete: 'off', style: 'width:4.5em;text-transform:uppercase' });
    var info = el('p', { class: 'fehler', text: fehler || '' });
    var knopf = el('button', { class: 'gross', text: 'Mitmachen', onclick: function () {
      var raum = raumFeld.value.trim(), v = vor.value.trim().replace(/\s+/g, ' '), n = nach.value.trim().toUpperCase();
      if (!/^\d{4}$/.test(raum)) { info.textContent = 'Bitte den vierstelligen Raumcode vom Beamer eingeben.'; return; }
      if (!/^[A-Za-zÄÖÜäöüßÀ-ÖØ-öø-ÿĀ-ž -]{2,16}$/.test(v)) { info.textContent = 'Bitte Ihren Vornamen eingeben (nur Buchstaben).'; return; }
      if (n && !/^[A-Za-zÄÖÜ]$/.test(n)) { info.textContent = 'Beim Nachnamen bitte nur den Anfangsbuchstaben eingeben.'; return; }
      var name = v + (n ? ' ' + n + '.' : '');   // Vorname reicht; bei gleichem Namen fragt das Handy nach
      var klein = name.toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/4/g, 'a');
      if (C.SPERRWOERTER.some(function (w) { return klein.indexOf(w) >= 0; })) { info.textContent = 'Bitte Ihren echten Vornamen eingeben.'; return; }
      knopf.disabled = true; info.textContent = 'Einen Moment …';
      s.raum = raum; s.name = name; s.geraeteId = s.geraeteId || zufallsId();
      (function los(bestaetigt) {
      var k = { name: name };
      if (bestaetigt) k.bestaetigt = true;
      senden('/api/anmelden', k).then(function (x) {
        if (x.status === 409 && x.d && x.d.grund === 'name') {
          // Gleicher Name schon im Raum: „Sind Sie das?“
          knopf.disabled = false; info.textContent = '';
          var frage = el('div', { class: 'namensfrage' }, [
            el('p', { text: 'Den Namen „' + (x.d.vorhanden || name) + '“ gibt es hier schon. Sind Sie das – zum Beispiel auf einem anderen Handy oder in einem anderen Browser?' }),
            el('button', { class: 'gross', text: 'Ja, das bin ich', onclick: function () { frage.remove(); knopf.disabled = true; info.textContent = 'Einen Moment …'; los(true); } }),
            el('button', { class: 'zweit', text: 'Nein, ich bin jemand anderes', onclick: function () {
              frage.remove(); nach.focus(); info.textContent = 'Dann ergänzen Sie bitte den Anfangsbuchstaben Ihres Nachnamens.';
            } })
          ]);
          var alteFrage = app.querySelector('.namensfrage'); if (alteFrage) alteFrage.remove();
          knopf.parentNode.insertBefore(frage, knopf);
          return;
        }
        if (x.status === 200 && x.d && typeof x.d.geraeteId === 'string' && /^[a-z0-9]{8,40}$/.test(x.d.geraeteId)) {
          s.geraeteId = x.d.geraeteId;   // „Das bin ich“: Kennung des vorhandenen Eintrags übernehmen
          if (x.d.ich && x.d.ich.name) s.name = x.d.ich.name;
        }
        if (x.status === 200 && x.d.ok) { speichern(); verbinden(); s.stand = x.d; zeigen(); }
        else { knopf.disabled = false; info.textContent = x.status === 404 ? 'Diesen Raum gibt es nicht (mehr). Bitte den Code am Beamer prüfen.' : 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; }
      }).catch(function () { knopf.disabled = false; info.textContent = 'Keine Verbindung. Bitte WLAN prüfen und noch einmal tippen.'; });
      })(false);
    } });
    app.innerHTML = '';
    app.appendChild(el('section', { class: 'karte' }, [
      el('h1', { text: 'Wer zuerst?' }), el('p', { text: 'KB III · Entscheiden in der Krise' }),
      urlRaum ? null : el('label', { for: 'raum', text: 'Raumcode (steht am Beamer)' }), urlRaum ? null : raumFeld,
      el('label', { for: 'vor', text: 'Ihr Vorname' }), vor,
      el('label', { for: 'nach', text: 'Anfangsbuchstabe Ihres Nachnamens' }), nach,
      knopf, info,
    ]));
    if (urlRaum) raumFeld.value = urlRaum;
  }

  function verbinden() {
    if (s.verb) s.verb.stopp();
    s.verb = KB3Verbindung.starten({
      basis: C.WORKER_URL, raum: s.raum, geraeteId: s.geraeteId,
      onStand: function (st) { var neu = schluessel(st); s.stand = st; if (!st.ich) { senden('/api/anmelden', { name: s.name }); } if (neu !== s.letzterStand) { s.letzterStand = neu; zeigen(); } },
      onStatus: function (v) { s.verbunden = v; leisteZeigen(); },
      onFehler: function (g) {
        try { localStorage.removeItem(SPEICHER); } catch (e) { /* egal */ }
        s.check = null;
        anmeldung(g === 'entfernt' ? 'Sie wurden von der Lehrkraft entfernt.' : 'Die Stunde ist beendet oder der Raum ist abgelaufen. Scannen Sie den QR-Code am Beamer neu.');
      },
    });
  }

  /* ---------- Kopfzeile ---------- */
  function leisteZeigen() {
    leiste.hidden = false;
    var g = s.stand && s.stand.gruppe ? gruppeDaten(s.stand.gruppe.buchstabe) : null;
    leiste.innerHTML = '';
    leiste.appendChild(el('span', { class: 'wer', text: s.name }));
    if (g) leiste.appendChild(el('span', { class: 'chip', style: 'background:' + g.farbe, text: g.emoji + ' Gruppe ' + g.id }));
    leiste.appendChild(el('span', { class: 'punkt ' + (s.verbunden ? 'an' : 'aus'), title: s.verbunden ? 'verbunden' : 'Verbindung unterbrochen' }));
  }

  function uhr(ziel) {
    clearInterval(uhrTimer);
    var u = s.stand && s.stand.uhr;
    if (!u) return null;
    var span = el('p', { class: 'uhr' });
    function tick() {
      var rest = Math.max(0, u.start + u.dauer - jetzt());
      var m = Math.floor(rest / 60000), sek = Math.floor(rest / 1000) % 60;
      span.textContent = '⏱ ' + m + ':' + (sek < 10 ? '0' : '') + sek + (rest === 0 ? ' – Zeit ist um' : '');
    }
    tick(); uhrTimer = setInterval(tick, 1000);
    return span;
  }

  /* ---------- Bildschirme ---------- */
  function zeigen() {
    leisteZeigen();
    var st = s.stand;
    app.innerHTML = '';
    if (!st) { app.appendChild(el('p', { class: 'hinweis', text: 'Verbinde …' })); return; }
    var f = st.folie;
    if (f === 'willkommen') return warte('Sie sind dabei ✓', 'Gleich werden die Gruppen eingeteilt. Schauen Sie nach vorne.');
    if (f === 'einstieg') return einstieg();
    if (f === 'gruppen' || f === 'arbeit') return gruppenablauf();
    if (f === 'vortrag') return vortrag();
    if (f === 'kriterien' || f === 'kommunikation') return warte('👀 Schauen Sie nach vorne', 'Füllen Sie den Merkkasten auf dem Mitschreibblatt aus.');
    if (f === 'einzel') return warte('📄 Einzelaufgabe auf Papier', 'Legen Sie das Handy umgedreht weg. Bearbeiten Sie die Aufgabe allein und ohne Unterlagen.', true);
    if (f === 'ende') return warte('Danke! 👋', 'Die Stunde ist beendet. Sie können die Seite schließen.');
    warte('👀 Schauen Sie nach vorne', '');
  }

  function warte(titel, text, mitUhr) {
    app.appendChild(el('section', { class: 'karte mitte' }, [el('h2', { text: titel }), text ? el('p', { text: text }) : null, mitUhr ? uhr() : null]));
  }

  function einstieg() {
    var karte = el('section', { class: 'karte' }, [el('h2', { text: 'Notfall, MANV oder Katastrophe?' }), el('p', { class: 'klein', text: 'Tippen Sie zu jedem Ereignis Ihre Vermutung an. Falsch liegen ist erlaubt!' })]);
    K.einstieg.forEach(function (e) {
      var zeile = el('div', { class: 'ereignis' }, [el('p', { text: e.text })]);
      var knoepfe = el('div', { class: 'wahl' });
      ['N', 'G', 'K'].forEach(function (a) {
        knoepfe.appendChild(el('button', { class: s.einstieg[e.id] === a ? 'gewaehlt' : '', text: K.antworten[a], onclick: function () {
          if (s.einstiegGesendet) return;
          s.einstieg[e.id] = a; speichern(); zeigen();
        } }));
      });
      zeile.appendChild(knoepfe); karte.appendChild(zeile);
    });
    var alle = K.einstieg.every(function (e) { return s.einstieg[e.id]; });
    if (s.einstiegGesendet) karte.appendChild(el('p', { class: 'ok', text: '✓ Abgeschickt – schauen Sie nach vorne.' }));
    else karte.appendChild(el('button', { class: 'gross', text: 'Abschicken', disabled: alle ? null : 'disabled', onclick: function () {
      senden('/api/stimme', { antworten: s.einstieg }).then(function (x) { if (x.status === 200) { s.einstiegGesendet = true; speichern(); zeigen(); } });
    } }));
    if (!alle) karte.lastChild.disabled = true;
    app.appendChild(karte);
  }

  function mitgliederListe(gr) {
    var ul = el('ul', { class: 'mitglieder' });
    gr.mitglieder.forEach(function (m) {
      var zeichen = m.check === 'fertig' ? '✅' : m.check === 'ohne' ? '📵' : m.check === 'arbeitet' ? '⏳' : m.check === 'pause' ? '📖' : '⬜';
      ul.appendChild(el('li', { class: m.ich ? 'ich' : '' }, [zeichen + ' ' + m.name + (m.ich ? ' (Sie)' : '')]));
    });
    return ul;
  }

  function gruppenablauf() {
    var gr = s.stand.gruppe;
    if (!gr) return warte('Noch keine Gruppe', s.stand.folie === 'gruppen' ? 'Gleich teilt die Lehrkraft die Gruppen ein.' : 'Sie sind noch in keiner Gruppe. Melden Sie sich bei der Lehrkraft.');
    var g = gruppeDaten(gr.buchstabe), st = gr.status;
    var kopf = el('section', { class: 'gruppenkopf', style: 'background:' + g.farbe }, [el('div', { class: 'gross-emoji', text: g.emoji }), el('div', {}, [el('p', { class: 'buchstabe', text: 'Gruppe ' + g.id }), el('p', { class: 'thema', text: g.titel })])]);
    app.appendChild(kopf);
    var karte = el('section', { class: 'karte' });
    app.appendChild(karte);
    var schritte = el('ol', { class: 'schritte' }, [
      el('li', { class: st.abgeholt ? 'erledigt' : 'jetzt', text: '📄 Blätter abholen' }),
      el('li', { class: st.fertig ? 'erledigt' : st.abgeholt ? 'jetzt' : '', text: '✍️ Blatt bearbeiten' }),
      el('li', { class: meinCheckFertig() ? 'erledigt' : st.fertig ? 'jetzt' : '', text: '📱 Handy-Check' }),
      el('li', { class: st.bereit ? 'erledigt' : meinCheckFertig() ? 'jetzt' : '', text: '🎤 Bereit' }),
    ]);
    karte.appendChild(schritte);
    if (!st.abgeholt) {
      karte.appendChild(el('h2', { text: 'Holen Sie Ihr Blatt ab' }));
      karte.appendChild(el('p', { html: 'Eine Person geht nach vorne zum Pult und holt <b>für jede Person ein Blatt</b> „Gruppe ' + g.id + ' ' + g.emoji + ' ' + fett(g.titel) + '“.' }));
      karte.appendChild(mitgliederListe(gr));
      karte.appendChild(el('button', { class: 'gross', text: '✓ Wir haben die Blätter', onclick: function () { aktion('abgeholt'); } }));
      return;
    }
    if (!st.fertig) {
      karte.appendChild(el('h2', { text: 'Bearbeiten Sie Ihr Blatt' }));
      karte.appendChild(el('p', { text: 'Lesen Sie Situation und Info gemeinsam. Bearbeiten Sie die Aufgaben 1–3 zusammen – alle schreiben mit.' }));
      var u = uhr(); if (u) karte.appendChild(u);
      karte.appendChild(mitgliederListe(gr));
      if (!s.bestaetigen) karte.appendChild(el('button', { class: 'gross', text: 'Unser Blatt ist fertig', onclick: function () { s.bestaetigen = true; zeigen(); } }));
      else karte.appendChild(el('div', { class: 'frage-bestaetigen' }, [
        el('p', { html: '<b>Sind die Aufgaben 1, 2 und 3 bei allen fertig?</b>' }),
        el('button', { class: 'gross', text: 'Ja, alle fertig', onclick: function () { s.bestaetigen = false; aktion('fertig'); } }),
        el('button', { class: 'zweit', text: 'Noch nicht', onclick: function () { s.bestaetigen = false; zeigen(); } }),
      ]));
      return;
    }
    if (!meinCheckFertig()) return checkZeigen(karte, g);
    // Check geschafft
    karte.appendChild(vortragskarte(g, st.bereit ? '🎤 Sie sind bereit!' : '🎤 Bereiten Sie den Kurzvortrag vor'));
    karte.appendChild(mitgliederListe(gr));
    var alleDurch = gr.mitglieder.every(function (m) { return m.check === 'fertig' || m.check === 'ohne'; });
    if (!st.bereit) {
      karte.appendChild(el('button', { class: 'gross', text: 'Wir sind bereit', disabled: alleDurch ? null : 'disabled', onclick: function () { aktion('bereit'); } }));
      if (!alleDurch) { karte.lastChild.disabled = true; karte.appendChild(el('p', { class: 'klein', text: 'Der Knopf geht, sobald alle in Ihrer Gruppe den Check geschafft haben. Helfen Sie sich gegenseitig beim Nachlesen – aber nicht beim Antworten!' })); }
    } else {
      karte.appendChild(el('p', { class: 'ok', text: '✓ Warten Sie auf die Präsentationsrunde.' }));
    }
    app.appendChild(zusatzKarte());
  }

  function vortragskarte(g, titel) {
    var k = el('div', { class: 'vortrag' }, [el('h2', { text: titel }), el('p', { class: 'klein', text: 'Sprechen Sie 1–2 Minuten. Jede Person sagt mindestens einen Satz. Ihre Stichworte stehen auf dem Blatt.' })]);
    var ol = el('ol');
    K.vortrag.forEach(function (v) { ol.appendChild(el('li', { text: v })); });
    k.appendChild(ol);
    return k;
  }

  function aktion(typ) {
    senden('/api/aktion', { typ: typ, wert: true }).then(function (x) { if (x.status === 200 && x.d.ok) { s.stand = x.d; zeigen(); } });
  }

  function vortrag() {
    var gr = s.stand.gruppe, v = s.stand.vortrag || {};
    var aktuell = v.aktuell ? gruppeDaten(v.aktuell) : null;
    if (gr && aktuell && aktuell.id === gr.buchstabe) {
      var g = gruppeDaten(gr.buchstabe);
      app.appendChild(el('section', { class: 'gruppenkopf', style: 'background:' + g.farbe }, [el('div', { class: 'gross-emoji', text: '🎤' }), el('div', {}, [el('p', { class: 'buchstabe', text: 'Sie sind dran!' }), el('p', { class: 'thema', text: 'Gruppe ' + g.id + ': ' + g.titel })])]));
      var k = el('section', { class: 'karte' }); k.appendChild(vortragskarte(g, 'Ihr Kurzvortrag')); app.appendChild(k);
      return;
    }
    if (!aktuell) return warte('🎤 Präsentationsrunde', 'Gleich beginnen die Kurzvorträge. Legen Sie das Mitschreibblatt bereit.');
    warte(aktuell.emoji + ' Gruppe ' + aktuell.id + ' präsentiert', aktuell.titel + ' – hören Sie zu und notieren Sie Stichworte auf dem Mitschreibblatt.');
  }

  /* ---------- Handy-Check ---------- */
  function meinCheckFertig() { return !!(s.check && s.check.status === 'fertig' && s.check.gruppe === (s.stand.gruppe && s.stand.gruppe.buchstabe)); }

  function checkNeu(g, neu) {
    s.check = { gruppe: g.id, fragen: mischen(g.check).map(function (q) { return { id: q.id, f: q.f, a: q.a, r: q.r, reihe: mischen([0, 1, 2].slice(0, q.a.length)) }; }), i: 0, leben: K.schutz.leben, fehler: (s.check && s.check.gruppe === g.id ? s.check.fehler : []) || [], status: 'start', neu: neu || 0, warnungen: 0, pauseBis: 0, rueck: null, gezeigt: 0 };
    speichern();
  }

  function melden() {
    var c = s.check;
    var status = c.status === 'fertig' ? 'fertig' : c.status === 'pause' || c.status === 'warnpause' ? 'pause' : c.status === 'start' ? 'offen' : 'arbeitet';
    senden('/api/melden', { name: s.name, check: { stand: c.i, gesamt: c.fragen.length, status: status, leben: Math.max(0, c.leben), neu: c.neu }, fehler: c.fehler.slice(0, 10) }).catch(function () { /* nächste Meldung holt es nach */ });
  }

  function lesezeit(q) {
    var w = (q.f + ' ' + q.a.join(' ')).split(/\s+/).length;
    return Math.min(K.schutz.maxSek, K.schutz.minSek + K.schutz.jeWortSek * w) * 1000;
  }

  function checkZeigen(karte, g) {
    if (!s.check || s.check.gruppe !== g.id) checkNeu(g, 0);
    var c = s.check;
    var herzen = el('p', { class: 'herzen', text: '❤️'.repeat(Math.max(0, c.leben)) + '🤍'.repeat(Math.max(0, K.schutz.leben - Math.max(0, c.leben))) + '   Frage ' + Math.min(c.i + 1, c.fragen.length) + ' von ' + c.fragen.length });
    if (c.status === 'start') {
      karte.appendChild(el('h2', { text: '📱 Handy-Check – allein!' }));
      karte.appendChild(el('p', { html: 'Fünf Fragen zu Ihrem Blatt. <b>Lösen Sie den Check allein.</b> Sie dürfen auf Ihr Blatt schauen. Sie haben <b>2 Leben</b>. Beim dritten Fehler kommt eine Lesepause, dann geht es von vorne los.' }));
      karte.appendChild(el('button', { class: 'gross', text: 'Check starten', onclick: function () { c.status = 'frage'; c.gezeigt = Date.now(); speichern(); melden(); zeigen(); } }));
      return;
    }
    if (c.status === 'pause' || c.status === 'warnpause') {
      var rest = Math.ceil((c.pauseBis - Date.now()) / 1000);
      if (rest <= 0) {
        if (c.status === 'pause') checkNeu(g, c.neu + 1); else { c.status = 'frage'; c.warnungen = 0; c.gezeigt = Date.now(); }
        s.check.status = s.check.status === 'start' ? 'frage' : s.check.status; s.check.gezeigt = Date.now();
        speichern(); melden(); return zeigen();
      }
      karte.appendChild(el('h2', { text: c.status === 'pause' ? '📖 Lesepause' : '✋ Kurze Pause' }));
      karte.appendChild(el('p', { text: c.status === 'pause' ? 'Lesen Sie Ihr Blatt noch einmal genau – vor allem die Situation und die Info. Danach beginnt der Check von vorn.' : 'Sie haben zu schnell getippt. Lesen Sie Fragen und Antworten in Ruhe.' }));
      karte.appendChild(el('p', { class: 'uhr', text: '⏱ ' + rest + ' s' }));
      setTimeout(function () { if (s.check === c) zeigen(); }, 1000);
      return;
    }
    if (c.status === 'fertig') return zeigen();
    var q = c.fragen[c.i];
    karte.appendChild(herzen);
    karte.appendChild(el('h2', { class: 'frage', text: q.f }));
    var gesperrt = c.rueck && c.rueck.bis > Date.now();
    q.reihe.forEach(function (idx) {
      karte.appendChild(el('button', { class: 'antwort', text: q.a[idx], disabled: gesperrt ? 'disabled' : null, onclick: function () { antworten(g, idx); } }));
      if (gesperrt) karte.lastChild.disabled = true;
    });
    if (c.rueck) {
      karte.appendChild(el('p', { class: c.rueck.art, text: c.rueck.text }));
      if (gesperrt) setTimeout(function () { if (s.check === c) zeigen(); }, c.rueck.bis - Date.now() + 50);
    }
  }

  function antworten(g, idx) {
    var c = s.check, q = c.fragen[c.i];
    if (Date.now() - c.gezeigt < lesezeit(q)) {
      c.warnungen++;
      if (c.warnungen >= K.schutz.warnungen) { c.status = 'warnpause'; c.pauseBis = Date.now() + K.schutz.warnPauseSek * 1000; c.rueck = null; }
      else c.rueck = { art: 'warnung', text: '✋ Zu schnell! Lesen Sie Frage und Antworten genau. Diese Antwort zählt nicht.', bis: 0 };
      speichern(); melden(); return zeigen();
    }
    if (idx === q.r) {
      c.i++; c.rueck = null;
      if (c.i >= c.fragen.length) { c.status = 'fertig'; speichern(); melden(); return zeigen(); }
      c.rueck = { art: 'ok', text: '✓ Richtig!', bis: 0 };
      c.gezeigt = Date.now();
      speichern(); melden(); return zeigen();
    }
    if (c.fehler.indexOf(q.id) < 0) c.fehler.push(q.id);
    c.leben--;
    if (c.leben < 0) { c.status = 'pause'; c.pauseBis = Date.now() + K.schutz.lesepauseSek * 1000; c.rueck = null; speichern(); melden(); return zeigen(); }
    q.reihe = mischen(q.reihe);
    c.rueck = { art: 'falsch', text: '✗ Leider falsch. Lesen Sie auf Ihrem Blatt nach (Situation und Info) und versuchen Sie es noch einmal.', bis: Date.now() + K.schutz.sperreNachFehlerSek * 1000 };
    c.gezeigt = Date.now() + K.schutz.sperreNachFehlerSek * 1000;
    speichern(); melden(); zeigen();
  }

  /* ---------- Für die Schnellen ---------- */
  function zusatzKarte() {
    var k = el('section', { class: 'karte zusatz' });
    if (!s.zusatz) {
      k.appendChild(el('h2', { text: '⭐ Für die Schnellen (freiwillig)' }));
      k.appendChild(el('p', { text: 'Zusatzfragen zu allen Krisen. Bisher richtig: ' + s.extra }));
      k.appendChild(el('button', { class: 'zweit', text: 'Zusatzfragen starten', onclick: function () { s.zusatz = { fragen: mischen(K.zusatz).map(function (q) { return { f: q.f, a: q.a, r: q.r, reihe: mischen([0, 1, 2]) }; }), i: 0, rueck: null }; zeigen(); } }));
      return k;
    }
    var z = s.zusatz;
    if (z.i >= z.fragen.length) {
      k.appendChild(el('h2', { text: '⭐ Alle Zusatzfragen geschafft!' }));
      k.appendChild(el('button', { class: 'zweit', text: 'Noch einmal', onclick: function () { s.zusatz = null; zeigen(); } }));
      return k;
    }
    var q = z.fragen[z.i];
    k.appendChild(el('p', { class: 'klein', text: '⭐ Zusatzfrage ' + (z.i + 1) + ' von ' + z.fragen.length + ' · richtig: ' + s.extra }));
    k.appendChild(el('h2', { class: 'frage', text: q.f }));
    q.reihe.forEach(function (idx) {
      k.appendChild(el('button', { class: 'antwort', text: q.a[idx], onclick: function () {
        if (idx === q.r) { if (!z.rueck || z.rueck.art !== 'falsch') { s.extra++; senden('/api/melden', { name: s.name, extra: s.extra }).catch(function () {}); } z.i++; z.rueck = { art: 'ok', text: '✓ Richtig!' }; }
        else z.rueck = { art: 'falsch', text: '✗ Leider falsch – noch einmal.' };
        speichern(); zeigen();
      } }));
    });
    if (z.rueck) k.appendChild(el('p', { class: z.rueck.art, text: z.rueck.text }));
    return k;
  }

  /* ---------- Start ---------- */
  var alt = laden();
  var urlRaum = new URLSearchParams(location.search).get('raum');
  if (alt && (!urlRaum || urlRaum === alt.raum)) {
    s.raum = alt.raum; s.geraeteId = alt.geraeteId; s.name = alt.name; s.check = alt.check || null; s.extra = alt.extra || 0; s.einstieg = alt.einstieg || {}; s.einstiegGesendet = !!alt.einstiegGesendet;
    verbinden(); zeigen();
  } else {
    if (alt) s.geraeteId = alt.geraeteId;
    anmeldung('');
  }
})();
