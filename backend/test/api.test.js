'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');
const { ATTRIBUTION } = require('../src/judgments-service');

const readData = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', name), 'utf8'));

function listen(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function getJson(baseUrl, path) {
  const res = await fetch(`${baseUrl}${path}`);
  return { status: res.status, headers: res.headers, body: await res.json() };
}

test('known-truth Supreme Court judgments across 3 decades (1950, 1990, 2024)', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    const j1 = await getJson(url, '/v1/judgments/1950_1_15_25');
    assert.equal(j1.status, 200);
    assert.equal(j1.body.success, true);
    assert.equal(j1.body.data.nc_display, '1950INSC1');
    assert.equal(j1.body.data.decision_date, '1950-03-14');
    assert.match(j1.body.data.petitioner, /RAM KRISHNA RAMNATH AGARWAL/);
    assert.equal('_q' in j1.body.data, false);
    assert.equal(j1.body.meta.attribution, ATTRIBUTION);

    const j2 = await getJson(url, '/v1/judgments/1990INSC91');
    assert.equal(j2.status, 200);
    assert.equal(j2.body.data.id, '1990_1_1027_1030');
    assert.equal(j2.body.data.decision_date, '1990-03-19');
    assert.match(j2.body.data.respondent, /BERGER PAINTS/);

    const j3 = await getJson(url, '/v1/judgments/2024_10_108_125');
    assert.equal(j3.status, 200);
    assert.equal(j3.body.data.nc_display, '2024INSC735');
    assert.equal(j3.body.data.decision_date, '2024-09-25');
    assert.match(j3.body.data.petitioner, /VIJAY SINGH/);
    assert.equal(j3.body.data.author_judge, 'BELA M. TRIVEDI');
    assert.equal(j3.body.data.coram, 'BELA M. TRIVEDI, SATISH CHANDRA SHARMA');

    // Landmark cases: dates and bench sizes as widely reported.
    for (const [id, party, date, bench] of [
      ['1973INSC91', /KESAVANANDA BHARATI/, '1973-04-24', 13],
      ['1978INSC16', /MANEKA GANDHI/, '1978-01-25', 7],
      ['1997INSC604', /VISHAKA/, '1997-08-13', 3],
      ['2017INSC801', /PUTTASWAMY/, '2017-08-24', 9],
      ['2018INSC790', /NAVTEJ SINGH JOHAR/, '2018-09-06', 5],
    ]) {
      const { data } = (await getJson(url, `/v1/judgments/${id}`)).body;
      assert.match(data.title, party);
      assert.equal(data.decision_date, date);
      assert.equal(data.bench_size, `${bench} Judges`);
      assert.equal(data.coram.split(',').length, bench, `${id}: ${data.coram}`);
    }
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('filtering by year/date/bench/language/q, years list, judges filter, health, and CORS *', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    const health = await getJson(url, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), '*');
    assert.equal(health.body.meta.latest_fetched_at, readData('meta.json').fetched_at);
    assert.equal(health.body.data.counts.judgments, readData('years.json').reduce((n, y) => n + y.count, 0));
    assert.equal(health.body.data.counts.years, readData('years.json').length);

    const filtered = await getJson(url, '/v1/judgments?year=2024&q=VASHIST&language=ENG&limit=5');
    assert.equal(filtered.status, 200);
    assert.ok(filtered.body.data.length >= 1);
    assert.equal(filtered.body.data[0].id, '2024_1_1_10');
    assert.equal('_q' in filtered.body.data[0], false);

    const range = await getJson(url, '/v1/judgments?from=2024-01-01&to=2024-01-05&bench=MAHESHWARI');
    assert.equal(range.status, 200);
    assert.ok(range.body.data.some((x) => x.id === '2024_1_1_10'));

    // Reported in the 1967 volume but decided in 1966: one record, filed under the decision year.
    const once = await getJson(url, '/v1/judgments?q=1966INSC243');
    assert.equal(once.body.meta.total_matched, 1);
    assert.equal(once.body.data[0].id, '1967_2_18_28');
    assert.equal(once.body.data[0].year, 1966);
    assert.equal(once.body.data[0].reported_year, 1967);
    assert.match(once.body.data[0].source_url, /year=1967\/english\/1967_2_18_28_EN\.pdf$/);

    const years = await getJson(url, '/v1/years');
    assert.equal(years.status, 200);
    assert.equal(years.body.data.length, readData('years.json').length);

    const judges = await getJson(url, '/v1/judges?q=PASAYAT');
    assert.equal(judges.status, 200);
    assert.ok(judges.body.data.some((j) => j.name === 'ARIJIT PASAYAT'));
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('validation returns 400 on bad year/dates/limit/hostile params, 404 on unknown id, and 429 on rate limit', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    for (const bad of [
      '/v1/judgments?year=abc',
      '/v1/judgments?year=1800',
      '/v1/judgments?from=2024-02-30',
      '/v1/judgments?from=2024-05-01&to=2024-01-01',
      '/v1/judgments?limit=101',
      '/v1/judgments?limit=0',
      '/v1/judgments?year[a]=2024',
      '/v1/judgments?q=a&q=b',
      '/v1/judgments/%',
    ]) {
      const res = await getJson(url, bad);
      assert.equal(res.status, 400, bad);
      assert.equal(res.body.success, false);
    }

    for (const [path404, code] of [
      ['/v1/judgments?language=XXX', 'UNKNOWN_LANGUAGE'],
    ]) {
      const res = await getJson(url, path404);
      assert.equal(res.status, 404, path404);
      assert.equal(res.body.error.code, code);
      assert.match(res.body.error.message, /Valid values: /);
    }

    const notFound = await getJson(url, '/v1/judgments/1999_999_999_999');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error.code, 'NOT_FOUND');
  } finally {
    await new Promise((r) => server.close(r));
  }

  const rlApp = createApp({ rateLimitMax: 1, quiet: true }).app;
  const rl = await listen(rlApp);
  try {
    const first = await getJson(rl.url, '/v1/years');
    assert.equal(first.status, 200);
    const second = await getJson(rl.url, '/v1/years');
    assert.equal(second.status, 429);
    assert.equal(second.body.error.code, 'RATE_LIMITED');
  } finally {
    await new Promise((r) => rl.server.close(r));
  }
});
