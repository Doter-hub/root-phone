"""Icone dell'app dallo stesso pupazzetto della barra."""
import cairo, runpy, sys
from importlib.machinery import SourceFileLoader
m = SourceFileLoader("rp", "root-phone").load_module()._mascot()
px = {}; m._mascot(px); xs, ys = [p[0] for p in px], [p[1] for p in px]; w, h = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
for n in (192, 512):
    s = cairo.ImageSurface(cairo.FORMAT_RGB24, n, n); c = cairo.Context(s); c.set_antialias(cairo.ANTIALIAS_NONE); r = lambda q: [int(q[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c.set_source_rgb(*r(m.LOOK["back"])); c.paint(); k = int(n * .62 / max(w, h)); ox, oy = (n - w * k) // 2, (n - h * k) // 2
    for (x, y), q in px.items(): c.set_source_rgb(*r(q)); c.rectangle(ox + (x - min(xs)) * k, oy + (y - min(ys)) * k, k, k); c.fill()
    s.write_to_png(f"{sys.argv[1]}/icona-{n}.png")
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, 96, 96); c = cairo.Context(s); c.set_antialias(cairo.ANTIALIAS_NONE); c.set_source_rgb(1, 1, 1); k = 84 // max(w, h)   # sagoma bianca per la barra di stato
for (x, y), q in px.items():
    if q != m.LOOK["eye"]: c.rectangle((96 - w * k) // 2 + (x - min(xs)) * k, (96 - h * k) // 2 + (y - min(ys)) * k, k, k); c.fill()
s.write_to_png(f"{sys.argv[1]}/badge.png")
