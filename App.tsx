import React, { useState } from 'react';
import { Wand2, AlertCircle, Fingerprint } from 'lucide-react';
import OutputPanel from './components/OutputPanel';
import { ToneType, AnalysisResult } from './types';
import { humanizeText } from './services/gemini';

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [tone, setTone] = useState<ToneType>(ToneType.CASUAL);
  const [imperfectionLevel, setImperfectionLevel] = useState(50);
  const [isProcessing, setIsProcessing] = useState(false);
  const [humanizedText, setHumanizedText] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;

    setIsProcessing(true);
    setError(null);
    setAnalysis(null);

    try {
      const result = await humanizeText(inputText, tone, imperfectionLevel);
      setHumanizedText(result.humanizedText);
      setAnalysis(result.analysis);
    } catch (err) {
      setError("Failed to process text. Please try again or check your API limit.");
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
                HumanizeAI
              </h1>
              <p className="text-xs text-slate-500 font-mono">Anti-Detection & Style Refiner</p>
            </div>
          </div>
          <div className="text-xs text-slate-600 border border-slate-800 rounded-full px-3 py-1 bg-slate-900">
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
              <h2 className="text-sm font-semibold text-slate-300">Input Source</h2>
              <span className="text-xs text-slate-500">{inputText.length} chars</span>
            </div>
            <textarea
              className="flex-1 w-full bg-transparent p-4 resize-none focus:outline-none focus:bg-slate-800/20 transition-colors font-mono text-sm leading-relaxed text-slate-300 custom-scrollbar placeholder-slate-600"
              placeholder="Paste your AI-generated text here to 'humanize' it..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              spellCheck={false}
            />
          </div>

          {/* Controls */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl space-y-6">
            
            {/* Tone Selector */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-slate-400 block">Target Tone</label>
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

            {/* Imperfection Slider */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-400">Human Imperfection</label>
                <span className="text-xs font-mono text-emerald-500 bg-emerald-950/30 px-2 py-1 rounded">
                  {imperfectionLevel}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={imperfectionLevel}
                onChange={(e) => setImperfectionLevel(Number(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <p className="text-xs text-slate-500">
                Higher values introduce looser grammar, varied sentence structures, and "raw" draft qualities.
              </p>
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
                <>Processing...</>
              ) : (
                <>
                  <Wand2 className="w-5 h-5" /> Humanize Text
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
            <h2 className="text-sm font-semibold text-slate-300">Analysis & Result</h2>
          </div>
          <div className="flex-1 p-4 lg:p-6 overflow-hidden">
            <OutputPanel 
              humanizedText={humanizedText}
              analysis={analysis}
              isLoading={isProcessing}
            />
          </div>
        </div>

      </main>

      <footer className="p-4 text-center text-xs text-slate-600 border-t border-slate-900">
        <p>HumanizeAI is an educational tool designed to improve writing authenticity. </p>
        <p className="mt-1 opacity-50">Results are probabilistic and not guaranteed to bypass all detection systems.</p>
      </footer>
    </div>
  );
};

export default App;
