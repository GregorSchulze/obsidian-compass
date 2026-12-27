

// ---------- Vorlage in neue Notizen ----------
// Legst du eine Notiz in einem Ordner an, bekommt sie die Vorlage aus den Ordnerregeln von Templater („Folder templates“).
// Unterordner ohne eigene Regel erben die des Oberordners. Liegt die Notiz in keinem Ordner, fragt Compass nach der Vorlage.
// Sicherheit: Compass füllt nur leere Notizen, die du gerade auf diesem Gerät angelegt hast und die offen sind.
// Inhalte neuer Dateien (Web Clipper, Importe, Sync) führt es nie aus. Code läuft nur aus deinen eigenen Vorlagen,
// und nur über Templater. Darum braucht es Templaters Schalter „Trigger Templater on new file creation“ nicht:
// Der führt Befehle in jeder neuen Datei aus, auch in Web-Clips.
const NEW_NOTE_TEXT = {
  de: {
    choose: "Vorlage für die neue Notiz", none: "Ohne Vorlage", insert: "einfügen", empty: "leer lassen",
    failed: (name) => "Compass: Die Vorlage „" + name + "“ ließ sich nicht einfügen.",
  },
  en: {
    choose: "Template for the new note", none: "No template", insert: "insert", empty: "leave empty",
    failed: (name) => "Compass: the template “" + name + "” couldn’t be inserted.",
  },
};
const newNoteText = () => NEW_NOTE_TEXT[uiLang()];
// Wann nach dem Anlegen nachgesehen wird (ms): Obsidian öffnet die Notiz, Templater hat bis etwa 300 ms Vorrang
const NEW_NOTE_CHECKS = [350, 700, 1200, 2000];
// Ältere Dateien nie anfassen, etwa wenn sie per Sync ankommen
const NEW_NOTE_MAX_AGE = 15000;
const pause = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

const cleanFolder = (p) => String(p == null ? "" : p).trim().replace(/^\/+|\/+$/g, "");
const parentOf = (path) => { const i = String(path).lastIndexOf("/"); return i < 0 ? "" : path.slice(0, i); };
const insideFolder = (path, folder) => { const f = cleanFolder(folder); return !!f && (path === f || path.startsWith(f + "/")); };

// Was eine neue Notiz bekommt: { kind: "template", path } | { kind: "ask" } | { kind: "none" }.
// opts.rules: Templater-Regeln [{ folder, template }], opts.ignore: Ordner ohne Vorlagen,
// opts.templates: Vorlagenordner, opts.root: "ask", "" (leer) oder Pfad einer Vorlage für Notizen ohne Ordner
function newNoteDecision(filePath, opts = {}) {
  const none = { kind: "none" };
  const folder = parentOf(cleanFolder(filePath));
  const ignore = [].concat(opts.ignore || [], opts.templates || []);
  if (ignore.some((f) => insideFolder(folder, f))) return none;
  if (!folder) {
    if (opts.root === "ask") return { kind: "ask" };
    return opts.root ? { kind: "template", path: String(opts.root) } : none;
  }
  const rules = (Array.isArray(opts.rules) ? opts.rules : []).filter((r) => r && typeof r.template === "string" && r.template.trim());
  // Vom Ordner der Notiz nach oben; „/“ ist in Templater der ganze Vault und gilt zuletzt
  for (let p = folder; p; p = parentOf(p)) {
    const hit = rules.find((r) => typeof r.folder === "string" && cleanFolder(r.folder) === p);
    if (hit) return { kind: "template", path: hit.template.trim() };
  }
  const all = rules.find((r) => r.folder === "/");
  return all ? { kind: "template", path: all.template.trim() } : none;
}

// Vorlagendatei zu einem Pfad aus den Regeln, mit oder ohne „.md“
function templateFile(app, path) {
  const p = normalizePath(String(path || ""));
  const f = app.vault.getAbstractFileByPath(p) || app.vault.getAbstractFileByPath(p + ".md");
  return f && f.extension === "md" ? f : null;
}

// Auswahl der Vorlage für eine Notiz ohne Ordner: Suchfeld mit allen Vorlagen, darunter „Ohne Vorlage“
function chooseTemplate(app, files, onChoose) {
  const T = newNoteText();
  const NONE = { none: true };
  class TemplateChoice extends FuzzySuggestModal {
    getItems() { return [...files, NONE]; }
    getItemText(item) { return item === NONE ? T.none : templateKey(item.basename); }
    onChooseItem(item) { if (item !== NONE) onChoose(item); }
  }
  const modal = new TemplateChoice(app);
  modal.setPlaceholder(T.choose);
  modal.setInstructions([{ command: "↵", purpose: T.insert }, { command: "esc", purpose: T.empty }]);
  modal.open();
}

