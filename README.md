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
- Reanimation: Je Person merkt sich der Raum, wann sich das Handy zuletzt gemeldet hat (für das Auslosen der Teams).
- Reanimation: Das Protokoll zur Fehlersuche (Klicks, Verbindungen, Gerätetyp; Namen nur im Export) liegt im Raum und wird mit ihm gelöscht
  (4 Stunden ohne Nutzung) – „Neu beginnen“ löscht es sofort.

---

# Reanimation (AB 1–3) – Christins Tag, Takt-Trainer, Jacke, Rea-Team, Sauerstoff

| Adresse | wofür |
|---|---|
| https://kb3-notfall.klawittersven.workers.dev/rea-beamer.html | **Beamer** (Laptop) – Klasse wählen, Reiter unten |
| …/rea-beamer.html?klasse=k1 bzw. ?klasse=k2 | Beamer direkt für 3BFP2/1 bzw. 3BFP2/2 |
| …/rea.html?teil=tag | Handy, QR-Code auf AB 1 (Christins Tag startet sofort) |
| …/rea.html?teil=takt | Handy, QR-Code auf AB 1 Aufgabe 3 (Takt-Trainer: „Bitte warten“, bis die Lehrkraft am Beamer „Takt 1“ startet) |
| …/rea.html?teil=rt | Handy, QR-Code auf AB 2 (Rea-Team) |
| …/rea.html?teil=o2 | Handy, QR-Code auf AB 3 „Für die Schnellen“ (Sauerstoff) |

**Kein Raumcode (seit 12.12.2026):** Wie bei den anderen Apps wählen die SuS einmal ihre Klasse und geben den Vornamen ein;
das Handy merkt sich beides. Jede Klasse hat einen festen Raum (`k1`, `k2`), der von selbst entsteht und nach 4 Stunden ohne
Nutzung gelöscht wird. Am Beamer: ☰ → „Neu beginnen“ löscht alle Namen und Ergebnisse (z. B. nach einem Test), „Andere Klasse“
wechselt die Klasse. Solange der Beamer auf „Start“ steht, startet auf dem Handy der Teil aus dem QR-Code; schaltet die Lehrkraft
am Beamer weiter (Takt, Jacke, Rea-Team …), folgen die Handys dem Beamer. AB 3 bleibt immer bei Sauerstoff.
| …/rea-team-test.html | **Rea-Team allein testen**: 4 Handys nebeneinander, alle selbst bedienen (keine simulierten Mitspieler), Beamer darunter; Knöpfe oben für Gruppe und Runden. |
| …/rea-test.html | **Testseite**: Beamer + 4 Handys in einem Fenster, ohne Server. „Sie“ sind Teamleitung, Tom, Elif und Jonas spielen im Rea-Team automatisch. |

Reiter am Beamer: Start · Christins Tag · Takt 1 (Takt vom Beamer, 110/min) · Takt 2 (ohne Takt) · Takt-Ergebnis ·
Jacke (2 Minuten, Takt nur in den ersten und letzten 30 s) · Rea-Team · Rangliste · AB 3.
Klick auf einen Namen: ⛔ keine Medaille, entfernen, 🔗 doppelt angemeldet (zusammenführen) oder ➕ in ein Team setzen. Medaillen: Christins Tag und AB 3 nach Reihenfolge des Fertigwerdens
(🥇 🥈 🥉 👍 für Platz 1–4), Takt-Trainer nach Qualität (🥇 ab 85, 🥈 ab 70, 🥉 ab 50 Punkten), Rea-Team-Rangliste nach Punkten.

Christins Tag: keine Strafen – die Antwortknöpfe sind nur kurz grau (Lesebalken, 2 s bzw. 3 s). Vor der ersten 12-Uhr-Karte
kommt eine Merkkarte „Prüfen – Rufen – Drücken“ (wie der Merkkasten auf AB 1, Seite 2); bei den 12-Uhr-Karten lässt sie sich
aufklappen. Falsch beantwortete Karten kommen am Ende noch einmal, bis alle stimmen. Beamer „Häufige Fehler“: wie viele SuS
die Karte beim ersten Versuch falsch hatten (Richtig/Falsch und Grund getrennt).

