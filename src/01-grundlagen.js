"use strict";
// Compass: Ein Codeblock ```quote-card``` zeigt das Zitat der Notiz als Karte.
// Zitat aus der Eigenschaft „quote“ oder dem Notiznamen, Quelle aus „author“, „source“ und „stelle“,
// Link aus „link“, Übersetzung aus „übersetzung“.
// Alles wird als Text gesetzt, nie als HTML. Links nur mit http oder https.
// Außerdem: ```note-header``` für einen farbigen Kopf in normalen Notizen.
// Aussehen in Einstellungen → Compass, getrennt nach Quotes und Notizen, gespeichert als CSS-Variablen.
const { Plugin, MarkdownRenderChild, PluginSettingTab, Setting, setIcon, getIcon, getIconIds, Notice, Modal, FuzzySuggestModal, MarkdownView, Platform, normalizePath, Scope } = require("obsidian");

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
  // Design der Zitate: "classic" (Schrift aus den Einstellungen), "avenir" (alles in Avenir Next)
  // oder "pairing" (Avenir Next trägt das Zitat, die klassische Schrift setzt Akzente)
  quoteLayout: "classic",
  // Strich ober- und/oder unterhalb des Zitats: "none", "above", "below" oder "both"
  quoteRule: "none",
  // Ausrichtung aller Zitate: "left", "center" oder "right"; einzelne Zitate mit der Eigenschaft „align“
  quoteAlign: "left",
  // Körnung (Grain) auf Zitatkarten und Teilen-Bildern, wie bei Kada Cam: an/aus, Stärke 0–10, Körnung
  grainOn: true,
  grainAmount: 7,
  grainType: "classic",
  // Verlauf sowie Kratzer & Staub, ebenfalls wie bei Kada Cam. Zunächst aus, damit bestehende Karten bleiben, wie sie sind.
  gradientOn: false,
  gradientAmount: 6,
  gradientType: "pastel",
  dustOn: false,
  dustAmount: 5,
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
  // Cursor beim Öffnen unter den ersten Compass-Block setzen, damit die Karte statt ihres Codes erscheint
  cursorGuard: true,
  // Eigenschaften beim Öffnen einer Notiz einklappen
  foldProperties: false,
  // Startseite beim Start öffnen (wie das Plugin Homepage), siehe 07-startseite-oeffnen.js
  homeOpen: false,
  homeNote: "",
  homeView: "preview",
  homeTabs: "keep",
  homeWhenEmpty: false,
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

// Design, Ausrichtung, Schriftstärke und Striche der Zitatkarten, nur bekannte Werte
const QUOTE_LAYOUTS = ["classic", "avenir", "pairing"];
const layoutOf = (v) => (QUOTE_LAYOUTS.includes(v) ? v : "classic");
const QUOTE_RULES = ["none", "above", "below", "both"];
const ruleOf = (v) => (QUOTE_RULES.includes(v) ? v : "none");
const ruleAbove = (r) => r === "above" || r === "both";
const ruleBelow = (r) => r === "below" || r === "both";
// Zwei Stärken genügen (Regular oder Bold); ab 600 gilt eine gespeicherte Dicke als Bold
const isBold = (v) => Number(v) >= 600;
const ALIGN_WORDS = { left: "left", links: "left", linksbündig: "left", center: "center", centre: "center", centered: "center", mitte: "center",
  mittig: "center", zentriert: "center", right: "right", rechts: "right", rechtsbündig: "right" };
