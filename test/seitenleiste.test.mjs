// Ordnerfarben für die Seitenleiste und eigene Farben pro Ordner: Compass setzt Variablen, das Theme Warm liest sie
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "dist", "main.js"), "utf8");
const theme = readFileSync(join(root, "theme", "Warm", "theme.css"), "utf8");
const css = readFileSync(join(root, "styles.css"), "utf8");
class Base { constructor() {} }
const obsidian = { Plugin: Base, MarkdownRenderChild: Base, PluginSettingTab: Base, Setting: Base, Modal: Base,
  MarkdownView: Base, Notice: Base, Platform: { isMobile: false }, setIcon() {} };
const lib = new Function("module", "require", src + `
return { folderChar, folderColorVars, FOLDER_CHARS, ownColor, folderOwnColor, ownHeaderVars, darkFrom, inkOn, folderText,
  mixOklab, hexToOklab, oklabToHex, contrast, applyThemeChange, THEMES, NOTE_DEFAULTS, SIDE_LIGHT, SIDE_DARK };`)({ exports: {} }, () => obsidian);
const color = (k, own) => (own ? { light: own.light, dark: own.dark, inkLight: "#222", inkDark: "#eee" }
  : { light: lib.NOTE_DEFAULTS[k + "Light"], dark: lib.NOTE_DEFAULTS[k + "Dark"], inkLight: "#222", inkDark: "#eee" });
const L = (hex) => lib.hexToOklab(hex)[0];

test("Anfangszeichen: Ziffer oder Buchstabe, sonst nichts", () => {
  assert.equal(lib.folderChar("40 Quotes"), "4");
  assert.equal(lib.folderChar("Archiv"), "a");
  assert.equal(lib.folderChar("  Bücher"), "b");
  for (const bad of ["_assets", "Ärger", "🧠 Kopf", "", null, undefined, "\"] body{"]) assert.equal(lib.folderChar(bad), "", String(bad));
});

