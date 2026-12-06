"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildDatasets, planChangedParquetKeys, dedupeShards, assertCountWithinDropLimit } = require("../ingest/run.js");

const FIXTURES_DIR = path.join(__dirname, "fixtures");

describe("india-supreme-court-judgments ingest pipeline", () => {
  it("normalises judgment fixtures and builds year summary & search index without raw_html", () => {
    const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "1950_1_15_25.json"), "utf8"));
    const out = buildDatasets([raw], { key: "metadata/parquet/year=1950/metadata.parquet" });
    assert.equal(out.judgments.length, 1);
    assert.equal(out.judgments[0].id, "1950_1_15_25");
    assert.equal("raw_html" in out.judgments[0], false);
    assert.ok(out.judgments[0].search_text.includes("ram krishna"));
  });

  it("keeps one copy of a judgment filed under both its decision year and its volume year", () => {
    const twice = { id: "1967_2_18_28", year: 1966 };
    const only = { id: "1967_1_1_9", year: 1966 };
    const out = dedupeShards(new Map([[1966, [twice]], [1967, [twice, only]]]));
    assert.deepEqual(out.get(1966), [twice]);
    assert.deepEqual(out.get(1967), [only]);
  });

  it("refuses a year file that lost more than 10% of its judgments", () => {
    assert.throws(() => assertCountWithinDropLimit(782, 600, "2024"), /drop/i);
    assert.doesNotThrow(() => assertCountWithinDropLimit(782, 780, "2024"));
  });

  it("plans zero changed downloads when S3 ETag matches committed manifest", () => {
    const s3Keys = [{ key: "metadata/parquet/year=1950/metadata.parquet", etag: "\"abc\"", size: 100 }];
    const manifest = { keys: { "metadata/parquet/year=1950/metadata.parquet": { etag: "\"abc\"", size: 100 } } };
    assert.deepEqual(planChangedParquetKeys(s3Keys, manifest), []);
  });
});
