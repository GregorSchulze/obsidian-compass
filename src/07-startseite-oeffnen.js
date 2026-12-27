// ---------- Startseite öffnen (wie das Plugin Homepage) ----------
// Öffnet beim Start von Obsidian die Startseite, auf Wunsch auch, wenn alle Tabs geschlossen sind.
// Dazu ein Symbol in der Seitenleiste und der Befehl „Startseite öffnen“. Einstellungen: homeOpen, homeNote, homeView, homeTabs, homeWhenEmpty.

const HOME_TEXT = {
  de: {
    open: "Startseite öffnen", missing: "Startseite nicht gefunden. Lege sie in den Einstellungen von Compass fest (Notizen → Startseite).",
    heading: "Startseite", headingDesc: "Öffnet deine Startseite beim Start von Obsidian, wie das Plugin Homepage. Dazu ein Haus-Symbol in der Seitenleiste und der Befehl „Startseite öffnen“.",
    onStart: "Beim Start öffnen", onStartDesc: "Auf jedem Gerät, auch auf dem Smartphone.",
    note: "Notiz", noteDesc: "Name oder Pfad, z. B. Home oder 10 Reflect/Start.", found: (p) => "Gefunden: " + p, notFound: "Diese Notiz gibt es nicht.", choose: "Auswählen", pick: "Notiz für die Startseite suchen",
    view: "Ansicht", viewDesc: "Lesen zeigt die Startseite fertig gestaltet, ohne Schreibmarke.", views: { preview: "Lesen", source: "Bearbeiten", default: "Wie in Obsidian eingestellt" },
    tabs: "Offene Tabs beim Start", tabsDesc: "Schließen räumt auf: Nach dem Start ist nur die Startseite offen.", tabModes: { keep: "Behalten, Startseite nach vorn", replace: "Schließen, nur die Startseite" },
    empty: "Wenn alle Tabs zu sind", emptyDesc: "Statt eines leeren Tabs erscheint die Startseite.",
    homepageOn: "Das Plugin Homepage ist aktiv. Solange es läuft, öffnet Compass die Startseite beim Start nicht, damit sie nicht doppelt aufgeht.",
  },
  en: {
    open: "Open home page", missing: "Home page not found. Set it in the Compass settings (Notes → Home page).",
    heading: "Home page", headingDesc: "Opens your home page when Obsidian starts, like the Homepage plugin. Plus a house icon in the sidebar and the command “Open home page”.",
    onStart: "Open on startup", onStartDesc: "On every device, phones included.",
    note: "Note", noteDesc: "Name or path, e.g. Home or 10 Reflect/Start.", found: (p) => "Found: " + p, notFound: "This note does not exist.", choose: "Choose", pick: "Search a note for the home page",
    view: "View", viewDesc: "Reading shows the home page fully styled, without a cursor.", views: { preview: "Reading", source: "Editing", default: "As set in Obsidian" },
    tabs: "Open tabs on startup", tabsDesc: "Close tidies up: after startup only the home page is open.", tabModes: { keep: "Keep, home page in front", replace: "Close, only the home page" },
    empty: "When all tabs are closed", emptyDesc: "Shows the home page instead of an empty tab.",
    homepageOn: "The Homepage plugin is on. While it runs, Compass does not open the home page on startup, so it does not open twice.",
  },
};
const homeText = () => HOME_TEXT[uiLang()];
const HOME_VIEWS = ["preview", "source", "default"];
const HOME_TABS = ["keep", "replace"];

// Pfad der Startseite aus der Einstellung: leer heißt „Home“, „.md“ wird ergänzt, kein führender Schrägstrich
function homeNotePath(raw) {
  const name = String(raw == null ? "" : raw).trim().replace(/^\/+/, "").slice(0, 512) || "Home";
  return /\.md$/i.test(name) ? name : name + ".md";
}
// Beim Start nichts tun, wenn Homepage läuft oder Obsidian über einen Link mit einer bestimmten Notiz geöffnet wurde
// (obsidian://open?file=…, obsidian://new …). act ist Obsidians Startaktion, nur gelesen.
function skipHomeStartup(act, homepageActive) {
  if (homepageActive) return true;
  if (!act || typeof act !== "object") return false;
  return !!(act.file || act.path || (act.action && act.action !== "open"));
}

function homeFile(plugin) {
  const { vault, metadataCache } = plugin.app;
  const path = homeNotePath(plugin.settings.homeNote);
  const direct = vault.getAbstractFileByPath(path);
  if (direct && direct.extension === "md") return direct;
  const link = metadataCache.getFirstLinkpathDest(path.replace(/\.md$/i, ""), "");
  return link && link.extension === "md" ? link : null;
}

class HomePage {
  constructor(plugin) {
    this.plugin = plugin;
    this.ready = false;
    this.busy = false;
  }

  load() {
    const plugin = this.plugin, ws = plugin.app.workspace;
    const T = homeText();
    plugin.addCommand({
      id: "open-home", name: T.open, icon: "house",
      checkCallback: (checking) => {
        const file = homeFile(plugin);
        if (file && !checking) void this.open(file, false);
        return !!file;
      },
    });
    plugin.addRibbonIcon(lucideId("house") || "home", T.open, () => {
      const file = homeFile(plugin);
      if (file) void this.open(file, false);
      else new Notice(homeText().missing);
    });
    ws.onLayoutReady(async () => {
      try {
        const s = plugin.settings;
        const homepage = !!(plugin.app.plugins && plugin.app.plugins.plugins && plugin.app.plugins.plugins.homepage);
        if (s.homeOpen && !skipHomeStartup(window.OBS_ACT, homepage)) {
          const file = homeFile(plugin);
          if (file) await this.open(file, true);
        }
      } finally {
        this.ready = true;
      }
    });
    // Alle Tabs geschlossen: Startseite statt leerem Tab
    plugin.registerEvent(ws.on("layout-change", () => {
      if (!this.ready || this.busy || !plugin.settings.homeWhenEmpty) return;
      const leaves = this.leaves();
      if (!leaves.length || leaves.some((l) => l.getViewState().type !== "empty")) return;
      const file = homeFile(plugin);
      if (!file) return;
      this.busy = true;
      void this.show(leaves[0], file).finally(() => { this.busy = false; });
    }));
  }

