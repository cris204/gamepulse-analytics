#!/usr/bin/env node
// Generates the deterministic SYNTHETIC demo dataset under data/demo/.
// No real players, Riot IDs or PUUIDs. Same seed => byte-identical output.
// Usage: node scripts/generate-demo-data.mjs
import { createHash } from "node:crypto";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SEED = 20261201;
const MATCH_COUNT = 48;
const SCHEMA_VERSION = "1.0.0";
const METRIC_VERSION = "1.0.0";
// Fixed clock so output never depends on when the script runs.
const GENERATED_AT = "2026-12-06T12:00:00.000Z";
const RANGE_START = "2026-10-20T00:00:00.000Z";
const RANGE_END = "2026-12-06T00:00:00.000Z"; // exclusive

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "demo");

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

// Official champion IDs/names (game metadata, not personal data).
const CHAMPIONS = {
  MIDDLE: [
    [103, "Ahri"],
    [99, "Lux"],
  ],
  BOTTOM: [
    [222, "Jinx"],
    [81, "Ezreal"],
  ],
  JUNGLE: [[64, "Lee Sin"]],
  UTILITY: [[412, "Thresh"]],
  TOP: [[86, "Garen"]],
};
const ALL_CHAMPIONS = Object.values(CHAMPIONS).flat();
// Weighted queue mix: ranked solo, flex, normal draft, ARAM.
const QUEUES = [420, 420, 420, 420, 440, 440, 400, 450];
const ROLES = ["MIDDLE", "MIDDLE", "MIDDLE", "BOTTOM", "BOTTOM", "JUNGLE", "UTILITY", "TOP"];

const rangeStartMs = Date.parse(RANGE_START);
const rangeEndMs = Date.parse(RANGE_END);
const span = rangeEndMs - rangeStartMs;

const facts = [];
for (let i = 0; i < MATCH_COUNT; i += 1) {
  const queueId = pick(QUEUES);
  const isAram = queueId === 450;
  const role = isAram ? "UNKNOWN" : pick(ROLES);
  const [championId, championName] = isAram ? pick(ALL_CHAMPIONS) : pick(CHAMPIONS[role]);
  // Spread matches across the range, minutes precision, strictly ordered.
  const startMs =
    rangeStartMs + Math.floor(((i + rand() * 0.8) / MATCH_COUNT) * span / 60000) * 60000;
  let durationSec = isAram ? int(960, 1500) : int(1380, 2280);
  let win = rand() < 0.54;
  let isRemake = false;
  const minutes = durationSec / 60;
  let kills = int(0, isAram ? 16 : 12);
  let deaths = int(1, isAram ? 12 : 9);
  let assists = int(1, isAram ? 30 : 16);
  const csRate = role === "UTILITY" ? 1.3 : role === "JUNGLE" ? 1.6 : isAram ? 2.6 : 6.4;
  let laneMinions = Math.round(minutes * csRate * (0.8 + rand() * 0.35));
  let neutralMinions =
    role === "JUNGLE" ? Math.round(minutes * 4.8) : isAram ? 0 : int(0, 12);
  let goldEarned = Math.round(minutes * (330 + rand() * 140));
  let damageToChampions = Math.round(minutes * (isAram ? 900 : 620) * (0.7 + rand() * 0.6));
  let teamKills = kills + assists + int(2, 14);

  // Curated edge cases (documented in data/demo/README.md).
  if (i === 6) {
    // Remake: excluded from comparable metrics, still listed in history.
    durationSec = 205;
    win = false;
    isRemake = true;
    kills = 0;
    deaths = 0;
    assists = 0;
    laneMinions = 4;
    neutralMinions = 0;
    goldEarned = 900;
    damageToChampions = 120;
    teamKills = 0;
  }
  if (i === 13 || i === 31) {
    // Deathless wins.
    deaths = 0;
    win = true;
  }
  if (i === 22) {
    // Team kills unavailable -> kill participation must be null.
    teamKills = null;
  }
  if (i === 37) {
    // Missing duration -> excluded from per-minute rates only.
    durationSec = null;
  }

  facts.push({
    matchId: `DEMO_${String(i + 1).padStart(4, "0")}`,
    startedAt: new Date(startMs).toISOString(),
    durationSec,
    queueId,
    championId,
    championName,
    role,
    win,
    isRemake,
    kills,
    deaths,
    assists,
    laneMinions,
    neutralMinions,
    goldEarned,
    damageToChampions,
    teamKills,
  });
}

const player = {
  playerId: "demo-player-1",
  displayName: "Demo Summoner",
  tagLine: "DEMO",
  platform: "LA1",
  summonerLevel: 187,
  profileIconId: null,
  rank: {
    queueId: 420,
    tier: "GOLD",
    division: "II",
    leaguePoints: 47,
    wins: 61,
    losses: 55,
    observedAt: "2026-12-06T11:58:00.000Z",
  },
};

const files = {
  "player.json": player,
  "match-facts.json": facts,
};

function serialize(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}
function writeAtomic(path, text) {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, text, "utf8");
  renameSync(tmp, path);
}

mkdirSync(outDir, { recursive: true });
const fileEntries = [];
for (const [name, value] of Object.entries(files)) {
  const text = serialize(value);
  writeAtomic(join(outDir, name), text);
  fileEntries.push({
    name,
    rows: Array.isArray(value) ? value.length : 1,
    sha256: createHash("sha256").update(text, "utf8").digest("hex"),
  });
}

const manifest = {
  schemaVersion: SCHEMA_VERSION,
  metricVersion: METRIC_VERSION,
  mode: "demo",
  provenance: "synthetic",
  generator: "scripts/generate-demo-data.mjs",
  seed: SEED,
  generatedAt: GENERATED_AT,
  sourceMaxMatchAt: facts.reduce((max, f) => (f.startedAt > max ? f.startedAt : max), ""),
  rangeStart: RANGE_START,
  rangeEnd: RANGE_END,
  files: fileEntries,
};
writeAtomic(join(outDir, "manifest.json"), serialize(manifest));
console.log(`Wrote ${facts.length} synthetic matches to ${outDir}`);
