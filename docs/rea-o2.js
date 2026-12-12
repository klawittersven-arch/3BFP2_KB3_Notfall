/* AB 3 „Für die Schnellen“: zwei Gefahren-Suchbilder, danach der Flowmeter-Simulator.
 * Herzen wie gewohnt: Fehltipp bzw. falsche Entscheidung kostet ein Herz; ohne Herzen 15 s Lesepause, dann
 * beginnt der aktuelle Teil von vorn. Fortschritt geht an den Beamer (teil: 'o2'). */
import { O2 } from './rea-inhalte.js';

let h = null;          // Helfer vom Handy: app, el, melden, lesezeit, mischen, schluessel
let o = null;          // Stand
let timer = null;

function gesamt() { return O2.suchbilder.reduce((n, s) => n + s.gefahren.length, 0) + O2.flow.faelle.length; }
function stand() {
  let n = 0;
  for (const s of O2.suchbilder) n += (o.gefunden[s.id] || []).length;
  return n + o.fall;
}
function sichern() { try { localStorage.setItem(h.schluessel, JSON.stringify(o)); } catch (e) { /* egal */ } }
function laden() { try { return JSON.parse(localStorage.getItem(h.schluessel) || 'null'); } catch (e) { return null; } }
function neu() { return { teil: 0, gefunden: {}, herzen: O2.herzen, pauseBis: 0, fall: 0, fertig: false, fehlerNeu: [] }; }
function melden(status) {
  const f = o.fehlerNeu.splice(0);
  h.melden({ teil: 'o2', stand: Math.min(stand(), 20), gesamt: Math.min(gesamt(), 20), herzen: Math.max(0, o.herzen), status, fehler: f });
}
function herzenText() { return '❤️'.repeat(Math.max(0, o.herzen)) + '🤍'.repeat(Math.max(0, O2.herzen - o.herzen)); }

export function o2Zeigen(helfer) {
  h = helfer;
  o = laden() || neu();
  if (!o.fehlerNeu) o.fehlerNeu = [];
  zeigen();
  melden(o.fertig ? 'fertig' : 'arbeitet');
}

function herzWeg(fehlerId) {
  o.herzen--;
  if (fehlerId) o.fehlerNeu.push(fehlerId);
  try { if (navigator.vibrate) navigator.vibrate(200); } catch (e) { /* egal */ }
  if (o.herzen <= 0) {
    o.pauseBis = Date.now() + 15000;
    sichern(); melden('pause');
    return true;
  }
  sichern(); melden('arbeitet');
  return false;
}

function zeigen() {
  clearInterval(timer);
  const { app, el } = h;
  app.innerHTML = '';
  app.appendChild(el('h1', { text: O2.titel, style: 'font-size:22px;margin:8px 0 0' }));
  if (o.pauseBis > Date.now()) return pause();
  if (o.fertig) {
    app.appendChild(el('section', { class: 'karte mitte' }, [
      el('div', { class: 'gross-emoji', text: '🎉' }), el('h2', { text: 'Alles geschafft!' }),
      el('p', { text: 'Sie kennen die Gefahren bei Sauerstoff und können den Fluss nach Anordnung einstellen.' }),
    ]));
    return;
  }
  if (o.teil < O2.suchbilder.length) return suchbild(O2.suchbilder[o.teil]);
  return flow();
}

function pause() {
  const { app, el } = h;
  const zahl = el('div', { class: 'gross-zahl' });
  app.appendChild(el('section', { class: 'karte' }, [el('div', { class: 'pause' }, [el('div', { text: '⏸️ Lesepause' }), zahl, el('p', { text: 'Keine Herzen mehr. Schauen Sie gleich genauer hin – dieser Teil beginnt von vorn.' })])]));
  const tick = () => {
    const rest = o.pauseBis - Date.now();
    if (rest <= 0) {
      clearInterval(timer);
      o.pauseBis = 0; o.herzen = O2.herzen;
      if (o.teil < O2.suchbilder.length) o.gefunden[O2.suchbilder[o.teil].id] = [];
      else o.flowStand = null;
      sichern(); melden('arbeitet'); zeigen();
      return;
    }
    zahl.textContent = Math.ceil(rest / 1000);
  };
  tick(); timer = setInterval(tick, 250);
}

