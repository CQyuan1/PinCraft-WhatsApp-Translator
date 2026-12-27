$ErrorActionPreference = 'Stop'
$p = $PSScriptRoot
$python = "$p\.venv\Scripts\python.exe"
$tokenFile = "$p\local-token.txt"
if (!(Test-Path -LiteralPath $python) -or !(Test-Path -LiteralPath $tokenFile)) { throw 'Run Install.ps1 first.' }
$token = (Get-Content -LiteralPath $tokenFile -Raw).Trim()
$headers = @{'X-PinCraft-Token'=$token}
function Healthy {
  try { $r = Invoke-RestMethod -Uri 'http://127.0.0.1:18765/health' -Headers $headers -Method Post -Body '{}' -ContentType 'application/json' -TimeoutSec 3; return ($r.revision -eq '0.2.4') } catch { return $false }
}
if (Healthy) { Write-Host 'Local service already running.'; exit 0 }
if (Get-NetTCPConnection -LocalPort 18765 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 18765 is occupied. Stop the other translator service first; no process was stopped.' }
$proc = Start-Process -FilePath $python -ArgumentList @('"' + "$p\server.py" + '"') -WorkingDirectory $p -WindowStyle Hidden -PassThru
Set-Content -LiteralPath "$p\service.pid" -Value $proc.Id
for ($i=0; $i -lt 30; $i++) {
  if (Healthy) { Write-Host 'Local service ready. You can close this window.'; exit 0 }
  if ($proc.HasExited) { throw 'Local service exited; run server.py to see errors.' }
  Start-Sleep -Seconds 1
}
throw 'Service did not respond yet. Check installation; do not launch another instance.'
