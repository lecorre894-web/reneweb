# Run only AFTER the old bootstrap terminal has stopped.
param(
 [Parameter(Mandatory=$true)][ValidateSet('Sync','Build')][string]$Phase,
 [string]$Root='G:\ReneChromiumV1'
)
$ErrorActionPreference='Stop'
function Check([string]$cmd,[string[]]$argv){
 & $cmd @argv
 if($LASTEXITCODE -ne 0){throw "$cmd failed: $LASTEXITCODE"}
}
$Root=(Resolve-Path $Root).Path
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$src=Join-Path $Root 'electron/src'
$checkout=Join-Path $Root 'electron'
$depot=Join-Path $Root 'depot_tools'
$node=Join-Path $env:LOCALAPPDATA 'ReneChromium-tools/node-v22.24.0-win-x64'
foreach($f in @("$node/node.exe","$depot/gclient.bat","$checkout/.gclient","$Root/diagnostic-venv/Scripts/python.exe")){
 if(!(Test-Path -LiteralPath $f -PathType Leaf)){throw "Existing prerequisite missing: $f"}
}
# Refuse overlapping work in the dedicated tree. Does not kill any process.
$busy=@(Get-CimInstance Win32_Process | Where-Object {
 $_.ProcessId -ne $PID -and $_.Name -match '^(git|git-remote-https|python|python3|ninja|autoninja|siso|gn|powershell|cmd|clang-cl|lld-link)\.exe$' -and
 $_.CommandLine -and $_.CommandLine.IndexOf($Root,[StringComparison]::OrdinalIgnoreCase) -ge 0
})
if($busy.Count){throw 'Existing build/sync process detected; close it normally before resuming'}
$lock=[IO.File]::Open((Join-Path $Root 'rene-resume.lock'),[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
try{
 $env:PATH="$depot;$node;$env:PATH"
 $env:RW_TRACE_PYTHON=Join-Path $Root 'diagnostic-venv/Scripts/python.exe'
 $env:DEPOT_TOOLS_WIN_TOOLCHAIN='0'
 $env:GIT_CONFIG_COUNT='1'
 $env:GIT_CONFIG_KEY_0='core.longpaths'
 $env:GIT_CONFIG_VALUE_0='true'
 $pins=Get-Content (Join-Path $PSScriptRoot 'versions.json') -Raw | ConvertFrom-Json
 Check git.exe @('-C',$repo,'diff','--quiet','HEAD','--')
 if($Phase -eq 'Sync'){
   Push-Location $checkout
   try{
     Check (Join-Path $depot 'gclient.bat') @('sync','--no-history','--jobs','4','--revision',("src/electron@"+$pins.electron.commit))
   }finally{Pop-Location}
   if((git.exe -C (Join-Path $src 'electron') rev-parse HEAD) -ne $pins.electron.commit){throw 'Wrong Electron revision'}
   Write-Host 'SOURCES=OK; no automatic build'
   return
 }
 if((git.exe -C (Join-Path $src 'electron') rev-parse HEAD) -ne $pins.electron.commit){throw 'Wrong Electron revision; sync first'}
 Check git.exe @('-C',$src,'merge-base','--is-ancestor',$pins.chromium.commit,'HEAD')
 Check git.exe @('-C',(Join-Path $src 'v8'),'merge-base','--is-ancestor',$pins.v8.commit,'HEAD')
 Check python.exe @((Join-Path $PSScriptRoot 'prepare_candidate.py'),$src,'--oilpan-minor-mib','8')
 $output=Join-Path $Root ('candidate-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[guid]::NewGuid().ToString('N').Substring(0,8))
 Check powershell.exe @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $PSScriptRoot 'build_windows.ps1'),'-ChromiumSrc',$src,'-OutputRoot',$output)
 $exe=Join-Path $output 'engine/electron.exe'
 $probe=Start-Process -FilePath $exe -ArgumentList @('"' +(Join-Path $PSScriptRoot 'graphics_probe.cjs') + '"') -PassThru -RedirectStandardOutput (Join-Path $output 'graphics.out') -RedirectStandardError (Join-Path $output 'graphics.err')
 if(!$probe.WaitForExit(120000)){Stop-Process -Id $probe.Id;throw 'Graphics probe timeout'}
 if($probe.ExitCode -ne 0){throw 'Graphics probe failed'}
 Write-Host "CANDIDATE_LOCAL=$output"
 Write-Host 'Native probes passed; comparative tests, app regressions, live media and security audit still required. No publication.'
}finally{$lock.Dispose()}
