# Kjøres av snarveien «ArchiMate i tldraw». Viser en melding bare når noe går galt,
# ellers er paletten som dukker opp i lerretet bekreftelsen.
$script = Join-Path $PSScriptRoot '..\archimate.mjs'
$out = & node $script 2>&1 | Out-String
if ($LASTEXITCODE -ne 0) {
	Add-Type -AssemblyName PresentationFramework
	[System.Windows.MessageBox]::Show($out.Trim(), 'ArchiMate i tldraw', 'OK', 'Warning') | Out-Null
}
