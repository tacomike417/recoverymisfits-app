import plan, html
from playwright.sync_api import sync_playwright
css=open("/home/claude/samp/page/index.html").read().split("<style>")[1].split("</style>")[0]
imgs={19:"eb-busstop.webp",22:"eb-phone.jpg",25:"eb-neighbor.jpg",28:"eb-coin.jpg",31:"eb-sunrise.jpg"}
items=[(f"ebster-godshot-{d:02d}",f'<div class="pol" style="padding-bottom:16px"><div class="in"><img src="../pics/{imgs[d]}"><p>{html.escape(t)}</p></div></div>') for d,t,c in plan.EBSTER]
body="".join(f'<div id="{n}" style="width:430px;margin:0 0 10px">{h}</div>' for n,h in items)
open("cards/pol.html","w").write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css} body{{background:#000}}</style></head><body>{body}</body></html>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=b.new_page(viewport={"width":440,"height":900},device_scale_factor=1080/430)
    pg.goto("file:///home/claude/crewjan/cards/pol.html"); pg.wait_for_timeout(1500)
    for n,_ in items: pg.locator("#"+n).screenshot(path=f"cards/{n}.png")
    b.close()
