// Inhalte der Gruppenstunde „Wer zuerst? – Entscheiden in der Krise“ (KB III, TB 2, Woche 6)
// Wird von den Arbeitsblättern (docx) UND von der Stunden-App benutzt.
// Grundlage: Pflegias-Kopiervorlage „Gruppenarbeit Großschadensereignisse“ (Bd. 2, S. 832) und Pflegias Bd. 2, S. 834–839;
// Ich-kann-Liste KB 3, Woche 6. Alle Fälle sind neu und in einfacher Sprache geschrieben.

const BEGRIFFE = [
  ['Notfall', 'Ein Mensch ist plötzlich schwer krank oder verletzt. Die normale Hilfe reicht aus.'],
  ['Großschadensereignis (MANV)', 'Viele Verletzte oder Kranke gleichzeitig. Die Infrastruktur der Region funktioniert; Rettungsdienst und Kliniken der Region schaffen es mit zusätzlichen Kräften.'],
  ['Katastrophe', 'So viele Schäden, dass die Mittel der Region nicht ausreichen. Hilfe von außen ist nötig.'],
  ['internes Schadensereignis', 'Gefahr in der eigenen Einrichtung (z. B. Brand). Es gilt der Notfallplan der Einrichtung.'],
];

const VORTRAG = [
  'Was ist passiert – und welche Art von Ereignis ist das?',
  'Wer zuerst? Unsere Reihenfolge und unsere zwei Kriterien.',
  'Unser Tipp für die Kommunikation (Gruppe D: für die Vorsorge).',
];

