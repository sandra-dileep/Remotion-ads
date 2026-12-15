"""
Erases the pink instant camera from the gift reference reel (references/christmas/Video-97879.mp4) so a phone can
sit on the wagon instead. The camera is found by colour per frame, replaced with a clean background plate (first
frame, before the camera arrives) and its position is saved for the phone overlay.

  python3 pipeline/christmas-clean-gift.py
  -> public/christmas/ref/gift-clean.mp4   src/christmas/giftTrack.json
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "references/christmas/Video-97879.mp4"
OUT = ROOT / "public/christmas/ref/gift-clean.mp4"
TRACK = ROOT / "src/christmas/giftTrack.json"
W, H, FPS = 720, 1280, 30
START, DUR = 1.0, 6.0

def hsv(a):
    x = a.astype(np.float32) / 255
    r, g, b = x[..., 0], x[..., 1], x[..., 2]
    mx, mn = x.max(-1), x.min(-1)
    d = mx - mn + 1e-9
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    return h, d / (mx + 1e-9), mx

def pink_mask(a):
    h, s, v = hsv(a)
    m = ((h > 0.93) | (h < 0.045)) & (s > 0.09) & (s < 0.5) & (v > 0.55)
    m = ndi.binary_opening(m, iterations=1)
    lab, n = ndi.label(m)
    if n == 0:
        return m
    sizes = ndi.sum(m, lab, range(1, n + 1))
    m = np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz > 800])
    m = ndi.binary_closing(m, iterations=6)
    m = ndi.binary_fill_holes(m)
    # shaded / bounce-lit camera parts: darker mauve-pink next to the bright body
    loose = ((h > 0.90) | (h < 0.04)) & (s > 0.07) & (s < 0.6) & (v > 0.22)
    near = ndi.binary_dilation(m, iterations=40)
    extra = ndi.binary_opening(loose & near, iterations=2)
    m = ndi.binary_closing(m | extra, iterations=8)
    m = ndi.binary_fill_holes(m)
    # pale pink-white highlights, strap and rim glints right around the camera
    glint = ((h > 0.9) | (h < 0.04)) & (s > 0.05) & (s < 0.4) & (v > 0.6) & ndi.binary_dilation(m, iterations=45)
    m = m | ndi.binary_dilation(glint, iterations=3)
    # its soft reflection in the floor (mirror of the body about the floor line)
    body = m.copy(); body[900:] = False
    refl = np.zeros_like(m)
    ys = np.arange(H); src = np.clip(2 * 895 - ys, 0, H - 1)
    refl = body[src, :] & (ys[:, None] > 900)
    refl = ndi.binary_dilation(refl, iterations=30)
    return m | refl

def read_frames(ss, t):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(ss), "-t", str(t), "-i", str(SRC), "-vf", f"scale={W}:{H},fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    size = W * H * 3
    while True:
        buf = p.stdout.read(size)
        if len(buf) < size:
            break
        yield np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    p.wait()

plate = next(read_frames(0.1, 0.2)).copy()
enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", str(OUT)], stdin=subprocess.PIPE)
frames = []
for i, fr in enumerate(read_frames(START, DUR)):
    m = pink_mask(fr)
    body = m.copy(); body[900:] = False  # camera body only, not its floor reflection
    ys, xs = np.where(body)
    if len(xs) > 3000:
        frames.append({"xr": int(np.percentile(xs, 99.5)), "yb": int(np.percentile(ys, 99.5)), "xl": int(np.percentile(xs, 0.5)), "vis": True})
    else:
        frames.append({"xr": -1, "yb": 0, "xl": -1, "vis": False})
    alpha = ndi.gaussian_filter(ndi.binary_dilation(m, iterations=10).astype(np.float32), 3)[..., None]
    out = (plate * alpha + fr * (1 - alpha)).astype(np.uint8)
    enc.stdin.write(out.tobytes())
    if i % 30 == 0:
        print("frame", i, file=sys.stderr)
enc.stdin.close(); enc.wait()
TRACK.write_text(json.dumps({"fps": FPS, "start": START, "width": W, "height": H, "frames": frames}))
print("frames", len(frames), "visible", sum(f["vis"] for f in frames))
