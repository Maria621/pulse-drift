"""Measure WebGL submissions during a reproducible run. Start from the project root."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from statistics import median
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url, profile):
    page = browser.new_page(viewport={"width": 960, "height": 540})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script("""
        const sync = WebGL2RenderingContext.prototype.fenceSync;
        window.framesSent = [];
        WebGL2RenderingContext.prototype.fenceSync = function(...args) {
            framesSent.push(performance.now());
            return sync.apply(this, args);
        };
    """)
    page.goto(f"{url}?graphics={profile}")
    page.locator("#start").click()
    canvas = page.locator("canvas").first
    assert canvas.get_attribute("data-mode") == "webgl", "WebGL 2 unavailable"
    page.wait_for_function("Number(document.querySelector('#speed').innerText)>5")
    page.evaluate("framesSent.length=0")
    page.locator("#flight").wait_for(state="visible")
    page.keyboard.press("q")
    page.wait_for_function("document.querySelector('#toast').innerText.includes('360°')")
    page.wait_for_function("document.querySelector('#sector').innerText.includes('0:20.')")
    times = page.evaluate("framesSent")
    gaps = sorted(b - a for a, b in zip(times, times[1:]))
    fps = 1000 * len(gaps) / (times[-1] - times[0])
    size = canvas.evaluate("c => [c.width,c.height]")
    print(f"{profile} · {fps:.1f} FPS · median {median(gaps):.1f} ms · "
          f"p95 {gaps[int(len(gaps)*.95)]:.1f} ms · final buffer {size}")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=getenv("CHROMIUM"))
            for mode in ("full", "auto"):
                run(browser, f"http://127.0.0.1:{server.server_port}/vertice/", mode)
            browser.close()
        server.shutdown()
