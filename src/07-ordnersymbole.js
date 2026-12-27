// ---------- Symbole für Ordner und Dateien (wie Iconize) ----------
// Ein Symbol pro Pfad: ein Emoji oder ein Lucide-Symbol (die Symbole, die Obsidian selbst nutzt), wahlweise mit Farbe.
// Gezeichnet vor dem Namen in Obsidians Dateiliste. Gespeichert in notes.icons: { "10 Reflect": { icon: "🧠" } }.
// Sicherheit: Emojis kommen nur als Text ins Dokument, Lucide-Namen nur nach Prüfung über setIcon, Farben nur als Hex-Wert.

const ICON_TEXT = {
  de: {
    icons: "Symbole für Ordner und Dateien", iconsDesc: "Ein Emoji oder ein Symbol vor dem Namen in der Dateiliste. Schneller geht es mit Rechtsklick (auf dem Smartphone lange tippen) auf einen Ordner oder eine Datei → „Symbol wählen“.",
    menu: "Symbol wählen", change: "Ändern", remove: "Symbol entfernen", add: "Symbol vergeben", addDesc: "Ordner oder Datei auswählen.", choose: "Auswählen",
    pickPath: "Ordner oder Datei suchen", title: (name) => "Symbol für „" + name + "“",
    search: "Symbol suchen (englisch, z. B. book) oder Emoji einfügen", emojiHint: "Emoji: Ctrl + Cmd + Leertaste am Mac, Emoji-Tastatur am Smartphone.",
    useEmoji: (e) => "Emoji übernehmen: " + e, none: "Nichts gefunden.", suggested: "Vorschläge", color: "Farbe", colorDesc: "Nur für Symbole, Emojis behalten ihre Farben. Compass hellt sie im dunklen Modus bei Bedarf auf, damit sie lesbar bleiben.", noColor: "Ohne Farbe",
    fromIconize: "Aus Iconize übernehmen", fromIconizeDesc: "Übernimmt die Symbole des Plugins Iconize. Bestehende Symbole in Compass bleiben. Schalte Iconize danach aus, sonst stehen die Symbole doppelt da.",
    imported: (n, skip) => n + " Symbole aus Iconize übernommen" + (skip ? ", " + skip + " übersprungen (Pfad fehlt oder Symbolpaket nicht verfügbar)." : "."),
    noIconize: "Keine Einstellungen von Iconize gefunden.", badIconize: "Die Einstellungen von Iconize ließen sich nicht lesen.",
  },
  en: {
    icons: "Icons for folders and files", iconsDesc: "An emoji or an icon in front of the name in the file list. Quicker: right-click (long-press on a phone) a folder or file → “Choose icon”.",
    menu: "Choose icon", change: "Change", remove: "Remove icon", add: "Add an icon", addDesc: "Choose a folder or file.", choose: "Choose",
    pickPath: "Search folders and files", title: (name) => "Icon for “" + name + "”",
    search: "Search icons (e.g. book) or paste an emoji", emojiHint: "Emoji: Ctrl + Cmd + Space on a Mac, the emoji keyboard on a phone.",
    useEmoji: (e) => "Use emoji: " + e, none: "Nothing found.", suggested: "Suggestions", color: "Colour", colorDesc: "Icons only, emojis keep their colours. Compass lightens it in dark mode where needed so it stays readable.", noColor: "No colour",
    fromIconize: "Import from Iconize", fromIconizeDesc: "Takes over the icons of the Iconize plugin. Icons already set in Compass stay. Turn Iconize off afterwards, or the icons appear twice.",
    imported: (n, skip) => n + " icons imported from Iconize" + (skip ? ", " + skip + " skipped (path missing or icon pack not available)." : "."),
    noIconize: "No Iconize settings found.", badIconize: "The Iconize settings could not be read.",
  },
};
const iconText = () => ICON_TEXT[uiLang()];

