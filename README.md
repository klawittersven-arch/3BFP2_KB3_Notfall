# KB III – Notfallsituationen und Katastrophenmanagement · Themenblock 2 (3BFP2)

Beamer-Stunde mit Smartphone-App für **Woche 6: „Wer zuerst? – Entscheiden in der Krise“**
(Krise, Großschadensereignis/MANV, Katastrophe · Reihenfolge mit zwei Kriterien begründen · Kommunikation in der Krise).
Grundlage: Pflegias-Kopiervorlage „Gruppenarbeit Großschadensereignisse“ (Bd. 2), Situationen neu und in einfacher Sprache geschrieben.

| Adresse | wofür |
|---|---|
| https://klawittersven-arch.github.io/3BFP2_KB3_Notfall/beamer.html | **Beamer** (Laptop) – „Neuen Raum starten“ |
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

1. **GitHub Pages:** Repository → Settings → Pages → „Deploy from a branch“, Branch `main`, Ordner `/docs`.
2. **Cloudflare:** Workers & Pages → Create → „Import a repository“ → `3BFP2_KB3_Notfall` wählen,
   Projektname `kb3-notfall`, sonst nichts ändern (Cloudflare liest `wrangler.jsonc`). Danach geht jede Änderung
   nach ca. einer Minute automatisch online. Adresse: https://kb3-notfall.klawittersven.workers.dev
   (steht in `docs/config.js`; falls Cloudflare eine andere Adresse vergibt, dort ändern).

## Datenschutz

- Anmeldung: Raumcode, Zufalls-Geräte-ID, Vorname + Anfangsbuchstabe des Nachnamens.
- Handys melden nur: Gruppenschritte, Check-Stand („3 von 5“, Leben), Kennungen falscher Antworten (z. B. `c3`),
  Zahl der Zusatzfragen, Einstiegs-Stimmen (der Beamer erhält nur Summen).
- Ein Raum wird nach 6 Stunden automatisch gelöscht. Keine Noten. Cloudflare-Protokolle sind abgeschaltet.
