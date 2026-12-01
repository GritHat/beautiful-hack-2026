#!/bin/sh
# FarmaScudo – installa il servizio di sistema (avvio automatico) su Linux (systemd) e macOS (launchd).
# Uso: sh agent/install/install.sh [--hub http://hub:8080 --code 123456 --name "PC di Anna"]
#      sh agent/install/install.sh --uninstall
set -e
DIR="$(cd "$(dirname "$0")/.." && pwd)"
AGENT="$DIR/farmascudo-agent.mjs"
NODE="$(command -v node || true)"
[ -z "$NODE" ] && { echo "Serve Node.js 18 o superiore: https://nodejs.org"; exit 1; }

if [ "$(uname)" = "Darwin" ]; then
  PLIST="$HOME/Library/LaunchAgents/app.farmascudo.agent.plist"
  if [ "$1" = "--uninstall" ]; then launchctl unload "$PLIST" 2>/dev/null || true; rm -f "$PLIST"; echo "FarmaScudo rimosso."; exit 0; fi
  ARGS=""; for a in "$@"; do ARGS="$ARGS<string>$a</string>"; done
  mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
  cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>app.farmascudo.agent</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$AGENT</string>$ARGS</array>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/farmascudo.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/farmascudo.log</string>
</dict></plist>
PL
  launchctl unload "$PLIST" 2>/dev/null || true
  launchctl load "$PLIST"
  echo "FarmaScudo è attivo e partirà a ogni accesso. Registro: ~/Library/Logs/farmascudo.log"
else
  UNIT="$HOME/.config/systemd/user/farmascudo-agent.service"
  if [ "$1" = "--uninstall" ]; then systemctl --user disable --now farmascudo-agent 2>/dev/null || true; rm -f "$UNIT"; systemctl --user daemon-reload; echo "FarmaScudo rimosso."; exit 0; fi
  ARGS=""; for a in "$@"; do ARGS="$ARGS \"$a\""; done
  mkdir -p "$(dirname "$UNIT")"
  cat > "$UNIT" <<UN
[Unit]
Description=FarmaScudo – protezione dai farmaci falsi online
After=network-online.target graphical-session.target

[Service]
ExecStart="$NODE" "$AGENT"$ARGS
Restart=always
RestartSec=5
NoNewPrivileges=true

[Install]
WantedBy=default.target
UN
  systemctl --user daemon-reload
  systemctl --user enable --now farmascudo-agent
  echo "FarmaScudo è attivo e partirà a ogni accesso. Stato: systemctl --user status farmascudo-agent"
fi
