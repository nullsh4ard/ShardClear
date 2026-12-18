# Build Windows native installers (NSIS .exe + MSI) for ShardClear
$ErrorActionPreference = "Stop"

Write-Host "Building frontend..." -ForegroundColor Cyan
npm.cmd run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Building ShardClear Windows installer..." -ForegroundColor Cyan
npx.cmd tauri build --bundles nsis,msi
if ($LASTEXITCODE -ne 0) {
    Write-Host "Full nsis+msi failed (WiX may not be installed), falling back to NSIS .exe..." -ForegroundColor Yellow
    npx.cmd tauri build --bundles nsis
    exit $LASTEXITCODE
}

Write-Host "Done! Artifacts in src-tauri\target\release\bundle\" -ForegroundColor Green
