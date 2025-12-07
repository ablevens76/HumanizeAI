export enum ToneType {
  ACADEMIC = 'Academic',
  CASUAL = 'Casual',
  PROFESSIONAL = 'Professional',
  RAW = 'Raw/Imperfect',
  STORYTELLER = 'Storyteller'
}

export interface AnalysisResult {
  aiScore: number;
  burstinessScore: number;
  perplexityScore: number;
  detectedPatterns: string[];
  sentenceLengths: number[];
  rewriteExplanation: string;
}

export interface HumanizeResponse {
  analysis: AnalysisResult;
  humanizedText: string;
}

export interface ProcessingState {
  isAnalyzing: boolean;
  error: string | null;
}