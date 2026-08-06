param()

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$outputDirectory = Join-Path $PSScriptRoot '..\apps\miniapp\src\assets\tabbar'
[System.IO.Directory]::CreateDirectory($outputDirectory) | Out-Null

function New-TabIcon {
  param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)][bool]$Active,
    [Parameter(Mandatory = $true)][scriptblock]$Draw
  )

  $bitmap = New-Object System.Drawing.Bitmap 81, 81, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.Clear([System.Drawing.Color]::Transparent)

  $hexColor = if ($Active) { '#1677ff' } else { '#7b8290' }
  $color = [System.Drawing.ColorTranslator]::FromHtml($hexColor)
  $pen = New-Object System.Drawing.Pen $color, 5
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $brush = New-Object System.Drawing.SolidBrush $color

  & $Draw $graphics $pen $brush

  $suffix = if ($Active) { '-active' } else { '' }
  $path = Join-Path $outputDirectory "$Name$suffix.png"
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)

  $brush.Dispose()
  $pen.Dispose()
  $graphics.Dispose()
  $bitmap.Dispose()
}

$drawMain = {
  param($graphics, $pen, $brush)
  $roof = [System.Drawing.PointF[]]@(
    [System.Drawing.PointF]::new(14, 38),
    [System.Drawing.PointF]::new(40.5, 15),
    [System.Drawing.PointF]::new(67, 38)
  )
  $graphics.DrawLines($pen, $roof)
  $graphics.DrawLine($pen, 20, 35, 20, 66)
  $graphics.DrawLine($pen, 61, 35, 61, 66)
  $graphics.DrawLine($pen, 20, 66, 61, 66)
  $graphics.DrawRectangle($pen, 34, 47, 13, 19)
}

$drawCatalog = {
  param($graphics, $pen, $brush)
  $graphics.DrawArc($pen, 24, 14, 33, 27, 190, 160)
  $graphics.DrawPath($pen, $(
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddLine(18, 28, 63, 28)
    $path.AddLine(63, 28, 68, 66)
    $path.AddLine(68, 66, 13, 66)
    $path.AddLine(13, 66, 18, 28)
    $path.CloseFigure()
    $path
  ))
  $graphics.FillEllipse($brush, 29, 38, 5, 5)
  $graphics.FillEllipse($brush, 47, 38, 5, 5)
}

$drawOrders = {
  param($graphics, $pen, $brush)
  $graphics.DrawRectangle($pen, 18, 13, 45, 55)
  $graphics.DrawLine($pen, 29, 28, 52, 28)
  $graphics.DrawLine($pen, 29, 41, 52, 41)
  $graphics.DrawLine($pen, 29, 54, 46, 54)
}

$drawProfile = {
  param($graphics, $pen, $brush)
  $graphics.DrawEllipse($pen, 29, 14, 23, 23)
  $graphics.DrawArc($pen, 18, 40, 45, 31, 185, 170)
}

foreach ($activeState in @($false, $true)) {
  New-TabIcon -Name 'home' -Active $activeState -Draw $drawMain
  New-TabIcon -Name 'catalog' -Active $activeState -Draw $drawCatalog
  New-TabIcon -Name 'orders' -Active $activeState -Draw $drawOrders
  New-TabIcon -Name 'profile' -Active $activeState -Draw $drawProfile
}

Write-Output "Generated tab bar icons in $outputDirectory"
