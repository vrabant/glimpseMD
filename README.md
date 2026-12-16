# GlimpseMD

**A fast, single-binary Windows Markdown viewer written in Rust.**

Open `.md`, `.markdown`, `.mdown`, and `.mkd` files directly from Windows File Explorer with full offline CommonMark/GFM fidelity, syntax highlighting, LaTeX math, Mermaid diagrams, View Source, and clean print-to-PDF output—in a single **~7 MB** portable executable with zero Electron or Node.js runtime overhead.

## Screenshots

| Light Mode | Dark Mode |
| --- | --- |
| ![GlimpseMD Light](docs/screenshots/light.png) | ![GlimpseMD Dark](docs/screenshots/dark.png) |

## Highlights

- **Single Portable Executable (~7 MB):** Pure Rust backend (`tao`, `wry`, `comrak`, `syntect` + `two-face`, `ammonia`, `notify`, DirectWrite) using Windows' built-in Microsoft Edge WebView2 runtime. Supports Windows x64 and ARM64.
- **100% Offline & Zero Telemetry:** KaTeX (`0.16.21`, including WOFF2 fonts) and Mermaid (`11.12.0`) are embedded in the binary and injected lazily only when a document uses math or diagrams. No background network calls.
- **Full Modern Markdown Fidelity:**
  - CommonMark + GFM tables, read-only task lists, strikethrough, autolinks, footnotes, superscript/subscript, description lists, heading anchors, and YAML frontmatter (collapsible metadata strip).
  - Extended syntax highlighting via `syntect` + `two-face` (`OneHalfLight` / `OneHalfDark`) with instant theme recoloring and hover Copy buttons.
  - GitHub Alerts (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) with inline SVG icons.
  - Benign raw HTML (`<details>`, `<table>`, `<picture>`, `<kbd>`, `<sub>`, `<sup>`, inline `<svg>`) preserved; smart punctuation off by default.
- **Reader-First UX:**
  - True-black Dark mode, crisp Light mode, Windows `System` theme syncing (titlebar via `DWMWA_USE_IMMERSIVE_DARK_MODE`, Windows 11 Mica backdrop, CSS, syntax palette, Mermaid, and WebView2 `PreferredColorScheme`), plus 12 built-in themes (`Default`, `Catppuccin`, `Dracula`, `GitHub`, `Gruvbox`, `High Contrast`, `Nord`, `One Dark`, `Paper`, `Sepia`, `Solarized`, `Tokyo Night`) or custom `.css` files in `%APPDATA%\GlimpseMD\themes\`.
  - Optional **Tabbed View** (single-instance Named Pipe forwarding when **Open files in tabs** is enabled, toggleable back to separate windows, plus `--new-window`).
  - **Always-on-Top** window pin (`Ctrl+Shift+P`).
  - Drag-resizable **Sidebar** (persisted width `180`–`520` px) with **Outline / TOC** (`h1`–`h4`, independent `10`–`20` px font size, active-section scroll-spy, clickable `#` anchor links) and filterable **Workspace Files** tree (`Ctrl+Shift+E`, scoped to `.git` root or current folder).
  - Keyboard-first **Command Palette** (`Ctrl+K`) to jump to document headings (`#`), open workspace/recent files, switch color themes (`@`), or run commands (`>`).
  - Screen-reader and keyboard accessibility support (skip-to-content link, ARIA roles/menus/tabs/live announcements, modal focus trapping, visible `:focus-visible` indicators, and `prefers-reduced-motion` support).
  - Line-numbered **View Source** (`Ctrl+U`) with word-wrap toggle, Copy Raw Markdown, and scroll-position sync.
  - Floating **Find in Page** (`Ctrl+F`) across Rendered and Source views.
  - Browser-style **Link Hover Preview** pill (with missing-target detection), click-to-zoom/pan **Lightbox** for images and Mermaid diagrams, **Ctrl+Click** / middle-click to open links in a new tab (or new window when tabs are disabled), and **Shift+Click** to open in a new window.
  - Live **auto-reload** on disk changes (including atomic editor temp-file renames) plus `Ctrl+R` / `F5` manual reload.
  - **Export Standalone HTML…** (self-contained `.html` with inlined active theme & syntax styles) and **Print / Save as PDF** via Edge Print Preview with Force Light (ink-friendly) mode, independent print font scale, `@page` margin presets, code-line wrapping, and frontmatter toggle.
  - Lightweight **About** dialog with an opt-in **Check for Updates…** button (zero background/startup network requests).
- **No-UAC Windows Integration:** Per-user `HKCU\Software\Classes` registration for `.md`, `.markdown`, `.mdown`, and `.mkd`, plus `--register` / `--unregister` CLI flags.

---

## Security Model

Opening untrusted READMEs and downloaded `.md` files should be safe by default:

