#!/usr/bin/env bash
# installa per l'utente: programma, pagina, icone, servizio
set -euo pipefail; cd "$(dirname "$0")"; W=~/.local/share/root-phone
mkdir -p "$W" ~/.config/systemd/user; install -m755 root-phone ~/.local/bin/root-phone; install -m644 index.html app.js sw.js manifest.json "$W/"; install -m644 root-phone.service ~/.config/systemd/user/
python3 icone.py "$W"; systemctl --user daemon-reload; systemctl --user enable -q root-phone; systemctl --user restart root-phone; echo "fatto: root-phone chiave"
