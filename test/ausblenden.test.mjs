// Startseite: Ordner, die in „Zuletzt bearbeitet“ fehlen sollen, kommen aus dem Block („hide:“), nicht aus dem Code.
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
const lib = new Function("module", "require", src + "\nreturn { hideList, hiddenPath, HomeDashboard, keyword };")({ exports: {} }, () => obsidian);

test("hide: Ordner mit Semikolon getrennt, ohne Schrägstriche am Rand und ohne Steuerzeichen", () => {
  assert.deepEqual(lib.hideList("Archiv; /Projekte/Artikel/ ;  ; A\u0007B"), ["Archiv", "Projekte/Artikel", "AB"]);
  assert.deepEqual(lib.hideList(undefined), []);
  assert.equal(lib.hideList(Array(30).fill("x").join(";")).length, 20, "höchstens 20 Einträge");
});

test("hide: ganzer Pfad oder ein Ordner irgendwo im Pfad, keine halben Namen", () => {
  const hide = ["Archiv", "Projekte/Artikel"];
  assert.equal(lib.hiddenPath("Archiv/alt.md", hide), true);
  assert.equal(lib.hiddenPath("30 Passion/Projekte/Artikel/Text.md", hide), true);
  assert.equal(lib.hiddenPath("Archivierung/neu.md", hide), false);
  assert.equal(lib.hiddenPath("10 Reflect/Notiz.md", hide), false);
  assert.equal(lib.hiddenPath("Archiv/alt.md", []), false);
});

test("Startseiten-Block: „hide“ und das deutsche „ausblenden“", () => {
  assert.equal(lib.keyword("ausblenden"), "hide");
  assert.deepEqual(new lib.HomeDashboard({}, {}, "hide: Archiv; X/Y", "Home.md").hide, ["Archiv", "X/Y"]);
  assert.deepEqual(new lib.HomeDashboard({}, {}, "ausblenden: Archiv", "Home.md").hide, ["Archiv"]);
  assert.deepEqual(new lib.HomeDashboard({}, {}, "name: Anna", "Home.md").hide, []);
});

test("Kein fest eingebauter Ordner und kein fester Vault-Pfad", () => {
  // Ordnerfilter wie path.includes("/Ordner/") gehören in den Block der eigenen Startseite
  assert.doesNotMatch(src, /path\.includes\("\/[^"]+\/"\)/);
  // Das Deploy-Ziel kommt aus OBSIDIAN_PLUGIN_DIR oder .deploy-target, nie aus dem Repo
  assert.doesNotMatch(readFileSync(join(root, "scripts", "deploy.mjs"), "utf8"), /homedir\(\)|Library\/|iCloud/);
});
