(() => {
  "use strict";

  const stateEl =
    document.querySelector("head > #app-state") || document.getElementById("app-state");
  if (!stateEl) return;

  const state = JSON.parse(stateEl.textContent || "{}");
  let sourceMode = false;
  let activePopover = null;
  let cachedFonts = null;
  let findMatches = [];
  let findIndex = -1;
  let linkPreviewSeq = 0;
  let hoveredHref = null;
  let hoveredAnchorEl = null;
  const linkPreviewCache = new Map();

  const ICONS = {
    back: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M7.78 12.53a.75.75 0 0 1-1.06 0L2.47 8.28a.75.75 0 0 1 0-1.06l4.25-4.25a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L4.81 7h7.44a.75.75 0 0 1 0 1.5H4.81l2.97 2.97a.75.75 0 0 1 0 1.06Z"/></svg>',
    fwd: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8.22 2.97a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l2.97-2.97H3.75a.75.75 0 0 1 0-1.5h7.44L8.22 4.03a.75.75 0 0 1 0-1.06Z"/></svg>',
    reload: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1.705 8.005a.75.75 0 0 1 .834.656 5.5 5.5 0 0 0 9.592 2.97l-1.204-1.204a.25.25 0 0 1 .177-.427h3.646a.25.25 0 0 1 .25.25v3.646a.25.25 0 0 1-.427.177l-1.38-1.38A7.002 7.002 0 0 1 1.05 8.84a.75.75 0 0 1 .656-.834ZM8 2.5a5.487 5.487 0 0 0-4.131 1.869l1.204 1.204A.25.25 0 0 1 4.896 6H1.25A.25.25 0 0 1 1 5.75V2.104a.25.25 0 0 1 .427-.177l1.38 1.38A7.002 7.002 0 0 1 14.95 7.16a.75.75 0 0 1-1.49.178A5.5 5.5 0 0 0 8 2.5Z"/></svg>',
    toc: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm3.75-1.5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5Zm0 5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5Zm0 5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5ZM3 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm-1 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/></svg>',
    code: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="m11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z"/></svg>',
    sun: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5.657-8.157a.75.75 0 0 1 0 1.061l-1.061 1.06a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l1.06-1.06a.75.75 0 0 1 1.061 0Zm-9.193 9.193a.75.75 0 0 1 0 1.06l-1.06 1.061a.75.75 0 1 1-1.061-1.06l1.06-1.061a.75.75 0 0 1 1.061 0ZM8 0a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0V.75A.75.75 0 0 1 8 0ZM3 8a.75.75 0 0 1-.75.75H.75a.75.75 0 0 1 0-1.5h1.5A.75.75 0 0 1 3 8Zm13 0a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1 0-1.5h1.5A.75.75 0 0 1 16 8Zm-8 5a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5A.75.75 0 0 1 8 13Z"/></svg>',
    pin: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.456.734a1.75 1.75 0 0 1 2.826.504l.613 1.327a3.081 3.081 0 0 0 2.084 1.707l2.454.584c1.332.317 1.8 1.972.832 2.94L11.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06L10 11.06l-2.204 2.205c-.968.968-2.623.5-2.94-.832l-.584-2.454a3.081 3.081 0 0 0-1.707-2.084l-1.327-.613a1.75 1.75 0 0 1-.504-2.826L4.456.734ZM5.92 1.866a.25.25 0 0 0-.404-.072L1.794 5.516a.25.25 0 0 0 .072.404l1.327.613A4.582 4.582 0 0 1 5.73 9.63l.584 2.454a.25.25 0 0 0 .42.119L9.47 9.47l.53-.53 2.203-2.204a.25.25 0 0 0-.119-.42l-2.454-.584a4.582 4.582 0 0 1-3.098-2.539L5.92 1.866Z"/></svg>',
  };

  function postIpc(action, payload = {}) {
    if (window.ipc && typeof window.ipc.postMessage === "function") {
      window.ipc.postMessage(JSON.stringify({ action, ...payload }));
    }
  }

  function currentScrollY() {
    const pane = document.getElementById("reader-pane");
    return Math.max(0, Math.round(pane ? pane.scrollTop : 0));
  }

  function navigateHistory(dir) {
    if (dir === "back") {
      if (state.can_back) postIpc("history_back", { scroll_y: currentScrollY() });
    } else if (dir === "forward") {
      if (state.can_forward) postIpc("history_forward", { scroll_y: currentScrollY() });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function effectiveTheme() {
    const mode = state.config.theme || "system";
    if (mode === "light" || mode === "dark") return mode;
    return state.system_dark ? "dark" : "light";
  }

  function bodyFontCss(name) {
    if (!name || name === "System UI") {
      return '"Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif';
    }
    if (name === "Serif") {
      return '"Georgia", "Cambria", "Times New Roman", serif';
    }
    if (name === "Monospace") {
      return '"Cascadia Mono", "Consolas", monospace';
    }
    return `"${name.replace(/"/g, "")}", "Segoe UI", sans-serif`;
  }

  function codeFontCss(name) {
    const clean = (name || "Cascadia Mono").replace(/"/g, "");
    return `"${clean}", "Consolas", "Courier New", monospace`;
  }

  function readingWidthCss(w) {
    switch (w) {
      case "narrow": return "680px";
      case "wide": return "1120px";
      case "full": return "100%";
      default: return "860px";
    }
  }

  function marginCss(m) {
    switch (m) {
      case "compact": return "8mm";
      case "wide": return "25mm";
      default: return "15mm";
    }
  }

  function applyConfigStyles() {
    const cfg = state.config;
    const html = document.documentElement;
    const eff = effectiveTheme();
    html.setAttribute("data-theme", eff);
    html.setAttribute("data-theme-mode", cfg.theme || "system");

    const print = cfg.print || {};
    html.setAttribute("data-print-force-light", String(print.force_light !== false));
    html.setAttribute("data-print-wrap-code", String(print.wrap_code !== false));
    html.setAttribute("data-print-frontmatter", String(!!print.include_frontmatter));

    html.style.setProperty("--body-font", bodyFontCss(cfg.body_font));
    html.style.setProperty("--code-font", codeFontCss(cfg.code_font));
    html.style.setProperty("--base-font-size", `${cfg.base_font_size || 16}px`);
    html.style.setProperty("--reading-width", readingWidthCss(cfg.reading_width));
    html.style.setProperty("--zoom-scale", String((cfg.zoom_percent || 100) / 100));
    html.style.setProperty("--print-font-scale", String((print.font_scale || 100) / 100));

    let pageStyle = document.getElementById("print-page-style");
    if (!pageStyle) {
      pageStyle = document.createElement("style");
      pageStyle.id = "print-page-style";
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@page { margin: ${marginCss(print.margins)}; }`;

    document.body.classList.toggle("toolbar-hidden", !cfg.toolbar_visible);

    const tocSidebar = document.getElementById("toc-sidebar");
    if (tocSidebar) {
      tocSidebar.classList.toggle("closed", !cfg.toc_open || state.is_empty);
    }
  }

  function updateConfig(patch, shouldReRenderPopovers = false) {
    if (patch.print) {
      state.config.print = { ...(state.config.print || {}), ...patch.print };
      const rest = { ...patch };
      delete rest.print;
      Object.assign(state.config, rest);
    } else {
      Object.assign(state.config, patch);
    }
    state.config.zoom_percent = Math.max(50, Math.min(300, state.config.zoom_percent || 100));
    state.config.base_font_size = Math.max(12, Math.min(24, state.config.base_font_size || 16));
    if (state.config.print) {
      state.config.print.font_scale = Math.max(50, Math.min(200, state.config.print.font_scale || 100));
    }

    const prevTheme = document.documentElement.getAttribute("data-theme");
    applyConfigStyles();
    const newTheme = document.documentElement.getAttribute("data-theme");
    if (prevTheme !== newTheme && state.has_mermaid) {
      renderMermaid();
    }
    renderToolbar();
    renderTabBar();
    if (shouldReRenderPopovers && activePopover) {
      openPopover(activePopover.kind, activePopover.anchorId);
    }
    postIpc("update_config", { patch });
  }

  function renderToolbar() {
    const tb = document.getElementById("toolbar");
    if (!tb) return;
    const cfg = state.config;
    const themeLabel =
      cfg.theme === "light" ? "Light" : cfg.theme === "dark" ? "Dark" : "System";

    const menuButtons = `
      <button class="tb-btn tb-menu-btn ${activePopover?.kind === "menu_file" ? "active" : ""}" id="btn-menu-file" type="button">File</button>
      <button class="tb-btn tb-menu-btn ${activePopover?.kind === "menu_edit" ? "active" : ""}" id="btn-menu-edit" type="button">Edit</button>
      <button class="tb-btn tb-menu-btn ${activePopover?.kind === "menu_view" ? "active" : ""}" id="btn-menu-view" type="button">View</button>
      <button class="tb-btn tb-menu-btn" id="btn-menu-about" type="button">About</button>
    `;

    const leftHtml = state.is_empty
      ? `<div class="tb-group">${menuButtons}</div>`
      : `<div class="tb-group">
           ${menuButtons}
           <span class="tb-sep"></span>
           <button class="tb-btn" id="btn-back" ${state.can_back ? "" : "disabled"} title="Back (Alt+Left)">${ICONS.back}</button>
           <button class="tb-btn" id="btn-fwd" ${state.can_forward ? "" : "disabled"} title="Forward (Alt+Right)">${ICONS.fwd}</button>
           <button class="tb-btn" id="btn-reload" title="Reload (Ctrl+R)">${ICONS.reload}</button>
           <button class="tb-btn ${cfg.toc_open ? "active" : ""}" id="btn-toc" title="Outline (Ctrl+Shift+O)">${ICONS.toc}</button>
         </div>`;

    const rightHtml = `<div class="tb-group">
      ${state.is_empty ? "" : `<button class="tb-btn ${sourceMode ? "active" : ""}" id="btn-source" title="View Source (Ctrl+U)">${ICONS.code}<span>Source</span></button>`}
      <div class="zoom-group">
        <button class="tb-btn" id="btn-zoom-out" title="Zoom Out (Ctrl+-)">−</button>
        <button class="tb-btn" id="btn-zoom-reset" title="Reset Zoom (Ctrl+0)">${cfg.zoom_percent}%</button>
        <button class="tb-btn" id="btn-zoom-in" title="Zoom In (Ctrl+=)">+</button>
      </div>
      <button class="tb-btn" id="btn-theme" title="Cycle Theme (Ctrl+Shift+T)">${ICONS.sun}<span>${themeLabel}</span></button>
      <button class="tb-btn ${cfg.always_on_top ? "active" : ""}" id="btn-pin" title="Always on Top (Ctrl+Shift+P)">${ICONS.pin}</button>
    </div>`;

    tb.innerHTML = leftHtml + rightHtml;

    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    };

    const wireMenuBtn = (id, kind) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        togglePopover(kind, id);
      });
      el.addEventListener("mouseenter", () => {
        if (activePopover && activePopover.kind.startsWith("menu_") && activePopover.kind !== kind) {
          openPopover(kind, id);
        }
      });
    };

    wireMenuBtn("btn-menu-file", "menu_file");
    wireMenuBtn("btn-menu-edit", "menu_edit");
    wireMenuBtn("btn-menu-view", "menu_view");
    on("btn-menu-about", () => openAboutModal());

    on("btn-back", () => navigateHistory("back"));
    on("btn-fwd", () => navigateHistory("forward"));
    on("btn-reload", () => triggerManualReload());
    on("btn-toc", () => updateConfig({ toc_open: !state.config.toc_open }));
    on("btn-source", () => toggleSourceView());
    on("btn-zoom-out", () => stepZoom(-10));
    on("btn-zoom-in", () => stepZoom(10));
    on("btn-zoom-reset", () => updateConfig({ zoom_percent: 100 }));
    on("btn-theme", () => cycleTheme());
    on("btn-pin", () => updateConfig({ always_on_top: !state.config.always_on_top }));
  }

  function spinReloadButton() {
    const btn = document.getElementById("btn-reload");
    if (!btn) return;
    btn.classList.remove("spinning");
    void btn.offsetWidth;
    btn.classList.add("spinning");
    const clear = () => btn.classList.remove("spinning");
    btn.addEventListener("animationend", clear, { once: true });
    setTimeout(clear, 500);
  }

  function triggerManualReload() {
    if (state.is_empty) return;
    spinReloadButton();
    postIpc("manual_reload");
  }

  let printRestoringMermaid = false;
  function triggerPrint() {
    if (state.is_empty) return;
    const print = state.config.print || {};
    const forceLight = print.force_light !== false;
    if (state.has_mermaid && effectiveTheme() === "dark" && forceLight) {
      printRestoringMermaid = true;
      renderMermaid("default").then(() => {
        window.print();
      });
    } else {
      window.print();
    }
  }

  window.addEventListener("afterprint", () => {
    if (printRestoringMermaid) {
      printRestoringMermaid = false;
      renderMermaid();
    }
  });

  function renderTabBar() {
    const bar = document.getElementById("tab-bar");
    if (!bar) return;
    const tabs = state.tabs || [];
    if (tabs.length < 2 && !state.config.always_show_tab_bar) {
      bar.classList.add("hidden");
      bar.innerHTML = "";
      return;
    }
    bar.classList.remove("hidden");
    const itemsHtml = tabs
      .map((t) => {
        const tooltip = t.file_path || t.title;
        return `<div class="tab-item ${t.active ? "active" : ""}" data-tab-id="${t.id}" role="tab" aria-selected="${t.active ? "true" : "false"}" title="${escapeHtml(tooltip)}">
          <span class="tab-title">${escapeHtml(t.title)}</span>
          ${tabs.length >= 2 ? `<button class="tab-close" data-close-id="${t.id}" title="Close Tab (Ctrl+W)" aria-label="Close tab">×</button>` : ""}
        </div>`;
      })
      .join("");
    bar.innerHTML = `${itemsHtml}<button class="tab-add-btn" id="btn-new-tab" title="New Tab (Ctrl+T)" aria-label="New tab">+</button>`;

    bar.querySelectorAll(".tab-item").forEach((el) => {
      const id = Number(el.getAttribute("data-tab-id"));
      el.addEventListener("click", () => {
        if (!el.classList.contains("active")) {
          postIpc("switch_tab", { id, from_scroll_y: currentScrollY() });
        }
      });
      el.addEventListener("auxclick", (e) => {
        if (e.button === 1 && tabs.length >= 2) {
          e.preventDefault();
          postIpc("close_tab", { id });
        }
      });
    });

    bar.querySelectorAll(".tab-close").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = Number(btn.getAttribute("data-close-id"));
        postIpc("close_tab", { id });
      });
    });

    bar.querySelector("#btn-new-tab")?.addEventListener("click", () => {
      postIpc("new_tab", { from_scroll_y: currentScrollY() });
    });
  }

  function stepZoom(delta) {
    const next = Math.max(50, Math.min(300, (state.config.zoom_percent || 100) + delta));
    updateConfig({ zoom_percent: next });
  }

  function cycleTheme() {
    const order = ["system", "light", "dark"];
    const idx = order.indexOf(state.config.theme || "system");
    const next = order[(idx + 1) % order.length];
    updateConfig({ theme: next });
  }

  function closePopover() {
    const root = document.getElementById("popover-root");
    if (root) root.innerHTML = "";
    const wasMenu = activePopover && activePopover.kind.startsWith("menu_");
    activePopover = null;
    if (wasMenu) renderToolbar();
  }

  function togglePopover(kind, anchorId) {
    if (activePopover && activePopover.kind === kind) {
      closePopover();
    } else {
      openPopover(kind, anchorId);
    }
  }

  function positionPopover(pop, anchorId) {
    const anchor = document.getElementById(anchorId);
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let left = rect.left;
    if (left + popRect.width > window.innerWidth - 10) {
      left = Math.max(10, rect.right - popRect.width);
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${Math.max(40, rect.bottom + 4)}px`;
  }

  function openPopover(kind, anchorId) {
    const root = document.getElementById("popover-root");
    if (!root) return;
    activePopover = { kind, anchorId };
    if (kind.startsWith("menu_")) renderToolbar();

    const pop = document.createElement("div");
    pop.className = "popover";
    pop.addEventListener("click", (e) => e.stopPropagation());

    if (kind === "menu_file") {
      const recents = (state.config.recent_files || [])
        .map((p) => {
          const name = p.split(/[\\/]/).pop() || p;
          return `<button class="menu-item recent-open-btn" data-path="${escapeHtml(p)}" title="${escapeHtml(p)}"><span>${escapeHtml(name)}</span></button>`;
        })
        .join("");
      const recentsHeader = recents
        ? `<div class="recent-header-row"><span class="menu-section-title">Recent Files</span><button class="link-btn" id="fm-clear-recent" type="button">Clear</button></div>${recents}`
        : "";
      const tabs = state.tabs || [];
      pop.innerHTML = `
        <button class="menu-item" id="fm-open"><span>Open File…</span><span class="menu-shortcut">Ctrl+O</span></button>
        <button class="menu-item" id="fm-new-tab"><span>New Tab</span><span class="menu-shortcut">Ctrl+T</span></button>
        ${tabs.length >= 2 ? `<button class="menu-item" id="fm-close-tab"><span>Close Tab</span><span class="menu-shortcut">Ctrl+W</span></button>` : ""}
        ${state.file_path ? `<div class="menu-divider"></div>
          <button class="menu-item" id="fm-reveal"><span>Reveal in Explorer</span></button>
          <button class="menu-item" id="fm-export-html"><span>Export Standalone HTML…</span></button>
          <button class="menu-item" id="fm-print"><span>Print / Save as PDF…</span><span class="menu-shortcut">Ctrl+P</span></button>` : ""}
        ${recentsHeader ? `<div class="menu-divider"></div>${recentsHeader}` : ""}
        <div class="menu-divider"></div>
        <button class="menu-item" id="fm-prefs"><span>Preferences…</span><span class="menu-shortcut">Ctrl+,</span></button>
        <div class="menu-divider"></div>
        <button class="menu-item" id="fm-exit"><span>Exit</span><span class="menu-shortcut">Alt+F4</span></button>
      `;
      root.innerHTML = "";
      root.appendChild(pop);
      positionPopover(pop, anchorId);

      pop.querySelector("#fm-open")?.addEventListener("click", () => {
        closePopover();
        postIpc("open_file_dialog");
      });
      pop.querySelector("#fm-new-tab")?.addEventListener("click", () => {
        closePopover();
        postIpc("new_tab", { from_scroll_y: currentScrollY() });
      });
      pop.querySelector("#fm-close-tab")?.addEventListener("click", () => {
        closePopover();
        const active = (state.tabs || []).find((t) => t.active);
        if (active) postIpc("close_tab", { id: active.id });
      });
      pop.querySelector("#fm-reveal")?.addEventListener("click", () => {
        closePopover();
        postIpc("reveal_current_file");
      });
      pop.querySelector("#fm-export-html")?.addEventListener("click", () => {
        closePopover();
        postIpc("export_html");
      });
      pop.querySelector("#fm-print")?.addEventListener("click", () => {
        closePopover();
        setTimeout(() => triggerPrint(), 30);
      });
      pop.querySelector("#fm-clear-recent")?.addEventListener("click", () => {
        postIpc("clear_recent_files");
      });
      pop.querySelectorAll(".recent-open-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = btn.getAttribute("data-path");
          closePopover();
          if (p) postIpc("open_path", { path: p });
        });
      });
      pop.querySelector("#fm-prefs")?.addEventListener("click", () => {
        closePopover();
        openPrefsModal();
      });
      pop.querySelector("#fm-exit")?.addEventListener("click", () => {
        closePopover();
        postIpc("close_window");
      });
      return;
    }

    if (kind === "menu_edit") {
      const sel = window.getSelection ? window.getSelection().toString() : "";
      pop.innerHTML = `
        <button class="menu-item" id="em-copy" ${sel ? "" : "disabled"}><span>Copy</span><span class="menu-shortcut">Ctrl+C</span></button>
        ${!state.is_empty ? `
          <button class="menu-item" id="em-copy-md"><span>Copy Raw Markdown</span></button>
          <button class="menu-item" id="em-copy-html"><span>Copy as HTML</span></button>
          ${state.file_path ? `<button class="menu-item" id="em-copy-path"><span>Copy File Path</span></button>` : ""}
          <div class="menu-divider"></div>
          <button class="menu-item" id="em-find"><span>Find in Page…</span><span class="menu-shortcut">Ctrl+F</span></button>
        ` : ""}
      `;
      root.innerHTML = "";
      root.appendChild(pop);
      positionPopover(pop, anchorId);

      pop.querySelector("#em-copy")?.addEventListener("click", () => {
        if (sel) copyText(sel);
        closePopover();
      });
      pop.querySelector("#em-copy-md")?.addEventListener("click", () => {
        copyText(state.raw_markdown || "");
        closePopover();
      });
      pop.querySelector("#em-copy-html")?.addEventListener("click", () => {
        copyDocumentHtml();
        closePopover();
      });
      pop.querySelector("#em-copy-path")?.addEventListener("click", () => {
        if (state.file_path) copyText(state.file_path);
        closePopover();
      });
      pop.querySelector("#em-find")?.addEventListener("click", () => {
        closePopover();
        openFindBar();
      });
      return;
    }

    if (kind === "menu_view") {
      const cfg = state.config;
      const modeLabel =
        cfg.theme === "light" ? "Light" : cfg.theme === "dark" ? "Dark" : "System";
      pop.innerHTML = `
        ${!state.is_empty ? `
          <button class="menu-item" id="vm-source">
            <span>${sourceMode ? "View Rendered ✓" : "View Source"}</span>
            <span class="menu-shortcut">Ctrl+U</span>
          </button>
          <button class="menu-item" id="vm-toc">
            <span>Outline / TOC</span>
            <span class="menu-shortcut">${cfg.toc_open ? "On ✓" : "Ctrl+Shift+O"}</span>
          </button>
          <div class="menu-divider"></div>
        ` : ""}
        <button class="menu-item" id="vm-zoom-in"><span>Zoom In</span><span class="menu-shortcut">Ctrl+=</span></button>
        <button class="menu-item" id="vm-zoom-out"><span>Zoom Out</span><span class="menu-shortcut">Ctrl+-</span></button>
        <button class="menu-item" id="vm-zoom-reset"><span>Reset Zoom (${cfg.zoom_percent}%)</span><span class="menu-shortcut">Ctrl+0</span></button>
        <div class="menu-divider"></div>
        <button class="menu-item" id="vm-theme">
          <span>Cycle Theme Mode</span>
          <span class="menu-shortcut">${modeLabel} · Ctrl+Shift+T</span>
        </button>
        <button class="menu-item" id="vm-pin">
          <span>Always on Top</span>
          <span class="menu-shortcut">${cfg.always_on_top ? "On ✓" : "Ctrl+Shift+P"}</span>
        </button>
        <button class="menu-item" id="vm-fullscreen"><span>Toggle Fullscreen</span><span class="menu-shortcut">F11</span></button>
        <button class="menu-item" id="vm-toolbar"><span>Hide Toolbar</span><span class="menu-shortcut">Ctrl+B</span></button>
      `;
      root.innerHTML = "";
      root.appendChild(pop);
      positionPopover(pop, anchorId);

      pop.querySelector("#vm-source")?.addEventListener("click", () => {
        closePopover();
        toggleSourceView();
      });
      pop.querySelector("#vm-toc")?.addEventListener("click", () => {
        closePopover();
        updateConfig({ toc_open: !state.config.toc_open });
      });
      pop.querySelector("#vm-zoom-in")?.addEventListener("click", () => stepZoom(10));
      pop.querySelector("#vm-zoom-out")?.addEventListener("click", () => stepZoom(-10));
      pop.querySelector("#vm-zoom-reset")?.addEventListener("click", () => updateConfig({ zoom_percent: 100 }));
      pop.querySelector("#vm-theme")?.addEventListener("click", () => {
        cycleTheme();
        openPopover("menu_view", anchorId);
      });
      pop.querySelector("#vm-pin")?.addEventListener("click", () => {
        updateConfig({ always_on_top: !state.config.always_on_top });
        openPopover("menu_view", anchorId);
      });
      pop.querySelector("#vm-fullscreen")?.addEventListener("click", () => {
        closePopover();
        postIpc("toggle_fullscreen");
      });
      pop.querySelector("#vm-toolbar")?.addEventListener("click", () => {
        closePopover();
        updateConfig({ toolbar_visible: !state.config.toolbar_visible });
      });
      return;
    }
  }

  function renderToc() {
    const sidebar = document.getElementById("toc-sidebar");
    if (!sidebar) return;
    const items = state.toc || [];
    if (items.length === 0) {
      sidebar.innerHTML = `<div class="toc-header">Outline</div><div class="toc-empty">No headings</div>`;
      return;
    }
    const buttons = items
      .map(
        (h) =>
          `<button class="toc-item toc-level-${h.level}" data-id="${escapeHtml(h.id)}" title="${escapeHtml(h.text)}">${escapeHtml(h.text)}</button>`
      )
      .join("");
    sidebar.innerHTML = `<div class="toc-header">Outline</div>${buttons}`;
    sidebar.querySelectorAll(".toc-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        if (!id) return;
        if (sourceMode) toggleSourceView(false);
        postIpc("push_anchor", { fragment: id, from_scroll_y: currentScrollY() });
        scrollToAnchor(id);
      });
    });
    updateTocScrollSpy();
  }

  function formatReadingStats() {
    const words = state.word_count || 0;
    const mins = state.reading_minutes || 0;
    const wordLabel = `${words.toLocaleString()} ${words === 1 ? "word" : "words"}`;
    const minLabel = mins > 0 ? `${mins} min read` : "< 1 min read";
    return `${wordLabel} · ${minLabel}`;
  }

  function renderDocStats() {
    const el = document.getElementById("doc-stats");
    if (!el) return;
    if (state.is_empty) {
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");
    el.innerHTML = `<span class="doc-stats-file" title="${escapeHtml(state.file_path || state.file_name)}">${escapeHtml(state.file_name)}</span><span class="doc-stats-reading">${escapeHtml(formatReadingStats())}</span>`;
  }

  let spyPending = false;
  function updateTocScrollSpy() {
    if (sourceMode || state.is_empty) return;
    const sidebar = document.getElementById("toc-sidebar");
    const pane = document.getElementById("reader-pane");
    if (!sidebar || sidebar.classList.contains("closed") || !pane) return;
    const items = state.toc || [];
    if (items.length === 0) return;

    const threshold = pane.getBoundingClientRect().top + 96;
    let activeId = items[0].id;
    for (const item of items) {
      const target = findAnchorTarget(item.id);
      if (!target) continue;
      if (target.getBoundingClientRect().top <= threshold) {
        activeId = item.id;
      } else {
        break;
      }
    }

    sidebar.querySelectorAll(".toc-item").forEach((btn) => {
      const isMatch = btn.getAttribute("data-id") === activeId;
      btn.classList.toggle("active", isMatch);
      if (isMatch) {
        const sRect = sidebar.getBoundingClientRect();
        const bRect = btn.getBoundingClientRect();
        if (bRect.top < sRect.top + 8) {
          sidebar.scrollTop = Math.max(0, sidebar.scrollTop + (bRect.top - sRect.top) - 8);
        } else if (bRect.bottom > sRect.bottom - 8) {
          sidebar.scrollTop += (bRect.bottom - sRect.bottom) + 8;
        }
      }
    });
  }

  function wireTocScrollSpy() {
    const pane = document.getElementById("reader-pane");
    if (!pane) return;
    pane.addEventListener(
      "scroll",
      () => {
        if (spyPending) return;
        spyPending = true;
        requestAnimationFrame(() => {
          spyPending = false;
          updateTocScrollSpy();
        });
      },
      { passive: true }
    );
  }

  function renderFrontmatter() {
    const fmBar = document.getElementById("frontmatter-bar");
    if (!fmBar) return;
    const items = state.frontmatter || [];
    if (items.length === 0) {
      fmBar.classList.add("hidden");
      fmBar.innerHTML = "";
      return;
    }
    fmBar.classList.remove("hidden");
    const extraRows = [];
    if (state.file_name) {
      extraRows.push({ key: "File", value: state.file_name });
    }
    if (state.file_path) {
      extraRows.push({ key: "Path", value: state.file_path });
    }
    const allRows = [...extraRows, ...items];
    const rows = allRows
      .map(
        (entry) =>
          `<tr><th>${escapeHtml(entry.key)}</th><td>${escapeHtml(entry.value)}</td></tr>`
      )
      .join("");
    fmBar.innerHTML = `<details><summary>Metadata (${items.length} ${items.length === 1 ? "field" : "fields"})</summary><table class="fm-table">${rows}</table></details>`;
  }

  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const orig = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => {
        btn.textContent = orig;
      }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      if (cb) cb();
    } finally {
      ta.remove();
    }
  }

  function copyDocumentHtml() {
    const docEl = document.getElementById("doc-content");
    if (!docEl) return;
    const clone = docEl.cloneNode(true);
    clone.querySelectorAll(".code-copy-btn").forEach((b) => {
      b.remove();
    });
    clone.querySelectorAll("mark.find-match").forEach((mark) => {
      const parent = mark.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
        parent.normalize();
      }
    });
    copyText(clone.innerHTML);
  }

  function enhanceHeadingAnchors() {
    const root = document.getElementById("doc-content");
    if (!root) return;
    root.querySelectorAll("h1 a.anchor, h2 a.anchor, h3 a.anchor, h4 a.anchor, h5 a.anchor, h6 a.anchor").forEach((a) => {
      if (!a.textContent || !a.textContent.trim()) {
        a.textContent = "#";
      }
      a.setAttribute("aria-label", "Copy link to section");
      a.setAttribute("title", "Copy section anchor");
    });
  }

  function enhanceCodeBlocks() {
    const root = document.getElementById("doc-content");
    if (!root) return;
    root.querySelectorAll("pre").forEach((pre) => {
      if (pre.classList.contains("mermaid")) return;
      if (pre.querySelector(".code-copy-btn")) return;
      const codeEl = pre.querySelector("code");
      if (!codeEl) return;
      const btn = document.createElement("button");
      btn.className = "code-copy-btn";
      btn.type = "button";
      btn.textContent = "Copy";
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        copyText(codeEl.textContent || "", btn);
      });
      pre.appendChild(btn);
    });
  }

  function renderMath() {
    if (!window.katex) return;
    const root = document.getElementById("doc-content");
    if (!root) return;
    root.querySelectorAll("[data-math-style]").forEach((el) => {
      if (el.dataset.katexDone === "1") return;
      const tex = el.textContent || "";
      const displayMode = el.getAttribute("data-math-style") === "display";
      try {
        window.katex.render(tex, el, { displayMode, throwOnError: false });
        el.dataset.katexDone = "1";
      } catch (_) {}
    });
  }

  function renderMermaid(themeOverride) {
    if (!window.mermaid) return Promise.resolve();
    const root = document.getElementById("doc-content");
    if (!root) return Promise.resolve();
    const blocks = Array.from(root.querySelectorAll("pre.mermaid"));
    if (blocks.length === 0) return Promise.resolve();

    const theme = themeOverride || (effectiveTheme() === "dark" ? "dark" : "default");
    window.mermaid.initialize({
      startOnLoad: false,
      theme,
      securityLevel: "strict",
    });

    blocks.forEach((el) => {
      if (!el.dataset.mermaidSource) {
        el.dataset.mermaidSource = el.textContent || "";
      } else {
        el.removeAttribute("data-processed");
        el.textContent = el.dataset.mermaidSource;
      }
    });

    try {
      return Promise.resolve(window.mermaid.run({ nodes: blocks })).catch(() => {});
    } catch (_) {
      return Promise.resolve();
    }
  }

  function renderSourceView() {
    const view = document.getElementById("source-view");
    if (!view) return;
    const raw = state.raw_markdown || "";
    const lines = raw.split(/\r?\n/);
    const wrap = state.config.source_wrap !== false;

    const rowsHtml = lines
      .map(
        (line, i) =>
          `<tr><td class="src-ln">${i + 1}</td><td class="src-txt">${escapeHtml(line) || " "}</td></tr>`
      )
      .join("");

    view.innerHTML = `
      <div class="source-header">
        <span>${escapeHtml(state.file_name)} — ${lines.length} lines</span>
        <div class="source-actions">
          <button class="tb-btn ${wrap ? "active" : ""}" id="src-wrap-btn">Word Wrap</button>
          <button class="tb-btn" id="src-copy-btn">Copy Raw Markdown</button>
        </div>
      </div>
      <table class="source-table ${wrap ? "" : "nowrap"}" id="source-table">
        <tbody>${rowsHtml}</tbody>
      </table>
    `;

    view.querySelector("#src-wrap-btn")?.addEventListener("click", () => {
      const nextWrap = !(state.config.source_wrap !== false);
      updateConfig({ source_wrap: nextWrap });
      const tbl = document.getElementById("source-table");
      const btn = document.getElementById("src-wrap-btn");
      if (tbl) tbl.classList.toggle("nowrap", !nextWrap);
      if (btn) btn.classList.toggle("active", nextWrap);
    });
    view.querySelector("#src-copy-btn")?.addEventListener("click", (e) => {
      copyText(raw, e.currentTarget);
    });
  }

  function toggleSourceView(force) {
    if (state.is_empty) return;
    const next = typeof force === "boolean" ? force : !sourceMode;
    if (next === sourceMode) return;

    const pane = document.getElementById("reader-pane");
    const maxScroll = pane ? Math.max(1, pane.scrollHeight - pane.clientHeight) : 1;
    const ratio = pane ? pane.scrollTop / maxScroll : 0;

    clearFindMarks();
    sourceMode = next;

    const docWrap = document.getElementById("doc-wrapper");
    const srcView = document.getElementById("source-view");
    if (docWrap) docWrap.classList.toggle("hidden", sourceMode);
    if (srcView) srcView.classList.toggle("hidden", !sourceMode);

    if (sourceMode) {
      renderSourceView();
    }
    renderToolbar();

    if (pane) {
      requestAnimationFrame(() => {
        const newMax = Math.max(0, pane.scrollHeight - pane.clientHeight);
        pane.scrollTop = ratio * newMax;
      });
    }

    const findBar = document.getElementById("find-bar");
    if (findBar && !findBar.classList.contains("hidden")) {
      runFind(document.getElementById("find-input")?.value || "");
    }
  }

  function findAnchorTarget(id) {
    if (!id) return null;
    const content = document.getElementById("doc-content");
    if (!content) return null;
    const prefixed = document.getElementById(`user-content-${id}`);
    if (prefixed && content.contains(prefixed)) return prefixed;
    const raw = document.getElementById(id);
    if (raw && content.contains(raw)) return raw;
    return null;
  }

  function scrollToAnchor(id, smooth = true) {
    if (!id) return;
    const decoded = (() => {
      try {
        return decodeURIComponent(id);
      } catch (_) {
        return id;
      }
    })();
    const el = findAnchorTarget(decoded);
    const pane = document.getElementById("reader-pane");
    if (el && pane) {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const paneRect = pane.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const targetTop = Math.max(0, pane.scrollTop + (elRect.top - paneRect.top) - 16);
      pane.scrollTo({ top: targetTop, behavior: smooth ? "smooth" : "auto" });
    }
  }

  function clearFindMarks() {
    findMatches.forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
      parent.normalize();
    });
    findMatches = [];
    findIndex = -1;
    updateFindCount();
  }

  function updateFindCount() {
    const countEl = document.getElementById("find-count");
    if (!countEl) return;
    if (findMatches.length === 0) {
      countEl.textContent = "0 / 0";
    } else {
      countEl.textContent = `${findIndex + 1} / ${findMatches.length}`;
    }
  }

  function runFind(query) {
    clearFindMarks();
    const q = query.trim();
    if (!q) return;

    const container = sourceMode
      ? document.getElementById("source-table")
      : document.getElementById("doc-content");
    if (!container) return;

    const qLower = q.toLowerCase();
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest(".code-copy-btn, .src-ln, .katex-mathml, svg, script, style")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const textNodes = [];
    let cur = walker.nextNode();
    while (cur) {
      textNodes.push(cur);
      cur = walker.nextNode();
    }

    textNodes.forEach((node) => {
      const text = node.nodeValue;
      const lower = text.toLowerCase();
      let pos = 0;
      let idx = lower.indexOf(qLower, pos);
      if (idx === -1) return;

      const frag = document.createDocumentFragment();
      while (idx !== -1) {
        if (idx > pos) {
          frag.appendChild(document.createTextNode(text.slice(pos, idx)));
        }
        const mark = document.createElement("mark");
        mark.className = "find-match";
        mark.textContent = text.slice(idx, idx + q.length);
        frag.appendChild(mark);
        findMatches.push(mark);
        pos = idx + q.length;
        idx = lower.indexOf(qLower, pos);
      }
      if (pos < text.length) {
        frag.appendChild(document.createTextNode(text.slice(pos)));
      }
      node.parentNode.replaceChild(frag, node);
    });

    if (findMatches.length > 0) {
      jumpToMatch(0);
    } else {
      updateFindCount();
    }
  }

  function jumpToMatch(idx) {
    if (findMatches.length === 0) return;
    if (findIndex >= 0 && findMatches[findIndex]) {
      findMatches[findIndex].classList.remove("find-match-active");
    }
    findIndex = ((idx % findMatches.length) + findMatches.length) % findMatches.length;
    const active = findMatches[findIndex];
    active.classList.add("find-match-active");
    const pane = document.getElementById("reader-pane");
    if (pane) {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const paneRect = pane.getBoundingClientRect();
      const mRect = active.getBoundingClientRect();
      const offset = (mRect.top - paneRect.top) - (pane.clientHeight / 2) + (mRect.height / 2);
      pane.scrollTop = Math.max(0, pane.scrollTop + offset);
    }
    updateFindCount();
  }

  function initFindBar() {
    const bar = document.getElementById("find-bar");
    if (!bar) return;
    bar.innerHTML = `
      <input id="find-input" type="search" placeholder="Find in page…" aria-label="Find in page">
      <span id="find-count">0 / 0</span>
      <button class="tb-btn" id="find-prev" title="Previous (Shift+Enter)">↑</button>
      <button class="tb-btn" id="find-next" title="Next (Enter)">↓</button>
      <button class="tb-btn" id="find-close" title="Close (Esc)">✕</button>
    `;

    const input = bar.querySelector("#find-input");
    input.addEventListener("input", () => runFind(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        jumpToMatch(findIndex + (e.shiftKey ? -1 : 1));
      } else if (e.key === "Escape") {
        closeFindBar();
      }
    });
    bar.querySelector("#find-prev").addEventListener("click", () => jumpToMatch(findIndex - 1));
    bar.querySelector("#find-next").addEventListener("click", () => jumpToMatch(findIndex + 1));
    bar.querySelector("#find-close").addEventListener("click", () => closeFindBar());
  }

  function openFindBar() {
    if (state.is_empty) return;
    const bar = document.getElementById("find-bar");
    if (!bar) return;
    bar.classList.remove("hidden");
    const input = document.getElementById("find-input");
    if (input) {
      input.focus();
      input.select();
      if (input.value) runFind(input.value);
    }
  }

  function closeFindBar() {
    const bar = document.getElementById("find-bar");
    if (bar) bar.classList.add("hidden");
    clearFindMarks();
  }

  function renderEmptyState() {
    const el = document.getElementById("empty-state");
    if (!el) return;
    const recents = state.config.recent_files || [];
    const recentsHtml =
      recents.length > 0
        ? `<div class="recent-box">
             <div class="recent-header-row">
               <span class="menu-section-title">Recent Files</span>
               <button class="link-btn" id="empty-clear-recent" type="button">Clear</button>
             </div>
             ${recents
               .map((p) => {
                 const name = p.split(/[\\/]/).pop() || p;
                 return `<button class="recent-item" data-path="${escapeHtml(p)}">
                   <span class="recent-name">${escapeHtml(name)}</span>
                   <span class="recent-path">${escapeHtml(p)}</span>
                 </button>`;
               })
               .join("")}
           </div>`
        : "";

    el.innerHTML = `
      <div class="empty-card">
        <h1>GlimpseMD</h1>
        <p class="empty-subtitle">Drop a Markdown file (<code>.md</code>, <code>.markdown</code>, <code>.mdown</code>, <code>.mkd</code>) here to read.</p>
        <div class="empty-actions">
          <button class="primary-btn" id="empty-open-btn">Open File…</button>
        </div>
        ${recentsHtml}
        <div class="assoc-box">
          <span>Default <code>.md</code> viewer: <strong>${state.is_associated ? "Registered" : "Not registered"}</strong></span>
          <div>
            <button class="secondary-btn" id="empty-assoc-btn">${state.is_associated ? "Unregister" : "Register"}</button>
            <button class="secondary-btn" id="empty-default-apps">Windows Defaults…</button>
          </div>
        </div>
      </div>
    `;

    el.querySelector("#empty-open-btn")?.addEventListener("click", () => postIpc("open_file_dialog"));
    el.querySelector("#empty-clear-recent")?.addEventListener("click", () => postIpc("clear_recent_files"));
    el.querySelectorAll(".recent-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.getAttribute("data-path");
        if (p) postIpc("open_path", { path: p });
      });
    });
    el.querySelector("#empty-assoc-btn")?.addEventListener("click", () => postIpc("toggle_association"));
    el.querySelector("#empty-default-apps")?.addEventListener("click", () => postIpc("open_default_apps"));
  }

  const PREVIEW_BADGES = {
    anchor: "Section",
    external: "External",
    markdown: "Markdown",
    missing: "Missing",
    explorer: "Explorer",
    folder: "Folder",
    blocked: "Blocked",
  };

  function showLinkPreview(anchorEl, kind, label) {
    const pill = document.getElementById("link-preview");
    if (!pill) return;
    const badgeText = PREVIEW_BADGES[kind] || "";
    const badgeHtml = badgeText
      ? `<span class="lp-badge lp-badge-${escapeHtml(kind)}">${escapeHtml(badgeText)}</span>`
      : "";
    pill.innerHTML = `${badgeHtml}<span class="lp-text">${escapeHtml(label)}</span>`;
    pill.classList.remove("hidden");

    if (anchorEl && typeof anchorEl.getBoundingClientRect === "function") {
      const rect = anchorEl.getBoundingClientRect();
      const nearBottomLeft =
        rect.bottom > window.innerHeight - 44 && rect.left < window.innerWidth * 0.65;
      pill.classList.toggle("flip-right", nearBottomLeft);
    } else {
      pill.classList.remove("flip-right");
    }
  }

  function hideLinkPreview() {
    hoveredHref = null;
    hoveredAnchorEl = null;
    const pill = document.getElementById("link-preview");
    if (pill) {
      pill.classList.add("hidden");
      pill.classList.remove("flip-right");
    }
  }

  function resolveAnchorPreviewLabel(href) {
    const rawId = href.slice(1);
    if (!rawId) return href;
    let decoded = rawId;
    try {
      decoded = decodeURIComponent(rawId);
    } catch (_) {}
    const target = findAnchorTarget(decoded);
    if (target) {
      const text =
        (target.textContent || "").trim() ||
        (target.parentElement ? target.parentElement.textContent || "" : "").trim();
      if (text) return `${text} (${href})`;
    }
    return href;
  }

  function previewAnchorElement(a) {
    const href = a.getAttribute("href");
    if (!href) {
      hideLinkPreview();
      return;
    }
    if (hoveredHref === href) return;
    hoveredHref = href;
    hoveredAnchorEl = a;

    if (href.startsWith("#")) {
      showLinkPreview(a, "anchor", resolveAnchorPreviewLabel(href));
      return;
    }
    if (/^(https?:|mailto:)/i.test(href.trim())) {
      showLinkPreview(a, "external", href.trim());
      return;
    }
    if (linkPreviewCache.has(href)) {
      const cached = linkPreviewCache.get(href);
      showLinkPreview(a, cached.kind, cached.label);
      return;
    }
    showLinkPreview(a, "markdown", href);
    postIpc("preview_link", { href, seq: ++linkPreviewSeq });
  }

  function wireDocumentLinks() {
    const content = document.getElementById("doc-content");
    if (!content) return;

    content.addEventListener("mouseover", (e) => {
      const a = e.target.closest("a[href]");
      if (!a) return;
      previewAnchorElement(a);
    });

    content.addEventListener("mouseout", (e) => {
      const fromA = e.target.closest("a[href]");
      if (!fromA) return;
      const toA = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest("a[href]") : null;
      if (fromA !== toA) {
        hideLinkPreview();
      }
    });

    content.addEventListener("focusin", (e) => {
      const a = e.target.closest("a[href]");
      if (a) previewAnchorElement(a);
    });

    content.addEventListener("focusout", (e) => {
      const fromA = e.target.closest("a[href]");
      if (!fromA) return;
      const toA = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest("a[href]") : null;
      if (fromA !== toA) {
        hideLinkPreview();
      }
    });

    const pane = document.getElementById("reader-pane");
    if (pane) {
      pane.addEventListener("scroll", () => hideLinkPreview(), { passive: true });
    }
    window.addEventListener("blur", () => hideLinkPreview());

    content.addEventListener("mousedown", (e) => {
      if (e.button === 1 && e.target.closest("a[href]")) {
        e.preventDefault();
      }
    });

    content.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (a) {
        const href = a.getAttribute("href");
        if (!href) return;
        e.preventDefault();
        hideLinkPreview();
        const isHeadingAnchor = a.classList.contains("anchor");
        if (!isHeadingAnchor && (e.ctrlKey || e.metaKey)) {
          if (state.config.open_in_tabs !== false) {
            postIpc("open_link_new_tab", {
              href,
              background: state.config.open_middle_click_in_background !== false,
              from_scroll_y: currentScrollY(),
            });
          } else {
            postIpc("open_link_new_window", { href });
          }
        } else if (!isHeadingAnchor && e.shiftKey) {
          postIpc("open_link_new_window", { href });
        } else if (href.startsWith("#")) {
          const targetId = href.slice(1);
          if (isHeadingAnchor) {
            scrollToAnchor(targetId);
            copyText(href);
            showLinkPreview(a, "anchor", `Copied ${href}`);
            setTimeout(() => hideLinkPreview(), 1200);
          } else {
            postIpc("push_anchor", { fragment: targetId, from_scroll_y: currentScrollY() });
            scrollToAnchor(targetId);
          }
        } else {
          postIpc("navigate_link", { href, from_scroll_y: currentScrollY() });
        }
        return;
      }

      const img = e.target.closest("img");
      if (img && !img.closest("a[href]")) {
        openLightboxFromImage(img);
        return;
      }

      const mermaidPre = e.target.closest("pre.mermaid");
      if (mermaidPre && mermaidPre.querySelector("svg")) {
        openLightboxFromMermaid(mermaidPre);
      }
    });

    content.addEventListener("auxclick", (e) => {
      if (e.button !== 1) return;
      const a = e.target.closest("a[href]");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href) return;
      e.preventDefault();
      hideLinkPreview();
      if (state.config.open_in_tabs !== false) {
        postIpc("open_link_new_tab", {
          href,
          background: state.config.open_middle_click_in_background !== false,
          from_scroll_y: currentScrollY(),
        });
      } else {
        postIpc("open_link_new_window", { href });
      }
    });
  }

  function markZoomableMedia() {
    const content = document.getElementById("doc-content");
    if (!content) return;
    content.querySelectorAll("img").forEach((img) => {
      img.classList.toggle("zoomable", !img.closest("a[href]"));
    });
  }

  let lbScale = 1;
  let lbX = 0;
  let lbY = 0;
  let lbCleanup = null;

  function applyLightboxTransform() {
    const content = document.querySelector("#lightbox .lb-content");
    const label = document.getElementById("lb-zoom-label");
    if (content) {
      content.style.transform = `translate(${lbX}px, ${lbY}px) scale(${lbScale})`;
    }
    if (label) {
      label.textContent = `${Math.round(lbScale * 100)}%`;
    }
  }

  function closeLightbox() {
    if (typeof lbCleanup === "function") {
      lbCleanup();
      lbCleanup = null;
    }
    const lb = document.getElementById("lightbox");
    if (!lb) return;
    lb.classList.add("hidden");
    lb.innerHTML = "";
  }

  function openLightboxWithNode(title, node) {
    const lb = document.getElementById("lightbox");
    if (!lb) return;
    closeLightbox();
    closePopover();
    closeContextMenu();
    hideLinkPreview();

    lbScale = 1;
    lbX = 0;
    lbY = 0;

    lb.innerHTML = `
      <div class="lb-toolbar">
        <span>${escapeHtml(title)}</span>
        <div class="lb-controls">
          <button class="tb-btn" id="lb-zoom-out" title="Zoom Out">−</button>
          <button class="tb-btn" id="lb-zoom-label" title="Reset Zoom">100%</button>
          <button class="tb-btn" id="lb-zoom-in" title="Zoom In">+</button>
          <button class="tb-btn" id="lb-close" title="Close (Esc)">✕</button>
        </div>
      </div>
      <div class="lb-stage" id="lb-stage">
        <div class="lb-content"></div>
      </div>
    `;
    const holder = lb.querySelector(".lb-content");
    holder.appendChild(node);
    lb.classList.remove("hidden");
    applyLightboxTransform();

    const stepLb = (delta) => {
      lbScale = Math.max(0.5, Math.min(4.0, +(lbScale + delta).toFixed(2)));
      applyLightboxTransform();
    };

    lb.querySelector("#lb-zoom-out")?.addEventListener("click", () => stepLb(-0.25));
    lb.querySelector("#lb-zoom-in")?.addEventListener("click", () => stepLb(0.25));
    lb.querySelector("#lb-zoom-label")?.addEventListener("click", () => {
      lbScale = 1;
      lbX = 0;
      lbY = 0;
      applyLightboxTransform();
    });
    lb.querySelector("#lb-close")?.addEventListener("click", () => closeLightbox());

    const stage = lb.querySelector("#lb-stage");
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;

    stage.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX - lbX;
      startY = e.clientY - lbY;
      stage.classList.add("dragging");
    });

    const onMove = (e) => {
      if (!dragging) return;
      moved = true;
      lbX = e.clientX - startX;
      lbY = e.clientY - startY;
      applyLightboxTransform();
    };

    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("dragging");
      if (!moved && e.target === stage) {
        closeLightbox();
      }
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    lbCleanup = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    stage.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        stepLb(e.deltaY < 0 ? 0.2 : -0.2);
      },
      { passive: false }
    );
  }

  function openLightboxFromImage(img) {
    const clone = document.createElement("img");
    clone.src = img.currentSrc || img.src;
    clone.alt = img.alt || "";
    openLightboxWithNode(img.alt || "Image Preview", clone);
  }

  function openLightboxFromMermaid(pre) {
    const svg = pre.querySelector("svg");
    if (!svg) return;
    const clone = svg.cloneNode(true);
    clone.removeAttribute("style");
    openLightboxWithNode("Mermaid Diagram", clone);
  }

  function closeContextMenu() {
    const menu = document.getElementById("context-menu");
    if (!menu) return;
    menu.classList.add("hidden");
    menu.innerHTML = "";
  }

  function wireContextMenu() {
    document.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      closePopover();
      const menu = document.getElementById("context-menu");
      if (!menu) return;

      const selectedText = window.getSelection ? window.getSelection().toString() : "";
      const anchor = e.target.closest ? e.target.closest("a[href]") : null;
      const img = e.target.closest ? e.target.closest("img") : null;
      const mermaidPre = e.target.closest ? e.target.closest("pre.mermaid") : null;

      const items = [];
      if (selectedText) {
        items.push({ label: "Copy", shortcut: "Ctrl+C", fn: () => copyText(selectedText) });
      }
      if (anchor) {
        const href = anchor.getAttribute("href");
        if (href) {
          items.push({
            label: "Open Link",
            fn: () => {
              if (href.startsWith("#")) {
                const targetId = href.slice(1);
                postIpc("push_anchor", { fragment: targetId, from_scroll_y: currentScrollY() });
                scrollToAnchor(targetId);
              } else {
                postIpc("navigate_link", { href, from_scroll_y: currentScrollY() });
              }
            },
          });
          if (!anchor.classList.contains("anchor")) {
            items.push({
              label: "Open in New Tab",
              fn: () =>
                postIpc("open_link_new_tab", {
                  href,
                  background: false,
                  from_scroll_y: currentScrollY(),
                }),
            });
            items.push({
              label: "Open in New Window",
              fn: () => postIpc("open_link_new_window", { href }),
            });
          }
          items.push({ label: "Copy Link Address", fn: () => copyText(href) });
        }
      }
      if (img && !img.closest("a[href]")) {
        items.push({ label: "Zoom Image", fn: () => openLightboxFromImage(img) });
      } else if (mermaidPre && mermaidPre.querySelector("svg")) {
        items.push({ label: "Zoom Diagram", fn: () => openLightboxFromMermaid(mermaidPre) });
      }

      if (items.length > 0) {
        items.push({ divider: true });
      }

      if (!state.is_empty) {
        items.push({
          label: sourceMode ? "View Rendered" : "View Source",
          shortcut: "Ctrl+U",
          fn: () => toggleSourceView(),
        });
        items.push({ label: "Find in Page…", shortcut: "Ctrl+F", fn: () => openFindBar() });
        items.push({ label: "Reload", shortcut: "Ctrl+R", fn: () => triggerManualReload() });
        items.push({ label: "Print / Save as PDF…", shortcut: "Ctrl+P", fn: () => triggerPrint() });
        if (state.file_path) {
          items.push({ divider: true });
          items.push({ label: "Copy as HTML", fn: () => copyDocumentHtml() });
          items.push({ label: "Copy File Path", fn: () => copyText(state.file_path) });
          items.push({ label: "Reveal in Explorer", fn: () => postIpc("reveal_current_file") });
        }
      } else {
        items.push({ label: "Open File…", shortcut: "Ctrl+O", fn: () => postIpc("open_file_dialog") });
      }

      menu.innerHTML = items
        .map((it, idx) =>
          it.divider
            ? '<div class="menu-divider"></div>'
            : `<button class="menu-item" data-cm-idx="${idx}"><span>${escapeHtml(it.label)}</span>${it.shortcut ? `<span class="menu-shortcut">${escapeHtml(it.shortcut)}</span>` : ""}</button>`
        )
        .join("");

      menu.classList.remove("hidden");
      const mRect = menu.getBoundingClientRect();
      const left = Math.min(e.clientX, Math.max(8, window.innerWidth - mRect.width - 8));
      const top = Math.min(e.clientY, Math.max(8, window.innerHeight - mRect.height - 8));
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;

      menu.querySelectorAll("[data-cm-idx]").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const idx = Number(btn.getAttribute("data-cm-idx"));
          closeContextMenu();
          items[idx]?.fn?.();
        });
      });
    });

    window.addEventListener("blur", () => closeContextMenu());
  }

  let prefsTab = "appearance";

  function closePrefsModal() {
    const modal = document.getElementById("prefs-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.innerHTML = "";
  }

  function openPrefsModal(tab) {
    if (tab) prefsTab = tab;
    closePopover();
    closeContextMenu();
    hideLinkPreview();
    if (!cachedFonts) postIpc("list_fonts");
    renderPrefsModal();
  }

  function renderPrefsModal() {
    const modal = document.getElementById("prefs-modal");
    if (!modal) return;
    const cfg = state.config;
    const print = cfg.print || {};

    const categories = [
      { id: "appearance", label: "Appearance" },
      { id: "reading", label: "Reading & Fonts" },
      { id: "behavior", label: "Behavior" },
      { id: "security", label: "Security" },
      { id: "print", label: "Print" },
      { id: "windows", label: "Windows" },
    ];

    const navHtml = categories
      .map(
        (c) =>
          `<button class="prefs-nav-btn ${prefsTab === c.id ? "active" : ""}" data-prefs-tab="${c.id}" type="button">${escapeHtml(c.label)}</button>`
      )
      .join("");

    let panelHtml = "";
    if (prefsTab === "appearance") {
      const themesList = (state.themes && state.themes.length > 0)
        ? state.themes
        : [{ id: "default", name: "Default", is_user: false }];
      const currentColorTheme = cfg.color_theme || "default";
      const themeOpts = themesList
        .map((t) => {
          const label = t.is_user ? `${t.name} (Custom)` : t.name;
          return `<option value="${escapeHtml(t.id)}" ${currentColorTheme === t.id ? "selected" : ""}>${escapeHtml(label)}</option>`;
        })
        .join("");

      panelHtml = `
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Theme Mode</span></div>
          <div class="seg-group three">
            <button class="seg-btn ${(cfg.theme || "system") === "system" ? "active" : ""}" data-theme-mode="system" type="button">System</button>
            <button class="seg-btn ${cfg.theme === "light" ? "active" : ""}" data-theme-mode="light" type="button">Light</button>
            <button class="seg-btn ${cfg.theme === "dark" ? "active" : ""}" data-theme-mode="dark" type="button">Dark</button>
          </div>
        </div>
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Color Theme</span></div>
          <select class="pop-select" id="pref-color-theme">${themeOpts}</select>
          <div class="prefs-desc">Add custom <code>.css</code> themes in <code>%APPDATA%\\GlimpseMD\\themes</code> or override styles in <code>custom.css</code>.</div>
          <div class="prefs-actions-row">
            <button class="about-btn" id="pref-open-themes" type="button">Open Themes Folder…</button>
          </div>
        </div>
        <div class="prefs-row">
          <label class="pop-check">
            <input type="checkbox" id="pref-match-titlebar" ${cfg.match_titlebar_color !== false ? "checked" : ""}>
            <span>Match titlebar color to active theme</span>
          </label>
          <label class="pop-check">
            <input type="checkbox" id="pref-mica" ${cfg.mica_backdrop !== false ? "checked" : ""}>
            <span>Windows 11 Mica titlebar backdrop</span>
          </label>
        </div>
      `;
    } else if (prefsTab === "reading") {
      const bodyPresets = ["System UI", "Serif", "Monospace"];
      const allFonts = cachedFonts ? cachedFonts.all : [];
      const monoFonts = cachedFonts ? cachedFonts.monospace : [];

      const bodyOpts = (() => {
        const presetOpts = bodyPresets
          .map((f) => `<option value="${escapeHtml(f)}" ${cfg.body_font === f ? "selected" : ""}>${escapeHtml(f)}</option>`)
          .join("");
        const sysOpts = allFonts
          .filter((f) => !bodyPresets.includes(f))
          .map((f) => `<option value="${escapeHtml(f)}" ${cfg.body_font === f ? "selected" : ""}>${escapeHtml(f)}</option>`)
          .join("");
        const customOpt =
          !bodyPresets.includes(cfg.body_font) && !allFonts.includes(cfg.body_font)
            ? `<option value="${escapeHtml(cfg.body_font)}" selected>${escapeHtml(cfg.body_font)}</option>`
            : "";
        return `<optgroup label="Presets">${presetOpts}</optgroup>${customOpt}${sysOpts ? `<optgroup label="Installed Fonts">${sysOpts}</optgroup>` : ""}`;
      })();

      const codeOpts = (() => {
        const codePresets = ["Cascadia Mono", "Consolas"];
        const merged = Array.from(new Set([...codePresets, ...monoFonts]));
        const monoOpts = merged
          .map((f) => `<option value="${escapeHtml(f)}" ${cfg.code_font === f ? "selected" : ""}>${escapeHtml(f)}</option>`)
          .join("");
        const extraOpts = allFonts
          .filter((f) => !merged.includes(f))
          .map((f) => `<option value="${escapeHtml(f)}" ${cfg.code_font === f ? "selected" : ""}>${escapeHtml(f)}</option>`)
          .join("");
        return `<optgroup label="Monospace">${monoOpts}</optgroup>${extraOpts ? `<optgroup label="All Installed Fonts">${extraOpts}</optgroup>` : ""}`;
      })();

      panelHtml = `
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Body Font</span></div>
          <select class="pop-select" id="pref-body-font">${bodyOpts}</select>
        </div>
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Code Font</span></div>
          <select class="pop-select" id="pref-code-font">${codeOpts}</select>
        </div>
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Base Font Size</span><span>${cfg.base_font_size}px</span></div>
          <div class="seg-group three">
            <button class="seg-btn" id="pref-fs-dec" type="button">−</button>
            <button class="seg-btn" id="pref-fs-reset" type="button">16px</button>
            <button class="seg-btn" id="pref-fs-inc" type="button">+</button>
          </div>
        </div>
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Reading Width</span></div>
          <div class="seg-group">
            <button class="seg-btn ${cfg.reading_width === "narrow" ? "active" : ""}" data-pref-width="narrow" type="button">Narrow</button>
            <button class="seg-btn ${cfg.reading_width === "standard" ? "active" : ""}" data-pref-width="standard" type="button">Std</button>
            <button class="seg-btn ${cfg.reading_width === "wide" ? "active" : ""}" data-pref-width="wide" type="button">Wide</button>
            <button class="seg-btn ${cfg.reading_width === "full" ? "active" : ""}" data-pref-width="full" type="button">Full</button>
          </div>
        </div>
        <div class="prefs-row">
          <label class="pop-check">
            <input type="checkbox" id="pref-source-wrap" ${cfg.source_wrap !== false ? "checked" : ""}>
            <span>Word wrap lines in View Source</span>
          </label>
        </div>
      `;
    } else if (prefsTab === "behavior") {
      panelHtml = `
        <div class="prefs-row">
          <label class="pop-check">
            <input type="checkbox" id="pref-open-tabs" ${cfg.open_in_tabs !== false ? "checked" : ""}>
            <span>Open files in tabs (single-window mode)</span>
          </label>
          <div class="prefs-desc">When enabled, opening a Markdown file from Explorer opens it as a new tab in the running GlimpseMD window. Disable to launch a separate window per file.</div>
          <label class="pop-check">
            <input type="checkbox" id="pref-bg-tabs" ${cfg.open_middle_click_in_background !== false ? "checked" : ""}>
            <span>Open middle-clicked links in background tabs</span>
          </label>
          <label class="pop-check">
            <input type="checkbox" id="pref-always-tabs" ${cfg.always_show_tab_bar ? "checked" : ""}>
            <span>Always show tab bar (even with one tab)</span>
          </label>
        </div>
        <div class="prefs-row">
          <label class="pop-check">
            <input type="checkbox" id="pref-pin" ${cfg.always_on_top ? "checked" : ""}>
            <span>Keep window Always on Top (<code>Ctrl+Shift+P</code>)</span>
          </label>
        </div>
      `;
    } else if (prefsTab === "security") {
      const allowedExts = Array.isArray(cfg.allowed_file_extensions)
        ? cfg.allowed_file_extensions
        : state.default_safe_extensions || [];
      const openSafe = cfg.open_safe_local_files !== false;
      panelHtml = `
        <div class="prefs-row">
          <label class="pop-check">
            <input type="checkbox" id="pref-block-remote" ${cfg.block_remote_images ? "checked" : ""}>
            <span>Strict Offline Mode (block remote <code>https://</code> images)</span>
          </label>
          <div class="prefs-desc">Blocks remote network image requests in Content Security Policy so documents cannot phone home or load tracking pixels. Only local workspace images will render.</div>
          <label class="pop-check">
            <input type="checkbox" id="pref-confirm-ext" ${cfg.confirm_external_links ? "checked" : ""}>
            <span>Confirm before opening external links</span>
          </label>
          <div class="prefs-desc">Prompts with the exact URL before launching <code>http://</code>, <code>https://</code>, or <code>mailto:</code> links in your browser or email client.</div>
        </div>
        <div class="prefs-row">
          <label class="pop-check">
            <input type="checkbox" id="pref-open-safe-files" ${openSafe ? "checked" : ""}>
            <span>Open allowlisted non-Markdown files in their default app</span>
          </label>
          <div class="prefs-desc">When disabled, clicking any local non-Markdown file reveals it in File Explorer instead of launching it.</div>
        </div>
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Allowed File Extensions</span></div>
          <div class="prefs-desc">Comma- or whitespace-separated extensions opened directly when enabled above. Executable, script, shortcut, and macro extensions (such as <code>exe</code>, <code>ps1</code>, <code>bat</code>, <code>lnk</code>) are always blocked and reveal in Explorer.</div>
          <textarea class="prefs-textarea" id="pref-allowed-exts" spellcheck="false" ${openSafe ? "" : "disabled"}>${escapeHtml(allowedExts.join(", "))}</textarea>
          <div class="prefs-actions-row">
            <button class="about-btn about-btn-primary" id="pref-save-exts" type="button" ${openSafe ? "" : "disabled"}>Apply Extensions</button>
            <button class="about-btn" id="pref-reset-exts" type="button" ${openSafe ? "" : "disabled"}>Reset to Defaults</button>
          </div>
          <div class="prefs-notice" id="pref-ext-feedback"></div>
        </div>
      `;
    } else if (prefsTab === "print") {
      panelHtml = `
        <div class="prefs-row">
          <label class="pop-check">
            <input type="checkbox" id="pref-pr-light" ${print.force_light !== false ? "checked" : ""}>
            <span>Print using Light Theme (recommended for paper/PDF)</span>
          </label>
          <div class="prefs-desc">Prints crisp dark text and full color on a white page even when viewing in Dark Mode. Uncheck to print using your active dark theme background.</div>
          <label class="pop-check">
            <input type="checkbox" id="pref-pr-wrap" ${print.wrap_code !== false ? "checked" : ""}>
            <span>Wrap Long Code Lines on Print</span>
          </label>
          <label class="pop-check">
            <input type="checkbox" id="pref-pr-fm" ${print.include_frontmatter ? "checked" : ""}>
            <span>Include YAML Frontmatter on Print</span>
          </label>
        </div>
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Print Font Scale</span><span>${print.font_scale || 100}%</span></div>
          <div class="seg-group three">
            <button class="seg-btn" id="pref-pr-scale-dec" type="button">−</button>
            <button class="seg-btn" id="pref-pr-scale-reset" type="button">100%</button>
            <button class="seg-btn" id="pref-pr-scale-inc" type="button">+</button>
          </div>
        </div>
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Page Margins</span></div>
          <div class="seg-group three">
            <button class="seg-btn ${(print.margins || "normal") === "compact" ? "active" : ""}" data-pref-margin="compact" type="button">Compact</button>
            <button class="seg-btn ${(print.margins || "normal") === "normal" ? "active" : ""}" data-pref-margin="normal" type="button">Normal</button>
            <button class="seg-btn ${(print.margins || "normal") === "wide" ? "active" : ""}" data-pref-margin="wide" type="button">Wide</button>
          </div>
        </div>
      `;
    } else if (prefsTab === "windows") {
      panelHtml = `
        <div class="prefs-row">
          <div class="prefs-row-label"><span>Default Markdown Viewer</span><span>${state.is_associated ? "Registered ✓" : "Not registered"}</span></div>
          <div class="prefs-desc">Registers <code>.md</code>, <code>.markdown</code>, <code>.mdown</code>, and <code>.mkd</code> under your per-user Windows registry (<code>HKCU</code>) without requiring Administrator permission.</div>
          <div class="prefs-actions-row">
            <button class="about-btn about-btn-primary" id="pref-assoc" type="button">${state.is_associated ? "Unregister" : "Register GlimpseMD"}</button>
            <button class="about-btn" id="pref-default-apps" type="button">Open Windows Default Apps…</button>
          </div>
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="prefs-card">
        <div class="prefs-header">
          <h2>Preferences</h2>
          <button class="tb-btn" id="prefs-close" title="Close (Esc)" type="button">✕</button>
        </div>
        <div class="prefs-body">
          <nav class="prefs-nav" aria-label="Preference sections">${navHtml}</nav>
          <div class="prefs-panel">${panelHtml}</div>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");

    modal.onclick = (e) => {
      if (e.target === modal) closePrefsModal();
    };
    modal.querySelector("#prefs-close")?.addEventListener("click", () => closePrefsModal());
    modal.querySelectorAll("[data-prefs-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        prefsTab = btn.getAttribute("data-prefs-tab") || "appearance";
        renderPrefsModal();
      });
    });

    // Appearance events
    modal.querySelectorAll("[data-theme-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateConfig({ theme: btn.getAttribute("data-theme-mode") });
        renderPrefsModal();
      });
    });
    modal.querySelector("#pref-color-theme")?.addEventListener("change", (e) => {
      const themeId = e.target.value;
      const themeLink = document.getElementById("theme-css");
      if (themeLink) {
        themeLink.href = `http://mdapp.localhost/theme.css?id=${encodeURIComponent(themeId)}&v=${Date.now()}`;
      }
      updateConfig({ color_theme: themeId });
      if (state.has_mermaid) {
        setTimeout(() => renderMermaid(), 60);
      }
    });
    modal.querySelector("#pref-open-themes")?.addEventListener("click", () => {
      postIpc("open_themes_folder");
    });
    modal.querySelector("#pref-match-titlebar")?.addEventListener("change", (e) => {
      updateConfig({ match_titlebar_color: e.target.checked });
    });
    modal.querySelector("#pref-mica")?.addEventListener("change", (e) => {
      updateConfig({ mica_backdrop: e.target.checked });
    });

    // Reading events
    modal.querySelector("#pref-body-font")?.addEventListener("change", (e) => {
      updateConfig({ body_font: e.target.value });
    });
    modal.querySelector("#pref-code-font")?.addEventListener("change", (e) => {
      updateConfig({ code_font: e.target.value });
      if (sourceMode) renderSourceView();
    });
    modal.querySelector("#pref-fs-dec")?.addEventListener("click", () => {
      updateConfig({ base_font_size: Math.max(12, cfg.base_font_size - 1) });
      renderPrefsModal();
    });
    modal.querySelector("#pref-fs-reset")?.addEventListener("click", () => {
      updateConfig({ base_font_size: 16 });
      renderPrefsModal();
    });
    modal.querySelector("#pref-fs-inc")?.addEventListener("click", () => {
      updateConfig({ base_font_size: Math.min(24, cfg.base_font_size + 1) });
      renderPrefsModal();
    });
    modal.querySelectorAll("[data-pref-width]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateConfig({ reading_width: btn.getAttribute("data-pref-width") });
        renderPrefsModal();
      });
    });
    modal.querySelector("#pref-source-wrap")?.addEventListener("change", (e) => {
      updateConfig({ source_wrap: e.target.checked });
      if (sourceMode) renderSourceView();
    });

    // Behavior events
    modal.querySelector("#pref-open-tabs")?.addEventListener("change", (e) => {
      updateConfig({ open_in_tabs: e.target.checked });
    });
    modal.querySelector("#pref-bg-tabs")?.addEventListener("change", (e) => {
      updateConfig({ open_middle_click_in_background: e.target.checked });
    });
    modal.querySelector("#pref-always-tabs")?.addEventListener("change", (e) => {
      updateConfig({ always_show_tab_bar: e.target.checked });
    });
    modal.querySelector("#pref-pin")?.addEventListener("change", (e) => {
      updateConfig({ always_on_top: e.target.checked });
    });

    // Security events
    modal.querySelector("#pref-block-remote")?.addEventListener("change", (e) => {
      updateConfig({ block_remote_images: e.target.checked });
    });
    modal.querySelector("#pref-confirm-ext")?.addEventListener("change", (e) => {
      updateConfig({ confirm_external_links: e.target.checked });
    });
    modal.querySelector("#pref-open-safe-files")?.addEventListener("change", (e) => {
      updateConfig({ open_safe_local_files: e.target.checked });
      linkPreviewCache.clear();
      renderPrefsModal();
    });
    modal.querySelector("#pref-save-exts")?.addEventListener("click", () => {
      const raw = modal.querySelector("#pref-allowed-exts")?.value || "";
      const blockedSet = new Set(state.dangerous_extensions || []);
      const seen = new Set();
      const cleaned = [];
      const blocked = [];
      const invalid = [];
      for (const part of raw.split(/[\s,;]+/)) {
        const ext = part.trim().replace(/^\.+/, "").toLowerCase();
        if (!ext) continue;
        if (!/^[a-z0-9_+-]{1,16}$/.test(ext)) {
          invalid.push(part.trim());
          continue;
        }
        if (blockedSet.has(ext)) {
          if (!blocked.includes(ext)) blocked.push(ext);
          continue;
        }
        if (!seen.has(ext)) {
          seen.add(ext);
          cleaned.push(ext);
        }
      }
      updateConfig({ allowed_file_extensions: cleaned });
      linkPreviewCache.clear();
      renderPrefsModal();
      const fb = modal.querySelector("#pref-ext-feedback");
      if (fb) {
        const notes = [];
        if (blocked.length > 0) {
          notes.push(`Blocked unsafe extension(s): ${blocked.join(", ")}.`);
        }
        if (invalid.length > 0) {
          notes.push(`Ignored invalid token(s): ${invalid.join(", ")}.`);
        }
        if (notes.length > 0) {
          fb.className = "prefs-notice warn";
          fb.textContent = `${notes.join(" ")} Saved ${cleaned.length} allowed extension(s).`;
        } else {
          fb.className = "prefs-notice";
          fb.textContent = `Saved ${cleaned.length} allowed extension(s).`;
        }
      }
    });
    modal.querySelector("#pref-reset-exts")?.addEventListener("click", () => {
      const defs = [...(state.default_safe_extensions || [])];
      updateConfig({ allowed_file_extensions: defs });
      linkPreviewCache.clear();
      renderPrefsModal();
      const fb = modal.querySelector("#pref-ext-feedback");
      if (fb) {
        fb.className = "prefs-notice";
        fb.textContent = `Restored ${defs.length} default extensions.`;
      }
    });

    // Print events
    modal.querySelector("#pref-pr-light")?.addEventListener("change", (e) => {
      updateConfig({ print: { force_light: e.target.checked } });
    });
    modal.querySelector("#pref-pr-wrap")?.addEventListener("change", (e) => {
      updateConfig({ print: { wrap_code: e.target.checked } });
    });
    modal.querySelector("#pref-pr-fm")?.addEventListener("change", (e) => {
      updateConfig({ print: { include_frontmatter: e.target.checked } });
    });
    modal.querySelector("#pref-pr-scale-dec")?.addEventListener("click", () => {
      updateConfig({ print: { font_scale: Math.max(50, (print.font_scale || 100) - 10) } });
      renderPrefsModal();
    });
    modal.querySelector("#pref-pr-scale-reset")?.addEventListener("click", () => {
      updateConfig({ print: { font_scale: 100 } });
      renderPrefsModal();
    });
    modal.querySelector("#pref-pr-scale-inc")?.addEventListener("click", () => {
      updateConfig({ print: { font_scale: Math.min(200, (print.font_scale || 100) + 10) } });
      renderPrefsModal();
    });
    modal.querySelectorAll("[data-pref-margin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateConfig({ print: { margins: btn.getAttribute("data-pref-margin") } });
        renderPrefsModal();
      });
    });

    // Windows events
    modal.querySelector("#pref-assoc")?.addEventListener("click", () => {
      postIpc("toggle_association");
    });
    modal.querySelector("#pref-default-apps")?.addEventListener("click", () => {
      postIpc("open_default_apps");
    });
  }

  function closeAboutModal() {
    const modal = document.getElementById("about-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.innerHTML = "";
  }

  function openAboutModal() {
    const modal = document.getElementById("about-modal");
    if (!modal) return;
    closePopover();
    closeContextMenu();
    hideLinkPreview();

    const ver = escapeHtml(state.app_version || "0.1.0");
    modal.innerHTML = `
      <div class="about-card">
        <div class="about-header">
          <div class="about-title-row">
            <h2 class="about-title">GlimpseMD</h2>
            <span class="about-version">v${ver}</span>
          </div>
          <button class="tb-btn" id="about-close" title="Close (Esc)">✕</button>
        </div>
        <p class="about-desc">Fast, lightweight, offline Markdown viewer for Windows with GitHub Flavored Markdown, KaTeX math, Mermaid diagrams, and native printing.</p>
        <div class="about-actions">
          <button class="about-btn about-btn-primary" id="btn-check-updates" type="button">Check for Updates…</button>
          <button class="about-btn" id="btn-about-repo" type="button">GitHub Repository</button>
        </div>
        <div class="about-update-status hidden" id="about-update-status"></div>
        <div class="about-credits">
          Licensed under MIT. Built with Rust, tao/wry (WebView2), comrak, syntect/two-face, ammonia, KaTeX, and Mermaid.
        </div>
      </div>
    `;
    modal.classList.remove("hidden");

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeAboutModal();
    });
    modal.querySelector("#about-close")?.addEventListener("click", () => closeAboutModal());
    modal.querySelector("#btn-about-repo")?.addEventListener("click", () => {
      if (state.repo_url) postIpc("open_external", { url: state.repo_url });
    });
    modal.querySelector("#btn-check-updates")?.addEventListener("click", () => {
      const btn = modal.querySelector("#btn-check-updates");
      const statusBox = modal.querySelector("#about-update-status");
      if (btn) btn.disabled = true;
      if (statusBox) {
        statusBox.className = "about-update-status";
        statusBox.textContent = "Checking GitHub Releases…";
      }
      postIpc("check_updates");
    });
  }

  window.__glimpsemdUpdateResult = (res) => {
    const modal = document.getElementById("about-modal");
    if (!modal || modal.classList.contains("hidden")) return;
    const btn = modal.querySelector("#btn-check-updates");
    const statusBox = modal.querySelector("#about-update-status");
    if (btn) btn.disabled = false;
    if (!statusBox || !res) return;

    const statusClass =
      res.status === "update_available"
        ? "about-update-status status-available"
        : res.status === "error"
          ? "about-update-status status-error"
          : "about-update-status";
    statusBox.className = statusClass;

    if (res.status === "update_available" && res.release_url) {
      statusBox.innerHTML = `
        <span>${escapeHtml(res.message || "Update available.")}</span>
        <div><button class="about-btn about-btn-primary" id="btn-open-release" type="button">View Release on GitHub</button></div>
      `;
      statusBox.querySelector("#btn-open-release")?.addEventListener("click", () => {
        postIpc("open_external", { url: res.release_url });
      });
    } else {
      statusBox.textContent = res.message || "Update check finished.";
    }
  };

  function wireShortcuts() {
    document.addEventListener("click", () => {
      closePopover();
      closeContextMenu();
    });

    document.addEventListener("keydown", (e) => {
      const ctrl = e.ctrlKey && !e.altKey;
      const key = e.key.toLowerCase();

      if (e.key === "Escape") {
        const prefs = document.getElementById("prefs-modal");
        if (prefs && !prefs.classList.contains("hidden")) {
          closePrefsModal();
          return;
        }
        const about = document.getElementById("about-modal");
        if (about && !about.classList.contains("hidden")) {
          closeAboutModal();
          return;
        }
        const lb = document.getElementById("lightbox");
        if (lb && !lb.classList.contains("hidden")) {
          closeLightbox();
          return;
        }
        const cm = document.getElementById("context-menu");
        if (cm && !cm.classList.contains("hidden")) {
          closeContextMenu();
          return;
        }
        if (activePopover) {
          closePopover();
          return;
        }
        const findBar = document.getElementById("find-bar");
        if (findBar && !findBar.classList.contains("hidden")) {
          closeFindBar();
          return;
        }
      }
      if (e.key === "F11" || (ctrl && !e.shiftKey && key === "b")) {
        e.preventDefault();
        if (e.key === "F11") {
          postIpc("toggle_fullscreen");
        } else {
          updateConfig({ toolbar_visible: !state.config.toolbar_visible });
        }
        return;
      }
      if (ctrl && !e.shiftKey && key === "o") {
        e.preventDefault();
        postIpc("open_file_dialog");
        return;
      }
      if (ctrl && !e.shiftKey && e.key === ",") {
        e.preventDefault();
        const prefs = document.getElementById("prefs-modal");
        if (prefs && !prefs.classList.contains("hidden")) {
          closePrefsModal();
        } else {
          openPrefsModal();
        }
        return;
      }
      if (ctrl && e.shiftKey && key === "o") {
        e.preventDefault();
        if (!state.is_empty) updateConfig({ toc_open: !state.config.toc_open });
        return;
      }
      if (ctrl && !e.shiftKey && key === "u") {
        e.preventDefault();
        toggleSourceView();
        return;
      }
      if (ctrl && !e.shiftKey && key === "f") {
        e.preventDefault();
        openFindBar();
        return;
      }
      if (ctrl && !e.shiftKey && key === "p") {
        e.preventDefault();
        triggerPrint();
        return;
      }
      if (e.key === "F5" || (ctrl && !e.shiftKey && key === "r")) {
        e.preventDefault();
        triggerManualReload();
        return;
      }
      if (ctrl && e.shiftKey && key === "t") {
        e.preventDefault();
        cycleTheme();
        return;
      }
      if (ctrl && e.shiftKey && key === "p") {
        e.preventDefault();
        updateConfig({ always_on_top: !state.config.always_on_top });
        return;
      }
      if (ctrl && !e.shiftKey && key === "t") {
        e.preventDefault();
        postIpc("new_tab", { from_scroll_y: currentScrollY() });
        return;
      }
      if (ctrl && !e.shiftKey && key === "w") {
        const tabs = state.tabs || [];
        if (tabs.length >= 2) {
          e.preventDefault();
          const active = tabs.find((t) => t.active);
          if (active) postIpc("close_tab", { id: active.id });
          return;
        }
      }
      if (ctrl && e.key === "Tab") {
        const tabs = state.tabs || [];
        if (tabs.length >= 2) {
          e.preventDefault();
          const curIdx = tabs.findIndex((t) => t.active);
          if (curIdx >= 0) {
            const delta = e.shiftKey ? -1 : 1;
            const nextIdx = (curIdx + delta + tabs.length) % tabs.length;
            postIpc("switch_tab", { id: tabs[nextIdx].id, from_scroll_y: currentScrollY() });
          }
          return;
        }
      }
      if (ctrl && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        stepZoom(10);
        return;
      }
      if (ctrl && e.key === "-") {
        e.preventDefault();
        stepZoom(-10);
        return;
      }
      if (ctrl && e.key === "0") {
        e.preventDefault();
        updateConfig({ zoom_percent: 100 });
        return;
      }
      if (e.key === "BrowserBack" || (e.altKey && !e.ctrlKey && e.key === "ArrowLeft")) {
        e.preventDefault();
        navigateHistory("back");
        return;
      }
      if (e.key === "BrowserForward" || (e.altKey && !e.ctrlKey && e.key === "ArrowRight")) {
        e.preventDefault();
        navigateHistory("forward");
      }
    });

    window.addEventListener("mousedown", (e) => {
      if (e.button === 3 || e.button === 4) {
        e.preventDefault();
      }
    });

    window.addEventListener("auxclick", (e) => {
      if (e.button === 3 || e.button === 4) {
        e.preventDefault();
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (e.button === 3) {
        e.preventDefault();
        navigateHistory("back");
      } else if (e.button === 4) {
        e.preventDefault();
        navigateHistory("forward");
      }
    });

    window.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey) {
          e.preventDefault();
          stepZoom(e.deltaY < 0 ? 10 : -10);
        }
      },
      { passive: false }
    );
  }

  window.__glimpsemdLiveReload = (payload) => {
    const pane = document.getElementById("reader-pane");
    const scrollTop = pane ? pane.scrollTop : 0;

    linkPreviewCache.clear();
    hideLinkPreview();
    clearFindMarks();
    state.raw_markdown = payload.raw_markdown;
    state.toc = payload.toc || [];
    state.frontmatter = payload.frontmatter || [];
    state.has_math = !!payload.has_math;
    state.has_mermaid = !!payload.has_mermaid;
    if (typeof payload.word_count === "number") {
      state.word_count = payload.word_count;
    }
    if (typeof payload.reading_minutes === "number") {
      state.reading_minutes = payload.reading_minutes;
    }

    const docContent = document.getElementById("doc-content");
    if (docContent) {
      docContent.innerHTML = payload.html_body || "";
    }
    renderFrontmatter();
    renderToc();
    renderDocStats();
    enhanceHeadingAnchors();
    enhanceCodeBlocks();
    markZoomableMedia();
    if (state.has_math) renderMath();
    if (state.has_mermaid) renderMermaid();
    if (sourceMode) renderSourceView();

    const findBar = document.getElementById("find-bar");
    if (findBar && !findBar.classList.contains("hidden")) {
      runFind(document.getElementById("find-input")?.value || "");
    }

    if (pane) {
      requestAnimationFrame(() => {
        pane.scrollTop = scrollTop;
      });
    }
  };

  window.__glimpsemdSystemTheme = (isDark) => {
    state.system_dark = !!isDark;
    const prev = document.documentElement.getAttribute("data-theme");
    applyConfigStyles();
    const next = document.documentElement.getAttribute("data-theme");
    if (prev !== next && state.has_mermaid) {
      renderMermaid();
    }
  };

  window.__glimpsemdFonts = (fonts) => {
    cachedFonts = fonts;
    const prefs = document.getElementById("prefs-modal");
    if (prefs && !prefs.classList.contains("hidden") && prefsTab === "reading") {
      renderPrefsModal();
    }
  };

  window.__glimpsemdAssocStatus = (isAssoc) => {
    state.is_associated = !!isAssoc;
    if (state.is_empty) {
      renderEmptyState();
    }
    const prefs = document.getElementById("prefs-modal");
    if (prefs && !prefs.classList.contains("hidden") && prefsTab === "windows") {
      renderPrefsModal();
    }
  };

  window.__glimpsemdLinkPreview = (payload) => {
    if (!payload || !payload.href) return;
    linkPreviewCache.set(payload.href, {
      kind: payload.kind || "markdown",
      label: payload.label || payload.href,
    });
    if (payload.href === hoveredHref && payload.seq === linkPreviewSeq) {
      showLinkPreview(hoveredAnchorEl, payload.kind, payload.label);
    }
  };

  window.__glimpsemdDragState = (active) => {
    const overlay = document.getElementById("drop-overlay");
    if (overlay) {
      overlay.classList.toggle("hidden", !active);
    }
  };

  window.__glimpsemdRecentFiles = (list) => {
    state.config.recent_files = Array.isArray(list) ? list : [];
    if (state.is_empty) {
      renderEmptyState();
    }
    if (activePopover && activePopover.kind === "menu_file") {
      openPopover("menu_file", activePopover.anchorId);
    }
  };

  window.__glimpsemdTabsUpdated = (tabs) => {
    if (!Array.isArray(tabs)) return;
    state.tabs = tabs;
    renderTabBar();
  };

  window.__glimpsemdClearLinkCache = () => {
    linkPreviewCache.clear();
  };

  window.__glimpsemdHistoryState = (payload) => {
    if (!payload) return;
    state.can_back = !!payload.can_back;
    state.can_forward = !!payload.can_forward;
    renderToolbar();
  };

  window.__glimpsemdHistoryJump = (payload) => {
    if (!payload) return;
    state.can_back = !!payload.can_back;
    state.can_forward = !!payload.can_forward;
    renderToolbar();
    if (sourceMode) {
      toggleSourceView(false);
    }
    const pane = document.getElementById("reader-pane");
    if (typeof payload.scroll_y === "number" && pane) {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      pane.scrollTo({ top: Math.max(0, payload.scroll_y), behavior: "smooth" });
    } else if (payload.fragment) {
      scrollToAnchor(payload.fragment, true);
    } else if (pane) {
      pane.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  window.addEventListener("beforeunload", () => {
    if (!state.is_empty && state.file_path) {
      const pane = document.getElementById("reader-pane");
      try {
        sessionStorage.setItem(
          "glimpsemd_reload_state",
          JSON.stringify({
            path: state.file_path,
            scrollTop: pane ? pane.scrollTop : 0,
            sourceMode,
          })
        );
      } catch (_) {}
    }
  });

  // Boot
  applyConfigStyles();
  renderToolbar();
  renderTabBar();
  wireShortcuts();
  wireContextMenu();

  if (state.is_empty) {
    renderEmptyState();
  } else {
    renderToc();
    renderFrontmatter();
    renderDocStats();
    initFindBar();
    enhanceHeadingAnchors();
    enhanceCodeBlocks();
    markZoomableMedia();
    wireDocumentLinks();
    wireTocScrollSpy();
    if (state.has_math) renderMath();
    if (state.has_mermaid) renderMermaid();

    let restoredReload = false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("reloaded") === "1") {
        spinReloadButton();
      }
      if (params.get("preserve") === "1") {
        const rawSaved = sessionStorage.getItem("glimpsemd_reload_state");
        sessionStorage.removeItem("glimpsemd_reload_state");
        if (rawSaved) {
          const saved = JSON.parse(rawSaved);
          if (saved && saved.path === state.file_path) {
            restoredReload = true;
            if (saved.sourceMode) {
              toggleSourceView(true);
            }
            const pane = document.getElementById("reader-pane");
            if (pane && typeof saved.scrollTop === "number") {
              requestAnimationFrame(() => {
                pane.scrollTop = saved.scrollTop;
              });
            }
          }
        }
      }
    } catch (_) {}

    if (!restoredReload) {
      if (window.location.hash) {
        const targetId = window.location.hash.slice(1);
        requestAnimationFrame(() => {
          scrollToAnchor(targetId, false);
        });
      } else {
        try {
          const scrollParam = new URLSearchParams(window.location.search).get("scroll");
          if (scrollParam !== null) {
            const y = Number(scrollParam);
            const pane = document.getElementById("reader-pane");
            if (pane && Number.isFinite(y) && y > 0) {
              requestAnimationFrame(() => {
                pane.scrollTop = y;
              });
            }
          }
        } catch (_) {}
      }
    }
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      postIpc("app_ready");
    });
  });
})();