const ICON_NAME = /^[a-z][a-z0-9-]{0,47}$/;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const ICON_EMOJIS = ["📥", "🧠", "🫂", "⚔️", "❝", "🍃", "✍️", "🗄️", "⚙️", "📚", "🎬", "🎧", "💼", "🏠", "💡", "📝", "🧭", "🍳", "💌", "⭐"];
const ICON_LUCIDE = ["inbox", "brain", "users", "quote", "leaf", "pen-line", "archive", "settings", "book-open", "film", "headphones", "briefcase", "house", "lightbulb", "notebook", "compass", "chef-hat", "heart", "star", "folder"];

// { icon, kind: "lucide" | "emoji", color } oder null. Emojis: kurz, ohne Buchstaben und Leerzeichen.
function cleanIcon(v) {
  const raw = v && typeof v === "object" ? v.icon : v;
  if (typeof raw !== "string") return null;
  const icon = raw.trim();
  if (!icon || icon.length > 16) return null;
  if (ICON_NAME.test(icon)) return { icon, kind: "lucide", color: ownHex(v && v.color) };
  // Emoji: kein reines ASCII (Ziffern allein sind kein Symbol), keine Buchstaben, Leer- oder Steuerzeichen
  if (/^[\x00-\x7f]+$/.test(icon) || /[A-Za-z\s\p{Cc}<>&"'`\\]/u.test(icon)) return null;
  return { icon, kind: "emoji", color: "" };
}
// Nur gültige Einträge, keine Sondernamen
function cleanIcons(map) {
  const out = {};
  for (const [path, v] of Object.entries(map && typeof map === "object" ? map : {})) {
    if (UNSAFE_KEYS.has(path) || !path || path.length > 1024) continue;
    const ic = cleanIcon(v);
    if (ic) out[path] = ic;
  }
  return out;
}
// Fürs Speichern: { icon } und nur bei Lucide eine Farbe
const storedIcon = (ic) => (ic.kind === "lucide" && ic.color ? { icon: ic.icon, color: ic.color } : { icon: ic.icon });

// Iconize schreibt Lucide-Symbole als „LiBookOpen“; Obsidian kennt sie als „book-open“
const iconizeName = (name) => String(name).replace(/^Li/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Za-z])(\d)/g, "$1-$2").toLowerCase();
// Einstellungen von Iconize → { icons, skipped }. Nur Pfade, die es gibt; fremde Symbolpakete (Font Awesome usw.) fehlen hier.
function fromIconize(data, exists) {
  const icons = {};
  let skipped = 0;
  for (const [path, v] of Object.entries(data && typeof data === "object" ? data : {})) {
    if (path === "settings" || UNSAFE_KEYS.has(path)) continue;
    const name = typeof v === "string" ? v : v && typeof v === "object" ? v.iconName : "";
    if (typeof name !== "string" || !name || !exists(path)) { skipped++; continue; }
    let ic = null;
    if (/^Li[A-Z0-9]/.test(name)) ic = cleanIcon({ icon: iconizeName(name), color: v && v.iconColor });
    else if (!/^[A-Z][a-z]+[A-Z0-9]/.test(name)) ic = cleanIcon(name);
    if (ic) icons[path] = storedIcon(ic);
    else skipped++;
  }
  return { icons, skipped };
}

// Benennen und Löschen: Einträge des Pfads und aller Pfade darunter ziehen mit oder fallen weg
function moveIcons(map, oldPath, newPath) {
  let changed = false;
  for (const key of Object.keys(map)) {
    if (key !== oldPath && !key.startsWith(oldPath + "/")) continue;
    const v = map[key];
    delete map[key];
    if (newPath) map[newPath + key.slice(oldPath.length)] = v;
    changed = true;
  }
  return changed;
}

// Lucide-Name, den Obsidian kennt (ältere Namen wie „home“ heißen heute „house“), oder ""
const ICON_RENAMED = { home: "house", "edit-3": "pen-line", "edit-2": "pen", edit: "square-pen" };
function lucideId(name) {
  if (typeof getIcon !== "function") return name;
  for (const id of [name, ICON_RENAMED[name], "lucide-" + name]) if (id && getIcon(id)) return id;
  return "";
}

