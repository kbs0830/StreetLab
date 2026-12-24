# 登錄開機自動啟動的工作排程「StreetLab-Web」。要用「系統管理員」視窗執行一次：
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File deploy\windows\install-task.ps1
#
# 先跑過 node deploy/windows/publish.mjs。程式本身用一般權限執行，不是管理員。
# 移除：Unregister-ScheduledTask -TaskName StreetLab-Web
#
# 注意：這支腳本要存成 UTF-8 with BOM。
$ErrorActionPreference = 'Stop'
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) { throw '請用系統管理員視窗執行' }

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if (-not (Test-Path (Join-Path $repo '.release\current.txt'))) {
    throw '還沒有發佈過版本，先執行 node deploy/windows/publish.mjs'
}
$script = Join-Path $PSScriptRoot 'run-street.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $repo `
    -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`""
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew `
    -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'StreetLab-Web' -Force -Action $action -Settings $settings `
    -Trigger (New-ScheduledTaskTrigger -AtStartup) `
    -Principal (New-ScheduledTaskPrincipal -UserId $user -LogonType S4U -RunLevel Limited) | Out-Null
Start-ScheduledTask -TaskName 'StreetLab-Web'
Start-Sleep 5
$status = try { (Invoke-WebRequest 'http://127.0.0.1:3400/street' -UseBasicParsing).StatusCode } catch { $_.Exception.Message }
Write-Host "StreetLab-Web：$((Get-ScheduledTask 'StreetLab-Web').State)，本機首頁：$status"
