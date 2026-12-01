# FarmaScudo – installazione su Windows (nessun permesso di amministratore, salvo -System).
#
#   powershell -ExecutionPolicy Bypass -File install.ps1                          computer principale
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Hub URL -Code 123456     altro computer
#   powershell -ExecutionPolicy Bypass -File install.ps1 -System                   blocco dei siti per tutte le app (amministratore)
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall
param([string]$Hub = "", [string]$Code = "", [string]$Name = "", [int]$Port = 8080, [switch]$System, [switch]$Local, [switch]$Uninstall)
$Dir = $PSScriptRoot
function Ok($t) { Write-Host "OK  $t" -ForegroundColor Green }

if ($Uninstall) {
  foreach ($t in "FarmaScudo Hub", "FarmaScudo Agent") { Unregister-ScheduledTask -TaskName $t -Confirm:$false -ErrorAction SilentlyContinue }
  Ok "FarmaScudo rimosso. Per l'estensione: edge://extensions o chrome://extensions -> FarmaScudo -> Rimuovi."
  exit
}

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Host "Serve Node.js 18 o superiore: https://nodejs.org"; exit 1 }
& $node "$Dir\scripts\build.mjs" | Out-Null
Ok "Componenti preparati"

function Add-Task($name, $arguments, $admin) {
  $action = New-ScheduledTaskAction -Execute $node -Argument $arguments -WorkingDirectory $Dir
  $trigger = if ($admin) { New-ScheduledTaskTrigger -AtStartup } else { New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME }
  $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit 0
  if ($admin) { Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -User "SYSTEM" -RunLevel Highest -Force | Out-Null }
  else { Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null }
  Start-ScheduledTask -TaskName $name
}

if (-not $Hub) {
  $hostArg = if ($Local) { "" } else { " --host 0.0.0.0" }
  Add-Task "FarmaScudo Hub" "`"$Dir\scripts\serve.mjs`" $Port$hostArg" $false
  Ok "Centro di controllo attivo su http://localhost:$Port/app/"
  $hubUrl = "http://127.0.0.1:$Port"
} else { $hubUrl = $Hub }

$agentArgs = "`"$Dir\agent\farmascudo-agent.mjs`" --hub $hubUrl"
if ($Code) { $agentArgs += " --code $Code" }
if ($Name) { $agentArgs += " --name `"$Name`"" }
if ($System) {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $isAdmin) { Write-Host "Per -System apri PowerShell come amministratore."; exit 1 }
  Add-Task "FarmaScudo Agent" "$agentArgs --hosts --no-notify" $true
  Ok "Servizio di sistema attivo con blocco dei siti per tutti i browser e le app"
} else {
  Add-Task "FarmaScudo Agent" $agentArgs $false
  Ok "Servizio di sistema attivo (notifiche, regole del centro di controllo)"
}

Write-Host ""
Write-Host "Ultimo passo - estensione del browser:"
Write-Host "  1. Apri edge://extensions o chrome://extensions"
Write-Host "  2. Attiva 'Modalita sviluppatore'"
Write-Host "  3. 'Carica estensione non pacchettizzata' -> cartella: $Dir\extension"
$app = if ($Hub) { "$Hub/app/" } else { "http://localhost:$Port/app/" }
Start-Process $app
Ok "Fatto. Apri $app per completare la configurazione con un clic."
