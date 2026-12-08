"use strict";
// Compass: Ein Codeblock ```quote-card``` zeigt das Zitat der Notiz als Karte.
// Zitat aus der Eigenschaft „quote“ oder dem Notiznamen, Quelle aus „author“, „source“ und „stelle“,
// Link aus „link“, Übersetzung aus „übersetzung“.
// Alles wird als Text gesetzt, nie als HTML. Links nur mit http oder https.
// Außerdem: ```note-header``` für einen farbigen Kopf in normalen Notizen.
// Aussehen in Einstellungen → Compass, getrennt nach Quotes und Notizen, gespeichert als CSS-Variablen.
const { Plugin, MarkdownRenderChild, PluginSettingTab, Setting, setIcon, Notice, Modal, MarkdownView, Platform, normalizePath } = require("obsidian");

const DEFAULTS = {
  mode: "auto",
  bgLight: "#9ab4e0",
  colorLight: "#222222",
  bgDark: "#2c3e5c",
  colorDark: "#eceae3",
  radius: 12,
  quoteFont: "\"Instrument Serif\", Georgia, serif",
  quoteSize: 1.8,
  quoteWeight: "400",
  quoteLineHeight: 1.3,
  markSize: 2.5,
  sourceFont: "\"Geist Mono\", ui-monospace, Menlo, monospace",
  sourceSize: 0.75,
  sourceWeight: "400",
  sourceUppercase: true,
  quoteTheme: "blau",
  // Körnung (Grain) auf Zitatkarten und Teilen-Bildern: Stärke in %, Korngröße in px, Kontrast in %
  grainStrength: 18,
  grainSize: 1.3,
  grainContrast: 100,
  quotesFolder: "40 Quotes",
  categoryThemes: {},
  shareFormat: "story",
  shareFolder: "99 System/Attachments/Shared",
  shareSignature: "",
  quoteTemplate: "99 System/Templates/Quote Template.md",
  mediaFolder: "50 Media",
  // Sprache der Oberfläche und Sprache der Notizen (Namen neuer Eigenschaften) sind getrennt. Standard ist Englisch.
  lang: "en",
  noteLang: "en",
  setupDone: false,
  setupTemplater: null,
};

const WEIGHTS = { "300": "Leicht", "400": "Normal", "500": "Mittel", "600": "Halbfett", "700": "Fett" };
const MODES = { auto: "Automatisch (wie Obsidian bzw. System)", light: "Immer hell", dark: "Immer dunkel" };

// Sprache der Oberfläche aus den Einstellungen: „en“ (Standard) oder „de“. Jede Datei hat ein eigenes Textobjekt { de, en }.
const uiLang = () => (PLUGIN && PLUGIN.settings && PLUGIN.settings.lang === "de" ? "de" : "en");
const BASE_TEXT = {
  de: { locale: "de-DE", weights: WEIGHTS, modes: MODES, link: "Link", linkAria: (host) => "Link zur Quelle: " + host, openQuote: "Zitat öffnen" },
  en: { locale: "en-GB", weights: { "300": "Light", "400": "Regular", "500": "Medium", "600": "Semibold", "700": "Bold" },
    modes: { auto: "Automatic (follows Obsidian or the system)", light: "Always light", dark: "Always dark" },
    link: "Link", linkAria: (host) => "Link to source: " + host, openQuote: "Open quote" },
};
const baseText = () => BASE_TEXT[uiLang()];

// Steuerzeichen (Zeilenumbrüche, Tabulatoren usw.) aus Eingaben entfernen oder ersetzen
const noControl = (s, repl = "") => Array.from(String(s == null ? "" : s), (c) => {
  const n = c.codePointAt(0);
  return n < 32 || n === 127 ? repl : c;
}).join("");

const plain = (v) => {
  if (Array.isArray(v)) v = v[0];
  if (v == null) return "";
  return String(v).trim().replace(/^\[\[|\]\]$/g, "").split("|").pop().trim();
};