// Fläche hinter dem Symbol: bei obersten Ordnern deren Farbe (Warm „Fläche“), sonst die Seitenleiste
function iconSurface(plugin, path, isFolder) {
  const n = plugin.settings.notes;
  if (isFolder && !path.includes("/")) {
    const own = Object.hasOwn(n.folderColors || {}, path) ? ownColor(n.folderColors[path]) : null;
    if (own) return own;
    const theme = folderTheme(plugin, path + "/");
    if (theme) return { light: safeColor(n[theme + "Light"], NOTE_DEFAULTS[theme + "Light"]), dark: safeColor(n[theme + "Dark"], NOTE_DEFAULTS[theme + "Dark"]) };
  }
  return { light: SIDE_LIGHT, dark: SIDE_DARK };
}
// Symbolfarbe mit mindestens 3 : 1 zur Fläche (Grenze für Grafiken), sonst Richtung Hell oder Dunkel verschoben
function iconOn(color, bg) {
  if (contrast(color, bg) >= 3) return color;
  return reachContrast(color, contrast("#f2efe8", bg) >= contrast("#141414", bg) ? "#f2efe8" : "#141414", bg, 3);
}

function drawIcon(el, ic, plugin, path, isFolder) {
  el.empty();
  el.removeClass("has-color", "is-emoji");
  if (ic.kind === "emoji") {
    el.addClass("is-emoji");
    el.setText(ic.icon);
    return;
  }
  const id = lucideId(ic.icon);
  if (id) setIcon(el, id);
  if (!ic.color) return;
  const bg = iconSurface(plugin, path, isFolder);
  el.addClass("has-color");
  el.setCssProps({ "--compass-icon-light": iconOn(ic.color, bg.light), "--compass-icon-dark": iconOn(ic.color, bg.dark) });
}

class FolderIcons {
  constructor(plugin) {
    this.plugin = plugin;
    this.observers = new Map();
    this.round = 0;
  }

  load() {
    const { app } = this.plugin;
    app.workspace.onLayoutReady(() => this.refresh(true));
    this.plugin.registerEvent(app.workspace.on("layout-change", () => this.refresh(false)));
    const store = () => this.plugin.settings.notes.icons;
    this.plugin.registerEvent(app.vault.on("rename", (file, oldPath) => {
      if (moveIcons(store(), oldPath, file.path)) void this.plugin.saveSettings();
    }));
    this.plugin.registerEvent(app.vault.on("delete", (file) => {
      if (moveIcons(store(), file.path, "")) void this.plugin.saveSettings();
    }));
    this.plugin.registerEvent(app.workspace.on("file-menu", (menu, file) => {
      if (!file) return;
      menu.addItem((i) => i.setTitle(iconText().menu).setIcon("smile").onClick(() => new IconModal(app, this.plugin, file.path).open()));
    }));
  }

  // Alle Dateilisten (auch in abgetrennten Fenstern) beobachten; redraw: nach geänderten Einstellungen alle Symbole neu zeichnen
  refresh(redraw) {
    if (redraw) this.round++;
    for (const [root, obs] of this.observers) if (!root.isConnected) { obs.disconnect(); this.observers.delete(root); }
    for (const leaf of this.plugin.app.workspace.getLeavesOfType("file-explorer")) {
      const root = leaf.view && leaf.view.containerEl;
      if (!root) continue;
      if (!this.observers.has(root)) {
        let queued = false;
        const win = root.ownerDocument.defaultView || window;
        // Obsidian baut Einträge erst beim Aufklappen und Scrollen; neue Einträge bekommen ihr Symbol im nächsten Bild
        const obs = new MutationObserver(() => {
          if (queued) return;
          queued = true;
          win.requestAnimationFrame(() => { queued = false; this.paint(root); });
        });
        obs.observe(root, { childList: true, subtree: true });
        this.observers.set(root, obs);
      }
      this.paint(root);
    }
  }

