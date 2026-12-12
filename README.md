# KB III – Notfallsituationen und Katastrophenmanagement · Themenblock 2 (3BFP2)

Beamer-Stunde mit Smartphone-App für **Woche 6: „Wer zuerst? – Entscheiden in der Krise“**
(Krise, Großschadensereignis/MANV, Katastrophe · Reihenfolge mit zwei Kriterien begründen · Kommunikation in der Krise).
Grundlage: Pflegias-Kopiervorlage „Gruppenarbeit Großschadensereignisse“ (Bd. 2), Situationen neu und in einfacher Sprache geschrieben.

| Adresse | wofür |
|---|---|
| https://kb3-notfall.klawittersven.workers.dev/beamer.html | **Beamer** (Laptop) – „Neuen Raum starten“ |
| …/beamer.html?demo=1 | Probestunde mit 24 erfundenen SuS (läuft ohne Server) |
| …/beamer.html?demo=20 | Probestunde mit 20 SuS (5 Gruppen, ohne D) |
| …/w6.html?raum=1234 | Handy – kommt über den QR-Code am Beamer (Raumcode steckt schon drin) |
| …/w6.html | Handy ohne QR-Code (Raumcode von Hand eingeben) |

## So läuft die Stunde

1. **Willkommen:** SuS scannen den QR-Code und geben Vorname + Anfangsbuchstaben des Nachnamens ein („Lea M.“).
   Auf der Folie kann man wählen: 6 Gruppen (A–F) oder 5 Gruppen ohne D (Hochwasser).
2. **Einstieg:** drei kurze Fälle am Handy – Notfall, MANV oder Katastrophe? Ergebnis → Auflösung.
3. **Gruppen:** „Gruppen zufällig einteilen“ (Vierergruppen; bei fehlenden SuS 3–5 Personen).
   Namen anklicken = in die nächste Gruppe schieben. Nachzügler kommen automatisch in die kleinste Gruppe.
4. **Gruppenarbeit (25 min):** Das Handy zeigt jeder Gruppe, welches Blatt sie vorne abholt.
   Fortschritt am Beamer je Gruppe: 📄 abgeholt → ✍️ Blatt fertig → 📱 Check (je Person) → 🎤 bereit.
   Die Lehrkraft kann jeden Schritt durch Anklicken setzen oder zurücknehmen.
   - **Handy-Check:** jede Person allein, 5 Fragen zum eigenen Blatt (nur mit dem bearbeiteten Blatt lösbar),
     Reihenfolge von Fragen und Antworten zufällig. Schutz gegen Raten wie im ILS: 2 Leben, beim 3. Fehler 20 s Lesepause
     und Neustart; zu schnelle Antworten (1 s + 0,15 s je Wort, höchstens 8 s) zählen nicht, nach 3 Warnungen 15 s Pause.
     Der Beamer zeigt rechts die häufigsten Fehler.
   - Danach **Vortragskarte** (①–③). „Wir sind bereit“ geht erst, wenn alle aus der Gruppe den Check geschafft haben.
     Wer wartet: freiwillige ⭐ Zusatzfragen.
5. **Kurzvorträge:** Reihenfolge auslosen, die Gruppe, die dran ist, steht groß am Beamer (Uhr 2 min) und bekommt
   „Sie sind dran!“ aufs Handy.
6. **Sicherung:** Kriterien und Regeln für die Kommunikation zum Aufdecken (Merkkästen auf dem Mitschreibblatt).
7. **Einzelaufgabe** „Rauch in der Tagespflege“ (KA-Format wie KA 2, Aufgabe 4.1, 10 min ohne Unterlagen), dann Musterlösung.

Tasten: **→ / Leertaste** weiter, **←** zurück, **Q** QR-Code groß, **Esc** schließen. Menü ☰: Folie wählen, Vollbild,
Namen verbergen, Angemeldete entfernen oder „ohne Handy“ hinzufügen, neuer Raum.

### 3BFP2/2 (45 min): auf zwei Wochen verteilt

- **Woche 6:** Anmeldung, Gruppen, Gruppenarbeit, Handy-Check, Vortrag vorbereiten. Der Beamer-Laptop speichert die
  Gruppen (im Browser).
