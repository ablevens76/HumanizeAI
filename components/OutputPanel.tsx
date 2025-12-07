import React from 'react';
import { AnalysisResult } from '../types';
import { AlertTriangle, Search, Activity, Lightbulb, ArrowRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import AnalysisChart from './AnalysisChart';

interface OutputPanelProps {
  analysis: AnalysisResult | null;
  isLoading: boolean;
}

const OutputPanel: React.FC<OutputPanelProps> = ({ analysis, isLoading }) => {
  
  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-slate-400 space-y-6 animate-pulse">
        <div className="relative">
          <Search className="w-16 h-16 text-emerald-500 animate-bounce" />
          <div className="absolute -bottom-2 -right-2 bg-slate-900 rounded-full p-1">
            <Activity className="w-6 h-6 text-cyan-400 animate-spin" />
          </div>
        </div>
        <div className="text-center space-y-2">
          <p className="text-lg font-medium text-slate-200">Analyzing linguistic fingerprints...</p>
          <div className="flex flex-col text-sm opacity-75 space-y-1">
            <span>Checking perplexity levels</span>
            <span>Measuring sentence burstiness</span>
            <span>Identifying robotic patterns</span>
          </div>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-slate-500 border-2 border-dashed border-slate-700 rounded-xl bg-slate-900/50">
        <Search className="w-16 h-16 mb-4 opacity-50" />
        <p className="text-center max-w-sm">
          Paste your text on the left to detect AI patterns and get actionable remedies to humanize it yourself.
        </p>
      </div>
    );
  }

  const isHighRisk = analysis.aiScore > 70;
  const riskColor = isHighRisk ? 'text-red-400' : analysis.aiScore > 40 ? 'text-orange-400' : 'text-emerald-400';
  const riskBorder = isHighRisk ? 'border-red-500/50' : analysis.aiScore > 40 ? 'border-orange-500/50' : 'border-emerald-500/50';

  return (
    <div className="flex flex-col h-full space-y-6 overflow-y-auto pr-2 custom-scrollbar">
      
      {/* Top Status Bar */}
      <div className={`flex items-center gap-4 p-4 rounded-xl border ${riskBorder} bg-slate-800/80`}>
        {isHighRisk ? (
          <ShieldAlert className={`w-8 h-8 ${riskColor}`} />
        ) : (
          <ShieldCheck className={`w-8 h-8 ${riskColor}`} />
        )}
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Detection Risk</h3>
          <p className={`text-xl font-bold ${riskColor}`}>
            {analysis.aiScore}% Likelihood
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500 mb-1">Burstiness</div>
          <div className="text-lg font-bold text-blue-400">{analysis.burstinessScore}/100</div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
        <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" /> Analysis Summary
        </h4>
        <p className="text-sm text-slate-400 leading-relaxed italic">
          "{analysis.summary}"
        </p>
      </div>

      {/* Chart */}
      <AnalysisChart data={analysis.sentenceLengths} />

      {/* Detected Patterns (Tags) */}
      {analysis.detectedPatterns.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Detected Patterns</h4>
          <div className="flex flex-wrap gap-2">
            {analysis.detectedPatterns.map((pattern, idx) => (
              <span key={idx} className="px-3 py-1.5 bg-slate-800 text-slate-300 text-xs rounded-full border border-slate-600 flex items-center gap-2">
                <AlertTriangle className="w-3 h-3 text-orange-400" />
                {pattern}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Remedies Section - The Core Value */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-emerald-400 flex items-center gap-2 uppercase tracking-wide">
          <Lightbulb className="w-5 h-5" /> Recommended Remedies
        </h4>
        
        {analysis.remedies.map((remedy, index) => (
          <div key={index} className="bg-slate-800 rounded-lg p-4 border border-slate-700 hover:border-slate-600 transition-colors shadow-sm">
            <div className="flex items-start gap-3">
              <div className="bg-emerald-950/50 text-emerald-500 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 border border-emerald-900">
                {index + 1}
              </div>
              <div className="space-y-2 w-full">
                <div className="flex justify-between items-start">
                  <h5 className="font-medium text-slate-200 text-sm">{remedy.issue}</h5>
                </div>
                <p className="text-sm text-slate-400">
                  {remedy.suggestion}
                </p>
                {remedy.example && (
                  <div className="bg-slate-900/50 rounded p-3 text-xs mt-2 border border-slate-800">
                    <span className="text-emerald-500 font-semibold mb-1 block flex items-center gap-1">
                      <ArrowRight className="w-3 h-3" /> Try this instead:
                    </span>
                    <span className="text-slate-300 font-mono">{remedy.example}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OutputPanel;
