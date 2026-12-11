// Hintergrund: Verlauf sowie Kratzer & Staub. Werte werden begrenzt, aus heißt nichts zeichnen,
// CSS entsteht nur aus festen Zahlen, ohne Canvas bleibt alles stabil.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "dist", "main.js"), "utf8");
class Base { constructor() {} }
const obsidian = { Plugin: Base, MarkdownRenderChild: Base, PluginSettingTab: Base, Setting: Base, Modal: Base,
  MarkdownView: Base, Notice: Base, Platform: { isMobile: false }, setIcon() {} };
const mod = { exports: {} };
const lib = new Function("module", "require", src + "\nreturn { gradientValues, dustValues, fxOn, gradientCss, paintGradient, fxVars, dustTile, dustShapes, dustPos, dustOpacity, GRADIENT_TYPES, FX_TEXT, SHARE_SCALE, SHARE_TABS, DEFAULTS, NOTE_DEFAULTS };")(mod, () => obsidian);

test("Hintergrund: Verlauf und Staub sind zunächst aus", () => {
  assert.deepEqual(lib.gradientValues(lib.DEFAULTS), { on: false, amount: 6, type: "pastel" });
  assert.deepEqual(lib.dustValues(lib.DEFAULTS), { on: false, amount: 5 });
  assert.equal(lib.gradientCss(lib.gradientValues(lib.DEFAULTS), false), "none");
  assert.equal(lib.dustOpacity(lib.dustValues(lib.DEFAULTS)), 0);
});

test("Hintergrund: Stärke 0–10, unbekannte Arten fallen auf den Standard zurück", () => {
  assert.equal(lib.gradientValues({ gradientAmount: 99 }).amount, 10);
  assert.equal(lib.gradientValues({ gradientAmount: -1 }).amount, 0);
  assert.equal(lib.gradientValues({ gradientAmount: "abc" }).amount, 6);
  assert.equal(lib.dustValues({ dustAmount: 3.26 }).amount, 3.3);
  assert.equal(lib.gradientValues({ gradientType: "__proto__" }).type, "pastel");
  assert.equal(lib.gradientValues({ gradientType: "<img src=x>" }).type, "pastel");
  assert.equal(lib.gradientValues({ gradientOn: "true" }).on, false, "nur echtes true schaltet ein");
  assert.equal(lib.fxOn({ on: true, amount: 0 }), false);
});

test("Hintergrund: CSS-Verlauf nur aus Zahlen, auf dunklen Karten schwächer", () => {
  for (const type of Object.keys(lib.GRADIENT_TYPES)) {
    const css = lib.gradientCss({ on: true, amount: 10, type }, false);
    assert.match(css, /^(linear|radial)-gradient\(/, type);
    assert.match(css, /^[a-z0-9(),.%\s-]+$/i, type + ": keine fremden Zeichen");
  }
  const alpha = (css) => [...css.matchAll(/rgba\(([^)]*)\)/g)].map((m) => Number(m[1].split(",")[3]));
  const light = alpha(lib.gradientCss({ on: true, amount: 10, type: "pastel" }, false));
  const dark = alpha(lib.gradientCss({ on: true, amount: 10, type: "pastel" }, true));
  assert.ok(Math.max(...dark) < Math.max(...light));
  const half = alpha(lib.gradientCss({ on: true, amount: 5, type: "pastel" }, false));
  assert.ok(Math.abs(Math.max(...half) - Math.max(...light) / 2) < 0.002, "Stärke 5 ist halb so kräftig");
});

test("Hintergrund: Verlauf im Bild läuft wie CSS (180° von oben nach unten)", () => {
  const calls = [];
  const grad = () => ({ stops: [], addColorStop(p, c) { this.stops.push([p, c]); } });
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {}, fillRect(...a) { calls.push(["fill", ...a]); },
    createLinearGradient(...a) { const g = grad(); calls.push(["linear", ...a, g]); return g; },
    createRadialGradient(...a) { const g = grad(); calls.push(["radial", ...a, g]); return g; },
  };
  lib.paintGradient(ctx, 1080, 1920, { on: true, amount: 10, type: "pastel" }, false);
  const lin = calls.find((c) => c[0] === "linear");
  assert.deepEqual(lin.slice(1, 5).map((v) => Math.round(v) + 0), [540, 0, 540, 1920]);
  const pos = lin[5].stops.map((s) => s[0]);
  assert.deepEqual(pos, [...pos].sort((a, b) => a - b), "Stopps aufsteigend");
  calls.length = 0;
  lib.paintGradient(ctx, 1080, 1920, { on: false, amount: 10, type: "pastel" }, false);
  assert.equal(calls.length, 0, "aus: nichts zeichnen");
});

test("Hintergrund: Staub hat ein festes Muster, jede Karte eine eigene Stelle", () => {
  const shapes = lib.dustShapes();
  assert.equal(shapes.length, 6 + 26 + 260);
  assert.equal(lib.dustShapes(), shapes, "aus dem Zwischenspeicher");
  const a = lib.dustPos("Erkenne dich selbst."), b = lib.dustPos("Auch das wird vorübergehen.");
  assert.deepEqual(lib.dustPos("Erkenne dich selbst."), a);
  assert.notDeepEqual(a, b);
  for (const p of [a, b, lib.dustPos(""), lib.dustPos(null)]) assert.ok(p.x >= 0 && p.x < 600 && p.y >= 0 && p.y < 600);
  assert.equal(lib.dustTile(null, 2, "light"), null);
  assert.equal(lib.dustTile({ createElement: () => ({ getContext: () => null }) }, 2, "dark"), null);
});

test("Hintergrund: CSS-Variablen ohne Canvas stabil, aus heißt unsichtbar", () => {
  const off = lib.fxVars(lib.DEFAULTS, null);
  assert.equal(off["--qc-gradient"], "none");
  assert.equal(off["--qc-dust-image"], "none");
  assert.equal(off["--qc-dust-opacity"], "0");
  assert.equal(off["--qc-dust-size"], "600px");
  const on = lib.fxVars({ gradientOn: true, gradientAmount: 8, gradientType: "vignette", dustOn: true, dustAmount: 4 }, { createElement: () => ({ getContext: () => null }) });
  assert.match(on["--qc-gradient"], /^radial-gradient/);
  assert.equal(on["--qc-dust-opacity"], "0.4");
  assert.equal(on["--qc-dust-image"], "none", "ohne Canvas keine Kachel");
});

test("Hintergrund: Texte auf Deutsch und Englisch, Reiter und Textgröße im Teilen-Dialog", () => {
  for (const lang of ["de", "en"]) for (const k of Object.keys(lib.GRADIENT_TYPES)) {
    assert.ok(lib.FX_TEXT[lang].types[k] && lib.FX_TEXT[lang].hints[k], lang + " " + k);
  }
  assert.equal(lib.FX_TEXT.de.dust, "Kratzer & Staub");
  assert.deepEqual(lib.SHARE_TABS, ["format", "color", "background", "text", "position"]);
  assert.deepEqual(lib.SHARE_SCALE, { min: 0.4, max: 1.6 });
});

test("Zitatgröße der Karten: 0,6 bis 3 em, Unsinn wird Standard", () => {
  globalThis.activeDocument = null;
  const vars = (quoteSize) => mod.exports.prototype.vars.call({ settings: Object.assign({}, lib.DEFAULTS, { quoteSize, notes: lib.NOTE_DEFAULTS }) })["--qc-quote-size"];
  assert.equal(vars(0.7), "0.7em");
  assert.equal(vars(0.1), "0.6em");
  assert.equal(vars("x; color: red"), "1.8em");
});
