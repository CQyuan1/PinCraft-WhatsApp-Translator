$ErrorActionPreference='Stop'
$p=$PSScriptRoot
if (!(Test-Path -LiteralPath "$p\service.pid")) { Write-Host 'No service started by this installation.'; exit 0 }
$id=[int](Get-Content -LiteralPath "$p\service.pid" -Raw)
$proc=Get-CimInstance Win32_Process -Filter "ProcessId=$id"
if ($proc -and $proc.CommandLine -and $proc.CommandLine.Contains("$p\server.py") -and $proc.Name -eq 'python.exe') {
  Stop-Process -Id $id
  Write-Host 'Stopped this installation only.'
} else { Write-Host 'No matching service process; nothing stopped.' }
