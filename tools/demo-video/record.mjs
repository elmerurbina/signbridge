// Records the SignBridge demo video with no person on camera.
//
// A virtual signer (apps/web/src/lib/virtualSigner.ts) performs the deaf person's
// side, and offline Windows neural voices speak for the hearing person and for the
// app's own read-aloud. The conversation runs through the real app in Microsoft
// Edge: the sign model, recogniser, sentence builder, chat and voice-to-sign all
// work live. Speech *recognition* is the one input that is scripted: the hearing
// person's lines are fed in as the browser's recogniser would deliver them.
//
// Usage (with `npm run dev:web` running):
//   node tools/demo-video/record.mjs [--url http://localhost:3000/app/?virtual] [--keep]
// Output: apps/landing/public/demo/signbridge-demo.mp4 and poster.jpg
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const args = process.argv.slice(2);
const URL_ = args.includes("--url") ? args[args.indexOf("--url") + 1] : "http://localhost:3000/app/?virtual";
const WORK = join(tmpdir(), "signbridge-demo");
const OUT_DIR = join(ROOT, "apps/landing/public/demo");
const MAX_SECONDS = 115;

// The conversation: a first meeting at the university library.
const SCRIPT = [
  { who: "speaker", say: "Hola, buenos días." },
  { who: "signer", signs: ["HOLA", "BUENOS_DIAS"] },
  { who: "speaker", say: "Mucho gusto. Soy Luis." },
  { who: "signer", signs: ["MUCHO_GUSTO", "A", "N", "A"] },
  { who: "speaker", say: "¿Cómo estás, Ana?" },
  { who: "signer", signs: ["ESTOY_BIEN_GRACIAS", "COMO_ESTAS"] },
  { who: "speaker", say: "Estoy bien, gracias. ¿Qué aula?" },
  { who: "signer", signs: ["12", "POR_FAVOR"] },
  { who: "speaker", say: "Aula 12. Adiós, Ana." },
  { who: "signer", signs: ["ADIOS"] },
];
const VOICE = { speaker: "Microsoft Pablo", app: "Microsoft Laura" };
const SIGN_MS = { phrase: 1700, number: 1200, letter: 850 }; // SignPlayer timing

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

function wavSeconds(file) {
  const b = readFileSync(file);
  const byteRate = b.readUInt32LE(28);
  let o = 12;
  while (o < b.length - 8) {
    const id = b.toString("ascii", o, o + 4), size = b.readUInt32LE(o + 4);
    if (id === "data") return size / byteRate;
    o += 8 + size + (size % 2);
  }
  throw new Error(`No data chunk in ${file}`);
}

function synthesize(jobs) {
  const file = join(WORK, "tts-jobs.json");
  writeFileSync(file, JSON.stringify(jobs), "utf8");
  execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(HERE, "tts.ps1"), "-Jobs", file], { stdio: "inherit" });
  return jobs.map((j) => wavSeconds(j.out));
}

