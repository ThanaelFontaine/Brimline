# Brimline iPhone widget

*[Version française](README.fr.md)*

A large Home Screen widget for the iPhone: one line per account, as in Brimline's window. For each account: its color, its name (the label of the settings, else the address), the 5 hour session and the week with their gauge and percentage, and under it when the tightest limit resets. Light and dark follow the iPhone.

## How it works

1. On the Mac, `export.sh` reads Brimline's cache (`brimline status --json`: no Keychain, no token, no request to a provider) and writes a small file, `brimline-widget.json`, to the iCloud Drive folder of the **Scriptable** app. A LaunchAgent runs it every 5 minutes.
2. On the iPhone, the Scriptable script `Brimline.js` reads that file and draws the widget. It reads nothing else and sends nothing.

The file keeps only what the widget shows: provider, name, address, status, limits and reset times. No id, no folder, no path (they carry the name of the macOS account), no organization. Accounts hidden in Brimline are left out. It goes through your iCloud Drive, like any file of that folder.

## Install

1. **On the iPhone**, install [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) (free) and open it once, with iCloud on in its settings.
2. **On the Mac**, from the Brimline repository: `extras/iphone-widget/install.sh`. It writes the numbers once, then installs the LaunchAgent `eu.thanaelfontaine.brimline.widget` (every 5 minutes).
3. Copy `Brimline.js` to `~/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents/`. It shows in Scriptable as "Brimline".
4. Add a **large** Scriptable widget to the Home Screen, then edit it and pick the script **Brimline**.

The Mac must be on with Brimline open for the numbers to move; past 30 minutes the time at the top turns amber ("Mac 2 h ago"). iOS decides when the widget redraws. `install.sh --uninstall` removes the LaunchAgent. Details: [README.fr.md](README.fr.md).
