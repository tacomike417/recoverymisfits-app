"""JOE & CHARLIE SOBER SPINS, the batch builder (27 Dec 2026). Same look as make_sample.py (Mike approved):
the jc-graphic still with a slow zoom, "JOE & CHARLIE" in Bangers at the top, a yellow line "<talk> · Big Book p. N"
(no page if we weren't sure), word-by-word captions in Poppins ExtraBold (current word yellow), the footer
"Jaywalker's Big Book Study / recoverymisfits.org", and the 3-second end card. 1080x1920, H.264 -preset veryfast.

  python3 make_spins.py clips.json OUTDIR
clips.json: [{"part":1, "day":"2027-01-01", "talk":"There Is a Solution", "tape":10, "page":"17" or null,
              "src":"/path/joeandcharlie10.mp3", "words":"/path/w10.txt", "pieces":[[a,b],[c,d]], "step":1,
              "month":"January"}, ...]
words file: one "seconds word" per line (faster-whisper word timings, transcribe_words.py).
Pieces are cut at word boundaries with tiny fades and 0.35 s of air between them.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, "jc-graphic.png")
GAP, END, FPS = 0.35, 3.0, 30
FIX = {"bill": "Bill", "bob": "Bob", "dr": "Dr", "Roland": "Rowland", "every Thatcher": "Ebby Thacher", "Thatcher": "Thacher",
       "Silk worth": "Silkworth", "silk worth": "Silkworth", "Lewis": "Lois", "a a": "AA", "A.A.": "AA", "Ann": "Anne",
       "big book": "Big Book", "alcoholics anonymous": "Alcoholics Anonymous", "Alcoholics anonymous": "Alcoholics Anonymous"}


def ts(s):
    h = int(s // 3600); m = int(s % 3600 // 60); return f"{h}:{m:02d}:{s % 60:05.2f}"


def build(c, outdir):
    work = os.path.abspath(os.path.join(outdir, f"work{c['part']:03d}")); os.makedirs(work, exist_ok=True)
    W = [l.split(" ", 1) for l in open(c["words"]).read().split("\n") if " " in l]
    W = [(float(t), x) for t, x in W]
    # spelling fixes for the captions: whole-word swaps (global FIX, then this clip's "fix"), and "a b" pairs
    fx = {**FIX, **c.get("fix", {})}
    W2 = []
    for t, x in W:
        core = x.strip(",.?!"); tail = x[len(core):] if x.startswith(core) else ""
        if W2 and (core.startswith("-") or core in ("%", "'s")):   # whisper splits "clear -cut", "50 %"
            W2[-1] = (W2[-1][0], W2[-1][1] + (core if core != "%" else "%") + tail); continue
        if W2 and (W2[-1][1].strip(",.?!") + " " + core) in fx:
            W2[-1] = (W2[-1][0], fx[W2[-1][1].strip(",.?!") + " " + core] + tail); continue
        W2.append((t, fx.get(core, core) + tail if core in fx else x))
    W = W2
    parts, words, off = [], [], 0.0
    for i, (a, b) in enumerate(c["pieces"]):
        f = f"{work}/p{i}.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(a), "-to", str(b), "-i", c["src"], "-af",
                        "afade=t=in:d=0.05,afade=t=out:st=%.2f:d=0.12" % (b - a - 0.12), "-ar", "44100", "-ac", "2", f], check=True)
        parts.append(f)
        for t, x in W:
            if a <= t < b: words.append((off + t - a, x))
        off += b - a + GAP
    if words: words[0] = (words[0][0], words[0][1][:1].upper() + words[0][1][1:])
    dur = off - GAP; total = dur + END
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", str(GAP), f"{work}/gap.wav"], check=True)
    open(f"{work}/list.txt", "w").write("".join(f"file '{p}'\nfile '{work}/gap.wav'\n" for p in parts))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", f"{work}/list.txt", "-af",
                    "loudnorm=I=-15:TP=-1.5,apad=pad_dur=%.2f" % END, "-t", str(total), f"{work}/audio.m4a"], check=True)
    chunks, cur = [], []
    for t, x in words:
        cur.append((t, x))
        if len(cur) >= 4 or (x.endswith((".", "?", "!")) and x not in ("Dr.", "Mr.", "Mrs.")) or x.endswith(",") and len(cur) >= 2:
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    ev = []
    for ci, ch in enumerate(chunks):
        end = chunks[ci + 1][0][0] if ci + 1 < len(chunks) else dur
        end = min(end, ch[-1][0] + 1.2)
        for wi, (t, x) in enumerate(ch):
            e = ch[wi + 1][0] if wi + 1 < len(ch) else end
            txt = " ".join(("{\\c&H00D7FF&}" + y + "{\\c&HFFFFFF&}") if j == wi else y for j, (_, y) in enumerate(ch))
            ev.append(f"Dialogue: 1,{ts(t)},{ts(e)},Cap,,0,0,0,,{{\\pos(540,1520)}}{txt}")
    hdr = open(os.path.join(HERE, "spin_style.ass")).read()
    sub = c["talk"] + (f" · Big Book p. {c['page']}" if c.get("page") else "")
    fixed = [f"Dialogue: 0,{ts(0)},{ts(dur)},Title,,0,0,0,,JOE & CHARLIE",
             f"Dialogue: 0,{ts(0)},{ts(dur)},Sub,,0,0,0,,{sub}",
             f"Dialogue: 0,{ts(0)},{ts(dur)},Foot,,0,0,0,,Jaywalker's Big Book Study\\Nrecoverymisfits.org",
             f"Dialogue: 0,{ts(dur)},{ts(total)},End1,,0,0,0,,{{\\pos(540,820)\\fad(250,0)}}JAYWALKER'S\\NBIG BOOK STUDY",
             f"Dialogue: 0,{ts(dur)},{ts(total)},End2,,0,0,0,,{{\\pos(540,1130)\\fad(250,0)}}Step {c.get('step', 1)} · {c.get('month', 'January')}\\N\\Nrecoverymisfits.org"]
    open(f"{work}/subs.ass", "w").write(hdr + "\n".join(fixed + ev) + "\n")
    N = int(total * FPS) + 1
    vf = (f"scale=1188:2112,zoompan=z='1+0.06*on/{N}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={N}:s=1080x1920:fps={FPS},"
          "drawbox=x=0:y=0:w=1080:h=300:color=black@0.5:t=fill,drawbox=x=0:y=1760:w=1080:h=160:color=black@0.55:t=fill,"
          f"drawbox=x=0:y=0:w=1080:h=1920:color=black@0.82:t=fill:enable='gte(t,{dur:.2f})',"
          f"ass={work}/subs.ass:fontsdir={HERE},format=yuv420p")
    out = os.path.join(outdir, f"Joe and Charlie Part {c['part']:02d} {c['day']}.mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS), "-i", IMG, "-i", f"{work}/audio.m4a", "-vf", vf,
                    "-t", str(total), "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-c:a", "aac", "-b:a", "160k",
                    "-movflags", "+faststart", "-shortest", out], check=True)
    return out, dur, total, " ".join(x for _, x in words)


if __name__ == "__main__":
    clips = json.load(open(sys.argv[1])); outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
    for c in clips:
        print(build(c, outdir)[:3], flush=True)
