'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ATTRIBUTION = 'Data: Indian Supreme Court Judgments (Dattam Labs, AWS Open Data, CC-BY-4.0), from eCourts.';
const SOURCE_NAME = 'Indian Supreme Court Judgments (AWS Open Data, Dattam Labs, from eCourts)';
const SOURCE_URL = 'https://registry.opendata.aws/indian-supreme-court-judgments/';
const DEFAULT_DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const MAX_QUERY_LEN = 120;

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function normFold(text) {
  return String(text || '').normalize('NFKC').toLowerCase();
}

function rejectBracketedKeys(query) {
  for (const key of Object.keys(query || {})) {
    if (key.includes('[') || key.includes(']')) {
      throw new ApiError(400, 'INVALID_PARAM', 'Nested or array query parameters are not supported.');
    }
  }
}

function cleanStringParam(raw, name) {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be a string.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > MAX_QUERY_LEN) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' exceeds ${MAX_QUERY_LEN} characters.`);
  }
  return trimmed;
}

function parseIntRange(raw, name, defaultVal, minVal, maxVal) {
  if (raw === undefined || raw === '') return defaultVal;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw.trim())) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be an integer between ${minVal} and ${maxVal}.`);
  }
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < minVal || n > maxVal) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be an integer between ${minVal} and ${maxVal}.`);
  }
  return n;
}

function parseYearParam(raw) {
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw !== 'string' || !/^\d{4}$/.test(raw.trim())) {
    throw new ApiError(400, 'INVALID_PARAM', "'year' must be a 4-digit year (e.g. 1950..2026).");
  }
  const n = Number(raw.trim());
  if (n < 1950 || n > 2100) {
    throw new ApiError(400, 'INVALID_PARAM', "'year' must be between 1950 and 2100.");
  }
  return n;
}

function parseDateParam(raw, name) {
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be a YYYY-MM-DD date.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!m) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must match YYYY-MM-DD.`);
  }
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== mo || dt.getUTCDate() !== d) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' is not a valid calendar date.`);
  }
  return trimmed;
}

function stripPublicRecord(rec) {
  if (!rec || !('_q' in rec)) return rec;
  const { _q, ...pub } = rec;
  return pub;
}

/** CONVENTIONS: an unknown enum-like value is a 404 that lists the valid values. */
function unknownValue(name, value, valid) {
  return new ApiError(404, `UNKNOWN_${name.toUpperCase()}`, `Unknown ${name} '${String(value).slice(0, 64)}'. Valid values: ${valid.join(', ')}.`, {
    valid_values: valid,
  });
}

const LANGUAGE_CODES = ['ASM', 'BEN', 'ENG', 'GAR', 'GUJ', 'HIN', 'KAN', 'KAS', 'KHA', 'KOK', 'MAL', 'MAR', 'NEP', 'ORI', 'PUN', 'SAN', 'TAM', 'TEL', 'URD'];

