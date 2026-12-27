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
const lib = new Function("module", "require", src + "\nreturn { alignOf, layoutOf, ruleOf, isBold, cardClass, cardLook, quoteParas, quoteRuns, quotePlain, metaAlpha, contrast, cleanQuote, quoteFit, quoteCols, fitQuote, DEFAULTS, SHARE_TEXT, PROP_EN, THEMES, NOTE_DEFAULTS };")({ exports: {} }, () => obsidian);

test("Ausrichtung: bekannte Wörter auf Deutsch und Englisch, sonst leer", () => {
  for (const [v, want] of [["left", "left"], ["Rechts", "right"], ["right", "right"], ["center", "center"], ["centre", "center"], ["mittig", "center"],
    ["Zentriert", "center"], [" rechtsbündig ", "right"], [["right"], "right"]]) assert.equal(lib.alignOf(v), want, String(v));
  for (const bad of ["", null, undefined, "justify", "constructor", "__proto__", "toString", 3]) assert.equal(lib.alignOf(bad), "", String(bad));
  assert.equal(lib.PROP_EN.ausrichtung, "align");
});

test("Design: classic, avenir oder pairing", () => {
  assert.equal(lib.layoutOf("avenir"), "avenir");
  assert.equal(lib.layoutOf("pairing"), "pairing");
  for (const v of ["classic", "", undefined, "montserrat", "constructor"]) assert.equal(lib.layoutOf(v), "classic", String(v));
  assert.equal(lib.DEFAULTS.quoteLayout, "classic");
  assert.equal(lib.DEFAULTS.quoteAlign, "left");
});

test("Kartenklassen: Thema, dazu Layout und Ausrichtung; das Zitat schlägt die Einstellung", () => {
  assert.equal(lib.cardClass("blau", {}), "quote-card is-blau");
  assert.equal(lib.cardClass("sand", { layout: "avenir", align: "right" }), "quote-card is-sand is-layout-avenir is-align-right");
  assert.equal(lib.cardClass("mokka", { align: "center" }), "quote-card is-mokka is-align-center");
  assert.equal(lib.cardClass("", { layout: "<b>", align: "x\" onclick=\"", rule: "<i>", bold: "ja" }), "quote-card is-custom", "fremde Werte landen nie in der Klasse");
  assert.equal(lib.cardClass("blau", { layout: "pairing", bold: true, rule: "both" }), "quote-card is-blau is-layout-pairing is-bold has-rule-above has-rule-below");
  assert.equal(lib.cardClass("blau", { rule: "below" }), "quote-card is-blau has-rule-below");
  assert.equal(lib.cardClass("blau", { bold: false }), "quote-card is-blau");
});

test("Stärke und Striche: nur bekannte Werte", () => {
  for (const v of ["600", "700", 700]) assert.equal(lib.isBold(v), true, String(v));
  for (const v of ["400", "500", "", undefined, "bold"]) assert.equal(lib.isBold(v), false, String(v));
  for (const v of ["none", "above", "below", "both"]) assert.equal(lib.ruleOf(v), v);
  for (const v of ["", "oben", "constructor", null]) assert.equal(lib.ruleOf(v), "none", String(v));
  assert.equal(lib.DEFAULTS.quoteRule, "none");
  assert.deepEqual(lib.cardLook({}), { layout: "classic", align: "left", bold: false, rule: "none" });
});

test("Akzente: *Wort* und **Wort**, sonst bleibt der Text, wie er ist", () => {
  assert.deepEqual(lib.quoteRuns("formt uns *leiser*, als"), [
    { text: "formt uns ", accent: false, mark: 0 }, { text: "leiser", accent: true, mark: 1 }, { text: ", als", accent: false, mark: 0 }]);
  assert.deepEqual(lib.quoteRuns("**ganz** neu"), [{ text: "ganz", accent: true, mark: 2 }, { text: " neu", accent: false, mark: 0 }]);
  for (const t of ["5 * 3 * 2", "ein * Stern", "* lose *", "Zeile *eins\nzwei*", ""]) assert.equal(lib.quotePlain(t), t, t);
  assert.equal(lib.quotePlain("Wir sind, was wir *wiederholt* tun."), "Wir sind, was wir wiederholt tun.");
  assert.equal(lib.quoteRuns(null).map((r) => r.text).join(""), "");
});

