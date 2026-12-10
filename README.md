# Gesangs-App – Lyric-Blätter

Single-File-HTML-App (`index.html`) zum Anzeigen und Beschriften von Lyric-Blättern (PDF/Bild). Ablage und Sync über Google Drive (Scope `drive.file`), Hosting z. B. GitHub Pages.

## Einrichtung / Veröffentlichung

Die App besteht aus mehreren Dateien, die **zusammen im Hauptverzeichnis des GitHub-Pages-Repositories** `KrohnosHub/gesangs-app` (Branch `main`) liegen:

| Datei / Ordner | Zweck |
|---|---|
| `index.html` | die App (CSP-Hashes der Inline-Skripte stehen im `<meta>`-Tag) |
| `sw.js` | Service Worker (Offline-Betrieb, `VERSION` wird beim Release gesetzt) |
| `manifest.webmanifest` + `icons/` | Installation als App auf Handy/Tablet («Zum Startbildschirm») |
| `vendor/` | pdf.js und pdf-lib lokal (kein CDN nötig – Voraussetzung für Offline) inkl. Lizenzdateien |
| `samples/` | Klangbeispiele für die Einsing-Übungen |
| `tests/` | automatisierte Tests (siehe «Getestet») |
| `tools/finalize.py` | Release-Hilfsskript (CSP-Hashes + `sw.js`-Version) |
| `.github/workflows/tests.yml` | GitHub Action: Testsuite bei jedem Push/Pull Request |
| `poc-drive-share.html` | temporäre Testseite für «Gemeinsames Bearbeiten» (Phase 0, nicht Teil der App) |

**Veröffentlichen (Stand v2.58.0):** GitHub Pages liefert direkt den Stand von `main` aus; es gibt keinen manuellen Upload über die Weboberfläche mehr. Ablauf pro Version:

1. Änderung in `index.html` (und ggf. weiteren Dateien); `APP_VERSION` erhöhen und oben im Änderungslog einen Eintrag `### vX.Y.Z – …` ergänzen (sonst schlägt der Test in `01-static` fehl).
2. `python3 tools/finalize.py` – berechnet die CSP-Hashes neu (ohne sie startet die App nicht) und setzt die Version in `sw.js`.
3. `NODE_PATH=$(npm root -g) node tests/run.js` (Playwright + Chromium; Dauer ca. 5 Minuten, optional Filter wie `node tests/run.js 04`).
4. Commit und Push nach `main`; GitHub Pages veröffentlicht automatisch. Parallel läuft die GitHub Action **«Tests»** (`.github/workflows/tests.yml`): prüft, dass `tools/finalize.py` nichts mehr ändert (CSP-Hashes/`sw.js`-Version), und führt die komplette Testsuite aus. Das Ergebnis steht im Tab «Actions» (grüner Haken beim Commit); bei Rot die Fehlermeldung dort ansehen und korrigieren.
5. Sicherungskopie: aktuelle Dateien nach `C:\Users\matth\OneDrive\Musik\Gesangs-App`, die Vorversion davor nach `Archiv\vALT` (Zwischenstände werden nicht immer archiviert).

**Strengerer Ablauf (optional, wie bei Notator/Scholaplaner):** Änderungen auf einem Branch machen und per Pull Request nach `main` einspielen. Der Check «Tests» läuft dann vor dem Zusammenführen; mit einer Branch-Schutzregel («Require status checks to pass», Check `Tests`) lässt sich ein Merge bei roten Tests sperren (Einstellung unter Settings → Branches des Repositories, nur durch den Repository-Besitzer). Solange direkt auf `main` gepusht wird, veröffentlicht GitHub Pages **vor** dem Testergebnis.

In `index.html` oben im `CONFIG`-Block steht die `CLIENT_ID` (OAuth-Client-Typ «Webanwendung», JavaScript-Ursprung = `https://krohnoshub.github.io`). Bei einem anderen Hosting-Ort muss der Ursprung in der Google Cloud Console ergänzt werden (siehe «Fehlerbehebung: origin_mismatch»).

**Hinweis zu alten Datenständen:** Seit v2.0 speichern Notizen im Format v3. Ältere App-Versionen (v1.x) können Textfelder/Symbole daraus nicht darstellen. Nach einem Update die Seite einmal neu laden, ggf. zweimal, bis der Service Worker die neue Version übernommen hat.

## Änderungslog

### v2.65.0 – Offline pro Setliste für alle Geräte
- Im ⋯-Menü einer Setliste: «⤓ Offline für alle Geräte». Das Merkmal wird mit Drive abgeglichen (z. B. am PC setzen, das Tablet übernimmt es). Jedes Gerät lädt danach nach jedem Abgleich und sobald das Internet zurückkommt still alle Blätter und Audio-Dateien (Aufnahmen, Backing-Tracks, Referenzmelodie) der Songs dieser Setliste – auch neu hinzugefügte Songs.
- In Drive geänderte Blätter werden in der Offline-Kopie automatisch erneuert (lokal geänderte, noch nicht hochgeladene Text-Blätter bleiben unangetastet).
- In der Setliste steht der Stand für dieses Gerät («Blätter x/y · Audio x/y»), in der Übersicht ist sie mit «⤓ offline» markiert. «Jetzt einmalig offline speichern» (nur dieses Gerät) bleibt erhalten.
- Nur im Code und in den automatischen Tests geprüft, nicht am echten Gerät.

### v2.64.0 – Netzstatus-Anzeige
- Kleine Pille in der Kopfzeile: grün «Online», wenn Internet erreichbar ist, rot «Offline», wenn nicht (am Handy sehr schmal nur als Punkt). Geprüft mit einer echten Anfrage an Google alle 15 s und beim Wechsel des Netzes/beim Zurückkehren in die App – WLAN ohne Internet zeigt also «Offline». Hotspot und Heim-WLAN kann der Browser nicht unterscheiden (wie Schola-Planer Build 68 / Notator Build 471).
- Wird die Verbindung wieder erreichbar und sind Änderungen offen, gleicht die App einmal automatisch mit Drive ab.
- Nur im Code und in den automatischen Tests geprüft, nicht am echten Gerät.

### v2.63.0 – Anmeldung stört beim Üben nicht mehr
- Ein Tippen öffnet kein Google-Fenster mehr, solange ein Blatt (PDF/Text/Scan) offen ist, der Auftritts-/Übungsmodus läuft, der Mini-Player sichtbar ist oder Audio spielt; Anmelden nur noch über «Anmelden»/Balken oder beim nächsten Tipp in der Songliste
- Stille Erneuerung der Anmeldung beginnt früher (15 statt 5 Minuten vor Ablauf) und versucht es nach einem Fehlschlag schneller erneut
- Bearbeitungen sind in der Zwischenzeit lokal gesichert und werden nach der Anmeldung abgeglichen (Zähler «offen» im Statussymbol)

### v2.62.0 – PDF: Zeitangaben pro Abschnitt
- «⋯ Mehr › ⏱ Zeitangaben pro Abschnitt setzen (PDF)»: setzt vor jeden Abschnitt (Absatz) eines PDFs mit Textebene ein Textfeld «0:00» in den linken Rand; es ist eine normale Text-Annotation (antippen mit «T Text» = ändern, ziehen = verschieben). Bestehende Anmerkungen bleiben unverändert, das PDF muss nicht neu erzeugt werden. «⏱ Zeitangaben entfernen» löscht nur diese Felder

### v2.61.0 – Tablet: Bildschirm bleibt standardmässig an
- Auf Tablets (Touch, Bildschirm ≥ 600 px) ist «☼ Bildschirm an» ohne eigene Einstellung jetzt von Anfang an aktiv (wird beim Start und bei der ersten Berührung angefordert); wer den Knopf bewusst umschaltet, behält seine Wahl je Gerät. Auf PC und Handy bleibt es wie bisher aus

### v2.60.1 – Lyrics: vollständigster LRCLIB-Eintrag statt erster Treffer
- Gemeldet bei «Wanted Dead Or Alive»: es wurden Lyrics ohne die letzten Strophen geladen. Die Suche wählt nun unter allen passenden LRCLIB-Treffern (beide Abfragen zusammengelegt) den vollständigsten (meiste Zeilen), bei ähnlicher Länge die zeitgestempelte Fassung

### v2.60.0 – Dropbox: Hinweis auf neue Dateien beim Start
- Beim App-Start (verbunden, online, bei Google angemeldet) prüft die App den Dropbox-Ordner; neue, noch nicht importierte Dateien werden in einem Pop-up gemeldet, mit Knopf «Abgleichen & verknüpfen …» (öffnet den Abgleich mit Vorschau). Jede Datei wird nur einmal gemeldet

### v2.59.1 – Dropbox: App key wird geprüft
- Ein offensichtlich falscher App key (z. B. die eingefügte Weiterleitungs-URL) wird beim Speichern/Anmelden abgewiesen, statt eine Dropbox-Fehlerseite zu öffnen

### v2.59.0 – Dropbox: Instrumentals der Gesangslehrerin automatisch zuordnen
- Neu in ⚙ Einstellungen: Dropbox-Anmeldung (OAuth/PKCE direkt in der App; nur der «App key» einer eigenen kostenlosen Dropbox-App nötig, gilt via library.json auf allen Geräten) und Ordnername (Standard «Matthias Krohn - Gesangsunterricht»)
- «Ordner abgleichen»: liest die Audio-Dateien, ordnet sie über Titel/Interpret im Dateinamen den Liedern zu (Vorschau mit Abwahl, nicht Zuordenbares wird aufgelistet), kopiert sie als Backing-Track ins eigene Drive und legt die Verknüpfung «Instrumental» (📦, Link auf die Dropbox-Datei) an; bereits importierte Dateien werden übersprungen
- Manuell: im Song unter Verknüpfungen › «Aus Dropbox wählen …»
- Transposition (z. B. «_-2») wird aus dem Dateinamen erkannt; CSP um api.dropboxapi.com und content.dropboxapi.com ergänzt

### v2.58.0 – «Neuer Song»: Original & Karaoke sofort verknüpft
- Auch beim normalen Anlegen eines Songs läuft die automatische Suche nach Original- und Karaoke-Verknüpfungen jetzt gleich im Hintergrund (nicht erst beim ersten Öffnen des Verknüpfungen-Dialogs). Gleiche Regeln wie bei Songs aus den Vorschlägen.

### v2.57.3 – Songs aus den Vorschlägen: Original & Karaoke automatisch verknüpft
- Beim Anlegen über «＋ Song» werden zusätzlich zur angehörten Vorschau automatisch Original- und Karaoke-Verknüpfungen gesucht und hinterlegt (YouTube/Spotify, nur thematisch passende Treffer, nichts doppelt). Bisher lief diese Auto-Suche nur beim ersten Öffnen des Verknüpfungen-Dialogs.

### v2.57.2 – «Neu mischen» liefert wirklich Neues
- Jeder Durchgang nimmt andere Ausgangssongs (10 mit Last.fm, 6 Interpreten ohne Key), bis alle einmal dran waren; Vorschläge, die in der Sitzung schon gezeigt wurden, erscheinen nicht erneut. «Vorschläge holen» und ein Wechsel der Auswahl beginnen von vorn.

### v2.57.1 – Lyrics-Blatt für Songs aus den Vorschlägen
- «＋ Song» in den Lieder-Vorschlägen öffnet direkt die Lyrics-Suche, wie bei «Neuer Song».
- Ein Song ganz ohne Blatt lässt sich per Antippen öffnen: statt der Meldung «kein verfügbares Blatt» startet die Lyrics-Suche (betrifft auch bereits angelegte Songs aus Vorschlägen).

### v2.57.0 – Last.fm-Key auf allen Geräten
- Der Last.fm-API-Key wird beim Speichern in der Bibliothek (`library.json` im eigenen Drive, Feld `cfg`) abgelegt und auf alle angemeldeten Geräte übertragen; bei Konflikt gewinnt der zuletzt gespeicherte. Die Spotify-Zugangsdaten bleiben wie bisher pro Gerät.

### v2.56.2 – Lieder-Vorschläge: breitere Basis, relevante Vorschau
- Basis deutlich breiter: mit Last.fm-Key bis zu 20 Ausgangssongs (parallel abgefragt), ohne Key bis zu 8 verschiedene Interpreten (statt bisher 6 bzw. 3). «Neu mischen» wählt andere. Die Statuszeile nennt, wie viele Songs ausgewertet wurden.
- YouTube-Vorschau nur noch bei Treffern, die Interpret **und** Titel enthalten (kein «How to KISS a MAN …» mehr); sonst öffnet sich die YouTube-Suche. Vorschläge ohne ermittelten Titel öffnen ebenfalls die Suche statt eines geratenen Videos; «＋ Song» legt sie nicht mehr automatisch an.

### v2.56.1 – Lieder-Vorschläge: Korrekturen
- YouTube-Titel mit HTML-Entities (`&quot;` …) werden im Mini-Player, in der Linkliste und bei neuen Treffern korrekt angezeigt.
- Mini-Player liegt über Dialogen: Die Vorschau lässt sich bedienen, ohne das Vorschlags-Fenster zu schliessen.
- Ohne Last.fm-Key (MusicBrainz-Ersatz) wird zum Interpreten jetzt der bekannteste Titel per iTunes-Suche ergänzt (`connect-src` um `itunes.apple.com` erweitert).

### v2.56.0 – Lieder-Vorschläge
- Neu im Menü «＋ ▾ Neu»: «💡 Lieder-Vorschläge …». Aus einer Auswahl bestehender Songs (alle, Favoriten, Tag oder Ordner; zufällig gemischt) werden ähnliche Titel vorgeschlagen; vorhandene Songs erscheinen nie, Mehrfachtreffer stehen weiter oben, «✕» lehnt einen Vorschlag dauerhaft ab.
- Quelle: Last.fm (`track.getSimilar`) mit eigenem, kostenlosem API-Key (⚙ Einstellungen, nur lokal gespeichert). Ohne Key: grober Ersatz über MusicBrainz (Interpreten mit gleichem Genre-Tag, ohne Titel).
- «▶ Vorschau» sucht erst beim Antippen ein YouTube-Video (spart Kontingent) und spielt es im Mini-Player; «＋ Song» legt den Song samt YouTube-Link an.
- CSP: `connect-src` um `ws.audioscrobbler.com` und `musicbrainz.org` ergänzt.

### v2.55.0 – Text→PDF sieht standardmässig aus wie das Textblatt; Seitenzahl zuverlässiger
- PDF-Export aus Textblatt: Standard (Ränder 36 pt, Skalierung 100 %) entspricht jetzt der Bildschirm-A4-Seite – gleiche relative Schriftgrösse, Zeilenabstand, Absatzabstände und Seitenränder.
- Seitenränder der Textseite am Bildschirm fest (nicht mehr vom Fenster abhängig).
- Ein-/Zwei-Seiten-Anzeige beobachtet das Blatt laufend (Änderungen, Sichtbarkeit, Grösse, Schriften) statt nur beim Tippen.

### v2.54.0 – Textblatt: Seitenzahl folgt dem Inhalt
- Zwei-Seiten-Ansicht: passt der Text auf eine Seite, wird nur eine A4-Seite gezeigt (keine leere zweite); läuft er beim Bearbeiten über, öffnet sich die zweite automatisch – und umgekehrt.

### v2.53.0 – Zwei-Seiten-Ansicht: Textblatt als A4-Seiten, Scans ganz sichtbar
- Textblatt im Zwei-Seiten-Modus: zwei A4-Seiten; Text füllt erst Seite 1, dann Seite 2 (statt gleichmässiger Spaltenteilung). Verteilung per Leerzeilen steuerbar.
- Einseitige Blätter/Scans bleiben einseitig und werden bei aktiver Zwei-Seiten-Einstellung komplett ins Fenster skaliert.

### v2.52.1 – Kurzanleitung überarbeitet, neutrale Formulierungen
- Schritt 2: Geräte je auf eigener Zeile. Schritt 3: Lyrics werden automatisch gesucht, lassen sich bearbeiten und als PDF speichern; weitere Blätter sind optional (auch in der Willkommenskarte).
- Keine geschlechtsspezifischen Bezeichnungen mehr («Lehrperson», «Lernende», «Aufgaben der Lehrperson»). Der Tag «Lehrer-Aufgabe» bleibt unverändert, da er in bestehenden Daten steckt.

### v2.52.0 – Audio beim Teilen
- Der Teilen-Dialog kann Backing-Tracks mitsenden (Standard: an), die Referenzmelodie und die eigenen Aufnahmen nur per Haken (Standard: aus; es sind Stimmaufnahmen). Die Dateien liegen als «Songname – Backing – Dateiname» im Freigabe-Ordner. Nicht ladbare Dateien (z. B. offline) werden im Ergebnis genannt; «Aktualisieren» lädt alles neu hoch.

### v2.51.0 – Einstieg für neue Nutzer
- Neue Kurzanleitung (8 Schritte): Anmelden inkl. Hinweis auf das Google-Fenster «nicht überprüft», App installieren, Song anlegen und finden, Lesen/Blättern/Zeichnen, Symbole der Song-Leiste (mit Icons), Üben, Auftritt, Teilen/Offline/Sicherung.
- Leere Bibliothek zeigt eine Willkommenskarte mit den ersten drei Schritten und Knöpfen «Ersten Song anlegen» und «Kurzanleitung» (Seitenleiste und Startfläche).
- ❓-Knopf in der Seitenleiste öffnet die Kurzanleitung jederzeit.
- Anmeldeseite: aufklappbare «Hilfe bei der Anmeldung»; verständlichere Meldung bei «Zugriff verweigert».
- Spotify-Zugang in den Einstellungen als optional gekennzeichnet.
- Teilen neutral formuliert (nicht mehr «Lehrer»): Der Dialog nennt, was enthalten ist (PDFs, Links & Notizen) und was nicht (Audio).

### v2.50.0 – PDF mit/ohne Annotationen, Farb-Sammelknopf
- «⤓ PDF» ist wieder in der Werkzeugleiste (auch im Hochformat am Handy). Im Export-Dialog gibt es die Option «Mit Annotationen» (Standard an); ohne Haken wird das PDF ohne Zeichnungen, Texte und Symbole erstellt (Dateiname ohne «(annotiert)»).
- Farbwahl: In der Leiste stehen nur noch Schwarz, Rot, Blau, die gerade gewählte Farbe und ein bunter Sammelknopf; dieser öffnet ein Popup mit allen Farben (jetzt 12).
- Das Blatt passt sich neu ein, wenn sich die Höhe des Blatt-Bereichs ändert (z. B. beim Wechsel in den Zeichenmodus mit mehr Werkzeugen).

### v2.49.0 – Handy-Hochformat: Seitenwahl als kleines Chip am Blattrand
- Die untere Werkzeugleiste bleibt sicher einzeilig: Die Seitenwahl ist nicht mehr in der Leiste, sondern ein kleines Chip («‹ 1 / 2 ›») in einem nur 26 px hohen Streifen direkt unter dem Blatt. Es überdeckt keinen Text.

### v2.48.0 – Handy-Hochformat: einzeilige Werkzeugleiste, Seitenwahl in der Leiste
- Untere Leiste braucht nur noch eine Zeile: «⤓ PDF» ist ins Menü «⋯ Mehr» gewandert, der (im Hochformat wirkungslose) Doppelseiten-Knopf ist ausgeblendet.
- Die Seitenwahl («‹ 1 / 2 ›») sitzt kompakt in dieser Leiste; die eigene Leiste unter dem Blatt entfällt, das Blatt wird grösser. Wischen funktioniert weiterhin.

### v2.47.0 – Start-Tags für die vorhandenen Songs
- Einmalig beim nächsten Start: Die 19 bestehenden Songs erhalten Tags (Rock, Metal, Pop, Country/Folk, Ballade, Aufwärmen, Mehrstimmig, Weihnachten). Bestehende Tags bleiben, es wird nur ergänzt; pro Song geschieht das nur einmal, später entfernte Tags kommen nicht zurück. Zuordnung nach Songtitel.

### v2.46.0 – Handy-Hochformat: ganze Seite, Wischen, Kopfzeilen-Knopf oben
- Handy hochkant: Das Blatt wird automatisch so eingepasst, dass die ganze Seite sichtbar ist (statt 100 % Seitenbreite). Mit Zoom lässt sich weiter vergrössern.
- Waagrecht wischen wechselt die Seite (nur bei eingepasster Ansicht, Finger; beim Zoomen scrollt es wie bisher).
- Der Knopf «Kopfzeile ausblenden» (⌃) sitzt jetzt in der Kopfzeile selbst; ist sie ausgeblendet, holt ein kleiner Griff (⌄) am oberen Blattrand sie zurück.

### v2.45.0 – Seitensteuerung überdeckt keinen Text mehr
- Handy im Hochformat: Die Seitensteuerung («‹ Seite 2 / 2 Ende») liegt jetzt in einer eigenen Leiste unter dem Blatt statt darüber. Bei «Ganze Seite» wird zudem das tatsächliche Padding in die Passgrösse eingerechnet.

### v2.44.0 – Stille Anmeldung im Hintergrund
- Die Google-Anmeldung wird beim Start, beim Zurückkehren in die App, nach Wiederverbindung und kurz vor Ablauf des Tokens im Hintergrund erneuert (`prompt: none`, mit gemerktem Konto). Klappt das nicht, weil der Browser das Hintergrund-Fenster blockiert, erneuert wie bisher der nächste Tipp die Anmeldung. Das Zugriffstoken gilt bei Google weiterhin nur ca. 1 Stunde.

### v2.43.0 – «Alles offline» und Übersicht «Offline & Sync»
- «Alles offline speichern» lädt jetzt Blätter **und** Audio (Backing-Tracks, Aufnahmen, Referenzmelodie) – ein gemeinsamer Knopf in ⋯ Mehr, im Song- und im Setlisten-Menü.
- Zähler getrennt: «Blätter 35/35 · Audio 2/3» (vorher gemischt, z. B. 37/35).
- Songliste: ● erscheint nur, wenn alle Blätter und alle Audio-Dateien des Songs offline sind (keine Teilzustände).
- Neu: ⋯ Mehr → «📶 Offline & Sync»: pro Song jede Datei mit Stand «offline» und «in Drive», Gesamtstand und «Fehlende laden»; einzelne Fehler brechen das Laden nicht mehr ab.

### v2.42.0 – Start mit letztem Song standardmässig an
- «Beim Start zuletzt geöffneten Song laden» ist jetzt standardmässig eingeschaltet (Einstellungen → abschaltbar, pro Gerät).

### v2.41.0 – Doppelseite nur im Querformat
- Zwei-Seiten-Ansicht ist im schmalen Hochformat (Breite unter 900 px und höher als breit, also Handy und Tablet hochkant) automatisch aus; dort bleibt eine Seite gross lesbar. Die Einstellung bleibt gemerkt und greift sofort wieder, sobald das Gerät gedreht wird. Der Knopf erscheint im Hochformat gestrichelt, mit Hinweis.

### v2.40.0 – Dunkelmodus: Diagramme
- Diagramme in Einsingen, Pitch-Analyse, Verlauf und Stimmumfang haben im Dunkelmodus dunklen Grund und helle Linien/Beschriftungen (CSS-Variablen `--cv-*`, Akzentfarbe folgt der Palette). Notenblatt-Papier und Textblatt bleiben absichtlich hell.

