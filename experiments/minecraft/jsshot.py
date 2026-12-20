"""scene.html에서 JS 한 덩어리를 돌려 캔버스를 PNG로: py -3.12 jsshot.py 출력.png 스크립트.js
스크립트는 '() => { ...; return document.getElementById('c').toDataURL('image/png'); }' 꼴."""
import functools, http.server, threading, base64, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT)); h.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = Path(sys.argv[2]).read_text(encoding="utf-8")
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.on("console", lambda m: m.type == "error" and print("console:", m.text))
    pg.goto(f"http://127.0.0.1:{srv.server_port}/scene.html"); pg.evaluate("window.ready")
    url = pg.evaluate(JS); b.close()
Path(sys.argv[1]).write_bytes(base64.b64decode(url.split(",")[1])); print(sys.argv[1])
