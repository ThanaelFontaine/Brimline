#!/bin/sh
# Brimline iPhone widget: writes the numbers of the Brimline cache to iCloud Drive, in Scriptable's folder,
# where the widget on the iPhone reads them. Reads the cache only (`brimline status --json`): no Keychain,
# no token, no request to a provider. Run every 5 minutes by the LaunchAgent of install.sh.
#
#   extras/iphone-widget/export.sh
#
# BRIMLINE (the command) and BRIMLINE_WIDGET_DIR (the folder written) can be set to change the defaults.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
brimline=${BRIMLINE:-"$HOME/.local/bin/brimline"}
dest_dir=${BRIMLINE_WIDGET_DIR:-"$HOME/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents"}
settings="$HOME/Library/Application Support/Brimline/settings.json"
dest="$dest_dir/brimline-widget.json"

if [ ! -x "$brimline" ]; then
  echo "brimline-widget: no command at $brimline (install Brimline, or set BRIMLINE)." >&2
  exit 1
fi
if [ ! -d "$dest_dir" ]; then
  echo "brimline-widget: no Scriptable folder in iCloud Drive ($dest_dir)." >&2
  echo "Open Scriptable once on the iPhone with iCloud on, then wait for the folder to reach the Mac." >&2
  exit 1
fi

tmp=$(mktemp -t brimline-widget)
trap 'rm -f "$tmp"' EXIT
"$brimline" status --json > "$tmp"
/usr/bin/osascript -l JavaScript "$here/export-filter.js" "$tmp" "$settings" "$dest" > /dev/null
