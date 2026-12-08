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
const lib = new Function("module", "require", src + "\nreturn { grainValues, grainVars, grainCanvas, DEFAULTS };")({ exports: {} }, () => obsidian);

test("Grain: Standard ist eine leichte Körnung", () => {
  const g = lib.grainValues(lib.DEFAULTS);
  assert.ok(g.strength > 0 && g.strength <= 0.2, "leicht: " + g.strength);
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
  assert.equal(noCanvas["--qc-grain-size"], "166px", "128 px Kachel × Größe 1,3");
  assert.equal(lib.grainCanvas(null, 0.5), null);
});
