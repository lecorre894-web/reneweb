# Windows native build entry point. Run only on a dedicated local workstation.
param([Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision)
$ErrorActionPreference='Stop'
function Check([string]$cmd,[string[]]$argv){
 & $cmd @argv
 if($LASTEXITCODE -ne 0){throw "$cmd failed: $LASTEXITCODE"}
}
Write-Host '=== RENE CHROMIUM V1 / preflight ==='
foreach($cmd in @('git.exe','node.exe','npm.cmd','python.exe')){
 if(!(Get-Command $cmd -ErrorAction SilentlyContinue)){throw "Windows prerequisite missing: $cmd"}
}
$vswhere=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
if(!(Test-Path $vswhere)){throw 'Visual Studio Build Tools with Desktop development with C++ and Windows SDK required'}
$vs=(& $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath | Select-Object -Last 1)
if(!$vs){throw 'Visual Studio C++ x64 toolchain missing'}
$sdk=Join-Path ${env:ProgramFiles(x86)} 'Windows Kits/10/Include'
if(!(Test-Path $sdk)){throw 'Windows SDK missing'}
$disks=@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Where-Object {$_.FreeSpace -ge 800000000000 -and $_.FileSystem -eq 'NTFS'} | Sort-Object FreeSpace -Descending)
if(!$disks.Count){throw 'No NTFS fixed volume with 800 GB free; no changes made'}
$disk=@($disks | Where-Object {$_.DeviceID -ne $env:SystemDrive}) | Select-Object -First 1
if(!$disk){$disk=$disks[0]}
$root=Join-Path ($disk.DeviceID+'\') 'ReneChromiumV1'
if(Test-Path $root){throw "Dedicated directory exists: $root ; preserve it and inspect logs before retrying"}
Write-Host "Workspace $root ; free GB $([math]::Round($disk.FreeSpace/1e9))"
New-Item -ItemType Directory -Path $root | Out-Null
Start-Transcript -Path (Join-Path $root 'construction.log')
try{
 $env:DEPOT_TOOLS_WIN_TOOLCHAIN='0'
 $env:GIT_CONFIG_COUNT='1'
 $env:GIT_CONFIG_KEY_0='core.longpaths'
 $env:GIT_CONFIG_VALUE_0='true'
 $app=Join-Path $root 'reneweb'
 Check git.exe @('clone','--branch','experiment/rene-blink-native-v1','https://github.com/lecorre894-web/reneweb.git',$app)
 Check git.exe @('-C',$app,'checkout','--detach',$Revision)
 $venv=Join-Path $root 'diagnostic-venv'
 Check python.exe @('-m','venv',$venv)
 $env:RW_TRACE_PYTHON=Join-Path $venv 'Scripts/python.exe'
 Check $env:RW_TRACE_PYTHON @('-m','pip','install','perfetto')
 $depot=Join-Path $root 'depot_tools'
 Check git.exe @('clone','https://chromium.googlesource.com/chromium/tools/depot_tools.git',$depot)
 $env:PATH="$depot;$env:PATH"
 $pins=Get-Content (Join-Path $app 'native/rene-blink/versions.json') -Raw | ConvertFrom-Json
 $checkout=Join-Path $root 'electron'
 New-Item -ItemType Directory -Path $checkout | Out-Null
 Push-Location $checkout
 try{
  Check (Join-Path $depot 'gclient.bat') @('config','--name','src/electron','--unmanaged','https://github.com/electron/electron')
  Check (Join-Path $depot 'gclient.bat') @('sync','--with_branch_heads','--with_tags','--revision',("src/electron@"+$pins.electron.commit))
 }finally{Pop-Location}
 Check powershell.exe @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $app 'native/rene-blink/compare_windows.ps1'),'-ChromiumSrc',(Join-Path $checkout 'src'),'-OutputRoot',(Join-Path $root 'validation'))
 Write-Host "RENE_CHROMIUM_NATIVE_AB=PASS; publication remains disabled"
}finally{Stop-Transcript}