const GRUPPEN = [
  // ───────────────────────── A ─────────────────────────
  {
    id: 'A', emoji: '🔥', farbe: 'E8743B', hell: 'FBE3D6',
    titel: 'Brand im Pflegeheim',
    quelle: 'Pflegias-Kopiervorlage „Brand im Pflegeheim“ (Bd. 2, S. 832); Ich-kann-Liste W6 Nr. 3',
    situation: [
      'Sie sind Auszubildende bzw. Auszubildender im 2. Ausbildungsjahr im Pflegeheim „Haus Sonnenhalde“. Sie haben Spätdienst im Wohnbereich 2 (1. Obergeschoss) mit der Pflegefachfrau Frau Berger und dem Pflegehelfer Herrn Malik.',
      'Um 19:30 Uhr hören Sie Hilferufe aus Zimmer 14. Herr Anton (82 Jahre) liegt im Bademantel vor seinem Bett und schreit. Er hat heimlich im Bett geraucht. Die Bettdecke brennt, im Zimmer ist dunkler Rauch.',
      'Zwei Minuten später: Herr Anton ist auf dem Flur, Frau Berger kümmert sich um ihn. Die Brandmeldeanlage hat ausgelöst, die Feuerwehr ist alarmiert. Rauch zieht in den Flur, vor allem in Richtung Zimmer 13. Frau Berger sagt: „Bitte räumen Sie mit Herrn Malik die Zimmer 12 und 13. Bringen Sie alle hinter die Brandschutztür in den Wohnbereich 1.“',
    ],
    personen: [
      ['Frau Sommer (79)', 'Zimmer 12 – orientiert; geht langsam mit dem Rollator'],
      ['Herr Yıldız (74)', 'Zimmer 12 – orientiert; COPD, bekommt Sauerstoff über einen Sauerstoffkonzentrator; sitzt im Rollstuhl, kann ihn nicht selbst fahren'],
      ['Herr Petrović (86)', 'Zimmer 13 – Demenz; läuft viel umher, versteht nicht, was passiert, will immer wieder in sein Zimmer'],
      ['Frau Ludwig (91)', 'Zimmer 13 – nach einem Schlaganfall bettlägerig; liegt im Pflegebett'],
    ],
    info: [
      'Ein Brand in der eigenen Einrichtung ist ein **internes Schadensereignis**. Es gilt der **Notfallplan** der Einrichtung.',
      '**Ruhe bewahren. Menschen retten geht vor Löschen.** Alarm auslösen (Brandmelder, interne Notrufnummer bzw. 112).',
      '**Türen schließen** (Rauch!). **Nie den Aufzug benutzen.** Sauerstoff am Gerät abstellen – Sauerstoff fördert das Feuer.',
      '**Räumen:** zuerst waagerecht hinter die nächste Brandschutztür, wenn nötig über die Treppe nach unten. Danach die **Vollzähligkeit** prüfen und melden.',
    ],
    woerter: [
      ['Brandmeldeanlage', 'meldet Rauch und Feuer, ruft die Feuerwehr'],
      ['Brandschutztür', 'hält Feuer und Rauch eine Zeit lang auf'],
      ['räumen', 'alle Menschen aus einem Bereich in Sicherheit bringen'],
      ['Sauerstoffkonzentrator', 'Gerät mit Strom, macht aus der Raumluft Sauerstoff'],
      ['Kriterium', 'ein Punkt, nach dem man entscheidet'],
    ],
    aufgaben: [
      { nr: '1', op: 'Ordnen Sie', text: ' den Brand ein: Welche Art von Ereignis ist das? **Begründen Sie** mit einem Merkmal.', zeilen: 2,
        loesung: ['Internes Schadensereignis: Der Brand ist in der eigenen Einrichtung; es gilt der Notfallplan; Feuerwehr und Personal reichen aus – kein MANV, keine Katastrophe. (1 P.)'] },
      { nr: '2', op: 'Begründen Sie', text: ' anhand von **zwei Kriterien**, in welcher Reihenfolge und auf welche Weise Sie und Herr Malik die vier Personen in Sicherheit bringen.', zeilen: 8,
        loesung: [
          'Kriterien: Nähe zur Gefahr (Rauch zieht vor allem Richtung Zimmer 13) · Mobilität und Hilfebedarf (wer allein gehen kann, braucht nur eine klare Anweisung; Frau Ludwig braucht zwei Helfende und am meisten Zeit) · Orientierung (Herr Petrović erkennt die Gefahr nicht, läuft vielleicht zurück → Begleitung) · Abhängigkeit von Geräten (Herr Yıldız: Konzentrator bleibt im Zimmer; Sauerstoff fördert das Feuer).',
          'Beispiel: 1. Frau Sommer sofort mit klarer Anweisung durch die Brandschutztür schicken. 2. Herr Malik begleitet Herrn Petrović (Zimmer 13, Rauch) und lässt ihn nicht allein. 3. Frau Ludwig zu zweit im Bett hinausfahren. 4. Herrn Yıldız vom Konzentrator trennen und hinausschieben; dort Sauerstoff aus der Flasche nach Rücksprache. Danach Türen schließen, Vollzähligkeit melden.',
          '(je Kriterium mit Fallbezug 1 P., schlüssige Reihenfolge mit Vorgehen 1 P. = 3 P.; andere begründete Reihenfolgen sind richtig, z. B. Zimmer 13 zuerst. Nicht werten: Aufzug, Herrn Petrović allein losschicken.)',
        ] },
      { nr: '3', op: 'Beurteilen Sie', text: ': Herr Malik filmt den Rauch mit dem Handy. Er will das Video in seinen WhatsApp-Status stellen.', zeilen: 3,
        loesung: ['Nicht angemessen: Er filmt, statt zu helfen. Ein Video im Netz kann Gerüchte und Angst auslösen, Angehörige erfahren es aus dem Internet, die Rechte der Bewohnerinnen und Bewohner werden verletzt (Schweigepflicht). Regel: keine Gerüchte, auch nicht in sozialen Netzwerken. Ergebnis: nicht posten, bei den Bewohnern bleiben. (2 P.)'] },
    ],
    vortragLoesung: 'Internes Schadensereignis · Reihenfolge z. B. Sommer – Petrović – Ludwig – Yıldız, Kriterien Nähe zur Gefahr und Mobilität/Hilfebedarf · Tipp: keine Videos und Gerüchte, Presse an die Leitung.',
    check: [
      { f: 'Was gilt bei einem Brand?', a: ['Menschen retten geht vor Löschen.', 'Zuerst löschen, dann retten.', 'Zuerst die Akten in Sicherheit bringen.'], r: 0 },
      { f: 'Wohin bringen Sie die Personen zuerst?', a: ['Waagerecht hinter die nächste Brandschutztür.', 'Mit dem Aufzug ins Erdgeschoss.', 'In das Dienstzimmer am Ende des Flurs.'], r: 0 },
      { f: 'Warum braucht Herr Petrović eine Begleitperson?', a: ['Er erkennt die Gefahr nicht und läuft vielleicht zurück.', 'Er kann nicht gehen.', 'Er braucht Sauerstoff.'], r: 0 },
      { f: 'Wer braucht für die Räumung zwei Helfende?', a: ['Frau Ludwig', 'Frau Sommer', 'Herr Petrović'], r: 0 },
      { f: 'Was machen Sie mit dem Sauerstoff von Herrn Yıldız?', a: ['Gerät abstellen – Sauerstoff fördert das Feuer; draußen Flasche nach Rücksprache.', 'Den Konzentrator mitnehmen und im Flur einstecken.', 'Nichts – Sauerstoff brennt nicht.'], r: 0 },
    ],
  },
  // ───────────────────────── B ─────────────────────────
  {
    id: 'B', emoji: '💣', farbe: '7F7F7F', hell: 'EDEDED',
    titel: 'Fliegerbombe – das Pflegeheim wird evakuiert',
    quelle: 'Pflegias-Kopiervorlage „Bombenalarm“ (Bd. 2, S. 832); Pflegias Bd. 2, S. 837 und 839; Ich-kann-Liste W6 Nr. 3 und 4',
    situation: [
      'Sie sind Auszubildende bzw. Auszubildender im 2. Ausbildungsjahr im Pflegeheim „Haus am Park“. Es ist 10 Uhr. Bei Bauarbeiten in der Nähe wurde eine alte Fliegerbombe gefunden. Sie wird am Nachmittag gesprengt. Das Heim liegt im Sperrkreis. Bis 14 Uhr müssen alle Bewohnerinnen und Bewohner in eine Mehrzweckhalle. Feuerwehr, THW und Sanitätsdienst helfen.',
      'Ihre Wohnbereichsleitung Frau Kaya sagt: „Um 11 Uhr fährt der erste Kleinbus. Für unseren Wohnbereich hat er nur noch einen Sitzplatz und einen Rollstuhlplatz frei. Liegende Personen holt um 12:30 Uhr ein Krankentransport. Der zweite Bus kommt um 13 Uhr.“ Diese vier Personen müssen noch gebracht werden:',
    ],
    personen: [
      ['Herr Novak (85)', 'Demenz; wird unruhig, wenn sich etwas ändert; geht viel umher'],
      ['Frau Keller (74)', 'orientiert; sitzt im Rollstuhl; Diabetes, braucht um 12 Uhr Insulin'],
      ['Frau Graf (92)', 'bettlägerig; liegt auf einer Wechseldruckmatratze'],
      ['Herr Ernst (81)', 'orientiert; geht mit dem Rollator; trägt Hörgeräte'],
    ],
    info: [
      'Manche Gefahren kündigen sich an. Dann kann eine Einrichtung **vorbereiten** und Menschen in ungefährdete Bereiche bringen (**Evakuierung**). Eine Evakuierung wird im **Notfallplan** geplant und geübt.',
      'Auch im Ausweichquartier muss die **Basisversorgung** weiterlaufen: Medikamente, Hilfsmittel, Pflegematerial, Essen und Trinken.',
      'Jede Person braucht ihre **Unterlagen**: Bewohnerliste, Pflegedokumentation, Medikamentenplan. Eine Liste zeigt: Wer ist wo?',
      'Informieren, **ohne Panik** auszulösen: ruhig, kurz und ehrlich sprechen.',
    ],
    woerter: [
      ['Sperrkreis', 'Gebiet, das alle verlassen müssen'],
      ['evakuieren', 'Menschen aus einem gefährdeten Gebiet wegbringen'],
      ['Mehrzweckhalle', 'große Halle, z. B. Turnhalle'],
      ['Ausweichquartier', 'Ersatz-Unterkunft für kurze Zeit'],
      ['Wechseldruckmatratze', 'Matratze mit Luftkammern gegen Dekubitus'],
    ],
    aufgaben: [
      { nr: '1', op: 'Erklären Sie', text: ', warum sich das Heim hier – anders als bei einem Brand – auf die Evakuierung vorbereiten kann.', zeilen: 2,
        loesung: ['Die Gefahr ist angekündigt und es bleibt Zeit bis 14 Uhr. So kann man planen: Busse bestellen, Material packen, Helfer einweisen, Bewohner ruhig informieren. Beim Brand muss man sofort handeln. (1 P.)'] },
      { nr: '2', op: 'Begründen Sie', text: ' anhand von **zwei Kriterien**, wen Sie mit dem ersten Kleinbus schicken, wer später fährt und wie Sie die vier Personen vorbereiten.', zeilen: 8,
        loesung: [
          'Kriterien: Transportart und Mobilität (Frau Graf liegt → nur Krankentransport; Rollstuhlplatz für Frau Keller) · Abhängigkeit von Medikamenten oder Geräten (Insulin von Frau Keller um 12 Uhr mitgeben; Wechseldruckmatratze bei Frau Graf: Lagerung planen) · Orientierung (Herr Novak wird bei Änderungen unruhig → feste Begleitperson, früh in Ruhe ankommen oder später mit vertrauter Pflegekraft).',
          'Beispiel: Erster Bus: Frau Keller (Rollstuhlplatz; Insulin, Messgerät und Medikamentenplan mitgeben) und Herr Novak mit einer vertrauten Begleitperson. Herr Ernst fährt um 13 Uhr (orientiert, mobil; Hörgeräte und Ersatzbatterien einpacken). Frau Graf um 12:30 Uhr liegend; vorher umlagern, Lagerungsmaterial mitgeben. Für alle: Unterlagen, Medikamente, Hilfsmittel; Liste führen.',
          '(je Kriterium mit Fallbezug 1 P., schlüssige Reihenfolge mit Vorbereitung 1 P. = 3 P.; andere begründete Lösungen sind richtig, z. B. Herr Ernst im ersten Bus.)',
        ] },
      { nr: '3', op: 'Formulieren Sie', text: ', was Sie Herrn Novak sagen, bevor er in den Bus steigt. Er soll keine Angst bekommen.', zeilen: 3,
        loesung: ['z. B. „Herr Novak, wir machen heute einen Ausflug in die Halle am Sportplatz. Ich komme mit Ihnen. Ihre Jacke und Ihr Foto nehmen wir mit. Heute Abend sind wir wieder zusammen.“ – kurz, ruhig, ehrlich, mit Namen ansprechen, Begleitung zusichern; keine Details über die Bombe. (1 P.)'] },
    ],
    vortragLoesung: 'Angekündigte Gefahr – geplante Evakuierung nach dem Notfallplan · Reihenfolge mit Kriterien Transportart/Mobilität und Medikamente/Geräte · Tipp: ruhig und ehrlich informieren, ohne Panik.',
    check: [
      { f: 'Warum kann sich das Heim auf die Evakuierung vorbereiten?', a: ['Die Gefahr ist angekündigt, es bleibt Zeit bis 14 Uhr.', 'Weil es schon brennt.', 'Weil das THW alles allein macht.'], r: 0 },
      { f: 'Wer kann nicht mit dem Kleinbus fahren?', a: ['Frau Graf – sie muss liegend transportiert werden.', 'Herr Ernst', 'Frau Keller'], r: 0 },
      { f: 'Was müssen Sie Frau Keller unbedingt mitgeben?', a: ['Insulin, Messgerät und Medikamentenplan', 'Nur ihre Jacke', 'Nichts – in der Halle gibt es alles.'], r: 0 },
      { f: 'Was braucht Herr Novak bei der Evakuierung?', a: ['Eine feste, vertraute Begleitperson', 'Gar nichts – er geht allein.', 'Einen Liegendtransport'], r: 0 },
      { f: 'Wie informieren Sie die Bewohnerinnen und Bewohner?', a: ['Ruhig, kurz und ehrlich – ohne Panik', 'Mit allen Details zur Bombe', 'Gar nicht – das macht sie nur nervös.'], r: 0 },
    ],
  },
  // ───────────────────────── C ─────────────────────────
  {
    id: 'C', emoji: '🔌', farbe: 'BF9000', hell: 'FFF2CC',
    titel: 'Stromausfall im ambulanten Dienst',
    quelle: 'Pflegias-Kopiervorlage „Stromausfall“ (Bd. 2, S. 832, Lösung: Probleme und Maßnahmen); Pflegias Bd. 2, S. 836; Ich-kann-Liste W6 Nr. 1 und 4',
    situation: [
      'Sie sind Auszubildende bzw. Auszubildender im 2. Ausbildungsjahr beim ambulanten Pflegedienst „Daheim“. Seit 3 Uhr in der Nacht ist in der ganzen Region der Strom ausgefallen. Im Radio heißt es: Das kann mehrere Tage dauern. Es ist Februar und kalt, die Heizungen gehen nicht. Telefon und Handynetz fallen immer wieder aus. Die Tankstellen haben keinen Strom. Hilfe aus anderen Bundesländern ist unterwegs.',
      'In der Frühbesprechung sagt die Pflegedienstleitung Herr Brenner: „Wir können heute nicht alle wie gewohnt versorgen. Sie fahren mit mir die Tour 2. Wen besuchen wir zuerst?“ Auf der Tour sind:',
    ],
    personen: [
      ['Herr Bauer (67)', 'COPD; bekommt Sauerstoff über einen Sauerstoffkonzentrator (braucht Strom); seine Ersatzflasche reicht etwa 4 Stunden; lebt allein'],
      ['Frau Ott (88)', 'Demenz; lebt allein; wird sonst morgens gewaschen und bekommt Frühstück; das Essen auf Rädern kommt heute nicht'],
      ['Frau Schäfer (72)', 'Diabetes, spritzt Insulin selbst; ihre Tochter wohnt im selben Haus'],
      ['Herr Wolf (80)', 'bettlägerig; Wechseldruckmatratze (braucht Strom); seine Ehefrau pflegt ihn'],
    ],
    info: [
      'Bei einer Katastrophe gilt: Die Versorgung wird **nach Dringlichkeit priorisiert**. Nicht alle können wie gewohnt versorgt werden.',
      '**Risikopatienten** (z. B. mit Geräten, die Strom brauchen) den Behörden bzw. dem Katastrophenstab melden; wenn nötig die Einweisung in eine Klinik veranlassen.',
      'Mit **Hilfsdiensten vernetzen** (z. B. Feuerwehr, THW, Nachbarschaftshilfe). Angehörige und Nachbarn sind eine wichtige **Ressource**.',
      '**Informationen:** offizielle Meldungen im Radio verfolgen (Batterie oder Autoradio), feste Besprechungen im Team, **keine Gerüchte** weitergeben.',
    ],
    woerter: [
      ['Pflegedienstleitung', 'leitet den Pflegedienst'],
      ['Tour', 'Reihe von Hausbesuchen'],
      ['Risikopatient', 'Person, für die die Lage besonders gefährlich ist'],
      ['Katastrophenstab', 'Gruppe bei der Behörde, die die Hilfe leitet'],
      ['Ressource', 'Hilfe, Kraft oder Möglichkeit, die man nutzen kann'],
    ],
    aufgaben: [
      { nr: '1', op: 'Ordnen Sie', text: ' den Stromausfall ein: Notfall, Großschadensereignis oder Katastrophe? **Begründen Sie** mit einem Merkmal.', zeilen: 2,
        loesung: ['Katastrophe: Die Infrastruktur der ganzen Region ist betroffen (Strom, Heizung, Telefon, Tankstellen), mehrere Tage; die Mittel vor Ort reichen nicht, Hilfe von außen kommt. (1 P.)'] },
      { nr: '2', op: 'Begründen Sie', text: ' anhand von **zwei Kriterien**, in welcher Reihenfolge Sie die vier Personen besuchen und was Sie dort tun.', zeilen: 8,
        loesung: [
          'Kriterien: Lebensgefahr bzw. Zeitdruck (Herr Bauer: Sauerstoff reicht nur 4 Stunden) · Abhängigkeit von Geräten (Sauerstoffkonzentrator, Wechseldruckmatratze) · Unterstützung durch Angehörige (Tochter bei Frau Schäfer, Ehefrau bei Herrn Wolf) · Orientierung/allein lebend (Frau Ott kann sich nicht selbst helfen; Kälte, kein Essen).',
          'Beispiel: 1. Herr Bauer: Sauerstoff sichern (Lieferant, Hausarzt bzw. Behörde informieren, als Risikopatient melden, wenn nötig Klinikeinweisung). 2. Frau Ott: Wärme (Kleidung, Decken), Essen und Trinken, Nachbarn einbeziehen. 3. Herr Wolf: Ehefrau anleiten, regelmäßig umlagern (Matratze arbeitet nicht). 4. Frau Schäfer: Tochter kümmert sich; Insulin kühl lagern (Februar). ',
          '(je Kriterium mit Fallbezug 1 P., schlüssige Reihenfolge mit Maßnahmen 1 P. = 3 P.; andere begründete Reihenfolgen sind richtig.)',
        ] },
      { nr: '3', op: 'Beschreiben Sie', text: ' zwei Wege, wie Ihr Team trotzdem Informationen austauscht, wenn Telefon und Handynetz nicht gehen.', zeilen: 3,
        loesung: ['z. B. feste Besprechungen im Büro (morgens und abends, Update); Notizen am schwarzen Brett; persönlich bei den Pflegebedürftigen vorbeifahren; Radio für offizielle Meldungen; Anlaufstellen der Gemeinde bzw. Feuerwehr nutzen (Feuerwehr und THW haben eigenen Funk). (je Weg 1 P. = 2 P.)'] },
    ],
    vortragLoesung: 'Katastrophe (Infrastruktur der Region betroffen) · Reihenfolge z. B. Bauer – Ott – Wolf – Schäfer, Kriterien Lebensgefahr/Zeitdruck und Unterstützung durch Angehörige · Tipp: feste Team-Besprechungen, Radio, keine Gerüchte.',
    check: [
      { f: 'Wen besuchen Sie wahrscheinlich zuerst – und warum?', a: ['Herrn Bauer – sein Sauerstoff reicht nur etwa 4 Stunden.', 'Frau Schäfer – sie spritzt Insulin.', 'Herrn Wolf – er hat eine Ehefrau.'], r: 0 },
      { f: 'Welche Ressource haben Frau Schäfer und Herr Wolf?', a: ['Angehörige, die helfen', 'Ein Notstromaggregat', 'Einen Sauerstoffkonzentrator'], r: 0 },
      { f: 'Was bedeutet „priorisieren“?', a: ['Nach Dringlichkeit entscheiden, wer zuerst Hilfe bekommt', 'Alle Pflegebedürftigen wie immer versorgen', 'Nur die Jüngsten versorgen'], r: 0 },
      { f: 'Wem melden Sie Risikopatienten wie Herrn Bauer?', a: ['Der Behörde bzw. dem Katastrophenstab', 'Der Lokalzeitung', 'Niemandem'], r: 0 },
      { f: 'Woher bekommen Sie verlässliche Informationen?', a: ['Offizielle Meldungen im Radio', 'Nachrichten in WhatsApp-Gruppen', 'Gerüchte im Treppenhaus'], r: 0 },
    ],
  },
  // ───────────────────────── D ─────────────────────────
  {
    id: 'D', emoji: '🌊', farbe: '2E75B6', hell: 'DDEBF7', nurGross: true,
    titel: 'Hochwasser im Seniorenheim',
    quelle: 'Pflegias-Kopiervorlage „Hochwasser“ (Bd. 2, S. 832); Pflegias Bd. 2, S. 837 (Vorbereitung, persönliche Vorsorge, Beispiel Elbehochwasser); Ich-kann-Liste W6 Nr. 1 und 3',
    situation: [
      'Sie sind Auszubildende bzw. Auszubildender im 2. Ausbildungsjahr im Seniorenheim „Am Fluss“. Seit Tagen regnet es stark. Viele Orte am Fluss stehen schon unter Wasser, Helfer aus anderen Landkreisen sind unterwegs. Am Morgen kommt die Warnung: Am Abend erreicht das Wasser auch das Heim.',
      'Das Erdgeschoss muss bis 16 Uhr geräumt werden. Alle ziehen in den 2. Stock um. Die Feuerwehr warnt: „Wenn das Wasser kommt, fällt der Strom aus. Dann geht auch der Aufzug nicht mehr.“ Sie räumen mit Ihrer Kollegin Frau Lehmann diese vier Zimmer:',
    ],
    personen: [
      ['Frau Huber (90)', 'bettlägerig; liegt im Pflegebett'],
      ['Herr Fuchs (78)', 'orientiert; sitzt im Rollstuhl'],
      ['Frau Engel (84)', 'Demenz; geht gut; versteht nicht, warum sie umziehen soll'],
      ['Herr Möller (75)', 'orientiert; geht mit einem Gehstock, kann Treppen steigen'],
    ],
    info: [
      'Manche Katastrophen entwickeln sich langsam (z. B. Hochwasser). Dann kann man **vorbereiten**: Menschen in ungefährdete Bereiche bringen, Material sichern, Helfer einweisen.',
      'Bei einem **Brand** gilt immer: **nie den Aufzug**. Hier brennt es nicht – der Aufzug geht aber nur, **solange Strom da ist**.',
      'Pflegende müssen sich auch **persönlich vorbereiten**: Wer versorgt meine Familie, wenn ich arbeiten muss?',
      'Vorrat für mehrere Tage (Wasser, Essen, Medikamente), Radio mit Batterien, Notgepäck mit Dokumenten (Ratgeber des Bundesamts für Bevölkerungsschutz, BBK).',
    ],
    woerter: [
      ['Hochwasser', 'Fluss tritt über die Ufer'],
      ['Erdgeschoss', 'unterstes Stockwerk'],
      ['ungefährdet', 'ohne Gefahr'],
      ['Notgepäck', 'Tasche mit dem Wichtigsten für ein paar Tage'],
      ['Vorkehrung', 'etwas, das man vorher tut, um vorbereitet zu sein'],
    ],
    aufgaben: [
      { nr: '1', op: 'Ordnen Sie', text: ' das Hochwasser ein: Notfall, Großschadensereignis oder Katastrophe? **Begründen Sie** mit einem Merkmal.', zeilen: 2,
        loesung: ['Katastrophe: viele Orte betroffen, Strom fällt aus (Infrastruktur), die Mittel vor Ort reichen nicht – Helfer aus anderen Landkreisen kommen. (1 P.)'] },
      { nr: '2', op: 'Begründen Sie', text: ' anhand von **zwei Kriterien**, in welcher Reihenfolge und auf welche Weise Sie die vier Personen in den 2. Stock bringen.', zeilen: 8,
        loesung: [
          'Kriterien: Abhängigkeit von Technik und Mobilität (Frau Huber und Herr Fuchs kommen nur mit dem Aufzug nach oben – der geht nur, solange Strom da ist → zuerst) · Hilfebedarf (Frau Huber: zwei Helfende, im Bett bzw. mit Tragestuhl) · Orientierung (Frau Engel versteht es nicht → Begleitung, vertraute Dinge mitnehmen) · Herr Möller kann die Treppe nehmen → mit klarer Anweisung später.',
          'Beispiel: 1. Frau Huber zu zweit im Bettenaufzug. 2. Herr Fuchs im Rollstuhl mit dem Aufzug. 3. Frau Engel begleiten (Foto, Kissen mitnehmen). 4. Herr Möller über die Treppe. Medikamente, Unterlagen und Hilfsmittel mitnehmen.',
          '(je Kriterium mit Fallbezug 1 P., schlüssige Reihenfolge mit Vorgehen 1 P. = 3 P.)',
        ] },
      { nr: '3', op: 'Nennen Sie', text: ' drei Vorkehrungen, die Sie zu Hause treffen, damit Sie in den nächsten Tagen arbeiten können. Sie haben zwei Kinder im Grundschulalter.', zeilen: 3,
        loesung: ['z. B. Betreuung der Kinder klären (Großeltern, Nachbarn); Notgepäck mit eigenen Medikamenten und Kulturtasche in den Dienst mitnehmen; Vorrat an Wasser und Essen; Radio mit Batterien, Handy-Akku laden; Familie informieren (Treffpunkt); Fahrweg zur Arbeit klären, Auto sicher parken. (je Vorkehrung 1 P. = 3 P.)'] },
    ],
    vortragLoesung: 'Katastrophe mit Vorwarnung · zuerst alle, die den Aufzug brauchen (solange Strom da ist) · Tipp: persönliche Vorsorge – Kinderbetreuung, Notgepäck, Vorrat.',
    check: [
      { f: 'Warum bringen Sie Frau Huber und Herrn Fuchs zuerst nach oben?', a: ['Sie brauchen den Aufzug – der geht nur, solange Strom da ist.', 'Sie sind die Ältesten.', 'Sie wohnen am weitesten vorne.'], r: 0 },
      { f: 'Was gilt bei einem Brand für den Aufzug?', a: ['Nie benutzen', 'Nur für Rollstühle benutzen', 'Immer zuerst benutzen'], r: 0 },
      { f: 'Wer kann die Treppe nehmen?', a: ['Herr Möller', 'Herr Fuchs', 'Frau Huber'], r: 0 },
      { f: 'Was hilft Frau Engel beim Umzug?', a: ['Eine Begleitperson und vertraute Dinge', 'Ein Liegendtransport', 'Eine schriftliche Anleitung'], r: 0 },
      { f: 'Welche Vorkehrung gehört zur persönlichen Vorsorge?', a: ['Die Betreuung der eigenen Kinder klären', 'Die Presse informieren', 'Den Aufzug abschalten'], r: 0 },
    ],
  },
  // ───────────────────────── E ─────────────────────────
  {
    id: 'E', emoji: '🚌', farbe: 'C00000', hell: 'F4D7D7',
    titel: 'Busunfall – Sichtung beim MANV',
    quelle: 'Pflegias Bd. 2, S. 835 (Tab. 1 Sichtungskategorien), S. 837 (GAMS-Regel), S. 838 (Vorsichtung, Anhängekarte); Ich-kann-Liste W6 Nr. 1 und 2',
    situation: [
      'Sie sind Auszubildende bzw. Auszubildender im 2. Ausbildungsjahr. Nach dem Spätdienst fahren Sie nach Hause. Vor Ihnen ist ein Reisebus von der Straße abgekommen und umgekippt. Aus dem Motorraum steigt Rauch. Viele Menschen rufen um Hilfe. Rettungsdienst und Feuerwehr sind alarmiert, aber noch nicht da.',
      'Wenig später ist die erste Notärztin vor Ort. Sie bittet Sie: „Helfen Sie mir bei der Sichtung!“ An der Sammelstelle sind:',
    ],
    personen: [
      ['Herr A. (45)', 'läuft umher; Schnittwunde am Unterarm, blutet wenig'],
      ['Frau B. (30)', 'Unterschenkel verformt, kann nicht gehen; wach, atmet normal, Puls 96/min'],
      ['Herr C. (60)', 'starke Blutung am Oberschenkel; blass, kaltschweißig; Puls 130/min; Nagelbettprobe 4 Sekunden'],
      ['Frau D. (72)', 'reagiert nur auf Schmerzreiz; Atemfrequenz 34/min'],
      ['Frau E. (19)', 'Prellung am Knie, humpelt, kann gehen; weint und zittert'],
    ],
    info: [
      'Bei einem MANV gibt es am Anfang **zu wenig Hilfe für alle**. Ziel der **Sichtung**: Möglichst viele sollen überleben. Jede verletzte Person bekommt eine **Anhängekarte**. Die Sichtung wird **wiederholt**, wenn sich der Zustand ändert.',
      'Sichtungskategorien: **SK I (rot)** vital bedroht – Sofortbehandlung · **SK II (gelb)** schwer verletzt – dringliche Behandlung · **SK III (grün)** leicht verletzt – nicht dringlich · **SK IV (blau)** ohne Überlebenschance (nur in Katastrophen) – palliative Versorgung · **schwarz:** tot.',
      'Als erste Helfende: **GAMS-Regel** – **G**efahren erkennen, **A**bsichern der Einsatzstelle, **M**enschenrettung unter Eigenschutz, **S**pezialkräfte nachfordern.',
    ],
    woerter: [
      ['Sammelstelle', 'Ort, an dem die Verletzten gesammelt werden'],
      ['sichten', 'Verletzte nach Dringlichkeit einteilen'],
      ['vital bedroht', 'in Lebensgefahr'],
      ['Anhängekarte', 'Karte, die an der verletzten Person befestigt wird'],
      ['Einsatzstelle', 'Ort des Unglücks'],
    ],
    aufgaben: [
      { nr: '1', op: 'Ordnen Sie', text: ' den Busunfall ein: Notfall, Großschadensereignis oder Katastrophe? **Begründen Sie** mit einem Merkmal.', zeilen: 2,
        loesung: ['Großschadensereignis (MANV): viele Verletzte gleichzeitig, am Anfang zu wenig Hilfe; die Infrastruktur funktioniert, Rettungsdienst und Kliniken der Region schaffen es mit zusätzlichen Kräften. (1 P.)'] },
      { nr: '2', op: 'Ordnen Sie', text: ' jeder Person eine Sichtungskategorie zu (in die Tabelle auf Seite 1). **Begründen Sie** anhand von **zwei Kriterien**, wem die Notärztin zuerst hilft.', zeilen: 6, tabelleSK: true,
        loesung: [
          'Herr A.: SK III (geht, leicht verletzt) · Frau B.: SK II (schwer verletzt, Atmung und Kreislauf stabil) · Herr C.: SK I (Schockzeichen: Puls 130, Nagelbettprobe über 2 Sek., kaltschweißig) · Frau D.: SK I (Bewusstsein gestört – AVPU: P, Atemfrequenz stark erhöht) · Frau E.: SK III (geht, leicht verletzt; braucht Betreuung).',
          'Kriterien: Lebensgefahr nach ABCDE (Atmung, Kreislauf, Bewusstsein) – Herr C. und Frau D. zuerst · Gehfähigkeit/Selbsthilfe – wer gehen kann (A., E.), ist meist leicht verletzt und kann warten.',
          '(Sichtungskategorien je 0,5 P., zwei Kriterien mit Fallbezug je 1 P.)',
        ] },
      { nr: '3', op: 'Beschreiben Sie', text: ' Ihr Vorgehen nach der GAMS-Regel, bevor die Notärztin da ist.', zeilen: 4,
        loesung: ['G: Rauch aus dem Motor (Brandgefahr), Verkehr, viele Verletzte · A: Warnblinker, Warnweste, Warndreieck, Abstand zum Bus · M: nur ohne eigene Gefahr Menschen aus dem Gefahrenbereich bringen, an einer Sammelstelle sammeln · S: Notruf 112 – Feuerwehr, Rettungsdienst, Polizei; Zahl der Verletzten nennen. (je Buchstabe 0,5 P. = 2 P.)'] },
    ],
    vortragLoesung: 'MANV · Herr C. und Frau D. SK I zuerst; Kriterien Lebensgefahr nach ABCDE und Gehfähigkeit · Tipp: GAMS, Eigenschutz, Zahl der Verletzten beim Notruf nennen.',
    check: [
      { f: 'Welche Sichtungskategorie bekommt Herr C.?', a: ['SK I (rot)', 'SK II (gelb)', 'SK III (grün)'], r: 0 },
      { f: 'Welche Sichtungskategorie bekommt Frau B.?', a: ['SK II (gelb)', 'SK I (rot)', 'SK III (grün)'], r: 0 },
      { f: 'Was ist das Ziel der Sichtung beim MANV?', a: ['Möglichst viele Menschen sollen überleben.', 'Wer zuerst kommt, wird zuerst behandelt.', 'Alle werden gleichzeitig behandelt.'], r: 0 },
      { f: 'Wofür steht das M in der GAMS-Regel?', a: ['Menschenrettung unter Eigenschutz', 'Material holen', 'Melden an die Presse'], r: 0 },
      { f: 'Frau E. wird plötzlich bewusstlos. Was gilt?', a: ['Die Sichtung wird wiederholt.', 'Sie bleibt grün.', 'Sie wird schwarz markiert.'], r: 0 },
    ],
  },
  // ───────────────────────── F ─────────────────────────
  {
    id: 'F', emoji: '🏥', farbe: '548235', hell: 'E2EFDA',
    titel: 'Katastrophenalarm in der Notaufnahme',
    quelle: 'Pflegias-Kopiervorlage „Eskalierende Demonstrationen“ (Bd. 2, S. 832) – entschärft, ohne Genfer Konventionen; Pflegias Bd. 2, S. 835, 836 und 839; Ich-kann-Liste W6 Nr. 2 und 4',
    situation: [
      'Sie sind Auszubildende bzw. Auszubildender im 2. Ausbildungsjahr in der Zentralen Notaufnahme des Kreisklinikums. Am Samstagabend stürzt beim Stadtfest eine Zuschauertribüne ein. Die Klinik löst Katastrophenalarm aus und arbeitet nach dem Katastrophenplan: Mehr Personal kommt, Betten werden frei gemacht. In 30 Minuten kommen 20 Verletzte mit Anhängekarten.',
      'Ihre Praxisanleiterin Frau Schuster sagt: „Bitte helfen Sie im Bereich für Leichtverletzte (grün).“ Plötzlich wollen vier Personen gleichzeitig etwas von Ihnen:',
    ],
    personen: [
      ['Herr Krüger (40)', 'Anhängekarte grün, Prellung am Arm; ruft laut: „Wann komme ich endlich dran?“'],
      ['Frau Lenz (55)', 'Anhängekarte grün; sitzt still, ist plötzlich sehr blass, schwitzt: „Mir wird schwarz vor Augen.“'],
      ['ein Vater', 'steht an der Tür: „Ist mein Sohn Tim bei Ihnen? Er war auf der Tribüne!“'],
      ['ein Reporter', 'mit Kamera: „Stimmt es, dass es schon Tote gibt?“'],
    ],
    info: [
      'Bei Katastrophenalarm arbeitet die Klinik nach dem **Katastrophenplan**: Aufnahme und Behandlung werden erweitert (mehr Personal, mehr Betten, Bereiche nach Sichtungskategorie).',
      'Die **Sichtung wird wiederholt**, wenn sich der Zustand einer Person deutlich ändert.',
      'Für **Angehörige** und für die **Presse** gibt es eigene Räume abseits der Behandlung. **Anfragen der Presse** immer an die Leitung verweisen.',
      '**Keine Gerüchte** und Falschmeldungen weitergeben – auch nicht in sozialen Netzwerken. Sie verunsichern die Menschen und können Helfende gefährden.',
    ],
    woerter: [
      ['Katastrophenalarm', 'Alarm, bei dem die Klinik nach einem besonderen Plan arbeitet'],
      ['Anhängekarte', 'Karte mit der Sichtungskategorie an der verletzten Person'],
      ['Angehörige', 'Familie oder enge Freunde'],
      ['Presse', 'Zeitung, Radio, Fernsehen'],
      ['Gerücht', 'Nachricht, von der man nicht weiß, ob sie stimmt'],
    ],
    aufgaben: [
      { nr: '1', op: 'Ordnen Sie', text: ' das Unglück ein: Notfall, Großschadensereignis oder Katastrophe? **Begründen Sie** mit einem Merkmal.', zeilen: 2,
        loesung: ['Großschadensereignis (MANV): viele Verletzte gleichzeitig; die Infrastruktur funktioniert; die Klinik schafft es mit mehr Personal nach dem Katastrophenplan. (1 P.)'] },
      { nr: '2', op: 'Begründen Sie', text: ' anhand von **zwei Kriterien**, um wen Sie sich zuerst kümmern und wie Sie mit den anderen drei umgehen.', zeilen: 8,
        loesung: [
          'Kriterien: Lebensgefahr bzw. Zustandsänderung (Frau Lenz: Schockzeichen → sofort Hilfe holen, hinlegen, Vitalzeichen, Sichtung wiederholen lassen) · Zuständigkeit nach dem Katastrophenplan (Vater → Angehörigenbetreuung bzw. Angehörigenraum; Reporter → Leitung bzw. Pressestelle) · Dringlichkeit (Herr Krüger: grün, stabil – freundlich vertrösten, Wartezeit erklären).',
          'Beispiel: 1. Frau Lenz. 2. Herrn Krüger kurz beruhigen. 3. Den Vater an die Angehörigenbetreuung verweisen bzw. begleiten lassen. 4. Den Reporter an die Leitung verweisen, nicht filmen lassen.',
          '(je Kriterium mit Fallbezug 1 P., schlüssige Reihenfolge mit Vorgehen 1 P. = 3 P.)',
        ] },
      { nr: '3', op: 'Formulieren Sie', text: ' Ihre Antworten an den Vater und an den Reporter.', zeilen: 4,
        loesung: ['Vater: z. B. „Ich verstehe Ihre Sorge. Ich darf Ihnen hier keine Auskunft geben. Bitte gehen Sie in den Raum für Angehörige – dort hilft man Ihnen, Ihren Sohn zu finden.“ Reporter: z. B. „Ich darf Ihnen keine Auskunft geben. Bitte wenden Sie sich an unsere Klinikleitung. Hier dürfen Sie nicht filmen.“ (je Antwort 1 P. = 2 P.)'] },
    ],
    vortragLoesung: 'MANV mit Katastrophenalarm der Klinik · zuerst Frau Lenz (Zustand verschlechtert), Kriterien Lebensgefahr und Zuständigkeit nach dem Katastrophenplan · Tipp: Presse an die Leitung, Angehörige in den Angehörigenraum, keine Gerüchte.',
    check: [
      { f: 'Um wen kümmern Sie sich zuerst?', a: ['Frau Lenz – ihr Zustand verschlechtert sich.', 'Herrn Krüger – er ruft am lautesten.', 'Den Reporter – er wartet schon lange.'], r: 0 },
      { f: 'Was passiert bei Frau Lenz mit der Sichtung?', a: ['Sie wird wiederholt.', 'Sie bleibt grün.', 'Sie wird gelöscht.'], r: 0 },
      { f: 'Wohin verweisen Sie den Reporter?', a: ['An die Leitung der Klinik bzw. die Pressestelle', 'An den Vater', 'An Frau Schuster'], r: 0 },
      { f: 'Wohin schicken Sie den Vater?', a: ['In den Raum für Angehörige', 'In den Behandlungsraum', 'Nach Hause'], r: 0 },
      { f: 'In der Klassengruppe steht: „Schon 10 Tote!“ Was tun Sie?', a: ['Nicht weiterleiten – keine Gerüchte verbreiten.', 'Schnell an alle weiterschicken.', 'Ein Foto aus der Notaufnahme dazu posten.'], r: 0 },
    ],
  },
];

