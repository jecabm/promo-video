/**
 * generate-backgrounds.mjs
 *
 * Generates cinematic background video clips via Leonardo AI (hailuo-2_3)
 * for each scene in the Regatta Registers promo video.
 *
 * Usage:
 *   node scripts/generate-backgrounds.mjs
 *
 * Requires LEONARDO_API_KEY in .env or as an environment variable.
 * Downloads completed clips to public/bg-scene-XX.mp4
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createWriteStream } from "fs";
import { pipeline } from "stream/promises";
import { Readable } from "stream";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");

// ── Load .env ─────────────────────────────────────────────────────────────────
const envPath = path.join(ROOT, ".env");
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, "utf8")
    .split("\n")
    .forEach((line) => {
      const [key, ...rest] = line.split("=");
      if (key && rest.length) process.env[key.trim()] = rest.join("=").trim();
    });
}

const API_KEY = process.env.LEONARDO_API_KEY;
if (!API_KEY || API_KEY === "your_api_key_here") {
  console.error("❌  Set LEONARDO_API_KEY in .env before running this script.");
  process.exit(1);
}

const BASE_URL = "https://cloud.leonardo.ai/api/rest/v2";

const HEADERS = {
  accept: "application/json",
  "content-type": "application/json",
  authorization: `Bearer ${API_KEY}`,
};

// ── Scene definitions ──────────────────────────────────────────────────────────
const SCENES = [
  {
    id: "01-hook",
    prompt:
      "Slow camera push forward into a vast industrial warehouse. Heavy chain hoists hang from overhead cranes. Atmospheric haze drifts near roller doors. Golden hour light cuts through high windows. Workers move slowly in the far background. Cinematic, photorealistic, dark industrial.",
  },
  {
    id: "02-problem",
    prompt:
      "Extreme close-up of a fraying wire rope sling under tension, shallow depth of field. Cold blue-grey industrial light. Droplets of oil on rusted metal. Slow push in. Cinematic, ominous, photorealistic.",
  },
  {
    id: "03-pain",
    prompt:
      "Overhead crane hook swinging unattended in a dark warehouse. Scattered paper inspection sheets on a dirty floor. Fluorescent light flickers. Slow dolly move. Moody, documentary style, photorealistic.",
  },
  {
    id: "04-solution",
    prompt:
      "Smooth camera glide past gleaming industrial equipment on a well-lit factory floor. Orange safety markings on clean concrete. Confident workers with tablets. Modern, bright, clean. Cinematic, photorealistic.",
  },
  {
    id: "05-inspections",
    prompt:
      "Worker in high-vis vest and hard hat holds a rugged tablet, scanning a chain sling in a mining workshop. Close focus on the asset then pulls back to reveal organised racks of lifting gear. Natural light, documentary feel, photorealistic.",
  },
  {
    id: "06-scan",
    prompt:
      "Extreme close-up of a gloved hand scanning a QR code tag on a shackle. Display glows briefly. Slow macro pull-back reveals the construction site context. Golden afternoon light. Cinematic, photorealistic.",
  },
  {
    id: "07-dashboard",
    prompt:
      "Modern site office interior. Large monitor showing a compliance dashboard. Soft warm light. Worker reviews data on screen. Clean, organised desk. Subtle camera push toward the screen. Photorealistic, corporate.",
  },
  {
    id: "08-no-spreadsheets",
    prompt:
      "Stack of paper inspection binders on a dusty shelf slowly transitions to a clean tablet interface held by a worker. Smooth lateral camera move. Contrast between old and new. Warm industrial light. Photorealistic.",
  },
  {
    id: "09-reports",
    prompt:
      "Time-lapse of a compliance report being generated on a laptop in a site office. Graphs populate. PDF preview slides into frame. Soft office light. Steady camera. Clean and professional. Photorealistic.",
  },
  {
    id: "10-industries",
    prompt:
      "Wide establishing shot of a busy mining processing plant from a high angle. Heavy equipment operates. Dust particles catch sunlight. Slow aerial dolly. Dramatic, industrial, cinematic, photorealistic.",
  },
  {
    id: "11-cta",
    prompt:
      "Golden hour aerial shot slowly rising above a construction site. Cranes and structures catch warm light. Horizon stretches wide. Majestic, hopeful, cinematic drone shot, photorealistic.",
  },
];

// ── API helpers ────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function submitGeneration(scene) {
  const response = await fetch(`${BASE_URL}/generations`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify({
      model: "hailuo-2_3",
      public: true,
      parameters: {
        duration: 6,
        mode: "RESOLUTION_768",
        prompt_enhance: "OFF",
        quantity: 1,
        seed: 294718,
        prompt: scene.prompt,
        width: 1376,
        height: 768,
        audio: false,
      },
    }),
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(`Submit failed (${response.status}): ${JSON.stringify(json)}`);
  }
  return json;
}

async function pollGeneration(generationId, sceneId) {
  const MAX_ATTEMPTS = 60; // ~5 min
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    await sleep(5000);

    const response = await fetch(`${BASE_URL}/generations/${generationId}`, {
      method: "GET",
      headers: HEADERS,
    });

    const json = await response.json();
    if (!response.ok) {
      console.log(`  [${sceneId}] Poll error ${response.status}`);
      continue;
    }

    const gen = json.generations_by_pk ?? json;
    const state = gen.status;

    if (state === "COMPLETE") {
      const videos = gen.generated_videos ?? gen.generated_images ?? [];
      for (const item of videos) {
        const u = item.url ?? item.motionMP4URL;
        if (u) return u;
      }
      console.error(`  [${sceneId}] COMPLETE but no video URL. Full response:\n`, JSON.stringify(gen, null, 2));
      return null;
    }

    if (state === "FAILED") {
      console.error(`  [${sceneId}] Generation FAILED.`);
      return null;
    }

    process.stdout.write(`  [${sceneId}] ${state} (attempt ${i + 1}/60)...\r`);
  }

  console.error(`\n  [${sceneId}] Timed out.`);
  return null;
}

async function downloadFile(url, destPath) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  const fileStream = createWriteStream(destPath);
  await pipeline(Readable.fromWeb(response.body), fileStream);
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function generateScene(scene) {
  const destPath = path.join(PUBLIC_DIR, `bg-scene-${scene.id}.mp4`);

  if (fs.existsSync(destPath)) {
    console.log(`  ✓ [${scene.id}] Already exists — skipping.`);
    return;
  }

  console.log(`\n▶ [${scene.id}] Submitting...`);
  const json = await submitGeneration(scene);
  console.log(`  [${scene.id}] Response:`, JSON.stringify(json, null, 2));

  const generationId =
    json.sdGenerationJob?.generationId ??
    json.generation_id ??
    json.generationId ??
    json.id;

  if (!generationId) {
    console.error(`  [${scene.id}] Could not find generation ID in response.`);
    return;
  }

  console.log(`  [${scene.id}] ID: ${generationId} — polling every 5s...`);
  const videoUrl = await pollGeneration(generationId, scene.id);

  if (!videoUrl) return;

  console.log(`\n  [${scene.id}] Downloading...`);
  await downloadFile(videoUrl, destPath);
  console.log(`  ✓ [${scene.id}] Saved → public/bg-scene-${scene.id}.mp4`);
}

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log(" Regatta Registers — Background Video Generator");
  console.log("═══════════════════════════════════════════════════");
  console.log(`Generating ${SCENES.length} scenes...\n`);

  if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });

  for (const scene of SCENES) {
    await generateScene(scene);
  }

  console.log("\n\n✅  Done. Videos saved to public/");
  console.log("   Run `npm run dev` to preview in Remotion Studio.");
}

main().catch(console.error);
