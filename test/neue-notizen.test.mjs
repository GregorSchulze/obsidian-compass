// Vorlage in neue Notizen: Ordnerregeln, Nachfragen ohne Ordner und was Compass nie anfasst
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "dist", "main.js"), "utf8");
class Base { constructor() {} }
const opened = [];
class Fuzzy {
  constructor(app) { this.app = app; }
  setPlaceholder(p) { this.placeholder = p; }
  setInstructions(i) { this.instructions = i; }
  open() { opened.push(this); }
}
const notices = [];
class Notice { constructor(text) { notices.push(text); } }
const obsidian = { Plugin: Base, MarkdownRenderChild: Base, PluginSettingTab: Base, Setting: Base, Modal: Base, FuzzySuggestModal: Fuzzy,
  MarkdownView: Base, Notice, Platform: { isMobile: false }, setIcon() {}, normalizePath: (p) => String(p).replace(/\/+/g, "/").replace(/^\/|\/$/g, "") };
globalThis.window = globalThis;
const lib = new Function("module", "require", src + "\nreturn { newNoteDecision, NewNoteTemplates, NOTE_DEFAULTS, SETTINGS_TEXT, setPlugin: (p) => { PLUGIN = p; } };")({ exports: {} }, () => obsidian);

const RULES = [
  { folder: "00 Inbox", template: "T/Note Template.md" },
  { folder: "10 Reflect", template: "T/Note Template.md" },
  { folder: "10 Reflect/Journal", template: "T/Journal Template.md" },
  { folder: "40 Quotes", template: "T/Quote Template.md" },
  { folder: "", template: "T/Leer.md" },
];
const OPTS = { rules: RULES, ignore: ["10 Reflect/Privat", "99 System"], templates: ["T"], root: "ask" };

test("Ordnerregel: eigener Ordner vor Oberordner, Unterordner erben", () => {
  assert.deepEqual(lib.newNoteDecision("10 Reflect/Journal/Heute.md", OPTS), { kind: "template", path: "T/Journal Template.md" });
  assert.deepEqual(lib.newNoteDecision("10 Reflect/Career/Plan.md", OPTS), { kind: "template", path: "T/Note Template.md" });
  assert.deepEqual(lib.newNoteDecision("40 Quotes/Poesie/Neu.md", OPTS), { kind: "template", path: "T/Quote Template.md" });
  assert.deepEqual(lib.newNoteDecision("70 Neu/Untitled.md", OPTS), { kind: "none" }, "Ordner ohne Regel bleibt leer");
  assert.deepEqual(lib.newNoteDecision("70 Neu/Untitled.md", { ...OPTS, rules: [...RULES, { folder: "/", template: "T/Alle.md" }] }),
    { kind: "template", path: "T/Alle.md" }, "„/“ gilt in Templater für den ganzen Vault");
});

test("Ausgeschlossene Ordner und der Vorlagenordner bekommen nichts, auch nicht in Unterordnern", () => {
  for (const p of ["10 Reflect/Privat/Sitzung.md", "10 Reflect/Privat/2026/Sitzung.md", "99 System/x.md", "T/Neue Vorlage.md"])
    assert.deepEqual(lib.newNoteDecision(p, OPTS), { kind: "none" }, p);
  assert.deepEqual(lib.newNoteDecision("99 Systemfehler/x.md", { ...OPTS, rules: [{ folder: "99 Systemfehler", template: "T/A.md" }] }),
    { kind: "template", path: "T/A.md" }, "nur ganze Ordnernamen zählen");
});

test("Ohne Ordner: nachfragen, leer lassen oder eine feste Vorlage", () => {
  assert.deepEqual(lib.newNoteDecision("Untitled.md", OPTS), { kind: "ask" });
  assert.deepEqual(lib.newNoteDecision("Untitled.md", { ...OPTS, root: "" }), { kind: "none" });
  assert.deepEqual(lib.newNoteDecision("Untitled.md", { ...OPTS, root: "T/Note Template.md" }), { kind: "template", path: "T/Note Template.md" });
  assert.equal(lib.NOTE_DEFAULTS.rootTemplate, "ask");
  assert.equal(lib.NOTE_DEFAULTS.newNoteTemplates, true);
});

test("Unsaubere Regeln stören nicht", () => {
  const rules = [null, { folder: "A" }, { folder: "A", template: "  " }, { folder: 3, template: "T/x.md" }, { folder: "/A/", template: "T/A.md" }];
  assert.deepEqual(lib.newNoteDecision("A/b.md", { rules }), { kind: "template", path: "T/A.md" });
  assert.deepEqual(lib.newNoteDecision("A/b.md", { rules: "kaputt" }), { kind: "none" });
  assert.deepEqual(lib.newNoteDecision("A/b.md"), { kind: "none" });
});

// Kleiner Vault zum Durchspielen
const md = (path, content = "", age = 0) => ({ path, basename: path.split("/").pop().replace(/\.md$/, ""), extension: "md", content,
  stat: { size: content.length, ctime: Date.now() - age } });
