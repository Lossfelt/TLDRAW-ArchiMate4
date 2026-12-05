# Lager snarveien «ArchiMate i tldraw» i Start-menyen, med hurtigtast.
#   powershell -ExecutionPolicy Bypass -File scripts\windows\install-shortcut.ps1 [-Hotkey 'Ctrl+Alt+A']
param([string]$Hotkey = 'Ctrl+Alt+A')

$runner = Join-Path $PSScriptRoot 'archimate.ps1' | Resolve-Path
$programs = [Environment]::GetFolderPath('Programs')
$lnkPath = Join-Path $programs 'ArchiMate i tldraw.lnk'

$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($lnkPath)
$lnk.TargetPath = (Get-Command powershell.exe).Source
$lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runner`""
$lnk.WindowStyle = 7
$lnk.Hotkey = $Hotkey
$lnk.Description = 'Gjør lerretet du sist var i, i tldraw, til et ArchiMate-diagram'
$tldraw = Get-Process | Where-Object { $_.Path -match 'tldraw' } | Select-Object -First 1 -ExpandProperty Path
if ($tldraw) { $lnk.IconLocation = "$tldraw,0" }
$lnk.Save()
Write-Output "Laget $lnkPath (hurtigtast $Hotkey)"
