#!/bin/sh
# Brimline iPhone widget: installs (or removes) the LaunchAgent that runs export.sh every 5 minutes.
#
#   extras/iphone-widget/install.sh             install, and run the export once now
#   extras/iphone-widget/install.sh --uninstall remove the LaunchAgent (the file in iCloud Drive stays)
#
# Writes one file, ~/Library/LaunchAgents/eu.thanaelfontaine.brimline.widget.plist. No administrator password.
set -eu

label="eu.thanaelfontaine.brimline.widget"
here=$(cd "$(dirname "$0")" && pwd)
plist="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"

launchctl bootout "$domain/$label" 2>/dev/null || true

if [ "${1:-}" = "--uninstall" ]; then
  rm -f "$plist"
  echo "LaunchAgent removed. The widget keeps showing the last numbers, with their age."
  exit 0
fi

chmod +x "$here/export.sh"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
cat > "$plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/sh</string>
    <string>$here/export.sh</string>
  </array>
  <key>StartInterval</key><integer>300</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/brimline-widget.log</string>
</dict>
</plist>
EOF

"$here/export.sh"
launchctl bootstrap "$domain" "$plist"
echo "Installed: the numbers go to iCloud Drive every 5 minutes (log: ~/Library/Logs/brimline-widget.log)."
