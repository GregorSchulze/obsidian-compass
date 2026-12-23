// Teilen: freigestellt (eng zugeschnitten) und eigene Textfarbe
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
const lib = new Function("module", "require", src + "\nreturn { safeHex, inkBounds, inkChoice, inkHex, inkThemes, shareThemes, INK_PAIRS, shareLook, SHARE_TEXT, NOTE_DEFAULTS, THEMES };")({ exports: {} }, () => obsidian);

// Leeres RGBA-Bild mit einzelnen sichtbaren Pixeln
const image = (w, h, dots, alpha = 255) => {
  const px = new Uint8ClampedArray(w * h * 4);
  for (const [x, y] of dots) px[(y * w + x) * 4 + 3] = alpha;
  return px;
};

test("Textfarbe: nur #rrggbb zählt, alles andere ist Auto", () => {
  assert.equal(lib.safeHex("#FFAA00"), "#ffaa00");
  assert.equal(lib.safeHex("#123456"), "#123456");
  for (const bad of ["", null, undefined, "#fff", "red", "#12345g", "#1234567", "url(x)", "#123456;background:red", 123456])
    assert.equal(lib.safeHex(bad), "", String(bad));
});

test("Eng zuschneiden: Rechteck um den sichtbaren Text, mit Rand", () => {
  assert.deepEqual(lib.inkBounds(image(10, 8, [[3, 2], [6, 5]]), 10, 8, 1), { x: 2, y: 1, w: 6, h: 6 });
  assert.deepEqual(lib.inkBounds(image(10, 8, [[0, 0]]), 10, 8, 2), { x: -2, y: -2, w: 5, h: 5 }, "Rand darf über das Format hinaus");
  assert.equal(lib.inkBounds(image(10, 8, []), 10, 8, 4), null, "leeres Bild");
  assert.equal(lib.inkBounds(image(10, 8, [[5, 5]], 8), 10, 8, 0), null, "fast durchsichtig zählt nicht");
});

test("Freigestellt: standardmäßig aus, eng zugeschnitten, Textfarbe Auto", () => {
  assert.deepEqual({ ...lib.shareLook }, { cutout: false, trim: true, textColor: "" });
  for (const lang of ["de", "en"])
    for (const key of ["textColor", "auto", "white", "black", "pick", "own", "bgColor", "rustGold", "cutout", "cutoutInfo", "fullFormat", "trim"])
      assert.ok(lib.SHARE_TEXT[lang][key], lang + "." + key);
  assert.match(lib.SHARE_TEXT.de.lowContrast(2.14), /2,1 : 1/);
  assert.match(lib.SHARE_TEXT.en.lowContrast(2.14), /2\.1 : 1/);
});

test("Vorschau: Schachbrett hell und dunkel, Effekte ausgegraut", () => {
  assert.match(css, /\.qc-share-image\.is-cutout \{[^}]*conic-gradient/);
  assert.match(css, /\.qc-share-image\.is-cutout\.is-board-dark \{/);
  assert.match(css, /\.qc-share-fx\.is-muted \{\s*opacity: 0\.4;/);
});

test("Textfarbe aus den Farbthemen: hell die dunkle, dunkel die helle Variante", () => {
  assert.deepEqual(lib.inkThemes(), ["sand", "blau", "salbei", "lavendel", "ocker", "mokka", "aprikose", "indigo", "schiefer"]);
  assert.equal(lib.inkHex("blau", "light", {}), lib.NOTE_DEFAULTS.blauDark);
  assert.equal(lib.inkHex("blau", "dark", {}), lib.NOTE_DEFAULTS.blauLight);
  assert.equal(lib.inkHex("blau", "dark", { blauLight: "#AABBCC" }), "#aabbcc", "eigene Themenfarbe aus den Einstellungen");
  assert.equal(lib.inkHex("blau", "dark", { blauLight: "rot" }), lib.NOTE_DEFAULTS.blauLight, "ungültige Einstellung: Standard");
  assert.equal(lib.inkHex("#123456", "light", {}), "#123456");
  assert.equal(lib.inkHex("", "light", {}), "");
  for (const bad of ["mono", "schwarz", "constructor", "__proto__", "red", "#fff"]) {
    assert.equal(lib.inkChoice(bad), "", bad);
    assert.equal(lib.inkHex(bad, "dark", {}), "", bad);
  }
  assert.equal(lib.inkChoice("salbei"), "salbei");
  assert.equal(lib.inkChoice("#FFFFFF"), "#ffffff");
});

test("Farbpunkte mit Namen: Raster, Name unter dem Punkt, eigenes Farbfeld liegt über dem Punkt", () => {
  assert.match(css, /\.qc-share-palette \{[^}]*grid-template-columns/);
  assert.match(css, /\.qc-share-pick-name \{/);
  assert.match(css, /\.qc-share-pick-own input \{[^}]*position: absolute;[^}]*opacity: 0;/);
});

test("Rost & Gold: hell Rostrot, dunkel Gold, auch freigestellt gleich", () => {
  assert.equal(lib.inkChoice("rostgold"), "rostgold");
  assert.equal(lib.inkHex("rostgold", "light", {}), "#8a3324");
  assert.equal(lib.inkHex("rostgold", "dark", {}), "#f0cf7a");
  assert.equal(lib.inkHex("rostgold", "dark", { rostgoldDark: "#000000" }), "#f0cf7a", "Einstellungen ändern das Paar nicht");
  for (const bad of ["toString", "hasOwnProperty", "rost", "gold"]) assert.equal(lib.inkChoice(bad), "", bad);
  for (const pair of Object.values(lib.INK_PAIRS)) for (const hex of [pair.light, pair.dark]) assert.equal(lib.safeHex(hex), hex);
});

test("Teilen-Dialog: ohne Teal, Mint und Rosé, als Hintergrund und als Textfarbe", () => {
  const hidden = ["teal", "mint", "rose"];
  for (const k of hidden) {
    assert.ok(lib.THEMES[k], k + " bleibt als Thema für Notizköpfe und Ordner");
    assert.ok(!lib.shareThemes("quote").includes(k), k + " nicht als Hintergrund");
    assert.ok(!lib.inkThemes().includes(k), k + " nicht als Textfarbe");
    assert.equal(lib.inkChoice(k), "", k + " gemerkt: wird zu Auto");
  }
  assert.deepEqual(lib.shareThemes("quote"), ["sand", "blau", "salbei", "lavendel", "ocker", "mokka", "aprikose", "indigo", "schiefer", "schwarz", "mono", "custom"]);
  assert.ok(!lib.shareThemes("text").includes("custom"), "Eigene Farben nur für Zitate");
});
