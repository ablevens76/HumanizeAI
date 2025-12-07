import React, { useState } from 'react';
import { ScanSearch, AlertCircle, Fingerprint } from 'lucide-react';
import OutputPanel from './components/OutputPanel';
import { ToneType, AnalysisResult } from './types';
import { analyzeText } from './services/gemini';

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [tone, setTone] = useState<ToneType>(ToneType.CASUAL);
  const [isProcessing, setIsProcessing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;

    setIsProcessing(true);
    setError(null);
    setAnalysis(null);

    try {
      const result = await analyzeText(inputText, tone);
      setAnalysis(result);
    } catch (err) {
      setError("Failed to analyze text. Please try again or check your text length.");
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-emerald-500 to-cyan-600 p-2 rounded-lg">
              <Fingerprint className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400">
                PatternDetective
              </h1>
              <p className="text-xs text-slate-500 font-mono">AI Detection & Analysis Tool</p>
            </div>
          </div>
          <div className="text-xs text-slate-600 border border-slate-800 rounded-full px-3 py-1 bg-slate-900 hidden sm:block">
            Powered by Gemini 2.5
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 overflow-hidden">
        
        {/* Left Column: Input & Controls */}
        <div className="flex flex-col space-y-6 h-full">
          <div className="flex-1 flex flex-col bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
              <h2 className="text-sm font-semibold text-slate-300">Text to Analyze</h2>
              <span className="text-xs text-slate-500">{inputText.length} chars</span>
            </div>
            <textarea
              className="flex-1 w-full bg-transparent p-4 resize-none focus:outline-none focus:bg-slate-800/20 transition-colors font-mono text-sm leading-relaxed text-slate-300 custom-scrollbar placeholder-slate-600"
              placeholder="Paste the text you suspect is AI-generated (or text you want to check before publishing)..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              spellCheck={false}
            />
          </div>

          {/* Controls */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl space-y-6">
            
            {/* Tone Selector */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-slate-400 block">Intended Context/Tone</label>
              <p className="text-xs text-slate-500 mb-2">Analyzing against specific tone expectations helps identify unnatural phrasing.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.values(ToneType).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTone(t)}
                    className={`text-xs px-3 py-2 rounded-lg border transition-all duration-200 ${
                      tone === t
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:border-slate-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={handleAnalyze}
              disabled={!inputText.trim() || isProcessing}
              className={`w-full py-4 rounded-xl font-bold text-sm tracking-wide transition-all duration-300 flex items-center justify-center gap-2 shadow-lg ${
                !inputText.trim() || isProcessing
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white shadow-emerald-900/50 hover:shadow-emerald-900/70 hover:-translate-y-0.5'
              }`}
            >
              {isProcessing ? (
                <>Scanning...</>
              ) : (
                <>
                  <ScanSearch className="w-5 h-5" /> Analyze Patterns
                </>
              )}
            </button>
            
            {error && (
              <div className="flex items-center gap-2 text-red-400 text-xs bg-red-950/20 p-3 rounded-lg border border-red-900/50">
                <AlertCircle className="w-4 h-4" /> {error}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Output */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden h-full flex flex-col">
          <div className="p-4 border-b border-slate-800 bg-slate-800/30">
            <h2 className="text-sm font-semibold text-slate-300">Detection Report & Remedies</h2>
          </div>
          <div className="flex-1 p-4 lg:p-6 overflow-hidden">
            <OutputPanel 
              analysis={analysis}
              isLoading={isProcessing}
            />
          </div>
        </div>

      </main>

      <footer className="p-4 text-center text-xs text-slate-600 border-t border-slate-900">
        <p>PatternDetective analyzes text for common AI generation artifacts.</p>
        <p className="mt-1 opacity-50">Use the provided remedies to manually improve authenticity.</p>
      </footer>
    </div>
  );
};

export default App;