test("Zusatzinfos: so durchscheinend wie möglich, aber immer mindestens 4,5 : 1", () => {
  const mix = (fg, bg, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(bg.slice(i, i + 2), 16) + (parseInt(fg.slice(i, i + 2), 16) - parseInt(bg.slice(i, i + 2), 16)) * t).toString(16).padStart(2, "0")).join("");
  const N = lib.NOTE_DEFAULTS;
  for (const k of Object.keys(lib.THEMES)) for (const m of ["Light", "Dark"]) {
    const bg = N[k + m], fg = k === "schwarz" ? "#f2efe8" : N["text" + m];
    const a = lib.metaAlpha(fg, bg);
    assert.ok(a >= 0.6 && a <= 1, k + m + " " + a);
    assert.ok(lib.contrast(mix(fg, bg, a), bg) >= 4.5, k + m + " Kontrast");
  }
  assert.equal(lib.metaAlpha("#000000", "#ffffff"), 0.6, "viel Kontrast: volle Abstufung");
  assert.equal(lib.metaAlpha("#777777", "#888888"), 1, "wenig Kontrast: gar nicht durchscheinend");
  assert.equal(lib.metaAlpha("red", "#fff"), 0.75, "ungültige Farben: fester Wert");
});

test("Absätze: eine Leerzeile trennt, ein Zeilenumbruch bleibt im Absatz", () => {
  assert.deepEqual(lib.quoteParas("Eins"), ["Eins"]);
  assert.deepEqual(lib.quoteParas("Zeile 1\nZeile 2"), ["Zeile 1\nZeile 2"]);
  assert.deepEqual(lib.quoteParas("A\n\nB"), ["A", "B"]);
  assert.deepEqual(lib.quoteParas("A\n  \n\n B"), ["A", "B"], "Leerzeilen mit Leerzeichen und mehrere Leerzeilen zählen als ein Absatz");
  assert.deepEqual(lib.quoteParas(lib.cleanQuote("A  b\n\n\n\nC\nd ")), ["A b", "C\nd"]);
  assert.deepEqual(lib.quoteParas(null), [""]);
});