Rea-Team: Teams zu viert (3–5) werden zufällig ausgelost („Team Frosch 🐸“); jede Runde eine neue Teamleitung.
Start: Teamleitung tippt „Ich leite!“, alle anderen „Verstanden!“. Die Teamleitung sieht sofort, ob sie eine Aufgabe ansagen soll
(gelb: „Sagen Sie jetzt laut an“) oder selbst machen soll (grün: „Machen Sie das jetzt selbst“, Knopf markiert) – aber nicht, wer sonst zuständig ist. Alle anderen tippen erst „Verstanden“ (15 s offen), dann den Knopf.
Aufgaben am Handy: 📞 Notruf = 112 tippen + Gespräch mit der Leitstelle (5 W, Pflegias Bd. 2 S. 822; das Team macht parallel weiter) ·
⚡ AED = 2 Elektroden an die richtigen Stellen (anterior-apikal, S. 814; das Team wartet) · 🫀 Drücken = wirklich im Takt tippen und laut zählen;
während der AED-Analyse „Hände weg“ (Tippen kostet Punkte), beim Beatmen 6 s Pause erlaubt. Sagt der AED „Beginnen Sie sofort mit der
Herzdruckmassage“, wird die Fläche grün (▶ Weiterdrücken): Tippen dort zählt wie der Knopf „Sofort weiterdrücken“.
Wendungen: Angehörige kommen nach Beginn der Herzdruckmassage (eine freie Person betreut sie, S. 818) · Wechsel beim Drücken nach 40 s
(im Spiel verkürzt, in echt alle 2 Minuten; eine freie Person übernimmt).
Punkte: Aufgabe +10, Tempo-Bonus bis +30 (gemessen ab dem Moment, in dem die Aufgabe dran ist: bis 3 s +30, dann je Sekunde 2,5 weniger, ab 15 s 0), guter Drucktakt bis +50, Runde geschafft +50; falscher Knopf −20,
Fehler bei Notruf/AED −10, Pause beim Drücken −2/s, Berühren während der Analyse −20.
Gleiche Punkte: Es gewinnt das Team mit mehr geschafften Runden, dann mit der kürzeren Gesamtzeit (auf die Millisekunde), dann mit weniger falschen Knöpfen.
Rangliste und Siegerehrung zeigen einen Gleichstand mit ⚖️ und der Zeit.
Proberunde (vor Runde 1, Knopf „🧪 Proberunde vorbereiten“, zählt nicht für die Rangliste): Jede Person hat genau eine Aufgabe
(Teamleitung: Ansprechen · 112 nur wählen · AED holen · 10-mal im Takt drücken; im 3er-Team fällt „AED holen“ weg, sonst hätte eine Person zwei Aufgaben). Nach 6 s zeigt das Handy der zuständigen Person
„Die Teamleitung meint Sie!“ und lässt erst „Verstanden“, dann den Knopf leuchten; falsch tippen kostet schon −20. Beamer und Handys
zeigen vorher die Schleife „So geht’s“: Zuhören → Mein Knopf? → „Verstanden!“ → Knopf tippen → wieder zuhören.
Notruf-Gespräch: Runde 1 falsche Antworten aus ganz anderen Zusammenhängen, Runde 2 passend zum Pflegeheim, aber klar gegen den Fall, Runde 3 glaubwürdig.
Steigerung: Runde 1 „Einstieg“ = jede Person sieht nur ihren nächsten Knopf, keine falschen Knöpfe, keine Wendungen, Notruf ohne Parallel-Arbeit ·
Runde 2 „Fortgeschritten“ = 3 Knöpfe (nächste eigene Aufgaben + mindestens 1 falscher), Angehörige, Notruf parallel · Runde 3 „Profi“ = 6 Knöpfe (mindestens 2 falsche, im 2er-Raster), Angehörige + Wechsel.
Alle Knöpfe passen ohne Scrollen auf ein Handy mit 360 × 640 (geprüft). Regel: Wer den angesagten Knopf hat, ist zuständig – niemand
sieht Knöpfe für Aufgaben, die in dieser Runde jemand anderes macht; Ereignis-Knöpfe (Angehörige, Wechsel) sehen nur freie Personen. „Alle weg vom Patienten!“ ruft die Teamleitung selbst (kein Befehl an jemand anderen).
AED: Die 2 Stellen sind rot markiert.
Teams: 4 Personen, bei Bedarf 3 oder 5 – es bleibt niemand übrig (z. B. 20 → 5 × 4, 21 → 5+4+4+4+4, 22 → 4+4+4+4+3+3).
Bots: Am Beamer füllt „🤖 Bot dazu“ ein Team mit weniger als 4 Personen auf (vor der Runde, ✕ entfernt ihn wieder). Fällt jemand aus
(Akku leer, muss gehen), tippt die Lehrkraft beim Namen auf 🤖: Ein Bot spielt dieses Handy weiter, 🙋 gibt es zurück. Bots reagieren
wie Menschen nach meist 4–9 s, machen wenige Fehler (etwa jeder 8. Knopf zuerst falsch, Notruf/AED etwa jedes 4. Mal mit einem Fehler,
Drucktakt nicht perfekt, ab und zu eine kurze Pause), damit Teams mit Bot keinen Vorteil haben, sind nie Teamleitung (solange ein Mensch im Team ist) und „sprechen“ über die Handys („🤖 Tom: „Verstanden!““).
Fällt die Teamleitung aus, sagt der Bot die Aufgaben auf den Handys des Teams an. Die Beamer-Seite stößt die Bots jede Sekunde an.
Nach Runde 3 erscheint am Beamer „🏆 Siegerehrung starten“: Die Top 5 werden von Platz 5 bis 1 enthüllt (Trommelwirbel, Fanfare, Konfetti
für Platz 1, „⏭ Schneller“ möglich), danach „📊 Zur Rangliste“.
Runde 1 Frau Maler (kein Schock, endet mit dem Notarzt → SBAR auf AB 2), Runde 2 Herr Brenner im Speisesaal (Schock),
Runde 3 Frau Lutz im Bad (Schock).