function setup({ files = [], open = [], trigger = false, templater = true, root = "ask", on = true } = {}) {
  const tpl = [md("T/Note Template.md", "---\ntype: note\n---\n## Notiz"), md("T/Quote Template.md", "## Zitat <% tp.date.now(\"YYYY\") %>"),
    md("T/Journal Template.md", "## Heute")];
  const all = [...tpl, ...files];
  const writes = [];
  const tp = { settings: { templates_folder: "T", folder_templates: RULES, ignore_folders_on_creation: [{ folder: "99 System" }], trigger_on_file_creation_mode: "folder" },
    templater: { files_with_pending_templates: new Set(), write_template_to_file: async (tf, f) => { writes.push([tf.path, f.path]); f.content = tf.content; } } };
  const app = {
    vault: { getAbstractFileByPath: (p) => all.find((f) => f.path === p) || null, read: async (f) => f.content,
      process: async (f, fn) => { f.content = fn(f.content); }, getMarkdownFiles: () => all, on() {} },
    workspace: { iterateAllLeaves: (cb) => open.forEach((f) => cb({ view: { file: f } })), onLayoutReady: (cb) => cb() },
    plugins: { plugins: templater ? { "templater-obsidian": tp } : {} },
    loadLocalStorage: (k) => (k === "templater-local-settings" && trigger ? { trigger_on_file_creation: true } : null),
  };
  const plugin = { app, settings: { lang: "de", notes: { newNoteTemplates: on, rootTemplate: root, templateFolder: "T" } }, registerEvent() {} };
  lib.setPlugin(plugin);
  return { nn: new lib.NewNoteTemplates(plugin), writes, tp };
}

test("Neue leere Notiz im Ordner bekommt die Vorlage über Templater", async () => {
  const f = md("40 Quotes/Poesie/Untitled.md");
  const { nn, writes } = setup({ files: [f], open: [f] });
  await nn.created(f);
  assert.deepEqual(writes, [["T/Quote Template.md", "40 Quotes/Poesie/Untitled.md"]]);
});

test("Nie angefasst: Inhalt, nicht offen, alt (Sync), ausgeschaltet, Templater macht es selbst", async () => {
  const cases = [
    ["Inhalt (Web-Clip)", { f: md("40 Quotes/Clip.md", "<%* fremd %>") }],
    ["alt, etwa per Sync", { f: md("40 Quotes/Alt.md", "", 60000) }],
    ["ausgeschaltet", { f: md("40 Quotes/Aus.md"), on: false }],
    ["Templater löst selbst aus", { f: md("40 Quotes/Tp.md"), trigger: true }],
    ["ausgeschlossener Ordner", { f: md("99 System/x.md") }],
  ];
  await Promise.all(cases.map(async ([name, c]) => {
    const { nn, writes } = setup({ files: [c.f], open: [c.f], on: c.on !== false, trigger: c.trigger });
    await nn.created(c.f);
    assert.deepEqual(writes, [], name);
  }));
  const f = md("40 Quotes/Zu.md");
  const { nn, writes } = setup({ files: [f], open: [] });
  await nn.created(f);
  assert.deepEqual(writes, [], "nicht geöffnet: kam nicht von dir auf diesem Gerät");
});

test("Füllt jemand die Notiz inzwischen, bleibt sie, wie sie ist", async () => {
  const f = md("40 Quotes/Eilig.md");
  const { nn, writes, tp } = setup({ files: [f], open: [f] });
  tp.templater.files_with_pending_templates.add(f.path);
  await nn.created(f);
  assert.deepEqual(writes, []);
});

test("Ohne Ordner fragt Compass; die Wahl wird eingefügt, „Ohne Vorlage“ und Esc lassen sie leer", async () => {
  opened.length = 0;
  const f = md("Untitled.md");
  const { nn, writes } = setup({ files: [f], open: [f] });
  await nn.created(f);
  assert.equal(opened.length, 1);
  const modal = opened[0];
  assert.equal(modal.placeholder, "Vorlage für die neue Notiz");
  const items = modal.getItems();
  assert.deepEqual(items.map((i) => modal.getItemText(i)), ["Journal", "Note", "Quote", "Ohne Vorlage"]);
  modal.onChooseItem(items.at(-1));
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(writes, []);
  modal.onChooseItem(items[1]);
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(writes, [["T/Note Template.md", "Untitled.md"]]);
});

test("Ohne Templater: Datum und Titel setzt Compass selbst, sonst nichts wird ausgeführt", async () => {
  const f = md("40 Quotes/Neu.md");
  const { nn } = setup({ files: [f], open: [f], templater: false, root: "" });
  // Ohne Templater gibt es keine Ordnerregeln; eine feste Vorlage für Notizen ohne Ordner geht trotzdem
  await nn.created(f);
  assert.equal(f.content, "");
  const g = md("Neu.md");
  const s2 = setup({ files: [g], open: [g], templater: false, root: "T/Quote Template.md" });
  await s2.nn.created(g);
  assert.match(g.content, /^## Zitat \d{4}-\d{2}-\d{2}$/);
});

test("Einstellungstexte für neue Notizen gibt es in beiden Sprachen", () => {
  for (const lang of ["de", "en"]) {
    const T = lib.SETTINGS_TEXT[lang];
    for (const k of ["newNotes", "newNotesOn", "newNotesOnDesc", "rootTemplate", "rootAsk", "rootEmpty", "rulesDesc", "noTemplater", "templaterOn"]) assert.ok(T[k], lang + "." + k);
    assert.match(T.rulesTitle(1), /1 /);
  }
});
