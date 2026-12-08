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
const lib = new Function("module", "require", src + "\nreturn { grainValues, grainOn, grainOpacity, grainVars, grainTile, grainField, GRAIN_TYPES, GRAIN_TEXT, GRAIN_LUM, THEMES, themeKey, NOTE_DEFAULTS, DEFAULTS };")({ exports: {} }, () => obsidian);

test("Grain: Standard ist an, Stärke 7, Körnung Klassisch", () => {
  const g = lib.grainValues(lib.DEFAULTS);
  assert.deepEqual(g, { on: true, amount: 7, type: "classic" });
  assert.ok(lib.grainOpacity(g, lib.GRAIN_LUM.light) > 0 && lib.grainOpacity(g, lib.GRAIN_LUM.light) < 1);
});

test("Grain: Stärke wird auf 0–10 begrenzt, Unsinn fällt auf den Standard zurück", () => {
  assert.equal(lib.grainValues({ grainAmount: 500 }).amount, 10);
  assert.equal(lib.grainValues({ grainAmount: -3 }).amount, 0);
  assert.equal(lib.grainValues({ grainAmount: 4.26 }).amount, 4.3, "eine Nachkommastelle");
  assert.equal(lib.grainValues({ grainAmount: "abc", grainType: "<img>" }).amount, 7);
  assert.equal(lib.grainValues({ grainType: "<img>" }).type, "classic");
  assert.equal(lib.grainValues({ grainType: "__proto__" }).type, "classic");
  assert.ok(lib.grainOpacity(lib.grainValues({ grainAmount: 10 }), lib.GRAIN_LUM.dark) <= 1);
});

test("Grain: ausgeschaltet oder Stärke 0 heißt kein Grain, ohne Canvas kein Fehler", () => {
  for (const s of [{ grainOn: false, grainAmount: 7 }, { grainOn: true, grainAmount: 0 }]) {
    const v = lib.grainVars(s, null);
    assert.equal(v["--qc-grain-opacity"], "0");
    assert.equal(v["--qc-grain-opacity-dark"], "0");
    assert.equal(v["--qc-grain-image"], "none");
  }
  const noCanvas = lib.grainVars(lib.DEFAULTS, { createElement: () => ({ getContext: () => null }) });
  assert.equal(noCanvas["--qc-grain-image"], "none");
  assert.equal(noCanvas["--qc-grain-size"], "256px", "feste Kachel, die Korngröße steckt im Bild");
  assert.equal(lib.grainTile(null, "classic", 64, 1, 0.8), null);
});

test("Grain: vier Körnungen, Texte auf Deutsch und Englisch", () => {
  assert.deepEqual(Object.keys(lib.GRAIN_TYPES), ["fine", "classic", "coarse", "bw"]);
  for (const lang of ["de", "en"]) for (const k of Object.keys(lib.GRAIN_TYPES)) {
    assert.ok(lib.GRAIN_TEXT[lang].types[k] && lib.GRAIN_TEXT[lang].hints[k], lang + " " + k);
  }
  assert.equal(lib.GRAIN_TEXT.de.types.classic, "Klassisch");
  assert.equal(lib.GRAIN_TEXT.de.hints.fine, "ISO 100");
});

test("Grain: Kornfeld ist gleich bei gleichem Aufruf, normiert und nahtlos", () => {
  for (const type of Object.keys(lib.GRAIN_TYPES)) {
    const size = 96, f = lib.grainField(type, size, 2);
    assert.equal(f.length, size * size);
    assert.equal(lib.grainField(type, size, 2), f, "aus dem Zwischenspeicher");
    let sum = 0, sq = 0;
    for (const v of f) { sum += v; sq += v * v; }
    assert.ok(Math.abs(sum / f.length) < 1e-3 && Math.abs(sq / f.length - 1) < 1e-2, type + ": Mittel 0, Streuung 1");
    // Sprung über den Rand (letzte Spalte → erste, letzte Zeile → erste) wie zwischen Nachbarn innen:
    // eine Naht wäre ein deutlich größerer Sprung als alle inneren
    const jump = (dx, dy, i) => {
      let sum = 0;
      for (let j = 0; j < size; j++) {
        const x = dx ? i : j, y = dy ? i : j;
        sum += Math.abs(f[y * size + x] - f[((y + dy) % size) * size + ((x + dx) % size)]);
      }
      return sum;
    };
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const inner = Array.from({ length: size - 1 }, (_, i) => jump(dx, dy, i));
      const mean = inner.reduce((a, b) => a + b, 0) / inner.length;
      const sd = Math.sqrt(inner.reduce((a, b) => a + (b - mean) ** 2, 0) / inner.length);
      const edge = jump(dx, dy, size - 1);
      assert.ok(edge < mean + 4 * sd, type + (dx ? " Spalten" : " Zeilen") + ": Rand " + edge.toFixed(1) + ", innen " + mean.toFixed(1) + " ± " + sd.toFixed(1));
    }
  }
});

test("Grain: frühere Regler werden beim Laden entfernt, Stärke 0 bleibt aus", () => {
  const plugin = readFileSync(join(root, "src", "07-plugin.js"), "utf8");
  assert.match(plugin, /delete data\.grainStrength/);
  assert.match(plugin, /data\.grainStrength === 0 && data\.grainOn === undefined\) data\.grainOn = false/);
});

test("Farbe Schwarz: als Thema vorhanden, mit Farben, „black“ meint Schwarz", () => {
  assert.equal(lib.THEMES.schwarz, "Schwarz");
  assert.ok(/^#[0-9a-f]{6}$/i.test(lib.NOTE_DEFAULTS.schwarzLight) && /^#[0-9a-f]{6}$/i.test(lib.NOTE_DEFAULTS.schwarzDark));
  assert.equal(lib.themeKey("black"), "schwarz");
  assert.equal(lib.themeKey("Black/White"), "mono");
});
