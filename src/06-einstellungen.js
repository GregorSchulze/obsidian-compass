// Texte des Einstellungsreiters
const SETTINGS_TEXT = {
  de: {
    language: "Sprache / Language",
    languageDesc: "Für Einstellungen, Dialoge, Menüs und Hinweise. Befehlsnamen wechseln nach einem Neustart von Obsidian.",
    cursorGuard: "Karten beim Öffnen zeigen", cursorGuardDesc: "Obsidian setzt den Cursor beim Öffnen oft in den ersten Block und zeigt dann Code statt der Karte. Compass rückt ihn in die Zeile darunter. Zum Bearbeiten einfach in den Block klicken.",
    foldProperties: "Eigenschaften eingeklappt öffnen", foldPropertiesDesc: "Klappt die Eigenschaften beim Öffnen jeder Notiz ein. Ein Klick auf „Eigenschaften“ zeigt sie.",
    folders: "Farbe pro Ordner", foldersDesc: "Das Design bleibt gleich, jeder Ordner bekommt seine Farbe. Sie gilt für Köpfe und Footer aller Notizen darin, auch in Unterordnern, und geht vor Vorlage und Standard-Thema. Zitatkarten folgen dem Thema im Reiter Zitate. Mit „Eigene Farbe“ wählst du die Fläche frei; die dunkle wird passend vorgeschlagen, die Schrift bleibt lesbar. Themes wie Warm färben damit auch die Seitenleiste.",
    folderNone: "Keine eigene Farbe", folderOwn: "Eigene Farbe", ownLight: "Fläche hell", ownDark: "Fläche dunkel", allFolders: "Alle Ordnerfarben aufheben", allFoldersDesc: "Danach gelten wieder Vorlage und Standard-Thema.",
    noteLang: "Eigenschaften in Notizen", noteLangDesc: "Namen, die Compass für neue Eigenschaften verwendet, z. B. summary oder kernaussage. Vorhandene behalten ihren Namen, Compass liest beide.",
    tabsAria: "Einstellungen für", tabs: { quotes: "Quotes", notes: "Notizen", howto: "How To" },
    setup: "Einrichtung / Setup", setupDesc: "Legt Ordner, Vorlagen, Listen, Startseite und 100 Startzitate an, auf Deutsch oder Englisch. Vorhandenes wird nie überschrieben.",
    setupBtn: "Einrichtung starten",
    howtoIntro: "Alle Bausteine fügst du als Codeblock in eine Notiz ein. Kopieren, in die Notiz einfügen, fertig. Live-Beispiele findest du in der Notiz „How To – Compass“.",
    examples: "Beispiele ansehen", examplesDesc: "Öffnet die How-To-Notiz mit allen Bausteinen in Aktion.", examplesBtn: "How-To-Notiz öffnen",
    copy: "Kopieren", copied: "Kopiert ✓", copyManual: "Bitte von Hand markieren",
    fontDesc: "Schriftname, wie er auf dem Gerät installiert ist. Mehrere mit Komma trennen, die erste vorhandene wird genutzt.",
    light: "Hell", dark: "Dunkel", num: (r) => r.toFixed(1).replace(".", ","),
    contrast: (r) => "Kontrast " + r + " : 1 – ", good7: "sehr gut lesbar.", good45: "gut lesbar.", weak: "zu schwach, Farben anpassen.",
    custom: "Eigene Farben", colorTheme: "Farbthema", defaultTheme: "Standard-Thema", mode: "Modus",
    quoteExceptions: (list) => " Ausnahmen, weil ihre Kategorie ein eigenes Thema hat: " + list + ". Diese änderst du unten bei „Kategorien“.",
    quoteThemeDesc: "Gilt für alle Zitatkarten in jedem Ordner, auch für bestehende und rotierende. Haben Kategorien eine eigene Farbe, wählst du beim Wechsel aus, welche mitgehen. Die Themen sind dieselben wie bei den Notizen, ihre Farben stellst du dort ein.",
    quoteModeDesc: "Automatisch folgt dem hellen oder dunklen Design von Obsidian. Steht Obsidian auf „An System anpassen“, wechselt die Karte mit deinen Systemeinstellungen.",
    categories: "Kategorien", quotesFolder: "Zitate-Ordner", quotesFolderDesc: "Jeder Unterordner ist eine Kategorie und kann ein eigenes Farbthema bekommen.",
    standard: (name) => "Standard (" + name + ")", allCategories: "Alle Kategorien auf Standard-Thema",
    allCategoriesDesc: "Hebt alle Zuordnungen auf. Danach haben alle Zitatkarten das Standard-Thema.", clear: "Zuordnungen aufheben",
    customDesc: "Gelten für Zitatkarten mit dem Thema „Eigene Farben“.",
    bgLight: "Hintergrund hell", textLight: "Text hell", bgDark: "Hintergrund dunkel", textDark: "Text dunkel",
    gradientDesc: "Farbverlauf über der Kartenfarbe, auf Zitatkarten und geteilten Bildern. Auf dunklen Karten wird er zurückgenommen. Beim Teilen lässt er sich je Bild anpassen.",
    gradientTypeDesc: "Sanft: Ton in Ton. Licht: warmer Lichteinfall aus der Ecke. Pastell: weicher Farbverlauf. Vignette: dunkle Ränder.",
    dustDesc: "Feine Kratzer, Fasern und Staubkörner wie auf altem Film. Jede Karte zeigt eine andere Stelle. Beim Teilen lässt es sich je Bild anpassen.",
    grain: "Körnung (Grain)", grainDesc: "Filmkorn auf Zitatkarten und geteilten Bildern. Beim Teilen lässt es sich je Bild anpassen.",
    grainOnDesc: "Ein- oder ausschalten.", grainAmountDesc: "Von 0 bis 10.",
    grainTypeDesc: "Nachgebildet nach echtem Film: Silberkörner in mehreren Schichten, von fein (ISO 100) bis körnig (Schwarzweiß, ISO 3200).",
    layout: "Design", layoutDesc: "Klassisch: die Schrift von unten. Avenir Next: alles in Avenir Next. Pairing: Avenir Next trägt das Zitat, die klassische Schrift setzt Akzente – Anführungszeichen, Quelle, Übersetzung und Wörter in *Sternchen*. Avenir Next ist auf Mac und iPhone vorinstalliert. Beim Teilen lässt es sich je Bild ändern.",
    layoutClassic: (f) => "Klassisch (" + f + ")", layoutPairing: (f) => "Pairing (Avenir Next + " + f + ")",
    fontFixed: "Im Design Avenir Next fest: Avenir Next.", fontPairing: "Im Pairing die Schrift der Akzente: Anführungszeichen, Quelle, Übersetzung und Wörter in *Sternchen*.",
    sourceFixed: "Legt das Design fest: Avenir Next oder, im Pairing, die Schrift des Zitats kursiv.",
    weightDesc: "Normal oder fett, in jedem Design. Quelle und Übersetzung bleiben normal.", regular: "Normal", bold: "Fett",
    rule: "Striche", ruleDesc: "Ein feiner Strich über und/oder unter dem Zitat, zwischen Zitat, Quelle und Übersetzung.",
    ruleNone: "Keine", ruleAbove: "Oben", ruleBelow: "Unten", ruleBoth: "Oben und unten",
    align: "Ausrichtung", alignDesc: "Für alle Zitate. Zentriert passt zu kurzen Zitaten, längere lesen sich linksbündig leichter. Ein einzelnes Zitat richtest du mit der Eigenschaft „align“ (left, center oder right) anders aus.",
    alignLeft: "Linksbündig", alignCenter: "Zentriert", alignRight: "Rechtsbündig",
    card: "Karte", corners: "Ecken", cornersDesc: "Rundung der Ecken in Pixeln.", quote: "Zitat", font: "Schriftart", size: "Schriftgröße",
    sizeDesc: "Relativ zur normalen Textgröße.", weight: "Schriftdicke", lineHeight: "Zeilenabstand", markSize: "Größe des Anführungszeichens",
    markSizeDesc: "Relativ zur Schriftgröße des Zitats.", sourceLine: "Quellenzeile", uppercase: "Großbuchstaben",
    share: "Teilen", shareDesc: "Der Knopf ⇪ in jeder Zitatkarte macht aus dem Zitat ein Bild für Instagram, in Farbe und Schrift der Karte.",
    shareFormat: "Standard-Format", signature: "Signatur",
    signatureDesc: "Steht klein unten im Bild, z. B. deine Webseite oder dein Instagram-Name. Leer lassen für keine Signatur.", signaturePh: "@deinname",
    shareFolder: "Ordner für gespeicherte Bilder",
    shareFolderDesc: "„Speichern“ legt das Bild hier ab. Auf dem iPhone findest du es in der Dateien-App unter Obsidian und kannst es von dort teilen.",
    resetQuotes: "Quotes auf Standard zurücksetzen", reset: "Zurücksetzen",
    sample: { area: "Write · Gedanken", status: "Entwurf", title: "Designsysteme als Sprache", meta: "8. Nov. 2026 · Teilen ✓" },
    contrastAll: (list) => "Kontrast hell / dunkel – " + list + ". Unter 4,5 : 1 (⚠) ist die Schrift schwer lesbar.",
    noteExceptions: (list) => " Ausnahmen, weil ihre Vorlage ein eigenes Thema hat: " + list + ". Diese änderst du unten bei „Vorlagen“.",
    noteThemeDesc: "Gilt für alle Köpfe in deinen Notizen, auch für bestehende. Haben Ordner oder Vorlagen eine eigene Farbe, wählst du beim Wechsel aus, welche mitgehen.",
    themeChange: (name) => "Neues Thema: " + name, themeChangeDesc: "Diese haben eine eigene Farbe. Angehakte bekommen das neue Thema, die anderen behalten ihre Farbe.",
    themeGroups: { folders: "Ordner", templates: "Vorlagen", categories: "Kategorien" }, now: (name) => "Jetzt: " + name,
    pickAll: "Alle", pickNone: "Keine", apply: "Übernehmen", cancel: "Abbrechen",
    noteModeDesc: "Automatisch folgt dem hellen oder dunklen Design von Obsidian. Steht Obsidian auf „An System anpassen“, wechselt der Kopf mit deinen Systemeinstellungen.",
    templates: "Vorlagen", templateFolder: "Vorlagen-Ordner", templateFolderDesc: "Hier liegen deine Vorlagen. Jede Vorlage kann ein eigenes Farbthema bekommen.",
    templatesInfo: "Eine Änderung wirkt sofort auf alle Notizen dieser Vorlage, auch auf bestehende. Die Notiz erkennt ihre Vorlage an der Eigenschaft „vorlage“, z. B. vorlage: Write.",
    allTemplates: "Alle Vorlagen auf Standard-Thema", allTemplatesDesc: "Hebt alle Zuordnungen auf. Danach haben alle Köpfe das Standard-Thema.",
    newNotes: "Neue Notizen", newNotesOn: "Vorlage einfügen",
    newNotesOnDesc: "Legst du eine Notiz in einem Ordner an, kommt die Vorlage des Ordners hinein. Unterordner ohne eigene Regel nehmen die des Oberordners. Compass füllt nur leere Notizen, die du gerade angelegt hast.",
    rootTemplate: "Notiz ohne Ordner", rootTemplateDesc: "Für Notizen in der obersten Ebene deines Vaults.", rootAsk: "Vorlage auswählen", rootEmpty: "Leer lassen",
    rulesTitle: (n) => n + (n === 1 ? " Ordnerregel" : " Ordnerregeln") + " aus Templater", rulesNone: "keine Vorlage", openTemplater: "Ordnerregeln bearbeiten",
    rulesDesc: "Welche Vorlage in welchen Ordner gehört, stellst du in Templater unter „Folder templates“ ein. Ordner unter „Excluded folders“ bekommen keine.",
    noTemplater: "Ordnerregeln und Platzhalter wie das Datum kommen aus dem Plugin Templater. Ohne Templater fragt Compass nur bei Notizen ohne Ordner und setzt Datum und Titel selbst ein.",
    templaterOn: "Auf diesem Gerät fügt Templater die Ordnervorlagen selbst ein („Trigger Templater on new file creation“). Schalte das in Templater aus, dann übernimmt Compass. Das ist sicherer: Mit diesem Schalter führt Templater Befehle in jeder neuen Datei aus, auch in Web-Clips.",
    themeColors: "Farben der Themen", previewIn: "Vorschau zeigen in", lightOf: (name) => name + " hell", darkOf: (name) => name + " dunkel",
    header: "Kopf", titleFont: "Schriftart Titel", titleSize: "Schriftgröße Titel", titleWeight: "Schriftdicke Titel",
    leadSize: "Schriftgröße Kernaussage", leadItalic: "Kernaussage kursiv", labelFont: "Schriftart Beschriftungen",
    labelSize: "Schriftgröße Beschriftungen", labelSizeDesc: "Bereich, Status, Datum, Bezug und Quellen.", labelUpper: "Beschriftungen in Großbuchstaben",
    elements: "Elemente", progress: "Fortschritt im Kopf", progressDesc: "Zählt die Checkboxen der Notiz, z. B. „Aufgaben 2 / 5“ mit Balken.",
    readTime: "Lesezeit im Kopf", readTimeDesc: "Ab 30 Wörtern, z. B. „4 Min. Lesezeit · 820 Wörter“.",
    toc: "Inhaltsverzeichnis", tocDesc: "Unter dem Kopf, automatisch aus den Überschriften, mit Unterebenen.",
    tocMin: "Inhaltsverzeichnis ab", tocMinDesc: "Mindestzahl an Überschriften, damit es erscheint.",
    tocDepth: "Inhaltsverzeichnis Tiefe", tocDepthDesc: "2 = nur ##, 3 = mit ###, 4 = mit ####.",
    footer: "Footer", footerDesc: "Am Ende von Notizen mit footer-Block: Verweise, Verwandtes, Schlagworte, Daten.",
    nav: "Vor/Zurück im Footer", navDesc: "Links zur vorherigen und nächsten Notiz im selben Ordner.",
    media: "Bilder und Videos",
    mediaInfo: "Größe ändert Obsidian selbst: an der Ecke eines Bildes ziehen. Zum Anordnen mit der Maus über ein Bild oder Video fahren bzw. es antippen: links, mittig, rechts, nebeneinander, eine Zeile nach oben oder unten.",
    mediaLimit: "Ohne eigene Größe begrenzen", mediaLimitDesc: "Bilder und Videos ohne Größenangabe werden nicht mehr bildschirmbreit eingefügt.",
    mediaMax: "Größte Breite", mediaMaxDesc: "In Pixeln, für Bilder und Videos ohne eigene Größe.",
    resetNotes: "Notizen auf Standard zurücksetzen", resetNotesDesc: "Farben, Schriften und Zuordnungen der Vorlagen.",
  },
  en: {
    language: "Language / Sprache",
    languageDesc: "For settings, dialogs, menus and notices. Command names change after restarting Obsidian.",
    cursorGuard: "Show cards when opening", cursorGuardDesc: "Obsidian often places the cursor in the first block when a note opens, which shows code instead of the card. Compass moves it to the line below. To edit, just click into the block.",
    foldProperties: "Open notes with properties folded", foldPropertiesDesc: "Folds the properties whenever you open a note. Click “Properties” to show them.",
    folders: "Colour per folder", foldersDesc: "The design stays the same, each folder gets its own colour. It applies to the headers and footers of all notes inside, including subfolders, and comes before template and default theme. Quote cards follow the theme in the Quotes tab. With “Own colour” you pick the surface freely; a matching dark one is suggested and the text stays readable. Themes like Warm use it for the sidebar too.",
    folderNone: "No colour of its own", folderOwn: "Own colour", ownLight: "Light surface", ownDark: "Dark surface", allFolders: "Remove all folder colours", allFoldersDesc: "Template and default theme apply again afterwards.",
    noteLang: "Properties in notes", noteLangDesc: "Names Compass uses for new properties, e.g. summary or kernaussage. Existing ones keep their names; Compass reads both.",
    tabsAria: "Settings for", tabs: { quotes: "Quotes", notes: "Notes", howto: "How To" },
    setup: "Setup", setupDesc: "Creates folders, templates, lists, a home page and 100 starter quotes, in English or German. Nothing that already exists is ever overwritten.",
    setupBtn: "Start setup",
    howtoIntro: "You add every building block to a note as a code block. Copy, paste into the note, done. You’ll find live examples in the note “How To – Compass”.",
    examples: "See examples", examplesDesc: "Opens the How To note with every building block in action.", examplesBtn: "Open How To note",
    copy: "Copy", copied: "Copied ✓", copyManual: "Please select it by hand",
    fontDesc: "Font name as installed on the device. Separate several with commas; the first one available is used.",
    light: "Light", dark: "Dark", num: (r) => r.toFixed(1),
    contrast: (r) => "Contrast " + r + " : 1 – ", good7: "very easy to read.", good45: "easy to read.", weak: "too weak, adjust the colours.",
    custom: "Custom colours", colorTheme: "Colour theme", defaultTheme: "Default theme", mode: "Mode",
    quoteExceptions: (list) => " Exceptions, because their category has its own theme: " + list + ". Change these below under “Categories”.",
    quoteThemeDesc: "Applies to all quote cards in every folder, including existing and rotating ones. If categories have a colour of their own, you choose which ones follow when you switch. The themes are the same as for notes; you set their colours there.",
    quoteModeDesc: "Automatic follows Obsidian’s light or dark theme. If Obsidian is set to “Adapt to system”, the card switches with your system settings.",
    categories: "Categories", quotesFolder: "Quotes folder", quotesFolderDesc: "Every subfolder is a category and can get its own colour theme.",
    standard: (name) => "Default (" + name + ")", allCategories: "All categories to the default theme",
    allCategoriesDesc: "Removes all assignments. Afterwards every quote card has the default theme.", clear: "Remove assignments",
    customDesc: "Apply to quote cards with the theme “Custom colours”.",
    bgLight: "Background light", textLight: "Text light", bgDark: "Background dark", textDark: "Text dark",
    gradientDesc: "A colour gradient over the card colour, on quote cards and shared images. On dark cards it is toned down. When sharing, you can adjust it per image.",
    gradientTypeDesc: "Soft: tone on tone. Light: warm light leaking in from a corner. Pastel: gentle colour blend. Vignette: dark edges.",
    dustDesc: "Fine scratches, fibres and dust specks like on old film. Each card shows a different spot. When sharing, you can adjust it per image.",
    grain: "Grain", grainDesc: "Film grain on quote cards and shared images. When sharing, you can adjust it per image.",
    grainOnDesc: "Turn it on or off.", grainAmountDesc: "From 0 to 10.",
    grainTypeDesc: "Modelled on real film: silver grains in several layers, from fine (ISO 100) to grainy (black and white, ISO 3200).",
    layout: "Design", layoutDesc: "Classic: the font below. Avenir Next: everything in Avenir Next. Pairing: Avenir Next carries the quote and the classic font sets accents – the quotation mark, source, translation and words in *asterisks*. Avenir Next comes with every Mac and iPhone. When sharing, you can change it per image.",
    layoutClassic: (f) => "Classic (" + f + ")", layoutPairing: (f) => "Pairing (Avenir Next + " + f + ")",
    fontFixed: "Fixed in the Avenir Next design: Avenir Next.", fontPairing: "In the Pairing design, the font of the accents: quotation mark, source, translation and words in *asterisks*.",
    sourceFixed: "Set by the design: Avenir Next or, in Pairing, the quote font in italics.",
    weightDesc: "Regular or bold, in every design. Source and translation stay regular.", regular: "Regular", bold: "Bold",
    rule: "Lines", ruleDesc: "A fine line above and/or below the quote, between quote, source and translation.",
    ruleNone: "None", ruleAbove: "Above", ruleBelow: "Below", ruleBoth: "Above and below",
    align: "Alignment", alignDesc: "For all quotes. Centred suits short quotes; longer ones read more easily left-aligned. To align a single quote differently, give it the property “align” (left, center or right).",
    alignLeft: "Left", alignCenter: "Centred", alignRight: "Right",
    card: "Card", corners: "Corners", cornersDesc: "Corner radius in pixels.", quote: "Quote", font: "Font", size: "Font size",
    sizeDesc: "Relative to the normal text size.", weight: "Font weight", lineHeight: "Line height", markSize: "Size of the quotation mark",
    markSizeDesc: "Relative to the quote’s font size.", sourceLine: "Source line", uppercase: "Capital letters",
    share: "Sharing", shareDesc: "The ⇪ button on every quote card turns the quote into an image for Instagram, in the card’s colours and fonts.",
    shareFormat: "Default format", signature: "Signature",
    signatureDesc: "Appears small at the bottom of the image, e.g. your website or Instagram name. Leave empty for no signature.", signaturePh: "@yourname",
    shareFolder: "Folder for saved images",
    shareFolderDesc: "“Save” puts the image here. On the iPhone you’ll find it in the Files app under Obsidian and can share it from there.",
    resetQuotes: "Reset quotes to defaults", reset: "Reset",
    sample: { area: "Write · Thoughts", status: "Draft", title: "Design systems as a language", meta: "8 Nov 2026 · Share ✓" },
    contrastAll: (list) => "Contrast light / dark – " + list + ". Below 4.5 : 1 (⚠) the text is hard to read.",
    noteExceptions: (list) => " Exceptions, because their template has its own theme: " + list + ". Change these below under “Templates”.",
    noteThemeDesc: "Applies to all headers in your notes, including existing ones. If folders or templates have a colour of their own, you choose which ones follow when you switch.",
    themeChange: (name) => "New theme: " + name, themeChangeDesc: "These have a colour of their own. Ticked ones take the new theme, the others keep their colour.",
    themeGroups: { folders: "Folders", templates: "Templates", categories: "Categories" }, now: (name) => "Now: " + name,
    pickAll: "All", pickNone: "None", apply: "Apply", cancel: "Cancel",
    noteModeDesc: "Automatic follows Obsidian’s light or dark theme. If Obsidian is set to “Adapt to system”, the header switches with your system settings.",
    templates: "Templates", templateFolder: "Templates folder", templateFolderDesc: "Your templates live here. Every template can get its own colour theme.",
    templatesInfo: "A change applies at once to all notes from this template, including existing ones. A note knows its template from the property “template”, e.g. template: Write.",
    allTemplates: "All templates to the default theme", allTemplatesDesc: "Removes all assignments. Afterwards every header has the default theme.",
    newNotes: "New notes", newNotesOn: "Insert template",
    newNotesOnDesc: "When you create a note in a folder, it gets the folder’s template. Subfolders without their own rule use the parent’s. Compass only fills empty notes you just created.",
    rootTemplate: "Note outside folders", rootTemplateDesc: "For notes at the top level of your vault.", rootAsk: "Choose a template", rootEmpty: "Leave empty",
    rulesTitle: (n) => n + (n === 1 ? " folder rule" : " folder rules") + " from Templater", rulesNone: "no template", openTemplater: "Edit folder rules",
    rulesDesc: "Which template belongs to which folder is set in Templater under “Folder templates”. Folders under “Excluded folders” get none.",
    noTemplater: "Folder rules and placeholders such as the date come from the Templater plugin. Without Templater, Compass only asks for notes outside folders and fills in date and title itself.",
    templaterOn: "On this device Templater inserts folder templates itself (“Trigger Templater on new file creation”). Turn that off in Templater and Compass takes over. That is safer: with this switch Templater runs commands in every new file, web clips included.",
    themeColors: "Theme colours", previewIn: "Show preview in", lightOf: (name) => name + " light", darkOf: (name) => name + " dark",
    header: "Header", titleFont: "Title font", titleSize: "Title font size", titleWeight: "Title font weight",
    leadSize: "Summary font size", leadItalic: "Summary in italics", labelFont: "Label font",
    labelSize: "Label font size", labelSizeDesc: "Area, status, date, about and sources.", labelUpper: "Labels in capital letters",
    elements: "Elements", progress: "Progress in the header", progressDesc: "Counts the note’s checkboxes, e.g. “Tasks 2 / 5” with a bar.",
    readTime: "Reading time in the header", readTimeDesc: "From 30 words, e.g. “4 min read · 820 words”.",
    toc: "Table of contents", tocDesc: "Below the header, built automatically from the headings, with sub-levels.",
    tocMin: "Table of contents from", tocMinDesc: "Minimum number of headings for it to appear.",
    tocDepth: "Table of contents depth", tocDepthDesc: "2 = only ##, 3 = with ###, 4 = with ####.",
    footer: "Footer", footerDesc: "At the end of notes with a footer block: backlinks, related notes, tags, dates.",
    nav: "Previous/next in the footer", navDesc: "Links to the previous and next note in the same folder.",
    media: "Images and videos",
    mediaInfo: "Obsidian handles the size itself: drag the corner of an image. To arrange, hover over an image or video with the mouse or tap it: left, centre, right, side by side, one line up or down.",
    mediaLimit: "Limit images without a size", mediaLimitDesc: "Images and videos without a size are no longer inserted at full screen width.",
    mediaMax: "Maximum width", mediaMaxDesc: "In pixels, for images and videos without a size of their own.",
    resetNotes: "Reset notes to defaults", resetNotesDesc: "Colours, fonts and template assignments.",
  },
};
const settingsText = () => SETTINGS_TEXT[uiLang()];
// Sprachen zur Auswahl, jeweils in der eigenen Sprache benannt
const LANGUAGES = { en: "English", de: "Deutsch" };

