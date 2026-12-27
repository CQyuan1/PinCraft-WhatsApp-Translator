$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$p = $PSScriptRoot
$env:UV_PYTHON_INSTALL_DIR = "$p\python"
$env:UV_CACHE_DIR = "$p\cache"
$env:UV_DATA_DIR = "$p\uv-data"
$env:UV_PYTHON_INSTALL_REGISTRY = 'false'
$env:TEMP = "$p\temp"; $env:TMP = $env:TEMP
New-Item -ItemType Directory -Path $env:TEMP,"$p\tools" -Force | Out-Null
$uv = "$p\tools\uv.exe"
if (!(Test-Path -LiteralPath $uv)) {
  curl.exe -fL --retry 2 --connect-timeout 25 'https://github.com/astral-sh/uv/releases/latest/download/uv-x86_64-pc-windows-msvc.zip' -o "$p\uv.zip"
  if ($LASTEXITCODE -ne 0) { throw 'uv download failed' }
  Expand-Archive -LiteralPath "$p\uv.zip" -DestinationPath "$p\tools" -Force
}
$python = "$p\.venv\Scripts\python.exe"
if (!(Test-Path -LiteralPath $python)) {
  & $uv python install 3.11 --no-bin
  if ($LASTEXITCODE -ne 0) { throw 'Python setup failed' }
  & $uv venv "$p\.venv" --python 3.11
  if ($LASTEXITCODE -ne 0) { throw 'Virtual environment failed' }
}
& $uv pip install --python $python -r "$p\requirements.txt"
if ($LASTEXITCODE -ne 0) { throw 'Dependency setup failed' }
& $python "$p\setup_local.py"
if ($LASTEXITCODE -ne 0) { throw 'Local configuration failed' }
& $python "$p\download_models.py"
if ($LASTEXITCODE -ne 0) { throw 'Language download failed; run Install.ps1 again.' }
Write-Host 'Installation complete. Run Start.ps1, then load the extension folder in Edge/Chrome developer mode.'
