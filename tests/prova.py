import http.client, json, os, subprocess, sys, tempfile, threading, time
from importlib.machinery import SourceFileLoader
from pathlib import Path
os.chdir(Path(__file__).parent.parent); T = Path(tempfile.mkdtemp()); os.environ.update(ROOT_PHONE_KEY=str(T / "k"), ROOT_PHONE_WEB=str(T)); [ (T / f).write_bytes(Path(f).read_bytes()) for f in ("index.html", "app.js", "manifest.json") ]
rp = SourceFileLoader("rp", "root-phone").load_module(); rp._env(); m = rp._mascot(); m.SHOTS = T / "foto"
subprocess.run(["hyprctl", "eval", 'hl.window_rule({ name = "rptest", match = { class = "rptest" }, workspace = "special:rptest silent", no_initial_focus = true })'], capture_output=True)
K = []
def kitty(mode):
    sock, log = f"unix:{T}/{mode}.sock", T / f"{mode}.log"; log.touch()
    p = subprocess.Popen(["kitty", "--class", "rptest", "-o", "allow_remote_control=socket-only", "--listen-on", sock, sys.executable, "tests/finto.py", str(log), mode], stderr=subprocess.DEVNULL); K.append(p)
    for _ in range(60):
        time.sleep(.1); q = list(T.glob(f"{mode}.sock*"))
        if q and m.screen_text((f"unix:{q[0]}", "1")) != []: return (f"unix:{q[0]}", "1"), log
    raise SystemExit("kitty di prova non partito")
tr = T / "sess-1.jsonl"; L = lambda t, c, **k: json.dumps(dict(type=t, timestamp="2026-12-25T22:00:00Z", message=dict(content=c, id=os.urandom(3).hex(), **k)))
tr.write_text("\n".join([L("user", "ciao"), L("assistant", [dict(type="tool_use", name="Edit", input=dict(file_path="/x/a.py", new_string="<b>x</b>"))]), L("assistant", [dict(type="text", text="**fatto**\n\nsecondo")])]) + "\n")
m._transcript_path = lambda: tr; st = ["idle"]; m.current_state = lambda: (st[0], {})
core = rp.Core(m); core.session = lambda: dict(pid=os.getpid(), cwd="/tmp", since=time.time())
rp.Web.core = core; srv = rp.ThreadingHTTPServer(("127.0.0.1", 0), rp.Web); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start(); key = rp.key()
def rq(p, body=None, k=key, host="127.0.0.1", raw=None):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=15); b = raw if raw is not None else json.dumps(body) if body is not None else None
    c.request("POST" if b is not None else "GET", p, b, {"X-Chiave": k, "Host": host}); r = c.getresponse(); d = r.read()
    return r.status, json.loads(d) if "json" in r.getheader("Content-Type") and d[:1] == b"{" else d
bad = 0
def ok(n, c, x=""):
    global bad; bad += not c; print("ok  " if c else "NO  ", n, "" if c else x)