Dateien: `docs/rea-*.js` (Handy, Beamer, Inhalte, Spiellogik, Verbindung, AB 3), `worker/src/rea.js` (Durable Object „ReaRaum“,
Wege `/api/r/…`), Test: `node tests/rea.test.mjs`. Die Spiellogik `docs/rea-spiel.js` benutzen Worker und Testseite gemeinsam.
Bilder in `docs/bilder/rea/` (mit ChatGPT erstellt, Figuren wie im Leitfall).


### Fehlersuche (seit 14.12.2026)

**Protokoll:** Der Server schreibt für jede Klasse mit, was passiert: jeder Klick im Rea-Team (auch von Bots) mit Uhrzeit,
Team, Runde, Schritt, was gerade dran war und wer zuständig war, welche Knöpfe das Handy zeigte, ob „Verstanden“ noch offen war
und Ergebnis (richtig, falsch, gesperrt …); außerdem Anmeldungen, Meldungen von Christins Tag/Takt/AB 3, Lehrkraft-Aktionen und
Verbindungen der Handys (WebSocket auf/zu, Abfrage-Modus, Gerätetyp wie „Android 13 Chrome 120“).
Am Beamer: ☰ → **„📋 Protokoll herunterladen (Fehlersuche)“** → Datei `Rea-Protokoll_k1_JJJJ-MM-TT_HHMM.json`
(enthält auch den ganzen Stand). Lesbar machen: `node werkzeuge/protokoll_lesen.js Rea-Protokoll_….json`
(Auffälligkeiten je Team, Geräte, Zeitleiste; `--team A --runde 1` zum Eingrenzen, `--alles` mit Drück-Meldungen).
Tipp: Protokoll gleich nach der Stunde herunterladen, bevor jemand „Neu beginnen“ tippt.

