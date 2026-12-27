// Symbole für Ordner und Dateien (wie Iconize)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "dist", "main.js"), "utf8");
const theme = readFileSync(join(root, "theme", "Warm", "theme.css"), "utf8");
class Base { constructor() {} }
const obsidian = { Plugin: Base, MarkdownRenderChild: Base, PluginSettingTab: Base, Setting: Base, Modal: Base,
  MarkdownView: Base, Notice: Base, Platform: { isMobile: false }, setIcon() {} };
const lib = new Function("module", "require", src + "\nreturn { cleanIcon, cleanIcons, storedIcon, iconizeName, fromIconize, moveIcons, iconOn, iconSurface, contrast, NOTE_DEFAULTS, SIDE_LIGHT, SIDE_DARK };")({ exports: {} }, () => obsidian);

test("Symbole: Emoji oder Lucide-Name, alles andere zählt nicht", () => {
  assert.deepEqual(lib.cleanIcon("🧠"), { icon: "🧠", kind: "emoji", color: "" });
  assert.deepEqual(lib.cleanIcon({ icon: "book-open", color: "#C8A62D" }), { icon: "book-open", kind: "lucide", color: "#c8a62d" });
  assert.equal(lib.cleanIcon({ icon: "🧠", color: "#c8a62d" }).color, "", "Emojis ohne Farbe");
  assert.equal(lib.cleanIcon({ icon: "house", color: "red" }).color, "", "nur Hex-Farben");
  for (const bad of ["", "  ", "5", "99", "<img src=x>", "Book Open", "a\"b", "x".repeat(60), "🧠 Gehirn", "\u0000", null, undefined, { icon: 5 }, "javascript:alert(1)"])
    assert.equal(lib.cleanIcon(bad), null, JSON.stringify(bad));
  const map = JSON.parse('{"__proto__": {"icon": "🧠"}, "constructor": "🧠", "A": "🍃", "B": "<b>", "": "🧠"}');
  const clean = lib.cleanIcons(map);
  assert.deepEqual(Object.keys(clean), ["A"]);
  assert.equal(Object.getPrototypeOf(clean), Object.prototype, "kein verbogener Prototyp");
  assert.deepEqual(lib.storedIcon(lib.cleanIcon({ icon: "quote", color: "#c8a62d" })), { icon: "quote", color: "#c8a62d" });
  assert.equal(lib.NOTE_DEFAULTS.icons && typeof lib.NOTE_DEFAULTS.icons, "object");
});

test("Iconize: Namen, Farben und Pfade übernehmen", () => {
  assert.equal(lib.iconizeName("LiInbox"), "inbox");
  assert.equal(lib.iconizeName("LiBookOpen"), "book-open");
  assert.equal(lib.iconizeName("LiBarChart2"), "bar-chart-2");
  assert.equal(lib.iconizeName("LiMove3d"), "move-3d");
  const data = JSON.parse(`{"settings": {"fontSize": 16}, "10 Reflect": "🧠", "40 Quotes": {"iconName": "LiQuote", "iconColor": "#c8a62d"},
    "Home.md": {"iconName": "LiHome", "iconColor": "#202b40"}, "00 Inbox": "LiInbox", "Alt": "🍃", "30 Passion": "FaSword", "__proto__": "🧠", "X": {"iconName": "<svg>"}}`);
  const have = new Set(["10 Reflect", "40 Quotes", "Home.md", "00 Inbox", "30 Passion", "X", "__proto__"]);
  const { icons, skipped } = lib.fromIconize(data, (p) => have.has(p));
  assert.deepEqual(icons, { "10 Reflect": { icon: "🧠" }, "40 Quotes": { icon: "quote", color: "#c8a62d" }, "Home.md": { icon: "home", color: "#202b40" }, "00 Inbox": { icon: "inbox" } });
  assert.equal(skipped, 3, "Alt fehlt, Font Awesome, ungültig");
  assert.deepEqual(lib.fromIconize(null, () => true), { icons: {}, skipped: 0 });
});

test("Umbenennen und Löschen: Symbole ziehen mit, auch darunter", () => {
  const map = { "30 Passion": { icon: "⚔️" }, "30 Passion/Code": { icon: "code" }, "30 Passion Alt": { icon: "🍃" }, "Home.md": { icon: "house" } };
  assert.ok(lib.moveIcons(map, "30 Passion", "35 Passion"));
  assert.deepEqual(Object.keys(map).sort(), ["30 Passion Alt", "35 Passion", "35 Passion/Code", "Home.md"]);
  assert.ok(lib.moveIcons(map, "35 Passion", ""));
  assert.deepEqual(Object.keys(map).sort(), ["30 Passion Alt", "Home.md"]);
  assert.equal(lib.moveIcons(map, "Fehlt", "Neu"), false);
});

test("Symbolfarben bleiben lesbar: mindestens 3 : 1 zur Fläche, hell und dunkel", () => {
  const plugin = { settings: { notes: { ...lib.NOTE_DEFAULTS, folderThemes: { "40 Quotes": "sand" }, folderColors: { "99 System": { light: "#353330", dark: "#262524" } } } } };
  for (const [path, folder] of [["40 Quotes", true], ["99 System", true], ["Home.md", false], ["40 Quotes/_Quotes.md", false]]) {
    const bg = lib.iconSurface(plugin, path, folder);
    for (const color of ["#c8a62d", "#d0cd67", "#202b40", "#000000", "#ffffff"])
      for (const m of ["light", "dark"]) assert.ok(lib.contrast(lib.iconOn(color, bg[m]), bg[m]) >= 3, path + " " + color + " " + m);
  }
  assert.deepEqual(lib.iconSurface(plugin, "99 System", true), { light: "#353330", dark: "#262524" });
  assert.deepEqual(lib.iconSurface(plugin, "Home.md", false), { light: lib.SIDE_LIGHT, dark: lib.SIDE_DARK });
  assert.equal(lib.iconOn("#202b40", lib.SIDE_LIGHT), "#202b40", "lesbare Farben bleiben, wie sie sind");
});

test("Kein innerHTML in den Symbolen, nur Text und setIcon", () => {
  const part = readFileSync(join(root, "src", "07-ordnersymbole.js"), "utf8");
  assert.doesNotMatch(part, /innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function/);
});

test("Warm zeichnet die Symbole: Größe aus Style Settings", () => {
  assert.match(theme, /id: warm-icon-size/);
  assert.match(theme, /--compass-icon-size: var\(--warm-icon-size\)/);
});