try:
    a, la = kitty("testo"); b, lb = kitty("menu"); core.target = lambda: a
    ok("chiave privata 600", oct(os.stat(T / "k").st_mode)[-3:] == "600"); ok("senza chiave", rq("/api/state", k="")[0] == 401); ok("chiave sbagliata", rq("/api/send", dict(sid="sess-1", text="x"), k="AAAA")[0] == 401)
    ok("host estraneo", rq("/api/state", host="evil.com")[0] == 403); ok("host tailscale", rq("/api/state", host="pc.tail1.ts.net")[0] == 200); ok("chiave minuscola va bene", rq("/api/state", k=key.lower().replace("-", " "))[0] == 200)
    ok("percorsi strani", rq("/../k")[0] == 404 and rq("/s/../../x.svg")[0] == 404); ok("pagina", b"--accent:" in rq("/")[1])
    s = rq("/api/state?n=0")[1]; ok("lavoro letto", [i["k"] for i in s["items"]] == ["user", "edit", "reply"] and s["items"][2]["x"].count("\n") == 2, s)
    tr.open("a").write(L("user", "nuovo") + "\n"); s = rq("/api/state?n=3&sid=sess-1")[1]; ok("solo le novita'", len(s["items"]) == 1 and not s["full"], s)
    tr.open("a").write("".join(L("assistant", [dict(type="text", text=f"m{i}")]) + "\n" for i in range(396))); s = rq("/api/state?n=4&sid=sess-1")[1]; ok("400 voci", s["n"] == 400 and len(s["items"]) == 396, s["n"])
    tr.open("a").write("".join(L("assistant", [dict(type="text", text=f"z{i}")]) + "\n" for i in range(3))); s = rq("/api/state?n=400&sid=sess-1")[1]; ok("oltre 400 arrivano ancora", [i["x"] for i in s["items"]] == ["z0", "z1", "z2"] and s["n"] == 403 and not s["full"], s["n"])
    s = rq("/api/state?n=1&sid=sess-1")[1]; ok("rimasto troppo indietro: ricarica", s["full"] and s["items"][-1]["x"] == "z2"); ok("niente di nuovo", rq("/api/state?n=403&sid=sess-1")[1]["items"] == [])
    ok("altra sessione rifiutata", rq("/api/send", dict(sid="altra", text="x"))[0] == 409); ok("n non valido", rq("/api/state?n=abc")[0] == 400)
    ok("invio", rq("/api/send", dict(sid="sess-1", text="riga è 1\nriga 2\x1b[201~\x03 fine"))[0] == 200); time.sleep(.4); got = la.read_text(); ok("testo intero, senza codici", "\\x1b[201~ fine" not in got and "\\x03" not in got and "riga 2[201~ fine" in got and got.rstrip().endswith("b'\\r'"), got)
    st[0] = "idle"; la.write_text(""); rq("/api/stop", dict(sid="sess-1")); time.sleep(.3); ok("ferma non fa nulla se e' fermo", la.read_text() == ""); st[0] = "thinking"; rq("/api/stop", dict(sid="sess-1")); time.sleep(.3); ok("ferma", "x1b" in la.read_text(), la.read_text())
    core.target = lambda: b; core.menu_t = 0; s = rq("/api/state")[1]["menu"]; ok("domanda letta", s and len(s["opts"]) == 3 and "rm -rf prova" in s["ask"] and "Do you want" in s["ask"], s)
    ok("non scrive sopra una domanda", rq("/api/send", dict(sid="sess-1", text="ciao"))[0] == 409); ok("domanda diversa rifiutata", rq("/api/pick", dict(sid="sess-1", i=0, opts=["1. Yes", "2. No"]))[0] == 409)
    r = rq("/api/pick", dict(sid="sess-1", i=2, opts=s["opts"])); time.sleep(.4); ok("sceglie la risposta giusta", r[0] == 200 and lb.read_text() == "SCELTA 3. No\n", (r, lb.read_text())); ok("niente doppio tocco", rq("/api/pick", dict(sid="sess-1", i=0, opts=s["opts"]))[0] == 409)
    r = rq("/api/photo", raw=b"\xff\xd8\xff" + b"0" * 100); ok("foto", r[0] == 200 and Path(r[1]["path"]).exists()); ok("solo foto vere", rq("/api/photo", raw=b"#!/bin/sh")[0] == 409)
    got = []; m.claude_pids = lambda: [] if not got else [1]; m._dispatch = lambda *a: got.append(a[0]); m.RUN = T / "run"; r = rq("/api/launch", dict(i=1)); ok("avvio", r[0] == 200 and "kitty" in got[0] and m._launch_choices()[1][1] in (T / "run/launch.sh").read_text(), (r, got)); ok("non ne apre due", rq("/api/launch", dict(i=1))[0] == 409)
    for _ in range(12): z = rq("/api/state", k="B" * 20)[0]
    ok("blocco dopo 10 tentativi", z == 429)
finally:
    for p in K: p.terminate()
sys.exit(bad)
