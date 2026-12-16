# Changelog

All notable changes to GlimpseMD will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Native **Linux support** (`x86_64` and `aarch64`): WebKitGTK 4.1 (`build_gtk`), `mdapp://localhost` / `mdfile://localhost` custom protocol origins, Fontconfig (`fc-list`) font enumeration, owner-only (`0600`) Unix domain socket single-instance IPC, `xdg-open` / `FileManager1` integration, XDG `.desktop` + `xdg-mime` registration, GNOME dark-mode detection, `curl`-based HTTPS update checking, and Linux CI/release workflows (`.tar.gz`, `.deb`, and `.rpm` packages).
- Drag-resizable sidebar (`toc_width`, `180`–`520` px, persisted in `config.toml`, keyboard-resizable via `role="separator"`).
- **Workspace Files** sidebar tab (`Ctrl+Shift+E`, `sidebar_tab` persisted) showing a filterable, collapsible Markdown file tree scoped safely to the enclosing `.git` root or document folder.
- Keyboard-first **Command Palette** (`Ctrl+K`) for searching headings (`#`), workspace/recent files (`Ctrl+Enter` opens in new tab), color themes (`@`), and commands (`>`).
- Independent **Outline / TOC Font Size** setting (`toc_font_size`, `10`–`20` px, default `13` px) under **Preferences → Reading & Fonts**, with proportional sidebar width scaling.
- Screen-reader and keyboard accessibility enhancements: skip-to-content link, `<main>` landmarks (including standalone HTML export), nested ARIA TOC lists with `aria-current="location"`, ARIA menus/tabs with arrow-key navigation, modal focus trapping with `inert` background handling and focus restoration, `aria-live="polite"` status announcements, labeled preference controls, visible `:focus-visible` indicators, and `prefers-reduced-motion` support.

### Fixed
- Restored monospace code font (`var(--code-font)`) on the Allowed File Extensions textarea in **Preferences → Security**.
- Prevented duplicate click listener accumulation in the About modal and preserved focus across toolbar, tab-bar, and Preferences re-renders.

### Security
- Prevent DOM clobbering of `#app-state` and UI modal elements by prefixing Markdown HTML `id` attributes with `user-content-` and placing `<script id="app-state">` inside `<head>`.
- Block UNC and raw device paths (`\\server\share`, `\\?\GLOBALROOT\...`, `\\.\...`) before `std::fs::canonicalize` to prevent outbound SMB/NTLM handshakes.
- Harden Windows single-instance named pipe with `PIPE_REJECT_REMOTE_CLIENTS`, an owner-only `SECURITY_DESCRIPTOR`, and strict path validation.
- Remove `svg` from `SAFE_OPEN_EXTENSIONS` and expand `DANGEROUS_EXTENSIONS` with `svg`, `html`/`htm`/`xhtml`, `mht`/`mhtml`, `scf`, `library-ms`, `searchconnector-ms`, `settingcontent-ms`, `msix`/`appx` bundles, `diagcab`, `ps2`/`ps1xml`, `sct`/`wsc`/`ws`, `jnlp`, and `website`.
- Enforce file read caps (25 MB for Markdown files, 50 MB for `mdfile://` media).
- Neutralize `</style` breakouts and add a restrictive CSP meta tag in exported standalone HTML.
- Prevent `mdfile://` parent directory fallback from widening to a filesystem drive root outside `.git` repositories.

### Changed
- Adjusted secondary/accent colors across 6 built-in themes (`Catppuccin`, `Dracula`, `Nord`, `One Dark`, `Solarized`, `Tokyo Night`) so all 12 built-in themes meet WCAG 2.1 AA (`>= 4.5:1`) contrast in both Light and Dark modes, enforced by `test_all_builtin_themes_integrity`.
- Renamed built-in `Paper (Sepia)` theme display name to `Paper` (`themes/paper.css`) to avoid confusion with `Sepia`.
- Refactored `src/main.rs` into focused `app_state`, `server`, and `ipc` modules and consolidated shared Windows/path utilities in `src/util.rs`.
- Adopted standalone Biome (zero Node.js) for frontend JS/CSS linting and formatting, added `.githooks`, CI checks, Dependabot, and release build-provenance attestation.

## [0.1.0] - 2026-12-15

### Added
- Initial GlimpseMD release: pure Rust + WebView2 offline Windows Markdown viewer with GFM, syntax highlighting (`syntect` + `two-face`), offline KaTeX math, Mermaid diagrams, GitHub Alerts, 12 built-in themes + custom CSS support, tabbed browsing, Outline/TOC, View Source, Find in Page, Link Hover Preview, Lightbox, Standalone HTML export, Print/PDF options, and per-user Windows file association.
