"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { parquetReadObjects } = require("hyparquet");
const { compressors } = require("hyparquet-compressors");
const { parseJudgmentMetadata } = require("./parse.js");

const BUCKET_URL = "https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com";
const DATA_DIR = path.join(__dirname, "..", "data");

function extractTag(xml, tag) {
  const m = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(xml);
  return m ? m[1] : null;
}

function decodeXml(s) {
  return String(s || "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'");
}

async function listParquetKeys() {
  let token = null;
  const keys = [];
  do {
    const params = new URLSearchParams({ "list-type": "2", prefix: "metadata/parquet/", "max-keys": "1000" });
    if (token) params.set("continuation-token", token);
    const res = await fetch(`${BUCKET_URL}/?${params.toString()}`, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`S3 list failed (${res.status})`);
    const xml = await res.text();
    for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const block = m[1];
      const key = decodeXml(extractTag(block, "Key"));
      if (!key.endsWith(".parquet")) continue;
      const etag = decodeXml(extractTag(block, "ETag"));
      const size = Number(extractTag(block, "Size") || 0);
      const ym = /year=(\d{4})/.exec(key);
      keys.push({ key, etag, size, year: ym ? ym[1] : null });
    }
    token = extractTag(xml, "IsTruncated") === "true" ? decodeXml(extractTag(xml, "NextContinuationToken")) : null;
  } while (token);
  return keys.sort((a, b) => a.key.localeCompare(b.key));
}

function planChangedParquetKeys(s3Keys, manifest) {
  const prev = (manifest && manifest.keys) || {};
  return s3Keys.filter((item) => !prev[item.key] || prev[item.key].etag !== item.etag);
}

function buildDatasets(rawRows, { key = "" } = {}) {
  const judgments = [];
  let dropped = 0;
  for (const row of rawRows) {
    const rec = parseJudgmentMetadata(row, key);
    delete rec._source_key;
    if (!rec.id || !rec.decision_date) {
      dropped += 1;
      continue;
    }
    const searchText = [rec.title, rec.petitioner, rec.respondent, rec.case_number, rec.case_id, rec.nc_display]
      .filter(Boolean)
      .join(" | ")
      .toLowerCase();
    judgments.push({ ...rec, search_text: searchText });
  }
  judgments.sort((a, b) => (a.decision_date || "").localeCompare(b.decision_date || "") || a.id.localeCompare(b.id));
  return { judgments, dropped };
}

function stripForShard(j) {
  const { search_text, ...rest } = j;
  return { ...rest, _q: search_text };
}

function assertCountWithinDropLimit(prevCount, nextCount, label) {
  if (prevCount > 0 && nextCount < prevCount * 0.9) {
    throw new Error(`${label} count drop > 10% (${prevCount} -> ${nextCount}); refusing write`);
  }
}

/** Upstream files a judgment under its decision year and again under its report volume year; keep the first. */
function dedupeShards(shards) {
  const owner = new Map();
  for (const [shardYear, records] of shards) {
    for (const r of records) {
      if (!owner.has(r.id) || r.year === shardYear) owner.set(r.id, shardYear);
    }
  }
  return new Map([...shards].map(([y, records]) => [y, records.filter((r) => owner.get(r.id) === y)]));
}

function dedupeShardFiles(shardsDir) {
  const files = fs.readdirSync(shardsDir).filter((f) => /^\d{4}\.json$/.test(f)).sort();
  const shards = new Map(files.map((f) => [Number(f.slice(0, 4)), JSON.parse(fs.readFileSync(path.join(shardsDir, f), "utf8"))]));
  for (const [y, records] of dedupeShards(shards)) {
    if (records.length !== shards.get(y).length) {
      fs.writeFileSync(path.join(shardsDir, `${y}.json`), `${JSON.stringify(records)}\n`);
    }
  }
}

