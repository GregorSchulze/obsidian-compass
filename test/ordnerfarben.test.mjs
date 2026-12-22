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
const lib = new Function("module", "require", src + "\nreturn { noteTheme, folderTheme, quoteTheme, themeOverrides, applyThemeChange, cleanQuote, contrast, CursorGuard, THEMES, THEME_EN, NOTE_TEXT, NOTE_DEFAULTS, DEFAULTS, use: (p) => { PLUGIN = p; } };")({ exports: {} }, () => obsidian);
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

test("Zitatkarten: folgen dem Zitat-Thema in jedem Ordner, Kategorie geht vor, Ordnerfarben nicht", () => {
  lib.use(plugin({ "40 Quotes": "indigo", "10 Reflect": "ocker" }, { quoteTheme: "mono", categoryThemes: { Poesie: "rose" } }));
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Quotes/a.md" }), "mono");
  assert.equal(lib.quoteTheme({ path: "10 Reflect/Journal/b.md" }), "mono");
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Poesie/a.md" }), "rose");
  lib.use(plugin({}, { quoteTheme: "blau" }));
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Quotes/a.md" }), "blau");
  assert.equal(lib.quoteTheme(null), "blau");
  lib.use(null);
});

test("Theme-Wechsel: zeigt Ordner, Vorlagen und Kategorien mit eigener Farbe; nur Angehakte folgen dem neuen Thema", () => {
  const p = plugin({ "40 Quotes": "blau", "10 Reflect": "ocker", "20 Connect": "gibtsnicht" }, { quoteTheme: "blau", categoryThemes: { Poesie: "rose", Memes: "custom" } });
  p.settings.notes.templateThemes = { Journal: "ocker", Buch: "blau" };
  const g = lib.themeOverrides(p.settings, "notes");
  assert.deepEqual(g.map((x) => [x.group, x.items.map((i) => i.key + ":" + i.theme)]),
    [["folders", ["10 Reflect:ocker", "40 Quotes:blau"]], ["templates", ["Buch:blau", "Journal:ocker"]]]);
  assert.deepEqual(lib.themeOverrides(p.settings, "quotes")[0].items.map((i) => i.key), ["Memes", "Poesie"]);
  lib.applyThemeChange(p.settings, "notes", "schiefer", { folders: ["40 Quotes"], templates: ["Buch", "Journal"] });
  assert.equal(p.settings.notes.defaultTheme, "schiefer");
  assert.deepEqual(p.settings.notes.folderThemes, { "10 Reflect": "ocker", "20 Connect": "gibtsnicht" });
  assert.deepEqual(p.settings.notes.templateThemes, {});
  lib.use(p);
  assert.equal(lib.noteTheme(p, {}, "", "40 Quotes/a.md"), "schiefer", "angehakter Ordner folgt");
  assert.equal(lib.noteTheme(p, {}, "", "10 Reflect/a.md"), "ocker", "nicht angehakt bleibt");
  lib.applyThemeChange(p.settings, "quotes", "mono", { categories: [] });
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Quotes/a.md" }), "mono");
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Poesie/a.md" }), "rose");
  lib.applyThemeChange(p.settings, "quotes", "teal", { categories: ["Poesie"] });
  assert.equal(lib.quoteTheme({ path: "40 Quotes/Poesie/a.md" }), "teal");
  const none = plugin({}); none.settings.notes.templateThemes = {};
  assert.equal(lib.themeOverrides(none.settings, "notes").length, 0, "ohne eigene Farben keine Auswahl");
  assert.equal(lib.themeOverrides(plugin({}).settings, "notes")[0].group, "templates", "Vorlagen der Einrichtung zählen mit");
  lib.use(null);
});

test("Zitattext: eigene Zeilenumbrüche bleiben, Leerzeichen werden aufgeräumt", () => {
  assert.equal(lib.cleanQuote("  Erste   Zeile \n zweite\tZeile  "), "Erste Zeile\nzweite Zeile");
  assert.equal(lib.cleanQuote("a\r\nb\n\n\n\nc"), "a\nb\n\nc");
  assert.equal(lib.cleanQuote("\n\n eins \n"), "eins");
  assert.equal(lib.cleanQuote(null), "");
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
