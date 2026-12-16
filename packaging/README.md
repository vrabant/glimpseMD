# Packaging & Release Checklist

Nothing in this repository is published automatically. When you are ready to release publicly:

1. **Tag and Build Draft Release**
   - Push to GitHub (`https://github.com/vrabant/glimpseMD`) and push a tag such as `v0.1.0`:
     ```powershell
     git tag v0.1.0
     git push origin main --tags
     ```
   - `.github/workflows/release.yml` builds `glimpsemd-windows-x64.exe` and `glimpsemd-windows-arm64.exe` (plus `.sha256` files) with build-provenance attestations and uploads them to a **draft** GitHub Release for review before publishing.

2. **Submit Winget Manifest**
   - Copy the uppercase hashes from `glimpsemd-windows-x64.exe.sha256` and `glimpsemd-windows-arm64.exe.sha256` into `InstallerSha256` in `packaging/winget/GlimpseMD.GlimpseMD.installer.yaml`.
   - Validate locally on Windows:
     ```powershell
     winget validate --manifest packaging\winget
     ```
   - Submit a PR to `microsoft/winget-pkgs` under `manifests/g/GlimpseMD/GlimpseMD/0.1.0/` (or use `wingetcreate submit`).
