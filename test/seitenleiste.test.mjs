// Ordnerfarben für die Seitenleiste: Compass setzt Variablen, das Theme Warm liest sie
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
const lib = new Function("module", "require", src + "\nreturn { folderChar, folderColorVars, FOLDER_CHARS };")({ exports: {} }, () => obsidian);
const color = (k) => ({ light: k + "-l", dark: k + "-d", inkLight: "#222", inkDark: "#eee" });

test("Anfangszeichen: Ziffer oder Buchstabe, sonst nichts", () => {
  assert.equal(lib.folderChar("40 Quotes"), "4");
  assert.equal(lib.folderChar("Archiv"), "a");
  assert.equal(lib.folderChar("  Bücher"), "b");
  for (const bad of ["_assets", "Ärger", "🧠 Kopf", "", null, undefined, "\"] body{"]) assert.equal(lib.folderChar(bad), "", String(bad));
});

test("Variablen pro Zeichen; nicht vergebene werden geleert; fremde Themen zählen nicht", () => {
  const v = lib.folderColorVars({ "40 Quotes": "blau", "10 Reflect": "ocker", "_assets": "sand", "X": "<b>", "Y": "constructor" }, color);
  assert.equal(v["--compass-fold-4-light"], "blau-l");
  assert.equal(v["--compass-fold-4-dark"], "blau-d");
  assert.equal(v["--compass-fold-1-ink-light"], "#222");
  assert.equal(v["--compass-fold-x-light"], "", "unbekanntes Thema");
  assert.equal(v["--compass-fold-y-light"], "", "Prototyp-Namen sind kein Thema");
  assert.equal(v["--compass-fold-0-light"], "");
  assert.equal(Object.keys(v).length, 36 * 4);
  assert.deepEqual(Object.values(lib.folderColorVars(null, color)).filter(Boolean), []);
});

test("Warm liest jede Compass-Variable und hat für jedes Zeichen eine eigene Farbe", () => {
  for (const c of lib.FOLDER_CHARS) {
    assert.ok(theme.includes(`[data-path^="${c}" i]`), "Regel für " + c);
    assert.ok(theme.includes(`var(--compass-fold-${c}-light,`), "Compass-Farbe für " + c);
  }
  assert.match(theme, /warm-folders-tint/);
  assert.match(theme, /\.nn-navitem\.nn-folder\[data-level="1"\]/);
  assert.match(theme, /color-mix\(in srgb, var\(--callout-color\)/, "Callouts mit Hex-Farben");
  assert.doesNotMatch(theme, /rgba\(var\(--callout-color\)/);
});