- **Woche 7:** Auf **demselben Laptop und Browser** beamer.html öffnen → „🎤 Präsentationsrunde starten“ (Kasten „Woche 7“ auf der Startseite).
  Kurzvorträge, Sicherung, Einzelaufgabe laufen dann ohne Server und ohne Handys.

### Wenn WLAN oder Handys ausfallen

Gruppen auslosen (Kärtchen A–F), Blätter austeilen, Fortschritt an der Tafel abhaken. Die Check-Fragen stehen in der
Lösung (LSG) der Gruppenblätter und können mündlich gestellt werden.

## Arbeitsblätter

Die Arbeitsblätter liegen in Google Drive (KB 3, Themenblock 2), nicht in diesem öffentlichen Repository:
- TB2_W6_KB3_AB1_Gruppenblaetter_A-F_Kopiervorlage / _LSG (mit Verlaufsplänen für beide Klassen)
- TB2_W6_KB3_AB2_Mitschreibblatt_AFG / _LSG
- TB2_W6_KB3_AB3_Raeumung_Tagespflege_AFG / _LSG (Einzelaufgabe)

## Dateien

```
docs/                ← alles, was GitHub Pages veröffentlicht
  beamer.html/.js/.css   Beamer (Folien, Gruppen, Fortschritt, Vorträge)
  w6.html, handy.js/.css Handy
  inhalte.js             alle Texte für Beamer und Handy (wird gebaut, s. u.)
  config.js              Adressen, Minuten (Gruppenarbeit 25, Vortrag 2, Einzelaufgabe 10), Sperrwörter
  demo.js                Probestunde mit erfundenen SuS
  verbindung.js          Live-Verbindung (WebSocket, sonst alle 2,5 s abfragen – für schwaches WLAN)
worker/src/          ← Cloudflare-Worker: index.js (Räume, Anmeldung, Meldungen), stunde.js (Gruppen, Status)
wrangler.jsonc       ← Cloudflare-Konfiguration (Projekt „kb3-notfall“)
werkzeuge/           ← inhalt_gruppen.js (Texte der Gruppenblätter und der App), inhalte_bauen.js
tests/               ← node --test tests/*.test.mjs   (namen.test.mjs: Anmeldung nur mit Vorname, gleicher Name → Rückfrage, Stand geht nie zurück)
```

## Texte ändern

Alle Texte stehen in `werkzeuge/inhalt_gruppen.js` (dieselbe Quelle wie die Arbeitsblätter). Nach einer Änderung:
`node werkzeuge/inhalte_bauen.js` → erzeugt `docs/inhalte.js`. Die Kennungen der Check-Fragen (`a1` … `f5`) nicht ändern.
Kleine Tippfehler gehen auch direkt in `docs/inhalte.js` (dann meldet `tests/inhalte.test.mjs` die Abweichung).

## Einrichtung (einmalig)

1. **GitHub Pages:** nicht mehr nötig – der Worker liefert den Ordner `docs/` selbst aus (`assets` in `wrangler.jsonc`).
2. **Cloudflare:** Workers & Pages → Create → „Import a repository“ → `3BFP2_KB3_Notfall` wählen,
   Projektname `kb3-notfall`, sonst nichts ändern (Cloudflare liest `wrangler.jsonc`). Danach geht jede Änderung
   nach ca. einer Minute automatisch online. Adresse: https://kb3-notfall.klawittersven.workers.dev
   (steht in `docs/config.js`; falls Cloudflare eine andere Adresse vergibt, dort ändern).

## Datenschutz

- Anmeldung: Raumcode, Zufalls-Geräte-ID, Vorname + Anfangsbuchstabe des Nachnamens.
- Handys melden nur: Gruppenschritte, Check-Stand („3 von 5“, Leben), Kennungen falscher Antworten (z. B. `c3`),
  Zahl der Zusatzfragen, Einstiegs-Stimmen (der Beamer erhält nur Summen).
- Ein Raum wird nach 6 Stunden automatisch gelöscht. Keine Noten. Cloudflare-Protokolle sind abgeschaltet.

---

# Reanimation (AB 1–3) – Christins Tag, Takt-Trainer, Jacke, Rea-Team, Sauerstoff

