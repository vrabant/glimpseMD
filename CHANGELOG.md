# Changelog

All notable changes to GlimpseMD will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Security
- Prevent DOM clobbering of `#app-state` and UI modal elements by prefixing Markdown HTML `id` attributes with `user-content-` and placing `<script id="app-state">` inside `<head>`.
- Block UNC and raw device paths (`\\server\share`, `\\?\GLOBALROOT\...`, `\\.\...`) before `std::fs::canonicalize` to prevent outbound SMB/NTLM handshakes.
- Harden Windows single-instance named pipe with `PIPE_REJECT_REMOTE_CLIENTS`, an owner-only `SECURITY_DESCRIPTOR`, and strict path validation.
- Remove `svg` from `SAFE_OPEN_EXTENSIONS` and expand `DANGEROUS_EXTENSIONS` with `svg`, `html`/`htm`/`xhtml`, `mht`/`mhtml`, `scf`, `library-ms`, `searchconnector-ms`, `settingcontent-ms`, `msix`/`appx` bundles, `diagcab`, `ps2`/`ps1xml`, `sct`/`wsc`/`ws`, `jnlp`, and `website`.
- Enforce file read caps (25 MB for Markdown files, 50 MB for `mdfile://` media).
- Neutralize `</style` breakouts and add a restrictive CSP meta tag in exported standalone HTML.
- Prevent `mdfile://` parent directory fallback from widening to a filesystem drive root outside `.git` repositories.

### Changed
- Refactored `src/main.rs` into focused `app_state`, `server`, and `ipc` modules and consolidated shared Windows/path utilities in `src/util.rs`.
- Adopted standalone Biome (zero Node.js) for frontend JS/CSS linting and formatting, added `.githooks`, CI checks, Dependabot, and release build-provenance attestation.

## [0.1.0] - 2026-12-15

### Added
- Initial GlimpseMD release: pure Rust + WebView2 offline Windows Markdown viewer with GFM, syntax highlighting (`syntect` + `two-face`), offline KaTeX math, Mermaid diagrams, GitHub Alerts, 12 built-in themes + custom CSS support, tabbed browsing, Outline/TOC, View Source, Find in Page, Link Hover Preview, Lightbox, Standalone HTML export, Print/PDF options, and per-user Windows file association.
