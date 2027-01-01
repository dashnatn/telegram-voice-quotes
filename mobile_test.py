"""Exercise the phone layout, including a simulated keyboard viewport reduction."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width,height in [(320,568),(375,667),(390,844),(430,932),(440,956)]:
        page=browser.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True)
        page.set_default_timeout(60000)
        page.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').resolve().as_uri())
        page.wait_for_selector('#wave span')
        page.tap('#quote')
        page.wait_for_timeout(600)
        page.tap('#done')
        page.fill('#msg','Was that a bird?')
        h=height-(315 if width>375 else 280)
        page.set_viewport_size(dict(width=width,height=h))
        page.wait_for_timeout(300)
        for selector in ['#bar','#msg','#send','#draft .snip','#note']:
            box=page.locator(selector).bounding_box()
            assert box and box['x']>=-1 and box['x']+box['width']<=width+1 and box['y']>=-1 and box['y']+box['height']<=h+1,(width,selector,box)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

        page.tap('#send')
        page.set_viewport_size(dict(width=width,height=height))
        page.wait_for_timeout(500)
        assert page.evaluate("document.querySelector('#chat .snip').getBoundingClientRect().bottom<=innerHeight")
        print(width,'ok',flush=True)
        page.close()
    browser.close()