**Sicherheitsnetz:** Die Handys fragen im Rea-Team alle 5 s (sonst alle 15 s) selbst nach dem aktuellen Stand.
Verpasst ein Handy einmal eine Nachricht, hängt es höchstens ein paar Sekunden.

**Failsafe (seit 14.12.2026):** Hängt ein Team 30 Sekunden an derselben Stelle, erledigt ein unsichtbarer Helfer sie, damit es für
die anderen weitergeht – kein Team hängt mehr Minuten in einer Runde. Das gilt für „Ich leite!“, fehlende „Verstanden!“, jeden
Schritt (wie der richtige Knopf der zuständigen Person), Mini-Aufgaben, auf die das Team wartet (AED, 112 in der Proberunde,
10-mal Drücken; das Notruf-Gespräch in Runde 1 erst nach 90 Sekunden) und Wendungen (eine freie Person übernimmt, sonst entfällt
sie). Handys und Beamer zeigen dieselben Meldungen wie sonst; es gibt dafür keine Punkte (nur die Zeit läuft weiter). Hat die
zuständige Person gerade „Verstanden“ getippt, wartet der Helfer, bis die Freigabe (15 s) abgelaufen ist; tippt sie ihren Knopf
kurz nach dem Helfer, zählt das als richtig, ohne Punkte und ohne Strafe. Der Helfer läuft mit dem Takt der Beamer-Seite
(jede Sekunde, solange eine Runde läuft). Im Protokoll und in `werkzeuge/protokoll_lesen.js` steht, wo er übernommen hat (🛟).
Einstellen: `RETTUNG_MS` und `RETTUNG_NOTRUF_MS` in `docs/rea-spiel.js`. Test: `node tests/rettung.test.mjs`.

**Tests:** `node tests/push.test.mjs` prüft nach jeder Aktion, ob jedes Handy den richtigen Stand zeigt, und spielt
Proberunde und Runden 1–3 mit Zufallsklicks durch (Teamgröße mit `PERSONEN=9 node tests/push.test.mjs` ändern).
`node tests/protokoll.test.mjs` prüft Protokoll, Export, „Neu beginnen“ und Bots.
`node tests/doppelt.test.mjs` spielt die doppelte Anmeldung aus 3BFP2/2 nach (siehe unten).

### Doppelt angemeldet (seit 21.12.2026)

**Was passiert war (Test in 3BFP2/2, 21.12.2026):** Angel hat sich um 15:03 in Chrome als „Angel“ angemeldet. Um 16:07 hat sie
einen anderen QR-Code gescannt; das Handy öffnete den Link im Browser einer Scanner-App (eigener Speicher, kennt die Anmeldung
nicht). Dort tippte sie „Angel K.“. Die Rückfrage gab es bis dahin nur bei genau gleichem Namen, also entstand ein zweiter
Eintrag. Beim Auslosen (16:06) kam das alte, seit 15:13 nicht mehr verbundene „Angel“ in Team E. Angel setzte sich zu Team E,
ihr Handy spielte aber als Nachzüglerin „Angel K.“ in Team A. Ebenso wahrscheinlich „Jacy“ (iPad) und „Jacky“ (iPhone).
Beide QR-Codes (Beamer `rea.html?klasse=k2`, AB 2 `rea.html?teil=rt`) führen in denselben Raum – entscheidend ist der Browser.

