import React, { useMemo } from 'react';
import { ArrowLeftRight, GitCompare, RotateCcw } from 'lucide-react';
import { analyzeText, computeDeltas, computeWordDiff } from '../nlp/analyze.ts';
import { MAX_INPUT_CHARS } from '../nlp/types.ts';
import type { StyleProfile } from '../nlp/types.ts';

interface DiffViewProps {
  baselineText: string;
  currentText: string;
  profile: StyleProfile;
  onChangeBaseline: (next: string) => void;
  onChangeCurrent: (next: string) => void;
  onSwap: () => void;
  onResetBaseline: () => void;
}

export const DiffView: React.FC<DiffViewProps> = ({
  baselineText,
  currentText,
  profile,
  onChangeBaseline,
  onChangeCurrent,
  onSwap,
  onResetBaseline,
}) => {
  const diff = useMemo(
    () => computeWordDiff(baselineText, currentText),
    [baselineText, currentText],
  );

  const baselineReport = useMemo(
    () => analyzeText(baselineText, profile.id),
    [baselineText, profile.id],
  );
  const currentReport = useMemo(
    () => analyzeText(currentText, profile.id),
    [currentText, profile.id],
  );
  const deltas = useMemo(
    () => computeDeltas(baselineReport, currentReport, profile),
    [baselineReport, currentReport, profile],
  );

  return (
    <div className="diff-layout">
      <section className="panel" aria-labelledby="delta-heading">
        <div className="panel-header">
          <h2 id="delta-heading" className="panel-title">
            <GitCompare size={14} aria-hidden="true" /> Before / After Telemetry Delta ({profile.name})
          </h2>
          <div className="editor-actions">
            <button type="button" className="btn btn-sm" onClick={onSwap}>
              <ArrowLeftRight size={13} aria-hidden="true" /> Swap Before &amp; After
            </button>
            <button type="button" className="btn btn-sm" onClick={onResetBaseline}>
              <RotateCcw size={13} aria-hidden="true" /> Lock Current as Baseline
            </button>
          </div>
        </div>
        <div className="delta-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Before (Baseline)</th>
                <th>After (Current)</th>
                <th>Delta</th>
              </tr>
            </thead>
            <tbody>
              {deltas.map((d) => (
                <tr key={d.id}>
                  <td>{d.label}</td>
                  <td className="num">{d.beforeFormatted}</td>
                  <td className="num">{d.afterFormatted}</td>
                  <td>
                    <span className={`delta-chip delta-chip--${d.direction}`}>
                      {d.deltaFormatted}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="word-diff-heading">
        <div className="panel-header">
          <h2 id="word-diff-heading" className="panel-title">
            Word-Level Diff
          </h2>
          <div className="editor-stats">
            <span style={{ color: 'var(--good)' }}>+{diff.stats.addedWords} added</span>
            <span style={{ color: 'var(--bad)' }}>−{diff.stats.removedWords} removed</span>
            <span>{diff.stats.unchangedWords} unchanged</span>
            <span>net {diff.stats.netWords >= 0 ? `+${diff.stats.netWords}` : diff.stats.netWords}w</span>
            {diff.stats.usedFallback && (
              <span style={{ color: 'var(--warn)' }}>line-level fallback (large edit)</span>
            )}
          </div>
        </div>
        <div className="diff-surface" role="region" aria-label="Word level comparison">
          {diff.segments.length === 0 ? (
            <span style={{ color: 'var(--ink-muted)', fontStyle: 'italic' }}>
              Both drafts are empty.
            </span>
          ) : (
            diff.segments.map((seg, i) => {
              if (seg.type === 'add') {
                return (
                  <ins key={i} className="diff-add">
                    {seg.text}
                  </ins>
                );
              }
              if (seg.type === 'remove') {
                return (
                  <del key={i} className="diff-del">
                    {seg.text}
                  </del>
                );
              }
              return <React.Fragment key={i}>{seg.text}</React.Fragment>;
            })
          )}
        </div>
      </section>

      <div className="diff-editors">
        <div className="panel">
          <div className="panel-header">
            <label htmlFor="diff-baseline" className="panel-title">
              Baseline (Before)
            </label>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {baselineReport.readability.wordCount} words
            </span>
          </div>
          <textarea
            id="diff-baseline"
            className="mini-textarea"
            maxLength={MAX_INPUT_CHARS}
            value={baselineText}
            onChange={(e) => onChangeBaseline(e.target.value)}
            placeholder="Paste an earlier draft to compare..."
          />
        </div>

        <div className="panel">
          <div className="panel-header">
            <label htmlFor="diff-current" className="panel-title">
              Current Draft (After)
            </label>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {currentReport.readability.wordCount} words
            </span>
          </div>
          <textarea
            id="diff-current"
            className="mini-textarea"
            maxLength={MAX_INPUT_CHARS}
            value={currentText}
            onChange={(e) => onChangeCurrent(e.target.value)}
            placeholder="Edit your current draft..."
          />
        </div>
      </div>
    </div>
  );
};
