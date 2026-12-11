# Run in Windows PowerShell with a synchronized Electron checkout and depot_tools.
param(
 [Parameter(Mandatory=$true)][string]$ChromiumSrc,
 [ValidateRange(1,16)][int]$OilpanMinorMiB=8,
 [string]$OutputRoot
)
$ErrorActionPreference='Stop'
function Invoke-Checked([string]$Command,[string[]]$Arguments){
 & $Command @Arguments
 if($LASTEXITCODE -ne 0){throw "$Command failed ($LASTEXITCODE)"}
}
$here=$PSScriptRoot
$repo=(Resolve-Path (Join-Path $here '../..')).Path
$src=(Resolve-Path $ChromiumSrc).Path
$pins=Get-Content (Join-Path $here 'versions.json') -Raw | ConvertFrom-Json
if(!$OutputRoot){$OutputRoot=Join-Path $env:TEMP ('ReneBlinkLab-'+[guid]::NewGuid().ToString('N'))}
$OutputRoot=[IO.Path]::GetFullPath($OutputRoot)
if(Test-Path $OutputRoot){throw 'Use a new output directory'}
if((git -C (Join-Path $src 'electron') rev-parse HEAD) -ne $pins.electron.commit){throw 'Electron checkout is not the pinned commit'}
Invoke-Checked git @('-C',$src,'merge-base','--is-ancestor',$pins.chromium.commit,'HEAD')
Invoke-Checked git @('-C',(Join-Path $src 'v8'),'merge-base','--is-ancestor',$pins.v8.commit,'HEAD')
Invoke-Checked git @('-C',$repo,'diff','--quiet','HEAD','--')
$env:DEPOT_TOOLS_WIN_TOOLCHAIN='0'
New-Item -ItemType Directory -Path $OutputRoot | Out-Null
$patcher=Join-Path $here 'prepare_candidate.py'
$renderer=Join-Path $repo 'native/rene-electron/apply_renderer.py'
$electronSrc=Join-Path $src 'electron'
Invoke-Checked python @($renderer,$electronSrc)
Invoke-Checked python @($patcher,$src,'--oilpan-minor-mib',"$OilpanMinorMiB")
Invoke-Checked python @($patcher,$src,'--oilpan-minor-mib',"$OilpanMinorMiB",'--apply')
Invoke-Checked python @($renderer,$electronSrc,'--apply')
Push-Location $src
try{
 New-Item -ItemType Directory -Force -Path 'out/ReneBlink' | Out-Null
 @'
import("//electron/build/args/release.gn")
target_cpu="x64"
'@ | Set-Content -Encoding ascii 'out/ReneBlink/args.gn'
 Invoke-Checked gn @('gen','out/ReneBlink')
 Invoke-Checked ninja @('-C','out/ReneBlink','electron:electron_dist_zip')
}finally{Pop-Location}
$zip=Join-Path $src 'out/ReneBlink/dist.zip'
if(!(Test-Path $zip -PathType Leaf)){throw 'Native Electron distribution missing'}
$engine=Join-Path $OutputRoot 'engine'
Expand-Archive -LiteralPath $zip -DestinationPath $engine
$exe=Join-Path $engine 'electron.exe'
if(!(Test-Path $exe -PathType Leaf)){throw 'Native electron.exe missing'}
$probe=Join-Path $here 'native_probe.cjs'
if(!$env:RW_TRACE_PYTHON){$env:RW_TRACE_PYTHON=(Get-Command python -ErrorAction Stop).Source}
Invoke-Checked $env:RW_TRACE_PYTHON @('-c','import perfetto.trace_processor')
$p=Start-Process -FilePath $exe -ArgumentList @('"' + $probe + '"') -Wait -PassThru -RedirectStandardOutput (Join-Path $OutputRoot 'probe.txt') -RedirectStandardError (Join-Path $OutputRoot 'probe-error.txt')
if($p.ExitCode -ne 0 -or !(Select-String -Path (Join-Path $OutputRoot 'probe.txt') -SimpleMatch 'RENE_NATIVE_BLINK=PASS')){throw 'Native engine probe failed'}
$env:RW_VIDEO_MODE='native'
$env:RW_VIDEO_FIXTURE=Join-Path $src 'media/test/data/bear.webm'
if(!(Test-Path $env:RW_VIDEO_FIXTURE)){throw 'Pinned Chromium video fixture missing'}
$video=Start-Process -FilePath $exe -ArgumentList @('"' + (Join-Path $here 'video_probe.cjs') + '"') -Wait -PassThru -RedirectStandardOutput (Join-Path $OutputRoot 'video-proof.txt') -RedirectStandardError (Join-Path $OutputRoot 'video-error.txt')
if($video.ExitCode -ne 0 -or !(Select-String -Path (Join-Path $OutputRoot 'video-proof.txt') -SimpleMatch 'RENE_VIDEO_NATIVE=PASS')){throw 'Native video probe failed'}
$stage=Join-Path $OutputRoot 'app'
$archive=Join-Path $OutputRoot 'app.zip'
Invoke-Checked git @('-C',$repo,'archive','--format=zip',"-o",$archive,'HEAD')
Expand-Archive -LiteralPath $archive -DestinationPath $stage
$dist=Join-Path $OutputRoot 'dist'
Invoke-Checked node @((Join-Path $here 'configure_lab.cjs'),$stage,$engine,$dist)
Push-Location $stage
$oldSkip=$env:ELECTRON_SKIP_BINARY_DOWNLOAD
try{
 $env:ELECTRON_SKIP_BINARY_DOWNLOAD='1'
 Invoke-Checked npm.cmd @('install','--no-audit')
 Invoke-Checked npm.cmd @('run','branding')
 Invoke-Checked npm.cmd @('exec','--','electron-builder','--win','--x64','--dir','--publish','never')
}finally{$env:ELECTRON_SKIP_BINARY_DOWNLOAD=$oldSkip;Pop-Location}
$packaged=Join-Path $dist 'win-unpacked/Rene Web Blink Lab.exe'
if(!(Test-Path $packaged -PathType Leaf)){throw 'Packaged laboratory executable missing'}
# Verify that the native trace marker survived the packaging stage.
Invoke-Checked python @('-c','import pathlib,sys; p=pathlib.Path(sys.argv[1]); assert all(m in p.read_bytes() for m in (b"ReneStylePreDOM",b"ReneRendererFramePrepare")), "Native marker missing from packaged exe"',$packaged)
[ordered]@{
 electron=$pins.electron.version;chromium=$pins.chromium.version;v8=$pins.v8.commit
 appCommit=(git -C $repo rev-parse HEAD);oilpanMinorMiB=$OilpanMinorMiB
 nativeArchiveSha256=(Get-FileHash $zip -Algorithm SHA256).Hash
 labExeSha256=(Get-FileHash $packaged -Algorithm SHA256).Hash
 nativeProbe='PASS';nativeRendererTrace='PASS';nativeVideo='PASS';publication='disabled';fullRegression='NOT_RUN'
} | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $OutputRoot 'build-proof.json')
Write-Host "Experimental unpacked executable: $packaged"
Write-Host 'Full Windows regression and performance comparison still required.'
