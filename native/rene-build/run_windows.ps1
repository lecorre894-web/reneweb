param([string]$Root='G:\ReneChromiumV1',[ValidateSet('sync','all')][string]$Phase='all')
$ErrorActionPreference='Stop'
$Root=(Resolve-Path $Root).Path
# Exclude this shell; do not terminate any existing jobs.
$busy=@(Get-CimInstance Win32_Process | Where-Object {
 $_.ProcessId -ne $PID -and $_.Name -match '^(git|git-remote-https|python|python3|ninja|autoninja|siso|gn|powershell|cmd|clang-cl|lld-link)\.exe$' -and
 $_.CommandLine -and $_.CommandLine.IndexOf($Root,[StringComparison]::OrdinalIgnoreCase) -ge 0
})
if($busy.Count){$busy | Select-Object ProcessId,Name,CommandLine | Format-Table -Wrap;throw 'Existing process detected; no overlapping work'}
$node=Join-Path $env:LOCALAPPDATA 'ReneChromium-tools/node-v22.24.0-win-x64'
$depot=Join-Path $Root 'depot_tools'
$python=Join-Path $Root 'diagnostic-venv/Scripts/python.exe'
foreach($f in @("$node/node.exe","$depot/gclient.bat",$python)){if(!(Test-Path -LiteralPath $f -PathType Leaf)){throw "Missing: $f"}}
$env:PATH="$depot;$node;$env:PATH"
$env:RW_TRACE_PYTHON=$python
$env:DEPOT_TOOLS_WIN_TOOLCHAIN='0'
$env:PYTHONUTF8='1'
$env:PYTHONIOENCODING='utf-8:backslashreplace'
$env:GIT_TERMINAL_PROMPT='0'
$env:GIT_CONFIG_COUNT='1'
$env:GIT_CONFIG_KEY_0='core.longpaths'
$env:GIT_CONFIG_VALUE_0='true'
# Preserve the known local Unicode repair if it was previously installed.
if(Select-String -LiteralPath "$depot/gclient_utils.py" -SimpleMatch 'command_output.read().decode("utf-8", errors="replace")' -Quiet){$env:DEPOT_TOOLS_UPDATE='0'}
Start-Transcript -Path (Join-Path $Root 'rene-demand.log') -Append
try {
 & $python -u (Join-Path $PSScriptRoot 'on_demand.py') --root $Root --phase $Phase
 if($LASTEXITCODE -ne 0){throw "Demand build stopped: $LASTEXITCODE"}
}finally{Stop-Transcript}