const alignOf = (v) => {
  const k = plain(v).toLowerCase();
  return Object.prototype.hasOwnProperty.call(ALIGN_WORDS, k) ? ALIGN_WORDS[k] : "";
};
// Aussehen einer Karte: aus dem Teilen-Dialog (data.layout, data.bold, data.rule), vom Zitat (align) oder aus den Einstellungen
function cardLook(data) {
  const s = PLUGIN ? PLUGIN.settings : DEFAULTS;
  const d = data || {};
  return {
    layout: layoutOf(d.layout || s.quoteLayout),
    align: alignOf(d.align) || alignOf(s.quoteAlign) || "left",
    bold: typeof d.bold === "boolean" ? d.bold : isBold(s.quoteWeight),
    rule: ruleOf(d.rule || s.quoteRule),
  };
}
// Klassen der Karte: Farbthema, Design, Ausrichtung, Bold und Striche
function cardClass(theme, data) {
  const k = cardLook(data);
  return "quote-card is-" + (theme || "custom") + (k.layout !== "classic" ? " is-layout-" + k.layout : "") +
    (k.align !== "left" ? " is-align-" + k.align : "") + (k.bold ? " is-bold" : "") +
    (ruleAbove(k.rule) ? " has-rule-above" : "") + (ruleBelow(k.rule) ? " has-rule-below" : "");
}
// Absätze: eine Leerzeile trennt sie; einzelne Zeilenumbrüche bleiben Umbrüche im Absatz
const quoteParas = (text) => String(text == null ? "" : text).split(/\n[^\S\n]*\n\s*/);
// Akzente: *Wort* oder **Wort** (innen ohne Leerzeichen am Rand), z. B. für die zweite Schrift im Pairing.
// Ergebnis: Teile mit Text, ob Akzent und wie viele Sternchen davor und danach standen.
const ACCENT_RE = /(\*\*?)([^*\s](?:[^*\n]*[^*\s])?)\1/g;
function quoteRuns(text) {
  const s = String(text == null ? "" : text), out = [];
  let last = 0;
  for (const m of s.matchAll(ACCENT_RE)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), accent: false, mark: 0 });
    out.push({ text: m[2], accent: true, mark: m[1].length });
    last = m.index + m[0].length;
  }
  if (last < s.length || !out.length) out.push({ text: s.slice(last), accent: false, mark: 0 });
  return out;
}
// Zitattext ohne Sternchen, z. B. für Vorlesen und Dateinamen
const quotePlain = (text) => quoteRuns(text).map((r) => r.text).join("");
function fillQuote(el, quote) {
  el.empty();
  for (const p of quoteParas(quote)) {
    const para = el.createSpan({ cls: "quote-card-para" });
    for (const r of quoteRuns(p)) {
      if (r.accent) para.createEl("em", { cls: "quote-card-accent", text: r.text, attr: { "data-mark": String(r.mark) } });
      else para.appendText(r.text);
    }
  }
}
// Lange Zitate passen in die Karte: bis etwa 160 Zeichen und 6 Zeilen volle Größe, darüber sanft kleinere Schrift
// (höchstens bis 68 %, so bleibt sie größer als der Fließtext), die Karte wächst in der Höhe mit.
// Leerzeilen zwischen Absätzen zählen als halbe Zeile.
function quoteFit(text) {
  const raw = String(text == null ? "" : text).replace(/\r\n?/g, "\n").trim();
  if (!raw) return 1;
  const chars = quotePlain(raw).replace(/\s+/g, " ").length;
  const lines = raw.split("\n").reduce((n, l) => n + (l.trim() ? 1 : 0.5), 0);
  const load = Math.max(1, chars / 160, lines / 6);
  return Math.round(Math.max(0.68, Math.pow(load, -0.4)) * 100) / 100;
}
// Gedicht: mindestens drei Zeilen, keine länger als 60 Zeichen. Dann zählt die längste Zeile, damit Verse auch auf
// dem iPhone nicht mitten in der Zeile umbrechen. Sonst 0 (Fließtext bricht ohnehin um).
function quoteCols(text) {
  const lines = String(text == null ? "" : text).split(/\r?\n/).map((l) => quotePlain(l).trim()).filter(Boolean);
  if (lines.length < 3) return 0;
  const longest = Math.max(...lines.map((l) => l.length));
  return longest <= 60 ? longest : 0;
}
// Faktor und längste Zeile an den Zitattext hängen, Klassen an die Karte; styles.css rechnet daraus die Schriftgröße
function fitQuote(el, text) {
  const box = (el && typeof el.closest === "function" && el.closest(".quote-card-text")) || el;
  if (!box) return;
  const fit = quoteFit(text), cols = quoteCols(text);
  if (typeof box.setCssProps === "function") box.setCssProps({ "--qc-quote-fit": String(fit), "--qc-quote-cols": String(cols || 1) });
  const card = typeof box.closest === "function" ? box.closest(".quote-card") : null;
  if (card && typeof card.toggleClass === "function") {
    card.toggleClass("is-long", fit < 1);
    card.toggleClass("is-verse", cols > 0);
  }
}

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