  // Alle Tabs im Hauptbereich. iterateRootLeaves liefert in Obsidian 1.16 nicht jeden Tab, darum zusätzlich den Baum selbst ablaufen.
  leaves() {
    const ws = this.plugin.app.workspace, out = [];
    const walk = (item) => {
      if (!item) return;
      if (Array.isArray(item.children)) item.children.forEach(walk);
      else if (typeof item.getViewState === "function" && !out.includes(item)) out.push(item);
    };
    walk(ws.rootSplit);
    ws.iterateRootLeaves((l) => { if (!out.includes(l)) out.push(l); });
    return out;
  }

  // startup: Einstellung „Offene Tabs“ beachten; sonst (Befehl, Symbol) wie ein Link im aktuellen Tab
  async open(file, startup) {
    const ws = this.plugin.app.workspace, s = this.plugin.settings;
    const leaves = this.leaves();
    const showing = (l) => { const st = l.getViewState(); return st.type === "markdown" && st.state && st.state.file === file.path; };
    let leaf = leaves.find(showing);
    if (startup && s.homeTabs === "replace") {
      const target = leaf || leaves[0] || ws.getLeaf(false);
      for (const l of leaves) if (l !== target) l.detach();
      leaf = target;
    } else if (!leaf) {
      leaf = leaves.find((l) => l.getViewState().type === "empty");
      if (!leaf) {
        // Neue Tabs entstehen dort, wo zuletzt etwas aktiv war; beim Start kann das die Seitenleiste sein. Darum zuerst den Hauptbereich wählen.
        const base = ws.getMostRecentLeaf(ws.rootSplit) || leaves[0];
        if (base) ws.setActiveLeaf(base, { focus: false });
        leaf = ws.getLeaf(startup ? "tab" : false);
      }
    }
    await this.show(leaf, file);
  }

  async show(leaf, file) {
    const view = HOME_VIEWS.includes(this.plugin.settings.homeView) ? this.plugin.settings.homeView : "preview";
    const st = leaf.getViewState();
    const there = st.type === "markdown" && st.state && st.state.file === file.path;
    if (!there) await leaf.openFile(file, { active: true, state: view === "default" ? {} : { mode: view } });
    else if (view !== "default" && st.state.mode !== view) await leaf.setViewState({ type: "markdown", state: Object.assign({}, st.state, { mode: view }) });
    this.plugin.app.workspace.setActiveLeaf(leaf, { focus: true });
  }
}

// Abschnitt im Einstellungsreiter „Notizen“
function homeSettings(tab, containerEl) {
  const T = homeText();
  const plugin = tab.plugin, s = plugin.settings;
  const save = () => plugin.saveSettings();
  new Setting(containerEl).setName(T.heading).setDesc(T.headingDesc).setHeading();
  if (plugin.app.plugins && plugin.app.plugins.plugins && plugin.app.plugins.plugins.homepage)
    containerEl.createEl("p", { cls: "setting-item-description mod-warning", text: T.homepageOn });
  new Setting(containerEl).setName(T.onStart).setDesc(T.onStartDesc)
    .addToggle((t) => t.setValue(s.homeOpen === true).onChange(async (v) => { s.homeOpen = v; await save(); }));
  const noteRow = new Setting(containerEl).setName(T.note);
  const status = () => {
    const f = homeFile(plugin);
    noteRow.setDesc(T.noteDesc + " " + (f ? T.found(f.path) : T.notFound));
  };
  noteRow.addText((tx) => tx.setPlaceholder("Home").setValue(s.homeNote || "").onChange(async (v) => {
    s.homeNote = String(v).trim().replace(/^\/+/, "").slice(0, 512);
    await save();
    status();
  }));
  noteRow.addButton((b) => b.setButtonText(T.choose).onClick(() => {
    const app = plugin.app;
    class HomeChoice extends FuzzySuggestModal {
      getItems() { return app.vault.getMarkdownFiles(); }
      getItemText(f) { return f.path; }
      async onChooseItem(f) { s.homeNote = f.path; await save(); tab.display(); }
    }
    const m = new HomeChoice(app);
    m.setPlaceholder(T.pick);
    m.open();
  }));
  status();
  new Setting(containerEl).setName(T.view).setDesc(T.viewDesc)
    .addDropdown((d) => d.addOptions(T.views).setValue(HOME_VIEWS.includes(s.homeView) ? s.homeView : "preview")
      .onChange(async (v) => { s.homeView = HOME_VIEWS.includes(v) ? v : "preview"; await save(); }));
  new Setting(containerEl).setName(T.tabs).setDesc(T.tabsDesc)
    .addDropdown((d) => d.addOptions(T.tabModes).setValue(HOME_TABS.includes(s.homeTabs) ? s.homeTabs : "keep")
      .onChange(async (v) => { s.homeTabs = HOME_TABS.includes(v) ? v : "keep"; await save(); }));
  new Setting(containerEl).setName(T.empty).setDesc(T.emptyDesc)
    .addToggle((t) => t.setValue(s.homeWhenEmpty === true).onChange(async (v) => { s.homeWhenEmpty = v; await save(); }));
}
