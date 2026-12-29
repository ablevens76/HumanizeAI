import React, { useMemo } from 'react';
import { Check, Wand2, X } from 'lucide-react';
import { LINT_CATEGORIES, LINT_CATEGORY_META } from '../nlp/types.ts';
import type { LintFinding, SentenceInfo } from '../nlp/types.ts';

interface AnnotatedEditorProps {
  text: string;
  sentences: readonly SentenceInfo[];
  findings: readonly LintFinding[];
  activeFindingId: string | null;
  activeSentenceIndex: number | null;
  onSelectFinding: (id: string | null) => void;
  onApplyFix: (finding: LintFinding) => void;
  onClearSentenceFocus: () => void;
}

export const AnnotatedEditor: React.FC<AnnotatedEditorProps> = ({
  text,
  sentences,
  findings,
  activeFindingId,
  activeSentenceIndex,
  onSelectFinding,
  onApplyFix,
  onClearSentenceFocus,
}) => {
  const activeSentence =
    activeSentenceIndex !== null ? sentences[activeSentenceIndex] ?? null : null;

  const activeFinding = useMemo(
    () => findings.find((f) => f.id === activeFindingId) ?? null,
    [findings, activeFindingId],
  );

  // Build safe React text/button nodes preserving exact UTF-16 offsets (no raw HTML injection)
  const nodes = useMemo(() => {
    const out: React.ReactNode[] = [];
    const sorted = [...findings].sort((a, b) => a.start - b.start);

    const renderPlain = (sliceStart: number, sliceEnd: number, keyPrefix: string) => {
      if (sliceStart >= sliceEnd) return;
      if (
        !activeSentence ||
        sliceEnd <= activeSentence.start ||
        sliceStart >= activeSentence.end
      ) {
        out.push(
          <React.Fragment key={keyPrefix}>{text.slice(sliceStart, sliceEnd)}</React.Fragment>,
        );
        return;
      }
      // Split around activeSentence boundaries for soft highlight
      if (sliceStart < activeSentence.start) {
        out.push(
          <React.Fragment key={`${keyPrefix}-pre`}>
            {text.slice(sliceStart, activeSentence.start)}
          </React.Fragment>,
        );
      }
      const focusStart = Math.max(sliceStart, activeSentence.start);
      const focusEnd = Math.min(sliceEnd, activeSentence.end);
      if (focusStart < focusEnd) {
        out.push(
          <span key={`${keyPrefix}-foc`} className="sentence-focus">
            {text.slice(focusStart, focusEnd)}
          </span>,
        );
      }
      if (focusEnd < sliceEnd) {
        out.push(
          <React.Fragment key={`${keyPrefix}-post`}>
            {text.slice(focusEnd, sliceEnd)}
          </React.Fragment>,
        );
      }
    };

    let cursor = 0;
    for (const f of sorted) {
      if (f.start < cursor || f.end > text.length) continue;
      renderPlain(cursor, f.start, `p-${cursor}`);
      const isSelected = f.id === activeFindingId;
      out.push(
        <button
          key={f.id}
          type="button"
          className={`lint-mark lint-mark--${f.category}`}
          data-active={isSelected ? 'true' : 'false'}
          aria-label={`${LINT_CATEGORY_META[f.category].label}: ${f.matchedText}. ${f.displaySuggestion}`}
          onClick={() => onSelectFinding(isSelected ? null : f.id)}
        >
          <span className="lint-text">{text.slice(f.start, f.end)}</span>
        </button>,
      );
      cursor = f.end;
    }
    renderPlain(cursor, text.length, `p-${cursor}-end`);
    return out;
  }, [text, findings, activeFindingId, activeSentence, onSelectFinding]);

  return (
    <div>
      <div className="legend-row" aria-label="Highlight category legend">
        {LINT_CATEGORIES.map((cat) => (
          <span key={cat} className="legend-chip">
            <span
              className="legend-dot"
              style={{ background: `var(${LINT_CATEGORY_META[cat].colorVar})` }}
            />
            {LINT_CATEGORY_META[cat].shortLabel}
          </span>
        ))}
        {activeSentence && (
          <button
            type="button"
            className="btn btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={onClearSentenceFocus}
          >
            <X size={12} aria-hidden="true" /> Clear S{activeSentence.index + 1} highlight
          </button>
        )}
      </div>

      <div className="annotated-surface" role="region" aria-label="Highlighted prose inspector">
        {text.trim().length > 0 ? (
          nodes
        ) : (
          <span style={{ color: 'var(--ink-muted)', fontStyle: 'italic' }}>
            Switch to Write mode and paste or type prose to inspect inline highlights.
          </span>
        )}
      </div>

      {activeFinding && (
        <div className="popover-card" role="dialog" aria-label={activeFinding.title}>
          <div className="popover-head">
            <div>
              <span className="cat-badge">
                {LINT_CATEGORY_META[activeFinding.category].label}
                {activeFinding.confidence === 'medium' ? ' · heuristic' : ''}
              </span>
              <h4 className="popover-title" style={{ marginTop: '0.25rem' }}>
                {activeFinding.title}
              </h4>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              aria-label="Close finding details"
              onClick={() => onSelectFinding(null)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <p className="popover-body">{activeFinding.explanation}</p>
          <div className="popover-suggestion">
            {activeFinding.replacement !== null ? (
              activeFinding.replacement === '' ? (
                <>Fix: Delete “{activeFinding.matchedText.trim()}”</>
              ) : (
                <>
                  Fix: “{activeFinding.matchedText}” → “{activeFinding.replacement}”
                </>
              )
            ) : (
              <>Tip: {activeFinding.displaySuggestion}</>
            )}
          </div>
          <div className="finding-actions">
            {activeFinding.replacement !== null ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onApplyFix(activeFinding)}
              >
                <Wand2 size={13} aria-hidden="true" /> Apply 1-Click Fix
              </button>
            ) : (
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Check size={13} aria-hidden="true" /> Manual edit recommended for accuracy
              </span>
            )}
            <span style={{ marginLeft: 'auto', fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
              rule: {activeFinding.ruleId} · S{activeFinding.sentenceIndex + 1}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
