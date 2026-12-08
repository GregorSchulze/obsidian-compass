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
  grainStrength: 27,
  grainSize: 1,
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
// Ein Rauschbild mit festem Startwert, damit es überall gleich aussieht. Es besteht aus hellen und dunklen Körnern
// mit Deckkraft, nicht aus Grau zum Verrechnen: so bleibt es auf jeder Farbe sichtbar, auch auf Weiß und Schwarz.
// Gerechnet wird in Gerätepixeln und 1:1 angezeigt: kein Hochskalieren, also keine Blöcke und keine Nahtlinien.
const GRAIN_TILE = 200; // Kachel in CSS-Pixeln
const GRAIN_SPREAD = 0.3; // Streuung des Korns vor der Deckkraft
const GRAIN_ALPHA = 380; // Deckkraft je Einheit Abweichung, bei Kontrast 100 %
const GRAIN_EDGE = 0.6; // unter 1: härtere Kornkanten
const GRAIN_GAIN = 0.45; // Stärke → Deckkraft, bezogen auf die hellste Kornsorte
// Helle Körner fallen auf hellen Flächen kaum auf, dunkle nicht auf dunklen. Darum gibt es zwei Kacheln:
// für helle Karten (Bezugshelligkeit 0,82) und für dunkle (0,18). Die Gewichte sorgen dafür, dass helle und
// dunkle Körner die Fläche gleich stark aufhellen bzw. abdunkeln, so funkelt das Korn wie auf Film.
const GRAIN_LUM = { light: 0.82, dark: 0.18 };
function grainWeights(lum) {
  const l = Math.min(0.92, Math.max(0.08, Number(lum) || GRAIN_LUM.light));
  const white = 1 / (1 - l), black = 1 / l, boost = Math.max(white, black);
  return { white: white / boost, black: black / boost, boost };
}
// Deckkraft der Kachel für eine Fläche dieser Helligkeit
const grainOpacity = (g, lum) => (grainOn(g) ? Math.min(1, g.strength * GRAIN_GAIN * grainWeights(lum).boost) : 0);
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

// Box-Weichzeichner mit Umlauf an den Rändern: die Kachel bleibt nahtlos. Zwei Durchgänge ähneln einem Gauß.
// Nahtloser Gauß-Weichzeichner: die Ränder laufen um, damit die Kachel ohne Kante wiederholt werden kann.
// sigma in Pixeln, auch Bruchteile, damit die Korngröße stufenlos wirkt.
function gaussWrap(a, size, sigma) {
  if (!(sigma >= 0.3)) return;
  const r = Math.min(Math.ceil(sigma * 3), (size >> 1) - 1);
  if (r < 1) return;
  const k = new Float32Array(2 * r + 1);
  let total = 0;
  for (let i = -r; i <= r; i++) total += (k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma)));
  for (let i = 0; i < k.length; i++) k[i] /= total;
  const idx = new Int32Array(size + 2 * r);
  for (let i = 0; i < idx.length; i++) idx[i] = (((i - r) % size) + size) % size;
  const tmp = new Float32Array(a.length);
  for (let y = 0; y < size; y++) {
    const row = y * size;
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (let j = 0; j < k.length; j++) v += k[j] * a[row + idx[x + j]];
      tmp[row + x] = v;
    }
  }
  for (let y = 0; y < size; y++) {
    const row = y * size;
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (let j = 0; j < k.length; j++) v += k[j] * tmp[idx[y + j] * size + x];
      a[row + x] = v;
    }
  }
}
// Auf Mittelwert 0 und Streuung 1 bringen, damit Kontrast und Stärke bei jeder Korngröße gleich wirken
function unitNoise(a) {
  let sum = 0, sq = 0;
  for (let i = 0; i < a.length; i++) { sum += a[i]; sq += a[i] * a[i]; }
  const mean = sum / a.length, sd = Math.sqrt(Math.max(1e-9, sq / a.length - mean * mean));
  for (let i = 0; i < a.length; i++) a[i] = (a[i] - mean) / sd;
}

