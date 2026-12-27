import sys
from faster_whisper import WhisperModel
m=WhisperModel("base.en",device="cpu",compute_type="int8")
segs,_=m.transcribe(sys.argv[1],vad_filter=True)
with open(sys.argv[2],"w") as f:
    for s in segs:
        f.write(f"[{int(s.start//60)}:{int(s.start%60):02d}] {s.text.strip()}\n")
