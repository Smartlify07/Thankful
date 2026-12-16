# Regenerates the Thankful "Paper Arcade" app icons into public/.
# Uses Windows PowerShell 5.1 System.Drawing only (no extra packages).
# Usage: powershell -ExecutionPolicy Bypass -File scripts/generate-icons.ps1

param(
  [string]$OutDir = (Join-Path $PSScriptRoot '..\public')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function Get-HexColor([string]$hex) {
  return [System.Drawing.ColorTranslator]::FromHtml($hex)
}

$script:Palette = @{
  cobalt = Get-HexColor '#2F55E8'
  butter = Get-HexColor '#FFD34E'
  ink    = Get-HexColor '#17141C'
  coral  = Get-HexColor '#FF5A4A'
  mint   = Get-HexColor '#74E0B5'
  sky    = Get-HexColor '#62C8FF'
  paper  = Get-HexColor '#FFFDF6'
}

function New-RoundedRectPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = [single]($r * 2)
  $path.AddArc($x, $y, $d, $d, [single]180, [single]90)
  $path.AddArc([single]($x + $w - $d), $y, $d, $d, [single]270, [single]90)
  $path.AddArc([single]($x + $w - $d), [single]($y + $h - $d), $d, $d, [single]0, [single]90)
  $path.AddArc($x, [single]($y + $h - $d), $d, $d, [single]90, [single]90)
  $path.CloseFigure()
  return $path
}

function New-RotatedPoint([single]$cx, [single]$cy, [single]$size, [single]$deg, [single]$u, [single]$v) {
  $scale = [single]($size / 8.5)
  $rad = $deg * [Math]::PI / 180.0
  $cos = [single][Math]::Cos($rad)
  $sin = [single][Math]::Sin($rad)
  $dx = [single](($u - 5.0) * $scale)
  $dy = [single](($v - 4.65) * $scale)
  return New-PointF ([single]($cx + $dx * $cos - $dy * $sin)) ([single]($cy + $dx * $sin + $dy * $cos))
}

function New-HeartPath([single]$cx, [single]$cy, [single]$size, [single]$rotationDeg) {
  # Affine-transform each control point of the unit heart (0..10) by hand so
  # the result does not depend on GDI+ Matrix ordering quirks.
  function P([single]$u, [single]$v) { return New-RotatedPoint $cx $cy $size $rotationDeg $u $v }
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.StartFigure()
  $path.AddBezier((P 5.0 2.0), (P 4.4 1.0), (P 3.4 0.4), (P 2.4 0.4))
  $path.AddBezier((P 2.4 0.4), (P 1.1 0.4), (P 0.2 1.4), (P 0.2 2.7))
  $path.AddBezier((P 0.2 2.7), (P 0.2 4.6), (P 2.4 6.6), (P 5.0 8.9))
  $path.AddBezier((P 5.0 8.9), (P 7.6 6.6), (P 9.8 4.6), (P 9.8 2.7))
  $path.AddBezier((P 9.8 2.7), (P 9.8 1.4), (P 8.9 0.4), (P 7.6 0.4))
  $path.AddBezier((P 7.6 0.4), (P 6.6 0.4), (P 5.6 1.0), (P 5.0 2.0))
  $path.CloseFigure()
  return $path
}

function New-PointF([single]$x, [single]$y) {
  return New-Object System.Drawing.PointF($x, $y)
}

function Get-TPoints([single]$tx, [single]$ty, [single]$tile, [single]$dx, [single]$dy) {
  $map = @(
    @(0.215, 0.22), @(0.785, 0.22), @(0.785, 0.37), @(0.57, 0.37),
    @(0.57, 0.80), @(0.43, 0.80), @(0.43, 0.37), @(0.215, 0.37)
  )
  return [System.Drawing.PointF[]]($map | ForEach-Object {
    New-PointF ([single]($tx + $dx + $_[0] * $tile)) ([single]($ty + $dy + $_[1] * $tile))
  })
}

function Add-Dot($g, [single]$cx, [single]$cy, [single]$r, $fill, [single]$shadowX, [single]$shadowY, [single]$strokeW) {
  $p = $script:Palette
  $inkBrush = New-Object System.Drawing.SolidBrush($p.ink)
  $brush = New-Object System.Drawing.SolidBrush($fill)
  $pen = New-Object System.Drawing.Pen($p.ink, $strokeW)
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.FillEllipse($inkBrush, [single]($cx + $shadowX - $r), [single]($cy + $shadowY - $r), [single]($r * 2), [single]($r * 2))
  $g.FillEllipse($brush, [single]($cx - $r), [single]($cy - $r), [single]($r * 2), [single]($r * 2))
  $g.DrawEllipse($pen, [single]($cx - $r), [single]($cy - $r), [single]($r * 2), [single]($r * 2))
  $inkBrush.Dispose(); $brush.Dispose(); $pen.Dispose()
}

