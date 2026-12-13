# Local OS-only monitor for the running stable browser, no URLs, no remote access.
param([string]$Root='G:\ReneChromiumV1',[int]$Seconds=30)
$ErrorActionPreference='Stop'
if($Seconds -lt 15){throw 'Minimum sampling interval: 15s'}
$dir=Join-Path $Root 'AutoRepair\observations'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$log=Join-Path $dir ('usage-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.jsonl')
$previous=@{};$last=Get-Date
$cores=[Environment]::ProcessorCount
Write-Host "AUTOREPAIR OBSERVATION ACTIVE | Ctrl+C pour arreter"
Write-Host "Journal local : $log"
while($true){
 $now=Get-Date
 $elapsed=($now-$last).TotalSeconds
 $p=@(Get-Process -Name 'Rene Web Turbo Plus','Rene Web','René Web' -ErrorAction SilentlyContinue)
 $next=@{};$delta=0.0;$matched=0
 foreach($x in $p){
   try{
    $key=('{0}:{1}' -f $x.Id,$x.StartTime.Ticks)
    $next[$key]=[double]$x.CPU
    if($previous.ContainsKey($key)){$delta+=[Math]::Max(0,$next[$key]-$previous[$key]);$matched++}
   }catch{}
 }
 $cpu=$null
 if($elapsed -gt 1 -and $matched -gt 0){$cpu=[Math]::Round(100*$delta/($elapsed*$cores),2)}
 $private=[Math]::Round((($p | Measure-Object PrivateMemorySize64 -Sum).Sum/1MB),1)
 $ram=[Math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024,1)
 $row=[ordered]@{time=$now.ToString('o');processCount=$p.Count;cpuMachinePercent=$cpu;privateMiB=$private;systemFreeMiB=$ram;scope='OS only; no page content, no URL'}
 $row | ConvertTo-Json -Compress | Add-Content -LiteralPath $log -Encoding utf8
 Write-Host ("{0} | Processus {1} | CPU {2}% | Memoire privee {3} Mio | RAM libre {4} Mio" -f $now.ToString('HH:mm:ss'),$p.Count,$cpu,$private,$ram)
 if((Get-Item -LiteralPath $log).Length -ge 2097152){$log=Join-Path $dir ('usage-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.jsonl')}
 $previous=$next;$last=$now
 Start-Sleep -Seconds $Seconds
}
