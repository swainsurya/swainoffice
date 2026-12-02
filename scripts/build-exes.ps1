$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$distDir = Join-Path $root 'dist'
$outDir = Join-Path $root 'exefiles'
$nativeDir = Join-Path $PSScriptRoot 'native'
$wv2Pkg = Join-Path $PSScriptRoot 'webview2\pkg'
$wv2CoreDll = Join-Path $wv2Pkg 'lib\net462\Microsoft.Web.WebView2.Core.dll'
$wv2WinFormsDll = Join-Path $wv2Pkg 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'
$wv2LoaderDll = Join-Path $wv2Pkg 'runtimes\win-x64\native\WebView2Loader.dll'
$zipPath = Join-Path $env:TEMP 'swainoffice-dist.zip'
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$compressionDll = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\System.IO.Compression.FileSystem.dll'
$hostCs = Join-Path $nativeDir 'SwainNativeHost.cs'
$installerCs = Join-Path $nativeDir 'SwainInstaller.cs'

if (-not (Test-Path $distDir)) {
  throw "dist directory not found. Run 'npm run build' first."
}
if (-not (Test-Path $csc)) {
  throw "C# compiler not found at $csc"
}
if (-not (Test-Path $wv2CoreDll) -or -not (Test-Path $wv2WinFormsDll) -or -not (Test-Path $wv2LoaderDll)) {
  throw "WebView2 SDK DLLs not found under $wv2Pkg"
}

$distExeDir = Join-Path $distDir 'exefiles'
if (Test-Path $distExeDir) {
  Remove-Item $distExeDir -Recurse -Force
}

New-Item -ItemType Directory -Path $outDir -Force | Out-Null
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path (Join-Path $distDir '*') -DestinationPath $zipPath -CompressionLevel Optimal

$targets = @(
  @{ Name = 'swainOffice-Word.exe'; Define = 'APP_WORD' },
  @{ Name = 'swainOffice-Excel.exe'; Define = 'APP_EXCEL' },
  @{ Name = 'swainOffice-PowerPoint.exe'; Define = 'APP_PPT' }
)

foreach ($t in $targets) {
  $outExe = Join-Path $outDir $t.Name
  Write-Host "Building native WebView2 app $outExe ..."
  & $csc `
    /nologo `
    /platform:x64 `
    /target:winexe `
    /optimize+ `
    "/define:$($t.Define)" `
    "/out:$outExe" `
    "/resource:$zipPath,swainOffice.dist.zip" `
    "/resource:$wv2CoreDll,swainOffice.WebView2.Core.dll" `
    "/resource:$wv2WinFormsDll,swainOffice.WebView2.WinForms.dll" `
    "/resource:$wv2LoaderDll,swainOffice.WebView2Loader.dll" `
    "/r:$compressionDll" `
    "/r:$wv2CoreDll" `
    "/r:$wv2WinFormsDll" `
    /r:System.dll `
    /r:System.Drawing.dll `
    /r:System.Windows.Forms.dll `
    $hostCs
  if ($LASTEXITCODE -ne 0) {
    throw "Failed to compile $($t.Name)"
  }
}

if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$setupExe = Join-Path $outDir 'swainOffice-Setup.exe'
$wordExe = Join-Path $outDir 'swainOffice-Word.exe'
$excelExe = Join-Path $outDir 'swainOffice-Excel.exe'
$pptExe = Join-Path $outDir 'swainOffice-PowerPoint.exe'

Write-Host "Building Windows Setup Installer $setupExe ..."
& $csc `
  /nologo `
  /platform:x64 `
  /target:winexe `
  /optimize+ `
  "/out:$setupExe" `
  "/resource:$wordExe,swainOffice.Word.exe" `
  "/resource:$excelExe,swainOffice.Excel.exe" `
  "/resource:$pptExe,swainOffice.PowerPoint.exe" `
  /r:System.dll `
  /r:System.Drawing.dll `
  /r:System.Windows.Forms.dll `
  $installerCs
if ($LASTEXITCODE -ne 0) {
  throw "Failed to compile swainOffice-Setup.exe"
}

New-Item -ItemType Directory -Path $distExeDir -Force | Out-Null
Copy-Item -Path (Join-Path $outDir '*.exe') -Destination $distExeDir -Force

Write-Host "Built native Windows apps & Setup Installer in $outDir"
Get-ChildItem $outDir -Filter '*.exe' | Select-Object Name, Length
