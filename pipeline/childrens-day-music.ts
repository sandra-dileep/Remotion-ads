/**
 * Original, royalty-free score for "Every Dream Starts Small": a gentle music box + ukulele piece in
 * C major, 96 bpm. Sections follow the ad: music box alone for the hook, ukulele / bass / shaker join
 * for the dreams and demo, fullest for the family and salute, then a soft final chord.
 *
 *   npx tsx pipeline/childrens-day-music.ts
 *   -> public/childrens-day/music/kids-hero.wav, kids-short.wav
 */
import { writeFileSync } from "node:fs";
import path from "node:path";

const SR = 44100;
const BPM = 96;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

/** Section boundaries (seconds) for each cut: when instruments enter and when the ending starts. */
const CUTS = {
  hero: { full: 4.5, warm: 20.6, ending: 28.0, total: 33.6 },
  short: { full: 3.5, warm: 12.0, ending: 15.8, total: 20.2 },
};

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const C4 = 60;

// I - V - vi - IV in C, one chord per bar
const CHORDS = [
  { root: C4, notes: [0, 4, 7] },
  { root: C4 + 7, notes: [0, 4, 7] },
  { root: C4 + 9, notes: [0, 3, 7] },
  { root: C4 + 5, notes: [0, 4, 7] },
];

/** Original melody, 8 bars (two phrases). [beat in bar, semitones above C5, length in beats] */
const MELODY: [number, number, number][][] = [
  [[0, 4, 1], [1, 7, 1], [2, 9, 0.5], [2.5, 7, 0.5], [3, 4, 1]],
  [[0, 2, 1], [1, 7, 1], [2, 11, 1.5], [3.5, 9, 0.5]],
  [[0, 0, 1], [1, 4, 1], [2, 9, 0.5], [2.5, 7, 0.5], [3, 4, 1]],
  [[0, 5, 1], [1, 9, 1], [2, 7, 2]],
  [[0, 7, 0.5], [0.5, 9, 0.5], [1, 7, 0.5], [1.5, 4, 0.5], [2, 12, 1.5], [3.5, 11, 0.5]],
  [[0, 11, 1], [1, 7, 1], [2, 14, 1], [3, 11, 1]],
  [[0, 12, 1], [1, 9, 0.5], [1.5, 12, 0.5], [2, 16, 1.5], [3.5, 14, 0.5]],
  [[0, 12, 1], [1, 9, 1], [2, 7, 2]],
];

const smooth = (t: number, a: number, b: number) => (t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a));

