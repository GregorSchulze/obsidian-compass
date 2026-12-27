// Startseite öffnen (wie das Plugin Homepage)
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
const lib = new Function("module", "require", src + "\nreturn { homeNotePath, skipHomeStartup, homeFile, HomePage, DEFAULTS };")({ exports: {} }, () => obsidian);

test("Startseite: Pfad aus der Einstellung", () => {
  assert.equal(lib.homeNotePath(""), "Home.md");
  assert.equal(lib.homeNotePath(undefined), "Home.md");
  assert.equal(lib.homeNotePath("  Home "), "Home.md");
  assert.equal(lib.homeNotePath("/10 Reflect/Start"), "10 Reflect/Start.md");
  assert.equal(lib.homeNotePath("Start.MD"), "Start.MD");
  assert.ok(lib.homeNotePath("x".repeat(5000)).length <= 515);
  assert.deepEqual(["homeOpen", "homeNote", "homeView", "homeTabs", "homeWhenEmpty"].map((k) => lib.DEFAULTS[k]), [false, "", "preview", "keep", false]);
});

test("Startseite: beim Start zurückhalten, wenn Homepage läuft oder ein Link eine Notiz öffnet", () => {
  assert.equal(lib.skipHomeStartup(undefined, false), false);
  assert.equal(lib.skipHomeStartup(undefined, true), true);
  assert.equal(lib.skipHomeStartup({ action: "open", vault: "Main" }, false), false, "nur Vault öffnen");
  assert.equal(lib.skipHomeStartup({ action: "open", vault: "Main", file: "Notiz" }, false), true);
  assert.equal(lib.skipHomeStartup({ action: "new", name: "x" }, false), true);
  assert.equal(lib.skipHomeStartup("open", false), false);
});

// Nachgebauter Arbeitsbereich: Tabs mit Zustand, wie Obsidian sie liefert
function workspace(states) {
  const leaves = [];
  const leaf = (state) => {
    const l = { state, detached: false,
      getViewState() { return this.state; },
      detach() { this.detached = true; leaves.splice(leaves.indexOf(this), 1); },
      async openFile(f, o) { this.state = { type: "markdown", state: Object.assign({ file: f.path }, o.state) }; },
      async setViewState(st) { this.state = st; } };
    leaves.push(l);
    return l;
  };
  for (const st of states) leaf(st);
  const ws = { active: null, leaves, rootSplit: {},
    getMostRecentLeaf() { return this.active || leaves[0] || null; },
    iterateRootLeaves(cb) { [...leaves].forEach(cb); },
    getLeaf(kind) { return kind === "tab" || !leaves.length ? leaf({ type: "empty" }) : leaves[0]; },
    setActiveLeaf(l) { this.active = l; } };
  return ws;
}
const md = (file, mode = "source") => ({ type: "markdown", state: { file, mode } });
const home = { path: "Home.md", extension: "md" };

test("Startseite beim Start: Tabs behalten, Startseite nach vorn, in der Leseansicht", async () => {
  const ws = workspace([md("A.md"), md("B.md")]);
  const h = new lib.HomePage({ app: { workspace: ws }, settings: { homeTabs: "keep", homeView: "preview" } });
  await h.open(home, true);
  assert.equal(ws.leaves.length, 3, "neuer Tab");
  assert.deepEqual(ws.active.state, md("Home.md", "preview"));
  // Schon offen: kein zweiter Tab, nur nach vorn und in Leseansicht
  const ws2 = workspace([md("A.md"), md("Home.md", "source")]);
  await new lib.HomePage({ app: { workspace: ws2 }, settings: { homeTabs: "keep", homeView: "preview" } }).open(home, true);
  assert.equal(ws2.leaves.length, 2);
  assert.equal(ws2.active, ws2.leaves[1]);
  assert.equal(ws2.active.state.state.mode, "preview");
});

test("Startseite beim Start: Tabs schließen, nur die Startseite bleibt", async () => {
  const ws = workspace([md("A.md"), md("B.md"), { type: "empty" }]);
  await new lib.HomePage({ app: { workspace: ws }, settings: { homeTabs: "replace", homeView: "source" } }).open(home, true);
  assert.equal(ws.leaves.length, 1);
  assert.deepEqual(ws.active.state, md("Home.md", "source"));
});

test("Startseite über Befehl oder Symbol: im aktuellen Tab wie ein Link, Ansicht wie eingestellt", async () => {
  const ws = workspace([md("A.md"), md("B.md")]);
  await new lib.HomePage({ app: { workspace: ws }, settings: { homeTabs: "replace", homeView: "default" } }).open(home, false);
  assert.equal(ws.leaves.length, 2, "nichts geschlossen");
  assert.deepEqual(ws.active.state, { type: "markdown", state: { file: "Home.md" } });
});

test("Startseite finden: Pfad, sonst Name wie ein Link", () => {
  const files = { "10 Reflect/Start.md": { path: "10 Reflect/Start.md", extension: "md" } };
  const app = { vault: { getAbstractFileByPath: (p) => files[p] || null },
    metadataCache: { getFirstLinkpathDest: (n) => (n === "Start" ? files["10 Reflect/Start.md"] : null) } };
  assert.equal(lib.homeFile({ app, settings: { homeNote: "10 Reflect/Start" } }).path, "10 Reflect/Start.md");
  assert.equal(lib.homeFile({ app, settings: { homeNote: "Start" } }).path, "10 Reflect/Start.md");
  assert.equal(lib.homeFile({ app, settings: { homeNote: "Fehlt" } }), null);
  assert.equal(lib.homeFile({ app: { vault: { getAbstractFileByPath: () => ({ path: "Home", children: [] }) }, metadataCache: { getFirstLinkpathDest: () => null } }, settings: { homeNote: "" } }), null, "Ordner zählt nicht");
});

test("Einrichtung empfiehlt Homepage nicht mehr", () => {
  assert.doesNotMatch(readFileSync(join(root, "src", "07-einrichtung.js"), "utf8"), /id: "homepage"/);
});

test("Startseite: findet alle Tabs im Hauptbereich, auch wenn Obsidian sie beim Durchlaufen auslässt", async () => {
  const mk = (file) => { const l = { state: md(file), getViewState() { return this.state; }, detach() { this.detached = true; },
    async openFile(f, o) { this.state = { type: "markdown", state: Object.assign({ file: f.path }, o.state) }; }, async setViewState(st) { this.state = st; } }; return l; };
  const a = mk("A.md"), b = mk("B.md"), c = mk("C.md");
  const ws = { rootSplit: { children: [{ children: [a, b] }, { children: [c] }] }, iterateRootLeaves(cb) { cb(a); },
    getMostRecentLeaf() { return a; }, getLeaf() { return a; }, setActiveLeaf(l) { this.active = l; } };
  const h = new lib.HomePage({ app: { workspace: ws }, settings: { homeTabs: "replace", homeView: "preview" } });
  assert.equal(h.leaves().length, 3);
  await h.open(home, true);
  assert.ok(b.detached && c.detached && !a.detached);
  assert.equal(ws.active, a);
});
