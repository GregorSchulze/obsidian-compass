# Compass – Entwicklung

Früher „Quotes & Notes“. Die interne Kennung bleibt `quote-card`, damit Einstellungen und Notizen unverändert weiterlaufen. Eine veröffentlichte Kennung kann sich nie mehr ändern.

Dieses Repository ist die Quelle. Im Vault liegt nur das gebaute Plugin unter `.obsidian/plugins/quote-card`.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/01-grundlagen.js` | Einstellungen, Hilfen, Kontrast, Zitatkarte |
| `src/02-teilen.js` | Teilen als Bild: Zeichnen, Karussell, Dialog, Zitat speichern |
| `src/03-zitate.js` | Feste und rotierende Zitatkarten, Zitat des Tages |
| `src/04-startseite.js` | `home-dashboard` |
| `src/05-notizen.js` | `note-header`, Farbthemen, How To, `note-footer` |
| `src/06-einstellungen.js` | Einstellungsreiter mit Sprachwahl Deutsch/Englisch |
| `src/07-bestand.js` | In einen vorhandenen Vault einbauen: Vault lesen, Ordner vorschlagen, Plan, Ausführen, Fenster (DE/EN) |
| `src/07-cursor.js` | Beim Öffnen einer Notiz: Cursor aus Compass-Blöcken rücken, damit die Karte statt ihres Codes erscheint; Eigenschaften auf Wunsch einklappen (`foldProperties`) |
| `src/07-einrichtung.js` | Einrichtung für Einsteiger: Ordner, Vorlagen, Listen, Startseite, Plugin-Empfehlungen (DE/EN) |
| `src/07-einrichtung-zitate.js` | 100 Startzitate, ohne Autor oder gemeinfrei, jeweils deutsch und englisch |
| `src/07-medien.js` | Bilder und Videos anordnen: Leiste und Stichwort im Link |
| `src/07-plugin.js` | Plugin: Befehle, Menüs, Werkzeugleiste, Fenster |

Die Teile werden nur aneinandergehängt, es gibt keinen Bundler und keine Abhängigkeiten.

## Theme „Warm“

`theme/Warm` ist ein eigenes Theme und nicht Teil des Plugins: nur Obsidian-Variablen, Regler in Style Settings. Zum Einspielen `theme/Warm/theme.css` und `manifest.json` nach `.obsidian/themes/Warm` im Vault kopieren.

Es ersetzt Blue Topaz (Farbschema „Chocolate Topaz“). Übernommen sind Schriften, Größen, H1-Zeilenhöhe 1,5, Text- und Linkfarben, unterstrichene Links, Tabellen mit Rahmen und Umbruch, Druck in Schwarz, Gliederung 13 px, farbige Ordner und Callouts. Benutzerdefinierte Aufgaben-Kästchen, cssclasses und Bild-Optionen von Blue Topaz fehlen bewusst.

- Ordnerfarben: Compass setzt pro oberstem Ordner `--compass-fold-<erstes Zeichen>-light/-dark/-ink-light/-ink-dark/-text-light/-text-dark` (`folderColorVars`, nur Variablen am body). `ink` ist die Schrift auf der Fläche, `text` die Schrift in Ordnerfarbe auf der Seitenleiste (Unterordner, Rahmen, Balken): gleicher Farbton, kräftiger gesättigt, hell L 0,5 und dunkel L 0,8, beides mit mindestens 4,5 : 1 zu Warms Seitenleiste. Warm liest sie an den Zeilen mit `data-path` im Dateiexplorer (`.nav-folder-title`, oberster `.tree-item.nav-folder` über `:has`) und in Notebook Navigator (`.nn-navitem.nn-folder`, `data-level` 1 = oberster Ordner). Ohne Compass gilt eine Farbe je Anfangszeichen. Ordner mit gleichem Anfangszeichen teilen sich die Farbe. Unterordner erben die Farbe (Name, Symbol, Pfeil), Dateien bleiben in normaler Schrift. Stile per Style Settings: Fläche (Standard), Rahmen (wie „Border“ in Blue Topaz: Kasten um Ordner und Inhalt), Balken, Aus.
- Eigene Farben pro Ordner: `notes.folderColors["40 Quotes"] = { light, dark }` geht vor dem Farbthema. Die dunkle Fläche wird aus der hellen abgeleitet (`darkFrom`: gleicher Farbton in OKLab, L 0,36, Sättigung höchstens 0,08, wie die Compass-Farben) und lässt sich danach ändern. Notizkopf und Footer behalten die Klasse ihres Grundthemas; `ownHeaderVars` überschreibt dessen Variablen am Element selbst, die Schrift wählt `inkOn` nach Kontrast. Nur gültige Hex-Werte gelangen ins CSS.
- Callouts: Obsidian liefert `--callout-color` seit 1.1x als Hex-Wert, darum `color-mix` statt `rgba(var(…))`. „merke“ gestaltet Compass, „focus“ Warm.
- Akzent: Warm setzt keine eigene Akzentfarbe. Knöpfe, Häkchen, Schalter und Zitatlinie folgen Obsidians Akzentfarbe (Einstellungen → Darstellung); `--warm-accent-soft` ist nur eine zarte Fläche davon für Schlagwörter und die aktive Datei. Links haben ihr eigenes Blau (`warm-link`, #005a96 / #8ec5f0).
- Startseite öffnen (07-startseite-oeffnen.js, ersetzt das Plugin Homepage): beim Start (`homeOpen`), Notiz `homeNote` (leer = Home), Ansicht `homeView` (preview/source/default), Tabs `homeTabs` (keep/replace), `homeWhenEmpty` öffnet sie statt eines leeren Tabs. Befehl `open-home`, Haus-Symbol in der Seitenleiste. Hält sich zurück, wenn Homepage läuft oder Obsidian über einen Link mit Notiz gestartet wurde (`window.OBS_ACT`). Tabs werden über `rootSplit` gesucht, weil `iterateRootLeaves` in Obsidian 1.16 nicht jeden Tab liefert.
- Fließtext: Avenir Next (auf Mac und iPhone vorhanden), sonst Systemschrift. Überschriften bleiben Charter.
- Symbole vor Ordnern und Dateien: zeichnet Compass (`notes.icons`, Klasse `.compass-icon`, ersetzt Iconize); Warm setzt nur Größe (`warm-icon-size` → `--compass-icon-size`) und Abstand. Farben prüft Compass auf mindestens 3 : 1 zur Fläche, bei obersten Ordnern zur Ordnerfarbe.

## Arbeiten

```bash
npm test
```

```bash
npm run version:minor
```

```bash
npm run deploy
```

`deploy` baut, testet und kopiert `main.js`, `styles.css` und `manifest.json` in den Vault. Danach Obsidian neu starten oder das Plugin aus- und einschalten. Bei einer neuen Version auch `versions.json` ergänzen (Version → `minAppVersion`).

## Veröffentlichen

Repo: https://github.com/GregorSchulze/obsidian-compass

1. Version erhöhen (`npm run version:minor`), `versions.json` ergänzen, `npm test`, committen und pushen.
2. GitHub-Release mit dem Tag der Version, ohne „v“, und den drei Plugin-Dateien:

```bash
npm run build && gh release create 2.10.0 dist/main.js manifest.json styles.css --title 2.10.0 --notes "…"
```

3. Beim ersten Mal: auf community.obsidian.md mit dem Obsidian-Konto anmelden, GitHub verknüpfen, unter „Set up and claim“ das Plugin hinzufügen. Die Prüfung läuft automatisch.
4. BRAT-Nutzer bekommen jedes neue Release von selbst.

Vorher Obsidians Prüfer laufen lassen (`eslint-plugin-obsidianmd`, Empfehlungs-Konfiguration). Sicherheitsregeln dürfen keine Fehler melden.

## Gestaltungsregeln

Abgeleitet aus „7 signs of bad design“ (ohneis652, Instagram). Sie gelten für alle Bausteine: Zitatkarte, Teilen-Bild, Notizkopf und -fuß, Startseite, Dialoge, Einstellungen.

1. **Ein Blickfang je Fläche.** Auf der Karte das Zitat, im Notizkopf der Titel, auf der Startseite der Gruß, im Teilen-Dialog das Bild. Alles andere ist kleiner und tritt zurück: Quelle, Übersetzung, Zitat des Tages, Bereich, Status, Autor, Spaltenüberschriften im Fuß, Signatur und Striche sind durchscheinend (`--qc-meta`, `--nh-meta`). `metaAlpha` rechnet je Farbe so durchscheinend wie möglich (bis 0,6), aber nie unter 4,5 : 1 Kontrast; im Teilen-Bild auch für eigene Textfarben.
2. **Ein Akzent, eine Hauptaktion.** Je Dialog ist genau eine Schaltfläche gefüllt (`mod-cta`): im Teilen-Dialog Teilen, wo es geht, sonst Speichern. Auf der Startseite der Knopf zum Festhalten (Capture). Im Pairing setzt nur die zweite Schrift Akzente, keine zusätzliche Farbe.
3. **Zusammengehöriges nah beieinander.** Kleine Abstände innerhalb einer Gruppe (Quelle und Zitat, Titel und Kernaussage, Bezeichnung und Wert im Fuß), große zwischen Gruppen. Im Teilen-Dialog eigene Gruppen für Schrift, Stärke, Größe, Ausrichtung, Striche.
4. **Höchstens zwei Schriftstärken je Fläche.** Regular oder Bold für den Blickfang, Regular für die Details. Fürs Zitat gibt es nur noch Regular und Bold (`isBold`, gespeichert als 400 oder 700; Avenir Next: Medium oder Bold).
5. **Langer Text linksbündig.** Zentrieren nur für kurze Zeilen; die Einstellung sagt das dazu. Rechtsbündig ist ein bewusster Akzent für kurze Zitate.
6. **Gleiche Abstände ober- und unterhalb.** Der Titel im Notizkopf hat oben und unten gleich viel sichtbare Luft; Striche über und unter dem Zitat ebenso (im Teilen-Bild an der sichtbaren Schrift gemessen).
7. **Ausgewogener Flattersatz.** Kein einzelnes Wort allein in der letzten Zeile: `text-wrap: pretty` für Zitat, Übersetzung und Kernaussage, `text-wrap: balance` für Titel. Im Teilen-Bild rückt das letzte Wort der vorletzten Zeile herunter, wenn sonst eins allein stünde.

## Grundsätze

- Das Plugin gestaltet nur seine eigenen Bausteine. Überschriften, Fließtext und Links gehören zu Theme und Style Settings.
- Alles wird als Text gesetzt, nie als HTML. Links nur mit http oder https. Keine Netzwerkzugriffe.
- Keine Stile direkt im Code setzen: feste Werte als CSS-Klasse, berechnete Werte mit `setCssProps`.
- Fenster: Stile und Ereignisse gelten auch in abgetrennten Fenstern (`onEachWindow`, `activeDocument`).
- Erster Start: im (fast) leeren Vault die Einsteiger-Einrichtung, sonst einmal die Auswahl „In meinen Vault einbauen“ oder „Neu anfangen“ (`autoSetupMode`). Der Befehl „Einrichtung starten“ entscheidet genauso (`openCompassSetup`).
- Einbauen: `scanVault` liest nur, `addPlan` rechnet, `runAdd` legt an. Vorhandene Vorlagen gleichen Namens, Templater-Regeln, Modus und Startseite bleiben. Ordnernamen stehen in Listen-Filtern in YAML-Anführungszeichen, damit „#“ oder „:“ nichts abschneiden.
- Die Einrichtung legt nur Fehlendes an und überschreibt nie. Plugins installiert sie nicht selbst, sie öffnet nur deren offizielle Seite in Obsidian. Bei Templater ergänzt sie nur Ordner ohne Vorlage und ändert keinen gewählten Modus.
- Vorlage in neue Notizen (`src/07-neue-notizen.js`): `newNoteDecision` entscheidet nach Templaters `folder_templates` (eigener Ordner vor Oberordner, „/“ zuletzt), `ignore_folders_on_creation` und dem Vorlagenordner; ohne Ordner gilt `notes.rootTemplate` („ask“, leer oder Pfad). `NewNoteTemplates` hört erst nach `onLayoutReady` auf „create“ und füllt nur, was leer, jünger als 15 s und auf diesem Gerät offen ist; vor dem Einfügen wird nochmals geprüft. Eingefügt wird mit `templater.write_template_to_file`, ohne Templater nur Datum und Titel (`fillTemplate`). Ist Templaters eigener Schalter auf dem Gerät an (seit 2.2x in `loadLocalStorage("templater-local-settings")`, früher in den Einstellungen), lässt Compass ihm die Ordner und fragt nur noch ohne Ordner. Sicherheit: Inhalte neuer Dateien werden nie ausgeführt, Code läuft nur aus den eigenen Vorlagen.
- Grundsätzlich Englisch: Oberfläche (`settings.lang`) und Eigenschaften (`settings.noteLang`) stehen standardmäßig auf `en`. Beide lassen sich getrennt umstellen.
- Ältere Installationen: `LEGACY_DEFAULTS` in `src/07-einrichtung.js` hält die früheren Standards fest (deutsche Eigenschaften, Medienordner, Zitat-Vorlage, Teilen-Ordner). Wer Compass schon vor 2.6.0 hatte, bekommt die Einrichtung nie von selbst.
- Eigenschaften gibt es deutsch und englisch (`kernaussage` / `summary` …). Compass liest beide, `PROP_EN` in `src/01-grundlagen.js` ordnet sie zu. Neue Namen richten sich nach `noteLang`, nicht nach der Oberfläche.
- Die Oberfläche gibt es englisch und deutsch, umschaltbar in den Einstellungen unter „Language / Sprache“ (`settings.lang`). Jede Datei hat ein Textobjekt `{ de, en }` (`…_TEXT`, die Anleitung in `HOWTO`). `test/texte.test.mjs` prüft, dass jede Text-ID in beiden Sprachen existiert.
- Farbe einer Notiz: Ordner (`folderThemes`, oberste Ebene) vor Vorlage (`templateThemes`) vor `color:` im Block vor Standard-Thema. Zitatkarten: Kategorie (`categoryThemes`) vor Zitat-Thema (`quoteTheme`); Ordnerfarben gelten für sie nicht.
- Neues Standard-Thema: `themeOverrides` sammelt Ordner, Vorlagen bzw. Kategorien mit eigener Farbe, der Dialog `ThemeChangeModal` lässt sie abhaken, `applyThemeChange` entfernt die abgehakten. Abbrechen ändert nichts.
- Teilen-Bild: `cutout` lässt Hintergrund und Effekte weg (PNG mit Transparenz), `trim` schneidet eng um den Text zu (`inkBounds`, Text direkt unter der Quelle, Signatur direkt darunter). `textColor` nur als `#rrggbb` (`safeHex`). Im Dialog ist die Wahl „“ (Auto), `#rrggbb` oder ein Farbthema (`inkChoice`); `inkHex` nimmt hell die dunkle und dunkel die helle Variante des Themas. Feste Paare mit eigener Farbe je Modus stehen in `INK_PAIRS` (Rost & Gold). Teal, Mint und Rosé bietet der Teilen-Dialog nicht an (`SHARE_HIDDEN`, weder Hintergrund noch Text); als Themen für Notizköpfe und Ordner bleiben sie. Layout: `.qc-share-bar` ist eine Spalte mit `flex-wrap: nowrap`; mit `wrap` richtet sich die Breite nach dem breitesten Inhalt (Farbraster) statt nach dem Bildschirm, und auf dem iPhone muss man seitlich scrollen. Die Vorschau behält mindestens 22vh, die Einstellungen darunter scrollen. Farbpunkte mit Namen: `.qc-share-palette`. Das eigene Farbfeld hört auf `input` und `change`, weil manche Geräte die Farbe erst beim Schließen melden. Die Wahl gilt bis zum Neustart (`shareLook`). Vorschau mit Schachbrett, dunkel bei heller Schrift.
- Designs: `classic` (Schrift aus den Einstellungen), `avenir` (alles in Avenir Next), `pairing` (Avenir Next trägt das Zitat, die klassische Schrift setzt Akzente: Anführungszeichen, Quelle kursiv, Übersetzung, `*markierte*` Wörter). `cardLook`/`cardClass` hängen `is-layout-…`, `is-align-center/right`, `is-bold`, `has-rule-above/below` an die Karte; der Teilen-Dialog übergibt `layout`, `bold`, `rule` je Bild, das Zitat `align`/`ausrichtung`, sonst gelten die Einstellungen (`quoteLayout`, `quoteWeight`, `quoteRule`, `quoteAlign`). Avenir Next kommt über `@font-face … local()` als „Compass Avenir“, weil Obsidian über den Familiennamen nur den normalen Schnitt findet. `shareStyle` liest Schriften, Akzent, Übersetzung und `--qc-source-scale` aus einer unsichtbaren Karte, darum braucht das Teilen-Bild keine eigene Designlogik.
- Akzente: `*Wort*` oder `**Wort**` (`quoteRuns`, ohne Leerzeichen innen am Rand, nie über Zeilen). Die Karte zeigt sie als `em.quote-card-accent` mit `data-mark` (Zahl der Sternchen), damit `rawOffset` die Schreibmarke beim Bearbeiten richtig umrechnet. Dateinamen und Alternativtext ohne Sternchen (`quotePlain`). Im Teilen-Bild besteht eine Zeile dann aus Läufen in verschiedenen Schriften (`runs` mit `dx`).
- Striche: immer zwei `div.quote-card-rule` in der Karte, sichtbar über die Klasse; so reicht beim Rotator ein neuer Klassenname. Im Teilen-Bild eigene Zeilen (`rule: true`) in der Breite der Textspalte, Abstand darüber und darunter `0,6 ×` Schriftgröße, oben an der sichtbaren Oberkante des Anführungszeichens gemessen.
- Absätze: eine Leerzeile trennt sie (`quoteParas`). Die Karte zeigt sie als `.quote-card-para` mit 0,7em Abstand, das Teilen-Bild ebenso (0,7 der Schriftgröße). Beim Bearbeiten wird der reine Text eingesetzt und die Schreibmarke umgerechnet (`rawOffset`); gelesen wird `innerText`, weil Safari Umbrüche teils als `<br>`/`<div>` anlegt.
- Lange Zitate: `quoteFit` verkleinert die Schrift ab etwa 160 Zeichen oder 6 Zeilen (Leerzeile zählt halb), sanft bis höchstens 68 %; die Karte wächst in der Höhe mit. `fitQuote` setzt `--qc-quote-fit` am Zitattext und die Klassen `is-long`/`is-verse` an der Karte, auch live beim Tippen. Gedichte (`quoteCols`: ab 3 Zeilen, keine über 60 Zeichen) nutzen eine Container-Abfrage: Schrift höchstens `100cqi / (längste Zeile × 0,5)`, nie kleiner als 1em und nie größer als sonst. Auf dem iPhone (`body.is-phone`) haben lange Zitate weniger Innenabstand an den Seiten. Das Teilen-Bild misst mit einer kurzen Probekarte und passt lange Texte selbst ein.
- Startseite, „Zuletzt bearbeitet“: ohne `99 System/` und ohne die Ordner aus `hide:` (deutsch `ausblenden:`, mit Semikolon getrennt; `hideList`, `hiddenPath`). Ein Eintrag passt auf den Pfad ab dem Vault oder auf einen Ordner irgendwo darin, nie auf halbe Namen. Persönliche Ordner gehören in den Block der eigenen Startseite, nicht in den Code.
- Zitat in der Karte bearbeiten: Angezeigt wird mit `white-space: pre-line`, beim Bearbeiten (`[contenteditable]:focus`) mit `pre-wrap`. Sonst klappt ein Leerzeichen am Zeilenende zusammen, der Browser setzt den nächsten Buchstaben davor, und alle Leerzeichen am Zeilenende gehen verloren.
- Zitattext: eigene Zeilenumbrüche bleiben (`cleanQuote`, YAML `|-`). ⌘/Strg + Enter und Escape laufen über einen eigenen `Scope`, weil Obsidian sie sonst als Tastenkürzel abfängt.
- Einstellungen können in einem eigenen Fenster stehen (neuere Obsidian-Versionen): `display()` meldet dieses Dokument bei `plugin.docs` an, damit die Theme-Farben dort gelten; `hide()` meldet es wieder ab.
- Schlüsselwörter in Codeblöcken und Bild-Links sind englisch (`folder`, `tile`, `today`, `right` …). Die deutschen aus älteren Notizen gelten weiter: `KEYWORDS_DE` und `blockOptions` in `src/01-grundlagen.js`, `MEDIA_LAYOUT_DE` in `src/07-medien.js`, `THEME_EN` für Farbnamen.