### v2.38.0 – Setliste im Auftrittsmodus: Sprungmenü
- Im Auftrittsmodus aus einer Setliste: Knopf «♫ Setliste» in der Leiste springt direkt zu jedem Lied; die Seitenanzeige nennt zusätzlich das nächste Lied.

### v2.37.0 – Zuletzt geöffneten Song beim Start laden
- Neue Einstellung (⚙, pro Gerät, Standard: aus): «Beim Start zuletzt geöffneten Song laden». Öffnet das zuletzt angezeigte Blatt direkt statt der leeren Übersicht; ist es offline nicht verfügbar oder der Song gelöscht, startet die App wie gewohnt.

### v2.36.0 – Backing-Track im Karaoke-Schnellstart
- Ist ein Backing-Track als Datei abgelegt, erscheint er beim Schnellstart «🎧 Karaoke» (auch wenn kein Karaoke-Link existiert) und hat Vorrang vor Karaoke-Links – wie bei den Aufnahmen. Über ▾ / langes Drücken ist zwischen Backing-Dateien und Links wählbar (📌 merkt die Wahl).

### v2.35.0 – Neues Erscheinungsbild: Palette Bordeaux/Petrol, Dunkelmodus, Karten-Songliste (14.10.2026)
- **Palette** wählbar unter ⚙ Einstellungen → Darstellung: «Bordeaux + Altgold» (Standard) oder «Petrol»; **Modus** Automatisch (folgt dem Gerät) / Hell / Dunkel. Wird je Gerät gespeichert. Farben zentral als CSS-Variablen.
- **Kopfzeile in Akzentfarbe** (Anmelden-Knopf in Gold/Amber), Tab-Leistenfarbe der Browser-/Handyleiste folgt der Palette.
- **Songliste:** Karten mit Rand/Schatten, aktiver Song mit Akzentbalken, Ordner farblich abgesetzt mit Zähler-Badge, **Gruppenköpfe** (Buchstabe bei Titel, Interpret, Zeiträume bei «Zuletzt geöffnet/hinzugefügt»; ab 4 Songs), farbige **Tag-Chips** (max. 2 sichtbar, Rest als «+n»).
- Flächen gestuft (Hintergrund / Karten / getönte Leisten), «Lesen/Zeichnen» als Segment-Schalter, Schnellstart-Knöpfe mit Akzentumriss.
- **Dunkelmodus:** Oberfläche dunkel; das Notenblatt (PDF/Text) bleibt hell wie Papier. Diagramme in Einsingen/Pitch-Anzeigen behalten weissen Hintergrund.

### v2.34.0 – Schnellstart Original/Karaoke (14.10.2026)
- Neue Knöpfe «Original» und «Karaoke» in der Song-Leiste: ein Tipp startet bzw. pausiert die jeweilige Verknüpfung im Mini-Player. Lang drücken (Handy) / Rechtsklick (PC) / kleiner ▾-Pfeil = andere Version wählen; die Wahl wird als Schnellstart gemerkt. Anheften auch über 📌 in «Verknüpfungen».
- Ohne Anheften: zuletzt gespielte (dieses Gerät), sonst erste abspielbare Verknüpfung der Gruppe. x-minus (nur extern) kommt nie als Schnellstart in Frage.
- Aufnahmen → «Mitspielen mit»: abgelegter Backing-Track gewinnt immer; sonst die Karaoke-Verknüpfung (Schnellstart); ein Original wird nicht mehr automatisch vorgeschlagen.
- Favorit-Stern wandert in die Kopfzeile neben den Titel (steht zusätzlich unter «⋯ Mehr» und in der Liste).

### v2.33.0 – Doppelseite einpassen, Kopfbereich einklappbar und kompakter (14.10.2026)
- Doppelseite: standardmässig sind beide Seiten vollständig im Fenster (auf Breite **und** Höhe eingepasst, passt sich PC/Tablet/Handy und Drehen an). Die Zoom-Anzeige bezieht sich auf die Seitenbreite (z. B. 64 %–81 % am PC); «⤢» stellt die Einpassung wieder her. Mindestbreite pro Seite für kleine Fenster gesenkt.
- Neuer Knopf «⌃/⌄» in der Werkzeugleiste: blendet Kopfzeile und Song-Leiste/Blatt-Reiter aus und ein (Zustand wird gemerkt; nur bei geöffnetem Blatt wirksam, damit der Knopf immer erreichbar bleibt).
- Kompakter: Song-Leiste und Blatt-Reiter teilen sich eine Zeile (Handy: bei mehreren Blättern zwei Zeilen, bei nur einem Blatt wird der Reiter ausgeblendet); Kopfzeile niedriger (≈ 43 statt 55 px).

### v2.32.1 – Fix: rechte Seite der Doppelseite wurde weiss (14.10.2026)
- Die rechte Seite blieb weiss, wenn ihr Canvas neu aufgebaut wurde (Auftrittsmodus, Verlassen, Grössenänderung), weil das Grundbild nur bei geändertem Inhalt neu gezeichnet wurde; jetzt immer nach dem Neuaufbau.
- Schlägt das Rendern der rechten Seite fehl (z. B. Speichermangel auf Handy/Tablet), wird bis zu zweimal automatisch neu versucht.

### v2.32.0 – Songliste beim Start offen (Handy/Tablet) (14.10.2026)
- Auf Handy und Tablet (Seitenleiste als Overlay) öffnet sich die Songliste beim Start automatisch, solange noch kein Blatt offen ist.
- Hinweis «Wähle in der Songliste …» ohne «(☰ bzw. links)»; auf dem Tablet im verbleibenden Platz rechts neben der Liste, auf dem Handy entfällt er.

### v2.31.0 – Version sichtbar, Klaviatur-Klang unabhängig, Tablet-Hochformat (14.10.2026)
- **Version & Build sichtbar:** kleine Versionsanzeige unten in der Seitenleiste (antippen) und Eintrag «ℹ Version & Build» im ⋯-Menü: laufende App-Version, Build im Zwischenspeicher, Service Worker, Zustand der Klaviersamples, gewählte Klänge, «Neu laden».
- Die Klaviatur spielt standardmässig immer Klavier, unabhängig vom Instrument im Einsingen (dort war am PC vermutlich «Gitarre» gewählt); eigene Klangauswahl im Panel. Die Klang-Info im Panel entfällt (Quellenangabe jetzt im Version-Dialog und in `samples/piano/LICENSE.txt`).
- Tablet im Hochformat (ab 600 px Breite): bis zu 3 Oktaven, Tasten beschriftet, etwas höhere Tasten. Standard bei neuen Geräten ab 600 px: 3 Oktaven.

### v2.30.0 – Echte Klaviersamples (14.10.2026)
- Der Klavierklang (Klaviatur, Einsingen, Referenzmelodie) nutzt jetzt Aufnahmen eines Konzertflügels: «Salamander Grand Piano V3» von Alexander Holm, Lizenz **CC BY 3.0** (siehe `samples/piano/LICENSE.txt`). 21 Samples (C2–C7, im Terzabstand, ca. 1,5 MB, MP3-Fassung aus dem Repository Tonejs/audio); Zwischentöne per Tonhöhenverschiebung, Lautstärke angeglichen.
- Die Samples werden beim ersten Gebrauch (bzw. kurz nach dem Start) einmal geladen und bleiben offline im Cache. Bis dahin oder ohne Netz klingt weiterhin das synthetische Klaviermodell.
- Quellenangabe im Klaviatur-Panel. Neuer Test für Laden und Verwendung der Samples.

### v2.29.1 – Klaviatur: schwarze Tasten, weicherer Klavierklang (14.10.2026)
- Schwarze Tasten sind jetzt proportional zur Tastenbreite (bei 3 Oktaven berührten sie sich).
- Klavierklang: kürzeres Ausklingen, Klang wird nach dem Anschlag weicher (Tiefpass fährt zu), geringere Schwebung – weniger «Cembalo/E-Piano». Gilt auch fürs Einsingen. Weiterhin synthetisch; echte Samples bleiben als Option im Backlog.

### v2.29.0 – Klaviatur: Tondauer folgt dem Tastendruck (14.10.2026)
- Der Ton klingt, solange die Taste gedrückt ist (Maus, Finger, Computertaste), mindestens aber die «Mindestdauer» (Standard 1,5 s, Regler 0,2–6 s); danach klingt er kurz aus. Der Schalter «∞ Halten» aus v2.28.0 entfällt, weil das nun immer gilt.

### v2.28.0 – Klaviatur: Tondauer und Haltemodus (14.10.2026)
- Ein Ton klingt standardmässig etwa 1,5 s; ein Regler «Dauer» stellt 0,3–6 s ein.
- «∞ Halten»: Der Ton klingt, solange die Taste (Maus, Finger oder Computertaste) gedrückt ist, und klingt beim Loslassen kurz aus. Beide Einstellungen werden pro Gerät gemerkt.

### v2.27.0 – Virtuelle Klaviatur (13.10.2026)
- Schwebende Klaviatur am unteren Rand, überall verfügbar (Bibliothek, Blatt, Aufnahme-Dialog, Auftrittsmodus). Öffnen: 🎹 in der Kopfzeile bzw. Auftrittsleiste, Eintrag im ⋯-Menü oder Taste P.
- Klang = gewählter Instrumentklang der App. Anzeige von Notenname (deutsch: C, Cis, D, Es, … B, H) und Frequenz.
- Bedienung: Maus/Touch (mehrstimmig, Darüberwischen) oder Computertastatur (untere Reihe Y X C V B N M ab linkem C, obere Reihe Q W E R T Z U I eine Oktave höher; schwarze Tasten S D G H J bzw. 2 3 5 6 7).
- Bereich: Oktave verschieben, 1–3 Oktaven (Handy bis 2); Einstellung wird pro Gerät gemerkt. Minimieren auf die Leiste möglich; Mini-Player und Metronom rücken über das Panel.
- Neuer Test (tests/07).

### v2.26.0 – Verknüpfungen bearbeiten, Aufnahme mit Tempo/Tonhöhe (13.10.2026)
- Verknüpfungen: Der Knopf «→ Kategorie» ist weg. Der Bearbeiten-Knopf (✎) öffnet einen Dialog für Name und Kategorie (Original / Karaoke; x-minus nur Name).
- Neue Aufnahme: Das gewählte Backing startet nicht mehr beim Öffnen oder Auswählen, sondern mit dem Start der Aufnahme. Mit «▶ Vorhören» lässt es sich vorher unabhängig abspielen.
- Tempo (50–150 %, ohne Tonhöhenänderung) und Tonhöhe (±6 Halbtöne, nur Backing-Track-Dateien) lassen sich vor dem Start einstellen; während der Umrechnung ist «Aufnahme starten» kurz gesperrt.
- Neuer Test (tests/06).

### v2.25.0 – Zeichnen auf beiden Seiten der Doppelseite (07.10.2026)
- Die Zwei-Seiten-Ansicht bleibt auch im Zeichenmodus bestehen: Stift, Marker, Radierer, Text, Symbole und Auswahl funktionieren auf der linken und der rechten Seite.
- Die Seite unter Stift/Finger wird zur aktiven Seite (dezenter blauer Rahmen); Rückgängig, Seitennotizen und Auswahl folgen ihr.
- Linke und rechte Seite haben je eigene Zwischenspeicher – Zeichnen auf einer Seite zeichnet die andere nicht neu.
- Helligkeit/Kontrast gilt für beide Seiten. Tests: neuer Test für Zeichnen/Radieren/Auswählen/Rückgängig auf beiden Seiten.

### v2.24.0 – Uhr-Korrektur im Sync und automatische Drive-Sicherung (07.10.2026)
- **Uhr-Korrektur:** Alle Daten-Zeitstempel («neuester gewinnt») nutzen jetzt die Drive-Zeit statt der Geräteuhr. Die Abweichung wird bei jedem Upload (und, wenn der Browser den Date-Header freigibt, bei jeder Antwort) gemessen, über 5 Messungen geglättet und gespeichert; unter 4 s wird ignoriert. Weicht die Uhr um mehr als 2 min ab, erscheint einmal ein Hinweis. Bereits falsch gestempelte alte Einträge werden dadurch nicht rückwirkend korrigiert.
- **Automatische Sicherung:** Einmal täglich (geräteübergreifend nur einmal) legt der Abgleich `library-JJJJ-MM-TT.json` (Bibliothek + Annotationen) im Drive-Unterordner «Backups» ab; die letzten 7 bleiben. Zurückholen: «⋯ Mehr → ♻ Aus Drive-Sicherung …» – Einträge der Sicherung gewinnen, Neueres bleibt erhalten; Striche/Notizen auf Blättern werden dabei nicht verändert (liegen aber in der Datei). Das manuelle ZIP-Backup (mit PDFs/Audio) bleibt.

### v2.23.3 – Stabilität und Feinschliff nach Gesamtprüfung (07.10.2026)
- **Fehlerprotokoll:** unerwartete Fehler (auch abgewiesene Promises, Speicherfehler) werden still mitgeschrieben (letzte 30); «⋯ Mehr → 🐞 Fehlerprotokoll» zeigt sie zum Kopieren. Meldung, wenn der Gerätespeicher voll ist (vorher stiller Datenverlust-Risiko).
- Vollbild-Knopf: verweigert der Browser das Vollbild, erscheint ein Hinweis statt eines unbehandelten Fehlers.
- Handy: grössere Tippflächen (Song-Leiste, Blatt-Reiter, Favorit/«⋯» in der Liste), die Seitenzahl-Schaltfläche liegt nicht mehr über der geöffneten Songliste, Leertext passt zum Handy («☰»), Passwortfeld in den Einstellungen im gleichen Stil wie die anderen Felder.

### v2.23.2 – Auftrittsmodus: Vollbild und Menü (07.10.2026)
- Esc (bzw. Verlassen des Vollbilds) beendet jetzt auch den Auftrittsmodus – kein Auftritt ohne Vollbild mehr. «Vollbild» erscheint nur noch, wenn der Browser das Vollbild nicht selbst gestartet hat.
- Menü-Leiste erscheint, wenn die Maus an den oberen Rand geht; auf Handy/Tablet: oberen Rand antippen oder von oben nach unten wischen. Zusätzlich zeigt ein kleiner Knopf «⌄ Menü» oben in der Mitte, wo es herauskommt.

### v2.23.1 – Blätter-Pfeile besser sichtbar (07.10.2026)
- Die Pfeil-Knöpfe am Rand im Auftrittsmodus sind jetzt hell mit dunklem Pfeil und Rahmen (vorher dunkel auf schwarz, kaum sichtbar), grösser und mit fetterer Beschriftung.

### v2.23.0 – Zwei-Seiten-Ansicht und klareres Blättern im Auftrittsmodus (06.10.2026)
- **Blättern im Auftrittsmodus:** Beim Start erscheint ein Hinweis (linkes Drittel = zurück, rechtes Drittel = weiter, Mitte = Leiste; Wischen, Pfeiltasten/Bild auf-ab, Fusspedal). Dauerhaft sichtbare Pfeil-Knöpfe am linken/rechten Rand (antippbar, kurzes Aufleuchten beim Blättern); am Ende eines Lieds zeigen sie «⏭ nächstes Lied», sonst gesperrt. Knopf «ⓘ Blättern» in der Leiste zeigt den Hinweis erneut.
- **Zwei Seiten nebeneinander:** Knopf «▯▯» in der Werkzeugleiste und «▯▯ 2 Seiten» in der Auftrittsleiste (pro Gerät gemerkt). PDF: Doppelseiten 1–2, 3–4 …; die letzte, ungerade Seite steht allein links. Blättern springt um eine Doppelseite; Annotationen sind auf beiden Seiten sichtbar. **Zeichnen/Bearbeiten nur in der Einzelseite:** beim Wechsel zu «Zeichnen» wird automatisch eine Seite gezeigt, zurück in «Lesen» wieder zwei.
- **Text-Blätter:** zwei Spalten (auch beim Bearbeiten). Im Auftrittsmodus wird der Text in Doppelseiten (Spaltenpaaren) geblättert statt automatisch gescrollt (Auto-Scroll und Sync mit der Wiedergabe sind in dieser Ansicht aus).
- Bilder (Einzelseite) bleiben unverändert. Tests: `tests/04-spread.test.js`.

### v2.22.0 – Entwicklermodus «Neuen Nutzer simulieren» + Testsuite (05.10.2026)
- **Simulation:** `index.html?sim=NAME` startet die App als neuer Nutzer in einer komplett getrennten Umgebung (eigene IndexedDB `gesangs-app-sim-NAME`, localStorage-Schlüssel `sim_NAME_*`): leere Bibliothek, Kurzanleitung beim Erststart, nicht angemeldet. Die echten Daten bleiben unsichtbar und unberührt. Oranges Banner mit «Zurücksetzen» (löscht die Simulation) und «Beenden».
- Aktivieren: ⚙ Einstellungen → «Entwicklermodus (Test-Werkzeuge)» → «🧪 Neuen Nutzer simulieren …» (öffnet neuen Tab, verwaltet/löscht Simulationen). Meldet man sich in einer Simulation mit einem Google-Konto an, wird dessen Drive verwendet.
- **Testsuite** im Ordner `tests/`: `npm i -g playwright` (Chromium nötig), dann `node tests/run.js [Filter]`. Prüft CSP-Hashes, sw.js-Version, README-Eintrag, Start ohne Fehler, Titel/Interpret (Migration, Sortierung, Filter, Suche), Verknüpfungs-Kategorien, Sync-Anzeige, Einsingen-Einstellungen, Klang-Pegel, Handy-Layout und die Sim-Isolation. Umgebungsvariablen: `CHROMIUM` (Pfad zum Browser).

### v2.21.0 – Verknüpfungen: Kategorie wechseln, Spotify-Fehleinsortierung (02.10.2026)
- **Ursache:** Die Spotify-Suche «<Song> karaoke» ignoriert das Stichwort und liefert meist den Original-Titel. Derselbe Titel kam so in beiden Suchen vor und landete – je nach Antwortreihenfolge – unter «Karaoke» (gemeldet bei «Bad Moon Rising»).
- **Behoben:** Spotify-Treffer gelten nur als Karaoke, wenn Titel/Interpret das ausdrücklich sagen (Karaoke, Instrumental, Playback, Backing …); derselbe Titel wird nur einmal angeboten. YouTube: Treffer, die in beiden Suchen auftauchen und nicht als Karaoke beschriftet sind, gelten als Original.
- **Reparatur:** Bereits falsch einsortierte, automatisch gefundene Spotify-Links ohne Karaoke-Hinweis wechseln beim nächsten Laden zurück zu «Original».
- **Neu:** Pro Verknüpfung Knopf «→ 🎧 / → 🎤» zum Wechseln zwischen Original und Karaoke (YouTube und Spotify; x-minus.pro bleibt immer Karaoke).

### v2.20.2 – Sync-Anzeige «1 offen» und automatische Aktualisierung (02.10.2026)
- «n noch nicht in Drive» konnte dauerhaft stehen bleiben, wenn ein Eintrag nicht mehr abgleichbar war (Blatt gelöscht/verschoben oder kein lokaler Datensatz). Solche Einträge werden jetzt beim Abgleich entfernt. Nach der Migration der Interpret-Felder bleibt die Bibliothek ebenfalls nicht mehr als «offen» hängen.
- Antippen der Sync-Anzeige nennt bei Rest-Einträgen, was genau offen ist (Bibliothek / Notizen «…» / Text-Blatt «…»).
- Neue App-Version: Wird sie im Hintergrund installiert, lädt die App im Leerlauf selbst neu (kein Speicherstand offen, kein Dialog, kein Auftrittsmodus); sonst erscheint ein Hinweis zum Antippen. Vorher lief auf dem Handy oft weiter die alte Version.

### v2.20.1 – Klavier überarbeitet, Voreinstellungen (01.10.2026)
- Klavierklang neu modelliert: unharmonische Teiltöne, je Teilton eigenes Abklingen (schneller Anfangsabfall, dann langes Ausklingen), zwei leicht verstimmte Saiten, Hammer-Anschlag, leichter Raumhall. Weiterhin synthetisch (ohne Sample-Dateien).
- Einsingen merkt sich jetzt jede Änderung (Übung, Start, Wdh., Richtung, Tempo, Ablauf, Instrument) als Voreinstellung für das nächste Mal (pro Gerät). Das Metronom (Tempo, Takt, Betonung, Klang) tat das schon.

### v2.20.0 – Natürlichere Klänge im Üben-Bereich (01.10.2026)
- **Einsingen / Referenzmelodie:** Töne jetzt wahlweise als Klavier (Standard), Gitarre (gezupfte Saite), E-Piano, Orgel oder «Sanft» (alter Synthesizer). Auswahl «Instrument» im Einsingen-Dialog, gilt auch fürs Abspielen der Referenzmelodie. Die Klänge sind synthetisch erzeugt (keine Sample-Dateien), klingen also angenähert, nicht wie Aufnahmen echter Instrumente.
- **Neuer Ablauf «Einfach mitsingen (ohne Messung, kein Mikrofon)»:** Töne und Einzähler laufen, es wird nichts aufgenommen oder ausgewertet.
- **Metronom:** Standardklang jetzt «klassisch» (Holz-Tick/Tock, erster Schlag höher), alternativ «Klick». Auswahl im Metronom-Dialog; gilt auch für den Einzähler im Einsingen.

### v2.19.0 – Songtitel und Interpret getrennt (01.10.2026)
- Neues Song-Feld `ar` (Interpret); `n` ist jetzt nur noch der Songtitel. Liste, Kopfzeile und Setlisten zeigen den Titel gross und den Interpreten klein darunter.
- Sortierung: «Titel A–Z» und «Interpret A–Z» (Songs ohne Interpret am Ende); neuer Filter «Alle Interpreten»; die Suche findet Titel, Interpret, Tags und Ordner.
- **Migration:** Beim ersten Laden werden bestehende Namen «Interpret – Titel» (Trennzeichen -, – oder — mit Leerzeichen, erster Treffer) automatisch getrennt. Der ursprüngliche Name bleibt pro Song im Feld `n0` erhalten. Namen ohne Trenner bleiben Titel ohne Interpret.
- «Song umbenennen» fragt Titel und Interpret getrennt. Lyrics-/Link-Suche, Dateinamen, Exporte und Backup nutzen weiterhin «Interpret – Titel».
- Hinweis: Ein Gerät mit älterer App-Version zeigt nach der Migration nur den Titel; bitte alle Geräte aktualisieren.

### v2.18.0 – Stufe 3 der Überarbeitung: Handy und Politur (30.09.2026)
- Handy im Hochformat: Werkzeugleiste **unten** (Daumen-Reichweite), umbrechend statt seitlich scrollend; Blatt-Navigation nur noch über die schwebende Seitenanzeige.
- Einheitliche Linien-Icons (SVG) statt Emoji in Kopfzeile, Song-Leiste, Werkzeugleiste und Seitenleisten-Knöpfen (gleiches Aussehen auf Android/Windows/iOS). Menüeinträge in Popup-Menüs zeigen noch Emoji.
- **Kurzanleitung** (6 Schritte): erscheint einmal beim allerersten Start (nicht bei bereits angemeldeten Geräten), danach über «⋯ Mehr → ❓ Kurzanleitung».
- Nicht umgesetzt: automatisches Ausblenden von Kopfzeile/Song-Leiste im Lesemodus (Canvas-Grössenanpassung nicht geprüft).

