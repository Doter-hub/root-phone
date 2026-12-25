"""Finto Claude Code: casella di testo, oppure menu a frecce. Scrive in LOG quello che riceve."""
import os, sys, termios, tty
log = open(sys.argv[1], "a", buffering=1); mode = sys.argv[2]; opts = ["1. Yes", "2. Yes, and don't ask again", "3. No"]; cur = 0
fd = 0; tty.setraw(fd); os.write(1, b"\x1b[?2004h")
def draw():
    os.write(1, ("\x1b[2J\x1b[H" + ("─" * 40 + "\r\n Bash command\r\n   rm -rf prova\r\n\r\n Do you want to proceed?\r\n" + "\r\n".join((" ❯ " if i == cur else "   ") + o for i, o in enumerate(opts)) + "\r\n\r\n Esc to cancel · Tab to amend\r\n" if mode == "menu" else "─" * 40 + "\r\n❯ \r\n" + "─" * 40 + "\r\n  ? for shortcuts\r\n")).encode())
draw()
while True:
    d = os.read(fd, 65536)
    if mode == "menu" and d == b"\x1b[B": cur = min(2, cur + 1); draw()
    elif mode == "menu" and d == b"\x1b[A": cur = max(0, cur - 1); draw()
    elif mode == "menu" and d == b"\r": log.write(f"SCELTA {opts[cur]}\n"); mode = "testo"; draw()
    else: log.write(repr(d) + "\n")
