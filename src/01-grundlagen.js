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
  // Körnung (Grain) auf Zitatkarten und Teilen-Bildern, wie bei Kada Cam: an/aus, Stärke 0–10, Körnung
  grainOn: true,
  grainAmount: 7,
  grainType: "classic",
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
// Filmkorn nach physikalischem Vorbild: Silberkörner als kleine Kreise mit gestreuter Größe (log-normal),
// zufällig verteilt in vier dünnen Schichten wie in einer Filmemulsion. Fein gerastert, auf Gerätepixel gemittelt
// und leicht weichgezeichnet wie durch ein Vergrößerungsobjektiv. Die Fläche läuft an den Rändern um (Torus),
// darum ist die Kachel nahtlos. Fester Startwert: das Korn sieht überall gleich aus.
// Bedienung wie bei Kada Cam: Grain an/aus, Stärke 0–10 und eine von vier Körnungen.
const GRAIN_TILE = 256; // Kachel in CSS-Pixeln
// r: mittlerer Kornradius, blur: Objektiv, beides in CSS-Pixeln; spread: Streuung der Korngröße
const GRAIN_TYPES = {
  fine: { r: 0.22, spread: 0.3, blur: 0.22, seed: 11 },
  classic: { r: 0.34, spread: 0.4, blur: 0.26, seed: 23 },
  coarse: { r: 0.52, spread: 0.45, blur: 0.3, seed: 37 },
  bw: { r: 0.4, spread: 0.8, blur: 0.26, seed: 53 },
};
const GRAIN_LAYERS = 4; // Schichten der Emulsion
const GRAIN_COVER = 0.18; // Anteil, den jede Schicht mit Körnern bedeckt: so bleiben die Körner einzeln
const GRAIN_ALPHA = 114; // Deckkraft je Einheit Abweichung
const GRAIN_GAIN = 0.018; // Stärke (0–10) → Deckkraft, bezogen auf die hellste Kornsorte
// Helle Körner fallen auf hellen Flächen kaum auf, dunkle nicht auf dunklen. Darum gibt es zwei Kacheln:
// für helle Karten (Bezugshelligkeit 0,82) und für dunkle (0,18). Die Gewichte sorgen dafür, dass helle und
// dunkle Körner die Fläche gleich stark aufhellen bzw. abdunkeln, so funkelt das Korn wie auf Film.
const GRAIN_LUM = { light: 0.82, dark: 0.18 };
function grainWeights(lum) {
  const l = Math.min(0.92, Math.max(0.08, Number(lum) || GRAIN_LUM.light));
  const white = 1 / (1 - l), black = 1 / l, boost = Math.max(white, black);
  return { white: white / boost, black: black / boost, boost };
}
const clampNum = (v, min, max, fallback) => {
  if (v === null || v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const grainValues = (s) => ({
  on: !s || s.grainOn !== false,
  amount: Math.round(clampNum(s && s.grainAmount, 0, 10, DEFAULTS.grainAmount) * 10) / 10,
  type: s && Object.prototype.hasOwnProperty.call(GRAIN_TYPES, s.grainType) ? s.grainType : DEFAULTS.grainType,
});
const grainOn = (g) => g.on && g.amount > 0;
// Deckkraft der Kachel für eine Fläche dieser Helligkeit
const grainOpacity = (g, lum) => (grainOn(g) ? Math.min(1, g.amount * GRAIN_GAIN * grainWeights(lum).boost) : 0);

// Nahtloser Gauß-Weichzeichner: die Ränder laufen um, damit die Kachel ohne Kante wiederholt werden kann.
// sigma in Pixeln, auch Bruchteile.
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
// Auf Mittelwert 0 und Streuung 1 bringen, damit die Stärke bei jeder Körnung gleich wirkt
function unitNoise(a) {
  let sum = 0, sq = 0;
  for (let i = 0; i < a.length; i++) { sum += a[i]; sq += a[i] * a[i]; }
  const mean = sum / a.length, sd = Math.sqrt(Math.max(1e-9, sq / a.length - mean * mean));
  for (let i = 0; i < a.length; i++) a[i] = (a[i] - mean) / sd;
}

// Kornfeld: size × size Pixel, scale = Pixel je CSS-Pixel. Ergebnis: Werte um 0, positiv = mehr Silber (dunkler).
const grainFields = new Map();
function grainField(type, size, scale) {
  const t = GRAIN_TYPES[type] || GRAIN_TYPES[DEFAULTS.grainType];
  size = Math.max(8, Math.min(1024, Math.round(Number(size) || GRAIN_TILE)));
  scale = Math.max(0.25, Math.min(4, Number(scale) || 1));
  const key = [type, size, scale.toFixed(3)].join("|");
  if (grainFields.has(key)) return grainFields.get(key);
  const rOut = t.r * scale;
  const ss = rOut < 1.2 ? 4 : 3; // Überabtastung, damit auch Körner unter einem Pixel rund werden
  const S = size * ss;
  const count = new Uint8Array(S * S), mark = new Uint8Array(S * S);
  let seed = t.seed * 0x9e3779b1;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let v = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  const rMean = rOut * ss, er2 = rMean * rMean * Math.exp(t.spread * t.spread);
  const grains = Math.round((-Math.log(1 - GRAIN_COVER) / (Math.PI * er2)) * S * S);
  for (let layer = 0; layer < GRAIN_LAYERS; layer++) {
    mark.fill(0);
    for (let k = 0; k < grains; k++) {
      const cx = rnd() * S, cy = rnd() * S;
      const r = rMean * Math.exp(t.spread * gauss() - (t.spread * t.spread) / 2), r2 = r * r;
      const y0 = Math.floor(cy - r), y1 = Math.ceil(cy + r), x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r);
      for (let y = y0; y <= y1; y++) {
        const dy = y + 0.5 - cy, dy2 = dy * dy;
        if (dy2 > r2) continue;
        const row = (((y % S) + S) % S) * S;
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - cx;
          if (dx * dx + dy2 <= r2) mark[row + (((x % S) + S) % S)] = 1;
        }
      }
    }
    for (let i = 0; i < mark.length; i++) count[i] += mark[i];
  }
  const field = new Float32Array(size * size);
  for (let y = 0; y < S; y++) {
    const row = ((y / ss) | 0) * size;
    for (let x = 0; x < S; x++) field[row + ((x / ss) | 0)] += count[y * S + x];
  }
  gaussWrap(field, size, t.blur * scale);
  unitNoise(field);
  if (grainFields.size > 6) grainFields.delete(grainFields.keys().next().value);
  grainFields.set(key, field);
  return field;
}

