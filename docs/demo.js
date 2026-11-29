/* Probestunde ohne Internet: Eine erfundene Klasse meldet sich an, arbeitet in Gruppen, löst den Handy-Check.
 * Gleiche Datenform wie der Worker (Beamer-Ansicht). Nur für beamer.html?demo=1 bzw. „Probestunde“. */
(function () {
  'use strict';
  var NAMEN = ['Aylin K.', 'Ben S.', 'Chiara M.', 'Dawit T.', 'Elif Y.', 'Finn W.', 'Gizem A.', 'Hamza R.', 'Ilona P.', 'Jonas B.', 'Kateryna L.', 'Leon H.', 'Mariam S.', 'Nico F.', 'Olena D.', 'Paul G.', 'Rana E.', 'Sami O.', 'Tamara V.', 'Umut C.', 'Vanessa N.', 'Yusuf Z.', 'Zara Q.', 'Milan J.'];
  var VORRANG = ['A', 'C', 'E', 'B', 'F', 'D'];

  function mischen(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function zahl(n, themen) { var k = Math.max(1, Math.min(Math.round(n / 4), themen.length)); while (k > 1 && Math.floor(n / k) < 3) k--; return k; }

  function starten(anzahl, onStand) {
    var t0 = Date.now();
    var st = { folie: 'willkommen', schritt: 0, uhr: null, version: 1, themen: ['A', 'B', 'C', 'D', 'E', 'F'], vortrag: null };
    var leute = NAMEN.slice(0, anzahl).map(function (n, i) { return { id: 'demo' + (1000 + i), name: n, kommt: 800 + i * 350, check: null, fehler: [], extra: 0, tempo: 0.6 + Math.random() * 0.9, da: false }; });
    var gruppen = null, stimmen = { n: 0, fragen: {} }, ohne = [], gStart = {};

    function ansicht() {
      return { ok: true, typ: 'beamer', jetzt: Date.now(), raum: '0000', laeuftAb: t0 + 6 * 3600000, demo: true,
        stunde: JSON.parse(JSON.stringify(st)),
        geraete: leute.filter(function (p) { return p.da; }).map(function (p) { return { id: p.id, name: p.name, check: p.check, fehler: p.fehler, extra: p.extra, online: true }; }),
        ohne: ohne, gruppen: gruppen ? JSON.parse(JSON.stringify(gruppen)) : null, stimmen: stimmen };
    }
    function melden() { onStand(ansicht()); }

    function einteilen() {
      var ids = leute.filter(function (p) { return p.da; }).map(function (p) { return p.id; }).concat(ohne.map(function (o) { return o.id; }));
      var k = zahl(ids.length, st.themen);
      var bs = VORRANG.filter(function (b) { return st.themen.indexOf(b) >= 0; }).slice(0, k).sort();
      gruppen = { buchstaben: bs, mitglied: {}, status: {} };
      mischen(ids).forEach(function (id, i) { gruppen.mitglied[id] = bs[i % bs.length]; });
      bs.forEach(function (b) { gruppen.status[b] = { abgeholt: 0, fertig: 0, bereit: 0 }; gStart[b] = null; });
      leute.forEach(function (p) { p.check = null; p.fehler = []; });
    }

    function schritt() {
      var jetzt = Date.now();
      leute.forEach(function (p) { if (!p.da && jetzt - t0 > p.kommt) { p.da = true; if (gruppen && !gruppen.mitglied[p.id]) gruppen.mitglied[p.id] = gruppen.buchstaben[0]; } });
      if (st.folie === 'einstieg' && stimmen.n < leute.length && Math.random() < 0.5) {
        stimmen.n++;
        [['E1', 'N'], ['E2', 'G'], ['E3', 'K']].forEach(function (x) {
          stimmen.fragen[x[0]] = stimmen.fragen[x[0]] || { N: 0, G: 0, K: 0 };
          var a = Math.random() < 0.65 ? x[1] : ['N', 'G', 'K'][Math.floor(Math.random() * 3)];
          stimmen.fragen[x[0]][a]++;
        });
      }
      if (gruppen && (st.folie === 'arbeit' || st.folie === 'gruppen')) {
        gruppen.buchstaben.forEach(function (b) {
          var s = gruppen.status[b];
          if (!gStart[b]) gStart[b] = jetzt;
          var dt = (jetzt - gStart[b]) / 1000;
          if (!s.abgeholt && dt > 4 + Math.random() * 8) s.abgeholt = jetzt;
          if (st.folie !== 'arbeit') return;
          if (s.abgeholt && !s.fertig && dt > 25 + b.charCodeAt(0) % 5 * 6 + Math.random() * 10) s.fertig = jetzt;
          var ids = Object.keys(gruppen.mitglied).filter(function (id) { return gruppen.mitglied[id] === b; });
          if (s.fertig) ids.forEach(function (id) {
            var p = leute.filter(function (x) { return x.id === id; })[0];
            if (!p) return;
            if (!p.check) p.check = { stand: 0, gesamt: 5, status: 'offen', leben: 2, neu: 0 };
            var c = p.check;
            if (c.status === 'fertig') return;
            if (c.status === 'pause') { if (Math.random() < 0.15) { c.status = 'arbeitet'; c.stand = 0; c.leben = 2; c.neu++; } return; }
            if (Math.random() < 0.25 * p.tempo) {
              c.status = 'arbeitet';
              if (Math.random() < 0.18) { var q = b.toLowerCase() + (c.stand + 1); if (p.fehler.indexOf(q) < 0) p.fehler.push(q); c.leben--; if (c.leben < 0) c.status = 'pause'; }
              else { c.stand++; if (c.stand >= 5) c.status = 'fertig'; }
            }
          });
          var alle = ids.every(function (id) { var p = leute.filter(function (x) { return x.id === id; })[0]; return !p || (p.check && p.check.status === 'fertig'); });
          if (s.fertig && alle && !s.bereit && Math.random() < 0.2) s.bereit = jetzt;
          if (s.bereit) ids.forEach(function (id) { var p = leute.filter(function (x) { return x.id === id; })[0]; if (p && Math.random() < 0.1) p.extra++; });
        });
      }
      melden();
    }
    var timer = setInterval(schritt, 1200);
    setTimeout(melden, 50);

    return {
      lehrer: function (typ, d) {
        if (typ === 'folie') { st.folie = d.folie; st.schritt = d.schritt || 0; st.version++; }
        else if (typ === 'uhr') st.uhr = d.uhr ? { start: Date.now(), dauer: d.uhr.dauer } : null;
        else if (typ === 'themen') st.themen = d.themen;
        else if (typ === 'einteilen') { einteilen(); st.vortrag = null; }
        else if (typ === 'verschieben' && gruppen && gruppen.mitglied[d.id]) { var i = gruppen.buchstaben.indexOf(gruppen.mitglied[d.id]); gruppen.mitglied[d.id] = gruppen.buchstaben[(i + 1) % gruppen.buchstaben.length]; }
        else if (typ === 'status' && gruppen && gruppen.status[d.buchstabe]) { gruppen.status[d.buchstabe][d.feld] = d.wert ? Date.now() : 0; }
        else if (typ === 'vortrag') st.vortrag = { reihe: d.reihe, aktuell: d.aktuell };
        else if (typ === 'ohneHandy') { var id = 'oh' + Math.random().toString(36).slice(2, 12); ohne.push({ id: id, name: d.name }); if (gruppen) gruppen.mitglied[id] = gruppen.buchstaben[0]; }
        else if (typ === 'entfernen') { leute = leute.filter(function (p) { return p.id !== d.id; }); ohne = ohne.filter(function (o) { return o.id !== d.id; }); if (gruppen) delete gruppen.mitglied[d.id]; }
        var a = ansicht();
        setTimeout(function () { onStand(a); }, 30);
        return Promise.resolve({ status: 200, d: a });
      },
      stopp: function () { clearInterval(timer); },
    };
  }
  window.KB3Demo = { starten: starten };
})();
