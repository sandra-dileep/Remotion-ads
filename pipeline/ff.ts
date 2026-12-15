import { spawn } from "node:child_process";
import { RenderInternals } from "@remotion/renderer";

const bin = (type: "ffmpeg" | "ffprobe") =>
  RenderInternals.getExecutablePath({
    type,
    indent: false,
    logLevel: "error",
    binariesDirectory: null,
  });

export const run = (
  type: "ffmpeg" | "ffprobe",
  args: string[],
): Promise<{ stdout: string; stderr: string }> =>
  new Promise((resolve, reject) => {
    const p = spawn(bin(type), args);
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (d) => (stdout += d));
    p.stderr.on("data", (d) => (stderr += d));
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0 ? resolve({ stdout, stderr }) : reject(new Error(`${type} exit ${code}: ${stderr.slice(-800)}`)),
    );
  });

export interface Probe {
  durationSec: number;
  width?: number;
  height?: number;
  fps?: number;
  hasAudio: boolean;
  videoCodec?: string;
}

export const probe = async (file: string): Promise<Probe> => {
  const { stdout } = await run("ffprobe", [
    "-v", "error", "-print_format", "json", "-show_streams", "-show_format", file,
  ]);
  const j = JSON.parse(stdout) as {
    streams: { codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate?: string }[];
    format: { duration?: string };
  };
  const v = j.streams.find((s) => s.codec_type === "video");
  const [n, d] = (v?.r_frame_rate ?? "0/1").split("/").map(Number);
  return {
    durationSec: Number(j.format.duration ?? 0),
    width: v?.width,
    height: v?.height,
    fps: d ? n / d : undefined,
    hasAudio: j.streams.some((s) => s.codec_type === "audio"),
    videoCodec: v?.codec_name,
  };
};

export interface Loudness {
  integrated: number;
  truePeak: number;
  lra: number;
  threshold: number;
  offset: number;
}

export const measureLoudness = async (file: string, target = "I=-14:TP=-1.5:LRA=11"): Promise<Loudness> => {
  const { stderr } = await run("ffmpeg", [
    "-hide_banner", "-nostats", "-i", file, "-vn", "-af", `loudnorm=${target}:print_format=json`, "-c:a", "pcm_s16le", "-f", "null", "-",
  ]);
  const m = stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!m) throw new Error("could not parse loudnorm output");
  const j = JSON.parse(m[0]);
  return {
    integrated: Number(j.input_i),
    truePeak: Number(j.input_tp),
    lra: Number(j.input_lra),
    threshold: Number(j.input_thresh),
    offset: Number(j.target_offset),
  };
};
