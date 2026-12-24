# StreetLab 常駐執行（由工作排程器在開機時啟動；也可以手動執行）
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File deploy\windows\run-street.ps1
#
# - 只綁本機 127.0.0.1:3400，對外只經 SignalForge 的 Tunnel（/street 規則）。
# - 執行 .release\current.txt 指定的版本；內容一改就換版，不需要管理員權限。
# - 程式結束（當掉）就等 5 秒重開；log 在 .release\logs\。
#
# 注意：這支腳本要存成 UTF-8 with BOM（Windows PowerShell 5.1 才不會把中文當 Big5 讀）。
param([int]$Port = 3400)
$ErrorActionPreference = 'Stop'

$Releases = Join-Path (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path '.release'
$Pointer = Join-Path $Releases 'current.txt'
$LogDir = Join-Path $Releases 'logs'
New-Item -ItemType Directory -Force $LogDir | Out-Null

function Write-RunLog([string]$Text) {
    $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Text
    try { Add-Content (Join-Path $LogDir 'run.log') $line -Encoding UTF8 } catch { }
}
# 只回傳可以執行的版本；寫錯或寫到一半都當成沒有，不會停掉正在跑的版本
function Get-Current {
    try { $name = (Get-Content $Pointer -Raw -ErrorAction Stop).Trim() } catch { return '' }
    if ($name -match '^\d{14}-[0-9a-f]+$' -and (Test-Path (Join-Path $Releases "$name\server.js"))) { return $name }
    return ''
}
# 這支腳本被強制結束時 node 會留著佔住埠，下次啟動先收掉。PID 會被別的程式重用，所以連啟動時間一起比對
$PidFile = Join-Path $LogDir 'server.pid'
function Stop-Leftover {
    try { $id, $ticks = (Get-Content $PidFile -Raw -ErrorAction Stop).Trim() -split ' ' } catch { return }
    $old = Get-Process -Id $id -ErrorAction SilentlyContinue
    if ($old -and $old.ProcessName -eq 'node' -and "$($old.StartTime.Ticks)" -eq $ticks) {
        Write-RunLog "收掉上次留下的程式（PID $id）"
        $old.Kill()
        $old.WaitForExit()
    }
}

trap {
    Write-RunLog ('腳本錯誤，結束：{0}' -f $_.Exception.Message)
    exit 1
}

$env:NODE_ENV = 'production'
$env:HOSTNAME = '127.0.0.1'
$env:PORT = "$Port"
$Node = (Get-Command node -ErrorAction Stop).Source
$proc = $null
Stop-Leftover

try {
    while ($true) {
        $name = Get-Current
        if (-not $name) {
            Write-RunLog 'current.txt 沒有可以執行的版本，30 秒後再試'
            Start-Sleep 30
            continue
        }
        $dir = Join-Path $Releases $name
        # 只留這次和上次的輸出，不會無限長大
        foreach ($f in 'out', 'err') {
            $log = Join-Path $LogDir "server.$f.log"
            if (Test-Path $log) { Move-Item $log "$log.prev" -Force }
        }
        $proc = Start-Process $Node 'server.js' -WorkingDirectory $dir -WindowStyle Hidden -PassThru `
            -RedirectStandardOutput (Join-Path $LogDir 'server.out.log') `
            -RedirectStandardError (Join-Path $LogDir 'server.err.log')
        $null = $proc.Handle  # 先取得 handle，結束後才讀得到 ExitCode
        Set-Content $PidFile "$($proc.Id) $($proc.StartTime.Ticks)"
        Write-RunLog "啟動 $name（PID $($proc.Id)，埠 $Port）"

        while (-not $proc.WaitForExit(2000)) {
            $next = Get-Current
            if ($next -and $next -ne $name) {
                Write-RunLog "換版：$name -> $next"
                $proc.Kill()
                $proc.WaitForExit()
            }
        }
        if ((Get-Current) -eq $name) {
            Write-RunLog "程式結束（代碼 $($proc.ExitCode)），5 秒後重開"
            Start-Sleep 5
        }
    }
} finally {
    if ($proc -and -not $proc.HasExited) { $proc.Kill() }
}
