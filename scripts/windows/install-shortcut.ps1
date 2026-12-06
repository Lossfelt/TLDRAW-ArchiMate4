# Oppsett per maskin (npm run setup):
# - kopierer scripts og src til %LOCALAPPDATA%\TLDRAW-ArchiMate4, så repoet kan flyttes eller slettes
# - lager snarveien «ArchiMate i tldraw» i Start-menyen, med hurtigtast
# Skillen archimate4-tldraw ligger i llm-config og installeres derfra.
# Kjør på nytt etter en ny versjon av biblioteket.
#   powershell -ExecutionPolicy Bypass -File scripts\windows\install-shortcut.ps1 [-Hotkey 'Ctrl+Alt+A']
param([string]$Hotkey = 'Ctrl+Alt+A')
$ErrorActionPreference = 'Stop'

$repo = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$dest = Join-Path $env:LOCALAPPDATA 'TLDRAW-ArchiMate4'
if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
New-Item -ItemType Directory -Force $dest | Out-Null
foreach ($rel in 'scripts', 'src') {
	Copy-Item (Join-Path $repo $rel) (Join-Path $dest $rel) -Recurse
}
# Gjør scripts/*.mjs og src/**/*.js til ES-moduler også utenfor repoet.
Set-Content (Join-Path $dest 'package.json') '{ "type": "module" }' -Encoding ascii
Write-Output "Kopierte biblioteket til $dest"

$runner = Join-Path $dest 'scripts\windows\archimate.ps1'
$lnkPath = Join-Path ([Environment]::GetFolderPath('Programs')) 'ArchiMate i tldraw.lnk'
$lnk = (New-Object -ComObject WScript.Shell).CreateShortcut($lnkPath)
$lnk.TargetPath = (Get-Command powershell.exe).Source
$lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runner`""
$lnk.WindowStyle = 7
$lnk.Hotkey = $Hotkey
$lnk.Description = 'Gjør lerretet du sist var i, i tldraw, til et ArchiMate-diagram'
$tldraw = Get-Process | Where-Object { $_.Path -match 'tldraw' } | Select-Object -First 1 -ExpandProperty Path
if ($tldraw) { $lnk.IconLocation = "$tldraw,0" }
$lnk.Save()
Write-Output "Laget $lnkPath (hurtigtast $Hotkey)"