| Adresse | wofür |
|---|---|
| https://kb3-notfall.klawittersven.workers.dev/rea-beamer.html | **Beamer** (Laptop) – „Neuen Raum starten“, Reiter unten |
| https://kb3-notfall.klawittersven.workers.dev/rea.html | Handy (QR-Code am Beamer bzw. auf AB 1; Raumcode eingeben) |
| …/rea.html?teil=o2 | Handy, AB 3 „Für die Schnellen“ (Sauerstoff) |
| …/rea-test.html | **Testseite**: Beamer + 4 Handys in einem Fenster, ohne Server. „Sie“ sind Teamleitung, Tom, Elif und Jonas spielen im Rea-Team automatisch. |

Reiter am Beamer: Start · Christins Tag · Takt 1 (Takt vom Beamer, 110/min) · Takt 2 (ohne Takt) · Takt-Ergebnis ·
Jacke (2 Minuten, Takt nur in den ersten und letzten 30 s) · Rea-Team · Rangliste · AB 3.
Klick auf einen Namen: ⛔ keine Medaille oder entfernen. Medaillen: Christins Tag und AB 3 nach Reihenfolge des Fertigwerdens
(🏆 🥇 🥈 🥉 👍), Takt-Trainer nach Qualität (🥇 ab 85, 🥈 ab 70, 🥉 ab 50 Punkten), Rea-Team-Rangliste nach Zeit + Strafsekunden.

Rea-Team: Gruppen zu viert (3–5) werden zufällig ausgelost; jede Runde eine neue Teamleitung (Tipp nach 15 s).
Alle anderen tippen erst „Verstanden“ (15 s offen), dann den richtigen Knopf; falscher Knopf = +10 s.
Runde 1 Frau Maler (kein Schock, endet mit dem Notarzt → SBAR auf AB 2), Runde 2 Herr Brenner im Speisesaal (Schock),
Runde 3 Frau Lutz im Bad (Schock, Wechsel bei der Herzdruckmassage).

Dateien: `docs/rea-*.js` (Handy, Beamer, Inhalte, Spiellogik, Verbindung, AB 3), `worker/src/rea.js` (Durable Object „ReaRaum“,
Wege `/api/r/…`), Test: `node tests/rea.test.mjs`. Die Spiellogik `docs/rea-spiel.js` benutzen Worker und Testseite gemeinsam.
Bilder in `docs/bilder/rea/` (mit ChatGPT erstellt, Figuren wie im Leitfall).

---

# ETH (2. AJ) – Quiz „Krise und Glaube“ (Abschlussaufgabe auf dem AB „Krise erkennen – Glauben einschätzen“)

| Adresse | wofür |
|---|---|
| https://kb3-notfall.klawittersven.workers.dev/rea-beamer.html?nur=eth | **Beamer** (Laptop) – „Neuen Raum starten“, zeigt nur das ETH-Quiz |
| https://kb3-notfall.klawittersven.workers.dev/rea.html?teil=eth | Handy (QR-Code auf dem AB; Raumcode vom Beamer und Vorname eingeben) |

Schnell-Quiz zum Antippen, 23 Fragen in zufälliger Reihenfolge: Krisenzeichen oder Warnzeichen? · Ressource oder Belastung –
und welche TEAM-Frage (T – Trost, E – Entscheidung, A – Angst, M – Medizin)? · alte Prüffrage → TEAM-Frage · Alkohol ·
Wiederholung (Schuchardt, normativ/nicht-normativ, Oser/Gmünder, Notfallseelsorge). Antworten erst nach kurzer Lesezeit;
3 Herzen, ohne Herzen 15 s Lesepause und Neustart. Anmeldung wie immer: Vorname reicht, bei gleichem Vornamen Rückfrage.

Beamer: Fortschritt je Person, Medaillen nach Reihenfolge des Fertigwerdens (🏆 🥇 🥈 🥉 👍), Klick auf einen Namen:
⛔ keine Medaille oder entfernen; rechts die häufigsten Fehler. Läuft im selben Worker wie die Reanimation (Raum-Typ „ReaRaum“, Teil `eth`).

Dateien: `docs/eth-quiz.js` (Inhalte und Ablauf am Handy), Anschluss in `docs/rea-handy.js`, `docs/rea-beamer.js`
(`?nur=eth`), `docs/rea-spiel.js` (Meldung `teil: 'eth'`). Test: `node tests/eth.test.mjs`.
