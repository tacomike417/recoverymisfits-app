import plan, html
from playwright.sync_api import sync_playwright
css=open("/home/claude/samp/page/index.html").read().split("<style>")[1].split("</style>")[0]
items=[]
items.append(("doc-trust-god",'<div class="tw">Trust God.<br>Clean house.<br>Help others.<img class="logo" src="rm-logo.png" alt=""></div>'))
for d,s,sm,c in plan.LOIS_CARDS:
    items.append((f"lois-card-{d:02d}",f'<div class="lois"><div>{html.escape(s)}<small>{sm}</small></div><span class="surl">recoverymisfits.org</span></div>'))
for d,h,q in plan.SILKY:
    items.append((f"silky-rx-{d:02d}",f'<div class="rx"><div class="hd">DR. SILKY, M.D.<span>Recovery Misfits · Office hours: always</span></div><div class="sym">℞</div><div class="hand">{html.escape(h)}</div><div class="src">From The Doctor\'s Opinion: \u201c{html.escape(q)}\u201d</div></div>'))
for d,k,t in plan.AA3:
    if k=="card": items.append((f"aa3-card-{d:02d}",f'<div class="tw small">{html.escape(t)}<img class="logo" src="rm-logo.png" alt=""></div>'))
body="".join(f'<div id="{n}" style="width:430px;margin:0 0 10px">{h}</div>' for n,h in items)
doc=f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css} body{{background:#000}}</style></head><body>{body}</body></html>'
open("cards/all.html","w").write(doc)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg=b.new_page(viewport={"width":440,"height":900},device_scale_factor=1080/430)
    pg.goto("file:///home/claude/crewjan/cards/all.html"); pg.wait_for_timeout(1200)
    for n,_ in items:
        pg.locator("#"+n).screenshot(path=f"cards/{n}.png")
    b.close()
print(len(items))
