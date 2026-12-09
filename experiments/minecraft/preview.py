"""정지 화면 미리보기: py -3.12 experiments/minecraft/preview.py 출력.png 장면,시각,길이[,자막경계s1;s2...] ...
EP 기본값은 --ep '{"nextBlock":"soul"}' 처럼 JSON으로 덮어쓸 수 있음."""
import sys, json, functools, http.server, threading, base64, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent
args = sys.argv[1:]; ep = {}
if '--ep' in args:
    i = args.index('--ep'); ep = json.loads(args[i + 1]); del args[i:i + 2]
OUT = Path(args[0]); specs = args[1:]
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT)); h.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
shots = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.goto(f"http://127.0.0.1:{srv.server_port}/scene.html"); pg.evaluate("window.ready")
    for sp in specs:
        name, t, d, *rest = sp.split(","); subs = [float(x) for x in rest[0].split(";")] if rest else []
        sc = {"scene": name, "d": float(d), "subs": [["", 0, 0]] + [["", x, x] for x in subs]}
        pg.evaluate("([a, e]) => { window.EP = Object.assign({punch: false}, e, {scenes: [a]}); renderAt(0, a.t, a.d, ''); }", [dict(sc, t=float(t)), ep])
        url = pg.evaluate("document.getElementById('c').toDataURL('image/png')")
        shots.append(Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGB"))
    b.close()
n = len(shots); cols = min(4, n); rows = (n + cols - 1) // cols
sheet = Image.new("RGB", (cols * 360, rows * 640))
for i, im in enumerate(shots): sheet.paste(im.resize((360, 640)), ((i % cols) * 360, (i // cols) * 640))
sheet.save(OUT); print(OUT, n)
