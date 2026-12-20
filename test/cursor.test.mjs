// Cursor beim Öffnen: aus Compass-Blöcken heraus, sonst unberührt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "main.js"), "utf8");
class Base { constructor() {} }
const obsidian = { Plugin: Base, MarkdownRenderChild: Base, PluginSettingTab: Base, Setting: Base, Modal: Base,
  MarkdownView: Base, Notice: Base, Platform: { isMobile: false }, setIcon() {} };
const lib = new Function("module", "require", src + "\nreturn { cursorEscape, CursorGuard, DEFAULTS };")({ exports: {} }, () => obsidian);
const F = "```";
const quote = ["---", "type: quote", "---", F + "quote-card", F, "", "## Was es für mich bedeutet", "Text"];
const book = ["---", "type: Buch", "---", F + "note-header", "color: blau", F, "", F + "note-footer", F, ""];

test("Cursor: aus dem Block in die Zeile darunter, auch aus den Eigenschaften", () => {
  for (const line of [0, 1, 2, 3, 4]) assert.equal(lib.cursorEscape(quote, line), 5, "Zeile " + line);
  for (const line of [3, 4, 5]) assert.equal(lib.cursorEscape(book, line), 6);
  for (const line of [7, 8]) assert.equal(lib.cursorEscape(book, line), 9);
});

test("Cursor: im Text und in fremden Blöcken bleibt er", () => {
  for (const line of [5, 6, 7]) assert.equal(lib.cursorEscape(quote, line), -1);
  const js = ["---", "a: 1", "---", F + "js", "let a;", F, ""];
  for (const line of [0, 3, 4, 5]) assert.equal(lib.cursorEscape(js, line), -1);
  const nested = ["~~~~md", F + "quote-card", F, "~~~~", ""];
  for (const line of [0, 1, 2, 3]) assert.equal(lib.cursorEscape(nested, line), -1, "Beispielcode in einem fremden Block");
});

test("Cursor: Sonderfälle ohne freie Zeile, ohne Eigenschaften, leer", () => {
  assert.equal(lib.cursorEscape([F + "quote-card", F], 0), -1);
  assert.equal(lib.cursorEscape(["Text", F + "quote-card", F], 1), 0, "Block am Ende: in die Zeile darüber");
  assert.equal(lib.cursorEscape([F + "note-header", F, F + "note-footer", F, ""], 0), 4, "Blöcke direkt hintereinander");
  assert.equal(lib.cursorEscape([F + "quote-card"], 0), -1, "nicht geschlossen");
  assert.equal(lib.cursorEscape([""], 0), -1);
  assert.equal(lib.cursorEscape(["---", "offen"], 0), -1);
});

function fakeView(lines, state = {}) {
  const v = { file: { path: "a.md" }, leaf: {}, moved: [], line: 3, getMode: () => state.mode || "source", getState: () => ({ source: !!state.source }) };
  v.editor = { getValue: () => lines.join("\n"), getCursor: () => ({ line: v.line, ch: 0 }), setCursor: (p) => { v.moved.push(p.line); v.line = p.line; } };
  return v;
}

test("Cursor-Wächter: nur Live-Vorschau, nur dieselbe Notiz", () => {
  const g = new lib.CursorGuard({ app: {}, settings: lib.DEFAULTS });
  const live = fakeView(quote); g.check(live, "a.md"); g.check(live, "a.md"); assert.deepEqual(live.moved, [5], "einmal versetzt, danach ruhig");
  for (const [s, path] of [[{ source: true }, "a.md"], [{ mode: "preview" }, "a.md"], [{}, "andere.md"]]) {
    const v = fakeView(quote, s); g.check(v, path); assert.deepEqual(v.moved, []);
  }
});

test("Cursor-Wächter: je Tab und Notiz einmal, eigene Eingabe beendet ihn, abschaltbar", () => {
  const timers = new Map(); let id = 0;
  globalThis.window = { setTimeout: (f) => { timers.set(++id, f); return id; }, clearTimeout: (t) => timers.delete(t) };
  const v = fakeView(quote), settings = { cursorGuard: true };
  const g = new lib.CursorGuard({ app: { workspace: { getActiveViewOfType: () => v } }, settings });
  g.opened(false); assert.ok(timers.size > 1);
  g.stop(); assert.equal(timers.size, 0, "Klick oder Taste beendet die Prüfung");
  g.opened(false); assert.equal(timers.size, 0, "zurück zum selben Tab: nichts tun");
  g.opened(true); assert.ok(timers.size > 1, "nach einer Vorlage erneut"); g.stop();
  v.file = { path: "b.md" }; settings.cursorGuard = false; g.opened(false); assert.equal(timers.size, 0);
  delete globalThis.window;
});