function New-Icon([int]$Size, [string]$Path, [single]$TileScale, [single]$TileLeft, [single]$TileTop) {
  $p = $script:Palette
  $s = [single]$Size
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  # Cobalt cutting-mat background with a faint dotted grid.
  $g.Clear($p.cobalt)
  $dotBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(34, $p.paper))
  $grid = [single]($s / 8)
  $dotR = [single][Math]::Max(1.0, 0.011 * $s)
  for ($gx = $grid / 2; $gx -lt $s; $gx += $grid) {
    for ($gy = $grid / 2; $gy -lt $s; $gy += $grid) {
      $g.FillEllipse($dotBrush, [single]($gx - $dotR), [single]($gy - $dotR), [single]($dotR * 2), [single]($dotR * 2))
    }
  }
  $dotBrush.Dispose()

  $tile = [single]($TileScale * $s)
  $tx = [single]($TileLeft * $s)
  $ty = [single]($TileTop * $s)
  $sdx = [single](0.034 * $s)
  $sdy = [single](0.040 * $s)
  $tileOutline = [single][Math]::Max(2.0, 0.022 * $s)
  $shapeOutline = [single][Math]::Max(2.0, 0.023 * $s)
  $smallOutline = [single][Math]::Max(1.5, 0.016 * $s)

  $inkBrush = New-Object System.Drawing.SolidBrush($p.ink)
  $butterBrush = New-Object System.Drawing.SolidBrush($p.butter)
  $cobaltBrush = New-Object System.Drawing.SolidBrush($p.cobalt)
  $inkPen = New-Object System.Drawing.Pen($p.ink, $tileOutline)
  $inkPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $shapePen = New-Object System.Drawing.Pen($p.ink, $shapeOutline)
  $shapePen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $smallPen = New-Object System.Drawing.Pen($p.ink, $smallOutline)
  $smallPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

  # Butter tile with hard ink shadow and outline.
  $shadow = New-RoundedRectPath ([single]($tx + $sdx)) ([single]($ty + $sdy)) $tile $tile ([single](0.215 * $tile))
  $g.FillPath($inkBrush, $shadow)
  $shadow.Dispose()

  $rounded = New-RoundedRectPath $tx $ty $tile $tile ([single](0.215 * $tile))
  $g.FillPath($butterBrush, $rounded)
  $g.DrawPath($inkPen, $rounded)
  $rounded.Dispose()

  # Bold display T with hard shadow.
  $tShadow = Get-TPoints $tx $ty $tile ([single]($sdx * 0.85)) ([single]($sdy * 0.85))
  $g.FillPolygon($inkBrush, $tShadow)
  $g.DrawPolygon($shapePen, $tShadow)
  $tPoints = Get-TPoints $tx $ty $tile 0 0
  $g.FillPolygon($cobaltBrush, $tPoints)
  $g.DrawPolygon($shapePen, $tPoints)

  # Sticker dots.
  Add-Dot $g ([single]($tx + 0.17 * $tile)) ([single]($ty + 0.60 * $tile)) ([single](0.052 * $tile)) $p.sky ([single]($sdx * 0.45)) ([single]($sdy * 0.45)) $smallOutline
  Add-Dot $g ([single]($tx + 0.255 * $tile)) ([single]($ty + 0.795 * $tile)) ([single](0.042 * $tile)) $p.mint ([single]($sdx * 0.4)) ([single]($sdy * 0.4)) $smallOutline

  # Coral heart sticker seals the corner.
  $heartCx = [single]($tx + 0.735 * $tile)
  $heartCy = [single]($ty + 0.70 * $tile)
  $heartSize = [single](0.27 * $tile)
  $coralBrush = New-Object System.Drawing.SolidBrush($p.coral)
  $heartShadow = New-HeartPath ([single]($heartCx + $sdx * 0.75)) ([single]($heartCy + $sdy * 0.75)) $heartSize 12
  $g.FillPath($inkBrush, $heartShadow)
  $g.DrawPath($smallPen, $heartShadow)
  $heartShadow.Dispose()
  $heart = New-HeartPath $heartCx $heartCy $heartSize 12
  $g.FillPath($coralBrush, $heart)
  $g.DrawPath($smallPen, $heart)
  $heart.Dispose()

  $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)

  $coralBrush.Dispose(); $smallPen.Dispose(); $shapePen.Dispose(); $inkPen.Dispose()
  $cobaltBrush.Dispose(); $butterBrush.Dispose(); $inkBrush.Dispose()
  $g.Dispose(); $bmp.Dispose()
}

if (-not (Test-Path -LiteralPath $OutDir)) {
  New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
}
$OutDir = (Resolve-Path -LiteralPath $OutDir).Path

# Standard "any" + apple touch icons share the shifted-tile composition.
New-Icon 192 (Join-Path $OutDir 'pwa-192x192.png') 0.78 0.095 0.078
New-Icon 512 (Join-Path $OutDir 'pwa-512x512.png') 0.78 0.095 0.078
New-Icon 180 (Join-Path $OutDir 'apple-touch-icon.png') 0.78 0.095 0.078
# Maskable: full-bleed cobalt, artwork well inside the central 80% safe zone.
New-Icon 512 (Join-Path $OutDir 'pwa-maskable-512x512.png') 0.67 0.145 0.128

Write-Host "Generated icons in $OutDir"
Get-ChildItem -LiteralPath $OutDir -Filter '*.png' | ForEach-Object {
  Write-Host ("  {0} ({1} bytes)" -f $_.Name, $_.Length)
}
