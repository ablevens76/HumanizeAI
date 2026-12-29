import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Download,
  Eye,
  FileJson,
  FileText,
  GitCompare,
  Lock,
  Moon,
  PenLine,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import { AnnotatedEditor } from './components/AnnotatedEditor.tsx';
import { DiffView } from './components/DiffView.tsx';
import { FindingsList } from './components/FindingsList.tsx';
import { MethodologyView } from './components/MethodologyView.tsx';
import { RhythmBarcode } from './components/RhythmBarcode.tsx';
import {
  analyzeText,
  applyAllSafeFixes,
  applySingleFix,
  exportReportJson,
  exportReportMarkdown,
  formatReadingTime,
} from './nlp/analyze.ts';
import { getStyleProfile, STYLE_PROFILE_LIST } from './nlp/profiles.ts';
import { DEFAULT_SAMPLE, TEXT_SAMPLES } from './nlp/samples.ts';
import { MAX_INPUT_CHARS } from './nlp/types.ts';
import type { LintFinding, StyleProfileId } from './nlp/types.ts';

type ActiveTab = 'workbench' | 'diff' | 'methodology';
type EditorMode = 'write' | 'inspect';
type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'humanizeai-theme-v2';

function readInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'light';
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const MAX_UNDO_STEPS = 40;