// Nahtloses Filmkorn als Canvas; null, wenn kein Canvas zur Verfügung steht.
// feature: Korngröße in Pixeln der Kachel, tile: Kantenlänge in Pixeln.
// Das Korn ist ein Bandpass: Rauschen in Korngröße, davon die groben Anteile abgezogen. So bleiben die Körner scharf
// und es entstehen keine weichen Wolken. Eine leichte gröbere Lage lässt sie wie bei Film etwas klumpen, bei grobem Korn mehr.
function grainCanvas(doc, contrast, feature, tile, lum) {
  feature = Math.max(0.5, Number(feature) || 1);
  tile = Math.max(16, Math.round(Number(tile) || GRAIN_TILE));
  const cv = doc && typeof doc.createElement === "function" ? doc.createElement("canvas") : null;
  const c = cv && cv.getContext && cv.getContext("2d");
  if (!c) return null;
  cv.width = cv.height = tile;
  const n = tile * tile;
  let seed = 0x2f6b3a91;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => rnd() + rnd() + rnd() - 1.5;
  const fine = new Float32Array(n), clump = new Float32Array(n);
  for (let i = 0; i < n; i++) { fine[i] = gauss(); clump[i] = gauss(); }
  // Korn in Korngröße, davon die groben Anteile abgezogen (Bandpass), damit keine weichen Wolken entstehen
  const sigma = Math.max(0, (feature - 1.4) * 0.7);
  gaussWrap(fine, tile, sigma);
  const low = Float32Array.from(fine);
  gaussWrap(low, tile, 2 * sigma + 1.5);
  for (let i = 0; i < n; i++) fine[i] -= 0.75 * low[i];
  gaussWrap(clump, tile, Math.max(1, 0.9 * feature));
  unitNoise(fine);
  unitNoise(clump);
  // Klumpen nur andeutungsweise bei feinem Korn (Korngröße in CSS-Pixeln unter 1), etwas mehr bei grobem
  const wc = Math.min(0.35, Math.max(0.1, (feature / Math.max(1, tile / GRAIN_TILE) - 0.8) * 0.5));
  const wf = Math.sqrt(1 - wc * wc);
  // Harte Kornkanten: Werte nahe null werden gespreizt, so wechselt hell und dunkel steil statt weich verlaufend
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = wf * fine[i] + wc * clump[i];
    mix[i] = Math.sign(v) * Math.pow(Math.abs(v), GRAIN_EDGE);
  }
  unitNoise(mix);
  const wt = grainWeights(lum);
  const img = c.createImageData(tile, tile);
  for (let i = 0; i < n; i++) {
    const v = mix[i] * GRAIN_SPREAD;
    const o = i * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = v > 0 ? 255 : 0;
    img.data[o + 3] = Math.min(255, Math.round(Math.abs(v) * GRAIN_ALPHA * contrast * (v > 0 ? wt.white : wt.black)));
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// Körnungsstufen, benannt nach Filmformaten: je größer das Format, desto feiner wirkt das Korn im Bild.
// Die Standardwerte in DEFAULTS entsprechen „16mm“.
const GRAIN_PRESETS = {
  digital: { grainStrength: 0, grainSize: 1, grainContrast: 0 },
  "70mm": { grainStrength: 11, grainSize: 0.8, grainContrast: 100 },
  "35mm": { grainStrength: 18, grainSize: 0.9, grainContrast: 100 },
  "16mm": { grainStrength: 27, grainSize: 1, grainContrast: 100 },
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

// CSS-Variablen für die Körnung der Zitatkarten. Die Kachel entsteht in Gerätepixeln (Retina 2×, iPhone 3×)
// und wird als kleine Bild-Adresse (blob:) gesetzt. Neu gerechnet wird nur, wenn sich Kontrast, Größe oder Auflösung ändern;
// bis die neue Kachel fertig ist, bleibt die alte stehen. onReady zeichnet danach neu.
const grainCache = { light: { key: "", url: "none", pending: "", blob: "" }, dark: { key: "", url: "none", pending: "", blob: "" } };
function grainVars(s, doc, onReady) {
  const g = grainValues(s);
  if (grainOn(g)) {
    const win = doc && doc.defaultView;
    const dpr = Math.min(3, Math.max(1, Number(win && win.devicePixelRatio) || 1));
    const tilePx = Math.round(GRAIN_TILE * dpr);
    for (const kind of ["light", "dark"]) {
      const key = [g.contrast, g.size, tilePx, kind].join("|");
      const cache = grainCache[kind];
      if (cache.key !== key && cache.pending !== key) makeGrainImage(doc, g.contrast, g.size * dpr, tilePx, key, kind, onReady);
    }
  }
  return {
    "--qc-grain-image": grainOn(g) ? grainCache.light.url : "none",
    "--qc-grain-image-dark": grainOn(g) ? grainCache.dark.url : "none",
    "--qc-grain-size": GRAIN_TILE + "px",
    "--qc-grain-opacity": String(grainOpacity(g, GRAIN_LUM.light)),
    "--qc-grain-opacity-dark": String(grainOpacity(g, GRAIN_LUM.dark)),
  };
}
function makeGrainImage(doc, contrast, feature, tilePx, key, kind, onReady) {
  let cv = null;
  try { cv = grainCanvas(doc, contrast, feature, tilePx, GRAIN_LUM[kind]); } catch (e) { cv = null; }
  if (!cv) return;
  const cache = grainCache[kind];
  const done = (url, blobUrl) => {
    if (cache.blob) { try { URL.revokeObjectURL(cache.blob); } catch (e) { /* schon frei */ } }
    Object.assign(cache, { key, url, pending: "", blob: blobUrl || "" });
    if (typeof onReady === "function") onReady();
  };
  if (typeof cv.toBlob === "function" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    cache.pending = key;
    cv.toBlob((blob) => {
      if (cache.pending !== key) return; // inzwischen neuere Werte
      if (!blob) { cache.pending = ""; return; }
      const u = URL.createObjectURL(blob);
      done('url("' + u + '")', u);
    }, "image/png");
  } else {
    done('url("' + cv.toDataURL("image/png") + '")', "");
  }
}

// Körnung in ein Bild zeichnen (Teilen-Bild). „scale“ gleicht die Bildbreite an die Karte am Bildschirm an.
// Die Kachel entsteht passend zur Bildgröße und wird 1:1 gekachelt, ohne Skalieren.
let shareGrain = { key: "", tile: null };
function paintGrain(c, w, h, s, scale) {
  const g = grainValues(s);
  if (!grainOn(g)) return;
  const feature = g.size * (scale || 1);
  // Helligkeit der Fläche an der Ecke messen, damit helle und dunkle Körner gleich stark wirken
  let lum = GRAIN_LUM.light;
  try {
    const px = c.getImageData(2, 2, 1, 1).data;
    lum = Math.round(((px[0] + px[1] + px[2]) / 765) * 20) / 20;
  } catch (e) { /* ohne Lesezugriff: helle Fläche annehmen */ }
  const key = [g.contrast, feature.toFixed(3), lum].join("|");
  if (shareGrain.key !== key) shareGrain = { key, tile: grainCanvas(c.canvas.ownerDocument || activeDocument, g.contrast, feature, 512, lum) };
  if (!shareGrain.tile) return;
  const pattern = c.createPattern(shareGrain.tile, "repeat");
  if (!pattern) return;
  c.save();
  c.globalAlpha = grainOpacity(g, lum);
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

