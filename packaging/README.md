# Packaging & Release Checklist

Nothing in this repository is published automatically. When you are ready to release publicly:

1. **Tag and Publish Release**
   - Bump `version` in `Cargo.toml` and update `CHANGELOG.md`, then push to GitHub (`https://github.com/vrabant/glimpseMD`) with a matching `v*` tag such as `v0.1.0`:
     ```powershell
     git tag v0.1.0
     git push origin main --tags
     ```
   - `.github/workflows/release.yml` verifies the tag matches `Cargo.toml`, builds Windows (`glimpsemd-windows-x64.exe`, `glimpsemd-windows-arm64.exe`) and Linux (`glimpsemd-linux-{x64,arm64}.tar.gz`, `.deb`, `.rpm`) artifacts (plus `.sha256` checksums) with build-provenance attestations, and publishes the GitHub Release automatically on tag pushes (manual `workflow_dispatch` runs create a draft release).

2. **Submit Winget Manifest**
   - Copy the uppercase hashes from `glimpsemd-windows-x64.exe.sha256` and `glimpsemd-windows-arm64.exe.sha256` into `InstallerSha256` in `packaging/winget/GlimpseMD.GlimpseMD.installer.yaml`.
   - Validate locally on Windows:
     ```powershell
     winget validate --manifest packaging\winget
     ```
   - Submit a PR to `microsoft/winget-pkgs` under `manifests/g/GlimpseMD/GlimpseMD/0.1.0/` (or use `wingetcreate submit`).
