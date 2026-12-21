$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $projectRoot
try {
    python -m unittest discover -s tests -v
    if ($LASTEXITCODE -ne 0) { throw 'Tests failed; build stopped.' }
    python -m PyInstaller --noconfirm --clean --onefile --windowed --name CivilQuantityCalculator --icon assets/app.ico --add-data 'assets:assets' run.py
    if ($LASTEXITCODE -ne 0) { throw 'PyInstaller build failed.' }
    $exe = Join-Path $projectRoot 'dist\CivilQuantityCalculator.exe'
    $hash = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  CivilQuantityCalculator.exe" | Set-Content -LiteralPath (Join-Path $projectRoot 'dist\SHA256SUMS.txt') -Encoding ascii
    Write-Host "Built: $exe"
}
finally {
    Pop-Location
}