const App: React.FC = () => {
  const [text, setText] = useState<string>(DEFAULT_SAMPLE.text);
  const [baselineText, setBaselineText] = useState<string>(DEFAULT_SAMPLE.text);
  const [selectedSampleId, setSelectedSampleId] = useState<string>(DEFAULT_SAMPLE.id);
  const [profileId, setProfileId] = useState<StyleProfileId>(DEFAULT_SAMPLE.recommendedProfile);
  const [activeTab, setActiveTab] = useState<ActiveTab>('workbench');
  const [editorMode, setEditorMode] = useState<EditorMode>('inspect');
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(null);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const exportRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore restricted storage errors
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!exportOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [exportOpen]);

  const profile = useMemo(() => getStyleProfile(profileId), [profileId]);
  const report = useMemo(() => analyzeText(text, profileId), [text, profileId]);
  const baselineReport = useMemo(
    () => (baselineText !== text ? analyzeText(baselineText, profileId) : null),
    [baselineText, text, profileId],
  );

  const pushUndoSnapshot = useCallback((snapshot: string) => {
    setUndoStack((prev) => {
      const next = [...prev, snapshot];
      return next.length > MAX_UNDO_STEPS ? next.slice(next.length - MAX_UNDO_STEPS) : next;
    });
  }, []);

  const handleLoadSample = (sampleId: string) => {
    const sample = TEXT_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;
    pushUndoSnapshot(text);
    setSelectedSampleId(sample.id);
    setText(sample.text);
    setBaselineText(sample.text);
    setProfileId(sample.recommendedProfile);
    setActiveFindingId(null);
    setActiveSentenceIndex(null);
    showToast(`Loaded sample: ${sample.name}`);
  };

  const handleApplyFix = useCallback(
    (finding: LintFinding) => {
      const result = applySingleFix(text, finding);
      if (!result.applied) {
        showToast('Span shifted — re-select the finding to apply.');
        return;
      }
      pushUndoSnapshot(text);
      setText(result.nextText);
      setActiveFindingId(null);
      showToast(
        finding.replacement === ''
          ? `Deleted “${finding.matchedText.trim()}”`
          : `Replaced with “${finding.replacement?.trim() ?? ''}”`,
      );
    },
    [text, pushUndoSnapshot, showToast],
  );

  const handleApplyAllSafe = useCallback(() => {
    const result = applyAllSafeFixes(text, report.findings);
    if (result.count === 0) {
      showToast('No auto-safe fixes available.');
      return;
    }
    pushUndoSnapshot(text);
    setText(result.nextText);
    setActiveFindingId(null);
    showToast(`Applied ${result.count} safe fix${result.count === 1 ? '' : 'es'}. Undo anytime.`);
  }, [text, report.findings, pushUndoSnapshot, showToast]);

  const handleUndo = useCallback(() => {
    const last = undoStack[undoStack.length - 1];
    if (last === undefined) return;
    setUndoStack((prev) => prev.slice(0, -1));
    setText(last);
    setActiveFindingId(null);
    showToast('Undid last change.');
  }, [undoStack, showToast]);

  const handleLockBaseline = () => {
    setBaselineText(text);
    showToast('Current draft locked as Before baseline.');
  };

  const handleJumpToFinding = (finding: LintFinding) => {
    setEditorMode('inspect');
    setActiveFindingId(finding.id);
    setActiveSentenceIndex(finding.sentenceIndex);
    setActiveTab('workbench');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportMarkdown = () => {
    const md = exportReportMarkdown(report, profile, baselineReport);
    triggerDownload('humanizeai-stylometry-report.md', md, 'text/markdown;charset=utf-8');
    setExportOpen(false);
    showToast('Downloaded Markdown report.');
  };

  const handleExportJson = () => {
    const json = exportReportJson(report, profile, baselineReport);
    triggerDownload('humanizeai-stylometry-report.json', json, 'application/json;charset=utf-8');
    setExportOpen(false);
    showToast('Downloaded JSON report.');
  };

  const handleCopyMarkdown = async () => {
    const md = exportReportMarkdown(report, profile, baselineReport);
    setExportOpen(false);
    try {
      await navigator.clipboard.writeText(md);
      showToast('Copied Markdown report to clipboard.');
    } catch {
      showToast('Clipboard unavailable — use Download Markdown instead.');
    }
  };

  const handleClearDraft = () => {
    if (!text) return;
    pushUndoSnapshot(text);
    setText('');
    setActiveFindingId(null);
    setActiveSentenceIndex(null);
    showToast('Cleared draft (click Undo to restore).');
  };

  const hasChangesFromBaseline = baselineText !== text;

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link">
        Skip to workbench
      </a>

      {/* Header */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img
              src="./favicon.svg"
              alt=""
              width={36}
              height={36}
              className="brand-mark"
              aria-hidden="true"
            />
            <div>
              <h1 className="brand-title">HumanizeAI</h1>
              <p className="brand-sub">Prose Craft &amp; Stylometry Workbench · v2.0</p>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="local-badge" title="No cloud, no telemetry, no API keys required">
              <ShieldCheck size={13} aria-hidden="true" /> 100% Local · Offline
            </span>

            <div className="export-wrap" ref={exportRef}>
              <button
                type="button"
                className="btn"
                aria-expanded={exportOpen}
                aria-haspopup="menu"
                onClick={() => setExportOpen((o) => !o)}
              >
                <Download size={14} aria-hidden="true" /> Export
              </button>
              {exportOpen && (
                <div className="dropdown-menu" role="menu">
                  <button type="button" className="dropdown-item" role="menuitem" onClick={handleExportMarkdown}>
                    <FileText size={14} aria-hidden="true" /> Download Markdown
                  </button>
                  <button type="button" className="dropdown-item" role="menuitem" onClick={handleExportJson}>
                    <FileJson size={14} aria-hidden="true" /> Download JSON
                  </button>
                  <button type="button" className="dropdown-item" role="menuitem" onClick={handleCopyMarkdown}>
                    <Copy size={14} aria-hidden="true" /> Copy Markdown
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-icon"
              aria-label={`Switch to ${theme === 'light' ? 'dark Ink' : 'light Paper'} theme`}
              title={`Switch to ${theme === 'light' ? 'Ink (dark)' : 'Paper (light)'} theme`}
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Hero Strip */}
      <section className="hero-strip" aria-label="Introduction and style profile">
        <div className="hero-copy">
          <h2 className="hero-headline">
            Write like <em>you</em> — not a committee of polite robots.
          </h2>
          <p className="hero-sub">
            Measure rhythm, burstiness, lexical richness, hedging, clichés &amp; readability locally.
            Zero “AI detector bypass” theater. Zero API keys.
          </p>
        </div>

        <div className="profile-bar">
          <span className="profile-label" id="profile-group-label">
            Style Target Profile
          </span>
          <div className="pill-group" role="group" aria-labelledby="profile-group-label">
            {STYLE_PROFILE_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                className="pill"
                aria-pressed={profileId === p.id}
                title={`${p.tagline} Best for: ${p.bestFor}`}
                onClick={() => setProfileId(p.id)}
              >
                {p.shortName}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Tab Strip + Sample Picker */}
      <nav className="view-nav" aria-label="Workspace views">
        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            id="tab-workbench"
            aria-selected={activeTab === 'workbench'}
            aria-controls="panel-workbench"
            className="tab-btn"
            onClick={() => setActiveTab('workbench')}
          >
            <Sparkles size={15} aria-hidden="true" /> Craft &amp; Diagnostics
            <span className="tab-badge">{report.lintSummary.total}</span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-diff"
            aria-selected={activeTab === 'diff'}
            aria-controls="panel-diff"
            className="tab-btn"
            onClick={() => setActiveTab('diff')}
          >
            <GitCompare size={15} aria-hidden="true" /> Side-by-Side Diff
            {hasChangesFromBaseline && <span className="tab-badge">modified</span>}
          </button>
          <button
            type="button"
            role="tab"
            id="tab-methodology"
            aria-selected={activeTab === 'methodology'}
            aria-controls="panel-methodology"
            className="tab-btn"
            onClick={() => setActiveTab('methodology')}
          >
            <BookOpen size={15} aria-hidden="true" /> Methodology &amp; Limits
          </button>
        </div>

        <div className="sample-strip">
          <label htmlFor="sample-picker" className="sample-label">
            Sample:
          </label>
          <select
            id="sample-picker"
            className="sample-select"
            value={selectedSampleId}
            onChange={(e) => handleLoadSample(e.target.value)}
          >
            {TEXT_SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.badge})
              </option>
            ))}
          </select>
        </div>
      </nav>

      {/* Main Content */}
      <main id="main-workspace" className="workspace">
        {activeTab === 'workbench' && (
          <div id="panel-workbench" role="tabpanel" aria-labelledby="tab-workbench">
            <div className="split-grid">
              {/* Left Column: Editor / Inspector */}
              <div className="editor-column">
                <section className="panel" aria-label="Prose editor and highlighter">
                  <div className="panel-header">
                    <div className="segmented" role="group" aria-label="Editor view mode">
                      <button
                        type="button"
                        aria-pressed={editorMode === 'write'}
                        onClick={() => setEditorMode('write')}
                      >
                        <PenLine size={13} style={{ verticalAlign: '-2px', marginRight: '0.28rem' }} aria-hidden="true" />
                        Write
                      </button>
                      <button
                        type="button"
                        aria-pressed={editorMode === 'inspect'}
                        onClick={() => setEditorMode('inspect')}
                      >
                        <Eye size={13} style={{ verticalAlign: '-2px', marginRight: '0.28rem' }} aria-hidden="true" />
                        Inspect ({report.lintSummary.total})
                      </button>
                    </div>

                    <div className="editor-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={report.lintSummary.autoSafeCount === 0}
                        onClick={handleApplyAllSafe}
                        title="Apply only unambiguous, low-risk substitutions right-to-left"
                      >
                        <Wand2 size={13} aria-hidden="true" />
                        Fix Safe ({report.lintSummary.autoSafeCount})
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={undoStack.length === 0}
                        onClick={handleUndo}
                        title="Undo last fix, clear, or sample load"
                      >
                        <Undo2 size={13} aria-hidden="true" /> Undo
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={!hasChangesFromBaseline}
                        onClick={handleLockBaseline}
                        title="Snapshot current draft as Before baseline for Diff & Ghost Barcode"
                      >
                        <Lock size={13} aria-hidden="true" /> Baseline
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-icon"
                        disabled={!text}
                        onClick={handleClearDraft}
                        aria-label="Clear draft"
                        title="Clear draft"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {editorMode === 'write' ? (
                    <>
                      <label htmlFor="prose-input" className="sr-only">
                        Draft prose to analyze
                      </label>
                      <textarea
                        id="prose-input"
                        className="prose-textarea"
                        value={text}
                        maxLength={MAX_INPUT_CHARS}
                        onChange={(e) => {
                          setText(e.target.value);
                          setActiveFindingId(null);
                        }}
                        placeholder="Paste or write your draft here. Everything stays 100% inside your browser..."
                      />
                    </>
                  ) : (
                    <AnnotatedEditor
                      text={text}
                      sentences={report.sentences}
                      findings={report.findings}
                      activeFindingId={activeFindingId}
                      activeSentenceIndex={activeSentenceIndex}
                      onSelectFinding={setActiveFindingId}
                      onApplyFix={handleApplyFix}
                      onClearSentenceFocus={() => setActiveSentenceIndex(null)}
                    />
                  )}

                  <div className="editor-footer">
                    <div className="editor-stats">
                      <span>{report.readability.wordCount} words</span>
                      <span>{report.readability.sentenceCount} sentences</span>
                      <span>{report.paragraphCount} ¶</span>
                      <span>{formatReadingTime(report.readability.estimatedReadingSeconds)} read</span>
                      <span>{text.length.toLocaleString('en-US')} / {MAX_INPUT_CHARS.toLocaleString('en-US')} ch</span>
                    </div>
                    {hasChangesFromBaseline && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setActiveTab('diff')}
                      >
                        <GitCompare size={12} aria-hidden="true" /> View Delta vs. Baseline
                      </button>
                    )}
                  </div>
                </section>

                {report.warnings.map((w, idx) => (
                  <div key={idx} className="notice-banner" role="status">
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '0.1rem' }} aria-hidden="true" />
                    <span>{w}</span>
                  </div>
                ))}

                <div className="honesty-note">
                  <strong>Scientific honesty check:</strong> This tool measures transparent writing
                  signals — <em>not</em> whether a human or LLM typed them. Clear technical prose
                  and non-native English often trip commercial “AI detectors.” Use these numbers to
                  sharpen your own voice, never to game authorship checks.
                </div>
              </div>

              {/* Right Column: Telemetry Dashboard */}
              <div className="telemetry-column">
                {/* Style Profile Target Alignment */}
                <section className="panel" aria-labelledby="profile-check-heading">
                  <div className="panel-header">
                    <h2 id="profile-check-heading" className="panel-title">
                      <Check size={14} aria-hidden="true" /> {profile.name} Targets
                    </h2>
                    <span className="score-pill">
                      {report.checksEvaluated > 0
                        ? `${report.checksPassed} / ${report.checksEvaluated} in range`
                        : 'Add more text'}
                    </span>
                  </div>
                  <div className="panel-body">
                    <p style={{ margin: '0 0 0.7rem', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                      {profile.tagline} <strong>Best for:</strong> {profile.bestFor}.
                    </p>
                    <div className="checks-grid">
                      {report.profileChecks.map((check) => (
                        <div
                          key={check.id}
                          className={`check-tile check-tile--${check.status}`}
                          title={check.note}
                        >
                          <span className="check-label">{check.label}</span>
                          <span className="check-value">{check.formattedValue}</span>
                          <span className="check-target">Target: {check.targetLabel}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Rhythm Barcode */}
                <section className="panel" aria-labelledby="barcode-heading">
                  <div className="panel-header">
                    <h2 id="barcode-heading" className="panel-title">
                      Sentence Rhythm Barcode
                    </h2>
                    <span className="score-pill">
                      CV {report.burstiness.cv.toFixed(2)}
                    </span>
                  </div>
                  <div className="panel-body">
                    <RhythmBarcode
                      sentences={report.sentences}
                      burstiness={report.burstiness}
                      baselineLengths={baselineReport?.burstiness.lengths ?? null}
                      activeSentenceIndex={activeSentenceIndex}
                      onSelectSentence={(idx) => {
                        setActiveSentenceIndex((prev) => (prev === idx ? null : idx));
                        setEditorMode('inspect');
                      }}
                    />
                  </div>
                </section>

                {/* 4 Grouped Telemetry Cards */}
                <div className="metrics-grid">
                  <section className="metric-card" aria-label="Rhythm and Burstiness">
                    <h3>Rhythm &amp; Burstiness</h3>
                    <dl className="stat-rows">
                      <div className="stat-row">
                        <dt>Mean / Median</dt>
                        <dd>{report.burstiness.mean.toFixed(1)} / {report.burstiness.median}w</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Std Dev (sample s)</dt>
                        <dd>{report.burstiness.stdDev.toFixed(2)}w</dd>
                      </div>
                      <div className="stat-row">
                        <dt>CV (s / μ)</dt>
                        <dd>{report.burstiness.cv.toFixed(3)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Goh–Barabási B</dt>
                        <dd>{report.burstiness.gohBarabasiB !== null ? report.burstiness.gohBarabasiB.toFixed(3) : '—'}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Lag-1 Autocorr (r₁)</dt>
                        <dd>{report.burstiness.lag1Autocorrelation !== null ? report.burstiness.lag1Autocorrelation.toFixed(3) : '—'}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Min–Max (IQR)</dt>
                        <dd>{report.burstiness.min}–{report.burstiness.max} ({report.burstiness.iqr})</dd>
                      </div>
                    </dl>
                  </section>

                  <section className="metric-card" aria-label="Lexical Diversity">
                    <h3>Lexical Diversity</h3>
                    <dl className="stat-rows">
                      <div className="stat-row">
                        <dt>Types / Tokens</dt>
                        <dd>{report.lexical.typeCount} / {report.lexical.tokenCount}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Raw TTR (V / N)</dt>
                        <dd>{report.lexical.ttr.toFixed(3)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Guiraud Root-TTR</dt>
                        <dd>{report.lexical.rootTtr.toFixed(2)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>MTLD (0.72, bi-dir)</dt>
                        <dd>
                          {report.lexical.mtld !== null ? report.lexical.mtld.toFixed(1) : 'N/A'}
                          {!report.lexical.mtldReliable && report.lexical.mtld !== null ? '*' : ''}
                        </dd>
                      </div>
                      <div className="stat-row">
                        <dt>Hapax Ratio (V₁ / N)</dt>
                        <dd>{(report.lexical.hapaxRatio * 100).toFixed(1)}%</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Content Words</dt>
                        <dd>{(report.lexical.contentWordRatio * 100).toFixed(1)}%</dd>
                      </div>
                    </dl>
                  </section>

                  <section className="metric-card" aria-label="Readability Suite">
                    <h3>Readability Suite</h3>
                    <dl className="stat-rows">
                      <div className="stat-row">
                        <dt>Flesch Reading Ease</dt>
                        <dd>{report.readability.fleschReadingEase.toFixed(1)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Flesch–Kincaid Grade</dt>
                        <dd>{report.readability.fleschKincaidGrade.toFixed(1)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Gunning Fog Index</dt>
                        <dd>{report.readability.gunningFog.toFixed(1)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Coleman–Liau Index</dt>
                        <dd>{report.readability.colemanLiau.toFixed(1)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>ARI</dt>
                        <dd>{report.readability.automatedReadabilityIndex.toFixed(1)}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Avg Syllables / Word</dt>
                        <dd>{report.readability.avgSyllablesPerWord.toFixed(2)}</dd>
                      </div>
                    </dl>
                  </section>

                  <section className="metric-card" aria-label="Pattern Diagnostics">
                    <h3>Pattern Diagnostics</h3>
                    <dl className="stat-rows">
                      <div className="stat-row">
                        <dt>AI-isms / Clichés</dt>
                        <dd>{report.lintSummary.byCategory.cliche}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Filler Transitions</dt>
                        <dd>{report.lintSummary.byCategory.transition}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Inflated Verbs</dt>
                        <dd>{report.lintSummary.byCategory.inflated_verb}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Hedging / Throat-Clear</dt>
                        <dd>{report.lintSummary.byCategory.hedging}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Nominalizations</dt>
                        <dd>{report.lintSummary.byCategory.nominalization}</dd>
                      </div>
                      <div className="stat-row">
                        <dt>Passive / Openers</dt>
                        <dd>
                          {report.lintSummary.byCategory.passive} / {report.lintSummary.byCategory.opener}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>
              </div>
            </div>

            <FindingsList
              findings={report.findings}
              summary={report.lintSummary}
              onApplyFix={handleApplyFix}
              onJumpToFinding={handleJumpToFinding}
              onApplyAllSafe={handleApplyAllSafe}
            />
          </div>
        )}

        {activeTab === 'diff' && (
          <div id="panel-diff" role="tabpanel" aria-labelledby="tab-diff">
            <DiffView
              baselineText={baselineText}
              currentText={text}
              profile={profile}
              onChangeBaseline={setBaselineText}
              onChangeCurrent={(next) => {
                setText(next);
                setActiveFindingId(null);
              }}
              onSwap={() => {
                const prevBase = baselineText;
                const prevCurr = text;
                pushUndoSnapshot(prevCurr);
                setBaselineText(prevCurr);
                setText(prevBase);
                showToast('Swapped Before and After drafts.');
              }}
              onResetBaseline={() => {
                handleLockBaseline();
              }}
            />
          </div>
        )}

        {activeTab === 'methodology' && (
          <div id="panel-methodology" role="tabpanel" aria-labelledby="tab-methodology">
            <MethodologyView />
          </div>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            <strong>HumanizeAI</strong> — Built by Aaron Blevens (<code>ablevens76</code>) · Upgraded
            with Google Antigravity · MIT License
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <RotateCcw size={12} aria-hidden="true" />
            All computation runs locally in your browser. Zero text ever leaves this device.
          </span>
        </div>
      </footer>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
