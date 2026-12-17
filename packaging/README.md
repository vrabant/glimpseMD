# Packaging & Release Checklist

Nothing in this repository is published automatically. When you are ready to release publicly:

1. **Tag and Publish Release**
   - Bump `version` in `Cargo.toml` and update `CHANGELOG.md`, then push to GitHub (`https://github.com/vrabant/glimpseMD`) with a matching `v*` tag such as `v0.1.0`:
     ```powershell
     git tag v0.1.0
     git push origin main --tags
     ```
   - `.github/workflows/release.yml` verifies the tag matches `Cargo.toml`, builds Windows (`glimpsemd-windows-x64.exe`, `glimpsemd-windows-arm64.exe`) and Linux (`glimpsemd-linux-{x64,arm64}.tar.gz`, `.deb`, `.rpm`) artifacts (plus `.sha256` checksums) with build-provenance attestations, and publishes the GitHub Release automatically on tag pushes (manual `workflow_dispatch` runs create a draft release).

2. **Winget Publishing (`GlimpseMD.GlimpseMD`)**
   - **Automated (future releases):** Once `GlimpseMD.GlimpseMD` is published in `microsoft/winget-pkgs` and `WINGET_TOKEN` (a Classic GitHub PAT with **only `public_repo`** scope) is added as a repository secret on `vrabant/glimpseMD`, pushing any stable `v*` tag triggers the `publish-winget` job in `.github/workflows/release.yml` to open the `microsoft/winget-pkgs` update PR automatically via `vedantmgoyal9/winget-releaser` (`komac`).
   - **Local manifest validation (if updating `packaging/winget/` manually):**
     ```powershell
     winget validate --manifest packaging\winget
     ```
