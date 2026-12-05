# Lager snarveien «ArchiMate i tldraw» i Start-menyen, med hurtigtast. Det snarveien trenger,
# kopieres til %LOCALAPPDATA%\TLDRAW-ArchiMate4, så repoet kan flyttes eller slettes etterpå.
# Kjør på nytt etter en ny versjon av biblioteket (npm run shortcut).
#   powershell -ExecutionPolicy Bypass -File scripts\windows\install-shortcut.ps1 [-Hotkey 'Ctrl+Alt+A']
param([string]$Hotkey = 'Ctrl+Alt+A')
$ErrorActionPreference = 'Stop'

$repo = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$dest = Join-Path $env:LOCALAPPDATA 'TLDRAW-ArchiMate4'
if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
foreach ($rel in 'scripts\archimate.mjs', 'scripts\lib\tldrawServer.mjs', 'scripts\windows\archimate.ps1', 'src\board') {
	$target = Join-Path $dest $rel
	New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
	Copy-Item (Join-Path $repo $rel) $target -Recurse
}
# Gjør scripts/*.mjs til ES-moduler også utenfor repoet.
Set-Content (Join-Path $dest 'package.json') '{ "type": "module" }' -Encoding ascii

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
Write-Output "Kopierte biblioteket til $dest"
Write-Output "Laget $lnkPath (hurtigtast $Hotkey)"
