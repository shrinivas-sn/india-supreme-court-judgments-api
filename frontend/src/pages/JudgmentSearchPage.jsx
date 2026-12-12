import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import StatusBadge from '../components/StatusBadge';
import data from '../generated/judgment-search.json';
import { useSiteOrigin } from '../lib/site';

export default function JudgmentSearchPage() {
  const origin = useSiteOrigin();
  const [queryText, setQueryText] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [language, setLanguage] = useState('');
  const [items, setItems] = useState(data.sample_judgments);
  const [totalMatched, setTotalMatched] = useState(data.counts.judgments);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function buildParams() {
    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
    if (yearFilter) params.set('year', yearFilter);
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    if (language) params.set('language', language);
    return params;
  }

  async function runSearch(e) {
    e?.preventDefault();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);

    const params = buildParams();
    params.set('limit', '20');

    try {
      const res = await fetch(`/v1/judgments?${params.toString()}`, { signal: ctrl.signal });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || `HTTP ${res.status}`);
      } else {
        setItems(json.data);
        setTotalMatched(json.meta?.total_matched ?? json.data.length);
        setHasSearched(true);
      }
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  function resetFilters() {
    setQueryText('');
    setYearFilter('');
    setFromDate('');
    setToDate('');
    setLanguage('');
    setItems(data.sample_judgments);
    setTotalMatched(data.counts.judgments);
    setHasSearched(false);
    setError(null);
  }

  const qs = buildParams().toString();
  const examplePath = qs ? `/v1/judgments?${qs}` : '/v1/judgments?q=bharat&year=2024&language=ENG';

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Supreme Court of India judgment search</h1>
        <p className="hero-lead">
          Search {data.counts.judgments.toLocaleString('en-IN')} published Supreme Court of India judgment records
          ({data.counts.first_year}–{data.counts.last_year}) by party name, keywords, year, date range, or language, and open
          the official PDF. Publishes historical judgment metadata for reference only—not live pending case status or legal advice.
        </p>

        <div className="metric-grid">
          <div className="metric-cell">
            <span className="metric-num">{data.counts.judgments.toLocaleString('en-IN')}</span>
            <span className="metric-label">Judgments Indexed</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{data.counts.years}</span>
            <span className="metric-label">Years ({data.counts.first_year}–{data.counts.last_year})</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{data.counts.judges}</span>
            <span className="metric-label">Bench Judges</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{data.languages.length}</span>
            <span className="metric-label">Sample Languages</span>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Search by Party Name, Year, Date Range, or Language</h2>
        <p className="section-sub">
          Queries <code>GET /v1/judgments</code> live.{' '}
          {hasSearched
            ? `Showing up to 20 of ${totalMatched.toLocaleString('en-IN')} matching judgments.`
            : `Showing ${data.sample_judgments.length} featured records from ${data.counts.first_year}–${data.counts.last_year} until you search.`}
        </p>

        <form className="lookup-form" onSubmit={runSearch}>
          <div className="field-group">
            <label htmlFor="js-query">Party Name or Words</label>
            <input
              id="js-query"
              type="text"
              placeholder="e.g. bharat, kesavananda, 2024INSC477"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>

          <CustomSelect
            id="js-year"
            label="Year"
            value={yearFilter}
            onChange={setYearFilter}
            options={data.years.map((y) => ({
              value: String(y.year),
              label: `${y.year} (${y.count.toLocaleString('en-IN')})`,
            }))}
            placeholder="All years"
          />

          <div className="field-group">
            <label htmlFor="js-from">From Date</label>
            <input
              id="js-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="js-to">To Date</label>
            <input
              id="js-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <CustomSelect
            id="js-language"
            label="Language"
            value={language}
            onChange={setLanguage}
            options={data.languages.map((lang) => ({ value: lang, label: lang }))}
            placeholder="Any language"
          />

          <div className="lookup-submit">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Searching...' : 'Search Judgments'}
            </button>
            <button type="button" className="btn-secondary" onClick={resetFilters}>
              Reset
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
                <th>Title (Parties)</th>
                <th>Bench</th>
                <th>Languages</th>
                <th>Official PDF</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6}>No judgments matched those filters. Clear a filter and search again.</td>
                </tr>
              ) : (
                items.map((j) => (
                  <tr key={j.id}>
                    <td className="mono">{j.decision_date}</td>
                    <td className="mono">
                      <div>{j.nc_display || j.citation || j.id}</div>
                      <small>{j.case_number || '—'}</small>
                    </td>
                    <td>
                      <strong>{j.title}</strong>
                    </td>
                    <td>{j.coram || j.author_judge || j.bench_size || '—'}</td>
                    <td>
                      <StatusBadge languages={j.available_languages} />
                    </td>
                    <td>
                      {j.source_url ? (
                        <a href={j.source_url} target="_blank" rel="noopener noreferrer">
                          Official PDF
                        </a>
                      ) : (
                        '—'
                      )}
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
          <h2>Recent Year Counts</h2>
          <p className="section-sub">
            Summary judgment counts by year from build-time index ({data.counts.first_year}–{data.counts.last_year}).
          </p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Judgments</th>
                </tr>
              </thead>
              <tbody>
                {data.years.slice(0, 10).map((y) => (
                  <tr key={y.year}>
                    <td className="mono">{y.year}</td>
                    <td className="mono">{y.count.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Use this as an API</h2>
          <p className="section-sub">
            Run this exact filter directly against <code>GET /v1/judgments</code> with no API key.
          </p>
          <CodeSnippet language="bash" code={`curl -s "${origin}${examplePath}"`} />
          <p className="section-sub">
            <Link to="/docs">Read /v1/judgments API docs</Link> or{' '}
            <Link to="/playground">open the interactive Playground</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
