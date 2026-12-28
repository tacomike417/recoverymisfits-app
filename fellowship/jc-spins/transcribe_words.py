"""Word timings for make_spins.py: python3 transcribe_words.py talk.mp3 words.txt  (faster-whisper, free, runs locally).
Writes one "seconds word" per line, plus words.txt.seg with [m:ss] segment lines for reading."""
import sys
from faster_whisper import WhisperModel
m = WhisperModel("base.en", device="cpu", compute_type="int8")
segs, _ = m.transcribe(sys.argv[1], vad_filter=True, word_timestamps=True)
with open(sys.argv[2], "w") as f, open(sys.argv[2] + ".seg", "w") as g:
    for s in segs:
        g.write(f"[{int(s.start // 60)}:{int(s.start % 60):02d}] {s.text.strip()}\n")
        for w in s.words:
            f.write(f"{w.start:.2f} {w.word.strip()}\n")
