'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../src/app');
const { ATTRIBUTION } = require('../src/judgments-service');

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
    assert.equal(health.body.data.counts.judgments, 43596);
    assert.equal(health.body.data.counts.years, 77);

    const filtered = await getJson(url, '/v1/judgments?year=2024&q=VASHIST&language=ENG&limit=5');
    assert.equal(filtered.status, 200);
    assert.ok(filtered.body.data.length >= 1);
    assert.equal(filtered.body.data[0].id, '2024_1_1_10');
    assert.equal('_q' in filtered.body.data[0], false);

    const range = await getJson(url, '/v1/judgments?from=2024-01-01&to=2024-01-05&bench=MAHESHWARI');
    assert.equal(range.status, 200);
    assert.ok(range.body.data.some((x) => x.id === '2024_1_1_10'));

    const years = await getJson(url, '/v1/years');
    assert.equal(years.status, 200);
    assert.equal(years.body.data.length, 77);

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