### v2.17.0 – Stufe 2 der Überarbeitung: Struktur (30.09.2026)
- Seitenleiste: drei Reiter **Songs | Setlisten | Üben**; «Üben» enthält Aufwärmen, Metronom, Aufgaben, Stimmumfang mit Kurzbeschreibung.
- Oben «♪ Neuer Song» + «＋ ▾» (Blatt scannen, Neuer Ordner); unten «⚙ Einstellungen» + «⋯ Mehr» (Backup, Alle offline speichern).
- Werkzeugleiste: **📖 Lesen | ✏ Zeichnen**. Zeichenwerkzeuge (Stift, Marker, Radierer, Text, Symbole, Auswahl, Farben, Breite, Undo) erscheinen nur im Zeichnen-Modus. Selten Gebrauchtes (Ebenen, Helligkeit, Finger-Modus, Bildschirm an, Seite leeren) im «⋯ Mehr»-Menü.
- Text-Blatt: Schrift, Grösse, Zeilenabstand, Ausrichtung im Popover «Aa Format ▾».
- Audio-Dialog mit Reitern Aufnahmen | Backing | Melodie.

### v2.16.0 – Stufe 1 der Überarbeitung: Aufräumen (30.09.2026)

Erste von drei Stufen der Bedienungs-Überarbeitung (Analyse: Projektdokument «UI-Analyse-und-Vorschlaege»).

- **Reihenfolge logisch:** oben Song-Leiste, darunter die Blatt-Reiter, darunter die Werkzeuge des Blatts (vorher umgekehrt).
- **Song-Leiste aufgeräumt:** nur noch die Hauptaktionen (★ Favorit, 🎙 Aufnahmen, 🔗 Verknüpfungen, 📓 Journal, 📤 Teilen) plus «⋯ Mehr» (umbenennen, verschieben, Tags, Setliste, Blätter verwalten, Offline, löschen). Das ⋯-Menü in der Songliste enthält dieselben Einträge mit denselben Beschriftungen (eine gemeinsame Definition, `songActionItems()`).
- **Blatt-Reiter immer sichtbar** (auch bei nur einem Blatt), der aktive Reiter hat ein ✎ zum Umbenennen des Blatts, am Ende «＋ Blatt». Das ✎ in der Kopfzeile benennt den **Song** um (Tooltip entsprechend).
- **Kein «Speichern»-Knopf mehr.** Änderungen werden nach 0,3 s lokal gesichert, nach 2 s mit Drive abgeglichen (beim Schliessen/Wechsel sofort lokal). Das Status-Symbol oben zeigt den Stand («✓ Gespeichert», «● n noch nicht in Drive», «🔒 Nicht angemeldet») und gleicht per Tippen sofort ab.
- **Lesen als Standardwerkzeug auf allen Geräten:** Jedes Blatt öffnet im Lesemodus; zum Zeichnen Stift/Marker/… bewusst wählen.
- **Auftrittsmodus beschriftet:** «▶ Auftritt» statt unbeschriftetem ⛶ (im Auftrittsmodus heisst der Vollbild-Knopf «⤢ Vollbild»). Auf dem Handy ist der Anmelde-Knopf in der Kopfzeile ausgeblendet (Hinweisbalken und Status-Symbol übernehmen).
- Klarere Beschriftungen: «Finger: Auto», «Bildschirm an», «Helligkeit».

### v2.15.1 – Anmeldung: sichtbarer Hinweis + Erneuerung bei jedem Tippen (30.09.2026)

- **Ursache der «plötzlichen» Abmeldungen:** Die App nutzt Googles rein browserbasierte Anmeldung. Das Zugriffstoken gilt bei Google **nur etwa 1 Stunde** und lässt sich ohne Server nicht dauerhaft verlängern (kein Refresh-Token). Danach ist die App bis zur nächsten Anmeldung «abgemeldet» – unabhängig von Deploys. Ein Popup ohne Nutzeraktion blockiert der Browser, deshalb klappte die stille Erneuerung im Hintergrund nicht.
- **Neu:** Bei abgelaufener oder in unter 5 Minuten ablaufender Anmeldung erneuert **das erste Tippen/Klicken irgendwo in der App** die Anmeldung sofort (das Google-Fenster schliesst sich meist von selbst, wenn du schon zugestimmt hast). Bei Abbruch wird erst nach einer Pause (45 s bzw. 3 Min.) erneut versucht.
- **Neu:** Gelber Hinweisbalken unter der Kopfzeile, solange du abgemeldet bist («Bei Google abgemeldet – Änderungen bleiben vorerst nur auf diesem Gerät»), mit Knopf «Anmelden»; offline entsprechender Hinweis. Das Status-Symbol oben zeigt «🔒 Nicht angemeldet» und meldet bei Tipp an.
- Im Auftrittsmodus wird bewusst nichts eingeblendet oder geöffnet.
- Änderungen gehen dabei nie verloren: sie werden lokal gespeichert und nach der Anmeldung abgeglichen.

### v2.15.0 – PDF-Export-Vorschau zeigt alle Seiten (30.09.2026)

- Der Export-Dialog für Text-Blätter zeigt jetzt **alle Seiten** als Miniaturen (statt nur Seite 1), jeweils mit «Seite x von y»; darunter die Gesamtzahl der Seiten und die Dateigrösse. Der Vorschaubereich scrollt für sich, die Regler (Seitenränder, Skalierung) bleiben sichtbar und aktualisieren die Vorschau weiterhin live.
- Neu: Schalter «Grosse Ansicht (eine Seite pro Zeile)» für bessere Lesbarkeit einzelner Seiten. Aus Speichergründen werden höchstens 30 Seiten vorgeschaut (Export selbst ist nicht begrenzt).
- Technik: `renderPdfPreview()` rendert alle Seiten in einen Container (bricht veraltete Durchläufe ab); die Inline-Skript-Prüfsumme in der Content-Security-Policy wurde neu berechnet (**bei jedem Build nötig**, sonst startet die App gar nicht).

### v2.14.2 – Kleinigkeit: Text im leeren Startbild aktualisiert (30.09.2026)

- Der Hinweistext im leeren Startbild («Wähle links ein Blatt aus oder lade ein neues hoch.») stammte noch aus der Zeit vor v2.0, als es nur einzelne Dateien statt Songs gab. Jetzt: «Wähle links einen Song aus oder lege über «♪ Neuer Song» einen neuen an.»

### v2.14.1 – Fehlerbehebung: Startbild nach Blatt-Entfernen (30.09.2026)

- **Bugfix:** Wurde über «Blätter verwalten» das gerade im Viewer geöffnete Blatt entfernt (🗑) und danach «Fertig» gedrückt, landete man bisher im komplett leeren Startbild ohne Songauswahl – selbst wenn der Song noch weitere Blätter hatte. Jetzt bleibt man in diesem Fall im selben Song, auf dem nächsten verbleibenden Blatt. War es das letzte Blatt des Songs, bleibt es beim bisherigen, sinnvollen Verhalten (Song gilt als gelöscht, Startbild).

### v2.14.0 – PDF-Export: Vorschau mit einstellbaren Seitenrändern/Skalierung (30.09.2026)

- **Ursache der grossen Text-Blatt-PDFs geklärt:** Die Schriftgrösse im Text-Blatt selbst entspricht im PDF direkt der Punktgrösse – bei Vektortext (kein gerastertes Bild) ist die Dateigrösse aber praktisch unabhängig davon, wie klein diese Zahl ist; eine kleinere Schrift im Text-Blatt macht die PDF-Datei darum kaum kleiner. Die PDF-Inhalte sind zudem bereits komprimiert (Flate) – hier war keine zusätzliche, «kostenlose» Verkleinerung möglich, ohne die Erzeugung grundlegend umzubauen.
- **Neuer Export-Dialog mit Vorschau:** «⤓ PDF exportieren» bei einem Text-Blatt zeigt jetzt zuerst eine Vorschau (Seite 1) sowie zwei Regler für **Seitenränder** (24–90 pt) und **Skalierung** (70–130 %) des gesamten Dokuments. Beide wirken sich – anders als die Schriftgrösse im Text-Blatt – über den Seitenumbruch tatsächlich auf die Seitenzahl und damit auf die reale Dateigrösse aus; die Vorschau (inkl. angezeigter KB-Grösse) aktualisiert sich bei jeder Änderung. «Als Blatt zum Song hinzufügen» und die Songtitel-Überschrift funktionieren wie bisher, jetzt mit den gewählten Einstellungen.
- Annotierte/gescannte PDFs (aus Blättern mit Handschrift/Symbolen) nutzen weiterhin den bisherigen Export-Dialog ohne diese Regler – dort ist die Grösse durch die Vorlage bestimmt, nicht durch Textumbruch.
- Zurückgestellt (Idee für später, nicht umgesetzt): Symbol-Stempel im Text-Blatt-PDF werden weiterhin als kleine gerasterte Bilder eingebettet (~1,3 KB je verwendetem Symbol); eine native Vektor-Zeichnung wäre ein grösserer Umbau für einen in der Praxis kleinen Gewinn (reale Text-Blätter bleiben auch mit vielen Symbolen unter 20 KB).

### v2.13.0 – Verknüpfungs-Titel änderbar, Vorschlags-Limit korrigiert (30.09.2026)

- **✎ Titel einer Verknüpfung nachträglich änderbar:** Bisher liess sich der Titel eines Links (z. B. YouTube) nur beim erstmaligen manuellen Hinzufügen per Eingabe-Dialog setzen; automatisch gefundene Vorschläge bekamen gar keinen eigenen Titel und Änderungen waren danach nicht mehr möglich. Jeder Link im Dialog «🔗 Verknüpfungen» hat jetzt einen ✎-Knopf zum Ändern des Titels – sowohl bei manuell als auch automatisch hinzugefügten Verknüpfungen.
- **Vorschlags-Limit klar geregelt:** Automatisch gefundene Vorschläge (YouTube/Spotify) sind auf höchstens 3 je Bereich (Original/Karaoke) begrenzt – jetzt als ausdrückliche Regel in `addLink()` verankert statt sich implizit aus der Aufräum-Logik zu ergeben. Wird die Grenze erreicht, erscheint ein Hinweis statt eines stillen Nichtstuns. Von Hand eingefügte Links (eingefügter YouTube-/Spotify-/x-minus.pro-Link) sind davon ausdrücklich nicht betroffen und bleiben unbegrenzt hinzufügbar.

### v2.12.0 – Persönliche Bestaufnahme, Mehrstimmigkeit/Duett-Referenz (28.09.2026)

- **🏆 Persönliche Bestaufnahme pro Song:** Die Aufnahme mit der höchsten Treffsicherheit (Melodie-Treffer, falls eine Referenzmelodie hinterlegt ist, sonst allgemeine Treffsicherheit) wird sowohl in «Aufnahmen & Backing-Track» als auch im «📈 Fortschritt»-Vergleich mit einer 🏆-Markierung hervorgehoben – als einfache Vergleichs-Bestmarke, ohne eigenen Dialog. Aufnahmen, deren gespeicherte Analyse nicht mehr zur aktuell hinterlegten Referenzmelodie passt (z. B. nach einem Transponieren), werden dabei übergangen, auch wenn ihr alter Wert höher wäre.
- **🎶 Mehrstimmigkeit / Duett-Referenz:** Enthält die hochgeladene Referenzdatei (MIDI/MusicXML) mehr als eine Spur/Stimme, lässt sich im Referenz-Abschnitt zusätzlich eine zweite Spur derselben Datei als Duett-/Harmoniestimme auswählen (inkl. eigener Transposition). Sie erscheint beim «▶ Anhören» leiser mitgespielt sowie – in einer zweiten, farblich abgesetzten Notenbalken-Reihe – im Live-Overlay während der Aufnahme. Rein informativ: Die Treffsicherheits-Wertung bezieht sich weiterhin ausschliesslich auf die Hauptstimme.
- OMR (Vorschlag A, Phase 1) und Wearable-Fernsteuerung weiterhin zurückgestellt.

### v2.11.0 – Tonart-Vorschlag sofort bei der Referenzmelodie (27.09.2026)

- **Transpositionsvorschlag direkt im Dialog «Aufnahmen & Backing-Track»:** Beim Hinzufügen (oder Ändern der Spur/Transposition) einer Referenzmelodie erscheint sofort ein Hinweis, ob sie in den aktuellen komfortablen Umfang passt (aus «📏 Umfang», Median der letzten Aufnahmen) – bei Bedarf mit Transpositionsvorschlag in Halbtönen und einem direkten «↧ Übernehmen»-Knopf. Bisher musste man dafür erst nachträglich den separaten «📏 Umfang»-Dialog öffnen.
- OMR (Vorschlag A, Phase 1) nach dem Machbarkeitstest vorerst zurückgestellt (zu aufwendig für die seltene Nutzung); Wearable-Fernsteuerung weiterhin offen.

### v2.10.0 – Stimmumfang-Tracking, Live-Pitch-Overlay (26.09.2026)

Erste Umsetzung aus der Weiterentwicklungs-Planung: Stimmumfang-Tracking sowie Phase 2 von «Vom Playback- zum Feedback-Tool» (Vorschlag A). OMR (Phase 1, automatische Notenerkennung aus gescannten Noten) und die Wearable-Fernsteuerung sind bewusst noch nicht enthalten – dazu zuerst ein Machbarkeitstest bzw. eine Konzeptklärung, wie besprochen.

- **📏 Stimmumfang (neu, in der Seitenleiste unter «Üben»):** Wertet die ohnehin bei jeder Aufnahme berechnete Tonhöhen-Kennzahl (5./95. Perzentil) liederübergreifend aus: ein Verlauf über die Zeit, der aktuelle «komfortable» Umfang (Median der letzten Aufnahmen) sowie der bisher insgesamt erreichte Umfang. Pro Song wird der benötigte Umfang mit dem eigenen komfortablen Umfang verglichen – aus der Referenzmelodie, falls hinterlegt, sonst grob aus den eigenen bisherigen Aufnahmen dieses Songs – und bei Bedarf ein Transpositionsvorschlag in Halbtönen angezeigt. Ist eine Referenzmelodie hinterlegt, lässt sich der Vorschlag direkt per Knopf («↧ Übernehmen») auf deren Transposition anwenden.
- **Live-Pitch-Overlay während der Aufnahme (Vorschlag A, Phase 2):** Die Anzeige während des Singens zeigt jetzt, wie bei Ultrastar/Rock Band, auch die *kommenden* Töne der Referenzmelodie als Balken, die auf eine feste «Jetzt»-Linie zulaufen (möglich, weil die Melodie ja schon vor der Aufnahme komplett geladen ist) – nicht mehr nur die bereits gesungene Vergangenheit. Die eigene Tonspur ist dabei laufend grün/orange/rot nach Treffergenauigkeit eingefärbt (wie in der Tonhöhenanalyse nach der Aufnahme), dazu eine laufend mitgezählte Treffsicherheit unter der Anzeige.

### v2.9.0 – Sicherheit, Speicher, Reaktionsfähigkeit, Sync, Seitenleiste, Zusammenführen (26.09.2026)

Umsetzung der Vorschläge aus der v2.8.5-Prüfung (ausser Punkt 3, wie gewünscht: der Anmelde-Token bleibt bewusst in `localStorage`, nicht in `sessionStorage`, damit er den Neustart der App/des Browsers übersteht).

- **Spotify-Zugangsdaten:** Das Spotify-Secret steht nicht mehr fest im Quellcode. Stattdessen gibt es unten in der Seitenleiste einen neuen Knopf **«⚙ Spotify-Zugangsdaten»**: dort selbst eine Spotify-App anlegen und Client-ID/Secret eintragen – diese werden nur lokal auf dem jeweiligen Gerät gespeichert (`localStorage`), nicht in der synchronisierten Bibliothek. **Wichtig:** Ohne eigene Zugangsdaten funktioniert die automatische Spotify-Verknüpfungssuche nicht mehr; das alte, alle Geräte betreffende Secret wurde aus Sicherheitsgründen entfernt und sollte in der Spotify-Entwicklerkonsole zurückgezogen werden. Der YouTube-API-Schlüssel steht weiterhin im Code (das ist bei einer reinen Web-App unvermeidlich) – er sollte in der Google-Cloud-Konsole auf die Website-Adresse (HTTP-Referrer) eingeschränkt werden, falls noch nicht geschehen.
- **Content-Security-Policy:** Zweite Verteidigungslinie gegen eingeschleusten Code (zusätzlich zur Bereinigung von Text-Blättern aus v2.8.5): Ein Sicherheits-Header (CSP) erlaubt im Browser nur noch das eigene, mit der jeweiligen Version fest verknüpfte Programm sowie Google/YouTube/Spotify; ein eingeschleustes `<script>` (z. B. über eine Sicherheitslücke in einer der eingebundenen Bibliotheken) würde vom Browser blockiert.
- **Handy – Speicher beim Zoomen:** Beim starken Hineinzoomen in ein Blatt wird auf dem Handy ein kleineres Speicherbudget für das Bild verwendet als auf dem PC (weiterhin scharf genug), dazu wird nicht mehr benötigter Bildspeicher sofort freigegeben statt erst beim nächsten Aufräumen des Browsers.
- **Backup/Wiederherstellen:** Läuft speicherschonender – die ZIP-Datei wird beim Wiederherstellen nicht mehr komplett in den Arbeitsspeicher geladen, sondern nur die benötigten Teile gelesen; das Erstellen eines Backups kopiert vorhandene Daten nicht mehr unnötig doppelt in den Speicher. Merklich bei grossen Bibliotheken mit vielen/grossen Blättern.
- **Tonart-Umrechnung im Hintergrund:** Läuft jetzt, wo möglich, in einem separaten Hintergrund-Prozess (Web Worker) statt die Bedienoberfläche während der Berechnung zu blockieren. Das Live-Stimmgerät während der Aufnahme misst nur noch rund 25× pro Sekunde statt bis zu 120×/Sekunde – für das Auge weiterhin flüssig, spart aber spürbar Akku/Prozessorlast, gerade auf älteren Handys.
- **Automatischer Abgleich mit Drive:** Läuft alle 2 statt bisher jede Minute und pausiert komplett während des Auftrittsmodus (spart Anfragen/Akku genau dann, wenn es am meisten stört); beim Verlassen des Auftrittsmodus wird sofort nachgeholt, damit Änderungen von anderen Geräten zügig ankommen. Eigene Änderungen werden davon unabhängig wie bisher zeitnah gesichert.
- **Programm-Update im Hintergrund:** pdf.js, Schriften und weitere mitgelieferte Bibliotheken (zusammen ca. 4,7 MB) werden nicht mehr bei jeder neuen Version erneut heruntergeladen, sondern bleiben über Versionen hinweg zwischengespeichert, solange sich ihr Inhalt nicht ändert. Nur die eigentliche App-Datei wird wie gewohnt bei jedem Update neu geladen.
- **Seitenleiste bei vielen Songs:** Die Suche reagiert jetzt entprellt (kein voller Neuaufbau der Liste bei jedem Tastendruck), und die Song-/Blattzuordnung beim Rendern verwendet ein Nachschlagewerk statt die Dateiliste pro Song erneut zu durchsuchen. Bei hunderten Songs deutlich flüssiger, insbesondere beim Tippen in die Suche.
- **Zusammenführen (weitere Randfälle):** Ein Blatt, das auf einem Gerät zwischenzeitlich zu einem anderen Song verschoben wurde, taucht nach dem Abgleich nicht mehr fälschlich zusätzlich im alten Song auf. Werden auf zwei Geräten unabhängig voneinander verschiedene Songs zur selben Setliste hinzugefügt, bevor synchronisiert wurde, gehen diese Ergänzungen nicht mehr verloren (in dem seltenen Fall, dass gleichzeitig auf einem Gerät ein Song aus derselben Setliste entfernt wird, kann er dadurch in Einzelfällen wieder auftauchen – ein deutlich selteneres Problem als der bisherige garantierte Datenverlust).

### v2.8.5 – Prüfung: Sicherheit, Stabilität, Performance (26.09.2026)

Ergebnis einer umfassenden Prüfung des Codes. Gefundene Fehler und Sicherheitslücken sind behoben:

- **Sicherheit**
  - **Text-Blätter:** Eingeschleuster Code in einem Text-Blatt (z. B. aus einem manipulierten Backup oder von jemandem mit Zugriff auf den Drive-Ordner) wurde schon beim Laden ausgeführt, bevor die Bereinigung griff. Jetzt wird im abgeschotteten Dokument geparst.
    - Nur noch eigene Klassen und erlaubte Stile (Schriftgrösse, Zeilenabstand, Schrift, Ausrichtung, fett/kursiv/unterstrichen) werden übernommen, keine Anfragen an fremde Server.
    - Backup und Wiederherstellen bereinigen Text-Blätter ebenfalls.
  - **Teilen:** «Aktualisieren» und «Freigabe beenden» prüfen, ob die gemerkte Ordner-ID wirklich ein eigener «Freigabe – …»-Ordner im App-Ordner ist. Eine manipulierte ID konnte bisher den ganzen App-Ordner in den Papierkorb verschieben.
  - **Externe Links:** werden nur noch als `https://` geöffnet.
  - **Backup-ZIP:** Grössen- und Grenzprüfungen beim Entpacken schützen vor «ZIP-Bomben» und beschädigten Dateien.
  - **Bibliothek:** Beim Zusammenführen werden gefährliche Schlüssel (`__proto__` …) ignoriert.
- **Stabilität und Daten**
  - **Anmerkungen:** Beim schnellen Wechsel zwischen Blättern (erstes Öffnen auf einem Gerät) konnten die Striche eines Blatts in die Anmerkungsdatei eines anderen geschrieben werden. Behoben, ebenso eine Fehlermeldung «Synchronisierung fehlgeschlagen» beim Blattwechsel während des Abgleichs.
  - **Zusammenführen:** Bibliothek wird jetzt auf allen Geräten identisch zusammengeführt.
    - Vorher konnten zwei Geräte bei umsortierten Blättern bzw. gleichzeitigen Links die Bibliothek endlos abwechselnd hochladen, und die neue Reihenfolge ging verloren.
    - Gelöschte Aufnahmen/Links kommen auch dann nicht zurück, wenn ein anderes Gerät sie kurz davor noch geändert hat (z. B. Tonhöhenanalyse).
  - **Offline-Kopien:** Aufnahmen, Backing-Tracks und Referenzmelodien wurden bei jedem Abgleich (jede Minute) aus dem Offline-Speicher gelöscht und jedes Mal neu geladen. Behoben: sie bleiben offline verfügbar.
  - **Löschen:** Schlägt das Löschen in Drive fehl (z. B. offline), bleibt das Blatt beim Song (vorher war es danach unsichtbar), und ein Song wird nur gelöscht, wenn alle Blätter gelöscht werden konnten.
  - **Aufnahme:** Versehentliches Schliessen (Esc/Tippen daneben) während der Aufnahme bzw. mit noch nicht gespeicherter Aufnahme fragt nach. Doppeltes Antippen von «Start» öffnet kein zweites Mikrofon; wird der Dialog während der Mikrofon-Freigabe geschlossen, wird das Mikrofon wieder freigegeben. Gleiches beim Einsingen.
  - **Tonart-Umrechnung:** Beim schnellen Trackwechsel konnte ein Track die Tonspur des vorherigen bekommen. Behoben.
  - **Drive-Anfragen:** Anfragen haben ein Zeitlimit; eine hängende Anfrage blockierte vorher den ganzen Abgleich.
  - **Lokaler Speicher:** Schliesst der Browser die Verbindung zur lokalen Datenbank im Hintergrund (Samsung Internet), wird sie automatisch neu geöffnet, statt Änderungen still nicht mehr zu speichern.
  - **Tonhöhenverlauf:** Sehr lange Aufnahmen zeigen den Verlauf korrekt.
  - Referenzmelodie und Einsingen starten den Ton zuverlässiger.