**Drei Gegenmittel:**
1. **Rückfrage bei ähnlichem Namen:** gleicher Vorname, wobei höchstens einer einen Anfangsbuchstaben hat („Angel“ ↔ „Angel K.“),
   oder ein Buchstabe Unterschied ab 4 Buchstaben („Jacy“ ↔ „Jacky“, „Lina“ ↔ „Lena“). „Lena K.“ und „Lena M.“ gelten als
   verschieden. Das Handy fragt: „In Ihrer Klasse ist schon ‚Angel‘ angemeldet. Sind Sie das …?“ – **„Ja, ich bin ‚Angel‘“**
   übernimmt den vorhandenen Eintrag (mit Team und Ergebnissen; ein Ersatz-Bot hört auf), **„Nein, ich bin jemand anderes“**
   legt einen eigenen Eintrag an (das Handy merkt sich das und fragt beim stillen Neu-Anmelden nicht wieder).
2. **Auslosen nur mit verbundenen Handys:** Am Beamer stehen vor dem Auslosen alle Namen; 💤 = Handy seit über 10 Minuten nicht
   verbunden (`WEG_MS` in `docs/rea-spiel.js`). Diese Einträge werden nicht ausgelost. Öffnet das Handy die App wieder (Verbindung,
   Abfrage, Anmeldung, Meldung), kommt die Person automatisch ins kleinste Team. Unter den Teams steht „💤 Ohne Team“; Name antippen
   → „➕ In ein Team setzen“. Der Server merkt sich dafür je Person, wann sich das Handy zuletzt gemeldet hat.
   (In der Stunde vom 21.12. waren beim Auslosen auch Amel, Mazembe und Charles kurz nicht verbunden – sie wären 3 s bis 3 min später
   automatisch nachgerückt.)
3. **Zusammenführen am Beamer:** Bei ähnlichen Namen zeigt der Beamer (Start und Rea-Team) „⚠️ Doppelt angemeldet?“. Sind beide in
   Teams, tippt die Lehrkraft das Team an, bei dem die Person sitzt („Sitzt bei: 🐧 Team Pinguin (als ‚Angel‘)“); sonst
   „🔗 Zusammenführen“. „Verschiedene Personen“ blendet den Hinweis auf diesem Laptop aus. Für alle anderen Fälle: Name antippen →
   „🔗 Doppelt angemeldet …“ → zweiten Eintrag wählen. Der zweite Eintrag wird gelöscht; sein Handy meldet sich still beim bleibenden
   Eintrag an und spielt dort weiter. Hat der bleibende Eintrag kein Team, übernimmt er Platz und Rolle des gelöschten.

Im Protokoll: Rückfragen (`anmelden: aehnlich` mit dem vorhandenen Namen), `bestaetigt`/`weiter` mit dem neuen Handy,
`einteilen` mit den nicht ausgelosten Einträgen (`ohne`), `nachruecken`, `zusammen`. `werkzeuge/protokoll_lesen.js` meldet ähnliche
Namen als „Doppelt angemeldet?“ mit Gerät und letzter Verbindung.

Behobene Fehler (14.12.2026, Test in 3BFP2/1):
- Nach dem letzten „Verstanden!“ beim Start bekam nur dieses eine Handy den Rundenbeginn. Die Teamleitung sah weiter
  „Noch nicht bestätigt: …“ und hatte keinen Knopf – bis zufällig jemand etwas tippte oder ein Bot etwas tat.
- Drück-Meldungen eines Bots (alle 3 s) wurden meist nicht gespeichert → Takt-Punkte 0, kein Wechsel in Runde 3.
- Proberunde im 3er-Team: Dieselbe Person musste „112 anrufen“ und „AED holen“, obwohl es heißt „Jede Person hat genau eine
  Aufgabe“ (Team hing bei „AED holen“). Jetzt fällt „AED holen“ dort weg.
- Wartet das Team auf den Notruf (Proberunde, Runde 1) oder aufs 10-mal-Drücken, stand auf den anderen Handys „Der AED wird gerade
  angeschlossen“. Jetzt: „[Name] telefoniert gerade mit der Leitstelle“ bzw. „… drückt gerade 10-mal im Takt“.
