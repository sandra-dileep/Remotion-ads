"""
Splits the supplied ElevenLabs take of the gift-cart voice-over (references/christmas/misc/voiceovers, English) into one clip per
sentence, so each sentence can be placed on its scene, and writes their word timings into public/christmas/vo/en/lines.json as P0..P4.
Word timings come from a local speech-to-text pass (faster-whisper) saved in transcript.json next to the audio.

  python3 pipeline/christmas-vo-eleven.py <take.mp3> <transcript.json> [lang=en] [sentences.json]
For Hindi the speech-to-text spelling is only phonetic, so sentences.json holds the five correct sentences; their words are spread over each
sentence's span by character length.
"""
import json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]); TR = json.load(open(sys.argv[2]))
LANG = sys.argv[3] if len(sys.argv) > 3 else "en"
TEXTS = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else None
words = TR["words"]
OUT = ROOT / f"public/christmas/vo/{LANG}"
# sentences end at a word with final punctuation
sent, cur = [], []
for w in words:
    cur.append(w)
    if w["word"][-1] in ".!?":
        sent.append(cur); cur = []
if cur: sent.append(cur)
assert len(sent) == 5, len(sent)
lines = json.load(open(OUT / "lines.json"))
prev_end = 0.0
for i, ws in enumerate(sent):
    a = max(prev_end, ws[0]["start"] - 0.06)
    nxt = sent[i + 1][0]["start"] if i + 1 < len(sent) else 1e9
    b = min(ws[-1]["end"] + 0.12, nxt - 0.01)
    prev_end = b
    f = OUT / f"P{i}.mp3"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", str(SRC), "-c:a", "libmp3lame", "-b:a", "128k", "-af", "afade=t=in:d=0.02,afade=t=out:st=%.3f:d=0.05" % max(0, b - a - 0.05), str(f)], check=True)
    if TEXTS:
        toks = TEXTS[i].split()
        t0, t1 = ws[0]["start"], ws[-1]["end"]
        total = sum(len(t) for t in toks); acc = 0; wl = []
        for t in toks:
            s0 = t0 + (t1 - t0) * acc / total; acc += len(t); wl.append({"word": t, "start": round(s0 - a, 3), "end": round(t0 + (t1 - t0) * acc / total - a, 3)})
    else:
        wl = [{"word": w["word"], "start": round(w["start"] - a, 3), "end": round(w["end"] - a, 3)} for w in ws]
    lines[f"P{i}"] = {"durationSec": round(b - a, 3), "words": wl}
    print(f"P{i}", round(a, 2), round(b, 2), " ".join(w["word"] for w in ws))
json.dump(lines, open(OUT / "lines.json", "w"), ensure_ascii=False)
