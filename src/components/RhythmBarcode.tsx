import React, { useState } from 'react';
import type { BurstinessMetrics, SentenceInfo } from '../nlp/types.ts';

interface RhythmBarcodeProps {
  sentences: readonly SentenceInfo[];
  burstiness: BurstinessMetrics;
  baselineLengths?: readonly number[] | null;
  activeSentenceIndex: number | null;
  onSelectSentence: (index: number) => void;
}

const CHART_WIDTH = 560;
const CHART_HEIGHT = 132;
const PAD_LEFT = 28;
const PAD_RIGHT = 10;
const PAD_TOP = 14;
const PAD_BOTTOM = 22;

function classifyLengthColor(words: number): string {
  if (words <= 10) return 'var(--bar-short)';
  if (words <= 22) return 'var(--bar-medium)';
  return 'var(--bar-long)';
}

function classifyLengthLabel(words: number): string {
  if (words <= 10) return 'Short (≤10w)';
  if (words <= 22) return 'Medium (11–22w)';
  return 'Long (23+w)';
}

export const RhythmBarcode: React.FC<RhythmBarcodeProps> = ({
  sentences,
  burstiness,
  baselineLengths,
  activeSentenceIndex,
  onSelectSentence,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (sentences.length === 0) {
    return (
      <div className="empty-state">
        Add text to visualize your sentence-length rhythm barcode.
      </div>
    );
  }

  const maxBaseline = baselineLengths && baselineLengths.length > 0 ? Math.max(...baselineLengths) : 0;
  const maxVal = Math.max(12, burstiness.max, maxBaseline);
  const innerWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const innerHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const count = sentences.length;
  const step = innerWidth / Math.max(1, count);
  const barWidth = Math.max(4, Math.min(28, step * 0.72));
  const meanY = PAD_TOP + innerHeight - (burstiness.mean / maxVal) * innerHeight;

  const focusedIdx = hoveredIndex ?? activeSentenceIndex;
  const focusedSentence = focusedIdx !== null ? sentences[focusedIdx] ?? null : null;

  return (
    <div className="barcode-wrap">
      <svg
        className="barcode-svg"
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`Sentence length rhythm chart with ${count} sentences, mean ${burstiness.mean.toFixed(1)} words, coefficient of variation ${burstiness.cv.toFixed(2)}`}
      >
        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((frac) => {
          const y = PAD_TOP + innerHeight - frac * innerHeight;
          const labelVal = Math.round(frac * maxVal);
          return (
            <g key={frac}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT - 6}
                y={y + 3}
                textAnchor="end"
                fill="var(--ink-muted)"
                fontSize="9"
                fontFamily="var(--font-mono)"
              >
                {labelVal}
              </text>
            </g>
          );
        })}

        {/* Baseline ghost overlay when available */}
        {baselineLengths &&
          baselineLengths.slice(0, count).map((len, idx) => {
            const h = (len / maxVal) * innerHeight;
            const x = PAD_LEFT + idx * step + (step - barWidth) / 2;
            const y = PAD_TOP + innerHeight - h;
            return (
              <rect
                key={`base-${idx}`}
                x={x - 1.5}
                y={y}
                width={barWidth + 3}
                height={Math.max(2, h)}
                rx="2"
                fill="var(--bar-baseline)"
              />
            );
          })}

        {/* Current sentence bars */}
        {sentences.map((s, idx) => {
          const h = (s.wordCount / maxVal) * innerHeight;
          const x = PAD_LEFT + idx * step + (step - barWidth) / 2;
          const y = PAD_TOP + innerHeight - h;
          const isSelected = activeSentenceIndex === idx || hoveredIndex === idx;
          const showLabel = count <= 18 || idx === 0 || idx === count - 1 || (idx + 1) % 5 === 0;
          return (
            <g key={`s-${s.index}`}>
              <rect
                className="barcode-bar"
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(3, h)}
                rx="2.5"
                fill={classifyLengthColor(s.wordCount)}
                stroke={isSelected ? 'var(--ink)' : 'none'}
                strokeWidth={isSelected ? '1.8' : '0'}
                tabIndex={0}
                role="button"
                aria-label={`Sentence ${idx + 1}: ${s.wordCount} words. ${s.text.slice(0, 60)}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(idx)}
                onBlur={() => setHoveredIndex(null)}
                onClick={() => onSelectSentence(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSentence(idx);
                  }
                }}
              />
              {showLabel && (
                <text
                  x={x + barWidth / 2}
                  y={CHART_HEIGHT - 6}
                  textAnchor="middle"
                  fill="var(--ink-muted)"
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                >
                  {idx + 1}
                </text>
              )}
            </g>
          );
        })}

        {/* Mean reference dashed line */}
        <line
          x1={PAD_LEFT}
          y1={meanY}
          x2={CHART_WIDTH - PAD_RIGHT}
          y2={meanY}
          stroke="var(--ink)"
          strokeOpacity="0.5"
          strokeWidth="1.25"
          strokeDasharray="4 3"
        />
        <text
          x={CHART_WIDTH - PAD_RIGHT}
          y={Math.max(10, meanY - 4)}
          textAnchor="end"
          fill="var(--ink-secondary)"
          fontSize="8.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          mean {burstiness.mean.toFixed(1)}w
        </text>
      </svg>

      <div className="barcode-tooltip" aria-live="polite">
        {focusedSentence ? (
          <>
            <span>
              <strong>S{focusedSentence.index + 1}</strong> · {focusedSentence.wordCount} words (
              {classifyLengthLabel(focusedSentence.wordCount)}) — “
              {focusedSentence.text.length > 68
                ? `${focusedSentence.text.slice(0, 68)}…`
                : focusedSentence.text}
              ”
            </span>
          </>
        ) : (
          <span>Hover or click any bar to inspect and highlight that sentence in the editor.</span>
        )}
      </div>

      <div className="barcode-meta">
        <div className="barcode-legend">
          <span className="legend-chip">
            <span className="legend-dot" style={{ background: 'var(--bar-short)' }} />
            Short ≤10w ({burstiness.shortCount})
          </span>
          <span className="legend-chip">
            <span className="legend-dot" style={{ background: 'var(--bar-medium)' }} />
            Medium 11–22w ({burstiness.mediumCount})
          </span>
          <span className="legend-chip">
            <span className="legend-dot" style={{ background: 'var(--bar-long)' }} />
            Long 23+w ({burstiness.longCount})
          </span>
          {baselineLengths && baselineLengths.length > 0 && (
            <span className="legend-chip">
              <span className="legend-dot" style={{ background: 'var(--bar-baseline)' }} />
              Baseline ghost
            </span>
          )}
        </div>
        <span>
          Uniform run max: <strong>{burstiness.uniformRunMax}</strong>
        </span>
      </div>
    </div>
  );
};
