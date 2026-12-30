import plan, random, json
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
ET=ZoneInfo("America/New_York"); R=random.Random(2027)
def at(d,h,m): return datetime(2027,1,d,h,m,tzinfo=ET)
rows=[]  # dicts
def add(**k): rows.append(k)
def q(s): return "null" if s is None else "'"+s.replace("'","''")+"'"
P="/assets/house/"
# posts
for i,(pg,qt) in enumerate(plan.BILL):
    d=i+1; add(ref=f"bill-jan-{d:02d}",kind="spin",handle="wildbill",due=at(d,7,(i*7)%20),body=f"\u201c{qt}\u201d\n\n\U0001F4D6 Big Book, p. {pg} \u00b7 Step 1",photos=None,who="bill")
for d in range(1,32):
    add(ref=f"doc-jan-{d:02d}",kind="post",handle="doc",due=at(d,9,25+(d*3)%15),body=None,photos=[P+"doc/jan27/doc-trust-god.jpg"],who="doc")
cards={c[0]:c for c in plan.LOIS_CARDS}; si=0
for d in range(1,32):
    t=at(d,12,5+(d*5)%25)
    if d in cards:
        _,s,sm,cap=cards[d]; add(ref=f"lois-jan-{d:02d}",kind="post",handle="lois",due=t,body=cap,photos=[P+f"lois/jan27/lois-card-{d:02d}.jpg"],who="lois")
    else:
        si+=1; cap=plan.LOIS_SELFIE_CAPS.get(d) or None
        add(ref=f"lois-jan-{d:02d}",kind="post",handle="lois",due=t,body=cap,photos=[P+f"lois/jan27/lois-{si:02d}.jpg"],who="lois")
for k,(d,h,qt) in enumerate(plan.SILKY):
    add(ref=f"silky-jan-{d:02d}",kind="post",handle="silky",due=at(d,11,0),body=plan.SILKY_CAP[k],photos=[P+f"silky/jan27/silky-rx-{d:02d}.jpg"],who="silky")
AAPIC={2:"urn",6:"porch",10:"handshake",14:"car",18:"chairs",22:"pancakes",26:"sweep",30:"phone"}
for d,kind,t in plan.AA3:
    if d==18: t="Chairs up early. Doors at 6:30, coffee at 6:31. \u2615"
    if kind=="selfie": add(ref=f"aa3-jan-{d:02d}",kind="post",handle="aa3",due=at(d,17,30),body=t,photos=[P+f"aa3/jan27/aa3-{AAPIC[d]}.jpg"],who="aa3")
    else: add(ref=f"aa3-jan-{d:02d}",kind="post",handle="aa3",due=at(d,17,30),body=None,photos=[P+f"aa3/jan27/aa3-card-{d:02d}.jpg"],who="aa3")
for d,n,cap in plan.IGGY:
    img=P+"iggy/poster-go-to-a-meeting.webp" if n==1 else P+f"iggy/jan27/iggy-poster-{n:02d}.jpg"
    add(ref=f"iggy-jan-{d:02d}",kind="post",handle="iggy",due=at(d,6,0),body=cap,photos=[img],who="iggy")
for d,title,story in plan.EBSTER:
    add(ref=f"ebster-jan-{d:02d}",kind="post",handle="ebster",due=at(d,14,40),body=story,photos=[P+f"ebster/jan27/ebster-godshot-{d:02d}.jpg"],who="ebster")
posts=list(rows)
# interplay
BILL_ON_LOIS=["That's my girl. \u2764\ufe0f","Love you, Lo.","Proud of you too. \u2764\ufe0f","\U0001F60D"]
AA3_ON_IGGY=["Done. \u270b","Yes ma'am.","On it, Sister.","\U0001FAE1"]
pools={k:list(v) for k,v in dict(LOIS_ON_BILL=plan.LOIS_ON_BILL,DOC_ON_BILL=plan.DOC_ON_BILL,AA3_ON=plan.AA3_ON,IGGY_ON=plan.IGGY_ON,SILKY_ON=plan.SILKY_ON,EBSTER_ON=plan.EBSTER_ON,BILL_ON=plan.BILL_ON,GODSQUAD=plan.GODSQUAD,BILL_ON_LOIS=BILL_ON_LOIS,AA3_ON_IGGY=AA3_ON_IGGY).items()}
bag={}
def pick(name):
    b=bag.get(name)
    if not b: b=pools[name][:]; R.shuffle(b); bag[name]=b
    return b.pop()
crew=["wildbill","doc","lois","silky","ebster","iggy","aa3","godsquad"]
cn=0
def com(p,h,pool,lo=15,hi=150):
    global cn; cn+=1
    add(ref=f"c-{p['ref']}-{h}",kind="comment",handle=h,due=p["due"]+timedelta(minutes=R.randint(lo,hi)),body=pick(pool),photos=None,parent=p["ref"])
gs_days=set()
for p in posts:
    w=p["who"]; d=p["due"].day
    # likes from 2-4 other crew
    for h in R.sample([c for c in crew if c!=p["handle"]],R.randint(2,4)):
        add(ref=f"r-{p['ref']}-{h}",kind="react",handle=h,due=p["due"]+timedelta(minutes=R.randint(5,240)),body=None,photos=None,parent=p["ref"],rkind=R.choice(["proud","proud","proud","hug"]))
    if w=="bill":
        if R.random()<.6: com(p,"lois","LOIS_ON_BILL")
        if R.random()<.25: com(p,"doc","DOC_ON_BILL",60,300)
    elif w=="lois":
        if R.random()<.3: com(p,"wildbill","BILL_ON_LOIS")
    elif w=="silky":
        com(p,R.choice(["aa3","ebster"]),R.choice(["AA3_ON","EBSTER_ON"]))
    elif w=="aa3":
        if R.random()<.35: com(p,"doc","DOC_ON_BILL") if False else com(p,"iggy","IGGY_ON")
    elif w=="iggy":
        com(p,"aa3","AA3_ON_IGGY",10,90)
    elif w=="ebster":
        com(p,"godsquad","GODSQUAD"); gs_days.add(d)
        if R.random()<.5: com(p,"lois","LOIS_ON_BILL") if False else com(p,"wildbill","BILL_ON")
# GodSquad about once a day: on that day's Bill reel or Lois post when he hasn't commented yet
for d in range(1,32):
    if d in gs_days: continue
    cand=[p for p in posts if p["due"].day==d and p["who"] in ("bill","silky","aa3","lois")]
    if cand and R.random()<.85: com(R.choice(cand),"godsquad","GODSQUAD",30,240)
def arr(a): return "null" if a is None else "array["+",".join(q(x) for x in a)+"]::text[]"
vals=[]
for r in rows:
    vals.append(f"('jan27',{q(r['ref'])},{q(r['kind'])},{q(r['handle'])},{q(r['due'].isoformat())}::timestamptz,{q(r['body'])},{arr(r['photos']) if r['kind']=='post' else 'null'},{q(r.get('parent'))},{q(r.get('rkind'))},'waiting')")
sql="insert into fos_queue (chapter, ref, kind, handle, due, body, photo_paths, ref_parent, rkind, status) values\n"+",\n".join(vals)+";"
open("load.sql","w").write(sql)
from collections import Counter
print(len(rows), Counter(r['kind'] for r in rows), Counter(r['handle'] for r in rows if r['kind']=='post' or r['kind']=='spin'))
print("comments by",Counter(r['handle'] for r in rows if r['kind']=='comment'))
per=Counter(r['due'].day for r in posts); print("posts/day min-max",min(per.values()),max(per.values()))
print("last due", max(r['due'] for r in rows))