  paint(root) {
    const icons = cleanIcons(this.plugin.settings.notes.icons);
    for (const title of root.querySelectorAll(".nav-folder-title, .nav-file-title")) {
      const path = title.getAttribute("data-path");
      const ic = path && Object.hasOwn(icons, path) ? icons[path] : null;
      let el = title.querySelector(":scope > .compass-icon");
      // Ist Iconize noch an, zeichnet Compass nichts doppelt
      if (!ic || title.querySelector(":scope > .iconize-icon")) { if (el) el.remove(); continue; }
      const key = this.round + "|" + ic.icon + "|" + ic.color;
      if (el && el.getAttribute("data-compass-icon") === key) continue;
      if (!el) {
        el = root.ownerDocument.createElement("div");
        el.className = "compass-icon";
        el.setAttribute("aria-hidden", "true");
        const content = title.querySelector(":scope > .nav-folder-title-content, :scope > .nav-file-title-content");
        title.insertBefore(el, content || title.firstChild);
      }
      el.setAttribute("data-compass-icon", key);
      drawIcon(el, ic, this.plugin, path, title.classList.contains("nav-folder-title"));
    }
  }

  unload() {
    for (const [root, obs] of this.observers) {
      obs.disconnect();
      for (const el of root.querySelectorAll(".compass-icon")) el.remove();
    }
    this.observers.clear();
  }
}

// Übernahme aus Iconize; null, wenn Iconize nie eingerichtet war
async function importIconize(plugin) {
  const { app } = plugin;
  const file = normalizePath(app.vault.configDir + "/plugins/obsidian-icon-folder/data.json");
  if (!(await app.vault.adapter.exists(file))) return null;
  let data;
  try { data = JSON.parse(await app.vault.adapter.read(file)); } catch (e) { return { error: true }; }
  const { icons, skipped } = fromIconize(data, (p) => !!app.vault.getAbstractFileByPath(p));
  const store = plugin.settings.notes.icons;
  let added = 0;
  for (const [path, v] of Object.entries(icons)) if (!Object.hasOwn(store, path)) { store[path] = v; added++; }
  await plugin.saveSettings();
  return { added, skipped };
}

// Auswahl: Suche über alle Lucide-Symbole, Emoji einfügen, Farbe, Entfernen
class IconModal extends Modal {
  constructor(app, plugin, path, onDone) {
    super(app);
    this.plugin = plugin;
    this.path = path;
    this.onDone = onDone;
  }

  async set(ic) {
    const store = this.plugin.settings.notes.icons;
    if (ic) store[this.path] = storedIcon(ic);
    else delete store[this.path];
    await this.plugin.saveSettings();
  }

  onOpen() {
    const T = iconText();
    const store = this.plugin.settings.notes.icons;
    const current = Object.hasOwn(store, this.path) ? cleanIcon(store[this.path]) : null;
    let color = current ? current.color : "";
    const name = this.path.split("/").pop() || this.path;
    this.modalEl.addClass("cmp-icon-modal");
    this.setTitle(T.title(name));
    const input = this.contentEl.createEl("input", { cls: "cmp-icon-search", attr: { type: "search", placeholder: T.search, "aria-label": T.search, spellcheck: "false" } });
    this.contentEl.createEl("p", { cls: "setting-item-description", text: T.emojiHint });
    const grid = this.contentEl.createDiv({ cls: "cmp-icon-grid", attr: { role: "list" } });
    const choose = async (ic) => { await this.set(Object.assign(ic, { color: ic.kind === "lucide" ? color : "" })); this.close(); };
    const button = (ic, label) => {
      const b = grid.createEl("button", { cls: "cmp-icon-choice", attr: { type: "button", title: label, "aria-label": label, role: "listitem" } });
      if (current && current.icon === ic.icon) b.addClass("is-current");
      const box = b.createDiv({ cls: "compass-icon" });
      if (ic.kind === "emoji") box.setText(ic.icon);
      else setIcon(box, lucideId(ic.icon) || ic.icon);
      b.addEventListener("click", () => void choose(ic));
    };
    const ids = typeof getIconIds === "function"
      ? [...new Set(getIconIds().map((id) => id.replace(/^lucide-/, "")).filter((id) => ICON_NAME.test(id)))].sort() : ICON_LUCIDE;
    const show = () => {
      grid.empty();
      const q = input.value.trim();
      if (q && !/[A-Za-z]/.test(q)) {
        const ic = cleanIcon(q);
        if (ic) {
          const b = grid.createEl("button", { cls: "cmp-icon-emoji mod-cta", text: T.useEmoji(ic.icon), attr: { type: "button" } });
          b.addEventListener("click", () => void choose(ic));
        } else grid.createEl("p", { cls: "setting-item-description", text: T.none });
        return;
      }
      const word = q.toLowerCase();
      const found = word ? ids.filter((id) => id.includes(word)).slice(0, 120) : null;
      if (found && !found.length) { grid.createEl("p", { cls: "setting-item-description", text: T.none }); return; }
      for (const id of found || ICON_LUCIDE) button({ icon: id, kind: "lucide" }, id);
      if (!found) for (const e of ICON_EMOJIS) button({ icon: e, kind: "emoji" }, e);
    };
    input.addEventListener("input", show);
    show();
    const colorRow = new Setting(this.contentEl).setName(T.color).setDesc(T.colorDesc);
    colorRow.addColorPicker((c) => {
      c.colorPickerEl.setAttr("aria-label", T.color);
      c.setValue(color || "#7a7a7a").onChange(async (v) => {
        color = ownHex(v);
        if (current && current.kind === "lucide") await this.set(Object.assign({}, current, { color }));
      });
    });
    colorRow.addButton((b) => b.setButtonText(T.noColor).onClick(async () => {
      color = "";
      if (current && current.kind === "lucide") await this.set(Object.assign({}, current, { color: "" }));
    }));
    if (current) new Setting(this.contentEl).addButton((b) => b.setButtonText(T.remove).setWarning().onClick(async () => { await this.set(null); this.close(); }));
    window.setTimeout(() => input.focus(), 0);
  }

