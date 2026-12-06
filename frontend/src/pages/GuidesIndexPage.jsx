import React from 'react';
import { Link } from 'react-router-dom';
import { GUIDES } from '../content/guidesData';

export default function GuidesIndexPage() {
  return (
    <div className="page-stack">
      <section className="card">
        <h1>Supreme Court Judgments API Guides</h1>
        <p className="hero-lead">
          Practical guides for looking up judgment metadata by year, date range, bench judge, and neutral citation.
        </p>

        <div className="guide-list">
          {GUIDES.map((g) => (
            <article key={g.id} className="guide-card">
              <div className="guide-meta mono">
                <span>{g.date}</span>
                <span>{g.readTime}</span>
              </div>
              <h2>
                <Link to={`/guides/${g.id}`}>{g.title}</Link>
              </h2>
              <p>{g.summary}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