- **Performance**
  - **Arbeitsspeicher:** Abgespielte Audio-Dateien und Aufnahme-Vorschauen belegen nach dem Stoppen keinen Arbeitsspeicher mehr (vorher bis zum Neuladen, je Track mehrere MB). Der Tonart-Zwischenspeicher hält höchstens 2 Fassungen.
  - **Drive-Upload:** Das Öffnen eines Blatts lädt nicht mehr jedes Mal die ganze Bibliothek nach Drive hoch («zuletzt geöffnet» geht mit dem nächsten Abgleich mit).
  - **Weniger Arbeit im Hintergrund:**
    - Die Blattliste wird nur bei Änderungen lokal gespeichert und neu angezeigt, nicht mehr jede Minute.
    - Die Seitenleiste wird beim Offline-Speichern vieler Blätter gebündelt statt pro Blatt neu gezeichnet.
    - Der A–B-Zeitgeber läuft nur bei aktiver Schleife.
  - **Aufräumen:** Grabsteine (gelöschte Links/Aufnahmen/Aufgaben) werden nach 180 Tagen entfernt, damit `library.json` nicht unbegrenzt wächst. Gespeicherte Tonhöhenanalysen gelöschter Aufnahmen werden mitgelöscht.

### v2.8.4 – Seitenleiste zeigt nur noch Songs (25.09.2026)

- **Fehler behoben:** Beim Anlegen neuer Songs mit Text-Blatt und Scans erschienen die Blätter zusätzlich als eigene Einträge in der Songliste («Text», «Scan mit Notizen», «Scan 2», «Adele_Skyfall_Notizen» …).
  - **Ursache:** Ein zweites Gerät hat die neuen Dateien in Drive gesehen, bevor die Zuordnung zum Song von dort synchronisiert war. Es hat sie dann wie alte Einzelblätter (vor v2.1) automatisch zu eigenen Songs gemacht.
  - **Bereinigung:** Diese Einträge werden beim nächsten Öffnen automatisch entfernt, die Blätter bleiben bei ihrem Song. Hat ein solcher Eintrag eigene Inhalte (Favorit, Tags, Aufnahmen, Aufgaben, von Hand gesetzte Links), bleibt er zur Sicherheit stehen.
  - **Vorbeugung:** Gehört ein neues Blatt schon zu einem Song, wird dafür nie mehr ein eigener Song angelegt. Ein Gerät mit altem Stand kann die gelöschten Einträge nicht zurückbringen.

### v2.8.3 – Mehrseitige Blätter: Blättern unten und durch Weiterscrollen, Modus «Lesen», Notizen verdecken nichts mehr (25.09.2026)

- **Seitenwechsel unten am Blatt:** Bei mehrseitigen PDFs/Scans steht unten in der Mitte gut sichtbar «‹ Seite 1 / 3 **Seite 2 ›**». Am Seitenende wird der Weiter-Knopf kurz hervorgehoben. Die kleinen Pfeile oben bleiben zusätzlich.
- **Blättern durch Weiterscrollen:** Am Ende einer Seite weiter nach unten ziehen oder mit dem Mausrad weiterscrollen → nächste Seite, die oben beginnt. Am Anfang weiter nach oben → vorherige Seite, die am Ende steht. Scrollen innerhalb einer Seite blättert nicht.
- **Neues Werkzeug «📖 Lesen»:** Der Finger (bzw. die Maus) scrollt und blättert nur, statt zu zeichnen.
  - Auf dem Handy/Tablet ohne Stift öffnet jedes Blatt jetzt in diesem Modus. Vorher zeichnete der Finger mit dem Stift-Werkzeug, deshalb liess sich das Blatt kaum nach unten scrollen.
  - Zum Zeichnen einfach Stift, Marker usw. antippen.
- **Notizen im Auftrittsmodus:** Sie bilden jetzt einen eigenen Streifen unten über die ganze Breite, und das Blatt wird darüber eingepasst, statt davon überdeckt zu werden. Beim Ausblenden nutzt das Blatt wieder die ganze Höhe.
- **Notizen in der normalen Ansicht:** Sie sind ein eigener Bereich unter dem Blatt, das Blattende lässt sich bis über den Seitenwechsel-Knopf scrollen.
- Während ein Objekt ausgewählt ist, weicht der Seitenwechsel der Auswahlleiste.

### v2.8.2 – Backing-Tracks auch in den Verknüpfungen (25.09.2026)

- Importierte Backing-Tracks (z. B. von x-minus.pro) erscheinen jetzt auch in «🔗 Verknüpfungen» im Bereich «🎚 x-minus.pro & Backing-Tracks», mit Tonart. Du kannst sie dort direkt im Mini-Player abspielen, pausieren und stoppen. Ein Import aus diesem Bereich erscheint dort sofort.

### v2.8.1 – x-minus.pro-Anbindung, Backing-Track-Import mit Standardnamen, unpassende Verknüpfungen, Notizen auf dem Handy (25.09.2026)

- **x-minus.pro** (Karaoke-Tracks in allen Tonarten): In «🔗 Verknüpfungen» gibt es einen eigenen Bereich «🎚 x-minus.pro».
  - «Auf x-minus.pro suchen» öffnet die Suche mit Interpret und Titel. Der Suchbegriff liegt zusätzlich in der Zwischenablage, falls das Suchfeld dort leer bleibt.
  - Die Seite eines Tracks kannst du als Link einfügen; Antippen öffnet sie direkt.
  - Eine direkte Steuerung (Tonart/Tempo dort umrechnen, automatisch herunterladen) ist nicht möglich, weil x-minus.pro keine Schnittstelle anbietet.
- **Backing-Track importieren** (aus den Verknüpfungen oder unter «🎙 Aufnahmen & Backing-Tracks» → «＋ Backing-Track hinzufügen»):
  - Einheitlicher Dateiname **«Interpret_Titel»**, bei transponierten Tracks mit Halbtönen, z. B. **«Whiskey Myers_Stone_-2»**.
  - Die Transposition wird aus dem Dateinamen erkannt, wenn sie dort steht (z. B. «(-2)», «key -2», «_-2», «-2 st»). Sonst wählst du sie im Dialog. Der Name bleibt anpassbar.
  - Der Track wird in Google Drive abgelegt (für alle Geräte), als Backing-Track am Song gespeichert und zeigt die Tonart in der Liste an.
  - **Am PC (Chrome/Edge)** wird zusätzlich eine Kopie in einen gewählten Ordner geschrieben, vorgesehen ist `OneDrive\Musik\Gesangs-App\Backing-Tracks`. Den Ordner wählst du einmal, die App merkt ihn sich. Auf dem Handy wird nur in Drive abgelegt (der Browser erlaubt dort keinen Ordnerzugriff).
- **Unpassende Verknüpfungen werden nie mehr verlinkt:**
  - Automatisch gefundene Treffer müssen jetzt zum **Titel** des Songs passen (bei «Interpret - Titel»), der Interpret allein reicht nicht.
  - Unpassende automatische Links (z. B. «The Next Rap God – Dax» bei «Black Label Society - Name In Blood») werden beim Laden entfernt und für diesen Song gesperrt.
  - Unpassende Treffer erscheinen auch bei «Vorschläge suchen» nicht mehr.
  - **Ursache des Wiederauftauchens behoben:** Entfernte Verknüpfungen (und entfernte Aufnahmen/Backing-Tracks) wurden bisher beim Abgleich mit einem anderen Gerät, das den alten Stand noch hatte, wieder hineingemischt. Sie werden jetzt als gelöscht vermerkt und kommen nicht mehr zurück. Von Hand kannst du einen Link jederzeit wieder hinzufügen.
- **Handy: Notizen und PDF:**
  - Die App nutzt jetzt die tatsächlich sichtbare Bildschirmhöhe (inkl. Adressleiste).
  - Die Tastatur verkleinert beim Tippen in den Notizen den Inhalt, statt die Seite nach oben zu schieben.
  - Eine nach dem Tippen stehengebliebene Verschiebung wird zurückgesetzt. Die Notizen liegen damit wieder unter dem Blatt statt darüber, und das Blatt lässt sich bis ganz nach unten scrollen (etwas Luft unten eingerechnet).
  - Eingeklappte Notizen (▸) bleiben pro Gerät eingeklappt.

### v2.8.0 – Üben mit Tempo/Tonart/Schleife, Tonhöhenverlauf & Fortschritt, Referenzmelodie, Einsingen & Metronom, Übungsjournal, Backup einspielen (25.09.2026)

- **Üben mit dem Mini-Player (🎚 in der Leiste):**
  - **Tempo** 50–150 % in 5-%-Schritten, ohne dass sich die Tonhöhe ändert (Backing-Tracks, Aufnahmen; YouTube in den Stufen, die der YouTube-Player anbietet, meist 75 %/125 %; Spotify lässt das nicht zu).
  - **Tonart** ±6 Halbtöne bei gleichem Tempo (nur Audio-Dateien). Die Umrechnung läuft einmalig im Gerät, dauert bei einem ganzen Song ein paar Sekunden und bleibt dann für diesen Halbtonschritt bereit.
  - **A–B-Schleife:** an der gewünschten Stelle «A» und «B» antippen; die Passage wiederholt sich, bis die Schleife ausgeschaltet oder gelöscht wird (Audio, YouTube, Spotify).
- **Mehrere Backing-Tracks pro Song:** Ein neuer Track ersetzt den alten nicht mehr, sondern kommt dazu. Aufnahmen und Tracks lassen sich umbenennen (✎). In der Aufnahme-Ansicht wählst du, womit du mitspielst.
- **Tonhöhenverlauf nach der Aufnahme (📈 bei jeder Aufnahme):**
  - Die ganze Aufnahme wird als Kurve auf einem Notenraster angezeigt, eingefärbt nach Genauigkeit: grün = sauber (±25 Cent), orange = knapp (±50 Cent), rot = daneben.
  - Ist eine Referenzmelodie hinterlegt, erscheint sie grau hinterlegt und die Farben beziehen sich auf die Melodie.
  - Oben stehen Kennzahlen: Treffsicherheit, Melodie getroffen, Ø Abweichung, Tendenz (zu tief/zu hoch) und Umfang.
  - Darunter die **«Stellen zum Üben»** (z. B. «0:42 E4: zu tief (−38 ct)»). Antippen springt dorthin; «▶ Abspielen» zeigt einen mitlaufenden Cursor.
- **Fortschritt über alle Aufnahmen:** Diagramm und Tabelle aller Aufnahmen eines Songs (Treffsicherheit, Melodie, Tendenz, Umfang) mit Trend («von 62 % auf 81 %»). Die Kennzahlen werden am Song gespeichert und synchronisiert.
- **Referenzmelodie aus MIDI oder MusicXML** (auch komprimiert als .mxl, z. B. aus MuseScore). Hinzufügen unter «🎙 Aufnahmen & Backing-Tracks» → «🎼 Referenzmelodie».
  - Einstellbar: Spur/Stimme (die Gesangsspur wird automatisch vorgeschlagen), Transponieren ±12 und Versatz in Sekunden. Mit «▶ Anhören» wird die Melodie vorgespielt.
  - Während der Aufnahme zeigt das Stimmgerät den **Soll-Ton** («Soll: G4») und im Verlauf die Melodie grau an.
  - Die Tonhöhenanalyse vergleicht mit der Melodie. Die Oktavlage ist egal, eine Sopran-Melodie lässt sich also auch eine Oktave tiefer singen.
- **🎵 Einsingen (Seitenleiste):**
  - 7 Übungen: Quintlauf Dur/Moll, Tonleiter, Dreiklang, Terzen, Quinte, Oktavsprung.
  - Einstellbar: Startton, Anzahl Wiederholungen (jeweils einen Halbton höher/tiefer oder auf und ab), Tempo und Ablauf («Vorspielen, dann nachsingen» oder «Mitsingen»).
  - Die App hört per Mikrofon zu. Pro Ton zeigt ein Punkt das Ergebnis (grün = sauber, orange = knapp, ▲/▼ = zu hoch/zu tief), dazu ein Gesamtergebnis. Die Einstellungen werden gemerkt.
- **⏱ Metronom:** 30–240 bpm, 2er/3er/4er/6er-Takt mit betontem ersten Schlag, Tippen für das Tempo. Es läuft auch nach dem Schliessen weiter (schwebender Knopf mit Taktpunkten, −/+ und Stopp).
- **📓 Übungsjournal pro Song** (Songleiste «📓 Journal» bzw. Song-Menü):
  - **Aufgaben vom Unterricht** mit optionalem Termin und Status offen → in Arbeit → erledigt. Antippen bearbeitet, Überfälliges ist rot markiert.
  - **Übungsprotokoll** mit Datum, Minuten und Notiz, dazu die Summe der letzten 7 Tage.
  - Solange ein Song offene Aufgaben hat, trägt er automatisch den Tag **«Lehrer-Aufgabe»**; sind alle erledigt, verschwindet der Tag wieder (ein von Hand gesetzter Tag bleibt).
  - In der Songliste steht «📓 2 offen». Der Knopf **«📓 Aufgaben»** in der Seitenleiste listet alle offenen Aufgaben aller Songs.
- **Backup wieder einspielen:** «💾 Backup» → «♻ Backup einspielen …» liest eine Backup-ZIP-Datei.
  - Was in Google Drive fehlt (gelöschte Blätter, Text-Blätter, Referenzmelodien, auf Wunsch Aufnahmen), wird neu hochgeladen und überall richtig verknüpft, inklusive Anmerkungen.
  - Songs, Ordner, Setlisten, Tags, Links und Journal werden zusammengeführt. Aktuelle Änderungen bleiben erhalten.
  - Seit dem Backup gelöschte Songs/Ordner/Setlisten lassen sich wahlweise zurückholen.
  - Backups ab v2.8.0 enthalten dafür die Referenzmelodie immer und Aufnahmen (falls gewählt) mit Zuordnung. Anmerkungen auf Text-Blättern sind jetzt ebenfalls im Backup.
- Kleinigkeiten: In der Songliste stehen die Angaben (🔗, 🎤, 📓) mit etwas Abstand. Der Offline/Sync-Test ist stabilisiert (siehe «Getestet»).

### v2.7.0 – Lyrics-Kopf & zentriert, PDF ohne Pflicht-Überschrift, Textfelder verschieben, Auftrittsmodus verbessert, Handy-Ansicht (24.09.2026)

- **Neue Lyrics-Blätter mit Kopf:** Beim Anlegen eines Songs steht über den Lyrics zuerst der **Liedtitel (24 pt, fett)**, darunter der **Interpret (12 pt, kursiv)**, dann eine Leerzeile (12 pt) und danach die Lyrics in **18 pt**. Der ganze Text ist standardmässig **zentriert**. Schriftgrössen im Text-Blatt entsprechen im PDF jetzt genau Punkten (18 = 18 pt).
- **Ausrichtung:** links / zentriert / rechts für die Zeile mit dem Cursor bzw. die markierten Zeilen; steht der Cursor nirgends im Text, gilt die Wahl für das ganze Blatt.
- **PDF-Export ohne automatische Überschrift:** Der Songname aus der Bibliothek wird nicht mehr standardmässig oben eingefügt. Im Export-Dialog gibt es dafür die Option «Songtitel als Überschrift einfügen» (standardmässig aus). Seitenzahlen erscheinen nur noch bei mehrseitigen PDFs.
- **Textfelder auf PDF/Bild-Blättern nachträglich bearbeiten und verschieben:** Mit dem Werkzeug «T Text» einen vorhandenen Text **antippen = bearbeiten** (inkl. Grösse), **anfassen und ziehen = verschieben**; eine leere Stelle antippen legt wie bisher einen neuen Text an. Gleiches Verschieben auch für Symbole mit dem Werkzeug «♪ Symbole». Rückgängig funktioniert für beides.
- **Auftrittsmodus:**
  - Standard-Scrollgeschwindigkeit **10 px/s** (vorher 30).
  - **Fehler behoben:** Bei Text-Blättern war nur der erste Bildschirm weiss hinterlegt, weiter unten stand der Text auf schwarzem Grund. Das Blatt ist jetzt über die ganze Länge weiss.
  - **Gesangsnotizen einblendbar:** Knopf «📝 Notizen» in der Auftrittsleiste zeigt die Notizen zum Blatt (und zur aktuellen Seite) unten links an; die Wahl wird pro Gerät gemerkt. Notizen funktionieren jetzt auch bei Text-Blättern zuverlässig (wurden dort bisher beim erneuten Öffnen nicht geladen).
- **Mini-Player auf dem Handy:** schmaler, und mit **▾ minimierbar** – das Video/Spotify-Fenster wird ausgeblendet, nur die Leiste mit Titel, Zeit, Pause und Stopp bleibt; die Wiedergabe läuft weiter. Die Einstellung wird gemerkt (▴ blendet wieder ein).
- **Handy-Ansicht platzsparender:** In der Werkzeugleiste, der Song-Leiste und der Auftrittsleiste werden auf schmalen Bildschirmen nur noch die Symbole angezeigt (Beschriftung erscheint beim Gedrückthalten/als Tooltip); Auswahlfelder sind schmaler.
- Kleinere Korrektur: sehr schnelles Weiterblättern in einer Setliste erzeugt keine Fehlermeldung mehr.

### v2.6.0 – Format pro Absatz, Export als Blatt, Symbol-/Textgrösse, Symbole im Text, Wiedergabe mit Pause & Zeit, Spotify überarbeitet (24.09.2026)

- **Formatierung pro Zeile/Absatz (Text-Blätter).** Schrift (Standard / Serif / Schreibmaschine), Grösse (12–48), Zeilenabstand (1,0–2,8), Ausrichtung (links / zentriert / rechts) und Absatzformat (normal / Abschnittstitel / Refrain / Bridge) gelten jetzt für die Zeile mit dem Cursor bzw. alle markierten Zeilen – wie in Word. Die Auswahlfelder zeigen jeweils das Format der aktuellen Zeile; eine neue Zeile per Enter übernimmt das Format. Steht der Cursor nirgends im Text, gilt die Änderung für das ganze Blatt (mit Hinweis). Fett/Kursiv/Unterstrichen wie bisher für markierte Wörter. Alles wird auch im PDF-Export umgesetzt (Serif → Times, Schreibmaschine → Courier, Ausrichtung, Grösse, Abstand).
- **Export als Blatt im Song.** «⤓ PDF» fragt jetzt nach: **«⤓ Herunterladen»** oder **«📄 Als Blatt zum Song hinzufügen»** – das PDF wird dann direkt hinter dem aktuellen Blatt im selben Song abgelegt (in Drive gespeichert, sofort offline verfügbar), z. B. «song (annotiert).pdf» oder «Text (PDF).pdf».
- **Symbol- und Textgrösse wählbar.** Beim Werkzeug «♪ Symbole» bzw. «T Text» erscheint eine eigene Grössenauswahl (sehr klein … sehr gross), getrennt für Symbole und Text und pro Gerät gemerkt. Symbole sind standardmässig deutlich kleiner als bisher («klein» statt bisher etwa «sehr gross»). Bereits gesetzte Objekte lassen sich wie bisher über «➤ Auswahl» → ＋/－ ändern.
- **Symbole im Text-Blatt nutzbar.** Die Symbolleiste der PDF-Werkzeuge wird bei Text-Blättern nicht mehr (funktionslos) angezeigt. Stattdessen gibt es dort «♪ Symbole»: Atem, Fermate, Crescendo, Dynamik (pp … ff) usw. werden an der Cursorposition in den Text eingefügt (rot, nicht versehentlich überschreibbar, mit Rücktaste löschbar) und erscheinen auch im PDF.
- **Titelanzeige Verknüpfungen:** Quelle (YouTube/Spotify) kleiner unter dem Titel, Hinweis «Vorschlag» entfernt.
- **Wiedergabe mit Pause, Fortsetzen, Stopp und Zeitanzeige.**
  - Erneutes Antippen eines laufenden Titels (Verknüpfungen, Aufnahmen, Backing-Track) **pausiert** ihn; nochmals antippen **setzt an derselben Stelle fort** (bisher: Neustart von vorne).
  - **Mini-Player** unten rechts mit **❚❚ Pause / ▶ Fortsetzen**, **■ Stopp** und ↗ extern öffnen; Titel mit kleiner Quellenangabe; auf dem Handy breiter.
  - **Abspielzeit «0:30 / 4:15»** im Mini-Player, in den Listen (Verknüpfungen, Aufnahmen) beim laufenden Titel und im Auftrittsmodus unten rechts.
  - Aufnahmen/Backing-Track laufen jetzt ebenfalls im Mini-Player (statt eines eigenen Players im Dialog) – gleiche Bedienung überall.
- **Spotify überarbeitet:** läuft jetzt über die offizielle Spotify-iFrame-Schnittstelle – dadurch Pause/Fortsetzen, Abspielzeit und auch **♫ Sync** im Auftrittsmodus mit Spotify. Grenzen, die sich von aussen nicht umgehen lassen: Spotify erlaubt einer Web-App das automatische Starten nicht immer (dann erscheint «Im Spotify-Fenster auf ▶ tippen»), und **auf dem Handy spielt Spotify im Browser oft nur eine 30-s-Vorschau** oder gar nicht – dort gibt es jetzt den Knopf **«In Spotify öffnen»** (öffnet die Spotify-App). Für zuverlässiges Mitsingen auf dem Handy: YouTube-Link oder Backing-Track verwenden.
- **«+ Blatt» aus der Seitenleiste entfernt** (Song zuerst). Blätter kommen über «Blätter verwalten» eines Songs dazu («Datei hochladen …» / «Scannen …»); «📷 Scan» bleibt als Schnellweg.

### v2.5.0 – LRCLIB, Abschnitte & Akkorde, formatierter PDF-Export, Umwandlung alter Text-PDFs, Konfliktschutz, Auto-Scroll, Teilen mit Lehrer, Backup (24.09.2026)

