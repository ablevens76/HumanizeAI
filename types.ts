export enum ToneType {
  ACADEMIC = 'Academic',
  CASUAL = 'Casual',
  PROFESSIONAL = 'Professional',
  RAW = 'Raw/Imperfect',
  STORYTELLER = 'Storyteller'
}

export interface Remedy {
  issue: string;
  suggestion: string;
  example: string;
}

export interface AnalysisResult {
  aiScore: number;
  burstinessScore: number;
  perplexityScore: number;
  detectedPatterns: string[];
  sentenceLengths: number[];
  remedies: Remedy[];
  summary: string;
}

export interface ProcessingState {
  isAnalyzing: boolean;
  error: string | null;
}
