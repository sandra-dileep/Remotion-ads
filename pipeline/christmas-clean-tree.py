"""
Removes the food (donuts, cookies, gingerbread, chocolate sticks) from the tree flat-lay reference clip
(public/christmas/ref/tree.mp4 = references/christmas/Video-14782.mp4 sped up) and tracks where each of the six
items is every frame, so polaroids can take their place. Box, tree outline and garlands stay untouched.

  python3 pipeline/christmas-clean-tree.py
  -> public/christmas/ref/tree-clean.mp4   src/christmas/treeTrack.json
"""
import json, os, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/christmas/ref/tree.mp4"
PLATE = np.array(Image.open(ROOT / "public/christmas/ref/flat-plate.png").convert("RGB")).astype(np.float32)
OUT = ROOT / "public/christmas/ref/tree-clean.mp4"
TRACK = ROOT / "src/christmas/treeTrack.json"
W, H, FPS, USE = 720, 1280, 30, 7.0

def hsv(a):
    x = a.astype(np.float32) / 255
    r, g, b = x[..., 0], x[..., 1], x[..., 2]
    mx, mn = x.max(-1), x.min(-1)
    d = mx - mn + 1e-9
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    return h, d / (mx + 1e-9), mx

def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r

D10, D3 = disk(10), disk(3)
yy, xx = np.mgrid[0:H, 0:W]
KEEP = (yy > 905) | ((yy < 130) & (xx > 520)) | ((yy < 205) & (xx < 260))

D9 = disk(9)
D15 = disk(15)
def keep_big(m, minsz):
    lab, n = ndi.label(m)
    if not n: return m
    sz = ndi.sum(m, lab, range(1, n + 1))
    return np.isin(lab, [i + 1 for i, z in enumerate(sz) if z > minsz])

def masks(fr):
    h, s, v = hsv(fr)
    green = (h > 0.27) & (h < 0.52) & (s > 0.10)
    redpure = ((h < 0.03) | (h > 0.96)) & (s > 0.6)
    fg = ~green & ~KEEP
    fg = ndi.binary_closing(fg, structure=D3) & ~KEEP
    thick = ndi.binary_opening(fg & ~redpure, structure=D9) | ndi.binary_opening(ndi.binary_fill_holes(fg & redpure), structure=D15)
    thick = keep_big(ndi.binary_fill_holes(ndi.binary_closing(thick, structure=D3)), 1500)
    return thick

def read_frames():
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-t", str(USE), "-i", str(SRC), "-vf", f"scale={W}:{H},fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    size = W * H * 3
    while True:
        b = p.stdout.read(size)
        if len(b) < size: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    p.wait()

enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", str(OUT)], stdin=subprocess.PIPE)
blobs = []
for i, fr in enumerate(read_frames()):
    thick = masks(fr) if i >= 48 else np.zeros((H, W), bool)
    m = ndi.binary_dilation(thick, iterations=12)
    a = ndi.gaussian_filter(m.astype(np.float32), 2.0)[..., None]
    # paper colour = smooth quadratic surface fitted to the plain green paper pixels (no food, lines, branches)
    hh, ss, vv = hsv(fr[::6, ::6])
    paper = (hh > 0.3) & (hh < 0.5) & (ss > 0.3) & (vv > 0.35) & ~ndi.binary_dilation(m[::6, ::6], iterations=5)
    ys_, xs_ = np.nonzero(paper)
    X = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)
    A = X(xs_ * 6 / W, ys_ * 6 / H)
    coef = np.linalg.lstsq(A, fr[::6, ::6][paper].astype(np.float64), rcond=None)[0]
    gy, gx = np.mgrid[0:H, 0:W]
    fill = np.clip(X(gx / W, gy / H) @ coef, 0, 255).astype(np.float32)
    enc.stdin.write((fill * a + fr * (1 - a)).astype(np.uint8).tobytes())
    lab, n = ndi.label(thick)
    cs = []
    for k in range(1, n + 1):
        ys, xs = np.nonzero(lab == k)
        ev = np.linalg.eigvalsh(np.cov(np.stack([xs, ys])))
        cs.append((float(xs.mean()), float(ys.mean()), float(len(xs)), float(np.sqrt(ev[1] / max(ev[0], 1e-6)))))
    blobs.append(cs)
    if i % 30 == 0: print("frame", i, len(cs), file=sys.stderr)
enc.stdin.close(); enc.wait()

# ---- track the six items: anchor on the settled tree, follow blobs backwards
items = lambda cs: [c for c in cs if c[3] < 3.6 and c[2] < 22000 and c[2] > 6000]
END = int(os.environ.get('END', 135))
final = sorted(items(blobs[END]), key=lambda c: (round(c[1] / 60), c[0]))
print("settled items", len(final), [(round(c[0]),round(c[1]),int(c[2]),round(c[3],1)) for c in blobs[END]], file=sys.stderr)
pos = [[(c[0], c[1]) for c in final]]
cur = [(c[0], c[1]) for c in final]
from scipy.optimize import linear_sum_assignment
seen = [True] * len(final)
for i in range(END - 1, -1, -1):
    cand = [(c[0], c[1]) for c in items(blobs[i])]
    nxt = list(cur)
    ok = [False] * len(cur)
    if cand:
        cost = np.array([[np.hypot(a[0] - b[0], a[1] - b[1]) for b in cand] for a in cur])
        for r, c in zip(*linear_sum_assignment(cost)):
            if cost[r, c] < 170: nxt[r] = cand[c]; ok[r] = True
    cur = nxt
    pos.append(list(cur))
pos = pos[::-1]  # frame order 0..END
first = [next((i for i in range(END + 1) if True), 0)]
track = [[{"x": round(p[0], 1), "y": round(p[1], 1)} for p in fr] for fr in pos]
json.dump({"fps": FPS, "w": W, "h": H, "items": len(final), "frames": track}, open(TRACK, "w"))
print("frames", len(blobs))
