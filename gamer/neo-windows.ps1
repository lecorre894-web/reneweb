param([string]$Out)
$ErrorActionPreference='Stop'
New-Item -ItemType Directory -Force $Out | Out-Null
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class RGWin {
[StructLayout(LayoutKind.Sequential)] public struct RECT {public int L,T,R,B;}
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int x);
[DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h,IntPtr dc,uint flags);
}
'@
$p=$null
for($i=0;$i -lt 40;$i++){
  $p=Get-Process -Name '*gngeo*' -ErrorAction SilentlyContinue | Where-Object {$_.MainWindowHandle -ne 0} | Select-Object -First 1
  if($p){break}
  Start-Sleep -Seconds 1
}
if(!$p){throw 'GnGeo window not found'}
$h=$p.MainWindowHandle
[void][RGWin]::ShowWindow($h,9)
[void][RGWin]::SetForegroundWindow($h)
Start-Sleep -Seconds 3
$r=New-Object RGWin+RECT
if(![RGWin]::GetWindowRect($h,[ref]$r)){throw 'Window bounds unavailable'}
$w=$r.R-$r.L;$height=$r.B-$r.T
if($w -lt 100 -or $height -lt 100){throw 'Invalid window size'}
$b=New-Object Drawing.Bitmap($w,$height)
$g=[Drawing.Graphics]::FromImage($b)
$dc=$g.GetHdc()
try{$printed=[RGWin]::PrintWindow($h,$dc,2)}finally{$g.ReleaseHdc($dc)}
if(!$printed){$g.CopyFromScreen($r.L,$r.T,0,0,$b.Size)}
$g.Dispose()
$colors=New-Object 'System.Collections.Generic.HashSet[int]'
for($y=15;$y -lt ($height-15);$y+=3){for($x=15;$x -lt ($w-15);$x+=3){[void]$colors.Add($b.GetPixel($x,$y).ToArgb())}}
$b.Save((Join-Path $Out 'neo-windows.png'),[Drawing.Imaging.ImageFormat]::Png)
$b.Dispose()
Write-Output "RG_NEO_WINDOWS_CAPTURE title=$($p.MainWindowTitle) width=$w height=$height colors=$($colors.Count) printWindow=$printed"
if($colors.Count -lt 8){throw 'No meaningful graphics; inspect screenshot'}
