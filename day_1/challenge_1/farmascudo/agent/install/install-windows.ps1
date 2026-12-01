# FarmaScudo – installa il servizio di protezione su Windows (avvio automatico all'accesso, nessun permesso di amministratore).
# Uso: powershell -ExecutionPolicy Bypass -File agent\install\install-windows.ps1 [-Hub http://hub:8080 -Code 123456 -Name "PC di Anna"] [-Uninstall]
param([string]$Hub = "", [string]$Code = "", [string]$Name = "", [switch]$Uninstall)
$TaskName = "FarmaScudo"
if ($Uninstall) { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue; Write-Host "FarmaScudo rimosso."; exit }
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Host "Serve Node.js 18 o superiore: https://nodejs.org"; exit 1 }
$agent = Join-Path (Split-Path $PSScriptRoot -Parent) "farmascudo-agent.mjs"
$args = "`"$agent`""
if ($Hub)  { $args += " --hub `"$Hub`"" }
if ($Code) { $args += " --code $Code" }
if ($Name) { $args += " --name `"$Name`"" }
$action = New-ScheduledTaskAction -Execute $node -Argument $args
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit 0
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description "FarmaScudo: protezione dai farmaci falsi online" -Force | Out-Null
Start-ScheduledTask -TaskName $TaskName
Write-Host "FarmaScudo è attivo e partirà a ogni accesso."