// Kachel als Canvas: weiße und schwarze Körner mit Deckkraft, gewichtet für eine Fläche der Helligkeit lum.
// null, wenn kein Canvas zur Verfügung steht.
function grainTile(doc, type, size, scale, lum) {
  const cv = doc && typeof doc.createElement === "function" ? doc.createElement("canvas") : null;
  const c = cv && cv.getContext && cv.getContext("2d");
  if (!c) return null;
  const field = grainField(type, size, scale);
  const n = Math.round(Math.sqrt(field.length));
  cv.width = cv.height = n;
  const wt = grainWeights(lum);
  const img = c.createImageData(n, n);
  for (let i = 0; i < field.length; i++) {
    const v = field[i], o = i * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = v > 0 ? 0 : 255;
    img.data[o + 3] = Math.min(255, Math.round(Math.abs(v) * GRAIN_ALPHA * (v > 0 ? wt.black : wt.white)));
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// Kleines Muster für die Auswahlknöpfe: Ausschnitt vergrößert, auf neutralem Grau
function grainThumb(doc, type, px) {
  const cv = doc.createElement("canvas");
  cv.width = cv.height = px;
  cv.addClass("qc-grain-thumb");
  const c = cv.getContext && cv.getContext("2d");
  if (!c) return cv;
  const tile = grainTile(doc, type, 48, 2, GRAIN_LUM.light);
  c.fillStyle = "#cdd2d4";
  c.fillRect(0, 0, px, px);
  if (tile) { c.globalAlpha = 0.95; c.drawImage(tile, 0, 0); }
  return cv;
}

const GRAIN_TEXT = {
  de: {
    label: "Grain", on: "Grain", strength: "Stärke", type: "Körnung",
    types: { fine: "Fein", classic: "Klassisch", coarse: "Grob", bw: "Körnig" },
    hints: { fine: "ISO 100", classic: "ISO 400", coarse: "ISO 1600", bw: "S/W 3200" },
  },
  en: {
    label: "Grain", on: "Grain", strength: "Strength", type: "Grain type",
    types: { fine: "Fine", classic: "Classic", coarse: "Coarse", bw: "Grainy" },
    hints: { fine: "ISO 100", classic: "ISO 400", coarse: "ISO 1600", bw: "B/W 3200" },
  },
};
const grainText = () => GRAIN_TEXT[uiLang()];
const grainAmountLabel = (v) => GRAIN_TEXT[uiLang()].strength + " : " + (Math.round(Number(v) * 10) / 10).toFixed(1);

// CSS-Variablen für die Körnung der Zitatkarten. Die Kachel entsteht in Gerätepixeln (Retina 2×, iPhone 3×)
// und wird als kleine Bild-Adresse (blob:) gesetzt. Neu gerechnet wird nur, wenn sich Körnung oder Auflösung ändern;
// bis die neue Kachel fertig ist, bleibt die alte stehen. Gerechnet wird kurz nach dem Aufruf, damit Obsidian
// nicht beim Zeichnen wartet. onReady zeichnet danach neu.
const grainCache = { light: { key: "", url: "none", pending: "", blob: "" }, dark: { key: "", url: "none", pending: "", blob: "" } };
function grainVars(s, doc, onReady) {
  const g = grainValues(s);
  if (grainOn(g)) {
    const win = doc && doc.defaultView;
    const dpr = Math.min(3, Math.max(1, Number(win && win.devicePixelRatio) || 1));
    const tilePx = Math.round(GRAIN_TILE * dpr);
    for (const kind of ["light", "dark"]) {
      const key = [g.type, tilePx, kind].join("|");
      const cache = grainCache[kind];
      if (cache.key !== key && cache.pending !== key) makeGrainImage(doc, g.type, tilePx, dpr, key, kind, onReady);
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
function makeGrainImage(doc, type, tilePx, dpr, key, kind, onReady) {
  const cache = grainCache[kind];
  const done = (url, blobUrl) => {
    if (cache.blob) { try { URL.revokeObjectURL(cache.blob); } catch (e) { /* schon frei */ } }
    Object.assign(cache, { key, url, pending: "", blob: blobUrl || "" });
    if (typeof onReady === "function") onReady();
  };
  const build = () => {
    if (cache.pending !== key) return; // inzwischen neuere Werte
    let cv = null;
    try { cv = grainTile(doc, type, tilePx, dpr, GRAIN_LUM[kind]); } catch (e) { cv = null; }
    if (!cv) { cache.pending = ""; return; }
    if (typeof cv.toBlob === "function" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      cv.toBlob((blob) => {
        if (cache.pending !== key) return;
        if (!blob) { cache.pending = ""; return; }
        const u = URL.createObjectURL(blob);
        done('url("' + u + '")', u);
      }, "image/png");
    } else {
      done('url("' + cv.toDataURL("image/png") + '")', "");
    }
  };
  // Ohne Canvas gar nicht erst vormerken
  const probe = doc && typeof doc.createElement === "function" ? doc.createElement("canvas") : null;
  if (!(probe && probe.getContext && probe.getContext("2d"))) return;
  cache.pending = key;
  const win = (doc && doc.defaultView) || null;
  if (win && typeof win.setTimeout === "function") win.setTimeout(build, 0);
  else build();
}

// Körnung in ein Bild zeichnen (Teilen-Bild). „scale“ gleicht die Bildbreite an die Karte am Bildschirm an.
// Die Kachel entsteht passend zur Bildgröße und wird 1:1 gekachelt, ohne Skalieren.
let shareGrain = { key: "", tile: null };
function paintGrain(c, w, h, s, scale) {
  const g = grainValues(s);
  if (!grainOn(g)) return;
  scale = Math.max(0.5, Math.min(4, Number(scale) || 1));
  // Helligkeit der Fläche an der Ecke messen, damit helle und dunkle Körner gleich stark wirken
  let lum = GRAIN_LUM.light;
  try {
    const px = c.getImageData(2, 2, 1, 1).data;
    lum = Math.round(((px[0] + px[1] + px[2]) / 765) * 20) / 20;
  } catch (e) { /* ohne Lesezugriff: helle Fläche annehmen */ }
  const size = Math.round(GRAIN_TILE * scale);
  const key = [g.type, size, lum].join("|");
  if (shareGrain.key !== key) shareGrain = { key, tile: grainTile(c.canvas.ownerDocument || activeDocument, g.type, size, scale, lum) };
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