/* ---------- Suchbild ---------- */
function suchbild(sb) {
  const { app, el } = h;
  const gefunden = o.gefunden[sb.id] || (o.gefunden[sb.id] = []);
  const sek = el('section', { class: 'karte' });
  app.appendChild(sek);
  sek.appendChild(el('div', { class: 'fortschritt' }, [el('span', { text: sb.titel + ' · ' + gefunden.length + ' von ' + sb.gefahren.length }), el('span', { class: 'herzen', text: herzenText() })]));
  sek.appendChild(el('p', { style: 'margin:4px 0 8px', text: sb.text }));
  const rahmen = el('div', { style: 'position:relative;touch-action:manipulation;user-select:none;-webkit-user-select:none' });
  const bild = el('img', { src: sb.bild, alt: '', style: 'width:100%;display:block;border-radius:10px' });
  rahmen.appendChild(bild);
  for (const g of sb.gefahren) {
    if (!gefunden.includes(g.id)) continue;
    const [x1, y1, x2, y2] = g.r;
    rahmen.appendChild(el('div', { style: 'position:absolute;left:' + x1 + '%;top:' + y1 + '%;width:' + (x2 - x1) + '%;height:' + (y2 - y1) + '%;border:3px solid #2E8B57;border-radius:12px;background:rgba(46,139,87,.15);pointer-events:none' }));
  }
  sek.appendChild(rahmen);
  const info = el('div', { class: 'rueck', hidden: true });
  sek.appendChild(info);
  // neueste Funde oben
  const liste = el('ul', { class: 'feed', style: 'margin-top:8px' }, gefunden.slice().reverse().map((id) => sb.gefahren.find((g) => g.id === id)).filter(Boolean).map((g) => el('li', { class: 'ok', text: '✔ ' + g.name + ': ' + g.warum })));
  sek.appendChild(liste);
  if (gefunden.length >= sb.gefahren.length) {   // z. B. nach dem Neuladen: sofort weiter
    setTimeout(weiterNachSuchbild, 0);
    return;
  }
  let gesperrt = false;
  rahmen.addEventListener('click', (ev) => {
    if (gesperrt) return;
    const b = bild.getBoundingClientRect();
    const x = 100 * (ev.clientX - b.left) / b.width, y = 100 * (ev.clientY - b.top) / b.height;
    const drin = (r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
    const g = sb.gefahren.find((q) => [q.r].concat(q.rs || []).some(drin));
    if (g && gefunden.includes(g.id)) { info.hidden = false; info.className = 'rueck gut'; info.textContent = 'Schon gefunden: ' + g.name; return; }
    if (g) {
      gefunden.push(g.id); sichern(); melden('arbeitet');
      try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) { /* egal */ }
      if (gefunden.length < sb.gefahren.length) { zeigen(); return; }
      // Alle gefunden: kurz zeigen, dann automatisch weiter
      gesperrt = true;
      zeigenFertig(sb, g);
      return;
    }
    // Fehltipp: kurz markieren, Herz weg
    const punkt = el('div', { style: 'position:absolute;left:calc(' + x + '% - 14px);top:calc(' + y + '% - 14px);width:28px;height:28px;border-radius:50%;border:3px solid #C0392B;background:rgba(192,57,43,.25);pointer-events:none' });
    rahmen.appendChild(punkt);
    gesperrt = true;
    setTimeout(() => { punkt.remove(); gesperrt = false; }, 900);
    if (herzWeg(sb.id + '_leer')) { zeigen(); return; }
    info.hidden = false; info.className = 'rueck schlecht'; info.textContent = 'Hier ist keine Gefahr. −1 Herz';
    sek.querySelector('.herzen').textContent = herzenText();
  });
}

function weiterNachSuchbild() {
  clearTimeout(timer);
  o.teil++; o.herzen = O2.herzen; sichern(); melden('arbeitet');
  zeigen(); window.scrollTo(0, 0);
}
function zeigenFertig(sb, letzte) {
  const { app, el } = h;
  const naechstes = o.teil + 1 < O2.suchbilder.length ? 'Gleich kommt das nächste Suchbild …' : 'Gleich kommt das Flowmeter. Halten Sie das Handy dafür wieder hochkant.';
  app.innerHTML = '';
  app.appendChild(el('h1', { text: O2.titel, style: 'font-size:22px;margin:8px 0 0' }));
  app.appendChild(el('section', { class: 'karte mitte' }, [
    el('div', { class: 'gross-emoji', text: '🎉' }),
    el('h2', { text: 'Alle ' + sb.gefahren.length + ' Gefahren gefunden!' }),
    el('div', { class: 'rueck gut', style: 'text-align:left' }, [el('b', { text: '✔ ' + letzte.name }), document.createTextNode(letzte.warum)]),
    el('p', { class: 'klein', text: naechstes }),
  ]));
  window.scrollTo(0, 0);
  timer = setTimeout(weiterNachSuchbild, Math.max(3000, h.lesezeit(letzte.warum)));
}

