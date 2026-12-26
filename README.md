# root-phone

**Follow Claude Code from your phone, and send it orders.** You see what it's doing on your PC, read its answers, tap a button when it asks for permission, and write the next task, even away from home.

**English** · [Italiano](README.it.md)

![On the left the work in progress, on the right a permission request with its buttons](docs/app.webp)

It's the phone side of [Root](https://github.com/Doter-hub/root), the mascot that follows Claude Code in my status bar, and it uses the same code to read the session and write to the terminal.

> Claude Code has an official feature for this, Remote Control. I made this one because I wanted my own look, and a page served only by my PC.

## What it does

- **The work, live**: your requests, Claude's answers, and every step with its command or code
- **Orders**: text and photos, plus a button to stop
- **Questions**: permissions and choices become big buttons. If the question on the PC has changed in the meantime, nothing is confirmed
- **Notifications** when Claude finishes or needs you, only if you aren't already looking
- **An Android app** that turns Tailscale on when you open it and off when you close it

## How it's protected

Whoever gets in can give orders to your PC, so:

- the server listens only on `127.0.0.1`. The phone reaches it through [Tailscale](https://tailscale.com), a private encrypted network. **Never publish it with Funnel or a port forward**
- every request also needs a random key of about 100 bits, stored in a file only you can read. After 10 wrong attempts it stops answering for a minute
- it types only into the session you see on the phone, and strips control characters from what you send
- notification text is encrypted for your phone, or not sent at all if `python-cryptography` is missing

`root-phone nuova` changes the key and disconnects every phone.

## Requirements

Arch Linux with Hyprland and kitty (the only setup I've tested), Tailscale on the PC and the phone, and [Root](https://github.com/Doter-hub/root) installed as `claude-mascot`, with its Claude Code hooks and kitty remote control turned on.

```bash
sudo pacman -S --needed tailscale qrencode openssl python-cairo python-cryptography
sudo systemctl enable --now tailscaled
sudo tailscale up --operator=$USER
```

## Install

```bash
git clone https://github.com/Doter-hub/root-phone.git
cd root-phone
./install.sh
tailscale serve --bg 8723
root-phone chiave
```

The first `tailscale serve` prints a link to turn on HTTPS for your network: leave Funnel off there. HTTPS writes your PC's name in a public certificate log.

The last command shows a QR code: scan it with the phone, open it in Chrome and add the page to the home screen. Tap the bell for notifications.

### The Android app (optional)

```bash
./android/strumenti.sh    # JDK and Android tools, about 320 MB, no sudo
./android/build.sh        # builds and signs the app for your PC's address
```

Then the page on the phone offers to download it. Without the app, keep Tailscale on yourself. Notifications still come from the page in Chrome, so keep both.

Your signing key is in `~/.config/root-phone/`: without it, updates won't install over the old app.

## Good to know

- The PC has to be on, awake and logged in.
- The interface is in Italian.
- Tested on one phone, a Galaxy S24. I haven't tried it on iPhone.
- `python3 tests/prova.py` runs the tests against a fake Claude Code in a real kitty window.

## License

[MIT](LICENSE). Made with the help of Claude Code. Not an official Anthropic or Tailscale project.
