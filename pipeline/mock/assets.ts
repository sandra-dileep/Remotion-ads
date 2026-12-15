/**
 * Placeholder assets so the whole pipeline runs end to end with no API keys:
 * SVG "photos", tone-burst "speech", beat-grid "music" and a logo. Swap each for the real
 * service in the matching stage (see .env.example).
 */

export const SPEECH_WORDS_PER_SEC = 2.5;

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
};

export const personSvg = (opts: {
  seed: string;
  styled: boolean;
  accent: string;
  label: string;
}): string => {
  const h = hash(opts.seed) % 360;
  const skin = `hsl(${20 + (h % 20)}, 45%, ${40 + (h % 25)}%)`;
  const bg = opts.styled
    ? `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${opts.accent}"/><stop offset="1" stop-color="hsl(${h},80%,35%)"/></linearGradient>`
    : `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9a9a"/><stop offset="1" stop-color="#6d6d6d"/></linearGradient>`;
  const sparkles = opts.styled
    ? Array.from({ length: 14 }, (_, i) => {
        const x = (hash(opts.seed + i) % 1000) + 40;
        const y = (hash(opts.seed + "y" + i) % 1700) + 100;
        const r = 6 + (i % 5) * 4;
        return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="0.7"/>`;
      }).join("")
    : "";
  const hair = opts.styled ? `hsl(${(h + 180) % 360},70%,55%)` : "#3a3a3a";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
<defs>${bg}</defs>
<rect width="1080" height="1920" fill="url(#bg)"/>
${sparkles}
<path d="M140 1920 C140 1450 380 1280 540 1280 C700 1280 940 1450 940 1920 Z" fill="${opts.styled ? opts.accent : "#555"}" stroke="#fff" stroke-opacity="${opts.styled ? 0.6 : 0}" stroke-width="10"/>
<ellipse cx="540" cy="900" rx="250" ry="300" fill="${hair}"/>
<ellipse cx="540" cy="940" rx="215" ry="270" fill="${skin}"/>
<circle cx="460" cy="920" r="20" fill="#222"/><circle cx="620" cy="920" r="20" fill="#222"/>
<path d="M470 1050 Q540 ${opts.styled ? 1130 : 1090} 610 1050" stroke="#222" stroke-width="12" fill="none" stroke-linecap="round"/>
<text x="540" y="1760" font-family="Arial" font-size="56" fill="#fff" fill-opacity="0.8" text-anchor="middle">${esc(opts.label)}</text>
</svg>`;
};

export const logoSvg = (accent: string, letter: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" rx="120" fill="${accent}"/>
<circle cx="256" cy="256" r="150" fill="none" stroke="#fff" stroke-width="28"/>
<text x="256" y="305" font-family="Arial" font-weight="900" font-size="150" fill="#fff" text-anchor="middle">${esc(letter)}</text>
</svg>`;

export const wavBuffer = (samples: Float32Array, sampleRate: number): Buffer => {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
};

const SR = 22050;

/** Tone bursts, one per word, at the pace the script limits assume. */
export const mockSpeech = (
  text: string,
): { wav: Buffer; durationSec: number; words: { word: string; start: number; end: number }[] } => {
  const words = text.split(/\s+/).filter(Boolean);
  const per = 1 / SPEECH_WORDS_PER_SEC;
  const durationSec = words.length * per + 0.1;
  const out = new Float32Array(Math.ceil(durationSec * SR));
  const timings = words.map((word, i) => {
    const start = i * per;
    const end = start + per * 0.85;
    const f0 = 110 + (hash(word) % 80);
    for (let n = Math.floor(start * SR); n < Math.floor(end * SR) && n < out.length; n++) {
      const t = (n / SR - start) / (end - start);
      const env = Math.sin(Math.PI * t) ** 0.6;
      const tt = n / SR;
      out[n] =
        0.35 * env * (Math.sin(2 * Math.PI * f0 * tt) + 0.5 * Math.sin(2 * Math.PI * 2 * f0 * tt));
    }
    return { word, start, end };
  });
  return { wav: wavBuffer(out, SR), durationSec, words: timings };
};

export type MockMood = "upbeat" | "dreamy" | "dramatic" | "funny";

const MSR = 44100;
const SEMI = (root: number, n: number) => root * 2 ** (n / 12);
const saw = (ph: number) => 2 * (ph - Math.floor(ph)) - 1;

/**
 * Laid-back lo-fi groove: swung boom-bap drums, warm electric-piano chords (m9 / 13 voicings, tremolo),
 * soft sub bass, a sparse kalimba-style motif and a little room reverb. Classy, fashion-editorial feel.
 */
const grooveMusic = (bpm: number, seconds: number, rootHz: number): Buffer => {
  const N = Math.ceil(seconds * MSR);
  const beat = 60 / bpm;
  const step = beat / 4;
  const swing = step * 0.2;
  const stepTime = (k: number) => k * step + (k % 2 ? swing : 0);
  const nSteps = Math.floor(seconds / step);
  const mix = new Float32Array(N);
  const send = new Float32Array(N);
  const energy = (t: number) => (t < 2.5 ? 0.85 : t < 7.5 ? 0.8 : t < 11.5 ? 1 : t < 14.5 ? 0.9 : 0.6);
  const add = (t0: number, len: number, fn: (t: number) => number, wet = 0) => {
    const n0 = Math.floor(t0 * MSR);
    for (let n = Math.max(0, n0); n < Math.min(N, n0 + len * MSR); n++) {
      const v = fn((n - n0) / MSR) * energy(n / MSR);
      mix[n] += v;
      send[n] += v * wet;
    }
  };

  const kicks = new Set([0, 7, 10]);
  const snares = new Set([4, 12]);
  for (let k = 0; k < nSteps; k++) {
    const t0 = stepTime(k);
    const ks = k % 16;
    if (kicks.has(ks)) add(t0, 0.35, (t) => 0.8 * Math.exp(-t * 9) * Math.sin(2 * Math.PI * (52 + 90 * Math.exp(-t * 28)) * t));
    if (snares.has(ks)) {
      let lp = 0;
      add(t0, 0.3, (t) => {
        lp += 0.35 * ((Math.random() * 2 - 1) - lp);
        return 0.42 * Math.exp(-t * 16) * lp + 0.22 * Math.exp(-t * 22) * Math.sin(2 * Math.PI * 188 * t);
      }, 0.5);
    }
    if (ks % 2 === 0 || ks % 4 === 3) {
      let prev = 0;
      const open = ks === 14;
      add(t0, open ? 0.14 : 0.05, (t) => {
        const w = Math.random() * 2 - 1;
        const hp = w - prev;
        prev = w;
        return hp * Math.exp(-t * (open ? 24 : 100)) * (ks % 4 === 0 ? 0.05 : 0.032);
      });
    }
  }

  // chords (each bar): Dm9 - G13 - Cmaj9 - Fmaj7-ish, rooted on `rootHz`, comped on steps 0 and 10
  const prog: { root: number; tones: number[] }[] = [
    { root: 0, tones: [0, 3, 7, 10, 14] },
    { root: 5, tones: [0, 4, 10, 14, 21 - 12] },
    { root: -2, tones: [0, 4, 7, 11, 14] },
    { root: 3, tones: [0, 4, 7, 11, 14] },
  ];
  const barSteps = 16;
  const nBars = Math.ceil(nSteps / barSteps);
  for (let b = 0; b < nBars; b++) {
    const ch = prog[b % 4];
    for (const [cs, len, g] of [[0, 1.9, 1], [10, 1.2, 0.8]] as const) {
      ch.tones.forEach((iv, vi) => {
        const f = SEMI(rootHz * 2, ch.root + iv);
        const t0 = stepTime(b * barSteps + cs) + vi * 0.012;
        add(
          t0,
          len,
          (t) => {
            const trem = 1 + 0.14 * Math.sin(2 * Math.PI * 4.6 * t);
            const tone =
              Math.sin(2 * Math.PI * f * t) +
              0.5 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * 4.5) +
              0.22 * Math.sin(6 * Math.PI * f * t) * Math.exp(-t * 9);
            return 0.05 * g * tone * trem * Math.exp(-t * 1.9) * Math.min(1, t * 120);
          },
          0.45,
        );
      });
    }
    // bass
    for (const bs of [0, 6, 10, 14]) {
      const f = SEMI(rootHz / 2, ch.root);
      add(stepTime(b * barSteps + bs), step * 3.2, (t) => 0.34 * Math.exp(-t * 3.2) * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * Math.min(1, t * 300));
    }
    // kalimba motif, bars 2 and 4
    if (b % 2 === 1) {
      const scale = [0, 3, 7, 10, 12, 15];
      for (const [bs, deg] of [[2, 4], [5, 3], [8, 5], [13, 2]] as const) {
        const f = SEMI(rootHz * 4, ch.root + scale[deg]);
        add(stepTime(b * barSteps + bs), 0.7, (t) => 0.075 * Math.exp(-t * 6.5) * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 14)) * Math.min(1, t * 400), 0.5);
      }
    }
  }
  // faint vinyl crackle
  for (let n = 0; n < N; n++) if (Math.random() < 0.0004) mix[n] += (Math.random() * 2 - 1) * 0.02;

  const wet = reverb(send, 1.0);
  let peak = 0;
  for (let n = 0; n < N; n++) {
    mix[n] = Math.tanh((mix[n] + wet[n]) * 1.1);
    peak = Math.max(peak, Math.abs(mix[n]));
  }
  const g = 0.88 / (peak || 1);
  for (let n = 0; n < N; n++) mix[n] *= g * Math.min(1, n / (0.03 * MSR));
  return wavBuffer(mix, MSR);
};

/** Schroeder reverb: 4 parallel combs + 2 all-passes. Returns the wet signal. */
const reverb = (input: Float32Array, wetGain = 1): Float32Array => {
  const out = new Float32Array(input.length);
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: Math.round((d * MSR) / 44100), buf: new Float32Array(d), i: 0 }));
  for (let n = 0; n < input.length; n++) {
    let acc = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.buf[c.i] = input[n] + y * 0.82;
      c.i = (c.i + 1) % c.d;
      acc += y;
    }
    out[n] = acc * 0.25 * wetGain;
  }
  for (const d of [225, 556]) {
    const buf = new Float32Array(d);
    let i = 0;
    for (let n = 0; n < out.length; n++) {
      const y = buf[i];
      const x = out[n];
      buf[i] = x + y * 0.5;
      out[n] = y - 0.5 * x;
      i = (i + 1) % d;
    }
  }
  return out;
};

/**
 * Modern pop/house-style backing track, synthesised: four-on-the-floor kick with sidechain pump, clap with
 * reverb, hats, syncopated saw bass, warm detuned pad, a delayed pluck arpeggio, and an energy curve that
 * follows the reel (punchy hook, steady app scene, full "drop" on the looks montage, wind-down before the end card).
 * Stand-in for licensed or AI-generated music; swap by dropping template/audio/music.mp3.
 */
const houseMusic = (bpm: number, seconds: number, rootHz: number, mood: MockMood = "upbeat"): Buffer => {
  const N = Math.ceil(seconds * MSR);
  const beat = 60 / bpm;
  const step = beat / 4;
  const minor = mood === "dramatic" || mood === "dreamy";
  const prog = minor ? [0, -4, 3, -2] : [0, 7, 9, 5];
  const triad = minor ? [0, 3, 7] : [0, 4, 7];
  const arpNotes = minor ? [0, 3, 7, 10, 12, 15] : [0, 4, 7, 9, 12, 16];
  const hasKick = mood !== "dreamy";
  const energy = (t: number) => (t < 2.5 ? 0.85 : t < 7.5 ? 0.72 : t < 11.5 ? 1 : t < 14.5 ? 0.88 : 0.6);

  const mix = new Float32Array(N);
  const send = new Float32Array(N);
  const duck = new Float32Array(N).fill(1);
  const bar = (t: number) => Math.floor(t / (beat * 4)) % 4;

  // drums + sidechain
  const nBeats = Math.floor(seconds / beat);
  for (let b = 0; b < nBeats; b++) {
    const t0 = b * beat;
    const n0 = Math.floor(t0 * MSR);
    const kick = hasKick && (mood !== "dramatic" || b % 2 === 0);
    if (kick) {
      for (let n = n0; n < Math.min(N, n0 + 0.32 * MSR); n++) {
        const t = (n - n0) / MSR;
        mix[n] += 0.95 * Math.exp(-t * 11) * Math.sin(2 * Math.PI * (46 + 110 * Math.exp(-t * 32)) * t) + 0.18 * Math.exp(-t * 90) * (Math.random() * 2 - 1);
        duck[n] = Math.min(duck[n], 1 - 0.78 * Math.exp(-t * 7.5));
      }
    }
    if (b % 2 === 1) {
      // clap: three quick noise bursts + tail, into the reverb
      for (const off of [0, 0.011, 0.022]) {
        const nc = n0 + Math.floor(off * MSR);
        for (let n = nc; n < Math.min(N, nc + 0.16 * MSR); n++) {
          const t = (n - nc) / MSR;
          const v = (Math.random() * 2 - 1) * Math.exp(-t * (off === 0.022 ? 24 : 70)) * 0.3;
          mix[n] += v;
          send[n] += v * 0.7;
        }
      }
    }
    for (let q = 0; q < 4; q++) {
      const nh = Math.floor((t0 + q * step) * MSR);
      const open = q === 2;
      const len = Math.floor((open ? 0.12 : 0.04) * MSR);
      let prev = 0;
      for (let n = nh; n < Math.min(N, nh + len); n++) {
        const t = (n - nh) / MSR;
        const w = Math.random() * 2 - 1;
        const hp = w - prev; // crude high-pass
        prev = w;
        mix[n] += hp * Math.exp(-t * (open ? 28 : 110)) * (open ? 0.1 : q % 2 ? 0.045 : 0.065);
      }
    }
  }

  // bass: syncopated 16th pattern
  const pattern = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0];
  const nSteps = Math.floor(seconds / step);
  for (let k = 0; k < nSteps; k++) {
    if (!pattern[k % 16]) continue;
    const t0 = k * step;
    const n0 = Math.floor(t0 * MSR);
    const f = SEMI(rootHz / 2, prog[bar(t0)]) * (k % 16 === 13 ? 2 : 1);
    let lp = 0;
    for (let n = n0; n < Math.min(N, n0 + step * 1.7 * MSR); n++) {
      const t = (n - n0) / MSR;
      const env = Math.min(1, t * 400) * Math.exp(-t * 4.5);
      const cutoff = 0.04 + 0.22 * Math.exp(-t * 12);
      lp += cutoff * (saw(t * f + 0.3) - lp);
      mix[n] += (0.38 * lp + 0.3 * Math.sin(2 * Math.PI * f * t)) * env * duck[n] * energy(n / MSR);
    }
  }

  // pad: detuned saw triad, slow swell per bar, ducked, reverb send
  const barLen = beat * 4;
  const padLp = [0, 0, 0];
  for (let n = 0; n < N; n++) {
    const t = n / MSR;
    const pb = bar(t);
    const root = SEMI(rootHz, prog[pb]);
    const swell = 0.55 + 0.45 * Math.sin((Math.PI * (t % barLen)) / barLen) ** 2;
    let v = 0;
    triad.forEach((iv, i) => {
      const f = SEMI(root, iv);
      const s3 = saw(t * f * 1.004) + saw(t * f * 0.996) + saw(t * f * 2.003) * 0.4;
      padLp[i] += 0.07 * (s3 - padLp[i]);
      v += padLp[i];
    });
    const g = (mood === "dreamy" ? 0.16 : 0.1) * swell * duck[n] * energy(t);
    mix[n] += v * g;
    send[n] += v * g * 0.5;
  }

  // arpeggio pluck with a dotted-eighth echo
  const arp = new Float32Array(N);
  for (let k = 0; k < nSteps; k++) {
    if (mood === "dreamy" && k % 2) continue;
    const t0 = k * step;
    const n0 = Math.floor(t0 * MSR);
    const note = arpNotes[(k * 3 + bar(t0)) % arpNotes.length];
    const f = SEMI(rootHz * 4, prog[bar(t0)] + note);
    for (let n = n0; n < Math.min(N, n0 + 0.2 * MSR); n++) {
      const t = (n - n0) / MSR;
      arp[n] += 0.1 * Math.exp(-t * (mood === "funny" ? 22 : 11)) * (saw(t * f) * 0.5 + Math.sin(2 * Math.PI * f * t) * 0.6) * Math.min(1, t * 600);
    }
  }
  const echo = Math.round(step * 3 * MSR);
  for (let n = 0; n < N; n++) {
    const e = (n >= echo ? arp[n - echo] * 0.45 : 0) + (n >= echo * 2 ? arp[n - echo * 2] * 0.2 : 0);
    const v = (arp[n] + e) * duck[n] * (0.5 + 0.5 * energy(n / MSR));
    mix[n] += v;
    send[n] += v * 0.4;
  }

  const wet = reverb(send, 1.1);
  let peak = 0;
  for (let n = 0; n < N; n++) {
    mix[n] = Math.tanh((mix[n] + wet[n]) * 1.15);
    peak = Math.max(peak, Math.abs(mix[n]));
  }
  const g = 0.9 / (peak || 1);
  const fadeIn = 0.03 * MSR;
  for (let n = 0; n < N; n++) mix[n] *= g * Math.min(1, n / fadeIn);
  return wavBuffer(mix, MSR);
};

/** Picks the style by mood: "dreamy" = lo-fi groove, everything else = synth house/pop. */
export const mockMusic = (bpm: number, seconds: number, rootHz: number, mood: MockMood = "upbeat"): Buffer =>
  mood === "dreamy" ? grooveMusic(bpm, seconds, rootHz) : houseMusic(bpm, seconds, rootHz, mood);

export type SfxName = "whoosh" | "pop" | "hit" | "chime";

/** Short procedural sound effects (stand-ins for a licensed SFX pack). */
export const mockSfx = (name: SfxName): Buffer => {
  const len = { whoosh: 0.5, pop: 0.18, hit: 0.5, chime: 1.1 }[name];
  const out = new Float32Array(Math.ceil(len * SR));
  let lp = 0;
  for (let n = 0; n < out.length; n++) {
    const t = n / SR;
    if (name === "whoosh") {
      // noise through a low-pass that sweeps up then closes, with a swell envelope
      const cutoff = 0.03 + 0.5 * Math.sin((Math.PI * t) / len) ** 2;
      lp += cutoff * ((Math.random() * 2 - 1) - lp);
      out[n] = 1.6 * lp * Math.sin((Math.PI * t) / len) ** 1.5;
    } else if (name === "pop") {
      out[n] = 0.7 * Math.exp(-t * 32) * Math.sin(2 * Math.PI * (900 - 2600 * t) * t);
    } else if (name === "hit") {
      out[n] =
        0.9 * Math.exp(-t * 12) * Math.sin(2 * Math.PI * (45 + 120 * Math.exp(-t * 35)) * t) +
        0.25 * Math.exp(-t * 40) * (Math.random() * 2 - 1);
    } else {
      out[n] =
        0.4 * Math.exp(-t * 4) * (Math.sin(2 * Math.PI * 880 * t) + 0.6 * Math.sin(2 * Math.PI * 1318.5 * t) + 0.35 * Math.sin(2 * Math.PI * 1760 * t)) *
        Math.min(1, t * 200);
    }
  }
  return wavBuffer(out, SR);
};
