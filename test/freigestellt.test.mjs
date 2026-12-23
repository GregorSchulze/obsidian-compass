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
const lib = new Function("module", "require", src + "\nreturn { safeHex, inkBounds, shareLook, SHARE_TEXT };")({ exports: {} }, () => obsidian);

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
    for (const key of ["textColor", "auto", "white", "black", "pick", "cutout", "cutoutInfo", "fullFormat", "trim"])
      assert.ok(lib.SHARE_TEXT[lang][key], lang + "." + key);
  assert.match(lib.SHARE_TEXT.de.lowContrast(2.14), /2,1 : 1/);
  assert.match(lib.SHARE_TEXT.en.lowContrast(2.14), /2\.1 : 1/);
});

test("Vorschau: Schachbrett hell und dunkel, Effekte ausgegraut", () => {
  assert.match(css, /\.qc-share-image\.is-cutout \{[^}]*conic-gradient/);
  assert.match(css, /\.qc-share-image\.is-cutout\.is-board-dark \{/);
  assert.match(css, /\.qc-share-fx\.is-muted \{\s*opacity: 0\.4;/);
});
