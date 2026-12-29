import React, { useMemo, useState } from 'react';
import { Crosshair, Filter, Wand2 } from 'lucide-react';
import { LINT_CATEGORIES, LINT_CATEGORY_META } from '../nlp/types.ts';
import type { LintCategory, LintFinding, LintSummary } from '../nlp/types.ts';

interface FindingsListProps {
  findings: readonly LintFinding[];
  summary: LintSummary;
  onApplyFix: (finding: LintFinding) => void;
  onJumpToFinding: (finding: LintFinding) => void;
  onApplyAllSafe: () => void;
}

export const FindingsList: React.FC<FindingsListProps> = ({
  findings,
  summary,
  onApplyFix,
  onJumpToFinding,
  onApplyAllSafe,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<LintCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return findings.filter((f) => {
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        f.matchedText.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.explanation.toLowerCase().includes(q) ||
        f.ruleId.toLowerCase().includes(q)
      );
    });
  }, [findings, categoryFilter, query]);

  return (
    <section className="panel findings-section" aria-labelledby="findings-heading">
      <div className="panel-header">
        <h2 id="findings-heading" className="panel-title">
          <Filter size={14} aria-hidden="true" /> Diagnostic Findings ({filtered.length} / {findings.length})
        </h2>
        <div className="findings-controls">
          <label htmlFor="finding-category" className="sr-only">
            Filter by category
          </label>
          <select
            id="finding-category"
            className="sample-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as LintCategory | 'all')}
          >
            <option value="all">All categories ({summary.total})</option>
            {LINT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {LINT_CATEGORY_META[cat].label} ({summary.byCategory[cat]})
              </option>
            ))}
          </select>

          <label htmlFor="finding-search" className="sr-only">
            Search findings
          </label>
          <input
            id="finding-search"
            type="search"
            className="search-input"
            placeholder="Filter rule or phrase…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={summary.autoSafeCount === 0}
            onClick={onApplyAllSafe}
          >
            <Wand2 size={13} aria-hidden="true" />
            Apply Safe Fixes ({summary.autoSafeCount})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          {findings.length === 0
            ? 'Clean draft! Zero cliché, filler, passive, or cadence flags triggered.'
            : 'No findings match the current filter.'}
        </div>
      ) : (
        <div className="findings-list">
          {filtered.map((f) => (
            <article key={f.id} className={`finding-card finding-card--${f.category}`}>
              <div className="finding-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span className="cat-badge">{LINT_CATEGORY_META[f.category].shortLabel}</span>
                  <span className="finding-match">“{f.matchedText.trim()}”</span>
                  {f.autoSafe && f.replacement !== null && (
                    <span className="cat-badge" style={{ background: 'var(--good-soft)', color: 'var(--good)' }}>
                      auto-safe
                    </span>
                  )}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                  S{f.sentenceIndex + 1} · {f.ruleId}
                </span>
              </div>
              <p className="finding-desc">
                <strong>{f.title}:</strong> {f.explanation}
              </p>
              <div className="finding-actions">
                {f.replacement !== null && (
                  <button
                    type="button"
                    className="btn btn-good btn-sm"
                    onClick={() => onApplyFix(f)}
                  >
                    <Wand2 size={12} aria-hidden="true" />
                    {f.replacement === '' ? 'Delete phrase' : `Replace → “${f.replacement.trim()}”`}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onJumpToFinding(f)}
                >
                  <Crosshair size={12} aria-hidden="true" /> Inspect in text
                </button>
                {f.replacement === null && (
                  <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                    {f.displaySuggestion}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
