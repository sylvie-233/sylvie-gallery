# 生成应用图标 / 启动图 / 单色图标：圆角渐变方块（#ff2d55 → #ff7a52）+ 白色「希」字。
# 用法：powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/generate-assets.ps1
Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets'
New-Item -ItemType Directory -Force -Path $assets | Out-Null

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = 2 * $r
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)
  return @($bmp, $g)
}

function Get-GlyphFont([float]$size) {
  $family = 'Microsoft YaHei'
  try {
    $installed = (New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }
    if ($installed -notcontains 'Microsoft YaHei') {
      foreach ($candidate in @('Microsoft YaHei UI', 'SimHei', 'SimSun', 'Noto Sans SC')) {
        if ($installed -contains $candidate) { $family = $candidate; break }
      }
    }
  } catch { }
  return New-Object System.Drawing.Font($family, $size, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
}

function Draw-Mark($g, [float]$cx, [float]$cy, [float]$size, [bool]$mono = $false) {
  $r = [float]($size * 0.28)
  $x = $cx - $size / 2
  $y = $cy - $size / 2
  $path = New-RoundedPath $x $y $size $size $r

  if ($mono) {
    $solid = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.FillPath($solid, $path)
    $solid.Dispose()
  } else {
    # 柔光：多层半透明玫红圆角底，模拟品牌红柔光
    for ($i = 3; $i -ge 1; $i--) {
      $pad = $size * 0.035 * $i
      $glowPath = New-RoundedPath ($x - $pad) ($y - $pad) ($size + $pad * 2) ($size + $pad * 2) ($r + $pad)
      $glow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(14, 255, 45, 85))
      $g.FillPath($glow, $glowPath)
      $glow.Dispose()
      $glowPath.Dispose()
    }

    $p1 = New-Object System.Drawing.PointF($x, $y)
    $p2 = New-Object System.Drawing.PointF(($x + $size), ($y + $size))
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      $p1, $p2,
      [System.Drawing.Color]::FromArgb(255, 255, 45, 85),
      [System.Drawing.Color]::FromArgb(255, 255, 122, 82)
    )
    $g.FillPath($brush, $path)
    $brush.Dispose()
  }

  $fontSize = [float]($size * 0.54)
  $font = Get-GlyphFont $fontSize
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $sf.FormatFlags = [System.Drawing.StringFormatFlags]::NoClip
  $rect = New-Object System.Drawing.RectangleF($x, ($y - $size * 0.02), $size, $size)

  if ($mono) {
    # 单色图标：白色方块中镂空「希」字（透明），Android 会按 alpha 着色。
    $g.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
    $clearBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Transparent)
    $g.DrawString('希', $font, $clearBrush, $rect, $sf)
    $clearBrush.Dispose()
    $g.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
  } else {
    $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 0, 0, 0))
    $g.DrawString('希', $font, $shadowBrush, (New-Object System.Drawing.RectangleF(($x + $size * 0.015), ($y - $size * 0.005), $size, $size)), $sf)
    $shadowBrush.Dispose()
    $g.DrawString('希', $font, [System.Drawing.Brushes]::White, $rect, $sf)
  }

  $font.Dispose()
  $sf.Dispose()
  $path.Dispose()
}

function Save-Icon([string]$name, [int]$size, [float]$markRatio, [bool]$darkBackground, [bool]$mono = $false) {
  $canvas = New-Canvas $size $size
  $bmp = $canvas[0]
  $g = $canvas[1]
  if ($darkBackground) {
    $g.Clear([System.Drawing.Color]::FromArgb(255, 11, 11, 14))
    # 顶部玫红微光（平滑过渡到整张画布底部，避免出现横向色带）
    $glow = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      (New-Object System.Drawing.PointF(0, 0)),
      (New-Object System.Drawing.PointF(0, $size)),
      [System.Drawing.Color]::FromArgb(34, 255, 45, 85),
      [System.Drawing.Color]::FromArgb(0, 255, 45, 85)
    )
    $g.FillRectangle($glow, 0, 0, $size, $size)
    $glow.Dispose()
  }
  Draw-Mark $g ($size / 2) ($size / 2) ($size * $markRatio) $mono
  $out = Join-Path $assets $name
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  Write-Host "generated $out"
}

# 应用图标（1024）：深色底 + 居中品牌方块
Save-Icon 'icon.png' 1024 0.58 $true $false
# Android 自适应图标前景（透明底，位于安全区内）
Save-Icon 'android-icon-foreground.png' 1024 0.52 $false $false
# Android 单色图标（透明底，白色图形）
Save-Icon 'android-icon-monochrome.png' 1024 0.52 $false $true
# 启动图（透明底，居中品牌方块，配合深色背景）
Save-Icon 'splash-icon.png' 512 0.72 $false $false
# Web favicon（备用）
Save-Icon 'favicon.png' 128 0.72 $false $false

Write-Host 'All assets generated.'
