# Packages the extension into a zip ready for the Chrome Web Store.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
$files = 'manifest.json', 'background.js', 'content.js', 'content.css', 'inject.js',
         'offscreen.html', 'offscreen.js', 'gifenc.js', 'LICENSE'
$files += Get-ChildItem icons -File | ForEach-Object { "icons/$($_.Name)" }
$out = Join-Path $PSScriptRoot "x-clip-grabber-$version.zip"

Remove-Item $out -ErrorAction SilentlyContinue
# Built by hand so entry paths use forward slashes (Compress-Archive on PowerShell 5 uses backslashes).
$zip = [IO.Compression.ZipFile]::Open($out, 'Create')
try {
  foreach ($f in $files) {
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $PSScriptRoot $f), $f) | Out-Null
  }
} finally { $zip.Dispose() }
Write-Output "Created $(Split-Path $out -Leaf)"
