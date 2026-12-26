# root-phone

**Segui Claude Code dal telefono e dagli ordini.** Vedi cosa sta facendo sul tuo PC, leggi le risposte, tocchi un pulsante quando chiede un permesso e scrivi il prossimo lavoro, anche fuori casa.

[English](README.md) · **Italiano**

![A sinistra il lavoro in corso, a destra una richiesta di permesso con i pulsanti](docs/app.webp)

È la parte per telefono di [Root](https://github.com/Doter-hub/root), il pupazzetto che segue Claude Code nella mia barra.

- **Il lavoro in diretta**: richieste, risposte e ogni passo con il suo comando o codice
- **Ordini**: testo e foto, e un tasto per fermare
- **Domande**: permessi e scelte diventano pulsanti grandi
- **Notifiche** quando Claude ha finito o ha bisogno di te
- **Un'app Android** che accende Tailscale quando la apri e lo spegne quando la chiudi

Chi entra può comandare il PC: per questo il server ascolta solo su `127.0.0.1`, il telefono ci arriva con [Tailscale](https://tailscale.com) e serve anche una chiave. **Non metterlo mai su internet** con Funnel o aprendo porte. `root-phone nuova` cambia la chiave e scollega tutti i telefoni.

Requisiti, installazione e limiti noti sono nel [README inglese](README.md#requirements).

## Licenza

[MIT](LICENSE). Fatto con l'aiuto di Claude Code. Non è un progetto ufficiale di Anthropic o Tailscale.