// Einzelaufgabe im KA-Format (für alle) – anderer Ort und andere Personen als KA 2, Aufgabe 4.1
const EINZEL = {
  titel: 'Rauch in der Tagespflege',
  situation: [
    'Sie sind Auszubildende bzw. Auszubildender im 2. Ausbildungsjahr in der Tagespflege „Sonnenblume“. Die Tagespflege liegt im Erdgeschoss. Am Nachmittag riecht es plötzlich nach Rauch. Aus der Küche kommt dunkler Rauch, der Rauchmelder piept. Ihre Kollegin Frau Haas löst Alarm aus und ruft die Feuerwehr.',
    'Sie sagt: „Bringen Sie bitte die drei Gäste aus dem Ruheraum sofort durch die Terrassentür in den Garten zur Sammelstelle!“ Im Ruheraum sind:',
  ],
  personen: [
    ['Herr Kurz (77)', 'orientiert; sitzt im Rollstuhl, kann ihn selbst ein Stück fahren'],
    ['Frau Vogel (83)', 'Demenz; schläft im Sessel; erschrickt leicht und läuft dann weg'],
    ['Frau Stein (86)', 'nach einem Schlaganfall halbseitig gelähmt; sitzt im Ruhesessel und kann allein nicht aufstehen'],
  ],
  aufgabe: { nr: '1', op: 'Begründen Sie', text: ' anhand von **zwei Kriterien**, in welcher Reihenfolge und auf welche Weise Sie die drei Personen in Sicherheit bringen.' },
  loesung: [
    'Mögliche Kriterien: Mobilität und Hilfebedarf (Herr Kurz kann mit klarer Anweisung selbst losfahren; Frau Stein braucht Hilfe beim Aufstehen bzw. einen Rollstuhl) · Orientierung (Frau Vogel erschrickt, läuft weg → ruhig wecken, begleiten, im Garten nicht allein lassen) · Nähe zur Gefahr (Rauch aus der Küche; Terrassentür als kürzester Weg).',
    'Beispiel: 1. Herrn Kurz mit klarer Anweisung durch die Terrassentür zur Sammelstelle schicken. 2. Frau Vogel ruhig wecken und an der Hand mitnehmen; draußen Herrn Kurz bitten, bei ihr zu bleiben, oder eine Kollegin holen. 3. Frau Stein in einen Rollstuhl setzen (bzw. mit Rettungsgriff) und hinausbringen. Tür schließen, Vollzähligkeit an Frau Haas melden.',
    '(je Kriterium mit Fallbezug 1 P., schlüssige Reihenfolge mit Vorgehen 1 P. = 3 P.; andere begründete Reihenfolgen sind richtig. Nicht werten: Frau Vogel allein losschicken.)',
  ],
};

// Sicherung am Ende (Beamer und Mitschreibblatt)
const SICHERUNG = {
  kriterien: ['Nähe zur Gefahr bzw. Lebensgefahr', 'Mobilität und Hilfebedarf', 'Orientierung (z. B. Demenz → Begleitung)', 'Abhängigkeit von Geräten oder Medikamenten'],
  kommunikation: ['Klar und ruhig informieren – ohne Panik', 'Feste Meldewege: Lagemeldung an die Leitung (Wo? Was? Wie viele? Was wird gebraucht?)', 'Keine Gerüchte, keine Videos – auch nicht in sozialen Netzwerken', 'Presse an die Leitung verweisen'],
};

module.exports = { BEGRIFFE, VORTRAG, GRUPPEN, EINZEL, SICHERUNG };