function rebuildSummaries(shardsDir, outDir) {
  const files = fs.existsSync(shardsDir) ? fs.readdirSync(shardsDir).filter((f) => /^\d{4}\.json$/.test(f)).sort() : [];
  const years = [];
  const judgeCounts = new Map();
  let totalJudgments = 0;

  for (const file of files) {
    const yr = Number(file.replace(".json", ""));
    const records = JSON.parse(fs.readFileSync(path.join(shardsDir, file), "utf8"));
    years.push({ year: yr, count: records.length });
    totalJudgments += records.length;
    for (const r of records) {
      if (!r.coram) continue;
      for (const name of String(r.coram).split(",")) {
        const clean = name.replace(/\*/g, "").trim();
        if (!clean) continue;
        judgeCounts.set(clean, (judgeCounts.get(clean) || 0) + 1);
      }
    }
  }

  const judges = [...judgeCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  fs.writeFileSync(path.join(outDir, "years.json"), `${JSON.stringify(years, null, 2)}\n`);
  fs.writeFileSync(path.join(outDir, "judges.json"), `${JSON.stringify(judges)}\n`);
  fs.writeFileSync(
    path.join(outDir, "meta.json"),
    `${JSON.stringify(
      {
        source: "Indian Supreme Court Judgments (AWS Open Data, Dattam Labs, from eCourts)",
        attribution: "Data: Indian Supreme Court Judgments (Dattam Labs, AWS Open Data, CC-BY-4.0), from eCourts.",
        source_url: "https://registry.opendata.aws/indian-supreme-court-judgments/",
        fetched_at: new Date().toISOString(),
        counts: { years: years.length, judgments: totalJudgments, judges: judges.length },
      },
      null,
      2
    )}\n`
  );
  return { years: years.length, judgments: totalJudgments, judges: judges.length };
}

async function run({ outDir = DATA_DIR } = {}) {
  const shardsDir = path.join(outDir, "years");
  const manifestPath = path.join(outDir, "manifest.json");
  fs.mkdirSync(shardsDir, { recursive: true });

  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : { keys: {}, dropped: 0 };
  const s3Keys = await listParquetKeys();
  const changed = planChangedParquetKeys(s3Keys, manifest);
  let totalDropped = 0;

  if (changed.length > 0) {
    for (const item of changed) {
      const res = await fetch(`${BUCKET_URL}/${item.key}`, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`Failed to fetch ${item.key}: HTTP ${res.status}`);
      const ab = await res.arrayBuffer();
      const rawRows = await parquetReadObjects({ file: ab, compressors });
      const { judgments, dropped } = buildDatasets(rawRows, { key: item.key });
      assertCountWithinDropLimit(manifest.keys[item.key]?.count || 0, judgments.length, item.key);
      totalDropped += dropped;
      const yearLabel = item.year || "unknown";
      fs.writeFileSync(
        path.join(shardsDir, `${yearLabel}.json`),
        `${JSON.stringify(judgments.map(stripForShard))}\n`
      );
      manifest.keys[item.key] = { etag: item.etag, size: item.size, count: judgments.length, dropped };
    }
    manifest.dropped = Object.values(manifest.keys).reduce((sum, v) => sum + (v.dropped || 0), 0);
    manifest.updated_at = new Date().toISOString();
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    dedupeShardFiles(shardsDir);
    const summary = rebuildSummaries(shardsDir, outDir);
    console.log(`years=${summary.years} judgments=${summary.judgments} changed=${changed.length} dropped=${totalDropped}`);
    return { ...summary, changed: changed.length, dropped: totalDropped };
  }

  const meta = fs.existsSync(path.join(outDir, "meta.json"))
    ? JSON.parse(fs.readFileSync(path.join(outDir, "meta.json"), "utf8"))
    : rebuildSummaries(shardsDir, outDir);
  const years = meta.counts ? meta.counts.years : meta.years;
  const judgments = meta.counts ? meta.counts.judgments : meta.judgments;
  console.log(`years=${years} judgments=${judgments} changed=0 dropped=0`);
  return { years, judgments, changed: 0, dropped: 0 };
}

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run, listParquetKeys, planChangedParquetKeys, buildDatasets, rebuildSummaries, dedupeShards, assertCountWithinDropLimit };
