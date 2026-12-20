// Farbe pro Ordner und eingeklappte Eigenschaften
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "dist", "main.js"), "utf8");
const css = readFileSync(join(root, "styles.css"), "utf8");
class Base { constructor() {} }
const obsidian = { Plugin: Base, MarkdownRenderChild: Base, PluginSettingTab: Base, Setting: Base, Modal: Base,
  MarkdownView: Base, Notice: Base, Platform: { isMobile: false }, setIcon() {} };
const lib = new Function("module", "require", src + "\nreturn { noteTheme, folderTheme, quoteTheme, contrast, CursorGuard, THEMES, THEME_EN, NOTE_TEXT, NOTE_DEFAULTS, DEFAULTS, use: (p) => { PLUGIN = p; } };")({ exports: {} }, () => obsidian);
const plugin = (folderThemes, more = {}) => ({ settings: { ...lib.DEFAULTS, quotesFolder: "40 Quotes", categoryThemes: {}, ...more, notes: { ...lib.NOTE_DEFAULTS, folderThemes } } });

test("Ordnerfarbe: geht vor Vorlage und Block, gilt auch in Unterordnern", () => {
  const p = plugin({ "20 Connect": "salbei" });
  assert.equal(lib.noteTheme(p, { vorlage: "Person" }, "blau", "20 Connect/Contacts/Anna.md"), "salbei");
  assert.equal(lib.noteTheme(p, { vorlage: "Person" }, "blau", "10 Reflect/Anna.md"), "rose", "andere Ordner wie bisher");
  assert.equal(lib.noteTheme(p, {}, "blau", "10 Reflect/Anna.md"), "blau");
  assert.equal(lib.noteTheme(p, {}, "", "Home.md"), "sand", "ohne Ordner");
  assert.equal(lib.noteTheme(p, {}, "", undefined), "sand");
});

test("Ordnerfarbe: unbekannte Werte und Sondernamen zählen nicht", () => {
  for (const [map, path] of [[{ A: "pink" }, "A/x.md"], [{ A: "constructor" }, "A/x.md"], [{}, "constructor/x.md"], [{}, "__proto__/x.md"], [{ A: "blau" }, "A.md"], [{ A: "blau" }, "Ab/x.md"], [undefined, "A/x.md"]])
    assert.equal(lib.folderTheme(plugin(map), path), "", JSON.stringify([map, path]));
});

test("Ordnerfarbe: Zitatkarten, Kategorie geht vor", () => {
  lib.use(plugin({ "40 Quotes": "indigo" }, { quoteTheme: "blau", categoryThemes: { Poesie: "rose" } }));
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Quotes/a.md" }), "indigo");
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Poesie/a.md" }), "rose");
  lib.use(plugin({}, { quoteTheme: "blau" }));
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Quotes/a.md" }), "blau");
  assert.equal(lib.quoteTheme(null), "blau");
  lib.use(null);
});

test("Farbthemen: jedes hat Farben, Namen, Stile und genug Kontrast", () => {
  for (const k of Object.keys(lib.THEMES)) {
    const n = lib.NOTE_DEFAULTS;
    if (k !== "schwarz") assert.ok(lib.contrast(n[k + "Light"], n.textLight) >= 7, k + " hell");
    assert.ok(lib.contrast(n[k + "Dark"], n.textDark) >= 7, k + " dunkel");
    assert.ok(lib.NOTE_TEXT.en.themes[k] && lib.NOTE_TEXT.de.themes[k], k);
    for (const part of [".quote-card.is-" + k + " ", ".cmp-swatch.is-" + k + " "]) assert.ok(css.includes(part), part);
    if (k !== "sand") assert.ok(css.includes(".note-header.is-" + k + " "), k);
  }
  for (const v of Object.values(lib.THEME_EN)) assert.ok(lib.THEMES[v], v);
});

test("Eigenschaften: nur mit Schalter einklappen, auch wenn Obsidian die Funktion nicht hat", () => {
  const calls = [], view = { metadataEditor: { setCollapse: (...a) => calls.push(a) } };
  new lib.CursorGuard({ app: {}, settings: { foldProperties: false } }).fold(view);
  assert.deepEqual(calls, []);
  const on = new lib.CursorGuard({ app: {}, settings: { foldProperties: true } });
  on.fold(view); on.fold({}); on.fold({ metadataEditor: {} });
  assert.deepEqual(calls, [[true, false]]);
});

test("Eigenschaften: bleiben zu, auch wenn Obsidian sie beim Laden wieder aufklappt; ein Klick beendet es", () => {
  const frames = [], leaf = {};
  globalThis.window = { requestAnimationFrame: (f) => frames.push(f), setTimeout: () => 0, clearTimeout() {} };
  const view = new Base(); Object.assign(view, { file: { path: "a.md" }, leaf, metadataEditor: { collapsed: false, setCollapse(v) { this.collapsed = v; } } }); leaf.view = view;
  const g = new lib.CursorGuard({ app: { workspace: { iterateAllLeaves: (f) => f(leaf), getActiveViewOfType: () => view } }, settings: { foldProperties: true } });
  const meta = view.metadataEditor, frame = () => frames.splice(0).forEach((f) => f());
  g.foldAll(); assert.equal(meta.collapsed, true);
  meta.collapsed = false; frame(); assert.equal(meta.collapsed, true, "nach dem Laden wieder zu");
  g.foldAll(); g.opened(false); assert.equal(frames.length, 1, "weitere Meldungen starten nichts doppelt und brechen nichts ab");
  g.stop(); meta.collapsed = false; frame(); g.foldAll(); assert.equal(meta.collapsed, false, "nach einem Klick bleibt offen, was du öffnest");
  view.file = { path: "b.md" }; g.foldAll(); assert.equal(meta.collapsed, true, "nächste Notiz wieder zu");
  view.file = { path: "a.md" }; meta.collapsed = false; g.foldAll(); assert.equal(meta.collapsed, true, "zurück zur ersten: wieder zu");
  delete globalThis.window;
});
