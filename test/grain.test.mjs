// Körnung (Grain): Werte werden begrenzt, 0 schaltet ab, ohne Canvas bleibt alles stabil.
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
const lib = new Function("module", "require", src + "\nreturn { grainValues, grainVars, grainCanvas, grainPresetOf, GRAIN_PRESETS, GRAIN_TEXT, THEMES, themeKey, NOTE_DEFAULTS, DEFAULTS };")({ exports: {} }, () => obsidian);

test("Grain: Standard ist eine deutliche, aber nicht volle Körnung", () => {
  const g = lib.grainValues(lib.DEFAULTS);
  assert.ok(g.strength > 0 && g.strength <= 0.3, "Standard: " + g.strength);
  assert.ok(g.contrast > 0);
});

test("Grain: Werte werden begrenzt, Unsinn fällt auf den Standard zurück", () => {
  assert.deepEqual(lib.grainValues({ grainStrength: 500, grainSize: 99, grainContrast: -3 }), { strength: 0.4, size: 4, contrast: 0 });
  assert.deepEqual(lib.grainValues({ grainStrength: "abc", grainSize: null, grainContrast: undefined }), lib.grainValues(lib.DEFAULTS));
});

test("Grain: Stärke 0 schaltet ab, ohne Canvas kein Fehler", () => {
  const off = lib.grainVars({ grainStrength: 0, grainSize: 2, grainContrast: 50 }, null);
  assert.equal(off["--qc-grain-opacity"], "0");
  assert.equal(off["--qc-grain-image"], "none");
  const noCanvas = lib.grainVars(lib.DEFAULTS, { createElement: () => ({ getContext: () => null }) });
  assert.equal(noCanvas["--qc-grain-image"], "none");
  assert.equal(noCanvas["--qc-grain-size"], "200px", "feste Kachel, die Korngröße steckt im Bild");
  assert.equal(lib.grainCanvas(null, 0.5), null);
});

test("Grain-Stufen: Filmnamen, Standard ist 16 mm, eigene Werte werden erkannt", () => {
  assert.deepEqual(Object.keys(lib.GRAIN_PRESETS), ["digital", "70mm", "35mm", "16mm"]);
  assert.equal(lib.grainPresetOf(lib.DEFAULTS), "16mm", "Standardwerte entsprechen 16 mm");
  for (const [k, p] of Object.entries(lib.GRAIN_PRESETS)) assert.equal(lib.grainPresetOf(p), k);
  assert.equal(lib.grainPresetOf({ grainStrength: 0, grainSize: 3, grainContrast: 80 }), "digital", "Stärke 0 ist kein Grain");
  assert.equal(lib.grainPresetOf({ grainStrength: 21, grainSize: 1.3, grainContrast: 100 }), "custom");
  for (const lang of ["de", "en"]) for (const k of [...Object.keys(lib.GRAIN_PRESETS), "custom"]) {
    assert.ok(lib.GRAIN_TEXT[lang].presets[k] && lib.GRAIN_TEXT[lang].hints[k], lang + " " + k);
  }
  assert.equal(lib.GRAIN_TEXT.de.hints["70mm"], "Hauch");
  assert.equal(lib.GRAIN_TEXT.de.hints.digital, "Kein Grain");
});

test("Farbe Schwarz: als Thema vorhanden, mit Farben, „black“ meint Schwarz", () => {
  assert.equal(lib.THEMES.schwarz, "Schwarz");
  assert.ok(/^#[0-9a-f]{6}$/i.test(lib.NOTE_DEFAULTS.schwarzLight) && /^#[0-9a-f]{6}$/i.test(lib.NOTE_DEFAULTS.schwarzDark));
  assert.equal(lib.themeKey("black"), "schwarz");
  assert.equal(lib.themeKey("Black/White"), "mono");
});