class NewNoteTemplates {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
  }

  load() {
    // Erst nach dem Laden: Beim Start meldet Obsidian jede vorhandene Datei als „neu“
    this.app.workspace.onLayoutReady(() => {
      this.plugin.registerEvent(this.app.vault.on("create", (file) => { void this.created(file); }));
    });
  }

  templater() {
    const tp = this.app.plugins && this.app.plugins.plugins && this.app.plugins.plugins["templater-obsidian"];
    return tp && tp.settings ? tp : null;
  }

  // Fügt Templater auf diesem Gerät selbst Vorlagen in neue Dateien ein? Dann lässt Compass ihm die Ordner.
  templaterTriggers(tp) {
    if (!tp) return false;
    const st = tp.settings;
    if (st.trigger_on_file_creation === true) return true; // ältere Fassungen speicherten den Schalter in den Einstellungen
    let local = null;
    try { local = typeof this.app.loadLocalStorage === "function" ? this.app.loadLocalStorage("templater-local-settings") : null; } catch (e) { local = null; }
    if (typeof local === "string") { try { local = JSON.parse(local); } catch (e) { local = null; } }
    return !!(local && local.trigger_on_file_creation) && st.trigger_on_file_creation_mode !== "none";
  }

  templatesFolder() {
    const tp = this.templater();
    return cleanFolder(this.plugin.settings.notes.templateFolder || (tp && tp.settings.templates_folder) || "");
  }

  // Vorlagen zur Auswahl: Markdown-Dateien direkt im Vorlagenordner, nach Namen
  templateList() {
    const folder = this.templatesFolder();
    if (!folder) return [];
    return this.app.vault.getMarkdownFiles().filter((f) => parentOf(f.path) === folder)
      .sort((a, b) => templateKey(a.basename).localeCompare(templateKey(b.basename), uiLang(), { numeric: true }));
  }

  rules() {
    const tp = this.templater();
    const st = tp ? tp.settings : {};
    return {
      rules: Array.isArray(st.folder_templates) ? st.folder_templates : [],
      ignore: (Array.isArray(st.ignore_folders_on_creation) ? st.ignore_folders_on_creation : []).map((x) => x && x.folder).filter(Boolean),
      templates: [this.templatesFolder(), cleanFolder(st.templates_folder || "")].filter(Boolean),
    };
  }

  isOpen(file) {
    let open = false;
    this.app.workspace.iterateAllLeaves((leaf) => { if (leaf.view && leaf.view.file === file) open = true; });
    return open;
  }

  async isEmpty(file) {
    if (this.app.vault.getAbstractFileByPath(file.path) !== file) return false;
    const tp = this.templater();
    const pending = tp && tp.templater && tp.templater.files_with_pending_templates;
    if (pending && typeof pending.has === "function" && pending.has(file.path)) return false;
    return !(await this.app.vault.read(file)).trim();
  }

  async created(file) {
    const s = this.plugin.settings.notes;
    if (!s.newNoteTemplates || !file || file.extension !== "md" || !file.stat) return;
    if (file.stat.size > 0 || (file.stat.ctime && Date.now() - file.stat.ctime > NEW_NOTE_MAX_AGE)) return;
    let waited = 0;
    for (const at of NEW_NOTE_CHECKS) {
      await pause(at - waited);
      waited = at;
      if (!(await this.isEmpty(file))) return;
      if (!this.isOpen(file)) continue;
      const decision = newNoteDecision(file.path, Object.assign(this.rules(), { root: s.rootTemplate }));
      if (decision.kind === "ask") {
        const list = this.templateList();
        if (list.length) chooseTemplate(this.app, list, (tf) => { void this.apply(file, tf); });
      } else if (decision.kind === "template" && !this.templaterTriggers(this.templater())) {
        const tf = templateFile(this.app, decision.path);
        if (tf) await this.apply(file, tf);
      }
      return;
    }
  }

  // Vorlage einfügen, aber nur in eine noch leere Notiz. Mit Templater, sonst nur Datum und Titel.
  async apply(file, tf) {
    try {
      if (!(await this.isEmpty(file))) return;
      const tp = this.templater();
      if (tp && tp.templater && typeof tp.templater.write_template_to_file === "function") {
        await tp.templater.write_template_to_file(tf, file);
        return;
      }
      const raw = await this.app.vault.read(tf);
      await this.app.vault.process(file, (cur) => (cur.trim() ? cur : fillTemplate(raw, file.basename)));
      if (this.plugin.cursorGuard) this.plugin.cursorGuard.opened(true);
    } catch (e) {
      console.error("Compass: Vorlage", e);
      new Notice(newNoteText().failed(templateKey(tf.basename)));
    }
  }
}