function ffmpegPath() {
  const py = join(ROOT, ".venv/Scripts/python.exe");
  return execFileSync(existsSync(py) ? py : "python", ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"]).toString().trim();
}

const LOGO = readFileSync(join(ROOT, "apps/web/public/logo.svg"), "utf8");
const card = (title, lines, foot) => `
  <div style="display:flex;flex-direction:column;align-items:center;gap:28px;text-align:center;max-width:1100px">
    <div style="width:132px;height:132px">${LOGO.replace("<svg", '<svg width="132" height="132"')}</div>
    <div style="font:800 76px/1.05 system-ui,sans-serif;letter-spacing:-2px">${title}</div>
    ${lines.map((l) => `<div style="font:500 30px/1.4 system-ui,sans-serif;opacity:.8">${l}</div>`).join("")}
    ${foot ? `<div style="margin-top:18px;font:600 22px system-ui,sans-serif;color:#0e1525;background:#ffc300;padding:12px 26px;border-radius:999px">${foot}</div>` : ""}
  </div>`;

async function main() {
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(join(WORK, "frames"), { recursive: true });
  mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25, locale: "es-ES" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => log("page error:", e.message));

  // The app reads each signed message aloud; we capture *what* and *when*, and add the voice in the mix.
  const audio = []; // { t (ms epoch), file, seconds }
  const appSpeech = [];
  await page.exposeFunction("__ttsEvent", (text) => { appSpeech.push({ t: Date.now(), text }); });
  await page.addInitScript(() => {
    window.__durations = {};
    speechSynthesis.cancel = () => {};
    speechSynthesis.speak = (u) => {
      window.__ttsEvent(u.text);
      setTimeout(() => u.onend && u.onend(new Event("end")), ((window.__durations[u.text] ?? 2) + 0.2) * 1000);
    };
  });

  await page.goto(URL_);
  await page.waitForSelector("text=Iniciar conversación");
  await page.waitForFunction(() => !document.querySelector("button")?.disabled);

  // What the app will say for each signed line, using the app's own sentence builder.
  const signerTexts = await page.evaluate(async (lines) => {
    const v = await import("/app/src/lib/vocabulary.ts");
    return lines.map((l) => v.composeMessage(l));
  }, SCRIPT.filter((l) => l.who === "signer").map((l) => l.signs));
  log("Signed lines will read:", signerTexts);

  const jobs = [
    ...SCRIPT.filter((l) => l.who === "speaker").map((l, i) => ({ text: l.say, voice: VOICE.speaker, out: join(WORK, `luis-${i}.wav`) })),
    ...signerTexts.map((t, i) => ({ text: t, voice: VOICE.app, out: join(WORK, `app-${i}.wav`) })),
  ];
  log("Synthesising", jobs.length, "voice lines…");
  const secs = synthesize(jobs);
  const dur = Object.fromEntries(jobs.map((j, i) => [j.text, secs[i]]));
  const appWav = Object.fromEntries(signerTexts.map((t, i) => [t, jobs[jobs.length - signerTexts.length + i].out]));
  await page.evaluate((d) => { window.__durations = d; }, dur);

  // Title card over the app's start screen.
  await page.evaluate((html) => {
    const o = document.createElement("div");
    o.id = "__card";
    o.style.cssText = "position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#ffc300;color:#0e1525;transition:opacity .7s";
    o.innerHTML = html;
    document.body.appendChild(o);
  }, card("SignBridge", ["Una conversación en tiempo real entre una persona sorda y una persona oyente.",
    "<span style='font-size:24px'>Demostración con un firmante virtual y voces sintéticas. El reconocimiento de señas corre en vivo en el navegador.</span>"]));

  // Start capturing frames.
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
    const f = join(WORK, "frames", `f${String(frames.length).padStart(5, "0")}.jpg`);
    writeFileSync(f, Buffer.from(data, "base64"));
    frames.push({ t: metadata.timestamp * 1000, f });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const t0 = Date.now();
  await sleep(4500);

  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Iniciar"))?.click());
  await page.waitForFunction(() => window.__signbridge?.perform);
  await page.evaluate(() => window.__signbridge.listening(true));
  await sleep(300);
  await page.evaluate(() => { const o = document.getElementById("__card"); o.style.opacity = "0"; setTimeout(() => o.remove(), 800); });
  await sleep(1400);

  let si = 0, ki = 0;
  for (const line of SCRIPT) {
    if (line.who === "speaker") {
      const file = jobs[si++].out, seconds = dur[line.say];
      log("Luis:", line.say);
      audio.push({ t: Date.now(), file, seconds });
      // words appear as the recogniser hears them, then the final transcript arrives
      const words = line.say.split(" ");
      for (let w = 1; w <= words.length; w++) {
        await page.evaluate((t) => window.__signbridge.interim(t), words.slice(0, w).join(" "));
        await sleep((seconds * 1000) / words.length);
      }
      await sleep(250);
      await page.evaluate((t) => { window.__signbridge.interim(""); window.__signbridge.hear(t); }, line.say);
      const tokens = await page.evaluate(async (t) => {
        const v = await import("/app/src/lib/vocabulary.ts");
        const shapes = await import("/app/src/data/signs.json");
        return v.textToSigns(t, new Set(Object.keys(shapes.default))).map((s) => s.kind);
      }, line.say);
      // Ana starts answering as the last sign plays, like a person would
      await sleep(Math.max(1200, tokens.reduce((a, k) => a + SIGN_MS[k], 0) - 500));
    } else {
      log("Ana signs:", line.signs.join(" "));
      const before = appSpeech.length;
      await page.evaluate((s) => window.__signbridge.perform(s), line.signs);
      const draft = await page.evaluate(() => [...document.querySelectorAll(".animate-pop.font-mono")].map((e) => e.textContent));
      log("  recognised:", draft.join(" · ") || "(nothing)");
      const t1 = Date.now();
      while (appSpeech.length === before && Date.now() - t1 < 8000) await sleep(50);
      const spoken = appSpeech[appSpeech.length - 1];
      if (appSpeech.length === before) { log("  WARNING: message was not sent"); continue; }
      log("  app says:", spoken.text);
      audio.push({ t: spoken.t, file: appWav[spoken.text] ?? appWav[signerTexts[ki]], seconds: dur[spoken.text] ?? 2 });
      ki++;
      await sleep((dur[spoken.text] ?? 2) * 1000 + 700);
    }
  }

  // Closing card.
  await page.evaluate((html) => {
    const o = document.createElement("div");
    o.style.cssText = "position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#0e1525;color:#fffdf6;opacity:0;transition:opacity .8s";
    o.innerHTML = html;
    document.body.appendChild(o);
    requestAnimationFrame(() => { o.style.opacity = "1"; });
  }, card("SignBridge", ["Señas → texto → voz · Voz → texto → señas", "Para aulas, videollamadas y atención al público."], "Pruébalo en tu navegador"));
  await sleep(5200);
  await cdp.send("Page.stopScreencast");
  const t1 = Date.now();
  await browser.close();
  log(`Captured ${frames.length} frames over ${((t1 - t0) / 1000).toFixed(1)} s`);
  if ((t1 - t0) / 1000 > MAX_SECONDS) log(`WARNING: longer than ${MAX_SECONDS} s; the end will be cut`);

  // ---- assemble ----
  const ff = ffmpegPath();
  const start = frames[0].t;
  const list = frames.map((fr, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].t : t1;
    return `file '${fr.f.replace(/\\/g, "/")}'\nduration ${Math.max(0.001, (next - fr.t) / 1000).toFixed(4)}`;
  }).join("\n") + `\nfile '${frames[frames.length - 1].f.replace(/\\/g, "/")}'\n`;
  writeFileSync(join(WORK, "frames.txt"), list);

  const inputs = ["-f", "concat", "-safe", "0", "-i", join(WORK, "frames.txt")];
  const filters = [];
  audio.forEach((a, i) => {
    inputs.push("-i", a.file);
    const ms = Math.max(0, Math.round(a.t - start));
    filters.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[a${i}]`);
  });
  filters.push(`${audio.map((_, i) => `[a${i}]`).join("")}amix=inputs=${audio.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`);
  const out = join(OUT_DIR, "signbridge-demo.mp4");
  execFileSync(ff, ["-y", "-hide_banner", "-loglevel", "error", ...inputs,
    "-filter_complex", filters.join(";"), "-map", "0:v", "-map", "[aout]",
    "-vf", "scale=1920:1080:flags=lanczos:out_range=tv,format=yuv420p", "-color_range", "tv", "-r", "30", "-fps_mode", "cfr",
    "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
    "-t", String(MAX_SECONDS), "-movflags", "+faststart", out], { stdio: "inherit" });
  // poster: a moment mid-conversation
  execFileSync(ff, ["-y", "-hide_banner", "-loglevel", "error", "-ss", "50", "-i", out, "-frames:v", "1", "-q:v", "3", join(OUT_DIR, "poster.jpg")], { stdio: "inherit" });
  log("Wrote", out);
  writeFileSync(join(WORK, "timeline.json"), JSON.stringify({ start, audio, appSpeech }, null, 1));
  if (!args.includes("--keep")) rmSync(join(WORK, "frames"), { recursive: true, force: true });
}

main().catch((e) => { console.error(e); process.exit(1); });