// Zufallszahlen mit festem Startwert (mulberry32): gleiches Muster bei jedem Aufruf
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let v = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
};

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
  const rnd = seeded(t.seed * 0x9e3779b1);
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
      if (cache.key !== key && cache.pending !== key) makeTileImage(doc, cache, key, () => grainTile(doc, g.type, tilePx, dpr, GRAIN_LUM[kind]), onReady);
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
// Kachel kurz nach dem Aufruf rechnen und als blob:-Adresse in cache ablegen (auch für Kratzer & Staub).
// make() liefert ein Canvas oder null. Die vorige Adresse wird freigegeben.
function makeTileImage(doc, cache, key, make, onReady) {
  const done = (url, blobUrl) => {
    if (cache.blob) { try { URL.revokeObjectURL(cache.blob); } catch (e) { /* schon frei */ } }
    Object.assign(cache, { key, url, pending: "", blob: blobUrl || "" });
    if (typeof onReady === "function") onReady();
  };
  const build = () => {
    if (cache.pending !== key) return; // inzwischen neuere Werte
    let cv = null;
    try { cv = make(); } catch (e) { cv = null; }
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
// Helligkeit der Fläche an der Ecke (0–1, auf 0,05 gerundet); ohne Lesezugriff: helle Fläche annehmen
function cornerLum(c) {
  try {
    const px = c.getImageData(2, 2, 1, 1).data;
    return Math.round(((px[0] + px[1] + px[2]) / 765) * 20) / 20;
  } catch (e) { return GRAIN_LUM.light; }
}
function paintGrain(c, w, h, s, scale, lum) {
  const g = grainValues(s);
  if (!grainOn(g)) return;
  scale = Math.max(0.5, Math.min(4, Number(scale) || 1));
  // Helligkeit der Kartenfarbe, damit helle und dunkle Körner gleich stark wirken
  if (!Number.isFinite(lum)) lum = cornerLum(c);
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

// ---------- Verlauf sowie Kratzer & Staub (Hintergrund) ----------
// Wie bei Kada Cam: je Effekt ein Schalter und eine Stärke von 0 bis 10; den Verlauf gibt es in vier Arten.
// Aus denselben Daten entstehen CSS-Verläufe für die Karten und Canvas-Verläufe für das Teilen-Bild.
// Ebenen der Karte: Farbe, Verlauf (.quote-card-fx), Grain (::before), Kratzer & Staub (::after), Text.
// Farbstopps: [r, g, b, Deckkraft bei Stärke 10, Position 0–1]. Radial: Mitte „at“ und Radius „size“ relativ zur Fläche.
const GRADIENT_TYPES = {
  soft: [{ type: "linear", angle: 160, stops: [[255, 255, 255, 0.55, 0], [255, 255, 255, 0, 0.5], [0, 0, 0, 0, 0.5], [0, 0, 0, 0.42, 1]] }],
  leak: [
    { type: "radial", at: [0, 0], size: 0.8, stops: [[255, 145, 75, 0.85, 0], [255, 185, 120, 0.4, 0.42], [255, 185, 120, 0, 1]] },
    { type: "radial", at: [1, 1], size: 0.55, stops: [[255, 90, 70, 0.45, 0], [255, 90, 70, 0, 1]] },
  ],
  pastel: [{ type: "linear", angle: 180, stops: [[214, 160, 140, 0.7, 0], [200, 214, 222, 0.55, 0.32], [212, 160, 135, 0.65, 0.56], [200, 214, 222, 0.5, 0.78], [160, 204, 186, 0.72, 1]] }],
  vignette: [{ type: "radial", at: [0.5, 0.45], size: 0.85, stops: [[0, 0, 0, 0, 0.42], [0, 0, 0, 0.55, 1]] }],
};
// Auf dunklen Karten werden helle und farbige Verläufe zurückgenommen, damit die Karte dunkel bleibt
const GRADIENT_DARK = { soft: 0.6, leak: 0.5, pastel: 0.4, vignette: 1 };
const fxAmount = (v, fallback) => Math.round(clampNum(v, 0, 10, fallback) * 10) / 10;
const gradientValues = (s) => ({
  on: !!(s && s.gradientOn === true),
  amount: fxAmount(s && s.gradientAmount, DEFAULTS.gradientAmount),
  type: s && Object.prototype.hasOwnProperty.call(GRADIENT_TYPES, s.gradientType) ? s.gradientType : DEFAULTS.gradientType,
});
const dustValues = (s) => ({
  on: !!(s && s.dustOn === true),
  amount: fxAmount(s && s.dustAmount, DEFAULTS.dustAmount),
});
const fxOn = (v) => !!(v && v.on && v.amount > 0);
const gradientAlpha = (g, dark) => Math.min(1, g.amount / 10) * (dark ? GRADIENT_DARK[g.type] : 1);
const rgba = (st, k) => "rgba(" + st[0] + ", " + st[1] + ", " + st[2] + ", " + (st[3] * k).toFixed(3) + ")";

// Verlauf als CSS (Karten und Vorschaubilder). Nur Zahlen aus den festen Arten, nie Text aus Einstellungen.
function gradientCss(g, dark) {
  if (!fxOn(g)) return "none";
  const k = gradientAlpha(g, dark);
  return GRADIENT_TYPES[g.type].map((l) => {
    const stops = l.stops.map((st) => rgba(st, k) + " " + (st[4] * 100).toFixed(1) + "%").join(", ");
    if (l.type === "linear") return "linear-gradient(" + l.angle + "deg, " + stops + ")";
    const r = l.size * 100 + "%";
    return "radial-gradient(ellipse " + r + " " + r + " at " + l.at[0] * 100 + "% " + l.at[1] * 100 + "%, " + stops + ")";
  }).join(", ");
}

// Derselbe Verlauf im Teilen-Bild, gerechnet wie CSS: linear über die Diagonale des Winkels, radial als Ellipse
function paintGradient(c, w, h, g, dark) {
  if (!fxOn(g)) return;
  const k = gradientAlpha(g, dark);
  for (const l of GRADIENT_TYPES[g.type]) {
    c.save();
    let grad;
    if (l.type === "linear") {
      const a = (l.angle * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
      const len = Math.abs(w * dx) + Math.abs(h * dy);
      grad = c.createLinearGradient(w / 2 - (dx * len) / 2, h / 2 - (dy * len) / 2, w / 2 + (dx * len) / 2, h / 2 + (dy * len) / 2);
      for (const st of l.stops) grad.addColorStop(st[4], rgba(st, k));
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
    } else {
      const rx = l.size * w, ry = l.size * h, mx = l.at[0] * w, my = l.at[1] * h, q = rx / ry;
      c.translate(mx, my);
      c.scale(1, 1 / q);
      grad = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      for (const st of l.stops) grad.addColorStop(st[4], rgba(st, k));
      c.fillStyle = grad;
      c.fillRect(-mx, -my * q, w, h * q);
    }
    c.restore();
  }
}

// Kratzer & Staub wie „Dust“ bei Kada Cam: lange, leicht wellige Kratzer in Laufrichtung des Films,
// Härchen und Fasern, viele kleine und wenige größere Staubkörner. Nahtlose Kachel mit festem Muster;
// jede Karte zeigt einen anderen Ausschnitt. Dunkler Staub auf hellen Karten, heller auf dunklen.
const DUST_TILE = 600; // CSS-Pixel; feste Größe, damit Staub auf jeder Karte gleich groß wirkt
const DUST_INK = { light: "35, 30, 25", dark: "246, 241, 232" };
let dustShapeList = null;
function dustShapes() {
  if (dustShapeList) return dustShapeList;
  const rnd = seeded(7 * 0x9e3779b1), S = DUST_TILE, out = [];
  for (let i = 0; i < 6; i++) {
    let x = rnd() * S;
    const y = rnd() * S, len = S * (0.35 + rnd() * 0.65), pts = [];
    for (let k = 0; k <= 16; k++) { x += (rnd() - 0.5) * 1.6; pts.push([x, y + (len * k) / 16, k > 0 && rnd() < 0.1]); }
    out.push({ kind: "line", pts, w: 0.5 + rnd() * 0.7, a: 0.4 + rnd() * 0.45 });
  }
  for (let i = 0; i < 26; i++) {
    const x = rnd() * S, y = rnd() * S, l = 10 + rnd() * 45, a = rnd() * Math.PI * 2;
    out.push({ kind: "hair", x, y, cx: x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * l * 0.9, cy: y + Math.sin(a) * l * 0.5 + (rnd() - 0.5) * l * 0.9,
      ex: x + Math.cos(a) * l, ey: y + Math.sin(a) * l, w: 0.6 + rnd() * 0.6, a: 0.5 + rnd() * 0.45 });
  }
  for (let i = 0; i < 260; i++) {
    const big = rnd() < 0.07, r = big ? 1.6 + rnd() * 2.2 : 0.45 + rnd() * 1.0;
    out.push({ kind: "dot", x: rnd() * S, y: rnd() * S, r, q: 0.45 + rnd() * 0.55, rot: rnd() * Math.PI, a: 0.5 + rnd() * 0.5 });
  }
  return (dustShapeList = out);
}
// Kachel als Canvas, scale = Pixel je CSS-Pixel; null ohne Canvas
function dustTile(doc, scale, kind) {
  const cv = doc && typeof doc.createElement === "function" ? doc.createElement("canvas") : null;
  const c = cv && cv.getContext && cv.getContext("2d");
  if (!c) return null;
  const S = DUST_TILE, px = Math.round(S * Math.max(0.5, Math.min(4, Number(scale) || 1)));
  cv.width = cv.height = px;
  c.scale(px / S, px / S);
  c.lineCap = "round";
  const ink = DUST_INK[kind] || DUST_INK.light, shapes = dustShapes();
  // Nahtlos: alles auch um eine Kachel versetzt zeichnen, was über den Rand ragt, erscheint gegenüber
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
    c.save();
    c.translate(ox, oy);
    for (const sh of shapes) {
      c.strokeStyle = c.fillStyle = "rgba(" + ink + ", " + sh.a.toFixed(2) + ")";
      c.beginPath();
      if (sh.kind === "line") {
        c.lineWidth = sh.w;
        sh.pts.forEach(([x, y, gap], k) => (k === 0 || gap ? c.moveTo(x, y) : c.lineTo(x, y)));
        c.stroke();
      } else if (sh.kind === "hair") {
        c.lineWidth = sh.w;
        c.moveTo(sh.x, sh.y);
        c.quadraticCurveTo(sh.cx, sh.cy, sh.ex, sh.ey);
        c.stroke();
      } else {
        c.ellipse(sh.x, sh.y, sh.r, sh.r * sh.q, sh.rot, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }
  return cv;
}
const dustOpacity = (d) => (fxOn(d) ? Math.min(1, d.amount / 10) : 0);
// Ausschnitt der Staub-Kachel je Karte, abgeleitet vom Zitat (FNV-1a), in CSS-Pixeln
function dustPos(text) {
  let h = 2166136261;
  for (const ch of String(text || "")) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  h >>>= 0;
  return { x: h % DUST_TILE, y: (h >>> 10) % DUST_TILE };
}

// CSS-Variablen für Verlauf und Staub. Die Staub-Kachel entsteht wie die Grain-Kachel kurz nach dem Aufruf,
// höchstens in doppelter Auflösung (größer bringt bei Staub nichts, kostet aber Speicher).
const dustCache = { light: { key: "", url: "none", pending: "", blob: "" }, dark: { key: "", url: "none", pending: "", blob: "" } };
function fxVars(s, doc, onReady) {
  const g = gradientValues(s), d = dustValues(s);
  if (fxOn(d)) {
    const win = doc && doc.defaultView;
    const dpr = Math.min(2, Math.max(1, Number(win && win.devicePixelRatio) || 1));
    for (const kind of ["light", "dark"]) {
      const key = [Math.round(DUST_TILE * dpr), kind].join("|");
      const cache = dustCache[kind];
      if (cache.key !== key && cache.pending !== key) makeTileImage(doc, cache, key, () => dustTile(doc, dpr, kind), onReady);
    }
  }
  return {
    "--qc-gradient": gradientCss(g, false),
    "--qc-gradient-dark": gradientCss(g, true),
    "--qc-dust-image": fxOn(d) ? dustCache.light.url : "none",
    "--qc-dust-image-dark": fxOn(d) ? dustCache.dark.url : "none",
    "--qc-dust-size": DUST_TILE + "px",
    "--qc-dust-opacity": String(dustOpacity(d)),
  };
}

// Staub ins Teilen-Bild: Kachel passend zur Bildgröße, derselbe Ausschnitt wie auf der Karte
let shareDust = { key: "", tile: null };
function paintDust(c, w, h, d, scale, dark, pos) {
  if (!fxOn(d)) return;
  scale = Math.max(0.5, Math.min(4, Number(scale) || 1));
  const kind = dark ? "dark" : "light";
  const key = [scale.toFixed(3), kind].join("|");
  if (shareDust.key !== key) shareDust = { key, tile: dustTile(c.canvas.ownerDocument || activeDocument, scale, kind) };
  if (!shareDust.tile) return;
  const pattern = c.createPattern(shareDust.tile, "repeat");
  if (!pattern) return;
  const ox = ((pos && pos.x) || 0) * scale, oy = ((pos && pos.y) || 0) * scale;
  c.save();
  c.globalAlpha = dustOpacity(d);
  c.translate(ox, oy);
  c.fillStyle = pattern;
  c.fillRect(-ox, -oy, w, h);
  c.restore();
}

const FX_TEXT = {
  de: {
    background: "Hintergrund", gradient: "Verlauf", dust: "Kratzer & Staub", strength: "Stärke", type: "Art", toggle: (name) => name + " an oder aus",
    types: { soft: "Sanft", leak: "Licht", pastel: "Pastell", vignette: "Vignette" },
    hints: { soft: "Ton in Ton", leak: "Lichteinfall", pastel: "Farbverlauf", vignette: "Dunkle Ränder" },
  },
  en: {
    background: "Background", gradient: "Gradient", dust: "Scratches & dust", strength: "Strength", type: "Style", toggle: (name) => name + " on or off",
    types: { soft: "Soft", leak: "Light", pastel: "Pastel", vignette: "Vignette" },
    hints: { soft: "Tone on tone", leak: "Light leak", pastel: "Colour blend", vignette: "Dark edges" },
  },
};
const fxText = () => FX_TEXT[uiLang()];

// Kleines Muster für die Auswahlknöpfe des Verlaufs: volle Stärke auf neutralem Grau
function gradientThumb(doc, type) {
  const el = doc.createElement("span");
  el.addClass("qc-fx-thumb");
  el.setCssProps({ "background-image": gradientCss({ on: true, amount: 10, type }, false) });
  return el;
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

// Farben in OKLab: mischen wie das Auge (ohne graue Mitte) und zu einer hellen Fläche die passende dunkle ableiten
const ownHex = (v) => (/^#[0-9a-f]{6}$/i.test(String(v == null ? "" : v)) ? String(v).toLowerCase() : "");
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const fromLinear = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
function hexToOklab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q];
}
function oklabToHex([L, A, B]) {
  const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
  const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
  const q = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q];
  return "#" + rgb.map((v) => Math.round(Math.min(1, Math.max(0, fromLinear(v))) * 255).toString(16).padStart(2, "0")).join("");
}
// t = Anteil von x
const mixOklab = (x, y, t) => { const a = hexToOklab(x), b = hexToOklab(y); return oklabToHex(a.map((v, i) => b[i] + (v - b[i]) * t)); };
// Dunkle Fläche zu einer hellen: gleicher Farbton, so hell (L 0,36) und kräftig (höchstens 0,08) wie die Compass-Farben im Dunkeln
function darkFrom(light) {
  const [, A, B] = hexToOklab(light);
  const C = Math.hypot(A, B), k = C > 1e-6 ? Math.min(C, 0.08) / C : 0;
  return oklabToHex([0.36, A * k, B * k]);
}
// Schrift auf einer Fläche: die gewünschte, wenn sie 4,5 : 1 schafft, sonst Hell oder Dunkel, je nachdem, was besser lesbar ist
function inkOn(bg, preferred) {
  if (contrast(preferred, bg) >= 4.5) return preferred;
  return contrast("#f2efe8", bg) >= contrast("#141414", bg) ? "#f2efe8" : "#141414";
}
// Von „from“ Richtung „to“ gehen, bis die Farbe auf „bg“ 4,5 : 1 (oder „min“) erreicht
function reachContrast(from, to, bg, min = 4.5) {
  let t = 0, c = from;
  while (contrast(c, bg) < min && t < 1) { t = Math.min(1, t + 0.05); c = mixOklab(to, from, t); }
  return c;
}
// Zusatzinfos (Quelle, Übersetzung, Kopfzeilen, Striche) treten zurück: kleiner und durchscheinend.
// So durchscheinend wie möglich (bis META_ALPHA), aber immer mindestens 4,5 : 1 Kontrast zum Hintergrund.
const META_ALPHA = 0.6;
function metaAlpha(fg, bg) {
  const hex = /^#[0-9a-f]{6}$/i;
  if (!hex.test(fg) || !hex.test(bg)) return 0.75;
  const mix = (t) => "#" + [1, 3, 5].map((i) => {
    const a = parseInt(fg.slice(i, i + 2), 16), b = parseInt(bg.slice(i, i + 2), 16);
    return Math.round(b + (a - b) * t).toString(16).padStart(2, "0");
  }).join("");
  if (contrast(fg, bg) < 4.5) return 1;
  let t = META_ALPHA;
  while (t < 1 && contrast(mix(t), bg) < 4.5) t = Math.min(1, t + 0.02);
  return Math.round(t * 100) / 100;
}

// Eigenschaften auf Deutsch oder Englisch: Compass liest beide Namen, z. B. „kernaussage“ oder „summary“
const PROP_EN = { vorlage: "template", kernaussage: "summary", teilen: "share", geteilt: "shared", thema: "topic", stelle: "location",
  "übersetzung": "translation", bewertung: "rating", notiz: "comment", quellen: "sources", bezug: "about", art: "kind", farbe: "color",
  ausrichtung: "align" };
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
  tageszitat: "dailyquote", erfassen: "capture", medien: "media", leseplan: "readingplan", vorlage: "template", alle: "all", farbe: "color", ausblenden: "hide" };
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

// Farbthema einer Zitatkarte: Kategorie (Unterordner von 40 Quotes) vor dem Thema aus dem Reiter Zitate. „custom“ = eigene Farben.
// Ordnerfarben gelten nur für Köpfe und Footer, sonst änderte ein neues Zitat-Thema die vorhandenen Karten nicht.
function quoteTheme(file) {
  const s = PLUGIN ? PLUGIN.settings : DEFAULTS;
  const base = (s.quotesFolder || "40 Quotes") + "/";
  const rest = file && file.path.startsWith(base) ? file.path.slice(base.length) : "";
  const category = rest.includes("/") ? rest.split("/")[0] : "";
  const theme = (category && (s.categoryThemes || {})[category]) || s.quoteTheme || "custom";
  return theme === "custom" || THEMES[theme] ? theme : "custom";
}

function buildCard(el, data, theme) {
  const { author, source, place, url, quote, translation } = data;
  el.empty();
  const card = el.createDiv({ cls: cardClass(theme, data) });
  // Ebene für den Verlauf; Staub je Karte an anderer Stelle der Kachel
  card.createDiv({ cls: "quote-card-fx", attr: { "aria-hidden": "true" } });
  const pos = dustPos(quote);
  card.setCssProps({ "--qc-dust-pos": pos.x + "px " + pos.y + "px" });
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
  // Striche ober- und unterhalb des Zitats; sichtbar je nach Klasse der Karte (has-rule-above / has-rule-below)
  card.createDiv({ cls: "quote-card-rule is-above", attr: { "aria-hidden": "true" } });
  const q = card.createEl("p", { cls: "quote-card-text" });
  q.createSpan({ cls: "quote-card-mark", text: "“", attr: { "aria-hidden": "true" } });
  fillQuote(q.createSpan({ cls: "quote-card-quote" }), quote);
  fitQuote(q, quote);
  card.createDiv({ cls: "quote-card-rule is-below", attr: { "aria-hidden": "true" } });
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

