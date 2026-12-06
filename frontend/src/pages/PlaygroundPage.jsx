import React, { useEffect, useRef, useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import snapshot from '../generated/snapshot.json';
import { useSiteOrigin } from '../lib/site';

const ENDPOINTS = [
  { value: '/v1/judgments', label: 'GET /v1/judgments' },
  { value: '/v1/judgments/1950_1_15_25', label: 'GET /v1/judgments/1950_1_15_25 (1950INSC1)' },
  { value: '/v1/judgments/1990_1_1027_1030', label: 'GET /v1/judgments/1990_1_1027_1030 (Berger Paints)' },
  { value: '/v1/judgments/2024_10_108_125', label: 'GET /v1/judgments/2024_10_108_125 (2024INSC735)' },
  { value: '/v1/years', label: 'GET /v1/years' },
  { value: '/v1/judges', label: 'GET /v1/judges' },
  { value: '/health', label: 'GET /health' },
];

export default function PlaygroundPage() {
  const origin = useSiteOrigin();
  const [endpoint, setEndpoint] = useState('/v1/judgments');
  const [qVal, setQVal] = useState('');
  const [yearVal, setYearVal] = useState('2024');
  const [benchVal, setBenchVal] = useState('');
  const [langVal, setLangVal] = useState('');
  const [limitVal, setLimitVal] = useState('5');
  const [statusCode, setStatusCode] = useState(null);
  const [responseBody, setResponseBody] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function buildPath() {
    const params = new URLSearchParams();
    if (endpoint === '/v1/judgments') {
      if (qVal.trim()) params.set('q', qVal.trim());
      if (yearVal) params.set('year', yearVal);
      if (benchVal.trim()) params.set('bench', benchVal.trim());
      if (langVal.trim()) params.set('language', langVal.trim());
      if (limitVal.trim()) params.set('limit', limitVal.trim());
    } else if (endpoint === '/v1/judges') {
      if (qVal.trim()) params.set('q', qVal.trim());
    } else {
      return endpoint;
    }
    const qs = params.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
  }

  const requestPath = buildPath();

  async function executeQuery(e) {
    e?.preventDefault();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const res = await fetch(requestPath, { signal: ctrl.signal });
      setStatusCode(res.status);
      setResponseBody(await res.json());
    } catch (err) {
      if (err.name !== 'AbortError') {
        setStatusCode(null);
        setResponseBody({ success: false, error: { code: 'NETWORK_ERROR', message: err.message } });
      }
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Interactive API Playground</h1>
        <p className="hero-lead">
          Query Indian Supreme Court judgment metadata by party, year, bench judge, language, or neutral citation directly in your browser.
        </p>

        <form className="playground-form" onSubmit={executeQuery}>
          <CustomSelect
            id="pg-endpoint"
            label="Endpoint"
            value={endpoint}
            onChange={setEndpoint}
            options={ENDPOINTS}
            placeholder="Select endpoint"
          />

          {endpoint === '/v1/judgments' ? (
            <>
              <div className="field-group">
                <label htmlFor="pg-q">Search (q)</label>
                <input
                  id="pg-q"
                  type="text"
                  placeholder="e.g. VASHIST"
                  value={qVal}
                  onChange={(e) => setQVal(e.target.value)}
                />
              </div>
              <CustomSelect
                id="pg-year"
                label="Year"
                value={yearVal}
                onChange={setYearVal}
                options={snapshot.years.map((y) => ({ value: String(y.year), label: String(y.year) }))}
                placeholder="Any year"
              />
              <div className="field-group">
                <label htmlFor="pg-bench">Bench Judge</label>
                <input
                  id="pg-bench"
                  type="text"
                  placeholder="e.g. MAHESHWARI"
                  value={benchVal}
                  onChange={(e) => setBenchVal(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label htmlFor="pg-lang">Language</label>
                <input
                  id="pg-lang"
                  type="text"
                  placeholder="e.g. ENG, HIN"
                  value={langVal}
                  onChange={(e) => setLangVal(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label htmlFor="pg-limit">Limit</label>
                <input
                  id="pg-limit"
                  type="number"
                  min="1"
                  max="100"
                  value={limitVal}
                  onChange={(e) => setLimitVal(e.target.value)}
                />
              </div>
            </>
          ) : null}

          {endpoint === '/v1/judges' ? (
            <div className="field-group">
              <label htmlFor="pg-judge-q">Judge Filter (q)</label>
              <input
                id="pg-judge-q"
                type="text"
                placeholder="e.g. PASAYAT"
                value={qVal}
                onChange={(e) => setQVal(e.target.value)}
              />
            </div>
          ) : null}

          <div className="lookup-submit">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>

        <CodeSnippet language="bash" code={`curl -s "${origin}${requestPath}"`} />

        {responseBody ? (
          <div className="response-panel" aria-live="polite">
            <div className="response-head">
              <strong>Response</strong>
              {statusCode ? <span className="mono">{`HTTP ${statusCode}`}</span> : null}
            </div>
            <JsonViewer data={responseBody} />
          </div>
        ) : (
          <p className="section-sub">Click Send Request to inspect the live JSON response.</p>
        )}
      </section>
    </div>
  );
}