1. **HTML Sanitization:** Raw HTML is filtered in Rust via `ammonia`, stripping `<script>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, `<form>`, all `on*=` event handlers, and `javascript:` / `vbscript:` / `data:` URLs, while prefixing untrusted HTML `id` attributes with `user-content-` to prevent DOM clobbering.
2. **Strict CSP with Per-Render Nonce:** Every document render generates a fresh 128-bit cryptographic nonce (`default-src 'none'; script-src 'nonce-<nonce>'; connect-src 'none'; frame-src 'none'; object-src 'none'`).
3. **Confined Local Media (`mdfile://`):** Only allowlisted image/media extensions (`png`, `jpg`, `jpeg`, `gif`, `webp`, `svg`, `bmp`, `ico`, `avif`, `tiff`) are served with `X-Content-Type-Options: nosniff`. Requests are confined to the `.git` repository root (or up to 2 non-root parent directories outside a repo).
4. **UNC & Device Path Blocking:** UNC network shares (`\\server\share\...`, `//server/share/...`) and raw device paths (`\\?\GLOBALROOT\...`, `\\.\...`) are blocked before filesystem canonicalization across embedded images, `<picture>` `srcset`, links, and file launches to prevent unintended SMB/NTLM leakage.
5. **Safe Non-Markdown Links & Hard Blocklist:** By default, allowlisted document/media/archive extensions open in their default Windows handler, while anything outside the allowlist—and all dangerous executable, script, shortcut, or macro formats (always blocked, non-overridable)—reveals safely in File Explorer (`explorer /select,...`) rather than launching. You can customize the allowlist or disable direct opening entirely under **Preferences → Security**.
6. **Strict Offline Mode (Optional):** Enable **Strict Offline Mode** in **Preferences → Security** to strip `https:` from the CSP `img-src` directive so remote images and tracking pixels cannot make network requests.
7. **External Link Confirmation (Optional):** Enable **Confirm before opening external links** in **Preferences → Security** to prompt with the exact destination URL before opening `http://`, `https://`, or `mailto:` links.

---

## Installation & Usage

### Portable Binary
1. Download `glimpsemd-windows-x64.exe` (or `glimpsemd-windows-arm64.exe` for Windows ARM64) from [GitHub Releases](https://github.com/vrabant/glimpseMD/releases) (rename to `glimpsemd.exe` if desired).
2. Run it directly, drop any `.md` file onto the window, or launch from a terminal:
   ```powershell
   glimpsemd.exe path\to\README.md
   ```
3. To register `.md` / `.markdown` / `.mdown` / `.mkd` per-user (no admin required), either toggle **Default Markdown Viewer** under **File → Preferences… → Windows** (or on the start screen), or run:
   ```powershell
   glimpsemd.exe --register
   glimpsemd.exe --unregister
   ```

### Winget (once published)
```powershell
winget install GlimpseMD.GlimpseMD
```

### Data Locations
- Settings & recent files: `%APPDATA%\GlimpseMD\config.toml` (updated atomically across concurrent windows)
- Custom themes & CSS overrides: `%APPDATA%\GlimpseMD\themes\*.css` and `%APPDATA%\GlimpseMD\custom.css`
- Edge WebView2 profile cache: `%LOCALAPPDATA%\GlimpseMD\WebView2`

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+O` | Open file dialog |
| `Ctrl+,` | Open Preferences dialog |
| `Ctrl+T` / `Ctrl+W` | New tab / close active tab |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Switch between open tabs |
| `Ctrl+U` | Toggle View Source |
| `Ctrl+F` | Find in page |
| `Ctrl+K` | Open Command Palette (headings, workspace/recent files, themes, commands) |
| `Ctrl+Shift+O` | Toggle Outline / TOC sidebar |
| `Ctrl+Shift+E` | Toggle Workspace Files sidebar |
| `Ctrl+Shift+T` | Cycle Theme (`System` / `Light` / `Dark`) |
| `Ctrl+Shift+P` | Toggle Always on Top |
| `Ctrl+B` / `F11` | Toggle toolbar / Fullscreen |
| `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | Zoom in / out / reset (`50%`–`300%`) |
| `Ctrl+Wheel` | Zoom in / out |
| `Alt+Left` / `Alt+Right` | Navigate Back / Forward |
| `Ctrl+Click` / Middle-click | Open link in a new tab (or new window if tabs disabled) |
| `Shift+Click` | Open link in a new window |
| `Ctrl+R` / `F5` | Reload file from disk |
| `Ctrl+P` | Print / Save as PDF |
| `Esc` | Close Command Palette, Preferences/About dialog, lightbox, menu, popover, or find bar |

---

## Building from Source

**Requirements:** Windows 10/11 (`x86_64-pc-windows-msvc`), Rust toolchain, Visual Studio 2022 C++ Build Tools (including `rc.exe` from the Windows SDK), and Microsoft Edge WebView2 Runtime (preinstalled on Windows 10/11).

```powershell
# Optional: refresh vendored KaTeX & Mermaid assets or regenerate assets/icon.ico
powershell -ExecutionPolicy Bypass -File scripts\fetch-vendor.ps1
powershell -ExecutionPolicy Bypass -File scripts\generate-icon.ps1

# Run tests and build release executable
cargo test
cargo build --release
```

The release binary is output to `target\release\glimpsemd.exe`.

---

## License

MIT License — see [LICENSE](LICENSE) and [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