// Was beim Wechsel des Standard-Themas eine eigene Farbe hat: Ordner und Vorlagen (Notizen) bzw. Kategorien (Zitate)
function themeOverrides(settings, kind) {
  const n = settings.notes;
  const valid = (v) => Object.hasOwn(THEMES, v) || (kind === "quotes" && v === "custom");
  const groups = kind === "quotes"
    ? [["categories", settings.categoryThemes || {}]]
    : [["folders", n.folderThemes || {}], ["templates", n.templateThemes || {}]];
  return groups.map(([group, map]) => ({
    group,
    items: Object.keys(map).filter((k) => valid(map[k])).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((key) => ({ key, theme: map[key] })),
  })).filter((g) => g.items.length);
}

// Neues Standard-Thema setzen; die ausgewählten Ordner, Vorlagen oder Kategorien verlieren ihre eigene Farbe und folgen ihm
function applyThemeChange(settings, kind, theme, chosen) {
  const drop = (map, keys) => { for (const k of keys || []) delete map[k]; };
  if (kind === "quotes") {
    settings.quoteTheme = theme;
    drop(settings.categoryThemes, chosen.categories);
  } else {
    settings.notes.defaultTheme = theme;
    drop(settings.notes.folderThemes, chosen.folders);
    drop(settings.notes.folderColors || {}, chosen.folders);
    drop(settings.notes.templateThemes, chosen.templates);
  }
}