/* ---------- Flowmeter ---------- */
function ziel(f, fluss) { return Math.min(99, Math.round(f.basis + f.plus * fluss)); }

function flow() {
  const { app, el } = h;
  if (o.fall >= O2.flow.faelle.length) { o.fertig = true; sichern(); melden('fertig'); zeigen(); return; }
  const f = O2.flow.faelle[o.fall];
  if (!o.flowStand || o.flowStand.id !== f.id) o.flowStand = { id: f.id, fluss: f.start, spo2: ziel(f, f.start) };
  const st = o.flowStand;
  // Nur sichtbar, wenn das Handy noch quer gehalten wird (vom Suchbild)
  app.appendChild(el('div', { class: 'nur-quer', text: '📱 Bitte halten Sie das Handy jetzt wieder hochkant – dann ist das Flowmeter übersichtlicher.' }));
  const sek = el('section', { class: 'karte' });
  app.appendChild(sek);
  sek.appendChild(el('div', { class: 'fortschritt' }, [el('span', { text: 'Flowmeter · Fall ' + (o.fall + 1) + ' von ' + O2.flow.faelle.length }), el('span', { class: 'herzen', text: herzenText() })]));
  if (o.fall === 0) sek.appendChild(el('img', { class: 'bildkarte', src: 'bilder/rea/o2_kraus.jpg', alt: '' }));
  sek.appendChild(el('p', { style: 'margin:4px 0', html: '<b>' + f.patient + '</b>' }));
  sek.appendChild(el('div', { class: 'aed', style: 'background:#1F4E78;color:#fff;font-family:inherit', html: '📋 <b>Ärztliche Anordnung:</b> Sauerstoff über Nasenbrille, <b>' + f.min + '–' + f.max + ' l/min</b>, Zielbereich SpO₂ <b>' + f.zielVon + '–' + f.zielBis + ' %</b>' }));
  sek.appendChild(el('p', { class: 'klein', text: O2.flow.text }));
  // Anzeige: Flowmeter + Sättigung
  const kugel = el('div', { style: 'position:absolute;left:50%;width:26px;height:26px;margin-left:-13px;border-radius:50%;background:#2E8B57;transition:bottom .4s' });
  const rohr = el('div', { style: 'position:relative;width:46px;height:200px;border:3px solid #5B6B77;border-radius:23px;background:linear-gradient(#fff,#E3ECF5);margin:0 auto' }, [kugel]);
  const skala = el('div', { style: 'position:absolute;left:52px;top:0;height:200px;font-size:12px;color:#5B6B77' });
  for (let l = 0; l <= 6; l++) skala.appendChild(el('div', { style: 'position:absolute;bottom:' + (8 + l * 30) + 'px;white-space:nowrap', text: '— ' + l }));
  const rohrBox = el('div', { style: 'position:relative;width:110px' }, [rohr, skala]);
  const flussText = el('div', { style: 'text-align:center;font-weight:800;font-size:22px;margin-top:6px' });
  const spo2 = el('div', { class: 'freq' });
  const anzeige = el('div', { style: 'display:flex;align-items:center;justify-content:space-around;gap:10px;margin:10px 0' }, [
    el('div', {}, [rohrBox, flussText]),
    el('div', { style: 'text-align:center' }, [el('div', { class: 'klein', text: 'Sättigung (SpO₂)' }), spo2]),
  ]);
  sek.appendChild(anzeige);
  const minus = el('button', { class: 'zweit', style: 'flex:1;font-size:22px', text: '− 0,5' });
  const plus = el('button', { class: 'zweit', style: 'flex:1;font-size:22px', text: '+ 0,5' });
  sek.appendChild(el('div', { class: 'zweiknopf' }, [minus, plus]));
  const info = el('div', { class: 'rueck', hidden: true });
  const ok = el('button', { class: 'gross', text: '✔ So lassen – Zielbereich erreicht' });
  const arzt = el('button', { class: 'zweit', text: '📞 Ärztin informieren' });
  sek.appendChild(info); sek.appendChild(ok); sek.appendChild(arzt);

  function malen() {
    kugel.style.bottom = (8 + Math.min(6, st.fluss) * 30 - 13 + 13) + 'px';
    flussText.textContent = String(st.fluss).replace('.', ',') + ' l/min';
    const z = st.spo2;
    spo2.className = 'freq ' + (z >= f.zielVon && z <= f.zielBis ? 'gruen' : 'orange');
    spo2.innerHTML = z + ' %<small>Ziel: ' + f.zielVon + '–' + f.zielBis + ' %</small>';
  }
  function aendern(d) {
    const neu = Math.round((st.fluss + d) * 2) / 2;
    if (neu < 0 || neu > 6) return;
    st.fluss = neu; sichern(); malen();
  }
  minus.addEventListener('click', () => aendern(-0.5));
  plus.addEventListener('click', () => aendern(0.5));
  // Sättigung nähert sich langsam dem neuen Wert
  timer = setInterval(() => {
    const z = ziel(f, st.fluss);
    if (st.spo2 !== z) { st.spo2 += st.spo2 < z ? 1 : -1; sichern(); malen(); }
  }, 600);
  function falsch(text) {
    info.hidden = false; info.className = 'rueck schlecht'; info.innerHTML = '';
    info.appendChild(el('b', { text: '✘ ' + text }));
    info.appendChild(document.createTextNode('Tipp: ' + f.tipp));
    if (herzWeg(f.id)) { zeigen(); return; }
    sek.querySelector('.herzen').textContent = herzenText();
  }
  function richtig(text) {
    info.hidden = false; info.className = 'rueck gut'; info.innerHTML = '';
    info.appendChild(el('b', { text: '✔ Richtig!' })); info.appendChild(document.createTextNode(text));
    ok.disabled = true; arzt.disabled = true; minus.disabled = true; plus.disabled = true;
    const weiter = el('button', { class: 'gross', text: o.fall + 1 < O2.flow.faelle.length ? 'Nächster Fall' : 'Fertig', onclick: () => { o.fall++; o.flowStand = null; sichern(); melden(o.fall >= O2.flow.faelle.length ? 'fertig' : 'arbeitet'); zeigen(); window.scrollTo(0, 0); } });
    sek.appendChild(weiter);
  }
  ok.addEventListener('click', () => {
    if (st.spo2 !== ziel(f, st.fluss)) { info.hidden = false; info.className = 'rueck'; info.style.background = '#FFF2CC'; info.textContent = 'Warten Sie, bis sich die Sättigung eingestellt hat.'; return; }
    if (st.fluss > f.max) return falsch('Das ist mehr Sauerstoff als angeordnet. ');
    if (st.fluss < f.min) return falsch('Das ist weniger als angeordnet. ');
    if (f.loesung === 'arzt') return falsch('Der Zielbereich ist nicht erreicht – so dürfen Sie es nicht lassen. ');
    if (st.spo2 < f.zielVon || st.spo2 > f.zielBis) return falsch('Die Sättigung liegt nicht im Zielbereich. ');
    richtig(' Fluss ' + String(st.fluss).replace('.', ',') + ' l/min, SpO₂ ' + st.spo2 + ' % – im Zielbereich und wie angeordnet.');
  });
  arzt.addEventListener('click', () => {
    if (f.loesung !== 'arzt') return falsch('Den Zielbereich erreichen Sie selbst – innerhalb der Anordnung. ');
    if (st.fluss > f.max) return falsch('Sie haben mehr Sauerstoff gegeben als angeordnet. ');
    if (st.fluss < f.max || st.spo2 !== ziel(f, st.fluss)) return falsch('Erst innerhalb der Anordnung ausprobieren: Stellen Sie die höchste angeordnete Menge ein und warten Sie ab. ');
    richtig(' Mit ' + f.max + ' l/min ist der Zielbereich nicht erreichbar. Mehr ist nicht angeordnet – also die Ärztin informieren.');
  });
  malen();
}
