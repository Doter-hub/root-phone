# Root sul telefono

App per telefono (pagina web installabile) che mostra il lavoro di Claude Code su questo PC e gli manda ordini.
Usa `claude-mascot` per leggere e scrivere. Il server ascolta solo su 127.0.0.1: da fuori ci arriva solo Tailscale, con una chiave.

    ./install.sh                   # programma, pagina, servizio utente
    tailscale serve --bg 8723      # la rende raggiungibile dai propri dispositivi
    root-phone chiave              # indirizzo, chiave e QR
    root-phone nuova               # cambia la chiave, scollega tutti
    python3 tests/prova.py         # prove con un finto Claude Code