// Auswahl beim Theme-Wechsel: alles angehakt, je Gruppe „Alle“ und „Keine“
class ThemeChangeModal extends Modal {
  constructor(app, opts) {
    super(app);
    this.opts = opts;
    this.applied = false;
  }

  onOpen() {
    const T = settingsText();
    const { theme, nameOf, groups } = this.opts;
    this.modalEl.addClass("cmp-theme-modal");
    this.setTitle(T.themeChange(nameOf(theme)));
    this.contentEl.createEl("p", { cls: "setting-item-description", text: T.themeChangeDesc });
    const chosen = {};
    for (const g of groups) {
      const picked = new Set(g.items.map((i) => i.key));
      chosen[g.group] = picked;
      const boxes = [];
      const setAll = (on) => { for (const [cb, key] of boxes) { cb.checked = on; if (on) picked.add(key); else picked.delete(key); } };
      new Setting(this.contentEl).setName(T.themeGroups[g.group]).setHeading()
        .addButton((b) => b.setButtonText(T.pickAll).onClick(() => setAll(true)))
        .addButton((b) => b.setButtonText(T.pickNone).onClick(() => setAll(false)));
      const list = this.contentEl.createDiv({ cls: "cmp-pick cmp-theme-pick" });
      for (const item of g.items) {
        const l = list.createEl("label", { attr: { title: T.now(nameOf(item.theme)) } });
        const cb = l.createEl("input", { attr: { type: "checkbox" } });
        cb.checked = true;
        cb.addEventListener("change", () => { if (cb.checked) picked.add(item.key); else picked.delete(item.key); });
        boxes.push([cb, item.key]);
        l.createSpan({ cls: "cmp-swatch cmp-dot is-" + item.theme, attr: { "aria-hidden": "true" } });
        l.createSpan({ text: item.key });
        l.createEl("small", { text: nameOf(item.theme) });
      }
    }
    new Setting(this.contentEl)
      .addButton((b) => b.setButtonText(T.cancel).onClick(() => this.close()))
      .addButton((b) => b.setButtonText(T.apply).setCta().onClick(() => {
        this.applied = true;
        this.close();
        const out = {};
        for (const [k, v] of Object.entries(chosen)) out[k] = [...v];
        void this.opts.onApply(out);
      }));
  }

