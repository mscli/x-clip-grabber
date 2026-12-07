# Generates icons/icon16.png, icon32.png, icon48.png and icon128.png.
# Usage: powershell -File scripts/gen-icons.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$icons = Join-Path $root 'icons'
New-Item -ItemType Directory -Force $icons | Out-Null

foreach ($size in 16, 32, 48, 128) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)
    $s = $size / 128.0

    # Circle background, teal to green.
    $rect = New-Object System.Drawing.RectangleF ([single](4 * $s)), ([single](4 * $s)), ([single](120 * $s)), ([single](120 * $s))
    $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect,
        ([System.Drawing.Color]::FromArgb(255, 0, 150, 136)),
        ([System.Drawing.Color]::FromArgb(255, 67, 160, 71)), 45.0
    $g.FillEllipse($bg, $rect)

    # Film frame with a downward chevron.
    $white = [System.Drawing.Color]::White
    $pen = New-Object System.Drawing.Pen $white, ([single]([Math]::Max(1.5, 7 * $s)))
    $pen.LineJoin = 'Round'; $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
    $g.DrawRectangle($pen, [single](36 * $s), [single](34 * $s), [single](56 * $s), [single](42 * $s))
    $pts = @(
        (New-Object System.Drawing.PointF ([single](46 * $s)), ([single](84 * $s))),
        (New-Object System.Drawing.PointF ([single](64 * $s)), ([single](100 * $s))),
        (New-Object System.Drawing.PointF ([single](82 * $s)), ([single](84 * $s)))
    )
    $g.DrawLines($pen, $pts)

    $g.Dispose()
    $bmp.Save((Join-Path $icons "icon$size.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}
Write-Output "Icons written to $icons"
