import plan, subprocess, os
from PIL import Image, ImageDraw, ImageFont
A="/home/claude/recoverymisfits-app/assets/house/wildbill/"
BG=[(A+"hero.webp",.5),(A+"posts/fun1.webp",.55),(A+"posts/fun2.webp",.33),(A+"posts/fun3.webp",.52),(A+"posts/fun4.webp",.42)]
MUS=["lighthouse","steady","anchor","home","daylight","calm","peace","serenity","grace","roots","warm"]
M="/home/claude/recoverymisfits-app/assets/spin-music/"
BANG=ImageFont.truetype("/home/claude/samp/page/bangers-400.ttf",96)
Q=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf",62)
S=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf",40)
U=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf",34)
GOLD=(242,181,82)
def wrap(t,f,w):
    out=[];cur=""
    for x in t.split():
        tr=(cur+" "+x).strip()
        if f.getlength(tr)>w and cur: out.append(cur);cur=x
        else: cur=tr
    return out+[cur]
for i,(pg,q) in enumerate(plan.BILL):
    n=i+1; bgp,fx=BG[i%5]
    im=Image.open(bgp).convert("RGB"); w,h=im.size
    s=1920/h*1.12; im=im.resize((int(w*s),int(h*s)),Image.LANCZOS)
    W,H=im.size; x=int(max(0,min(W-1080,W*fx-540))); y=0
    im=im.crop((x,y,x+1080,y+1920)); im.save(f"bill/bg{n:02d}.jpg",quality=92)
    ov=Image.new("RGBA",(1080,1920),(0,0,0,0)); d=ImageDraw.Draw(ov)
    for yy in range(800,1920):  # dark fade at the bottom
        a=int(min(225,(yy-800)/700*225)); d.line([(0,yy),(1080,yy)],fill=(0,0,0,a))
    for yy in range(0,260):
        a=int((260-yy)/260*150); d.line([(0,yy),(1080,yy)],fill=(0,0,0,a))
    t="WILD BILL"; tw=BANG.getlength(t); d.text(((1080-tw)/2+4,74),t,font=BANG,fill=(0,0,0,255)); d.text(((1080-tw)/2,70),t,font=BANG,fill=GOLD)
    lines=wrap("\u201c"+q+"\u201d",Q,920); lh=86
    y0=1920-260-len(lines)*lh-70
    for k,l in enumerate(lines):
        lw=Q.getlength(l); d.text(((1080-lw)/2+3,y0+k*lh+3),l,font=Q,fill=(0,0,0,200)); d.text(((1080-lw)/2,y0+k*lh),l,font=Q,fill=(255,255,255))
    src=f"Big Book, p. {pg}"; sw=S.getlength(src); d.text(((1080-sw)/2,y0+len(lines)*lh+26),src,font=S,fill=GOLD)
    u="recoverymisfits.org"; uw=U.getlength(u); d.text(((1080-uw)/2,1920-120),u,font=U,fill=(224,189,106))
    ov.save(f"bill/ov{n:02d}.png")
    mus=M+MUS[i%len(MUS)]+".mp3"
    cmd=["ffmpeg","-v","error","-y","-loop","1","-i",f"bill/bg{n:02d}.jpg","-loop","1","-i",f"bill/ov{n:02d}.png","-i",mus,
     "-filter_complex","[0]scale=1188:2112,zoompan=z='1+0.0006*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30[b];[1]format=rgba,fade=in:st=0.4:d=0.8:alpha=1[o];[b][o]overlay,format=yuv420p[v];[2]volume=0.55,afade=out:st=10:d=2[a]",
     "-map","[v]","-map","[a]","-t","12","-c:v","libx264","-preset","veryfast","-crf","21","-c:a","aac","-b:a","128k","-movflags","+faststart",f"bill/wildbill-{n:02d}.mp4"]
    subprocess.run(cmd,check=True)
    print(n,end=" ",flush=True)
