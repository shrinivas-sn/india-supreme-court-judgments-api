import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA_DIR = join(ROOT, 'data');
const OUT_FILE = join(ROOT, 'frontend', 'src', 'generated', 'snapshot.json');

function loadJson(rel) {
  return JSON.parse(readFileSync(join(DATA_DIR, rel), 'utf8'));
}

function stripPublic(rec) {
  if (!rec) return null;
  const { _q, ...pub } = rec;
  return pub;
}

const meta = loadJson('meta.json');
const years = loadJson('years.json');
const judges = loadJson('judges.json');

const pinned = [
  ['1950.json', '1950_1_15_25'],
  ['1990.json', '1990_1_1027_1030'],
  ['2024.json', '2024_10_108_125'],
];

const seen = new Set();
const sample = [];

for (const [file, id] of pinned) {
  const arr = loadJson(join('years', file));
  const hit = arr.find((x) => x.id === id);
  if (hit && !seen.has(hit.id)) {
    seen.add(hit.id);
    sample.push(stripPublic(hit));
  }
}

const recent = loadJson(join('years', '2024.json'));
for (const r of recent) {
  if (sample.length >= 12) break;
  if (!seen.has(r.id)) {
    seen.add(r.id);
    sample.push(stripPublic(r));
  }
}

const snapshot = {
  meta,
  years: [...years].sort((a, b) => b.year - a.year),
  judges: judges.slice(0, 20),
  judgments: sample,
};

mkdirSync(dirname(OUT_FILE), { recursive: true });
writeFileSync(OUT_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.log(`Wrote ${OUT_FILE} (${snapshot.judgments.length} judgments, ${snapshot.years.length} years).`);
