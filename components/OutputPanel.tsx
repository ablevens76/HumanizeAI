import React, { useState } from 'react';
import { AnalysisResult } from '../types';
import { Copy, Check, AlertTriangle, ShieldCheck, RefreshCw } from 'lucide-react';
import AnalysisChart from './AnalysisChart';

interface OutputPanelProps {
  humanizedText: string;
  analysis: AnalysisResult | null;
  isLoading: boolean;
}

const OutputPanel: React.FC<OutputPanelProps> = ({ humanizedText, analysis, isLoading }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(humanizedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-slate-400 space-y-4 animate-pulse">
        <RefreshCw className="w-12 h-12 animate-spin text-emerald-500" />
        <p className="text-lg font-medium">Analyzing patterns...</p>
        <div className="flex space-x-2 text-sm opacity-75">
          <span>Injecting nuances</span>
          <span>•</span>
          <span>Varying structure</span>
          <span>•</span>
          <span>Removing robotic tone</span>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-slate-500 border-2 border-dashed border-slate-700 rounded-xl">
        <ShieldCheck className="w-16 h-16 mb-4 opacity-50" />
        <p className="text-center max-w-sm">
          Paste your text on the left to analyze detectability and generate a humanized version.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-6 overflow-y-auto pr-2 custom-scrollbar">
      
      {/* Analysis Score Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col items-center">
          <span className="text-xs text-slate-400 uppercase tracking-wider mb-1">AI Probability</span>
          <span className={`text-2xl font-bold ${analysis.aiScore > 70 ? 'text-red-400' : 'text-emerald-400'}`}>
            {analysis.aiScore}%
          </span>
          <span className="text-[10px] text-slate-500 text-center mt-1">Before Humanizing</span>
        </div>
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col items-center">
          <span className="text-xs text-slate-400 uppercase tracking-wider mb-1">Burstiness</span>
          <span className="text-2xl font-bold text-blue-400">{analysis.burstinessScore}/100</span>
          <span className="text-[10px] text-slate-500 text-center mt-1">Sentence Variety</span>
        </div>
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col items-center">
          <span className="text-xs text-slate-400 uppercase tracking-wider mb-1">Perplexity</span>
          <span className="text-2xl font-bold text-purple-400">{analysis.perplexityScore}/100</span>
          <span className="text-[10px] text-slate-500 text-center mt-1">Vocabulary Depth</span>
        </div>
      </div>

      {/* Detected Patterns Warning */}
      {analysis.detectedPatterns.length > 0 && (
        <div className="bg-orange-900/20 border border-orange-500/30 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2 text-orange-400">
            <AlertTriangle className="w-4 h-4" />
            <h4 className="text-sm font-semibold">Detected AI Patterns</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {analysis.detectedPatterns.map((pattern, idx) => (
              <span key={idx} className="px-2 py-1 bg-orange-900/40 text-orange-200 text-xs rounded-md border border-orange-500/20">
                {pattern}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Main Output Text */}
      <div className="bg-slate-900 rounded-xl border border-slate-700 overflow-hidden flex flex-col shadow-lg shadow-black/20">
        <div className="bg-slate-800/50 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
          <h3 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Humanized Output
          </h3>
          <button
            onClick={handleCopy}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-md hover:bg-slate-700"
            title="Copy Text"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
        <div className="p-4 min-h-[200px] text-slate-200 leading-relaxed font-mono text-sm whitespace-pre-wrap">
          {humanizedText}
        </div>
        <div className="bg-slate-800/30 px-4 py-2 border-t border-slate-700">
           <p className="text-xs text-slate-500 italic">
             <span className="font-semibold text-slate-400">Change Log:</span> {analysis.rewriteExplanation}
           </p>
        </div>
      </div>

      {/* Chart */}
      <AnalysisChart data={analysis.sentenceLengths} />
    </div>
  );
};

export default OutputPanel;
