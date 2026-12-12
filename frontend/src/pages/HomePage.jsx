import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';
import { useSiteOrigin } from '../lib/site';

export default function HomePage() {
  const origin = useSiteOrigin();
  const [queryText, setQueryText] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [benchFilter, setBenchFilter] = useState('');
  const [items, setItems] = useState(snapshot.judgments);
  const [totalMatched, setTotalMatched] = useState(snapshot.meta.counts.judgments);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function runFilter(e) {
    e.preventDefault();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
    if (yearFilter) params.set('year', yearFilter);
    if (benchFilter.trim()) params.set('bench', benchFilter.trim());
    params.set('limit', '12');

    try {
      const res = await fetch(`/v1/judgments?${params.toString()}`, { signal: ctrl.signal });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || `HTTP ${res.status}`);
      } else {
        setItems(json.data);
        setTotalMatched(json.meta?.total_matched ?? json.data.length);
      }
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Supreme Court of India Judgments API</h1>
        <p className="hero-lead">
          Keyless JSON REST API indexing {snapshot.meta.counts.judgments.toLocaleString('en-IN')} Supreme Court of India judgment metadata records across {snapshot.meta.counts.years} years (1950–2026) with direct links to official judgment PDFs. For reference only, not legal advice.
        </p>

        <div className="metric-grid">
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.judgments.toLocaleString('en-IN')}</span>
            <span className="metric-label">Judgments Indexed</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.years}</span>
            <span className="metric-label">Years (1950–2026)</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.judges}</span>
            <span className="metric-label">Bench Judges</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">CC-BY-4.0</span>
            <span className="metric-label">AWS Open Data</span>
          </div>
        </div>

        <div className="hero-actions">
          <Link to="/judgment-search" className="btn-primary">
            Search Judgments
          </Link>
          <Link to="/playground" className="btn-secondary">
            Open Playground
          </Link>
          <Link to="/docs" className="btn-secondary">
            Read API Docs
          </Link>
        </div>
      </section>

      <section className="card">
        <h2>Search Judgment Metadata</h2>
        <p className="section-sub">
          Filter live via <code>GET /v1/judgments</code>. Showing up to 12 of {totalMatched.toLocaleString('en-IN')} matching judgments.
        </p>

        <form className="lookup-form" onSubmit={runFilter}>
          <div className="field-group">
            <label htmlFor="home-query">Party, Case No. or Citation</label>
            <input
              id="home-query"
              type="text"
              placeholder="e.g. Berger Paints, 1950INSC1"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>

          <CustomSelect
            id="home-year"
            label="Year"
            value={yearFilter}
            onChange={setYearFilter}
            options={snapshot.years.map((y) => ({
              value: String(y.year),
              label: `${y.year} (${y.count})`,
            }))}
            placeholder="All years"
          />

          <div className="field-group">
            <label htmlFor="home-bench">Bench Judge</label>
            <input
              id="home-bench"
              type="text"
              placeholder="e.g. PASAYAT, KANIA"
              value={benchFilter}
              onChange={(e) => setBenchFilter(e.target.value)}
            />
          </div>

          <div className="lookup-submit">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Searching...' : 'Filter Judgments'}
            </button>
          </div>
        </form>

        {error ? (
          <p className="inline-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Citation / Case No.</th>
                <th>Parties</th>
                <th>Languages</th>
                <th>PDF</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5}>No judgments matched those filters. Clear a field and filter again.</td>
                </tr>
              ) : (
                items.slice(0, 12).map((j) => (
                  <tr key={j.id}>
                    <td className="mono">{j.decision_date}</td>
                    <td className="mono">
                      <div>{j.nc_display || j.id}</div>
                      <small>{j.case_number || '—'}</small>
                    </td>
                    <td>
                      <strong>{j.title}</strong>
                    </td>
                    <td>
                      <StatusBadge languages={j.available_languages} />
                    </td>
                    <td>
                      <a href={j.source_url} target="_blank" rel="noopener noreferrer">
                        Official PDF
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="split-grid">
        <div className="card">
          <h2>Top Bench Judges</h2>
          <p className="section-sub">
            Sample counts from <code>GET /v1/judges</code>.
          </p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Judge</th>
                  <th>Judgments</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.judges.slice(0, 6).map((jg) => (
                  <tr key={jg.name}>
                    <td>{jg.name}</td>
                    <td className="mono">{jg.count.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Quickstart Request</h2>
          <p className="section-sub">
            Retrieve a judgment record by path ID or neutral citation (e.g. <code>1950INSC1</code>).
          </p>
          <CodeSnippet language="bash" code={`curl -s "${origin}/v1/judgments/1950_1_15_25"`} />
          <p className="section-sub">
            Read the <Link to="/guides/searching-supreme-court-judgments-by-year-bench-and-citation">year &amp; citation guide</Link> or check <Link to="/status">dataset status</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