  onClose() {
    this.contentEl.empty();
    if (this.onDone) this.onDone();
  }
}

// Ordner oder Datei auswählen, danach das Symbol (Klasse erst beim Öffnen, wie in 07-neue-notizen.js)
function openIconPathModal(app, plugin, onDone) {
  class IconPathModal extends FuzzySuggestModal {
    getItems() { return app.vault.getAllLoadedFiles().filter((f) => f.path && f.path !== "/"); }
    getItemText(f) { return f.path; }
    onChooseItem(f) { new IconModal(app, plugin, f.path, onDone).open(); }
  }
  const m = new IconPathModal(app);
  m.setPlaceholder(iconText().pickPath);
  m.open();
}

// Abschnitt im Einstellungsreiter „Notizen“
function iconSettings(tab, containerEl) {
  const T = iconText();
  const plugin = tab.plugin;
  const s = plugin.settings.notes;
  const again = () => tab.display();
  new Setting(containerEl).setName(T.icons).setDesc(T.iconsDesc).setHeading();
  const icons = cleanIcons(s.icons);
  for (const path of Object.keys(icons).sort((a, b) => a.localeCompare(b, uiLang(), { numeric: true }))) {
    const row = new Setting(containerEl).setName(path);
    const box = row.nameEl.createDiv({ cls: "compass-icon cmp-icon-preview" });
    row.nameEl.prepend(box);
    drawIcon(box, icons[path], plugin, path, !!(plugin.app.vault.getAbstractFileByPath(path) || {}).children);
    row.addButton((b) => b.setButtonText(T.change).onClick(() => new IconModal(plugin.app, plugin, path, again).open()));
    row.addExtraButton((b) => b.setIcon("trash-2").setTooltip(T.remove).onClick(async () => {
      delete s.icons[path];
      await plugin.saveSettings();
      again();
    }));
  }
  new Setting(containerEl).setName(T.add).setDesc(T.addDesc)
    .addButton((b) => b.setButtonText(T.choose).onClick(() => openIconPathModal(plugin.app, plugin, again)));
  new Setting(containerEl).setName(T.fromIconize).setDesc(T.fromIconizeDesc)
    .addButton((b) => b.setButtonText(T.fromIconize).onClick(async () => {
      const r = await importIconize(plugin);
      new Notice(!r ? T.noIconize : r.error ? T.badIconize : T.imported(r.added, r.skipped), 8000);
      again();
    }));
}