test("Lange Zitate: Schrift kleiner, kurze bleiben in voller Größe", () => {
  assert.equal(lib.quoteFit("Kurz und klar."), 1);
  assert.equal(lib.quoteFit(""), 1);
  assert.equal(lib.quoteFit(null), 1);
  assert.equal(lib.quoteFit("a".repeat(160)), 1, "bis 160 Zeichen volle Größe");
  assert.equal(lib.quoteFit("Eins\nZwei\nDrei\nVier\nFünf\nSechs"), 1, "bis 6 Zeilen volle Größe");
  assert.equal(lib.quoteFit(Array(10).fill("Zeile").join("\n")), 0.82, "10 Zeilen");
  assert.equal(lib.quoteFit("A\nB\nC\n\nD\nE\nF"), 0.97, "Leerzeilen zählen halb");
  assert.equal(lib.quoteFit("a ".repeat(140).trim()), 0.8, "280 Zeichen");
  assert.equal(lib.quoteFit("Wort ".repeat(400)), 0.68, "nie kleiner als 68 %");
  assert.equal(lib.quoteFit("*Wort* ".repeat(30)), lib.quoteFit("Wort ".repeat(30)), "Sternchen zählen nicht");
  assert.ok(lib.quoteFit("a ".repeat(200)) < lib.quoteFit("a ".repeat(100)), "länger heißt kleiner");
  // Gedichte: längste Zeile zählt, Fließtext nicht
  assert.equal(lib.quoteCols("Eins\nzwei drei\nvier"), 9);
  assert.equal(lib.quoteCols("Eins\n\n*zwei* drei\n\nvier"), 9, "Leerzeilen und Sternchen zählen nicht");
  assert.equal(lib.quoteCols("Eine Zeile\nZwei Zeilen"), 0, "unter drei Zeilen kein Gedicht");
  assert.equal(lib.quoteCols("a\nb\n" + "x".repeat(61)), 0, "Zeilen über 60 Zeichen: Fließtext");
  assert.equal(lib.quoteCols(null), 0);
  // Faktor und Zeilenlänge landen am Zitattext, Klassen an der Karte
  let set = null; const cls = {};
  const card = { toggleClass: (c, on) => { cls[c] = on; } };
  const box = { setCssProps: (v) => { set = v; }, closest: (s) => (s === ".quote-card" ? card : null) };
  lib.fitQuote({ closest: () => box }, "Kurz");
  assert.deepEqual(set, { "--qc-quote-fit": "1", "--qc-quote-cols": "1" });
  assert.deepEqual(cls, { "is-long": false, "is-verse": false });
  lib.fitQuote({ closest: () => box }, Array(10).fill("Eine Zeile").join("\n"));
  assert.deepEqual(set, { "--qc-quote-fit": "0.82", "--qc-quote-cols": "10" });
  assert.deepEqual(cls, { "is-long": true, "is-verse": true });
  assert.doesNotThrow(() => lib.fitQuote(null, "x"));
  // Beide Größenregeln rechnen den Faktor ein; Gedichte bleiben zwischen Fließtext und normaler Größe
  assert.match(css, /--qc-quote-max: calc\(var\(--qc-quote-size, 1\.8em\) \* var\(--qc-quote-fit, 1\)\);\n  font-size: var\(--qc-quote-max\);/);
  assert.match(css, /--qc-quote-max: calc\(var\(--qc-quote-size, 1\.8em\) \* 0\.9 \* var\(--qc-quote-fit, 1\)\);/);
  assert.doesNotMatch(css, /font-size: var\(--qc-quote-size, 1\.8em\);/, "keine feste Größe mehr ohne Faktor");
  assert.match(css, /\.quote-card\.is-verse \{\n  container-type: inline-size;/);
  assert.match(css, /font-size: clamp\(min\(1em, var\(--qc-quote-max\)\), calc\(100cqi \/ \(var\(--qc-quote-cols, 1\) \* 0\.5\)\), var\(--qc-quote-max\)\);/);
  // Die Gedicht-Regel steht nach den Design-Regeln, damit sie bei gleicher Gewichtung gewinnt
  assert.ok(css.lastIndexOf(".quote-card.is-verse .quote-card-text") > css.indexOf(".quote-card.is-layout-pairing .quote-card-text"));
});

test("Teilen-Dialog: Texte für Ausrichtung und Schrift in beiden Sprachen", () => {
  for (const lang of ["de", "en"]) for (const k of ["align", "alignLeft", "alignRight", "centered", "layout"]) assert.ok(lib.SHARE_TEXT[lang][k], lang + "." + k);
});

test("CSS: Avenir Next nur aus dem System (local), nichts aus dem Netz; Absätze und Ausrichtung", () => {
  const faces = css.match(/@font-face\s*{[^}]*}/g) || [];
  const avenir = faces.filter((f) => f.includes("Compass Avenir"));
  assert.equal(avenir.length, 8);
  for (const f of avenir) {
    assert.match(f, /src:\s*local\(/);
    assert.doesNotMatch(f, /url\(/, "keine Datei, kein Download");
  }
  assert.match(css, /\.quote-card \.quote-card-para \+ \.quote-card-para\s*{\s*margin-top: 0\.7em;/);
  assert.match(css, /\.quote-card\.is-align-right \.quote-card-head\s*{\s*flex-direction: row-reverse;/);
  assert.match(css, /\.quote-card\.is-layout-avenir \.quote-card-text,/);
  assert.match(css, /\.quote-card\.is-layout-pairing \.quote-card-accent/);
  assert.match(css, /\.quote-card\.has-rule-above \.quote-card-rule\.is-above/);
  // Jede Kartenfarbe bringt ihre berechnete Transparenz mit
  for (const k of Object.keys(lib.THEMES)) assert.match(css, new RegExp("\\.quote-card\\.is-" + k + " \\{[^}]*--qc-meta: var\\(--nh-" + k + "-meta-light"), k);
});

test("Zitat bearbeiten: beim Tippen bleiben Leerzeichen am Zeilenende erhalten", () => {
  // Angezeigt wird mit pre-line; beim Bearbeiten braucht es pre-wrap, sonst gehen Leerzeichen am Zeilenende verloren
  const rule = css.match(/\.quote-card \.quote-card-quote\[contenteditable\]:focus \{([^}]*)\}/);
  assert.ok(rule, "Regel für das fokussierte Zitat fehlt");
  assert.match(rule[1], /white-space: pre-wrap;/);
  assert.match(css, /\.quote-card \.quote-card-text \{[^}]*white-space: pre-line;/);
});
