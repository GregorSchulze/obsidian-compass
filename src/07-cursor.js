// ---------- Cursor beim Öffnen ----------
// Obsidian setzt den Cursor beim Öffnen in die erste Zeile nach den Eigenschaften. Steht dort ein Compass-Block,
// zeigt die Live-Vorschau seinen Code statt der Karte. Auch Plugins, die sich die letzte Stelle merken, setzen ihn
// dorthin zurück. Der Wächter rückt den Cursor dann in die Zeile unter dem Block, aber nur direkt nach dem Öffnen:
// Sobald du klickst oder tippst, greift er nicht mehr ein, damit der Block bearbeitbar bleibt.
const COMPASS_BLOCKS = ["quote-card", "quote-rotator", "home-dashboard", "note-header", "note-footer"];
// Mehrmals prüfen (ms): Inhalt, gemerkte Cursor-Stellen und Vorlagen kommen kurz nach dem Öffnen
const CURSOR_CHECKS = [0, 40, 130, 220, 350, 600];

// Zeile, in die der Cursor ausweicht, oder -1, wenn er bleiben kann oder es keine freie Zeile gibt
function cursorEscape(lines, line) {
  let start = 0;
  if (/^---\s*$/.test(lines[0] || "")) {
    const end = lines.findIndex((l, i) => i > 0 && /^---\s*$/.test(l));
    if (end > 0) start = end + 1;
  }
  // In den Eigenschaften zählt die erste Zeile danach: Sie sind ausgeblendet oder eigene Felder
  const at = Math.max(line, start);
  const inside = new Array(lines.length).fill(false);
  let fence = null;
  for (let i = start; i < lines.length; i++) {
    const m = lines[i].match(/^\s{0,3}(`{3,}|~{3,})\s*(\S*)/);
    if (!fence) {
      if (m) fence = { mark: m[1], ours: COMPASS_BLOCKS.includes(m[2]) };
      if (fence) inside[i] = fence.ours;
      continue;
    }
    inside[i] = fence.ours;
    if (m && !m[2] && m[1][0] === fence.mark[0] && m[1].length >= fence.mark.length) fence = null;
  }
  if (!inside[at]) return -1;
  for (let i = at + 1; i < lines.length; i++) if (!inside[i]) return i;
  for (let i = at - 1; i >= start; i--) if (!inside[i]) return i;
  return -1;
}

// Kümmert sich ums Öffnen einer Notiz: Cursor aus dem Block und, wenn gewünscht, Eigenschaften einklappen.
// „file-open“ kommt oft, bevor Obsidian den Inhalt lädt und dabei den zuletzt gemerkten Zustand wiederherstellt.
// Deshalb wird nach dem Öffnen eine Weile nachgesehen, bis du klickst oder tippst.
const FOLD_MS = 2500;
class CursorGuard {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.seen = new WeakMap();
    this.folded = new WeakMap();
    this.timers = [];
    this.run = {};
  }

  load() {
    const ws = this.app.workspace;
    const look = () => { this.foldAll(); this.opened(false); };
    // Nach einem Neustart lädt Obsidian offene Tabs verzögert, das meldet nur „layout-change“
    for (const event of ["file-open", "active-leaf-change", "layout-change"]) this.plugin.registerEvent(ws.on(event, look));
    // Templater meldet, wenn eine neue Notiz ihre Vorlage bekommen hat
    this.plugin.registerEvent(ws.on("templater:new-note-from-template", () => this.opened(true)));
    ws.onLayoutReady(look);
    this.plugin.onEachWindow((doc) => {
      for (const type of ["pointerdown", "keydown"]) this.plugin.registerDomEvent(doc, type, () => this.stop(), { capture: true });
    });
    this.plugin.register(() => this.stop());
  }

  stop() {
    this.run = {};
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
  }

  // Je Tab und Notiz nur einmal: Beim Wechsel zwischen offenen Tabs bleibt der Cursor, wo er war
  opened(force) {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view || !view.file || !view.leaf) return;
    const path = view.file.path;
    if (!force && this.seen.get(view.leaf) === path) return;
    this.seen.set(view.leaf, path);
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
    if (force) this.keepFolded(view, path);
    if (this.plugin.settings.cursorGuard === false) return;
    this.timers = CURSOR_CHECKS.map((ms) => window.setTimeout(() => this.check(view, path), ms));
  }

  // Alle sichtbaren Notizen, auch nebeneinander geöffnete; je Tab und Notiz einmal
  foldAll() {
    if (this.plugin.settings.foldProperties !== true) return;
    this.app.workspace.iterateAllLeaves((leaf) => {
      const view = leaf.view;
      if (!(view instanceof MarkdownView) || !view.file || this.folded.get(leaf) === view.file.path) return;
      this.folded.set(leaf, view.file.path);
      this.keepFolded(view, view.file.path);
    });
  }

  // In jedem Bild nachsehen, damit die offenen Eigenschaften gar nicht erst aufblitzen. stop() beendet es.
  keepFolded(view, path) {
    if (this.plugin.settings.foldProperties !== true) return;
    const run = this.run;
    const until = Date.now() + FOLD_MS;
    const step = () => {
      if (this.run !== run || !view.file || view.file.path !== path) return;
      this.fold(view);
      if (Date.now() < until) window.requestAnimationFrame(step);
    };
    step();
  }

  // Aufklappen geht wie immer mit einem Klick auf die Überschrift; gemerkt wird hier nichts.
  // metadataEditor ist keine offizielle Schnittstelle, deshalb vorher prüfen
  fold(view) {
    const meta = view.metadataEditor;
    if (this.plugin.settings.foldProperties === true && meta && meta.collapsed !== true && typeof meta.setCollapse === "function") meta.setCollapse(true, false);
  }

  check(view, path) {
    if (!view.file || view.file.path !== path || view.getMode() !== "source") return;
    if ((view.getState() || {}).source === true) return; // Quelltextmodus: dort ist Code gewollt
    const editor = view.editor;
    const lines = editor.getValue().split("\n");
    const to = cursorEscape(lines, editor.getCursor("head").line);
    if (to < 0 || cursorEscape(lines, editor.getCursor("anchor").line) !== to) return;
    // Ohne Scrollen, damit die Notiz oben stehen bleibt; setCursor würde die Zeile ins Bild holen
    const pos = { line: to, ch: 0 };
    if (editor.cm && typeof editor.cm.dispatch === "function") editor.cm.dispatch({ selection: { anchor: editor.posToOffset(pos) } });
    else editor.setCursor(pos);
  }
}
