"""Pack the interactive demo into one portable HTML file."""
from pathlib import Path
from base64 import b64encode
import sys

html = Path("index.html").read_text()
css = Path("style.css").read_text()
for name, mime in [("inter.woff2","font/woff2"), ("pattern.svg","image/svg+xml"), ("lake.jpg","image/jpeg"), ("maya.jpg","image/jpeg")]:
    url = f"data:{mime};base64," + b64encode(Path(name).read_bytes()).decode()
    css = css.replace(name, url)
    html = html.replace(name, url)
html = html.replace('<link rel="stylesheet" href="style.css" />', '<style>'+css+'</style>')
for name in ["voice.js","sample.js","clicks.js","demo.js"]:
    html = html.replace(f'<script src="{name}"></script>', '<script>'+Path(name).read_text()+'</script>')
assert 'src="' + 'demo.js' not in html and 'href="style.css"' not in html
Path(sys.argv[1]).write_text(html)
