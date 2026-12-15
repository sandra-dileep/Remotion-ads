import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { config } from "./config";
import { decide, revoice, runPipeline } from "./pipeline";
import { learn } from "./stages/insights";
import { startServer, parseTemplate } from "./server";
import { runSetup } from "./setup";
import { listStates, loadState } from "./state";
import { loadFolderTemplate } from "./stages/templateFolder";
import { reviewUrl } from "./stages/approval";

const SAMPLE = {
  templateId: "glow-up",
  templateName: "Glow Up Template",
  trendName: "Glow Up",
  styleKeywords: ["golden hour", "soft glow", "portrait"],
  category: "portrait",
  hashtags: ["glowup", "aiphoto", "trending"],
  accentColor: "#ff3d81",
  usageCountToday: 1240,
};

const [cmd, ...rest] = process.argv.slice(2);
const flag = (f: string) => rest.includes(f);
const needSetup = () => !existsSync(path.join(config.dataDir, "pool", "models.json"));

const main = async () => {
  switch (cmd) {
    case "setup":
      return runSetup();

    case "serve": {
      if (needSetup()) runSetup();
      await startServer();
      console.log(`POST ${config.publicBaseUrl}/webhook/template-published to trigger a reel`);
      return; // keep serving
    }

    case "run":
    case "demo": {
      if (needSetup()) runSetup();
      const file = rest.find((a) => !a.startsWith("--"));
      const template = parseTemplate(cmd === "demo" || !file ? SAMPLE : JSON.parse(readFileSync(file, "utf8")));
      const server = await startServer();
      const id = await runPipeline(template);
      let s = loadState(id);
      if (s.status === "awaiting_approval" && flag("--auto-approve")) {
        s = await decide(id, { decision: "approved", by: "auto-approve (dev)" });
      } else if (s.status === "awaiting_approval") {
        console.log(`\nReview and approve: ${reviewUrl(id)}\n(server stays up; Ctrl+C to quit)`);
        return;
      }
      console.log(`\nresult: ${s.status}${s.error ? ` (${s.error})` : ""}`);
      if (s.files.video) console.log(`video: ${s.files.video}`);
      for (const r of s.qa?.results ?? []) console.log(`  ${r.skipped ? "SKIP" : r.passed ? "PASS" : "FAIL"}  ${r.name}: ${r.detail}`);
      console.log("timeline", s.timeline);
      server.close();
      return process.exit(s.status === "published" ? 0 : 1);
    }

    case "make": {
      // Build a reel from templates/<id>/ (video/template.json + lookbook image + optional audio/text).
      if (needSetup()) runSetup();
      const templateId = process.argv[3];
      if (!templateId) throw new Error("usage: make <templateId>  (templates/<templateId>/video/template.json)");
      const meta = loadFolderTemplate(templateId);
      if (!meta) throw new Error(`templates/${templateId}/video/template.json not found`);
      const server = await startServer();
      const id = await runPipeline(parseTemplate(meta));
      const s = loadState(id);
      console.log(`\nresult: ${s.status}${s.error ? ` (${s.error})` : ""}`);
      for (const r of s.qa?.results ?? []) console.log(`  ${r.skipped ? "SKIP" : r.passed ? "PASS" : "FAIL"}  ${r.name}: ${r.detail}`);
      server.close();
      return process.exit(s.files.video ? 0 : 1);
    }

    case "revoice": {
      // revoice <reelId> <lines.json>: {"S1": "...", ..., "S5": "...", "caption"?: "..."}
      const [id, file] = rest.filter((a) => !a.startsWith("--"));
      if (!id || !file) throw new Error("usage: revoice <reelId> <lines.json>");
      const { caption, ...lines } = JSON.parse(readFileSync(file, "utf8"));
      const server = await startServer();
      const s = await revoice(id, lines, caption);
      console.log(`\nresult: ${s.status}`);
      for (const r of s.qa?.results ?? []) console.log(`  ${r.skipped ? "SKIP" : r.passed ? "PASS" : "FAIL"}  ${r.name}: ${r.detail}`);
      server.close();
      return process.exit(s.files.video ? 0 : 1);
    }

    case "learn": {
      const ex = await learn({ mock: flag("--mock-insights") });
      console.log(`${ex.length} reels with insights; top: ${JSON.stringify(ex.slice(0, 3), null, 2)}`);
      return;
    }

    case "status":
      for (const s of listStates()) console.log(`${s.id}\t${s.status}\t${s.template.templateName}`);
      return;

    default:
      console.log("usage: cli.ts setup | serve | demo | make | revoice <reelId> <lines.json> | run <template.json> [--auto-approve] | learn [--mock-insights] | status");
  }
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
