# Windows: run in a dedicated, fully synchronized checkout with Electron patches applied.
param([Parameter(Mandatory=$true)][string]$ChromiumSrc,[Parameter(Mandatory=$true)][string]$OutputRoot)
$ErrorActionPreference='Stop'
$here=$PSScriptRoot
$repo=(Resolve-Path (Join-Path $here '../..')).Path
$src=(Resolve-Path $ChromiumSrc).Path
$out=[IO.Path]::GetFullPath($OutputRoot)
if(Test-Path $out){throw 'Choose a new output directory'}
$pins=Get-Content (Join-Path $here 'versions.json') -Raw | ConvertFrom-Json
function Check([string]$cmd,[string[]]$argv){& $cmd @argv;if($LASTEXITCODE -ne 0){throw "$cmd failed: $LASTEXITCODE"}}
if((git -C (Join-Path $src 'electron') rev-parse HEAD) -ne $pins.electron.commit){throw 'Wrong Electron revision'}
Check git @('-C',$src,'merge-base','--is-ancestor',$pins.chromium.commit,'HEAD')
Check git @('-C',(Join-Path $src 'v8'),'merge-base','--is-ancestor',$pins.v8.commit,'HEAD')
# Validate the unmodified reference and exact patch anchors before compiling.
Check git @('-C',$src,'diff','--quiet','HEAD','--','third_party/blink/renderer/core/html/parser/html_document_parser.cc')
Check git @('-C',(Join-Path $src 'v8'),'diff','--quiet','HEAD','--','src/heap/cppgc-js/cpp-heap.cc')
Check git @('-C',$src,'diff','--quiet','HEAD','--','media/renderers/video_renderer_impl.cc')
Check python @((Join-Path $here 'apply_native.py'),$src,'--oilpan-minor-mib','8')
Check python @((Join-Path $here 'apply_video.py'),$src)
New-Item -ItemType Directory -Path $out | Out-Null
$env:DEPOT_TOOLS_WIN_TOOLCHAIN='0'
Push-Location $src
try{
 New-Item -ItemType Directory -Force -Path 'out/ReneBlink' | Out-Null
 @'
import("//electron/build/args/release.gn")
target_cpu="x64"
'@ | Set-Content -Encoding ascii 'out/ReneBlink/args.gn'
 Check gn @('gen','out/ReneBlink')
 Check ninja @('-C','out/ReneBlink','electron:electron_dist_zip')
}finally{Pop-Location}
$ref=Join-Path $out 'reference'
Expand-Archive -LiteralPath (Join-Path $src 'out/ReneBlink/dist.zip') -DestinationPath $ref
# Build candidate in same GN configuration, reusing compiled objects.
$lab=Join-Path $out 'candidate'
Check powershell.exe @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $here 'build_windows.ps1'),'-ChromiumSrc',$src,'-OilpanMinorMiB','8','-OutputRoot',$lab)
$bench=Join-Path $here 'benchmark.cjs'
$engines=@{reference=(Join-Path $ref 'electron.exe');native=(Join-Path $lab 'engine/electron.exe')}
function Run-Electron([string]$engine,[string]$script,[string]$log){
 $p=Start-Process -FilePath $engine -ArgumentList @('"' + $script + '"') -WorkingDirectory (Split-Path -Parent $script) -PassThru -RedirectStandardOutput ($log+'.out') -RedirectStandardError ($log+'.err')
 if(!$p.WaitForExit(240000)){Stop-Process -Id $p.Id -Force;throw "Test timeout: $script"}
 if($p.ExitCode -ne 0){throw "Test failed: $script ($($p.ExitCode))"}
}
for($i=0;$i -lt 4;$i++){
 $order=if($i%2 -eq 0){@('reference','native')}else{@('native','reference')}
 foreach($mode in $order){
  $env:RW_BENCH_MODE=$mode
  $env:RW_BENCH_OUTPUT=Join-Path $out "$mode-$i.json"
  Run-Electron $engines[$mode] $bench (Join-Path $out "$mode-$i")
 }
}
Remove-Item Env:RW_BENCH_MODE,Env:RW_BENCH_OUTPUT -ErrorAction SilentlyContinue
Check python @((Join-Path $here 'compare_bench.py'),$out)
# Run both engines against existing application fixtures, not a mock of the engine.
$stage=Join-Path $lab 'app'
foreach($mode in @('reference','native')){
 Run-Electron $engines[$mode] (Join-Path $here 'graphics_probe.cjs') (Join-Path $out "$mode-graphics")
 foreach($test in @('test-media-fullscreen-electron.cjs','test-reserve-electron.cjs','test-user-agent-electron.cjs','test-progress-electron.cjs','test-remote-preview-electron.cjs','test-biper-electron.cjs','test-contact-electron.cjs')){
  Run-Electron $engines[$mode] (Join-Path $stage $test) (Join-Path $out "$mode-$test")
 }
}
Write-Host 'Comparative local tests passed. Live media and publication approval still required.'
