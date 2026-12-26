// Zweites Layout (Avenir Next), Ausrichtung und Absätze in Zitaten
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
const lib = new Function("module", "require", src + "\nreturn { alignOf, layoutOf, cardClass, quoteParas, cleanQuote, DEFAULTS, SHARE_TEXT, PROP_EN };")({ exports: {} }, () => obsidian);

test("Ausrichtung: bekannte Wörter auf Deutsch und Englisch, sonst leer", () => {
  for (const [v, want] of [["left", "left"], ["Rechts", "right"], ["right", "right"], ["center", "center"], ["centre", "center"], ["mittig", "center"],
    ["Zentriert", "center"], [" rechtsbündig ", "right"], [["right"], "right"]]) assert.equal(lib.alignOf(v), want, String(v));
  for (const bad of ["", null, undefined, "justify", "constructor", "__proto__", "toString", 3]) assert.equal(lib.alignOf(bad), "", String(bad));
  assert.equal(lib.PROP_EN.ausrichtung, "align");
});

test("Layout: nur classic oder avenir", () => {
  assert.equal(lib.layoutOf("avenir"), "avenir");
  for (const v of ["classic", "", undefined, "montserrat", "constructor"]) assert.equal(lib.layoutOf(v), "classic", String(v));
  assert.equal(lib.DEFAULTS.quoteLayout, "classic");
  assert.equal(lib.DEFAULTS.quoteAlign, "left");
});

test("Kartenklassen: Thema, dazu Layout und Ausrichtung; das Zitat schlägt die Einstellung", () => {
  assert.equal(lib.cardClass("blau", {}), "quote-card is-blau");
  assert.equal(lib.cardClass("sand", { layout: "avenir", align: "right" }), "quote-card is-sand is-layout-avenir is-align-right");
  assert.equal(lib.cardClass("mokka", { align: "center" }), "quote-card is-mokka is-align-center");
  assert.equal(lib.cardClass("", { layout: "<b>", align: "x\" onclick=\"" }), "quote-card is-custom", "fremde Werte landen nie in der Klasse");
});

test("Absätze: eine Leerzeile trennt, ein Zeilenumbruch bleibt im Absatz", () => {
  assert.deepEqual(lib.quoteParas("Eins"), ["Eins"]);
  assert.deepEqual(lib.quoteParas("Zeile 1\nZeile 2"), ["Zeile 1\nZeile 2"]);
  assert.deepEqual(lib.quoteParas("A\n\nB"), ["A", "B"]);
  assert.deepEqual(lib.quoteParas("A\n  \n\n B"), ["A", "B"], "Leerzeilen mit Leerzeichen und mehrere Leerzeilen zählen als ein Absatz");
  assert.deepEqual(lib.quoteParas(lib.cleanQuote("A  b\n\n\n\nC\nd ")), ["A b", "C\nd"]);
  assert.deepEqual(lib.quoteParas(null), [""]);
});

test("Teilen-Dialog: Texte für Ausrichtung und Schrift in beiden Sprachen", () => {
  for (const lang of ["de", "en"]) for (const k of ["align", "alignLeft", "alignRight", "centered", "layout"]) assert.ok(lib.SHARE_TEXT[lang][k], lang + "." + k);
});

test("CSS: Avenir Next nur aus dem System (local), nichts aus dem Netz; Absätze und Ausrichtung", () => {
  const faces = css.match(/@font-face\s*{[^}]*}/g) || [];
  const avenir = faces.filter((f) => f.includes("Compass Avenir"));
  assert.equal(avenir.length, 6);
  for (const f of avenir) {
    assert.match(f, /src:\s*local\(/);
    assert.doesNotMatch(f, /url\(/, "keine Datei, kein Download");
  }
  assert.match(css, /\.quote-card \.quote-card-para \+ \.quote-card-para\s*{\s*margin-top: 0\.7em;/);
  assert.match(css, /\.quote-card\.is-align-right \.quote-card-head\s*{\s*flex-direction: row-reverse;/);
  assert.match(css, /\.quote-card\.is-layout-avenir \.quote-card-text,/);
});
