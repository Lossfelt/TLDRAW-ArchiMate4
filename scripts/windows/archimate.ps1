# Kjøres av snarveien «ArchiMate i tldraw». Viser en melding bare når noe går galt,
# ellers er paletten som dukker opp i lerretet bekreftelsen.
function Show-Problem($text) {
	Add-Type -AssemblyName PresentationFramework
	[System.Windows.MessageBox]::Show($text, 'ArchiMate i tldraw', 'OK', 'Warning') | Out-Null
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
	Show-Problem 'Fant ikke Node.js. Installer Node 22 eller nyere.'
	exit 1
}
$out = & node (Join-Path $PSScriptRoot '..\archimate.mjs') 2>&1 | Out-String
if ($LASTEXITCODE -ne 0) { Show-Problem $out.Trim() }