const safeLink = (v) => {
  const s = plain(v);
  if (!/^https?:\/\/[^\s"<>]+$/i.test(s)) return null;
  try { return new URL(s); } catch (e) { return null; }
};

const safeFont = (s) => String(s || "").replace(/[;{}<>\\]/g, "").trim();
const safeColor = (s, fallback) => (/^#[0-9a-f]{6}$/i.test(s) ? s : fallback);

// ---------- Körnung (Grain) ----------
// Ein kleines Rauschbild, mit festem Startwert, damit es überall gleich aussieht. Es besteht aus hellen und dunklen
// Körnern mit Deckkraft, nicht aus Grau zum Verrechnen: so bleibt es auf jeder Farbe sichtbar, auch auf Weiß und Schwarz.
const GRAIN_TILE = 128;
const GRAIN_ALPHA = 300; // Deckkraft je Einheit Abweichung, bei Kontrast 100 %
const clampNum = (v, min, max, fallback) => {
  if (v === null || v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const grainValues = (s) => ({
  strength: clampNum(s && s.grainStrength, 0, 40, DEFAULTS.grainStrength) / 100,
  size: clampNum(s && s.grainSize, 0.5, 4, DEFAULTS.grainSize),
  contrast: clampNum(s && s.grainContrast, 0, 100, DEFAULTS.grainContrast) / 100,
});
const grainOn = (g) => g.strength > 0 && g.contrast > 0;

// Rauschkachel als Canvas; null, wenn kein Canvas zur Verfügung steht
function grainCanvas(doc, contrast) {
  const cv = doc && typeof doc.createElement === "function" ? doc.createElement("canvas") : null;
  const c = cv && cv.getContext && cv.getContext("2d");
  if (!c) return null;
  cv.width = cv.height = GRAIN_TILE;
  const img = c.createImageData(GRAIN_TILE, GRAIN_TILE);
  let seed = 0x2f6b3a91;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Wie Filmkorn: glockenförmig verteilt (viele leise, wenige kräftige Körner) statt gleichmäßigem Digitalrauschen,
  // dazu eine gröbere Lage, damit die Körner leicht klumpen
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const half = GRAIN_TILE / 2;
  const clump = new Float32Array(half * half).map(() => gauss());
  for (let y = 0; y < GRAIN_TILE; y++) {
    for (let x = 0; x < GRAIN_TILE; x++) {
      const n = 0.8 * gauss() + 0.35 * clump[(y >> 1) * half + (x >> 1)];
      const i = (y * GRAIN_TILE + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = n > 0 ? 255 : 0;
      img.data[i + 3] = Math.min(255, Math.round(Math.abs(n) * GRAIN_ALPHA * contrast));
    }
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// Körnungsstufen, benannt nach Filmformaten: je größer das Format, desto feiner wirkt das Korn im Bild.
// Die Standardwerte in DEFAULTS entsprechen „16mm“.
const GRAIN_PRESETS = {
  digital: { grainStrength: 0, grainSize: 1, grainContrast: 0 },
  "70mm": { grainStrength: 10, grainSize: 1, grainContrast: 70 },
  "35mm": { grainStrength: 14, grainSize: 0.9, grainContrast: 90 },
  "16mm": { grainStrength: 18, grainSize: 1.3, grainContrast: 100 },
};
// Welche Stufe passt zu diesen Einstellungen? „custom“, wenn eigene Werte eingestellt sind
function grainPresetOf(s) {
  if (!grainOn(grainValues(s))) return "digital";
  for (const [k, p] of Object.entries(GRAIN_PRESETS)) {
    if (k !== "digital" && Object.keys(p).every((key) => Number(s[key]) === p[key])) return k;
  }
  return "custom";
}
const GRAIN_TEXT = {
  de: { label: "Körnung", presets: { digital: "Digital", "70mm": "70 mm", "35mm": "35 mm", "16mm": "16 mm", custom: "Eigene" },
    hints: { digital: "Kein Grain", "70mm": "Hauch", "35mm": "Fein", "16mm": "Klassisch", custom: "Eigene Werte aus den Einstellungen" } },
  en: { label: "Grain", presets: { digital: "Digital", "70mm": "70 mm", "35mm": "35 mm", "16mm": "16 mm", custom: "Custom" },
    hints: { digital: "No grain", "70mm": "Whisper", "35mm": "Fine", "16mm": "Classic", custom: "Your own values from the settings" } },
};
const grainText = () => GRAIN_TEXT[uiLang()];

// CSS-Variablen für die Körnung der Zitatkarten. Die Kachel wird nur neu gerechnet, wenn sich der Kontrast ändert.
let grainCache = { key: "", url: "none" };
function grainVars(s, doc) {
  const g = grainValues(s);
  let url = "none";
  if (grainOn(g)) {
    const key = String(g.contrast);
    if (grainCache.key !== key) {
      let next = "none";
      try { const cv = grainCanvas(doc, g.contrast); if (cv) next = 'url("' + cv.toDataURL("image/png") + '")'; } catch (e) { next = "none"; }
      grainCache = { key, url: next };
    }
    url = grainCache.url;
  }
  return {
    "--qc-grain-image": url,
    "--qc-grain-size": Math.round(GRAIN_TILE * g.size) + "px",
    "--qc-grain-opacity": String(grainOn(g) ? g.strength : 0),
  };
}

// Körnung in ein Bild zeichnen (Teilen-Bild). „scale“ gleicht die Bildbreite an die Karte am Bildschirm an.
function paintGrain(c, w, h, s, scale) {
  const g = grainValues(s);
  if (!grainOn(g)) return;
  const tile = grainCanvas(c.canvas.ownerDocument || activeDocument, g.contrast);
  if (!tile) return;
  const pattern = c.createPattern(tile, "repeat");
  if (!pattern) return;
  if (typeof pattern.setTransform === "function" && typeof DOMMatrix === "function") pattern.setTransform(new DOMMatrix().scale(g.size * (scale || 1)));
  c.save();
  c.imageSmoothingEnabled = true;
  c.globalAlpha = g.strength;
  c.fillStyle = pattern;
  c.fillRect(0, 0, w, h);
  c.restore();
}

// Kontrast nach WCAG
const luminance = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

// Eigenschaften auf Deutsch oder Englisch: Compass liest beide Namen, z. B. „kernaussage“ oder „summary“
const PROP_EN = { vorlage: "template", kernaussage: "summary", teilen: "share", geteilt: "shared", thema: "topic", stelle: "location",
  "übersetzung": "translation", bewertung: "rating", notiz: "comment", quellen: "sources", bezug: "about", art: "kind", farbe: "color" };
const fmGet = (fm, key) => {
  if (!fm) return undefined;
  if (fm[key] !== undefined) return fm[key];
  return PROP_EN[key] ? fm[PROP_EN[key]] : undefined;
};
// Name zum Schreiben: den vorhandenen weiterverwenden, sonst je nach Sprache der Notizen (nicht der Oberfläche)
const fmKey = (fm, key) => {
  if (fm && fm[key] !== undefined) return key;
  if (fm && PROP_EN[key] && fm[PROP_EN[key]] !== undefined) return PROP_EN[key];
  return PLUGIN && PLUGIN.settings.noteLang === "en" && PROP_EN[key] ? PROP_EN[key] : key;
};

// Schlüsselwörter in Codeblöcken sind englisch. Die deutschen aus älteren Notizen gelten weiter.
const KEYWORDS_DE = { ordner: "folder", sekunden: "seconds", heute: "today", zitat: "quote", zitate: "quotes", kachel: "tile",
  tageszitat: "dailyquote", erfassen: "capture", medien: "media", leseplan: "readingplan", vorlage: "template", alle: "all", farbe: "color" };
const keyword = (k) => {
  const l = String(k || "").trim().toLowerCase().replace(/[-_\s]/g, "");
  return KEYWORDS_DE[l] || l;
};
const isYes = (v) => /^(ja|yes|true|on|1)$/i.test(String(v == null ? "" : v).trim());
const isToday = (v) => /^(heute|today)$/i.test(String(v == null ? "" : v).trim());
// „schlüssel: wert“-Zeilen eines Codeblocks, Schlüssel auf Englisch vereinheitlicht. Mehrfache Schlüssel (tile) als Liste.
function blockOptions(source) {
  const opt = {}, list = {};
  for (const line of String(source || "").split("\n")) {
    const m = line.match(/^\s*([a-zäöüß][a-zäöüß_ -]*?)\s*:\s*(.+?)\s*$/i);
    if (!m) continue;
    const key = keyword(m[1]);
    (list[key] = list[key] || []).push(m[2]);
    opt[key] = m[2];
  }
  return { opt, list };
}

// Das laufende Plugin, damit Karten seine Einstellungen kennen
let PLUGIN = null;

// Farbthema einer Zitatkarte: Kategorie (Unterordner von 40 Quotes) vor Standard-Thema. „custom“ = eigene Farben.
function quoteTheme(file) {
  const s = PLUGIN ? PLUGIN.settings : DEFAULTS;
  const base = (s.quotesFolder || "40 Quotes") + "/";
  const rest = file && file.path.startsWith(base) ? file.path.slice(base.length) : "";
  const category = rest.includes("/") ? rest.split("/")[0] : "";
  const theme = (category && (s.categoryThemes || {})[category]) || s.quoteTheme || "custom";
  return theme === "custom" || THEMES[theme] ? theme : "custom";
}

function buildCard(el, { author, source, place, url, quote, translation }, theme) {
  el.empty();
  const card = el.createDiv({ cls: "quote-card is-" + (theme || "custom") });
  const line = [author, source, place].filter(Boolean).join(" · ");
  if (line || url) {
    const p = card.createEl("p", { cls: "quote-card-source" });
    if (line) p.appendText(line);
    if (url) {
      if (line) p.appendText(" · ");
      const B = baseText();
      const a = p.createEl("a", {
        cls: "quote-card-link",
        text: B.link,
        href: url.href,
        attr: { target: "_blank", rel: "noopener noreferrer", "aria-label": B.linkAria(url.hostname) },
      });
      setIcon(a.createSpan({ cls: "quote-card-arrow", attr: { "aria-hidden": "true" } }), "arrow-up-right");
    }
  }
  const q = card.createEl("p", { cls: "quote-card-text" });
  q.createSpan({ cls: "quote-card-mark", text: "“", attr: { "aria-hidden": "true" } });
  q.createSpan({ cls: "quote-card-quote", text: quote });
  if (translation) card.createEl("p", { cls: "quote-card-translation", text: translation, attr: { lang: uiLang() } });
}

// Link-Ziel aus "[[Notiz|Text]]" oder "Notiz"
const linkTarget = (v) => String(Array.isArray(v) ? v[0] : v || "").trim().replace(/^\[\[|\]\]$/g, "").split("|")[0].trim();

// Klick oder Enter auf den Zitattext öffnet die Notiz des Zitats
function makeOpenable(app, card, file) {
  const text = card.querySelector(".quote-card-text");
  if (!text) return;
  text.addClass("quote-rotator-open");
  text.setAttr("role", "link");
  text.setAttr("tabindex", "0");
  text.setAttr("title", baseText().openQuote);
  const open = () => app.workspace.openLinkText(file.path, "", false);
  text.addEventListener("click", open);
  text.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
}