- **Neue, bessere Lyrics-Quelle: LRCLIB.** Beim Anlegen eines Songs wird jetzt zuerst in der freien Datenbank LRCLIB gesucht (ohne Schlüssel, meist bessere Abdeckung als lyrics.ovh), erst danach wie bisher bei lyrics.ovh. Unpassende Treffer (anderer Titel/Interpret) werden verworfen. Hat LRCLIB **zeitgestempelte Lyrics**, werden diese unsichtbar im Text-Blatt mitgespeichert – Grundlage für den synchronen Auto-Scroll (siehe unten). Für bestehende Text-Blätter lassen sich die Zeitstempel nachträglich suchen («♫ Sync» im Auftrittsmodus).
- **Abschnitte im Text-Blatt.** Neues Auswahlfeld «Absatz» in der Werkzeugleiste: markierte Zeilen als **Abschnittstitel** (klein, fett, Akzentfarbe, z. B. «REFRAIN»), **Refrain** (eingerückt mit Randlinie) oder **Bridge** (eingerückt, kursiv) formatieren. Beim Speichern von Lyrics bzw. beim Umwandeln werden Zeilen wie «[Refrain]», «Strophe 2:», «Bridge» automatisch als Abschnitt erkannt und die folgenden Zeilen passend formatiert.
- **Akkorde über dem Text + Transponieren.** «🎸 Akkord» setzt einen Akkord an der Cursorposition; er erscheint klein in Blau über der Silbe. Akkord antippen = ändern oder (leer lassen) löschen. «♭ −½» / «♯ +½» transponiert alle Akkorde des Blatts um einen Halbton (inkl. Bassnoten wie D/F#, deutsche H/B-Schreibweise). Eingefügter Text mit Akkordzeilen über dem Text (wie auf Akkord-Webseiten) oder im ChordPro-Format («[Am]Hallo») wird automatisch übernommen.
- **PDF-Export übernimmt jetzt die Formatierung:** Fett/Kursiv/Unterstrichen, Schriftgrösse, Zeilenabstand, Abschnitte (Titel, Refrain-Randlinie, Bridge-Einzug) und Akkorde über dem Text.
- **Alte «Text.pdf» (aus v2.4.0) in editierbare Text-Blätter umwandeln:** In «Blätter verwalten» gibt es bei PDF-Blättern den Knopf **⇄**. Der Text wird aus dem PDF ausgelesen (bei App-eigenen PDFs ohne Titel-/Fusszeile, Leerzeilen zwischen Strophen bleiben erhalten), kann vor dem Umwandeln korrigiert werden und ersetzt das PDF an derselben Stelle im Song; das Original wandert auf Wunsch in den Papierkorb. Funktioniert auch mit anderen PDFs, die eine Textebene haben – bei Scans (nur Bild) kommt ein entsprechender Hinweis.
- **Konfliktschutz für Text-Blätter.** Vor dem Hochladen prüft die App, ob das Blatt inzwischen auf einem anderen Gerät geändert wurde. Wenn ja, wird nicht mehr still überschrieben, sondern gefragt: **«Meine behalten»**, **«Andere übernehmen»** oder **«Beide behalten»** (deine Fassung landet dann als «… (Kopie)» im selben Song). «Später entscheiden» ist möglich; die Sync-Anzeige zeigt dann «⚠ Konflikt – antippen». Ausserdem: Offene, noch nicht hochgeladene Text-Änderungen (z. B. offline gemacht) werden jetzt dauerhaft gemerkt und auch nach einem Neuladen der App zuverlässig nachgeladen; ein neuerer Drive-Stand überschreibt nie mehr unbemerkt eine lokale, noch offene Änderung. Ist lokal nichts offen, erscheinen Änderungen von einem anderen Gerät automatisch im geöffneten Blatt.
- **Auto-Scroll im Auftrittsmodus** (nur bei Text-Blättern; Leiste oben durch Antippen der Mitte einblenden):
  - **▶ Scroll / ⏸ Pause** mit einstellbarem Tempo (− / +); das Tempo wird pro Blatt gemerkt. Von Hand scrollen geht jederzeit, der Auto-Scroll läuft ab dort weiter.
  - **♫ Sync:** Der Text läuft synchron zur Wiedergabe im Mini-Player mit (YouTube-Link oder Backing-Track/Aufnahme), die aktuelle Zeile wird hervorgehoben und im oberen Drittel gehalten. Läuft noch nichts, bietet die App die Verknüpfungen/Audios des Songs zum Starten an. Weil Karaoke-Fassungen oft etwas anders getaktet sind, lässt sich ein **Versatz** (−0.5 s / +0.5 s) einstellen, der ebenfalls pro Blatt gemerkt wird. (Spotify ab v2.6.0 ebenfalls.)
- **Mit Lehrer teilen** (Song-Leiste «📤 Teilen», ⋯-Menü eines Songs oder einer Setliste): Legt in deinem Drive einen Ordner «Freigabe – …» mit je einem PDF pro Blatt an (auf Wunsch mit eingebrannten Anmerkungen; Text-Blätter formatiert mit Akkorden) plus «Links & Notizen» und gibt ihn **lesend** per E-Mail (Google schickt der Lehrperson den Link) und/oder per Link frei. Die Lehrperson braucht die App nicht. Bei einer Setliste sind die PDFs in der Reihenfolge nummeriert. Die Freigabe ist eine Momentaufnahme: erneut «Teilen» → **«Aktualisieren»** ersetzt den Inhalt, der Link bleibt gleich; **«Freigabe beenden»** entzieht den Zugriff.
- **Backup der ganzen Bibliothek als ZIP** (Knopf «💾 Backup» unten in der Seitenleiste): alle Songs mit ihren Blättern im Original, Text-Blätter als im Browser lesbare HTML-Seiten, «Links & Notizen» je Song, Anmerkungen, Ordner/Tags/Setlisten (library.json) und eine LIESMICH-Datei; optional zusätzlich PDFs mit eingebrannten Anmerkungen und Aufnahmen/Backing-Tracks. Struktur: `Songs/<Ordner>/<Song>/…`.
- Kleinere Verbesserungen: Im Auftrittsmodus steht jetzt der Songname statt des Dateinamens oben; bei Text-Blättern sind die dort sinnlosen Knöpfe (Ebenen, Helligkeit) ausgeblendet. Ein Netzabbruch mitten in einer Synchronisierung erscheint nicht mehr als Fehler, sondern wird wie «offline» behandelt und später nachgeholt.

### v2.4.1 – Zwei Felder beim neuen Song, Text-Blatt jetzt direkt editierbar wie in Word (24.09.2026)

- **«♪ Neuer Song» fragt jetzt Songtitel und Interpret getrennt ab** statt eines einzigen Namensfelds. Songtitel ist Pflicht (leer → Fehlermeldung, kein Song wird angelegt), Interpret ist optional. Intern wird daraus wie gehabt «Interpret – Titel» (bzw. nur der Titel ohne Interpret) zusammengesetzt – an der automatischen Lyrics-Suche, der Suche/Sortierung und der Synchronisierung ändert sich dadurch nichts.
- **Neu: Das «Text»-Blatt (automatisch gefundene oder manuell eingefügte Lyrics) lässt sich jetzt direkt in der App bearbeiten wie in einem einfachen Textverarbeitungsprogramm** – bisher war es ein fertiges, nicht mehr veränderbares PDF. Beim Öffnen erscheint statt der PDF-Ansicht eine editierbare Seite mit eigener kleiner Werkzeugleiste:
  - **Schriftgrösse** (klein/normal/gross/sehr gross/riesig) und **Zeilenabstand** (eng/normal/weit/sehr weit) über zwei Auswahlfelder,
  - **Fett (Strg+B) / Kursiv (Strg+I) / Unterstrichen (Strg+U)** über Knöpfe oder Tastenkombination,
  - Freier Text: Tippfehler korrigieren, Zeilen ergänzen/löschen – wie gewohnt tippen.
  
  Änderungen werden automatisch gespeichert (lokal sofort, mit Drive synchronisiert kurz danach) – kein eigener «Speichern»-Knopf nötig. Im Auftrittsmodus wird das Blatt automatisch grösser (schreibgeschützt) dargestellt, Tipp-/Wischnavigation zum nächsten Song funktioniert wie bei PDF/Bild-Blättern unverändert weiter. Der PDF-Export («⤓ PDF») funktioniert weiterhin und erzeugt aus dem aktuellen Text ein PDF im gewohnten Layout (**Fett/Kursiv/Unterstrichen werden dabei aktuell nicht mit ins PDF übernommen** – nur der reine Text, siehe «Bekannte Grenzen»). Bereits vorhandene «Text.pdf»-Blätter aus v2.4.0 bleiben unverändert als PDF bestehen (nicht nachträglich editierbar); neu gespeicherte Lyrics werden ab sofort im neuen, editierbaren Format angelegt.
  - Technischer Hinweis: Das Synchronisieren von Text-Blättern verwendet bewusst ein einfacheres Verfahren («zuletzt gespeichert gewinnt») als die Strich-/Notiz-Synchronisierung – für ein Werkzeug, an dem jeweils an einem Gerät nach dem anderen gearbeitet wird, reicht das; bei echtem gleichzeitigem Bearbeiten auf zwei Geräten könnte die zuletzt hochgeladene Fassung die andere überschreiben (siehe «Bekannte Grenzen»).

### v2.4.0 – Song zuerst statt Blatt zuerst, automatische Lyrics-Suche (24.09.2026)

- **Neues Grundkonzept: erst der Song, dann seine Blätter.** Bisher liess sich im Menü nur «+ Blatt» (eine Datei) hinzufügen, woraus implizit ein Song entstand. Jetzt gibt es oben in der Seitenleiste als primäre Aktion **«♪ Neuer Song»**: Name eingeben (z. B. «Interpret – Titel») – der Song wird sofort angelegt, auch ganz ohne Blatt. Danach öffnet sich automatisch «Blätter verwalten», wo sich wie gewohnt ein oder mehrere Blätter (auch mehrseitige Scans bzw. mehrere Dokumente, z. B. «Text» + «Noten») hochladen oder scannen lassen. Der bisherige Weg («+ Blatt» / «📷 Scan» direkt, ohne vorher einen Song zu benennen) bleibt zusätzlich bestehen und legt wie bisher automatisch einen Song nach dem Dateinamen an.
- **Neu: automatische Lyrics-Suche beim Anlegen eines neuen Songs** (ursprünglich zu Projektbeginn gewünscht). Direkt nach dem Anlegen sucht die App über die freie Schnittstelle **lyrics.ovh** automatisch nach dem Songtext (zuerst über «Interpret – Titel» im Namen, sonst über eine Titel-Suche mit den besten Treffern). Ergebnis erscheint in einem bearbeitbaren Textfeld zur Kontrolle – **«📄 Als Text-Blatt speichern»** erzeugt daraus ein eigenes, im Look der App gestaltetes PDF («Text.pdf»: Songtitel in der Akzentfarbe, dünne Trennlinie, grosszügiger Zeilenabstand für gute Lesbarkeit beim Singen, Fussnote «automatisch gefunden – bitte prüfen», bei Bedarf mehrseitig) und hängt es als Blatt an den Song an. Wird nichts gefunden (oder passt der Treffer nicht), gibt es einen Fallback: ein Knopf öffnet die Google-Suche («‹Songname› lyrics») in einem neuen Tab, der Text lässt sich von dort einfügen und ebenso als Blatt speichern. «Später / ohne Text-Blatt fortfahren» überspringt den Schritt ganz.

### v2.3.4 – Doppelte Verknüpfungen bereinigt, zwei Bereiche (Original/Karaoke), Quellenangabe (23.09.2026)

- **Fehler behoben: Nach erneutem Laden erschienen dieselben Verknüpfungen mehrfach.** Ursache: Die automatische Suche nach Original/Karaoke lief bisher nur, solange der Song lokal noch keine Verknüpfungen hatte. Wurde die Seite kurz nach dem ersten automatischen Suchlauf neu geladen (bevor der aus Drive synchronisierte Stand lokal wieder vollständig da war), erschienen die eben gefundenen Links für einen Moment wieder als «leer» – die App suchte dann ein zweites Mal und legte dieselben (oder sehr ähnliche) Treffer nochmals an. Der Song merkt sich jetzt dauerhaft («automatisch durchsucht»-Vermerk, synchronisiert wie alles andere), dass die automatische Suche schon einmal gelaufen ist, unabhängig davon, ob die Verknüpfungsliste gerade zufällig leer geladen ist.
- **Bereits vorhandene doppelte/übermässige Verknüpfungen werden beim Öffnen automatisch bereinigt** (betrifft auch bestehende, schon länger gespeicherte Songs wie im gemeldeten Fall): exakte Duplikate (gleiche Quelle + gleiches Video/Track) werden entfernt, automatische Vorschläge auf höchstens 1 pro Quelle (YouTube/Spotify) je Bereich begrenzt – also **max. 2 automatische Vorschläge pro Bereich**, wie gewünscht. Von Hand hinzugefügte Verknüpfungen sind davon nie betroffen.
- **Neu: zwei getrennte Bereiche** «🎤 Original (mit Gesang)» und «🎧 Karaoke / Playback» statt einer gemischten Liste. Beim manuellen Hinzufügen eines Links lässt sich jetzt auswählen, in welchen Bereich er gehört.
- **Neu: Quelle sichtbar.** Jede Verknüpfung zeigt jetzt «YouTube» bzw. «Spotify» direkt in der Zeile (zusätzlich zum ▶/♫-Symbol).
- **Fehler behoben: thematisch unpassende automatische Vorschläge** (gemeldet: bei «Black Label Society – Name In Blood» wurde u. a. «The Next Rap God – Dax» als Karaoke-Vorschlag angelegt). Ein Suchtreffer wird jetzt nur noch automatisch übernommen, wenn sein Titel plausibel zum Songnamen passt (einfacher Wortabgleich); offensichtlich unpassende Treffer werden verworfen, statt automatisch verlinkt zu werden. Die manuelle «Vorschläge suchen»-Liste zeigt weiterhin alle Treffer ungefiltert, da dort bewusst ausgewählt wird.

### v2.3.3 – Verknüpfungen/Aufnahmen überdecken das Blatt nicht mehr, Fix «Bitte zuerst anmelden» hängengeblieben (23.09.2026)

- **Neu: Persistenter Mini-Player statt Video/Audio im Dialog eingebettet.** Bisher lief die Wiedergabe einer Verknüpfung (▶ bei «Verknüpfungen») bzw. des Mitspiel-Tracks (bei «Neue Aufnahme») direkt im jeweiligen Dialog – der mit seinem abgedunkelten Hintergrund das Notenblatt komplett verdeckte, wie gemeldet. Jetzt läuft die Wiedergabe in einem **kleinen, eigenständigen Player unten rechts** («Mini-Player»): Dialog öffnen, Verknüpfung/Mitspiel-Option antippen, Dialog mit «Fertig»/«Schliessen» wieder zumachen – das Notenblatt ist sofort wieder voll sichtbar und bedienbar, während die Wiedergabe im Mini-Player weiterläuft. Eigenes ✕ im Mini-Player stoppt sie, ↗ öffnet den Link zusätzlich extern, Antippen des Titels klappt den Player ein/aus.
- **Läuft jetzt auch im Vollbildmodus (Auftrittsmodus) weiter im Hintergrund**, wie gewünscht – der Mini-Player ist bewusst von den Elementen ausgenommen, die im Vollbildmodus ausgeblendet werden.
- Bei der Aufnahme-Ansicht wird die gewählte Mitspiel-Option jetzt schon beim Öffnen/Auswählen probeweise gestartet (nicht erst bei «Aufnahme starten»), damit man vorher hören kann, ob die richtige Version ausgewählt ist.
- **Zum gemeldeten Fehler «Auswahl ‹Mitspielen mit› erscheint nicht»:** Ich habe den genauen von dir beschriebenen Ablauf (Verknüpfungen öffnen, automatische Suche abwarten, Karaoke-Link sehen, Dialog schliessen, dann «Aufnahmen» → «Neue Aufnahme» öffnen – sowohl über die neue 2. Menüleiste als auch über das alte ⋯-Menü) mehrfach automatisiert nachgestellt und dabei **keinen Fehler gefunden** – die Auswahl erscheint in jedem geprüften Ablauf korrekt, sobald ein YouTube-Link am Song hängt. Da die betroffene Ansicht mit dieser Version ohnehin grundlegend umgebaut wurde (siehe oben), **bitte einmal neu testen** – falls die Auswahl weiterhin fehlt, bräuchte ich zur weiteren Eingrenzung: welchen Weg genau du zu «Neue Aufnahme» nimmst, ob du die Seite zwischendurch neu geladen hast, und wenn möglich eine Konsolenausgabe/einen Screenshot direkt nach dem Öffnen von «Neue Aufnahme».
- **Fehler behoben: Hinweis «Bitte zuerst anmelden» blieb stehen, obwohl bereits wieder «Angemeldet».** Ursache: Dieser Hinweis erscheint, wenn eine Online-Aktion (Aufnahme speichern, Backing-Track hochladen, Blatt hinzufügen, Scannen) auf einen inzwischen abgelaufenen Anmelde-Token trifft. Meldete man sich danach erneut an, wurde zwar der Anmelde-Knopf korrekt auf «Angemeldet» aktualisiert, der alte Hinweistext daneben aber nirgends aufgeräumt – er blieb bis zur nächsten zufälligen Statusänderung stehen. Wird jetzt nach jeder erfolgreichen (Neu-)Anmeldung automatisch entfernt.

### v2.3.2 – Karaoke-Link als Mitspielen-Quelle, Fixversuch Stift auf Handy (23.09.2026)

- **Neu: Mitspielen mit verlinkter YouTube-Version.** In der Aufnahme-Ansicht («🔴 Neue Aufnahme») steht jetzt eine Auswahl **«🎧 Mitspielen mit:»**, sobald ein Song mindestens einen hochgeladenen Backing-Track und/oder mindestens einen YouTube-Link unter «🔗 Verknüpfungen» hat. Ein eigener Datei-Upload ist damit nicht mehr zwingend nötig – jede verlinkte YouTube-Version (z. B. die automatisch gefundene Karaoke-Fassung) lässt sich direkt als Mitspiel-Track verwenden, inklusive eingeblendetem Video. Ist eine Karaoke-Verknüpfung vorhanden, wird sie automatisch vorausgewählt (vor einer hochgeladenen Datei). Start/Stopp der Aufnahme startet/stoppt automatisch auch das YouTube-Mitspielen.
- **Fixversuch: Stift-/Marker-Striche auf dem Handy unsichtbar (weiterhin gemeldet, u. a. Samsung Internet).** Der v2.0.2-Fix (kein CSS-Blending mehr) hat das Problem laut Rückmeldung nicht behoben. Neuer Ansatz: Die Zeichenebene wurde bisher ausschliesslich über `requestAnimationFrame` neu gezeichnet; auf manchen Handy-Browsern scheint dieser Aufruf während/nach Touch-Gesten gelegentlich auszubleiben, wodurch die Ebene lokal eingefroren bleibt (der Strich ist aber korrekt gespeichert und nach Sync auf anderen Geräten sichtbar – passt zum gemeldeten Verhalten). Es gibt jetzt zusätzlich ein Zeitlimit von 150 ms, das die Aktualisierung notfalls erzwingt, auch wenn `requestAnimationFrame` ausbleibt. **Bitte auf dem betroffenen Handy erneut prüfen** – falls weiterhin unsichtbar, brauche ich mehr Details (z. B. ob es nur beim Live-Zeichnen passiert oder auch danach, ob Zoomen/Scrollen hilft) für einen weiteren Versuch.
- **Service-Worker-Update robuster:** Die Netzwerk-zuerst-Anfrage für `index.html` erzwingt jetzt `cache: 'no-store'`, damit eine neue Version nicht durch einen HTTP-Zwischenspeicher (Browser oder Hosting) verzögert ausgeliefert wird. Trotzdem gilt weiterhin: nach einem Update hilft ein vollständiges Schliessen und Neuöffnen der App (nicht nur in den Hintergrund wechseln), damit der neue Service Worker sicher übernommen wird.

### v2.3.1 – Song-Aktionen als sichtbare 2. Menüleiste (23.09.2026)

- Beim Öffnen eines Songs erscheint jetzt direkt unter der Zeichenwerkzeugleiste eine **zweite Leiste** mit allen Song-Aktionen (Favorit, Umbenennen, Verschieben, Tags, Setliste, Blätter verwalten, Verknüpfungen, Aufnahmen & Backing-Track, Offline speichern, Löschen) – ohne erst über das ⋯-Menü gehen zu müssen. Das ⋯-Menü in der Song-Liste bleibt zusätzlich bestehen (nützlich, um einen Song zu bearbeiten, ohne ihn zu öffnen).
- Reine UI-Änderung, keine Datenformat-Änderung.

### v2.3.0 – Aufnahme mit Pitch-Feedback, Backing-Track (22.09.2026)

Dritter und letzter der drei geplanten Schritte.

- Neuer Menüpunkt pro Song: **«🎙 Aufnahmen & Backing-Track»**.
- **Aufnehmen:** «🔴 Neue Aufnahme» fragt das Mikrofon an und zeigt währenddessen ein **Live-Stimmgerät** – grosse Notenanzeige (deutsche Bezeichnung: C, C♯, D, … A, B, H), Cent-Abweichung mit Zeiger (grün/gelb/rot) und eine **scrollende Tonhöhenkurve** der letzten Sekunden, ähnlich einem einfachen Tuner. Die Erkennung läuft per Autokorrelation direkt im Browser, ohne Internet oder externe Bibliothek. Nach «⏹ Aufnahme beenden» gibt es eine Vorhör-Vorschau, dann **Speichern** (lädt in den Drive-Ordner des Songs hoch, wird sofort offline verfügbar) oder **Verwerfen**.
- Beliebig viele Aufnahmen pro Song, mit Datum/Uhrzeit, abspielbar (auch offline, wenn zwischengespeichert) und einzeln löschbar.
- **Backing-Track:** eigene Audiodatei (MP3 etc.) pro Song hochladen, im selben Menü abspielbar, ersetzbar, entfernbar.
- **Mitsingen mit Backing-Track:** Ist ein Backing-Track hinterlegt, bietet die Aufnahme-Ansicht «🎵 mithören» an (standardmässig aktiv) – er läuft beim Start automatisch mit. Landet **nicht** in der Aufnahme selbst; für ein sauberes Ergebnis am besten mit Kopfhörern arbeiten, sonst nimmt das Mikrofon ihn zwangsläufig etwas mit auf (physikalische Grenze, keine App kann das umgehen ohne eine spezielle Rückkopplungsunterdrückung).
- Aufnahmen/Backing-Track erscheinen bewusst **nicht** in der Blatt-Liste (andere Dateiendung/Typ als PDF/Bild) und werden zwischen Geräten über `library.json` mitsynchronisiert (`songs[…].audio`).
- Die Tonhöhenerkennung vergleicht **nicht** mit den Noten des Blatts (dafür läge keine maschinenlesbare Melodie vor) – sie zeigt, welche Note gerade gesungen wird und wie sauber getroffen, wie ein klassisches Stimmgerät. Sinnvoll fürs Einsingen, Intonationstraining und zum Nachhören der eigenen Aufnahmen.

### v2.2.0 – Spotify-/YouTube-Verknüpfungen pro Song (22.09.2026)

Zweiter der drei geplanten Schritte (danach: Aufnahme mit Pitch-Feedback).

- Jeder Song hat jetzt einen Menüpunkt **«🔗 Verknüpfungen»**: Songs lassen sich mit YouTube- und Spotify-Links verbinden, je einmal als **Original** und – wo verfügbar – als **Karaoke-Version**.
- **Automatische Vorschläge:** Ist mindestens ein API-Schlüssel eingerichtet (siehe unten), sucht die App beim ersten Öffnen der «Verknüpfungen» eines Songs automatisch nach «‹Songname›» und «‹Songname› karaoke» und verlinkt den jeweils besten Treffer selbstständig (als «Vorschlag» markiert). Über **«🔍 Vorschläge suchen»** lassen sich weitere Treffer ansehen und gezielt hinzufügen – etwa wenn der automatische Vorschlag nicht passt.
- **Entfernen/manuell verlinken:** Jede Verknüpfung lässt sich per 🗑 wieder entfernen. Zusätzlich kann jederzeit ein eigener YouTube- oder Spotify-Link eingefügt werden (einfach die URL einfügen, Titel optional).
- **Abspielen direkt in der App:** ▶ neben einer Verknüpfung blendet einen eingebetteten Player ein (YouTube-Video bzw. Spotify-Track), ohne YouTube/Spotify öffnen zu müssen. ↗ öffnet den Link zusätzlich extern. Spotify spielt in voller Länge nur, wenn im selben Browser bereits ein Spotify-Premium-Konto eingeloggt ist (siehe Hinweis unten) – ohne Login/Premium zeigt der eingebettete Player nur eine kurze Vorschau, der Link funktioniert aber immer.
- Ohne hinterlegte API-Schlüssel funktioniert weiterhin alles **manuell** (Link einfügen, entfernen, abspielen) – nur die automatische Suche bleibt dann aus (mit entsprechendem Hinweis im Verknüpfungen-Dialog).
- `library.json`: `songs[…].links` (Liste der Verknüpfungen, pro Song) wird jetzt aktiv genutzt und zwischen Geräten synchronisiert (siehe Datenformat unten).

### v2.1.0 – Song als zentrale Einheit (22.09.2026)

Grösserer Umbau der Bibliothek, erster Teil von drei geplanten Schritten (als Nächstes: automatische Spotify-/YouTube-Verknüpfung pro Song, danach Aufnahme mit Pitch-Feedback).

- **Neu:** Nicht mehr das einzelne Blatt (PDF/Foto) ist die oberste Einheit, sondern der **Song**. Ein Song kann ein oder mehrere Blätter enthalten (z. B. «Text» + «Noten» desselben Lieds) und bündelt Ordner, Tags, Favorit und Setlisten-Zugehörigkeit.
- **Umstieg automatisch:** Beim ersten Start nach dem Update wird für jedes bestehende Blatt automatisch ein Song angelegt (Name = Dateiname ohne Endung), inklusive Ordner, Tags, Favorit und Setlisten-Einträgen – es geht nichts verloren. Das läuft auf jedem Gerät unabhängig und erzeugt dieselben Songs (kein Duplikat, wenn zwei Geräte gleichzeitig aktualisiert werden).
- Sidebar-Reiter heisst jetzt **«Songs»**; die Kopfzeile zeigt den Songnamen. Hat ein Song mehrere Blätter, erscheint darunter ein **Umschalter** («Text» / «Noten» …) zum Wechseln, ohne die Seite zu verlassen.
- Menü pro Song (⋯): Umbenennen (Songname, unabhängig vom Dateinamen), Ordner, Tags, Favorit, Zur Setliste, **«Blätter verwalten»** (weitere Blätter anhängen/hochladen/scannen, einzeln umbenennen [Drive-Dateiname], Reihenfolge ändern, entfernen), Papierkorb (verschiebt alle Blätter des Songs).
- «📷 Scan» (und bis v2.5.0 «+ Blatt») legt wie bisher direkt einen neuen Song an; über «Blätter verwalten» eines bestehenden Songs lässt sich stattdessen ein weiteres Blatt demselben Song hinzufügen.
- Setlisten enthalten jetzt Songs statt einzelner Blätter; der Auftrittsmodus blättert wie bisher zwischen den Setlisten-Einträgen.
- `library.json` hat ein neues Feld `songs`; das bisherige `files`-Feld bleibt (dort stehen nur noch Helligkeit/Kontrast und zuletzt geöffnet pro Blatt sowie die Song-Zuordnung).

### v2.0.2 – Stift und Marker auf dem Handy sichtbar (22.09.2026)

- **Fehler:** Auf dem Handy waren Stift- und Marker-Striche beim Zeichnen nicht zu sehen, obwohl sie gespeichert und am PC nach der Synchronisation sichtbar waren.
- **Vermutete Ursache:** Die Ink-Ebene wurde per CSS `mix-blend-mode: multiply` über das Blatt gelegt; manche Handy-Browser stellen solche Ebenen in scrollbaren Containern nicht dar. **Auf dem Handy selbst nicht reproduzierbar (nur Chromium-Handy-Emulation, dort trat der Fehler nicht auf) – bitte auf dem Gerät prüfen.**
- **Jetzt:** Kein CSS-Blending mehr. Stift/Text/Symbole liegen normal auf der Ink-Ebene, der Marker wird per Canvas-Multiply direkt ins Blatt gerechnet (auch beim Live-Zeichnen). PDF-Export unverändert.
- Zusätzlich: Strichstärke hat auf schmalen Bildschirmen eine Mindestbreite (~0.7 px pro Schieberstufe), damit Striche nicht zum Haarstrich werden. Am PC unverändert. Gilt nur für neu gezeichnete Striche.
- Hinweis: Der Marker verwendet die gewählte Farbe; bei Schwarz erscheint er grau (Schwarz mit 38 % Deckkraft) – für einen gelben Marker bitte die Farbe wählen.

### v2.0.1 – Blattliste nach dem Update (21.09.2026)

- **Fehler:** Nach dem Umstieg auf v2.0 zeigte die App bei abgelaufener Anmeldung «Noch keine Blätter», obwohl die Dateien unverändert in Drive liegen (v2.0 zeigt zuerst lokale Daten, und die sind auf dem Gerät anfangs leer).
- **Jetzt:** Solange die Liste auf dem Gerät noch nie geladen wurde, erscheint der Hinweis «Deine Blätter liegen in Google Drive …» mit Knopf **«Mit Google anmelden»**; nach der Anmeldung erscheint die Liste. Fehlermeldungen sind auch auf dem Handy sichtbar (rote Statuszeile).
- Speicherort unverändert: Drive-Ordner **«Gesangs-App Lyrics»**; v2.0 legt dort zusätzlich `library.json` an.

### v2.0 – Offline, Organisation, Werkzeuge, Auftrittsmodus, Scan (21.09.2026)

Grosser Ausbau; die Bedienlogik der v1.x-Versionen bleibt erhalten. Intern wurde die App **offline-first** umgebaut: alles wird zuerst lokal gespeichert (IndexedDB) und im Hintergrund mit Drive abgeglichen.

**Offline & installierbar (PWA)**
- Service Worker + Manifest: App startet ohne Internet, lässt sich auf Handy/Tablet installieren. pdf.js liegt lokal in `vendor/`.
- Blätter werden beim Öffnen automatisch lokal abgelegt; im ⋯-Menü «Offline speichern» oder unten «Alle offline speichern». Ein grüner Punkt in der Liste zeigt «offline verfügbar».
- **Notizen/Handschrift werden sofort lokal gespeichert** und später automatisch nach Drive übertragen (beim Wiederverbinden, beim Zurückkehren in die App, alle 60 s). Der Status oben zeigt: `✓ Synchronisiert` · `● n ausstehend` · `⚠ Offline · n offen` · `Nicht angemeldet · n offen`. Antippen synchronisiert sofort.
- Der Google-Login gilt ~1 h. Danach arbeitet die App **weiter lokal**; ein Tipp auf «Nicht angemeldet» meldet neu an und überträgt alles Ausstehende.
- Nur mit Internet möglich: Hochladen, Scannen, Umbenennen, In den Papierkorb, erstes Laden eines noch nie geöffneten Blatts.

**Auftritts-/Übungsmodus** (Knopf ⛶ in der Kopfzeile oder «▶ Auftritt» in einer Setliste)
- Vollbild ohne Werkzeuge, Seite passt ganz ins Bild, Display bleibt an (Wake Lock, wenn der Browser es kann).
- Umblättern: **Tippen an den linken/rechten Rand** (30 %), **Wischen**, **Pfeiltasten / Bild auf/ab / Leertaste** (Fusspedal). Tippen in die Mitte blendet eine Leiste ein (Beenden, Helligkeit, Ebenen, Vollbild), sie verschwindet nach 5 s.
- Die nächste Seite wird im Voraus gerendert. In einer Setliste geht es nach der letzten Seite mit dem **nächsten Lied** weiter (zurück entsprechend).
- Kein versehentliches Zeichnen im Auftrittsmodus.

**Organisation**
- **Ordner und Unterordner** (📁＋): anlegen, umbenennen, verschieben, löschen (Inhalt bleibt erhalten); Blätter per ⋯ → «In Ordner verschieben». Neue Uploads/Scans landen im gerade geöffneten Ordner. Die Ordner sind **virtuell** (liegen in `library.json`); in Drive bleiben die Dateien flach in einem Ordner.
- **Suche** (Name, Tag, Ordnername), **Tags** (Vorschläge: Stimmlage, Genre, «Lehrer-Aufgabe» … oder eigene), **Favoriten** (★), **Sortierung** Name / zuletzt geöffnet / zuletzt hinzugefügt.
- **Setlisten**: anlegen, Blätter hinzufügen, sortieren (▲▼), im Auftrittsmodus durchspielen, komplett offline speichern.
- Ordner, Tags, Favoriten, Setlisten, «zuletzt geöffnet» und die Helligkeit pro Blatt synchronisieren sich über `library.json` zwischen den Geräten.

**Werkzeuge**
- **Textmarker** (transparent, Farbe scheint durch), **Textfeld** (Tippen → Dialog; erneutes Tippen bearbeitet), **Symbole** (Atem ’ ∨, Crescendo/Decrescendo, Fermate, Zäsur, Bindebogen, Höher/Tiefer, pp–ff), **Auswahl** (verschieben, Farbe, Grösse, Ebene wechseln, Löschen).
- **Ebenen** (▤): «Eigene Notizen» und «Unterricht» (weitere möglich, umbenennbar); jede Ebene lässt sich ein-/ausblenden – z. B. Anmerkungen der Lehrperson zum Üben ausblenden. Neue Objekte landen auf der Ebene, die «hier schreibt». Sichtbarkeit gilt pro Gerät.
- **Helligkeit/Kontrast der Datei** (☀ Anzeige, auch im Auftrittsmodus): pro Blatt gespeichert und synchronisiert. Bei PDFs nur Anzeige; beim PDF-Export von *Bildern* wird sie eingebrannt.
- Undo/Rückgängig gilt jetzt für alle Objekttypen (Hinzufügen, Radieren, Verschieben, Ändern, «Seite leeren» → betrifft nur die aktive Ebene).

**Zusammenarbeit**
- **Konflikterkennung:** Vor jedem Hochladen wird geprüft, ob das andere Gerät inzwischen etwas geändert hat (`modifiedTime`). Dann werden beide Stände **objektweise zusammengeführt** (3-Wege-Merge mit dem letzten gemeinsamen Stand): neue Striche beider Geräte bleiben, Löschungen und Änderungen von einem Gerät werden übernommen, Notizen beider Seiten bleiben (bei Kollision untereinander, getrennt durch «— Änderung von anderem Gerät —»). Nichts wird stillschweigend überschrieben.
- **PDF-Export** («⤓ PDF» / ⋯-Menü): Blatt mit eingebrannter Handschrift (nur sichtbare Ebenen). Die Original-Seiten bleiben Vektor, die Annotationen werden als 200-dpi-Ebene mit Multiply-Überblendung darübergelegt; gedrehte Seiten und CropBox werden berücksichtigt. Auf Handy/Tablet öffnet sich das Teilen-Menü, am PC der Download.

**Import: Foto-Scan** (📷 Scan)
- Foto aufnehmen (Kamera) oder Bild wählen → **Ecken werden automatisch erkannt** und lassen sich mit dem Finger korrigieren → Seite wird begradigt (Perspektive), Seitenverhältnis geschätzt (A4 rastet ein) und je nach Modus verbessert: *Dokument* (Beleuchtung/Schatten ausgleichen, weisser Grund), *Schwarz-Weiss*, *Farbe*, *Graustufen*, *Original*. Mehrere Seiten → **ein PDF**; alternativ JPG.

**Ausserdem:** Toolbar scrollt auf Handy/Tablet seitlich statt viel Platz zu belegen; pdf.js-Ressourcen (Schriften, WASM) lokal.


### v1.1 – Fehlerkorrekturen (20.09.2026)

Sicherung der Vorversion: `index.v1.html`.

| # | Problem in v1 | Korrektur in v1.1 |
|---|---------------|-------------------|
| 1 | Striche wurden in Canvas-Pixeln gespeichert; die Canvas-Breite hängt vom Gerät ab → Handschrift sass auf Handy/Tablet an der falschen Stelle | Koordinaten und Strichstärke werden **relativ zur Seitenbreite** gespeichert (Format v2). Striche passen auf jedem Gerät, bei jeder Fenstergrösse und jedem Zoom. Alte v1-Annotationen werden beim Laden automatisch umgerechnet (Annahme: 900 px Bezugsbreite; gespeichert wird erst bei der nächsten Änderung). |
| 2 | Bilder grösser als 900 px wurden als Ausschnitt (oben links) angezeigt | Bild wird auf die Zielgrösse skaliert gezeichnet (`drawImage` mit Zielbreite/-höhe). |
| 3 | Wechsel des Blatts innerhalb von 2 s nach dem Zeichnen verlor die letzten Striche | Vor jedem Blattwechsel wird sofort gespeichert. Zusätzlich Speichern bei App-Wechsel/Tab schliessen (`visibilitychange`, `pagehide`, `beforeunload`-Warnung). Speichervorgänge laufen nacheinander (keine doppelten Annotationsdateien), bei Fehlern automatischer Neuversuch nach 10 s. Ändert man während eines Uploads weiter, bleibt der Zustand korrekt «ungespeichert». |
| 4 | Google-Token lief nach ca. 1 h ab; nach dem Neuladen musste man sich jedes Mal neu anmelden; ungespeicherte Änderungen gingen verloren | Ablaufzeit wird geprüft und bei 401 einmal automatisch wiederholt. *(Korrigiert in v1.2: ein völlig stilles Erneuern klappt bei Google nur, wenn der Browser das Login-Popup zulässt; sonst genügt ein Tipp auf «Neu anmelden». Änderungen bleiben erhalten und werden danach nachgespeichert. Siehe v1.2 zum Zwischenspeichern des Tokens.)* |
| 5 | Schnelles Blättern/Zoomen startete mehrere `page.render()` auf derselben Canvas (pdf.js-Fehler) | Rendern erfolgt offscreen; laufendes Rendern wird abgebrochen, nur das neueste Ergebnis wird übernommen. Zeichnen ist erst nach dem Rendern der Seite möglich. Zusätzlich: schnelles Durchklicken der Blattliste wird abgesichert, geöffnete PDFs werden freigegeben. |
| 6 | Unscharf auf Retina-/Tablet-Displays, Breite bei 900 px gedeckelt | Zeichenfläche nutzt `devicePixelRatio` (max. 3×), Seitenbreite passt sich dem Fenster an (max. 1400 px), Speicher-Obergrenze 4096 px / 16 MP. |
| 7 | Kein Zoomen/Verschieben, Handballen zeichnete mit | **Zoom** (−/+/Einpassen, Strg+Mausrad, Zwei-Finger-Pinch; danach scharf nachgerendert). **Zwei Finger** verschieben/zoomen immer. Knopf **«✋»** steuert den Einzelfinger: *Auto* (Finger zeichnet, bis ein Stift erkannt wird; danach scrollt der Finger), *zeichnet*, *scrollt*. Handballen wird ignoriert, solange der Stift aufliegt. Gezoomte Seiten sind links nicht mehr abgeschnitten. |
| 8a | Dateinamen per `innerHTML` in die Liste geschrieben | `textContent` – keine HTML-Injektion über Dateinamen. |
| 8b | Radierer speicherte Radier-Striche als Daten (wuchs unbegrenzt) | Radierer **entfernt ganze Striche** (auch Stift-Radiertaste). Alte Radier-Striche aus v1 werden weiterhin korrekt dargestellt. |
| 8c | Eckige Linien | Glättung über quadratische Kurven, Stiftdruck (nur Stift) wirkt auf die Strichstärke, Punkte werden per gebündelten Eingabeereignissen erfasst. |
| 8d | Notizen nur pro Blatt | Neu: Reiter **«Gesamtes Blatt»** und **«Seite N»** (bei mehrseitigen PDFs). Alte Notizen bleiben unter «Gesamtes Blatt». |

### Zusätzlich behoben / verbessert (nicht in der ersten Liste)

- **Undo** arbeitet mit Verlauf (Striche, Radieren, «Seite leeren» sind rückgängig machbar, auch Strg+Z); ohne Verlauf (nach Neuladen) wird der letzte gespeicherte Strich entfernt wie bisher.
- **Antippen** mit dem Stift/Finger erzeugt keine Zufallspunkte (Striche unter 2 Punkten werden verworfen, wie in v1).
- **Blattliste** lädt auch bei mehr als 100 Dateien vollständig (Seitenweise-Abruf).
- **Ordner-ID-Cache** wird geprüft (Ordner gelöscht / anderes Konto → wird neu ermittelt).
- **Fehlermeldungen** bei Upload, Laden und Löschen (bisher stiller Abbruch); beim Löschen des offenen Blatts wird die App sauber zurückgesetzt.
- **pdf.js wird erst beim ersten Öffnen einer PDF geladen**, die App startet also auch, wenn das CDN nicht erreichbar ist. Polyfill für `Map.getOrInsertComputed`, das pdf.js 6.x braucht (ältere Tablet-Browser).

### v1.2 – Login und Upload (21.09.2026)

Rückmeldung aus dem ersten Praxistest auf dem Handy: Foto-Upload blieb bei «Lade hoch …» hängen, nach dem Neuladen war man abgemeldet und der Login scheiterte mit «Fehler 400: origin_mismatch».

- **Upload:** Läuft jetzt mit **Fortschrittsanzeige** (`Lade hoch … 45 %`), **Zeitlimit** (5 min) und klarer Fehlermeldung statt endlosem «Lade hoch». Handyfotos werden vor dem Upload auf **max. 3000 px (lange Seite) als JPEG** verkleinert (z. B. 16 MB → 4 MB; für Lyric-Blätter reicht das auch beim Hineinzoomen). Dateien über 5 MB (grosse PDFs) gehen über den **resumable Upload** von Drive (Multipart ist nur bis ca. 5 MB vorgesehen); schlägt das fehl, wird Multipart versucht. Das hochgeladene Blatt wird **direkt geöffnet**.
- **Login bleibt beim Neuladen erhalten:** Das Google-Token (gültig ca. 1 h) wird im Browser zwischengespeichert. Neuladen innerhalb der Stunde braucht kein neues Login. Danach ist ein Tipp auf «Anmelden»/«Neu anmelden» nötig (bei Google ohne eigenen Server nicht anders möglich). Das frühere automatische Anmeldeversuch beim Start entfällt (wurde von Browsern als Popup blockiert).
- **Diagnose-Zeile** auf dem Anmeldebildschirm: zeigt die Adresse, auf der die App läuft, und die verwendete Client-ID.

### v1.3 – «Blatt hinzufügen» reagierte nicht (21.09.2026)

- **Ursache:** Der Knopf tat still nichts, solange die App keinen Drive-Ordner kannte (in v1.2 hatte ich das so eingebaut, ohne Rückmeldung). Wenn nach dem Login das Verbinden mit Drive scheiterte, blieb der Fehler unsichtbar.
- **Jetzt:** Ohne Login startet der Knopf die Anmeldung («Bitte zuerst anmelden»). Ist man angemeldet, aber der Ordner fehlt, versucht er die Verbindung erneut und **zeigt den Fehler an**. Der Anmeldebildschirm zeigt Verbindungsfehler im Klartext (rot). Tippen auf die rote Statuszeile oben zeigt die Details (auf dem Handy gibt es keine Konsole). Häufige Ursachen werden erklärt: **Google Drive API im Cloud-Projekt nicht aktiviert**, Konto nicht als Testnutzer eingetragen, Popup blockiert, Sitzung abgelaufen.

### v1.4 – Blätter umbenennen (21.09.2026)

- **Umbenennen:** Knopf **✎** in der Blattliste (neben dem Papierkorb) und **✎** in der Kopfzeile beim geöffneten Blatt. Es öffnet sich ein Eingabefeld mit dem aktuellen Namen. Der neue Name wird in Google Drive geändert, die Liste wird neu nach Namen sortiert. Notizen und Handschrift bleiben erhalten (sie hängen an der Datei-ID, nicht am Namen). Abbrechen ändert nichts. Schrägstriche im Namen werden durch «-» ersetzt.
- Die **Client-ID** in `index.html` ist unverändert (`159994249880-flb4nhh2aq51tspov0d7nv787hir84e5…`).

## Fehlerbehebung: «Fehler 400: origin_mismatch»

Google prüft, ob die Adresse, von der die App geladen wird, in der Cloud Console für **genau diese Client-ID** freigegeben ist.

1. Adresse ablesen: steht in der Diagnose-Zeile («Diese Seite läuft auf: …»). Aufbau: `https://benutzername.github.io` – **nur Schema + Host**, ohne `/gesangs-app`, ohne Schrägstrich am Ende.
2. Google Cloud Console → *APIs & Dienste* → *Anmeldedaten* → OAuth-2.0-Client-ID (Typ *Webanwendung*) → **Autorisierte JavaScript-Quellen** → genau diese Adresse eintragen → speichern (Wirkung: wenige Minuten, manchmal länger).
3. Prüfen, dass die `CLIENT_ID` in `index.html` zu **diesem** Client gehört (die Diagnose-Zeile zeigt Anfang und Ende).
4. Die App nur über die gehostete https-Adresse öffnen – nicht als lokale Datei (`file://`), nicht über `localhost`, nicht aus GitHubs Datei-Vorschau oder einem In-App-Browser.

## Einrichtung: automatische Spotify-/YouTube-Vorschläge (optional)

Ohne diese Einrichtung funktioniert das Verlinken weiterhin **manuell** (Link einfügen, abspielen, entfernen) – nur die automatische Suche nach Vorschlägen bleibt aus. Beide Schlüssel sind unabhängig voneinander; du kannst auch nur einen der beiden einrichten.

**YouTube Data API v3 (API-Schlüssel):**

1. [console.cloud.google.com](https://console.cloud.google.com) öffnen – am besten im **selben Projekt**, in dem auch die `CLIENT_ID` der App angelegt wurde (oben im Projekt-Auswahlmenü prüfen/wählen).
2. Menü *APIs & Dienste* → *Bibliothek* → «**YouTube Data API v3**» suchen → **Aktivieren**.
3. *APIs & Dienste* → *Anmeldedaten* → **+ Anmeldedaten erstellen** → **API-Schlüssel**. Der Schlüssel wird sofort angezeigt.
4. Wichtig (seit v2.9.0 empfohlen): Schlüssel einschränken (**Schlüssel bearbeiten**) → **sowohl** *API-Einschränkungen* (nur «YouTube Data API v3» erlauben) **als auch** *Anwendungseinschränkungen* → **HTTP-Verweis-URLs (Websites)** → die eigene Adresse eintragen (z. B. `https://krohnoshub.github.io/*`). Der Schlüssel steht offen in `index.html` (die App läuft ohne eigenen Server) – die Website-Einschränkung verhindert, dass ihn jemand anderes auf einer fremden Seite mitbenutzt.
5. Den Schlüssel in `index.html` im `CONFIG`-Block bei `YOUTUBE_API_KEY: ''` zwischen die Anführungszeichen eintragen.
6. Kostenlos bis 10.000 «Einheiten» pro Tag; eine Suche verbraucht 100 Einheiten – reicht für gut 50 Song-Suchen täglich (jede Suche fragt YouTube zweimal ab: Original + Karaoke).

**Spotify (Client-ID + Client-Secret):**

1. [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) öffnen, mit dem eigenen Spotify-Konto anmelden.
2. **Create app**: Name/Beschreibung frei wählbar (z. B. «Gesangs-App»); als *Redirect URI* reicht `https://krohnoshub.github.io/gesangs-app` (wird für die Suche selbst nicht gebraucht, ist aber ein Pflichtfeld); API: **Web API** ankreuzen.
3. In der neuen App → **Settings**: **Client ID** direkt sichtbar; **Client secret** über «View client secret» anzeigen.
4. **Seit v2.9.0:** Beide Werte **nicht** mehr in `index.html` eintragen, sondern in der App selbst über den Knopf **«⚙ Spotify-Zugangsdaten»** unten in der Seitenleiste – sie werden dann nur auf diesem einen Gerät gespeichert (`localStorage`) und müssen auf jedem Gerät einzeln eingerichtet werden, das die automatische Suche nutzen soll.
5. Das reicht **nur für die Suche** (Client-Credentials-Verfahren, ohne dass sich jemand einloggen muss). Für das **Abspielen in voller Länge** ist zusätzlich nötig, dass im selben Browser bereits ein Spotify-**Premium**-Konto eingeloggt ist (z. B. weil man ohnehin auf open.spotify.com angemeldet ist) – das hat mit diesem Schlüssel nichts zu tun und lässt sich aus der App heraus nicht auslösen.

Nach dem Eintragen des YouTube-Schlüssels: `index.html` (und ggf. `sw.js`, falls neu gebaut) wie gewohnt auf GitHub Pages hochladen. Die Spotify-Zugangsdaten werden direkt in der App eingegeben, keine neue Auslieferung nötig.

## Datenformat

**Annotationen** `<Drive-ID>.annotations.json` (Format v3; v1/v2 werden beim Laden automatisch übernommen):

```json
{
  "version": 3,
  "layers": [ {"id":"e","n":"Eigene Notizen"}, {"id":"u","n":"Unterricht"} ],
  "notes": "Notiz zum ganzen Blatt",
  "pageNotes": { "3": "Notiz nur zu Seite 3" },
  "pages": { "1": [
    { "id":"o1", "l":"e", "c":"#c0392b", "w":0.0033, "p":[[0.30,0.45],[0.31,0.46]] },
    { "id":"o2", "l":"u", "c":"#f1c40f", "w":0.0167, "hl":1, "p":[[0.1,0.3],[0.8,0.3]] },
    { "id":"o3", "l":"e", "t":"x", "x":0.2, "y":0.7, "s":"Refrain", "z":0.021, "c":"#1a1a1a" },
    { "id":"o4", "l":"e", "t":"m", "k":"fermata", "x":0.7, "y":0.5, "z":0.03, "c":"#c0392b" }
  ] }
}
```

Koordinaten in Seitenbreiten (1.0 = volle Breite, `y` ebenfalls in Breiten); `w`/`z` ebenfalls in Seitenbreiten.

**Bibliothek** `library.json` im selben Drive-Ordner (ab v2.1):

- `songs` (zentrale Einheit): Name, Ordner, Tags, Favorit, zuletzt geöffnet, `sheets` (Liste der zugehörigen Blatt-IDs), `links` (ab v2.2: Spotify-/YouTube-Verknüpfungen, je `{id, type:'yt'|'sp', kind:'orig'|'karaoke'|'manual', mediaId, title, url, auto?, u}`), `audio` (ab v2.3: Aufnahmen/Backing-Track, je `{id (=Drive-Datei-id), name, kind:'take'|'backing', u}`).
- ab v2.8.1: `songs[..].gone = {id: Zeit}` (gelöschte Verknüpfungen/Audio-Anhänge, werden beim Zusammenführen herausgefiltert), `songs[..].lxk = ['sp:<id>', …]` (entfernte Medien, nie wieder automatisch verlinkt); Verknüpfungen auch `type:'xm'` (x-minus.pro-Seite, `mediaId` = Pfad); Backing-Tracks mit `kt` (Transposition in Halbtönen).
- ab v2.8.0: `audio`-Einträge zusätzlich `kind:'ref'` (Referenzmelodie-Datei), `u0` (Aufnahmezeitpunkt) und `st` (Kennzahlen der Tonhöhenanalyse: `acc`, `ra`, `dev`, `bias`, `lo`, `hi` …); `songs[..].ref = {id, name, trk (Spur), tr (Transposition), ofs (Versatz s)}`; `songs[..].tasks = [{id, t, d:'JJJJ-MM-TT', s:'open'|'doing'|'done', c, u, x?}]` und `songs[..].log = [{id, d, m (Minuten), t, u, x?}]` (Zusammenführung nach `id`, Löschen als Marker `x:1`), `tga:1` = Tag «Lehrer-Aufgabe» automatisch gesetzt.
- `files`: pro Blatt nur noch `sg` (zugehöriger Song), Helligkeit/Kontrast, zuletzt geöffnet.
- `folders`, `setlists` (Setlisten enthalten jetzt Song-IDs statt Blatt-IDs) wie bisher.

- ab v2.5.0: `songs[..].sh` bzw. `setlists[..].sh` = Freigabe `{fid (Drive-Ordner), em:[E-Mails], lk:0|1 (per Link), u}`; `files[..].scr`/`lro` = Auto-Scroll-Tempo (px/s) bzw. Sync-Versatz (s) pro Text-Blatt.

**Text-Blatt** (`Text.html`, Drive-Typ `text/x-gesangsapp-lyrics`, ab v2.4.1): HTML-Fragment `<div class="lyrics-doc" style="font-size:20px;line-height:1.9;" data-lrc="[00:12.34]…">` mit einem `<p>` pro Zeile; ab v2.5.0 Absatzklassen `lbl` (Abschnittstitel), `ref` (Refrain), `bri` (Bridge), Akkorde als `<span class="ch" data-c="Am" contenteditable="false"></span>` an der Textstelle, `data-lrc` = zeitgestempelte Lyrics für den synchronen Auto-Scroll.

Jeder Eintrag mit Zeitstempel `u` («neuester Eintrag gewinnt» pro Eintrag; Löschungen als Marker `d:1`). Setzt gleich gehende Geräteuhren voraus.

## Getestet

Automatisierte Tests im Headless-Chromium mit simuliertem Google-Login und simuliertem Drive/YouTube/Spotify/lyrics.ovh/LRCLIB/Mikrofon (**66 Tests in 20 Testdateien**, Ausführung über `localhost`, teils mit Handy-Emulation: Viewport, Touch, Pixelverhältnis). Stand v2.58.0: **alle bestanden.** Ein Test im Offline/Sync-Testfall (zweiter Geräte-Kontext nach Ablauf des Tokens) ist gelegentlich zeitkritisch/umgebungsabhängig (nicht reproduzierbar durch eine bestimmte App-Version verursacht – bei Bedarf einfach erneut ausführen).

- **v2.14.2 (3, neu):** Startbild zeigt den neuen, songbezogenen Hinweistext statt des überholten Datei-Hinweises.
- **v2.14.1 (15):** Aktuell geöffnetes Blatt über «Blätter verwalten» entfernen, während der Song noch ein weiteres Blatt hat → Viewer schaltet auf das verbleibende Blatt um, bleibt nach «Fertig» im selben Song (Titel/Song-ID korrekt, kein Startbild); letztes verbleibendes Blatt eines Songs entfernen → weiterhin Startbild (Song gilt als gelöscht, unverändert richtig); Blatt eines anderen, nicht geöffneten Songs entfernen → der gerade offene Song bleibt unberührt.
- **v2.14.0 (15):** `buildTextSheetPdf()` als reine Funktion geprüft: kleinere Skalierung ergibt gleich viele oder weniger Seiten, grössere deutlich mehr; grösserer Seitenrand schiebt den Text sichtbar nach rechts (Position per pdfium-Zeichenbox geprüft); Extremwerte werden geklemmt (Seitenrand auf 24–90 pt, Skalierung auf 0.5–1.5×); Songtitel-Überschrift weiterhin über `header` steuerbar. UI: Export-Dialog zeigt eine Vorschau-Canvas sowie zwei Regler, Seitenrand-Änderung wirkt sich tatsächlich auf den heruntergeladenen Export aus, Songtitel-Checkbox und «Als Blatt zum Song hinzufügen» funktionieren weiterhin.
- **v2.13.0 (24):** Titel einer bereits angelegten Verknüpfung (manuell wie automatisch) lässt sich über den ✎-Knopf ändern, ursprüngliches Anlagedatum bleibt dabei erhalten; `addLink()` übernimmt als reine Funktion die ersten 3 automatischen Vorschläge je Bereich und lehnt den 4. ab, Original/Karaoke zählen unabhängig, manuelle Links (kein `auto`-Flag) bleiben unbegrenzt auch nach Erreichen des automatischen Limits; im UI-Ablauf über «Vorschläge suchen» erscheint beim Erreichen des Limits ein Hinweis statt stillem Nichtstun, der Karaoke-Bereich bleibt dabei unangetastet, und manuelles Einfügen per Link bleibt unbegrenzt möglich.
- **v2.12.0 (19):** `bestTakeId()` bevorzugt eine zur aktuellen Referenzmelodie passende («frische») Analyse gegenüber einer veralteten mit höherem Score, fällt ohne Referenzmelodie auf die allgemeine Treffsicherheit zurück und liefert `null` ohne auswertbare Aufnahmen; die 🏆-Markierung erscheint korrekt genau bei der besten Aufnahme in «Aufnahmen & Backing-Track» sowie als hervorgehobene Zeile im «📈 Fortschritt»; eine Referenzdatei mit zwei Stimmen zeigt die Duett-Auswahl (inkl. «– keine –»), das Auswählen/Transponieren/Entfernen der zweiten Stimme wird korrekt in `song.ref2` gespeichert, die Info-Zeile ergänzt Tonzahl/Umfang der Duett-Stimme, und «▶ Anhören» spielt beide Stimmen ohne Fehler ab.
- **v2.11.0 (7):** Nach Hochladen einer deutlich zu hohen Referenzmelodie erscheint sofort im Referenz-Abschnitt (ohne «📏 Umfang» zu öffnen) ein Transpositionsvorschlag inkl. aktuellem komfortablem Umfang; «↧ Übernehmen» transponiert tatsächlich (auch über die ±12-Halbton-Dropdown-Grenze hinaus) und die Anzeige wechselt danach auf «passt»; eine bereits passende Referenzmelodie zeigt direkt «✓ passt» ohne Übernehmen-Knopf.
- **v2.10.0 (19, neu):** Live-Overlay während der Aufnahme zeigt laufende Treffsicherheit gegenüber einer gehaltenen Referenznote (bei sauberem 440-Hz-Ton ≥ 80 %), Live-Canvas zeichnet weiterhin fehlerfrei; Stimmumfang-Tracking: `currentComfortRange`/`suggestTranspose` liefern korrekte Werte (Median über mehrere Aufnahmen, Transpositionsvorschlag inkl. Halbton-Berechnung, Erkennung wenn ein Song auch transponiert nicht passt), Ansicht zeigt korrekten komfortablen und insgesamt erreichten Umfang über mehrere Songs/Aufnahmen hinweg, Song-Liste zeigt passende/nicht passende Songs korrekt inkl. Referenzmelodie-Quelle, «Übernehmen»-Knopf transponiert die Referenzmelodie tatsächlich.
- **v2.9.0 (49, neu):** Spotify-Einstellungsdialog speichert lokal statt im Quellcode (inkl. Zurücksetzen, Neuladen), CSP-Header vorhanden und wirksam (eigenes Skript läuft, fremdes wird blockiert), Handy-Canvas-Speicherbudget bei Maximalzoom deutlich kleiner als Desktop (weiterhin scharf), `freeCanvas()` gibt Speicher sofort frei, Backup/ZIP-Lesen liest beim Aufbau nur Dateiende+Verzeichnis statt der ganzen Datei (Rundreise weiterhin korrekt), Live-Tonhöhenerkennung gedrosselt (≈25/s, weiterhin flüssig), Tonart-Umrechnung im Web Worker blockiert die Oberfläche nicht, Sync-Zeitgeber auf 2 Minuten verlängert und pausiert im Auftrittsmodus, Nachhol-Abgleich beim Verlassen, Vendor-Cache (pdf.js/Fonts/Icons) bleibt über Versions-Bumps hinweg erhalten statt neu zu laden, App-Cache weiterhin bei jedem Bump aktuell, Seitenleiste bei 400 Songs performant und mit Index statt Doppelsuche gerendert, Suche entprellt (ein Re-Render statt vier bei schnellem Tippen), verschobenes Blatt taucht nach Zusammenführen nicht mehr im alten Song auf, gleichzeitige Setlisten-Ergänzungen zweier Geräte gehen nicht mehr verloren (beide Richtungen geprüft).
- **v2.8.5 (26, neu):** eingeschleustes Skript/Bild/SVG/Handler in einem Text-Blatt wird nicht ausgeführt und entfernt, keine Anfrage an fremde Server, nur erlaubte Klassen/Stile, Backup-HTML und Wiederherstellen bereinigt, `javascript:`-Link nicht geöffnet, manipulierte Freigabe-Ordner-ID löscht nichts (weder App-Ordner noch Blatt), Zusammenführen richtungsunabhängig (Reihenfolge, gleiche Zeit), gelöschte Aufnahme bleibt gelöscht, `__proto__` ignoriert, ZIP-Bombe abgebrochen, Notizen eines anderen Blatts laden verändert den Sync-Zustand nicht, Aufnahme bleibt nach Abgleich offline, fehlgeschlagenes Löschen lässt Blatt beim Song, hängende Drive-Anfrage bricht ab, lokale Datenbank nach Schliessen wieder nutzbar, A–B-Zeitgeber aus, Audio-Speicher freigegeben, Blatt öffnen ohne Sofort-Upload, Aufnahme-Dialog fragt bei Esc während/nach Aufnahme.
- **v2.8.4 (12, neu):** Bibliothek wie deine aktuelle (Song mit Scan + Text-Blatt, dazu Einzel-Einträge «Text»/«Scan …»): Einträge verschwinden aus der Liste, Blätter gehören zum echten Song, Einzel-Song mit eigenem Inhalt und altes Einzelblatt bleiben, frisch auf einem anderen Gerät angelegtes Blatt erzeugt keinen Eintrag, Setliste zeigt auf den echten Song, Sync nach Drive, alter Gerätestand bringt nichts zurück, neuer Song mit Text-Blatt erscheint nur einmal.
- **v2.8.3 (23, neu):** Handy: Blatt öffnet im Modus «Lesen», Seitenwechsel unten sichtbar und bedienbar, Ziehen scrollt statt zu zeichnen, über das Seitenende hinaus ziehen → nächste Seite (oben), über den Anfang → vorherige (am Ende), Notizen als eigener Bereich und Blattende sichtbar, Stift zeichnet wieder, einseitiges Blatt ohne Seitenwechsel; PC: Werkzeug bleibt, Mausrad am Ende/Anfang blättert, Scrollen in der Seite nicht; Auftrittsmodus: Notizen-Streifen über volle Breite, Blatt endet darüber, ohne Notizen wieder volle Höhe, kein Rest nach dem Beenden.
- **v2.8.1/2.8.2 (43, neu):** importierter Backing-Track in den Verknüpfungen (mit Tonart, abspielbar, Stopp, Import dort sofort sichtbar); Standardname (Interpret_Titel, ±Halbtöne, ohne Interpret, unzulässige Zeichen), Transposition aus 9 Dateinamen-Varianten, Import-Dialog (Tonart erkannt, Name folgt der Tonart, Ordner wählen), Drive-Name und Kopie im Ordner mit Standardnamen (nachgebaute Ordner-Schnittstelle), Tonart in der Liste; x-minus-Suche öffnet die richtige Adresse, x-minus-Link speichern/öffnen, nicht im Mini-Player; mit den **echten Verknüpfungen von «Name In Blood»**: «The Next Rap God – Dax» wird beim Laden entfernt und bleibt nach Sync, Zusammenführen mit altem Gerätestand und erneuter automatischer Suche weg, Relevanzregel (Titel muss passen), von Hand entfernte Links/Backing-Tracks kommen über ein anderes Gerät nicht zurück, von Hand wieder hinzufügen geht; Handy: Notizen unter dem Blatt, bis ganz unten scrollbar, Höhe = sichtbarer Bereich, Verschiebung nach dem Tippen zurückgesetzt, Einklappen gemerkt. Angepasste ältere Tests: Backing-Track über den Import-Dialog, Testdaten mit generischen Titeln (würden jetzt zu Recht als unpassend entfernt).
- **v2.8.0 (107, neu; dazu Aufnahme-Test auf mehrere Backing-Tracks angepasst, 36):** Tonart ±2/−3 Halbtöne (440 → 494/370 Hz) bei gleicher Länge, WSOLA-Dehnung ohne Tonhöhenänderung, Neuabtastung, WAV-Erzeugung. Mini-Player: 🎚-Feld, Tempo 110 % mit erhaltener Tonhöhe, Tonart +1 an einem Stereo-Backing (Ergebnis 466 Hz, Dauer und Stereo erhalten, Tempo bleibt), zurück zum Original, A–B-Schleife springt zurück, Zurücksetzen beim Quellwechsel, YouTube-Stufen (100 → 75 → 50 %), Tonart bei YouTube gesperrt, A–B per seekTo, Spotify-Tempo gesperrt. MIDI (Tempo-Karte, Spurnamen, Kanäle, Schlagzeug ausgelassen), MusicXML (Vorzeichen, Pause, Haltebogen, zweite Stimme ignoriert), MXL-ZIP mit deflate, Melodielinie, deutsche Notennamen. Referenz hochladen, Info, Transponieren, Soll-Ton zur Zeit, zählt nicht als Aufnahme. Tonhöhenanalyse einer Aufnahme mit einem 60 ct zu tiefen Ton: Melodie-Treffer, Umfang, Problemstelle «E4 zu tief» bei 0:01, Zwischenspeicher, Antippen spielt ab. Fortschritt (Tabelle, Trend), Kennzahlen ohne Referenz. Einsingen: Übungstöne, Wiederholungen auf/ab, Auswertung (Oktave egal, 70 ct daneben = rot) und **echter Durchlauf mit simuliertem Mikrofon** (C4-Ton → C getroffen, G nicht, 2/3). Metronom (Takt läuft, Knopf, ±, Tippen = 120 bpm, Stopp, gemerkt). Journal: Aufgaben mit Termin, automatischer Tag rein/raus, überfällig rot, Chip in der Liste, Status-Zyklus, Bearbeiten, Protokoll mit Wochensumme, Löschen als Marker, Übersicht aller Aufgaben, Zusammenführung zweier Geräte, Sync nach Drive. **Blatt umbenennen** (Drive-Name per PATCH geändert). **Backup einspielen:** Backup erstellen, PDF + Text-Blatt + Referenz + Anmerkungen in Drive löschen, Song löschen, über die Oberfläche einspielen → Dateien neu hochgeladen (PDF byte-gleich, Text-Blatt als Fragment), Verweise umgeschrieben, Anmerkungen beim neuen PDF, Song zurückgeholt, Journal erhalten, vorhandenes Blatt nicht doppelt, Blatt öffnet mit Strichen; ZIP-Leser mit deflate und Fehlermeldung.

- **v2.7.0 (33, neu):** neuer Song → Kopf (Titel 24 fett, Interpret 12 kursiv, Leerzeile 12), Lyrics 18, alles zentriert; PDF standardmässig ohne Songtitel-Überschrift (optional mit), Titel fett/Interpret kursiv/zentriert im PDF; Ausrichtung für ganzes Blatt bzw. einzelne Zeile und Speicherung; Notizen bei Text-Blättern bleiben erhalten; Auftrittsmodus: 10 px/s, weisses Blatt über die ganze Länge (auch am Ende), Notizen ein-/ausblendbar und gemerkt; Textfeld mit «Text»-Werkzeug verschieben (ohne Dialog), antippen → bearbeiten inkl. Grösse, Rückgängig; Symbol verschieben; Mini-Player minimieren (Wiedergabe läuft weiter, Einstellung gemerkt), auf dem Handy max. 240 px breit.
- **v2.6.0 (43, neu):** «+ Blatt» entfernt; Symbolgrösse (Standard «klein», «sehr gross» wirkt) und Textgrösse getrennt wählbar und gemerkt, Symbolknöpfe beim Text-Werkzeug ausgeblendet; Export → «Als Blatt zum Song hinzufügen» (direkt hinter dem Original, offline verfügbar, in der Blattauswahl); Text-Blatt: PDF-Symbolleiste ausgeblendet, Schrift/Grösse/Zeilenabstand/Ausrichtung nur für die Zeile mit dem Cursor, andere Zeilen unverändert, Auswahlfelder zeigen das Format der aktuellen Zeile, Enter übernimmt das Format, Speicherung; Symbole im Text einfügen und speichern; PDF: Serif-Zeile in Times, Symbole als Grafik, zentrierte Zeile tatsächlich mittig; Verknüpfungen ohne «Vorschlag», Quelle kleiner als Titel; YouTube: Mini-Player mit Titel + kleiner Quelle, Zeitanzeige im Mini-Player/in der Liste/im Auftrittsmodus, Pause in Liste und Mini-Player, Fortsetzen ohne Neustart, Stopp beendet den Player; Spotify (nachgebaute iFrame-API): Start, Pause, Zeitanzeige, Fortsetzen statt Neustart, Stopp; Sync-Auswahl bietet Spotify an.

- **Text-Blatt v2.5.0 (37, neu):** Import aus Klartext (Abschnittstitel «[Verse 1]»/«Refrain:»/«Bridge», Refrain-/Bridge-Formatierung, Akkordzeile über dem Text spaltengenau eingebettet, ChordPro-Akkorde, normale Liedzeilen werden nicht fälschlich zu Titeln), Transponieren (u. a. D/F# +2 → E/G#, H7 +1 → C7 in deutscher Schreibweise, Am −1 → Abm), Akkord über dem Text angezeigt, Absatzformat auf markierte Zeile, Akkord an Cursorposition einfügen, Akkord antippen → ändern, alle Akkorde ±, Sync nach Drive; formatierter PDF-Export (Text, Akkorde, Abschnittstitel, Fett-/Kursiv-Schriften); Umwandlung einer App-eigenen «Text.pdf» (Kopf/Fusszeile entfernt, Leerzeile erkannt, ersetzt das PDF an derselben Stelle, Original im Papierkorb) und verständlicher Hinweis bei einem Scan ohne Text; **Konfliktschutz** (Offline-Änderung dauerhaft gemerkt, Konflikt erkannt statt überschrieben, Dialog zeigt beide Fassungen, «Meine behalten» / «Andere übernehmen» / «Beide behalten» mit Kopie), Live-Übernahme fremder Änderungen, offene Änderung übersteht Neuladen und wird danach hochgeladen.
- **LRCLIB + Auto-Scroll (28, neu):** LRCLIB-Suche mit getrenntem Interpret/Titel, Quelle und Zeitstempel im Dialog genannt, lyrics.ovh wird bei LRCLIB-Treffer nicht mehr gefragt, Zeitstempel im Text-Blatt gespeichert, unpassender LRCLIB-Treffer verworfen → Fallback lyrics.ovh; Auto-Scroll mit Tempo (~30 px/s), Pause, schneller/langsamer, Tempo pro Blatt gemerkt, manuelles Scrollen wird übernommen; Sync-Modus: Hinweis ohne Wiedergabequelle, richtige Zeile hervorgehoben (Zeit → Zeile), folgt der Wiedergabe und scrollt mit, aktuelle Zeile im oberen Drittel, Versatz ±0.5 s wirkt und wird gemerkt, Hervorhebung wird nicht mitgespeichert, Stopp beim Verlassen; Zeitstempel nachträglich suchen (Text bleibt unverändert) und danach synchron.
- **Teilen + Backup (29, neu):** Validierung (E-Mail oder Link nötig, ungültige E-Mail), Freigabe-Ordner mit je Blatt einem PDF + «Links & Notizen», Anmerkungen tatsächlich eingebrannt (Rendervergleich), Text-Blatt-PDF mit Akkord, Lesezugriff per E-Mail inkl. Benachrichtigung und Nachricht, Ergebnis mit Drive-Link, Freigabe-Dateien tauchen nicht in der eigenen Liste auf; Aktualisieren (gleicher Ordner, alte Dateien im Papierkorb, E-Mail-Freigabe nicht doppelt), Link-Freigabe hinzufügen/wieder entfernen, Freigabe beenden; Setliste mit nummerierten PDFs; Backup-ZIP mit gültigen Prüfsummen, erwarteter Ordnerstruktur, Blättern byte-genau im Original, Text-Blatt als lesbare HTML-Seite, library.json, Anmerkungen als JSON, PDF mit Anmerkungen, Audio, LIESMICH, Zuordnung Datei-ID → Pfad.

- **Neuer Song + automatische Lyrics-Suche (23, aktualisiert in v2.4.1):** «♪ Neuer Song» fragt Songtitel (Pflicht) und Interpret (optional) getrennt ab, leerer Songtitel zeigt eine Fehlermeldung statt einen Song anzulegen; Songname wird korrekt aus beiden Feldern zusammengesetzt; automatische Suche findet Lyrics sowohl über einen direkten Interpret/Titel-Treffer als auch über die Vorschlagssuche (kein Interpret angegeben), Ergebnis landet bearbeitbar im Textfeld inkl. Fund-Hinweis; Speichern erzeugt ein editierbares Text-Blatt («Text.html», siehe nächster Punkt) und hängt es an den Song; kein automatischer Treffer → Hinweis, leeres Textfeld, Verlinkung zur Google-Suche mit korrekt kodiertem Songnamen, manuell eingefügter Text lässt sich ebenso speichern; «Später» lässt den Song ohne Blatt und öffnet trotzdem «Blätter verwalten» zum Hochladen/Scannen; im Anschluss öffnet sich in jedem Fall automatisch «Blätter verwalten».
- **Editierbares Text-Blatt (31, neu in v2.4.1):** Anzeige als direkt editierbare Seite statt Canvas (PDF-/Zeichenwerkzeuge ausgeblendet, Formatierungs-Werkzeuge sichtbar), Ausgangstext wird korrekt geladen, Freitext bearbeiten inkl. automatischem Speichern (lokal) und Synchronisieren (Drive) über den neuen, einfacheren Sync-Pfad, Schriftgrösse/Zeilenabstand ändern & synchronisieren, Fett/Kursiv über Knopf und Status korrekt umgeschaltet, **bleibt nach Neuladen erhalten** (Text, Schriftgrösse, Zeilenabstand), Auftrittsmodus zeigt das Blatt deutlich vergrössert und schreibgeschützt und stellt beim Verlassen die ursprüngliche Schriftgrösse wieder her, PDF-Export erzeugt weiterhin ein echtes PDF mit korrektem Dateinamen, generische Datei-Operationen (Offline-Cache, Umbenennen) funktionieren unverändert auch am neuen Dateityp.
- **Aufnahme/Pitch-Feedback/Backing-Track/Mini-Player (36):** Tonhöhenerkennung als reine Funktion geprüft (u. a. 440 Hz → A4 ±0 Cent, 220 Hz → A3, 261.63 Hz → C4, 445 Hz → A4 +20 Cent, Stille/Rauschen → keine Erkennung), Aufnahme über Chromiums simuliertes Mikrofon (Start/Stopp, Vorschau, Speichern lädt zu Drive hoch, sofort offline verfügbar, im Song-Datenmodell verknüpft, abspielbar, löschbar inkl. Drive-Papierkorb), **Live-Stimmgerät mit echtem simuliertem 440-Hz-Sinuston geprüft** (zeigt «A4» mit kleiner Cent-Abweichung während laufender Aufnahme), Backing-Tracks hochladen/abspielen/entfernen, ab v2.8.0 mehrere pro Song (zweiter Track kommt dazu, erster bleibt), umbenennen, beide in der Mitspiel-Auswahl, Mitspiel-Auswahl wird bei laufender Aufnahme angeboten, Verknüpfungen synchronisieren zwischen zwei Geräten ohne Duplikate (Merge nach `id`).
- **Karaoke-/Verknüpfungs-Wiedergabe im Mini-Player (18):** YouTube-Link als Mitspiel-Quelle (mit gestubbter IFrame-API: Player wird tatsächlich gestartet/pausiert/zurückgespult/zerstört, geprüft über Ereigniszähler), Karaoke-Verknüpfung ist voreingestellt (vor Datei-Backing), Umschalten zwischen Original/Karaoke/«Nicht mitspielen» aktualisiert den Mini-Player korrekt, **läuft nach Schliessen des Aufnahme-Dialogs weiter** (kein Modal mehr offen, Blatt bedienbar), eigenes Schliessen (✕) stoppt/zerstört den Player.
- **Song-Verknüpfungen (25):** manueller Link (YouTube/Spotify, aus eingefügter URL erkannt), ungültige Links werden abgelehnt, Entfernen, Wiedergabe über den Mini-Player mit korrekter Embed-URL (Toggle: erneutes Antippen stoppt), automatische Suche nach Original + Karaoke mit gestubbten API-Schlüsseln (verlinkt automatisch, keine doppelte Suche bei erneutem Öffnen), «Vorschläge suchen» zeigt Pickliste ohne automatisch hinzuzufügen, keine Duplikate beim erneuten Antippen eines schon verlinkten Vorschlags, Verknüpfungen synchronisieren zwischen zwei Geräten ohne Duplikate (Merge nach `id`, neuerer Eintrag gewinnt bei Konflikt).
- **Bereinigung doppelter Verknüpfungen / zwei Bereiche (17, neu in v2.3.4):** Relevanzprüfung als reine Funktion (passender vs. unpassender Titel), automatische Suche übernimmt keinen thematisch unpassenden Treffer, dauerhafter «automatisch durchsucht»-Vermerk verhindert erneute Suche auch bei einer simulierten Race Condition (Verknüpfungsliste momentan leer, obwohl schon durchsucht), Anzeige in zwei Bereichen mit Quellenangabe (YouTube/Spotify), bereits vorhandene doppelte/übermässige Verknüpfungen werden beim Öffnen bereinigt (exakte Duplikate entfernt, max. 1 automatischer Vorschlag pro Quelle je Bereich, von Hand hinzugefügte Links bleiben in jedem Fall erhalten).
- **Anmelde-Status (6, neu in v2.3.3):** Fehlhinweis «Bitte zuerst anmelden»/«Sitzung abgelaufen» wird nach erneuter erfolgreicher Anmeldung automatisch aus der Statuszeile entfernt, statt neben dem korrekt aktualisierten Anmelde-Knopf stehen zu bleiben.
- **2. Menüleiste «songBar» (10):** erscheint/verschwindet korrekt beim Öffnen/Schliessen eines Songs, enthält alle erwarteten Aktionen, Favorit-Umschalten und Umbenennen funktionieren darüber, bleibt beim Wechsel zwischen Songs korrekt pro Song synchron, im Auftrittsmodus ausgeblendet.
- **Organisation (49):** Ordner/Unterordner, Verschieben, Brotkrumen, Suche über Ordner, Tags, Favoriten, Sortierung, Setlisten, alle Werkzeuge (Stift, Marker mit Transparenz, Text anlegen/bearbeiten, alle 15 Symbole, Auswahl/Verschieben/Grösse/Löschen, Radierer), Undo aller Typen, Ebenen aus-/einblenden, «Seite leeren» nur aktive Ebene, Helligkeit, Synchronisation von Ordnern/Tags/Favoriten/Helligkeit/Setliste/Notizen nach Drive, Neuladen mit lokalem Stand.
- **Offline/Sync (25):** Service-Worker-Precache, Neuladen **ohne Netz**, PDF öffnen/zeichnen/Notiz offline, lokale Sicherung, Nachsynchronisieren beim Wiederverbinden, **Konflikt zweier Geräte** (Striche beider Seiten, Notizen beider Seiten, fremdes Löschen), kein Upload ohne Änderung, Bibliotheksänderung von anderem Gerät, abgelaufenes Token → lokal weiterarbeiten → nach Anmeldung nachsynchronisieren.
- **Auftrittsmodus/Touch (30):** Tippzonen, Wischen, Tasten/Pedal, Vorab-Rendern, Setliste über Liedgrenzen (vor/zurück), Zeichnen gesperrt, Helligkeit, Wake Lock (simuliert), Finger/Stift-Erkennung, Pinch-Zoom mit Nachrendern, Finger-Scrollen.
- **Export/Scan/Upload (36):** PDF-Export mit exakt platzierter Handschrift bei Rotate 0/90/180/270 und CropBox (Rendervergleich mit pdfium), Marker-Multiply, Bild-Export mit eingebrannter Helligkeit, Upload in aktuellen Ordner, Umbenennen, Papierkorb, **Scan** eines simuliert fotografierten, perspektivisch verzerrten Blatts mit Schatten (Ecken < 1 % genau, Seitenverhältnis, weisser Grund), mehrseitiges Scan-PDF, S/W-Modus.
- **Fehlerfälle (4):** «Drive API nicht aktiviert» wird verständlich gemeldet, Erststart offline.
- **Songs/Migration (13):** bestehende Blätter werden beim Update automatisch zu Songs (Ordner/Tags/Favorit/Setliste bleiben erhalten), zwei Geräte erzeugen dieselben Song-IDs (kein Duplikat), Song mit mehreren Blättern samt Umschalter in der Kopfzeile, Upload in den aktuellen Ordner landet beim Song, Blatt umbenennen weiterhin über «Blätter verwalten» möglich.

## Nicht getestet (braucht echte Geräte/Konten)

- **Neu in v2.8.1:** Die x-minus.pro-Suchadresse ist geraten (die Seite liess sich von hier aus nicht abrufen). Falls die Suche dort leer bleibt, den Suchbegriff aus der Zwischenablage einfügen. Die Ordner-Ablage am PC bitte einmal mit Chrome/Edge ausprobieren (Ordner `Backing-Tracks` wählen und «Zugriff erlauben» bestätigen). Die Notizen-Korrektur auf dem Handy konnte nur in der Handy-Emulation geprüft werden, nicht auf deinem Samsung-Gerät.
- **Neu in v2.8.0:**
  - **Tonart-Umrechnung:** mit Testtönen geprüft. Bitte mit einem echten Backing-Track anhören (Klang bei ±3–6 Halbtönen, Rechenzeit auf dem Handy bei langen Songs).
  - **Einsingen und Tonhöhenanalyse:** nur mit simuliertem Mikrofon bzw. Testtönen geprüft. Bitte mit echter Stimme ausprobieren; mit Kopfhörern ist die Erkennung beim «Mitsingen» am zuverlässigsten.
  - **Referenzmelodie:** mit selbst erzeugten MIDI/MusicXML-Dateien geprüft. Bitte eine echte MuseScore-Datei ausprobieren und bei Bedarf Spur und Versatz einstellen.
  - **YouTube-Tempo:** mit nachgebautem Player geprüft.
  - **Backup einspielen:** mit simuliertem Drive geprüft. Am besten zuerst mit einem frischen Backup ausprobieren.

- **Neu in v2.6.0:** Die Spotify-iFrame-Schnittstelle ist hier nicht erreichbar und wurde mit einer nachgebauten Schnittstelle geprüft – bitte auf dem PC testen, ob Start/Pause/Zeitanzeige mit deinem Premium-Konto funktionieren (im selben Browser bei Spotify angemeldet sein). Formatierung pro Absatz und Symbole im Text bitte kurz auf dem Handy ausprobieren (Werkzeugleiste dort seitlich scrollbar).

- **Neu in v2.5.0:** LRCLIB nur gegen simulierte Antworten geprüft (Trefferquote bei deinen Liedern bitte an ein paar Songs ausprobieren). **Teilen:** echte Drive-Freigabe und die Google-Benachrichtigungs-E-Mail an die Lehrperson nur mit simuliertem Drive geprüft – bitte einmal mit einer eigenen zweiten Adresse testen. **Sync mit YouTube:** die Abspielzeit wird über die echte YouTube-API gelesen, die hier nicht erreichbar ist (getestet mit simulierter Zeit) – bitte mit einem echten Link prüfen, ggf. den Versatz anpassen. **Backup** auf dem Handy mit einer grossen Bibliothek (die ZIP-Datei wird im Arbeitsspeicher erzeugt; bei sehr vielen grossen Blättern/Audios am besten am PC).

- **Automatische Lyrics-Suche (neu in v2.4.0):** lyrics.ovh wurde in dieser Umgebung nur gegen simulierte Antworten getestet (kein echter Netzzugriff zu `api.lyrics.ovh` möglich) – Trefferquote und -qualität der echten Schnittstelle (v. a. bei deutschsprachigen/geistlichen Liedern, die dort erfahrungsgemäss schlechter abgedeckt sind als aktuelle Pop-/Rocksongs) sind nach der Einrichtung bitte an ein paar echten Songs zu prüfen; falls die Trefferquote enttäuscht, sag Bescheid, dann bauen wir eine bessere/zusätzliche Quelle ein. Das PDF-Layout des «Text»-Blatts ist ein erster Vorschlag (Titel in der Akzentfarbe, grosszügiger Zeilenabstand) – gerne anpassen, wenn dir z. B. Schriftgrösse, Spaltenaufteilung oder ein anderer Aufbau lieber ist.
- Echter Google-Login und echtes Drive (v. a. resumable Upload, Hintergrund-Sync, Konflikt zwischen zwei echten Geräten).
- Echte Kamera/Fotos (Auto-Ecken funktionieren am besten auf dunkler, einfarbiger Unterlage; sonst Ecken von Hand ziehen), Scan-Geschwindigkeit auf älteren Handys (grosse Fotos werden begradigt auf max. 2300 px).
- Stiftdruck, Handballen, Vollbild, Wake Lock und Pedale auf realen Tablets; **iOS-Safari** (Vollbild-API fehlt dort – dann «Zum Home-Bildschirm» installieren; Wake Lock erst ab iOS 16.4).
- Service-Worker-Update auf GitHub Pages (Prinzip getestet, nicht über mehrere Deployments).
- **Blätter umbenennen** (v1.4): jetzt automatisiert geprüft (Drive-Name wird geändert). Offen ist nur noch ein kurzer Test mit echtem Drive.
- Song-Migration und «Blätter verwalten» nur mit simuliertem Drive geprüft, nicht mit deiner echten, gewachsenen Bibliothek – bitte nach dem Update kurz durchsehen, ob alle Songs/Ordner/Tags wie erwartet aussehen.
- **Song-Verknüpfungen:** YouTube-Data-API und Spotify-Suche wurden nur gegen simulierte Antworten getestet (kein echter Schlüssel in dieser Umgebung verfügbar) – Trefferqualität/Relevanz der echten Suche bitte nach der Einrichtung kurz prüfen. Spotify-Wiedergabe in voller Länge (Premium-Login im selben Browser) ist nur anhand der Spotify-Dokumentation bestätigt, nicht mit deinem echten Account getestet; bitte einmal ausprobieren, insbesondere auf iOS Safari (dort ist eingebettetes Premium-Abspielen laut Spotify eingeschränkt).
- **Aufnahme/Pitch-Feedback:** Mikrofonzugriff, Aufnahme und Live-Stimmgerät wurden nur mit Chromiums *simuliertem* Mikrofon (u. a. echtem 440-Hz-Testton) geprüft – bitte einmal mit deiner echten Stimme auf PC/Handy/Tablet ausprobieren, insbesondere Mikrofonberechtigung, Erkennungsgenauigkeit tiefer/hoher Stimmen und Hintergrundgeräusche. **iOS Safari:** `MediaRecorder` wird erst seit iOS 14.3 unterstützt und liefert dort AAC/MP4 statt WebM – ungetestet, bitte kurz prüfen. Ab v2.8.0 lässt sich mit einer hinterlegten Referenzmelodie (MIDI/MusicXML) vergleichen; aus dem Notenblatt (PDF/Bild) selbst werden keine Noten gelesen.
- **Mitspielen mit YouTube-Link / Mini-Player (ab v2.3.2, überarbeitet in v2.3.3):** In dieser Umgebung ist kein Netzwerkzugriff auf YouTube möglich; das Verhalten des Mini-Players (Play/Pause/Seek/Destroy, Titel-/Sichtbarkeits-Logik, Weiterlaufen nach Dialog-Schliessen) ist automatisiert mit einer **nachgebauten YouTube-IFrame-API** geprüft (reagiert wie die echte API, läuft aber ohne Netzwerk) – nicht geprüft ist das tatsächliche Laden des echten YouTube-Players, ob Ton hörbar ist, und ob Browser automatisches Abspielen blockieren (v. a. auf dem Handy). Bitte einmal mit echtem Internetzugang ausprobieren.
- **Karaoke-Auswahl «erscheint nicht» (gemeldet nach v2.3.2):** Trotz mehrfacher automatisierter Nachstellung des genauen gemeldeten Ablaufs konnte ich den Fehler nicht reproduzieren – die zugrundeliegende Ansicht wurde in v2.3.3 ohnehin umgebaut (Mini-Player). Bitte mit dieser Version erneut prüfen und bei erneutem Auftreten möglichst genau den Ablauf (Menüleiste vs. altes ⋯-Menü, ob zwischendurch neu geladen wurde) und wenn möglich einen Screenshot der Browser-Konsole mitteilen.
- **Stift-Strich-Sichtbarkeit auf dem Handy (Samsung Internet u. a.):** Der Fixversuch in v2.3.2 (Zeitlimit statt reinem `requestAnimationFrame`) wurde von dir mittlerweile auf dem echten Gerät als behoben bestätigt.
- **«Bitte zuerst anmelden» hängengeblieben (Fix in v2.3.3):** Der Fix (Fehlhinweis wird nach erneuter Anmeldung aufgeräumt) ist automatisiert geprüft, aber noch nicht auf einem echten Gerät bei einer echten Token-Ablauf-Situation (nach ca. 1 h) verifiziert – bitte bei Gelegenheit im Alltag im Auge behalten.

## Bekannte Grenzen

- Auf dem Gerät gespeicherte Daten liegen im Browser-Speicher; «Websitedaten löschen» entfernt Offline-Kopien und *nicht synchronisierte* Änderungen. Vorher synchronisieren.
- PDF-Export enthält die Textnotizen unten nicht, nur die Handschrift/Objekte auf der Seite.
- Bei sehr vielen grossen Blättern ist der Browser-Speicher begrenzt; «Alle offline speichern» kann dann scheitern (Meldung erscheint).
- **Text-Blätter (ab v2.5.0):** Bei einem Konflikt wird das ganze Blatt als eine Fassung behandelt (kein zeilenweises Zusammenführen) – dafür gibt es «Beide behalten». Akkorde in einer Zeile, die auf dem Bildschirm umbricht, stehen über der jeweiligen Stelle, können sich bei sehr schmalen Bildschirmen aber berühren.
- **Sync-Scroll** funktioniert mit YouTube-Links, Audio-Dateien und (ab v2.6.0) Spotify – bei Spotify nur, wenn die Wiedergabe im Browser überhaupt läuft (auf dem Handy meist nicht, s. u.).
- **Spotify:** Automatisches Starten wird von Spotify nicht immer zugelassen; auf dem Handy spielt Spotify im Browser meist nur eine Vorschau (Spotifys eigene Einschränkung, nicht behebbar). Dort den Knopf «In Spotify öffnen» nutzen oder für das Mitsingen YouTube/Backing-Track verwenden. Die Zeitstempel von LRCLIB beziehen sich auf die Originalaufnahme – bei Karaoke-Fassungen ggf. Versatz anpassen.
- **Teilen** ist eine Momentaufnahme (nach Änderungen «Aktualisieren»). **Backup einspielen** (ab v2.8.0): Aufnahmen/Backing-Tracks lassen sich nur aus Backups ab v2.8.0 wiederherstellen und nur, wenn sie beim Backup mitgesichert wurden (ältere Backups: Blätter, Text-Blätter, Anmerkungen und Bibliothek). Das Einspielen ergänzt nur und löscht nichts.
- **Üben:** Die Tonart lässt sich nur bei Audio-Dateien verschieben (nicht bei YouTube/Spotify). Das Tempo bei YouTube folgt den Stufen des YouTube-Players; Spotify erlaubt weder Tempo noch Tonart. Die Tonhöhenanalyse erwartet eine einstimmige Aufnahme (Gesang ohne laute Begleitung aus dem Lautsprecher).
- **Editierbares Text-Blatt:** Bereits vorhandene «Text.pdf»-Blätter aus v2.4.0 lassen sich seit v2.5.0 über «Blätter verwalten» → ⇄ umwandeln (die Formatierung muss danach ggf. neu gesetzt werden).

## Nächste Schritte (vorgemerkt)

Alle bisher vorgemerkten Punkte sind mit v2.8.0 umgesetzt: Backing-Track üben, Tonhöhenverlauf mit Fortschritt, Einsingübungen mit Metronom, Übungsjournal, mehrere Backing-Tracks, Referenzmelodie, Backup einspielen und der stabilisierte Offline/Sync-Test. Offen ist nur noch die Bestätigung auf echten Geräten/mit echtem Drive (siehe «Nicht getestet»), u. a. «Blätter umbenennen».