const render = (cut: keyof typeof CUTS) => {
  const S = CUTS[cut];
  const N = Math.ceil(S.total * SR);
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const add = (start: number, samples: Float32Array, gain: number, pan = 0) => {
    const n0 = Math.round(start * SR);
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < samples.length && n0 + i < N; i++) {
      if (n0 + i < 0) continue;
      L[n0 + i] += samples[i] * gl;
      R[n0 + i] += samples[i] * gr;
    }
  };
  const endBar = Math.floor(S.ending / BAR); // last bar of the groove
  const bars = endBar;

  /* music box: bright partials, quick attack, long bell decay */
  const musicBox = (f: number, dur = 2.2) => {
    const n = Math.round(dur * SR);
    const out = new Float32Array(n);
    const parts: [number, number, number][] = [[1, 1, 2.2], [2, 0.32, 3.4], [3.01, 0.12, 5], [5.4, 0.06, 7.5], [8.93, 0.025, 10]];
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let v = 0;
      for (const [m, a, d] of parts) v += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-t * d);
      out[i] = v * Math.min(1, t * 400);
    }
    return out;
  };

  /* Karplus-Strong pluck: ukulele strings and the bass */
  const pluck = (f: number, dur: number, bright = 0.5, damp = 0.996) => {
    const n = Math.round(dur * SR);
    const out = new Float32Array(n);
    const len = Math.max(2, Math.round(SR / f));
    const buf = new Float32Array(len);
    let seed = Math.round(f * 1000) % 2147483647;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let i = 0; i < len; i++) buf[i] = rnd();
    // soften the excitation for a nylon-string tone
    for (let k = 0; k < 2; k++) for (let i = 1; i < len; i++) buf[i] = buf[i] * bright + buf[i - 1] * (1 - bright);
    let idx = 0;
    for (let i = 0; i < n; i++) {
      const nxt = (idx + 1) % len;
      const v = (buf[idx] + buf[nxt]) * 0.5 * damp;
      out[i] = buf[idx];
      buf[idx] = v;
      idx = nxt;
    }
    return out;
  };

  /* soft pad: detuned triangles, slow attack, low-passed */
  const pad = (freqs: number[], dur: number) => {
    const n = Math.round(dur * SR);
    const out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let v = 0;
      for (const fq of freqs)
        for (const det of [0.997, 1.003]) {
          const ph = (fq * det * t) % 1;
          v += (4 * Math.abs(ph - 0.5) - 1) / (freqs.length * 2);
        }
      lp += (v - lp) * 0.06;
      out[i] = lp * Math.min(1, t / 0.6) * Math.min(1, (dur - t) / 0.5);
    }
    return out;
  };

  const noise = (dur: number, decay: number, hp = 0.85) => {
    const n = Math.round(dur * SR);
    const out = new Float32Array(n);
    let prev = 0;
    let seed = 12345;
    for (let i = 0; i < n; i++) {
      seed = (seed * 16807) % 2147483647;
      const w = (seed / 2147483647) * 2 - 1;
      const v = w - prev * hp; // crude high-pass for a shaker
      prev = w;
      out[i] = v * Math.exp((-i / SR) * decay);
    }
    return out;
  };

  for (let b = 0; b < bars; b++) {
    const t0 = b * BAR;
    const ch = CHORDS[b % 4];
    const chordHz = ch.notes.map((s) => hz(ch.root + s));
    const full = t0 >= S.full - 0.01;
    const warm = t0 >= S.warm - 0.01;

    // pad throughout, a little fuller later
    add(t0, pad(chordHz.map((x) => x / 2), BAR + 0.4), warm ? 0.16 : 0.13, 0);

    // music box melody (8-bar phrase loops)
    for (const [beat, semi, len] of MELODY[b % 8]) {
      add(t0 + beat * BEAT, musicBox(hz(C4 + 12 + semi), Math.max(1.6, len * BEAT + 1.2)), 0.2, 0.15);
    }

    if (full) {
      // ukulele: gentle down-up strum pattern on the chord (re-entrant voicing)
      const voicing = [ch.root + 12 + ch.notes[1], ch.root + 12 + ch.notes[2], ch.root + 12, ch.root + 12 + ch.notes[1] + 12 - 12];
      const strums = [0, 1, 1.5, 2.5, 3];
      for (const s of strums) {
        const down = s % 1 === 0;
        voicing.forEach((m, k) => {
          const order = down ? k : voicing.length - 1 - k;
          add(t0 + s * BEAT + order * 0.012, pluck(hz(m), 1.4, down ? 0.45 : 0.35, 0.9965), down ? 0.07 : 0.045, -0.35);
        });
      }
      // plucked bass on 1 and 3
      add(t0, pluck(hz(ch.root - 12), 1.6, 0.3, 0.998), 0.22, 0);
      add(t0 + 2 * BEAT, pluck(hz(ch.root - 12 + 7), 1.2, 0.3, 0.998), 0.16, 0);
      // shaker on 8ths, accents on the off-beats
      for (let e = 0; e < 8; e++) add(t0 + e * (BEAT / 2), noise(0.09, 45), e % 2 ? 0.035 : 0.018, 0.4);
    }

    if (warm) {
      // glockenspiel sparkle answering the melody, and soft claps on 2 and 4
      add(t0 + 3.5 * BEAT, musicBox(hz(C4 + 24 + ch.notes[2]), 1.4), 0.08, -0.4);
      for (const cb of [1, 3]) add(t0 + cb * BEAT, noise(0.14, 30, 0.6), 0.05, 0);
    }
  }

  // ending: final C chord, slow music-box arpeggio up, everything rings out
  const tEnd = bars * BAR;
  add(tEnd, pad([hz(48), hz(52), hz(55), hz(60)], S.total - tEnd), 0.18, 0);
  add(tEnd, pluck(hz(36), 3, 0.3, 0.9993), 0.22, 0);
  [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => add(tEnd + i * (BEAT / 2), musicBox(hz(C4 + 12 + s), 3.2), 0.17, i % 2 ? 0.25 : -0.25));

  // room: short stereo reverb from a few feedback combs
  const wetL = new Float32Array(N);
  const wetR = new Float32Array(N);
  for (const [d, g, side] of [[0.0297, 0.6, 0], [0.0371, 0.58, 1], [0.0411, 0.55, 0], [0.0437, 0.53, 1]] as const) {
    const D = Math.round(d * SR);
    const src = side ? R : L;
    const dst = side ? wetR : wetL;
    const buf = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      buf[i] = src[i] + (i >= D ? buf[i - D] * g : 0);
      dst[i] += buf[i] * 0.12;
    }
  }

  // master: fade, gentle intro swell, peak-normalise to -1 dBFS
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = smooth(t, 0, 0.4) * (1 - smooth(t, S.total - 1.2, S.total));
    L[i] = (L[i] + wetL[i] * 0.5 + wetR[i] * 0.2) * env;
    R[i] = (R[i] + wetR[i] * 0.5 + wetL[i] * 0.2) * env;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const norm = 0.89 / peak;

  // 16-bit stereo WAV
  const data = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), i * 4);
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), i * 4 + 2);
  }
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(SR, 24);
  head.writeUInt32LE(SR * 4, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(data.length, 40);
  const file = path.join(import.meta.dirname, "..", "public", "childrens-day", "music", `kids-${cut}.wav`);
  writeFileSync(file, Buffer.concat([head, data]));
  console.log(`${path.basename(file)}  ${S.total}s  ${bars} bars`);
};

render("hero");
render("short");