  onClose() {
    this.contentEl.empty();
    if (!this.applied) this.opts.onCancel();
  }
}

class QuoteCardSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
    this.section = "quotes";
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    // Neuere Obsidian-Versionen zeigen die Einstellungen in einem eigenen Fenster; dort fehlen sonst die Farben der Themen
    const doc = containerEl.ownerDocument;
    if (doc && !this.plugin.docs.has(doc)) {
      this.plugin.docs.add(doc);
      this.ownDoc = doc;
      this.plugin.applyStyles();
    }
    const T = settingsText();
    // Sprache der Oberfläche; nur „de“ oder „en“ wird gespeichert
    new Setting(containerEl).setName(T.language).setDesc(T.languageDesc)
      .addDropdown((d) => d.addOptions(LANGUAGES).setValue(uiLang()).onChange(async (v) => {
        this.plugin.settings.lang = v === "de" ? "de" : "en";
        await this.plugin.saveSettings();
        this.display();
      }));
    // Sprache der Eigenschaften, getrennt von der Oberfläche, damit Listen und Filter auf vorhandene Namen passen
    new Setting(containerEl).setName(T.noteLang).setDesc(T.noteLangDesc)
      .addDropdown((d) => d.addOptions({ en: "English (summary, rating …)", de: "Deutsch (kernaussage, bewertung …)" })
        .setValue(this.plugin.settings.noteLang === "de" ? "de" : "en").onChange(async (v) => {
          this.plugin.settings.noteLang = v === "de" ? "de" : "en";
          await this.plugin.saveSettings();
        }));
    new Setting(containerEl).setName(T.cursorGuard).setDesc(T.cursorGuardDesc)
      .addToggle((t) => t.setValue(this.plugin.settings.cursorGuard !== false).onChange(async (v) => {
        this.plugin.settings.cursorGuard = v;
        await this.plugin.saveSettings();
      }));
    new Setting(containerEl).setName(T.foldProperties).setDesc(T.foldPropertiesDesc)
      .addToggle((t) => t.setValue(this.plugin.settings.foldProperties === true).onChange(async (v) => {
        this.plugin.settings.foldProperties = v;
        await this.plugin.saveSettings();
      }));
    // Version, damit man auf jedem Gerät sieht, welche Fassung geladen ist (z. B. iPhone nach iCloud-Abgleich)
    containerEl.createEl("p", { cls: "setting-item-description qc-version", text: "Compass " + ((this.plugin.manifest && this.plugin.manifest.version) || "") });
    const tabs = containerEl.createDiv({ cls: "qc-settings-tabs", attr: { role: "group", "aria-label": T.tabsAria } });
    for (const key of ["quotes", "notes", "howto"]) {
      const b = tabs.createEl("button", { text: T.tabs[key], cls: "qc-settings-tab" + (this.section === key ? " is-active" : "") });
      b.setAttr("aria-pressed", String(this.section === key));
      b.addEventListener("click", () => { this.section = key; this.display(); });
    }
    if (this.section === "notes") this.displayNotes(containerEl);
    else if (this.section === "howto") this.displayHowTo(containerEl);
    else this.displayQuotes(containerEl);
  }

  // Anleitung: welche Bausteine es gibt, mit Code zum Kopieren
  displayHowTo(containerEl) {
    const T = settingsText();
    new Setting(containerEl).setName(T.setup)
      .setDesc(T.setupDesc)
      .addButton((b) => b.setButtonText(T.setupBtn).setCta().onClick(() => openCompassSetup(this.app, this.plugin)));
    containerEl.createEl("p", { cls: "setting-item-description", text: T.howtoIntro });
    new Setting(containerEl).setName(T.examples).setDesc(T.examplesDesc)
      .addButton((b) => b.setButtonText(T.examplesBtn).onClick(() => this.app.workspace.openLinkText(HOWTO_NOTE, "", false)));
    for (const item of HOWTO[uiLang()]) {
      const box = containerEl.createDiv({ cls: "qc-howto" });
      box.createEl("h3", { text: item.title });
      box.createEl("p", { cls: "setting-item-description", text: item.text });
      const pre = box.createEl("pre", { cls: "qc-howto-code" });
      pre.createEl("code", { text: item.code });
      const copy = box.createEl("button", { text: T.copy, cls: "qc-howto-copy" });
      copy.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(item.code); copy.setText(T.copied); }
        catch (e) { copy.setText(T.copyManual); }
        window.setTimeout(() => copy.setText(T.copy), 2000);
      });
      if (item.tips) {
        const ul = box.createEl("ul", { cls: "qc-howto-tips" });
        for (const tip of item.tips) ul.createEl("li", { text: tip });
      }
    }
  }

  // Gemeinsame Bausteine für beide Bereiche
  controls(containerEl, s, defaults, save) {
    const T = settingsText();
    return {
      slider: (name, desc, key, min, max, step) => new Setting(containerEl).setName(name).setDesc(desc)
        .addSlider((sl) => sl.setLimits(min, max, step).setValue(s[key]).setDynamicTooltip()
          .onChange(async (v) => { s[key] = v; await save(); })),
      weight: (name, key) => new Setting(containerEl).setName(name)
        .addDropdown((d) => d.addOptions(baseText().weights).setValue(s[key]).onChange(async (v) => { s[key] = v; await save(); })),
      font: (name, key) => new Setting(containerEl).setName(name)
        .setDesc(T.fontDesc)
        .addText((t) => t.setPlaceholder(defaults[key]).setValue(s[key])
          .onChange(async (v) => { s[key] = safeFont(v) || defaults[key]; await save(); })),
      color: (name, key) => new Setting(containerEl).setName(name)
        .addColorPicker((c) => c.setValue(s[key]).onChange(async (v) => { s[key] = safeColor(v, defaults[key]); await save(); })),
      toggle: (name, desc, key) => new Setting(containerEl).setName(name).setDesc(desc)
        .addToggle((t) => t.setValue(s[key]).onChange(async (v) => { s[key] = v; await save(); })),
    };
  }

  hide() {
    if (this.ownDoc) this.plugin.docs.delete(this.ownDoc);
    this.ownDoc = null;
  }

  // Neues Standard-Thema für Zitate oder Notizen. Haben Ordner, Vorlagen oder Kategorien eine eigene Farbe,
  // wählst du aus, welche das neue Thema bekommen. Abbrechen lässt alles, wie es war.
  changeTheme(kind, theme, nameOf) {
    const s = this.plugin.settings;
    const commit = async (chosen) => { applyThemeChange(s, kind, theme, chosen); await this.plugin.saveSettings(); this.display(); };
    const groups = themeOverrides(s, kind);
    if (!groups.length) { void commit({}); return; }
    new ThemeChangeModal(this.app, { theme, nameOf, groups, onApply: commit, onCancel: () => this.display() }).open();
  }

  displayQuotes(containerEl) {
    const s = this.plugin.settings;
    const T = settingsText();
    // Vorschau beider Modi nebeneinander, darunter der Kontrast je Modus
    const previews = containerEl.createDiv({ cls: "quote-card-previews" });
    const infos = [];
    const sample = {
      author: "Michael A. Nielsen",
      source: "Augmenting Long-term Memory",
      url: new URL("https://augmentingcognition.com/ltm.html"),
      quote: "Anki makes memory a *choice*.",
    };
    const sampleBoxes = [];
    for (const [mode, label] of [["light", T.light], ["dark", T.dark]]) {
      const col = previews.createDiv({ cls: "quote-card-preview qc-force-" + mode });
      col.createEl("p", { cls: "setting-item-description", text: label });
      const box = col.createDiv();
      sampleBoxes.push(box);
      buildCard(box, sample, s.quoteTheme);
      infos.push([col.createEl("p", { cls: "setting-item-description quote-card-contrast" }), mode]);
    }
    // Layout und Ausrichtung ändern nur die Karte: Vorschau neu zeichnen, ohne die Seite neu aufzubauen
    const redrawSamples = () => { for (const box of sampleBoxes) buildCard(box, sample, s.quoteTheme); };
    const showContrast = () => {
      const n = s.notes;
      const themed = THEMES[s.quoteTheme];
      for (const [el, mode] of infos) {
        const r = themed
          ? (mode === "light" ? contrast(n[s.quoteTheme + "Light"], n.textLight) : contrast(n[s.quoteTheme + "Dark"], n.textDark))
          : (mode === "light" ? contrast(s.bgLight, s.colorLight) : contrast(s.bgDark, s.colorDark));
        el.setText(T.contrast(T.num(r)) + (r >= 7 ? T.good7 : r >= 4.5 ? T.good45 : T.weak));
      }
    };
    showContrast();

    const save = async () => {
      await this.plugin.saveSettings();
      showContrast();
    };
    const { slider, weight, font, color } = this.controls(containerEl, s, DEFAULTS, save);

    const themeOptions = { custom: T.custom };
    for (const k of Object.keys(THEMES)) themeOptions[k] = themeLabel(k);
    const themeName = (k) => themeOptions[k] || themeOptions.custom;
    new Setting(containerEl).setName(T.colorTheme).setHeading();
    const mapped = Object.entries(s.categoryThemes).filter(([, v]) => themeOptions[v]);
    const exceptions = mapped.length ? T.quoteExceptions(mapped.map(([k, v]) => k + " → " + themeName(v)).join(", ")) : "";
    new Setting(containerEl).setName(T.defaultTheme)
      .setDesc(T.quoteThemeDesc + exceptions)
      .addDropdown((d) => d.addOptions(themeOptions).setValue(s.quoteTheme)
        .onChange((v) => this.changeTheme("quotes", v, themeName)));
    new Setting(containerEl).setName(T.mode)
      .setDesc(T.quoteModeDesc)
      .addDropdown((d) => d.addOptions(baseText().modes).setValue(s.mode).onChange(async (v) => { s.mode = v; await save(); }));

    // Kategorien = Unterordner des Zitate-Ordners, z. B. Zitate, Fragen, Sprüche
    new Setting(containerEl).setName(T.categories).setHeading();
    new Setting(containerEl).setName(T.quotesFolder)
      .setDesc(T.quotesFolderDesc)
      .addText((tx) => tx.setPlaceholder(DEFAULTS.quotesFolder).setValue(s.quotesFolder)
        .onChange(async (v) => { s.quotesFolder = v.trim().replace(/\/+$/, "") || DEFAULTS.quotesFolder; await save(); }));
    const root = this.app.vault.getAbstractFileByPath(s.quotesFolder);
    const categories = (root && root.children ? root.children.filter((c) => c.children) : []).map((c) => c.name)
      .sort((a, b) => a.localeCompare(b, uiLang()));
    for (const cat of categories) {
      new Setting(containerEl).setName(cat)
        .addDropdown((d) => d.addOptions(Object.assign({ "": T.standard(themeName(s.quoteTheme)) }, themeOptions))
          .setValue(s.categoryThemes[cat] || "")
          .onChange(async (v) => {
            if (v) s.categoryThemes[cat] = v;
            else delete s.categoryThemes[cat];
            await save();
            this.display();
          }));
    }
    new Setting(containerEl).setName(T.allCategories)
      .setDesc(T.allCategoriesDesc)
      .addButton((b) => b.setButtonText(T.clear).onClick(async () => {
        s.categoryThemes = {};
        await save();
        this.display();
      }));

    new Setting(containerEl).setName(T.custom).setHeading();
    containerEl.createEl("p", { cls: "setting-item-description", text: T.customDesc });
    color(T.bgLight, "bgLight");
    color(T.textLight, "colorLight");
    color(T.bgDark, "bgDark");
    color(T.textDark, "colorDark");

    new Setting(containerEl).setName(T.card).setHeading();
    slider(T.corners, T.cornersDesc, "radius", 0, 32, 1);

    // Hintergrund: Verlauf, Kratzer & Staub, Körnung. Wirkt auf die Karten (live in der Vorschau oben) und auf geteilte Bilder.
    // Bedienung wie bei Kada Cam: Schalter, Stärke 0–10 mit Zahl, wo es sie gibt die Arten als Knöpfe mit Muster.
    const F = fxText(), G = grainText();
    const fxSection = (o) => {
      new Setting(containerEl).setName(o.title).setHeading();
      containerEl.createEl("p", { cls: "setting-item-description", text: o.desc });
      const rows = [];
      const sync = () => { for (const row of rows) row.toggleClass("qc-grain-off", !o.values().on); };
      new Setting(containerEl).setName(o.onName).setDesc(T.grainOnDesc)
        .addToggle((t) => t.setValue(o.values().on).onChange(async (v) => { s[o.keys.on] = v; sync(); await save(); }));
      let valueEl = null;
      const amountRow = new Setting(containerEl).setName(F.strength).setDesc(T.grainAmountDesc)
        .addSlider((sl) => sl.setLimits(0, 10, 0.1).setValue(o.values().amount).setDynamicTooltip()
          .onChange(async (v) => {
            s[o.keys.amount] = Math.round(v * 10) / 10;
            if (valueEl) valueEl.setText(o.values().amount.toFixed(1));
            await save();
          }));
      valueEl = amountRow.controlEl.createSpan({ cls: "qc-grain-value", text: o.values().amount.toFixed(1) });
      rows.push(amountRow.settingEl);
      if (o.types) {
        const typeRow = new Setting(containerEl).setName(o.typeName).setDesc(o.typeDesc);
        typeRow.settingEl.addClass("qc-grain-type-setting");
        const box = typeRow.controlEl.createDiv({ cls: "qc-grain-types" });
        const buttons = o.types.map(([k, name, hint, thumb]) => {
          const b = box.createEl("button", { cls: "qc-grain-type", attr: { "aria-pressed": String(o.values().type === k), "aria-label": name + ", " + hint } });
          b.appendChild(thumb);
          b.createSpan({ cls: "qc-grain-type-name", text: name });
          b.createSpan({ cls: "qc-grain-type-hint", text: hint });
          b.addEventListener("click", async () => {
            s[o.keys.type] = k;
            for (const [key, btn] of buttons) btn.setAttr("aria-pressed", String(key === k));
            await save();
          });
          return [k, b];
        });
        rows.push(typeRow.settingEl);
      }
      sync();
    };
    fxSection({
      title: F.gradient, desc: T.gradientDesc, onName: F.gradient, values: () => gradientValues(s),
      keys: { on: "gradientOn", amount: "gradientAmount", type: "gradientType" }, typeName: F.type, typeDesc: T.gradientTypeDesc,
      types: Object.keys(GRADIENT_TYPES).map((k) => [k, F.types[k], F.hints[k], gradientThumb(activeDocument, k)]),
    });
    fxSection({ title: F.dust, desc: T.dustDesc, onName: F.dust, values: () => dustValues(s), keys: { on: "dustOn", amount: "dustAmount" } });
    fxSection({
      title: T.grain, desc: T.grainDesc, onName: G.on, values: () => grainValues(s),
      keys: { on: "grainOn", amount: "grainAmount", type: "grainType" }, typeName: G.type, typeDesc: T.grainTypeDesc,
      types: Object.keys(GRAIN_TYPES).map((k) => [k, G.types[k], G.hints[k], grainThumb(activeDocument, k, 48)]),
    });

    new Setting(containerEl).setName(T.quote).setHeading();
    const firstFamily = (safeFont(s.quoteFont) || DEFAULTS.quoteFont).split(",")[0].replace(/["']/g, "").trim();
    let fontRow = null, sourceFontRow = null;
    // Avenir Next legt die Schrift fest, im Pairing bestimmt sie die Akzente; die Quellenzeile folgt dem Design
    const syncFontRows = () => {
      const layout = layoutOf(s.quoteLayout);
      const lock = (row, fixed, desc) => {
        if (!row) return;
        row.setDisabled(fixed);
        row.settingEl.toggleClass("qc-setting-fixed", fixed);
        row.setDesc(desc);
      };
      lock(fontRow, layout === "avenir", layout === "avenir" ? T.fontFixed : layout === "pairing" ? T.fontPairing : T.fontDesc);
      lock(sourceFontRow, layout !== "classic", layout !== "classic" ? T.sourceFixed : T.fontDesc);
    };
    new Setting(containerEl).setName(T.layout).setDesc(T.layoutDesc)
      .addDropdown((d) => d.addOptions({ classic: T.layoutClassic(firstFamily || "Georgia"), avenir: "Avenir Next", pairing: T.layoutPairing(firstFamily || "Georgia") })
        .setValue(layoutOf(s.quoteLayout))
        .onChange(async (v) => { s.quoteLayout = layoutOf(v); await save(); redrawSamples(); syncFontRows(); }));
    // Zwei Stärken: Regular oder Bold
    new Setting(containerEl).setName(T.weight).setDesc(T.weightDesc)
      .addDropdown((d) => d.addOptions({ regular: T.regular, bold: T.bold })
        .setValue(isBold(s.quoteWeight) ? "bold" : "regular")
        .onChange(async (v) => { s.quoteWeight = v === "bold" ? "700" : "400"; await save(); redrawSamples(); }));
    new Setting(containerEl).setName(T.rule).setDesc(T.ruleDesc)
      .addDropdown((d) => d.addOptions({ none: T.ruleNone, above: T.ruleAbove, below: T.ruleBelow, both: T.ruleBoth })
        .setValue(ruleOf(s.quoteRule))
        .onChange(async (v) => { s.quoteRule = ruleOf(v); await save(); redrawSamples(); }));
    new Setting(containerEl).setName(T.align).setDesc(T.alignDesc)
      .addDropdown((d) => d.addOptions({ left: T.alignLeft, center: T.alignCenter, right: T.alignRight })
        .setValue(alignOf(s.quoteAlign) || "left")
        .onChange(async (v) => { s.quoteAlign = alignOf(v) || "left"; await save(); redrawSamples(); }));
    fontRow = font(T.font, "quoteFont");
    slider(T.size, T.sizeDesc, "quoteSize", 0.6, 3, 0.05);

    slider(T.lineHeight, "", "quoteLineHeight", 1, 2, 0.05);
    slider(T.markSize, T.markSizeDesc, "markSize", 1, 4, 0.1);

    new Setting(containerEl).setName(T.sourceLine).setHeading();
    sourceFontRow = font(T.font, "sourceFont");
    syncFontRows();
    slider(T.size, T.sizeDesc, "sourceSize", 0.6, 1.4, 0.05);
    weight(T.weight, "sourceWeight");
    new Setting(containerEl).setName(T.uppercase)
      .addToggle((t) => t.setValue(s.sourceUppercase).onChange(async (v) => { s.sourceUppercase = v; await save(); }));

    new Setting(containerEl).setName(T.share).setHeading();
    containerEl.createEl("p", { cls: "setting-item-description", text: T.shareDesc });
    new Setting(containerEl).setName(T.shareFormat)
      .addDropdown((d) => d.addOptions(Object.fromEntries(Object.keys(SHARE_FORMATS).map((k) => [k, shareText().formats[k]])))
        .setValue(s.shareFormat).onChange(async (v) => { s.shareFormat = v; await save(); }));
    new Setting(containerEl).setName(T.signature)
      .setDesc(T.signatureDesc)
      .addText((tx) => tx.setPlaceholder(T.signaturePh).setValue(s.shareSignature)
        .onChange(async (v) => { s.shareSignature = noControl(v).slice(0, 60); await save(); }));
    new Setting(containerEl).setName(T.shareFolder)
      .setDesc(T.shareFolderDesc)
      .addText((tx) => tx.setPlaceholder(DEFAULTS.shareFolder).setValue(s.shareFolder)
        .onChange(async (v) => { s.shareFolder = v.trim().replace(/^\/+|\/+$/g, "") || DEFAULTS.shareFolder; await save(); }));

    new Setting(containerEl).setName(T.resetQuotes)
      .addButton((b) => b.setButtonText(T.reset).onClick(async () => {
        // Nur das Aussehen zurücksetzen. Sprache, Ordner, Vorlage und Einrichtung bleiben, sonst zeigten Kacheln und Listen ins Leere.
        const s = this.plugin.settings;
        const keep = {};
        for (const k of ["lang", "noteLang", "cursorGuard", "foldProperties", "homeOpen", "homeNote", "homeView", "homeTabs", "homeWhenEmpty", "quotesFolder", "mediaFolder", "quoteTemplate", "shareFolder", "shareSignature", "setupDone", "setupTemplater"]) keep[k] = s[k];
        this.plugin.settings = { ...DEFAULTS, ...keep, categoryThemes: {}, notes: s.notes };
        await this.plugin.saveSettings();
        this.display();
      }));
  }

  displayNotes(containerEl) {
    const s = this.plugin.settings.notes;
    const T = settingsText();

    // Vorschau hell und dunkel im gewählten Thema, darunter der Kontrast aller Themen
    const previewTheme = this.previewTheme || s.defaultTheme;
    const previews = containerEl.createDiv({ cls: "nh-previews" });
    for (const [mode, label] of [["light", T.light], ["dark", T.dark]]) {
      const col = previews.createDiv({ cls: "nh-preview nh-force-" + mode });
      col.createEl("p", { cls: "setting-item-description", text: label + " · " + themeLabel(previewTheme) });
      const head = col.createDiv({ cls: "note-header is-" + previewTheme });
      const row = head.createDiv({ cls: "note-header-row" });
      row.createSpan({ cls: "note-header-label", text: T.sample.area });
      row.createSpan({ cls: "note-header-label note-header-pill", text: T.sample.status });
      head.createEl("h1", { cls: "note-header-title", text: T.sample.title });
      head.createEl("p", { cls: "note-header-lead", text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." });
      head.createDiv({ cls: "note-header-meta note-header-label" }).createSpan({ text: T.sample.meta });
    }
    const info = containerEl.createEl("p", { cls: "setting-item-description nh-contrast" });
    const showContrast = () => {
      const rate = (bg, fg) => { const r = contrast(bg, fg); return T.num(r) + (r >= 4.5 ? "" : " ⚠"); };
      info.setText(T.contrastAll(Object.keys(THEMES).map((k) =>
        themeLabel(k) + ": " + rate(s[k + "Light"], s.textLight) + " / " + rate(s[k + "Dark"], s.textDark)).join(" · ")));
    };
    showContrast();

    const save = async () => { await this.plugin.saveSettings(); showContrast(); };
    const { slider, weight, font, color, toggle } = this.controls(containerEl, s, NOTE_DEFAULTS, save);
    const themeOptions = {};
    for (const k of Object.keys(THEMES)) themeOptions[k] = themeLabel(k);

    new Setting(containerEl).setName(T.colorTheme).setHeading();
    const mapped = Object.entries(s.templateThemes).filter(([, v]) => THEMES[v]);
    const exceptions = mapped.length ? T.noteExceptions(mapped.map(([k, v]) => k + " → " + themeLabel(v)).join(", ")) : "";
    new Setting(containerEl).setName(T.defaultTheme)
      .setDesc(T.noteThemeDesc + exceptions)
      .addDropdown((d) => d.addOptions(themeOptions).setValue(s.defaultTheme)
        .onChange((v) => this.changeTheme("notes", v, themeLabel)));
    new Setting(containerEl).setName(T.mode)
      .setDesc(T.noteModeDesc)
      .addDropdown((d) => d.addOptions(baseText().modes).setValue(s.mode).onChange(async (v) => { s.mode = v; await save(); }));

    // Oberste Ordner einem Thema zuordnen, mit Farbpunkt; Ordner mit „_“ oder „.“ am Anfang sind Ablagen ohne Notizen
    new Setting(containerEl).setName(T.folders).setDesc(T.foldersDesc).setHeading();
    const tops = this.app.vault.getRoot().children.filter((c) => c.children && !/^[._]/.test(c.name)).map((c) => c.name)
      .sort((a, b) => a.localeCompare(b, uiLang(), { numeric: true }));
    for (const name of tops) {
      const row = new Setting(containerEl).setName(name);
      const current = folderTheme(this.plugin, name + "/");
      const own = ownColor(s.folderColors[name]);
      if (current && !own) row.controlEl.createSpan({ cls: "cmp-swatch cmp-dot is-" + current, attr: { "aria-hidden": "true" } });
      row.addDropdown((d) => d.addOptions(Object.assign({ "": T.folderNone }, themeOptions, { own: T.folderOwn }))
        .setValue(own ? "own" : current).onChange(async (v) => {
          if (v === "own") {
            // Start mit den Farben des bisherigen Themas; das Thema bleibt als Grundlage für die Köpfe
            const base = current || (THEMES[s.defaultTheme] ? s.defaultTheme : "sand");
            s.folderThemes[name] = base;
            s.folderColors[name] = { light: safeColor(s[base + "Light"], NOTE_DEFAULTS[base + "Light"]), dark: safeColor(s[base + "Dark"], NOTE_DEFAULTS[base + "Dark"]) };
          } else {
            delete s.folderColors[name];
            if (v) s.folderThemes[name] = v;
            else delete s.folderThemes[name];
          }
          await save();
          this.display();
        }));
      if (!own) continue;
      // Helle Fläche frei wählen, die dunkle wird dazu vorgeschlagen und lässt sich danach anpassen
      let darkPicker = null;
      row.addColorPicker((c) => {
        c.colorPickerEl.setAttr("aria-label", name + ": " + T.ownLight);
        c.colorPickerEl.setAttr("title", T.ownLight);
        c.setValue(own.light).onChange(async (val) => {
          const light = ownHex(val);
          if (!light) return;
          const dark = darkFrom(light);
          s.folderColors[name] = { light, dark };
          if (darkPicker) darkPicker.setValue(dark);
          await save();
        });
      });
      row.addColorPicker((c) => {
        darkPicker = c;
        c.colorPickerEl.setAttr("aria-label", name + ": " + T.ownDark);
        c.colorPickerEl.setAttr("title", T.ownDark);
        c.setValue(own.dark).onChange(async (val) => {
          const dark = ownHex(val), mine = ownColor(s.folderColors[name]);
          if (!dark || !mine) return;
          s.folderColors[name] = { light: mine.light, dark };
          await save();
        });
      });
    }
    new Setting(containerEl).setName(T.allFolders).setDesc(T.allFoldersDesc)
      .addButton((b) => b.setButtonText(T.clear).onClick(async () => {
        s.folderThemes = {};
        s.folderColors = {};
        await save();
        this.display();
      }));
    iconSettings(this, containerEl);

    // Vorlagen einem Thema zuordnen. Neue Notizen tragen ihre Vorlage in „vorlage“, so wirkt eine Änderung sofort auch auf bestehende Notizen.
    new Setting(containerEl).setName(T.templates).setHeading();
    new Setting(containerEl).setName(T.templateFolder)
      .setDesc(T.templateFolderDesc)
      .addText((t) => t.setPlaceholder(NOTE_DEFAULTS.templateFolder).setValue(s.templateFolder)
        .onChange(async (v) => { s.templateFolder = v.trim().replace(/\/+$/, "") || NOTE_DEFAULTS.templateFolder; await save(); }));
    const folder = s.templateFolder + "/";
    const templates = this.app.vault.getMarkdownFiles()
      .filter((f) => f.path.startsWith(folder) && !f.path.slice(folder.length).includes("/"))
      .map((f) => templateKey(f.basename))
      .sort((a, b) => a.localeCompare(b, uiLang()));
    const standardLabel = T.standard(themeLabel(s.defaultTheme));
    for (const key of templates) {
      new Setting(containerEl).setName(key)
        .addDropdown((d) => d.addOptions(Object.assign({ "": standardLabel }, themeOptions)).setValue(s.templateThemes[key] || "")
          .onChange(async (v) => {
            if (v) s.templateThemes[key] = v;
            else delete s.templateThemes[key];
            await save();
            this.display();
          }));
    }
    containerEl.createEl("p", { cls: "setting-item-description", text: T.templatesInfo });
    new Setting(containerEl).setName(T.allTemplates)
      .setDesc(T.allTemplatesDesc)
      .addButton((b) => b.setButtonText(T.clear).onClick(async () => {
        s.templateThemes = {};
        await save();
        this.display();
      }));

    // Neue Notizen: Vorlage nach den Ordnerregeln von Templater, ohne Ordner nachfragen
    homeSettings(this, containerEl);
    new Setting(containerEl).setName(T.newNotes).setHeading();
    toggle(T.newNotesOn, T.newNotesOnDesc, "newNoteTemplates");
    const fresh = new NewNoteTemplates(this.plugin);
    const rootOptions = { ask: T.rootAsk, "": T.rootEmpty };
    for (const f of fresh.templateList()) rootOptions[f.path] = templateKey(f.basename);
    new Setting(containerEl).setName(T.rootTemplate).setDesc(T.rootTemplateDesc)
      .addDropdown((d) => d.addOptions(rootOptions).setValue(Object.hasOwn(rootOptions, s.rootTemplate) ? s.rootTemplate : "ask")
        .onChange(async (v) => { s.rootTemplate = v; await save(); }));
    const tp = fresh.templater();
    const found = fresh.rules();
    const rules = found.rules.filter((r) => r && r.folder && typeof r.template === "string" && r.template.trim());
    const rulesRow = new Setting(containerEl).setName(tp ? T.rulesTitle(rules.length) : "Templater")
      .setDesc(!tp ? T.noTemplater : fresh.templaterTriggers(tp) ? T.templaterOn : T.rulesDesc);
    if (tp && this.app.setting && typeof this.app.setting.openTabById === "function") {
      rulesRow.addButton((b) => b.setButtonText(T.openTemplater).onClick(() => this.app.setting.openTabById("templater-obsidian")));
    }
    if (tp && (rules.length || found.ignore.length)) {
      const list = containerEl.createEl("ul", { cls: "cmp-rule-list" });
      const rows = rules.map((r) => [cleanFolder(r.folder) || "/", templateKey(r.template.trim().split("/").pop().replace(/\.md$/i, ""))])
        .concat(found.ignore.map((f) => [cleanFolder(f), T.rulesNone]))
        .sort((a, b) => a[0].localeCompare(b[0], uiLang(), { numeric: true }));
      for (const [dir, name] of rows) list.createEl("li", { text: dir + " → " + name });
    }

    new Setting(containerEl).setName(T.themeColors).setHeading();
    new Setting(containerEl).setName(T.previewIn)
      .addDropdown((d) => d.addOptions(themeOptions).setValue(previewTheme).onChange((v) => { this.previewTheme = v; this.display(); }));
    for (const k of Object.keys(THEMES)) {
      color(T.lightOf(themeLabel(k)), k + "Light");
      color(T.darkOf(themeLabel(k)), k + "Dark");
    }
    color(T.textLight, "textLight");
    color(T.textDark, "textDark");

    new Setting(containerEl).setName(T.header).setHeading();
    slider(T.corners, T.cornersDesc, "radius", 0, 32, 1);
    font(T.titleFont, "titleFont");
    slider(T.titleSize, T.sizeDesc, "titleSize", 1.4, 4, 0.05);
    weight(T.titleWeight, "titleWeight");
    slider(T.leadSize, T.sizeDesc, "leadSize", 0.9, 2, 0.05);
    toggle(T.leadItalic, "", "leadItalic");
    font(T.labelFont, "labelFont");
    slider(T.labelSize, T.labelSizeDesc, "labelSize", 0.6, 1.2, 0.02);
    toggle(T.labelUpper, "", "labelUppercase");

    new Setting(containerEl).setName(T.elements).setHeading();
    toggle(T.progress, T.progressDesc, "showProgress");
    toggle(T.readTime, T.readTimeDesc, "showReadTime");
    toggle(T.toc, T.tocDesc, "showToc");
    slider(T.tocMin, T.tocMinDesc, "tocMin", 1, 8, 1);
    slider(T.tocDepth, T.tocDepthDesc, "tocDepth", 2, 6, 1);
    toggle(T.footer, T.footerDesc, "showFooter");
    toggle(T.nav, T.navDesc, "showNav");

    new Setting(containerEl).setName(T.media).setHeading();
    containerEl.createEl("p", { cls: "setting-item-description", text: T.mediaInfo });
    toggle(T.mediaLimit, T.mediaLimitDesc, "mediaLimit");
    slider(T.mediaMax, T.mediaMaxDesc, "mediaMax", 280, 1000, 20);


    new Setting(containerEl).setName(T.resetNotes)
      .setDesc(T.resetNotesDesc)
      .addButton((b) => b.setButtonText(T.reset).onClick(async () => {
        this.plugin.settings.notes = JSON.parse(JSON.stringify(NOTE_DEFAULTS));
        await this.plugin.saveSettings();
        this.display();
      }));
  }
}
