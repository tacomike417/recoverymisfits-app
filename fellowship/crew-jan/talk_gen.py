import json, random, collections
from talk_study import STUDY
import talk_cross as X
H = dict(B="wildbill", D="doc", S="silky", I="iggy", A="aa3", L="lois", E="ebster", G="godsquad")
rows = []
def iso(day, minutes):  # minutes after midnight, Eastern
    return "2027-01-%02dT%02d:%02d:00-05:00" % (day, minutes // 60, minutes % 60)
# ---- the study thread
for d in range(1, 32):
    rnd = random.Random(1000 + d); keys = list("BDSIALEG"); rnd.shuffle(keys)
    if d == 1: slots = [12*60+8, 12*60+17, 12*60+31, 13*60+40, 15*60+5, 16*60+35, 18*60+10, 19*60+40]
    else:
        slots = [5*60+6 + rnd.randint(0, 6), 5*60+28 + rnd.randint(0, 9), 6*60+5 + rnd.randint(0, 20)]
        slots += [8*60 + int(i * 138) + rnd.randint(0, 40) for i in range(5)]       # 8:00 AM to about 7:50 PM
    due = {}
    for k, m in zip(keys, slots):
        ref = "sc-jan-%02d-%s" % (d, H[k]); due[k] = m
        rows.append(dict(ref=ref, kind="comment", handle=H[k], due=iso(d, m), body=STUDY[d][k], ref_parent="study:2027-01-%02d" % d))
    jk, jt = STUDY[d]["J"]
    rows.append(dict(ref="sj-jan-%02d" % d, kind="reply", handle="jaywalker", due=iso(d, min(due[jk] + rnd.randint(8, 30), 23*60+30)), body=jt,
                     ref_parent="sc-jan-%02d-%s" % (d, H[jk])))
# ---- on each other's posts
def posts_for(d):
    p = [("bill-jan-%02d" % d, "BILL", 2), ("doc-jan-%02d" % d, "DOC", 2), ("lois-jan-%02d" % d, "LOIS", 2)]
    if d % 2 == 0: p.append(("aa3-jan-%02d" % d, "AA3", 2))
    if d in (2, 6, 10, 14, 18, 22, 26, 30): p.append(("silky-jan-%02d" % d, "SILKY", 2))
    if d in (3, 10, 17, 24, 31): p.append(("iggy-jan-%02d" % d, "IGGY", 3))
    if d in (19, 22, 25, 28, 31): p.append(("ebster-jan-%02d" % d, "EBSTER", 3))
    return p
pools = {}
for name in ("BILL", "DOC", "LOIS", "AA3", "SILKY", "IGGY", "EBSTER"):
    by = collections.defaultdict(list)
    lines = list(getattr(X, "ON_" + name)); random.Random(name).shuffle(lines)
    for e in lines: by[e[0]].append(e)
    pools[name] = by
def take(name, k, rnd):
    by = pools[name]; out = []; used = set()
    for _ in range(k):
        hs = [h for h in by if by[h] and h not in used] or [h for h in by if by[h]]
        hs.sort(key=lambda h: (-len(by[h]), rnd.random()))
        h = hs[0]; used.add(h); out.append(by[h].pop())
    return out
for d in range(1, 32):
    rnd = random.Random(5000 + d); today = []
    for pref, name, k in posts_for(d):
        for who, line, reply in take(name, k, rnd): today.append((pref, who, line, reply))
    rnd.shuffle(today)
    lo, hi = (12*60+20, 20*60+30) if d == 1 else (9*60+30, 20*60+30)
    for i, (pref, who, line, reply) in enumerate(today):
        m = lo + int((i + 0.5) / len(today) * (hi - lo)) + rnd.randint(-8, 8)
        ref = "x-%s-%s" % (pref, who)
        rows.append(dict(ref=ref, kind="comment", handle=who, due=iso(d, m), body=line, ref_parent=pref))
        if reply:
            rows.append(dict(ref="xr-%s-%s" % (pref, who), kind="reply", handle=reply[0], due=iso(d, min(m + rnd.randint(6, 35), 23*60+40)), body=reply[1], ref_parent=ref))
left = {n: sum(len(v) for v in pools[n].values()) for n in pools}
refs = [r["ref"] for r in rows]; assert len(refs) == len(set(refs)), "dup ref"
assert all(r["handle"] != r["ref_parent"].split("-")[0].replace("bill", "wildbill") for r in rows if r["ref"].startswith("x-")), "self comment"
json.dump(rows, open("/home/claude/recoverymisfits-app/fellowship/crew-jan/comments-jan.json", "w"), ensure_ascii=False, indent=0)
c = collections.Counter((r["due"][8:10]) for r in rows)
print("rows", len(rows), "left", left, "kinds", collections.Counter(r["kind"] for r in rows))
print("per day min/max", min(c.values()), max(c.values()), "| by handle", dict(collections.Counter(r["handle"] for r in rows)))
print([ (r["due"][11:16], r["handle"], r["body"][:40]) for r in rows if r["due"][8:10]=="02"][:6])
