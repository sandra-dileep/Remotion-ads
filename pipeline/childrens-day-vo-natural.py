"""
Natural Hindi narration for the Children's Day ad with AI4Bharat Indic Parler-TTS (Apache-2.0).

For every line in src/childrens-day/hindi/script.ts it renders several takes from a written voice
direction, trims and levels them, transcribes each take with Whisper (Hindi) and keeps the one whose
words match the script best at a natural length. Output: public/childrens-day/vo/hindi-natural/
(<id>.wav, takes/<id>-<n>.wav for auditioning, lines.json in the same shape as the Edge VO).

    .tts-venv/bin/python pipeline/childrens-day-vo-natural.py            all lines
    .tts-venv/bin/python pipeline/childrens-day-vo-natural.py H5 H6      just these
"""
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
import torch
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer, pipeline, set_seed

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "childrens-day", "vo", "hindi-natural")
TAKES = int(os.environ.get("TAKES", "4"))

VOICE = (
    "Divya speaks in a warm, gentle and caring voice, like a mother talking to her family, "
    "with natural expression and soft emotion, at a moderate, unhurried pace with natural pauses. "
    "The recording is very clear and close-sounding, with no background noise."
)
# a brighter read for the greeting and the call to action
VOICE_BRIGHT = (
    "Divya speaks in a warm, cheerful and happy voice, with joyful expression, at a moderate pace. "
    "The recording is very clear and close-sounding, with no background noise."
)


def read_lines():
    src = open(os.path.join(ROOT, "src", "childrens-day", "hindi", "script.ts"), encoding="utf8").read()
    return [(m.group(1), m.group(2)) for m in re.finditer(r'\{ id: "(H\d+)", at: [\d.]+, text: "([^"]+)"', src)]


def norm(t):
    return re.sub(r"[^ऀ-ॿ]", "", t).replace("़", "")


def cer(a, b):
    a, b = norm(a), norm(b)
    d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        prev, d[0] = d[0], i
        for j, cb in enumerate(b, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (ca != cb))
    return d[len(b)] / max(1, len(b))


def trim(x, sr, thresh_db=-42, pad=0.06):
    env = np.convolve(np.abs(x), np.ones(int(0.02 * sr)) / int(0.02 * sr), mode="same")
    on = np.where(20 * np.log10(env + 1e-9) > thresh_db)[0]
    if not len(on):
        return x
    a, b = max(0, on[0] - int(pad * sr)), min(len(x), on[-1] + int(pad * sr))
    y = x[a:b].copy()
    f = int(0.01 * sr)
    y[:f] *= np.linspace(0, 1, f)
    y[-f:] *= np.linspace(1, 0, f)
    return y


def level(x, target_db=-20.0):
    rms = np.sqrt(np.mean(x**2)) + 1e-9
    y = x * 10 ** ((target_db - 20 * np.log10(rms)) / 20)
    peak = np.max(np.abs(y))
    return y / peak * 0.89 if peak > 0.89 else y


def main():
    only = sys.argv[1:]
    lines = [l for l in read_lines() if not only or l[0] in only]
    os.makedirs(os.path.join(OUT, "takes"), exist_ok=True)
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    dtype = torch.float16 if dev == "cuda" else torch.float32
    print(f"device {dev} {dtype}", flush=True)
    model = ParlerTTSForConditionalGeneration.from_pretrained("ai4bharat/indic-parler-tts", torch_dtype=dtype).to(dev)
    tok = AutoTokenizer.from_pretrained("ai4bharat/indic-parler-tts")
    dtok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
    sr = model.config.sampling_rate
    asr = pipeline("automatic-speech-recognition", model="openai/whisper-small", device=-1)

    meta_path = os.path.join(OUT, "lines.json")
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for lid, text in lines:
        desc = VOICE_BRIGHT if lid in ("H7", "H9") else VOICE
        spoken = text.replace("...", ",")
        d = dtok(desc, return_tensors="pt").to(dev)
        p = tok(spoken, return_tensors="pt").to(dev)
        best = None
        for n in range(TAKES):
            set_seed(1000 + n)
            with torch.no_grad():
                g = model.generate(input_ids=d.input_ids, attention_mask=d.attention_mask, prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask, do_sample=True, temperature=0.9)
            x = level(trim(g.to(torch.float32).cpu().numpy().squeeze(), sr))
            take = os.path.join(OUT, "takes", f"{lid}-{n + 1}.wav")
            sf.write(take, x, sr)
            heard = asr({"raw": x.astype(np.float32), "sampling_rate": sr}, generate_kwargs={"language": "hindi", "task": "transcribe"})["text"]
            err = cer(heard, text)
            dur = len(x) / sr
            # words per second for natural Hindi narration ~1.8-3.2; penalise rushed or dragged takes
            wps = len(text.split()) / dur
            pace = 0 if 1.6 <= wps <= 3.4 else 0.15
            score = err + pace
            print(f"{lid} take {n + 1}: {dur:.2f}s cer {err:.2f} wps {wps:.1f}  heard: {heard.strip()}", flush=True)
            if best is None or score < best[0]:
                best = (score, x, n + 1, dur, err)
        score, x, n, dur, err = best
        sf.write(os.path.join(OUT, f"{lid}.wav"), x, sr)
        meta[lid] = {"words": [], "durationSec": round(dur + 0.1, 3), "take": n, "cer": round(err, 3)}
        print(f"==> {lid}: take {n}, {dur:.2f}s, cer {err:.2f}  {text}", flush=True)
        json.dump(meta, open(meta_path, "w"), ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
