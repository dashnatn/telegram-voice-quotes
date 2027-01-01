"""Run locally with Python 3 and Playwright Chromium installed."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width, height in [(375, 750), (960, 960)]:
        page = browser.new_page(viewport=dict(width=width, height=height))
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(Path("index.html").resolve().as_uri())
        page.wait_for_selector("#wave span")
        assert page.evaluate("""() => {
          try {source.interval(-1,2)} catch(e) {return e instanceof RangeError}
        }""")
        page.click("#quote")
        page.wait_for_timeout(650)
        box = page.locator("#selection").bounding_box()
        for side, fraction in [("left", .6), ("right", .9)]:
            page.locator("#"+side).hover()
            page.mouse.down()
            page.mouse.move(box["x"]+box["width"]*fraction, box["y"]+25, steps=8)
            page.mouse.up()
        assert page.inner_text("#times").startswith("0:06 – 0:09")
        page.click("#preview")
        page.wait_for_timeout(150)
        assert page.evaluate("!!source.node")
        page.click("#done")
        page.fill("#msg","Was that a bird?")
        page.click("#send")
        page.click("#chat .snip")
        page.wait_for_timeout(200)
        assert page.evaluate("!!source.node")
        page.wait_for_timeout(3100)
        assert page.evaluate("!source.node")
        page.click("#wave")
        page.click("#cancel")
        assert not page.locator("#draft .snip").count()
        assert not errors, errors
        print(width, "passed")
        page.close()
    browser.close()
