"""Exercise the public controls with predictable traffic and an accelerated clock."""
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright


def exercise(browser, width, height, base_url):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.add_init_script("""
        Math.random = () => .51;
        const raf = requestAnimationFrame;
        let now = 0;
        window.requestAnimationFrame = cb => raf(() => cb(now += 100));
    """)
    page.goto(base_url)
    element = page.locator
    assert element("h1").bounding_box()["height"] > 50
    element("#help").click()
    expect(element("dialog")).to_be_visible()
    element("#resume").click()
    element("#sound").click()
    expect(element("#sound")).to_have_attribute("aria-pressed", "false")
    element("#start").tap()
    element("#left").tap()
    expect(element("#hud")).to_have_attribute("data-lane", "-1")
    page.keyboard.press("ArrowRight")
    expect(element("#hud")).to_have_attribute("data-lane", "0")
    page.keyboard.press("Space")
    expect(element("#boost")).to_be_disabled()
    page.keyboard.press("p")
    expect(element("#title")).to_have_text("Pausa")
    page.keyboard.press("p")
    element("#pause").tap()
    element("#resume").click()
    expect(element("#title")).to_have_text("Fim da corrida", timeout=30000)
    assert int(page.evaluate("localStorage.getItem('pulse.best')")) > 0
    element("#resume").click()
    expect(element("#lives")).to_have_text("♥♥♥")
    page.keyboard.press("Escape")
    element("#home").click()
    expect(element("#record")).to_contain_text("RECORDE")
    assert not errors, errors
    page.close()
    print(f"OK {width}×{height}")


with ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        for size in [(1366, 768), (390, 844), (844, 390)]:
            exercise(chromium, *size, f"http://127.0.0.1:{server.server_port}")
        chromium.close()
    server.shutdown()
