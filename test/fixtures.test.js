"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseJudgmentMetadata } = require("../ingest/parse.js");

const FIXTURES_DIR = path.join(__dirname, "fixtures");

describe("india-supreme-court-judgments fixture parser", () => {
  it("each fixture has id, date, and case number across 3 decades", () => {
    const files = fs.readdirSync(FIXTURES_DIR).filter((f) => f.endsWith(".json"));
    assert.ok(files.length >= 3, "expected at least 3 decade fixtures");
    for (const f of files) {
      const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, f), "utf8"));
      const rec = parseJudgmentMetadata(raw, f);
      assert.ok(rec.id, `${f}: missing id`);
      assert.ok(rec.decision_date, `${f}: missing date`);
      assert.ok(rec.case_number, `${f}: missing case_number`);
    }
  });
});
