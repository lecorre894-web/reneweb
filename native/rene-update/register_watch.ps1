# Optional: register a user-level daily metadata check; no build or installation.
param(
 [string]$Root='G:\ReneChromiumV1',
 [switch]$Remove,
 [ValidatePattern('^\d{2}:\d{2}$')][string]$At='10:00'
)
$ErrorActionPreference='Stop'
$Name='Rene Update Engine V1 - Veille'
if($Remove){
 if(Get-ScheduledTask -TaskName $Name -ErrorAction SilentlyContinue){Unregister-ScheduledTask -TaskName $Name -Confirm:$false}
 return
}
$Root=(Resolve-Path $Root).Path
$Script=(Resolve-Path (Join-Path $PSScriptRoot 'update_engine.py')).Path
$Python=Join-Path $Root 'diagnostic-venv/Scripts/python.exe'
if(!(Test-Path -LiteralPath $Python -PathType Leaf)){throw 'Python Windows absent'}
$Time=[datetime]::ParseExact($At,'HH:mm',[Globalization.CultureInfo]::InvariantCulture)
$Action=New-ScheduledTaskAction -Execute $Python -Argument ('-u "'+$Script+'" check --root "'+$Root+'"') -WorkingDirectory $Root
$Trigger=New-ScheduledTaskTrigger -Daily -At $Time
$Settings=New-ScheduledTaskSettingsSet -RunOnlyIfNetworkAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
$User=[Security.Principal.WindowsIdentity]::GetCurrent().Name
$Principal=New-ScheduledTaskPrincipal -UserId $User -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $Name -Action $Action -Trigger $Trigger -Settings $Settings -Principal $Principal -Force | Out-Null
Write-Host "VEILLE QUOTIDIENNE=$At; DETECTION SEULEMENT; INSTALLATION=NON"