test("Variablen pro Zeichen; nicht vergebene werden geleert; fremde Themen zählen nicht", () => {
  const v = lib.folderColorVars({ "40 Quotes": "blau", "10 Reflect": "ocker", "_assets": "sand", "X": "<b>", "Y": "constructor" }, {}, color);
  assert.equal(v["--compass-fold-4-light"], "#9ab4e0");
  assert.equal(v["--compass-fold-4-dark"], "#2c3e5c");
  assert.equal(v["--compass-fold-1-ink-light"], "#222");
  assert.match(v["--compass-fold-4-text-light"], /^#[0-9a-f]{6}$/);
  assert.equal(v["--compass-fold-x-light"], "", "unbekanntes Thema");
  assert.equal(v["--compass-fold-y-light"], "", "Prototyp-Namen sind kein Thema");
  assert.equal(v["--compass-fold-0-light"], "");
  assert.equal(Object.keys(v).length, 36 * 6);
  assert.deepEqual(Object.values(lib.folderColorVars(null, null, color)).filter(Boolean), []);
});

test("Eigene Farbe pro Ordner: geht vor dem Thema, Ungültiges zählt nicht", () => {
  const v = lib.folderColorVars({ "40 Quotes": "blau", "80 Admin": "sand" },
    { "40 Quotes": { light: "#E6C98F" }, "80 Admin": { light: "red", dark: "#000000" }, "99 System": { light: "#cfd1d4", dark: "#30343a" }, "x": { light: "#ffffff\"; }" } }, color);
  assert.equal(v["--compass-fold-4-light"], "#e6c98f", "eigene Farbe, klein geschrieben");
  assert.equal(v["--compass-fold-4-dark"], lib.darkFrom("#e6c98f"), "dunkle abgeleitet");
  assert.equal(v["--compass-fold-8-light"], "#e3d9c6", "ungültige eigene Farbe: das Thema gilt");
  assert.equal(v["--compass-fold-9-light"], "#cfd1d4", "eigene Farbe auch ohne Thema");
  assert.equal(v["--compass-fold-9-dark"], "#30343a", "eigene dunkle bleibt");
  assert.equal(v["--compass-fold-x-light"], "", "nichts, was CSS sprengen könnte");
  assert.equal(lib.ownColor(null), null);
  assert.equal(lib.ownColor({ light: "#12345" }), null);
});

test("Abgeleitete dunkle Fläche: gleicher Farbton, so dunkel wie die Compass-Farben", () => {
  for (const light of ["#e6c98f", "#cdd3e4", "#f4c4ad", "#d9ef8f", "#cfd1d4", "#ffffff"]) {
    const dark = lib.darkFrom(light);
    assert.ok(Math.abs(L(dark) - 0.36) < 0.02, light + " → " + dark);
    assert.ok(lib.contrast(dark, "#eceae3") >= 7, "helle Schrift auf " + dark);
  }
});

test("Schrift: auf jeder Fläche und in der Seitenleiste mindestens 4,5 : 1", () => {
  const surfaces = ["#ffffff", "#000000", "#141414", "#ff5400", "#0058a3", "#c4f041", "#e6c98f", "#888888"];
  for (const bg of surfaces) assert.ok(lib.contrast(lib.inkOn(bg, "#222222"), bg) >= 4.5, "ink auf " + bg);
  const pairs = Object.keys(lib.THEMES).map((k) => [lib.NOTE_DEFAULTS[k + "Light"], lib.NOTE_DEFAULTS[k + "Dark"]])
    .concat(surfaces.map((s) => [s, lib.darkFrom(s)]));
  for (const [light, dark] of pairs) {
    const t = lib.folderText(light, dark);
    assert.ok(lib.contrast(t.textLight, lib.SIDE_LIGHT) >= 4.5, "hell " + light + " → " + t.textLight);
    assert.ok(lib.contrast(t.textDark, lib.SIDE_DARK) >= 4.5, "dunkel " + light + " → " + t.textDark);
  }
  // Farbig, nicht grau: der Farbton der Fläche bleibt in der Schrift
  const t = lib.folderText("#cdd3e4", lib.darkFrom("#cdd3e4"));
  const [, a, b] = lib.hexToOklab(t.textLight);
  assert.ok(Math.hypot(a, b) > 0.05, "Schrift für Unterordner trägt Farbe");
});

test("Notizkopf mit eigener Farbe: Variablen des Grundthemas am Element, Schrift lesbar", () => {
  const n = { ...lib.NOTE_DEFAULTS };
  const v = lib.ownHeaderVars("blau", { light: "#1c2440", dark: "#0b0e1a" }, n);
  assert.equal(v["--nh-blau-light"], "#1c2440");
  assert.ok(lib.contrast(v["--nh-text-light"], "#1c2440") >= 4.5, "dunkle Fläche im Hellen: helle Schrift");
  assert.equal(lib.ownHeaderVars("ocker", { light: "#ecdcb8", dark: "#493b1c" }, n)["--nh-text-light"], n.textLight);
  const p = { settings: { notes: { folderColors: { "10 Reflect": { light: "#cdd3e4" } } } } };
  assert.deepEqual(lib.folderOwnColor(p, "10 Reflect/Journal/Heute.md"), { light: "#cdd3e4", dark: lib.darkFrom("#cdd3e4") });
  assert.equal(lib.folderOwnColor(p, "10 Reflect"), null, "Datei im Hauptordner selbst ist kein Unterpfad");
  assert.equal(lib.folderOwnColor(p, "20 Connect/a.md"), null);
  assert.match(css, /\.note-header\.has-own-color \{ color: var\(--nh-text-light/);
});

test("Theme-Wechsel: angehakte Ordner verlieren auch ihre eigene Farbe", () => {
  const settings = { notes: { defaultTheme: "sand", folderThemes: { "10 Reflect": "ocker" }, templateThemes: {}, folderColors: { "10 Reflect": { light: "#cdd3e4" }, "20 Connect": { light: "#e8cdcf" } } } };
  lib.applyThemeChange(settings, "notes", "blau", { folders: ["10 Reflect"], templates: [] });
  assert.deepEqual(Object.keys(settings.notes.folderColors), ["20 Connect"]);
});

test("Warm liest jede Compass-Variable, Unterordner erben die Farbe, drei Stile", () => {
  for (const c of lib.FOLDER_CHARS) {
    assert.ok(theme.includes(`[data-path^="${c}" i]`), "Regel für " + c);
    for (const part of ["light", "text-light", "text-dark"]) assert.ok(theme.includes(`var(--compass-fold-${c}-${part},`), part + " für " + c);
  }
  assert.match(theme, /\.nav-folder-children \.nav-folder-title[^{]*\{[^}]*\{ color: var\(--warm-fold-text\); \}|\.nav-folder-children \.nav-folder-title,\n[^{]*\{ color: var\(--warm-fold-text\); \}/);
  for (const v of ["warm-folders-tint", "warm-folders-frame", "warm-folders-bar", "warm-folders-off"]) assert.ok(theme.includes("value: " + v), v);
  assert.match(theme, /\.nn-navitem\.nn-folder\[data-level="1"\]/);
  // Fallback-Schriftfarben im Theme sind lesbar
  for (const m of theme.matchAll(/--compass-fold-\w-text-light, (#[0-9a-f]{6})\); --warm-fold-text-dark: var\(--compass-fold-\w-text-dark, (#[0-9a-f]{6})\)/g)) {
    assert.ok(lib.contrast(m[1], lib.SIDE_LIGHT) >= 4.5 && lib.contrast(m[2], lib.SIDE_DARK) >= 4.5, m[0]);
  }
  assert.match(theme, /color-mix\(in srgb, var\(--callout-color\)/, "Callouts mit Hex-Farben");
  assert.doesNotMatch(theme, /rgba\(var\(--callout-color\)/);
});

test("Warm: ein Akzent zieht sich durch, lesbar auf Papier und auf Dunkel", () => {
  assert.match(theme, /id: warm-accent\n[\s\S]*?format: hsl-split/, "Akzent in Style Settings, für Obsidians --accent-h/s/l");
  assert.match(theme, /--accent-h: var\(--warm-accent-h\) !important;/);
  assert.equal((theme.match(/--warm-link: hsl\(var\(--accent-h\), var\(--accent-s\), var\(--accent-l\)\);/g) || []).length, 2, "Links folgen dem Akzent, hell und dunkel");
  for (const v of ["--callout-info", "--callout-default", "--list-marker-color", "--caret-color"]) assert.match(theme, new RegExp(v + ": [^;]*accent"), v);
  assert.match(theme, /\.callout\[data-callout="focus"\] \{ --callout-color: hsl\(var\(--accent-h\)/);
  assert.doesNotMatch(theme, /--accent-h: 1[79] !important/, "kein zweiter (brauner) Akzent mehr");
  assert.doesNotMatch(theme, /#005a96|#8ec5f0/i, "kein zweites Blau für Links");
  // Standardwerte: Tannengrün hell und dunkel, mindestens 4,5 : 1 zum Hintergrund und zur Schrift darauf
  assert.ok(lib.contrast("#2f5e4e", "#faf4eb") >= 4.5 && lib.contrast("#2f5e4e", "#ffffff") >= 4.5);
  assert.ok(lib.contrast("#8dbfa8", "#222222") >= 4.5 && lib.contrast("#8dbfa8", "#1b1b1b") >= 4.5);
});