function createJudgmentsService({ dataDir = DEFAULT_DATA_DIR } = {}) {
  const years = readJson(path.join(dataDir, 'years.json'));
  const judges = readJson(path.join(dataDir, 'judges.json'));
  const meta = readJson(path.join(dataDir, 'meta.json'));
  const shardsDir = path.join(dataDir, 'years');

  const availableYearsDesc = years.map((y) => y.year).sort((a, b) => b - a);
  const shardCache = new Map();

  function loadShard(yearNum) {
    if (shardCache.has(yearNum)) return shardCache.get(yearNum);
    const shardPath = path.join(shardsDir, `${yearNum}.json`);
    if (!fs.existsSync(shardPath)) {
      const empty = { records: [], byId: new Map(), byNc: new Map() };
      shardCache.set(yearNum, empty);
      return empty;
    }
    const rawList = readJson(shardPath);
    const byId = new Map();
    const byNc = new Map();
    const records = new Array(rawList.length);
    for (let i = 0; i < rawList.length; i += 1) {
      const raw = rawList[i];
      const pub = stripPublicRecord(raw);
      const qHay = raw._q
        ? normFold(raw._q)
        : normFold(
            `${pub.title || ''} ${pub.petitioner || ''} ${pub.respondent || ''} ${pub.case_number || ''} ${pub.case_id || ''} ${pub.nc_display || ''}`,
          );
      const entry = {
        pub,
        qHay,
        benchFold: normFold(`${pub.coram || ''} ${pub.author_judge || ''}`),
        langs: new Set((pub.available_languages || []).map((l) => String(l).toUpperCase())),
        date: pub.decision_date || '',
      };
      records[i] = entry;
      if (pub.id) byId.set(String(pub.id).toLowerCase(), pub);
      if (pub.nc_display) byNc.set(String(pub.nc_display).toLowerCase(), pub);
    }
    const shard = { records, byId, byNc };
    shardCache.set(yearNum, shard);
    return shard;
  }

  function getJudgments(query = {}) {
    rejectBracketedKeys(query);
    const q = cleanStringParam(query.q, 'q');
    const year = parseYearParam(query.year);
    const from = parseDateParam(query.from, 'from');
    const to = parseDateParam(query.to, 'to');
    if (from && to && from > to) {
      throw new ApiError(400, 'INVALID_PARAM', "'from' date must be less than or equal to 'to' date.");
    }
    const bench = cleanStringParam(query.bench, 'bench');
    const language = cleanStringParam(query.language, 'language');
    const limit = parseIntRange(query.limit, 'limit', 20, 1, 100);
    const offset = parseIntRange(query.offset, 'offset', 0, 0, 50000);

    const qFold = q ? normFold(q) : null;
    const benchFold = bench ? normFold(bench) : null;
    const langUp = language ? language.toUpperCase() : null;
    if (langUp && !LANGUAGE_CODES.includes(langUp)) throw unknownValue('language', language, LANGUAGE_CODES);
    const fromYr = from ? Number(from.slice(0, 4)) - 1 : null; // SCR volume year can trail decision year by 1
    const toYr = to ? Number(to.slice(0, 4)) + 1 : null;

    let targetYears = availableYearsDesc;
    if (year !== undefined) {
      targetYears = [year];
    } else if (fromYr !== null || toYr !== null) {
      targetYears = availableYearsDesc.filter((y) => (fromYr === null || y >= fromYr) && (toYr === null || y <= toYr));
    }

    const matched = [];
    for (const yr of targetYears) {
      const shard = loadShard(yr);
      for (const entry of shard.records) {
        if (from && entry.date < from) continue;
        if (to && entry.date > to) continue;
        if (langUp && !entry.langs.has(langUp)) continue;
        if (benchFold && !entry.benchFold.includes(benchFold)) continue;
        if (qFold && !entry.qHay.includes(qFold)) continue;
        matched.push(entry.pub);
      }
    }

    return {
      items: matched.slice(offset, offset + limit),
      totalMatched: matched.length,
      filters: {
        q: q ?? null,
        year: year ?? null,
        from: from ?? null,
        to: to ?? null,
        bench: bench ?? null,
        language: langUp ?? null,
        limit,
        offset,
      },
    };
  }

  function getJudgmentById(rawId) {
    const clean = cleanStringParam(rawId, 'id');
    if (!clean) {
      throw new ApiError(400, 'INVALID_PARAM', 'Judgment id is required.');
    }
    const key = clean.toLowerCase();

    const candidateYears = [];
    const idPrefix = /^(\d{4})_/.exec(clean);
    const ncPrefix = /^(\d{4})insc/i.exec(clean);
    if (idPrefix) {
      candidateYears.push(Number(idPrefix[1]), Number(idPrefix[1]) - 1);
    } else if (ncPrefix) {
      const y = Number(ncPrefix[1]);
      candidateYears.push(y, y + 1);
    }

    const seen = new Set();
    const searchOrder = [];
    for (const y of [...candidateYears, ...availableYearsDesc]) {
      if (!seen.has(y)) {
        seen.add(y);
        searchOrder.push(y);
      }
    }

    for (const y of searchOrder) {
      const shard = loadShard(y);
      const hit = shard.byId.get(key) || shard.byNc.get(key);
      if (hit) return hit;
    }

    throw new ApiError(404, 'NOT_FOUND', `Judgment '${clean.slice(0, 32)}' not found.`);
  }

  function getYears() {
    return years;
  }

  function getJudges(query = {}) {
    rejectBracketedKeys(query);
    const q = cleanStringParam(query.q, 'q');
    if (!q) return judges;
    const qFold = normFold(q);
    return judges.filter((j) => normFold(j.name).includes(qFold));
  }

  function getMeta() {
    return {
      ...meta,
      storage_mode: 'committed-year-shards',
      disclaimer: 'Judgment metadata from AWS Open Data (CC-BY-4.0) / eCourts. Not legal advice or an official court copy.',
    };
  }

  return {
    getJudgments,
    getJudgmentById,
    getYears,
    getJudges,
    getMeta,
    attribution: ATTRIBUTION,
    sourceName: SOURCE_NAME,
    sourceUrl: SOURCE_URL,
  };
}

module.exports = {
  ApiError,
  ATTRIBUTION,
  SOURCE_NAME,
  SOURCE_URL,
  createJudgmentsService,
};
