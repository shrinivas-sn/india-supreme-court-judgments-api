import React from 'react';

export default function StatusBadge({ languages }) {
  const list = Array.isArray(languages) ? languages : [];
  return (
    <span className="pill-group">
      {list.slice(0, 4).map((lang) => (
        <span key={lang} className="status-pill">
          {lang}
        </span>
      ))}
    </span>
  );
}
