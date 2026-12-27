import subprocess, os
SRC='/mnt/user-data/uploads/Downloads/joeandcharlie10.mp3'
W=[l.split(' ',1) for l in open('/home/claude/jc/w10.txt').read().split('\n') if ' ' in l]
W=[(float(t),x) for t,x in W]
pieces=[(0.5,20.6),(53.0,60.7),(108.05,130.3)]
GAP=0.35; out='/home/claude/jc/reel'
# audio
parts=[];words=[];off=0.0
for i,(a,b) in enumerate(pieces):
    f=f'{out}/p{i}.wav'
    subprocess.run(['ffmpeg','-y','-v','error','-ss',str(a),'-to',str(b),'-i',SRC,'-af','afade=t=in:d=0.05,afade=t=out:st=%.2f:d=0.12'%(b-a-0.12),'-ar','44100','-ac','2',f],check=True)
    parts.append(f)
    for t,x in W:
        if a<=t<b: words.append((off+t-a,x))
    off+=b-a+GAP
dur=off-GAP; END=3.0; total=dur+END
open(f'{out}/list.txt','w').write(''.join(f"file '{p}'\nfile '{out}/gap.wav'\n" for p in parts))
subprocess.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-t',str(GAP),f'{out}/gap.wav'],check=True)
subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',f'{out}/list.txt','-af','loudnorm=I=-15:TP=-1.5,apad=pad_dur=%.2f'%END,'-t',str(total),f'{out}/audio.m4a'],check=True)
# captions: chunks of up to 4 words, break at sentence end
def ts(s):
    h=int(s//3600);m=int(s%3600//60);return f"{h}:{m:02d}:{s%60:05.2f}"
chunks=[];cur=[]
for i,(t,x) in enumerate(words):
    cur.append((t,x))
    if len(cur)>=4 or x.endswith(('.','?','!')) or x.endswith(',') and len(cur)>=2:
        chunks.append(cur);cur=[]
if cur: chunks.append(cur)
ev=[]
for ci,c in enumerate(chunks):
    end=chunks[ci+1][0][0] if ci+1<len(chunks) else dur
    end=min(end,c[-1][0]+1.2)
    for wi,(t,x) in enumerate(c):
        e=c[wi+1][0] if wi+1<len(c) else end
        txt=' '.join(('{\\c&H00D7FF&}'+y+'{\\c&HFFFFFF&}') if j==wi else y for j,(_,y) in enumerate(c))
        ev.append(f"Dialogue: 1,{ts(t)},{ts(e)},Cap,,0,0,0,,{txt}")
hdr=f"""[Script Info]
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Poppins ExtraBold,84,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,0,0,1,7,3,5,70,70,0,1
Style: Title,Bangers,128,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,0,0,0,0,100,100,3,0,1,8,4,8,40,40,90,1
Style: Sub,Poppins ExtraBold,46,&H0000D7FF,&H00FFFFFF,&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,5,2,8,40,40,240,1
Style: Foot,Poppins ExtraBold,38,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,5,2,2,40,40,70,1
Style: End1,Bangers,110,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,0,0,0,0,100,100,3,0,1,8,4,5,40,40,0,1
Style: End2,Poppins ExtraBold,52,&H0000D7FF,&H00FFFFFF,&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,6,2,5,40,40,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
fixed=[f"Dialogue: 0,{ts(0)},{ts(dur)},Title,,0,0,0,,JOE & CHARLIE",
 f"Dialogue: 0,{ts(0)},{ts(dur)},Sub,,0,0,0,,There Is a Solution · Big Book p. 17",
 f"Dialogue: 0,{ts(0)},{ts(dur)},Foot,,0,0,0,,Jaywalker's Big Book Study\\Nrecoverymisfits.org",
 f"Dialogue: 0,{ts(dur)},{ts(total)},End1,,0,0,0,,{{\\pos(540,820)\\fad(250,0)}}JAYWALKER'S\\NBIG BOOK STUDY",
 f"Dialogue: 0,{ts(dur)},{ts(total)},End2,,0,0,0,,{{\\pos(540,1130)\\fad(250,0)}}Step 1 · January\\N\\Nrecoverymisfits.org"]
cap_y=[e.replace('Cap,,0,0,0,,','Cap,,0,0,0,,{\\pos(540,1520)}') for e in ev]
open(f'{out}/subs.ass','w').write(hdr+'\n'.join(fixed+cap_y)+'\n')
# video: slow zoom on still, darken top/bottom, dark end card
img='/home/claude/work/trailer/src/s-wwjcd2.png'
fps=30;N=int(total*fps)+1
vf=(f"scale=1188:2112,zoompan=z='1+0.06*on/{N}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={N}:s=1080x1920:fps={fps},"
    "drawbox=x=0:y=0:w=1080:h=300:color=black@0.5:t=fill,drawbox=x=0:y=1760:w=1080:h=160:color=black@0.55:t=fill,"
    f"drawbox=x=0:y=0:w=1080:h=1920:color=black@0.82:t=fill:enable='gte(t,{dur:.2f})',"
    f"ass={out}/subs.ass:fontsdir=/home/claude/jc/fonts,format=yuv420p")
subprocess.run(['ffmpeg','-y','-v','error','-loop','1','-framerate',str(fps),'-i',img,'-i',f'{out}/audio.m4a','-vf',vf,'-t',str(total),
 '-c:v','libx264','-preset','veryfast','-crf','21','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',f'{out}/jc-day1-sample.mp4'],check=True)
print(dur,total)
