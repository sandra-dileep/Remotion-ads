"""
Synthesises two original Christmas arrangements of public-domain carols (no samples, no licence needed):
  upbeat.wav  'Jingle Bells' (J. Pierpont, 1857)  celesta + sleigh bells + warm pad, 132 bpm
  dreamy.wav  'Silent Night' (F. Gruber, 1818)    music box + soft pad, 66 bpm, 3/4
  python3 pipeline/christmas-music.py  -> public/christmas/music/
"""
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
N = {"C":0,"D":2,"E":4,"F":5,"G":7,"A":9,"B":11}
def hz(name):
    k = N[name[0]] + 12 * (int(name[-1]) - 4) - 9
    return 440 * 2 ** (k / 12)
def bell(f, dur, amp=1.0, decay=1.6):
    t = np.arange(int(SR * dur)) / SR
    y = sum(a * np.sin(2*np.pi*f*r*t) * np.exp(-t*d) for r, a, d in [(1,1,decay),(2,.45,decay*1.6),(3,.2,decay*2.4),(4.2,.12,decay*3.5),(5.4,.05,decay*4)])
    y *= np.minimum(1, t*400)
    return amp * y
def pad(freqs, dur, amp=.12):
    t = np.arange(int(SR * dur)) / SR
    y = sum(np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*2*t+1) + .15*np.sin(2*np.pi*f*3*t) for f in freqs) / len(freqs)
    env = np.minimum(1, t/0.25) * np.minimum(1, (dur-t)/0.35)
    return amp * y * env
def jingle(t0, buf, amp):
    n = int(SR*.14); noise = np.random.randn(n)
    sos = butter(4, [5200, 9500], "bandpass", fs=SR, output="sos")
    y = sosfilt(sos, noise) * np.exp(-np.arange(n)/SR*28)
    i = int(t0*SR); buf[i:i+n] += amp*y[:max(0, min(n, len(buf)-i))]
def place(buf, y, t0):
    i = int(t0*SR); n = min(len(y), len(buf)-i)
    if n > 0: buf[i:i+n] += y[:n]
def reverb(x, wet=.28, sec=2.2):
    n = int(SR*sec); ir = np.random.randn(n) * np.exp(-np.arange(n)/SR*2.6)
    sos = butter(2, 5500, "low", fs=SR, output="sos"); ir = sosfilt(sos, ir)
    w = fftconvolve(x, ir)[:len(x)]; w /= np.abs(w).max() + 1e-9
    return x*(1-wet) + w*wet*np.abs(x).max()
def finish(x, name, total):
    x = x[:int(SR*total)]
    t = np.arange(len(x))/SR
    x = x * np.minimum(1, t/0.3) * np.minimum(1, (total-t)/1.5)
    x = x / np.abs(x).max() * 0.5
    st = np.stack([x, np.roll(x, 90)], 1)  # slight width
    wavfile.write(f"public/christmas/music/{name}.wav", SR, (st*32767).astype(np.int16))
    print(name, round(len(x)/SR,1), "s")

np.random.seed(3)
# ---- Jingle Bells
bpm = 132; b = 60/bpm
mel = [("E4",1),("E4",1),("E4",2),("E4",1),("E4",1),("E4",2),("E4",1),("G4",1),("C4",1.5),("D4",.5),("E4",4),
       ("F4",1),("F4",1),("F4",1.5),("F4",.5),("F4",1),("E4",1),("E4",1),("E4",.5),("E4",.5),("E4",1),("D4",1),("D4",1),("E4",1),("D4",2),("G4",2)]
chords = [("C3",["C4","E4","G4"]),("C3",["C4","E4","G4"]),("C3",["C4","E4","G4"]),("C3",["C4","E4","G4"]),("F3",["C4","F4","A4"]),("C3",["C4","E4","G4"]),("G3",["B3","D4","G4"]),("G3",["B3","D4","G4"])]
loop = 32*b; total = 34
x = np.zeros(int(SR*(total+3)))
for rep in range(int(total/loop)+1):
    o = rep*loop; t = 0
    for n, d in mel:
        place(x, bell(hz(n)*2, d*b*1.6, .8, 2.2), o+t*b); t += d
    for i, (bass, ch) in enumerate(chords):
        place(x, pad([hz(c) for c in ch], 4*b, .10), o+i*4*b)
        place(x, bell(hz(bass), 1.2, .55, 3), o+i*4*b); place(x, bell(hz(bass), 1.0, .4, 3), o+i*4*b+2*b)
    for k in range(64): jingle(o + k*b/2, x, .16 if k % 2 == 0 else .09)
finish(reverb(x, .22), "upbeat", total)

# ---- Silent Night (3/4)
b = 60/66
S = [("G4",1.5),("A4",.5),("G4",1),("E4",3),("G4",1.5),("A4",.5),("G4",1),("E4",3),("D5",2),("D5",1),("B4",3),("C5",2),("C5",1),("G4",3),
     ("A4",2),("A4",1),("C5",1.5),("B4",.5),("A4",1),("G4",1.5),("A4",.5),("G4",1),("E4",3),("A4",2),("A4",1),("C5",1.5),("B4",.5),("A4",1),("G4",1.5),("A4",.5),("G4",1),("E4",3),
     ("D5",2),("D5",1),("F5",1.5),("D5",.5),("B4",1),("C5",3),("E5",3),("C5",1),("G4",1),("E4",1),("G4",1.5),("F4",.5),("D4",1),("C4",3)]
CH = [["C3","G3","E4"]]*2 + [["G3","B3","D4"],["C3","G3","E4"]] + [["F3","C4","A4"],["C3","G3","E4"],["F3","C4","A4"],["C3","G3","E4"],["G3","B3","D4"],["C3","G3","E4"],["F3","C4","A4"],["C3","G3","E4"]]
total = 34
x = np.zeros(int(SR*(total+4))); t = 0
for n, d in S:
    place(x, bell(hz(n)*2, d*b*1.8 + .6, .85, 1.5), t*b); t += d
for i, ch in enumerate(CH):
    place(x, pad([hz(c) for c in ch], 3*b, .11), i*3*b)
    place(x, bell(hz(ch[0]), 2.4, .5, 1.6), i*3*b)
finish(reverb(x, .38, 2.8), "dreamy", total)
