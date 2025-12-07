import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ToneType, AnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    aiScore: { type: Type.INTEGER, description: "A score from 0-100 indicating how 'AI-like' the original text is (100 is very AI)." },
    burstinessScore: { type: Type.INTEGER, description: "A score from 0-100 indicating sentence length variation (100 is highly varied)." },
    perplexityScore: { type: Type.INTEGER, description: "A score from 0-100 indicating vocabulary complexity/unpredictability." },
    detectedPatterns: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of specific AI-like patterns found (e.g., 'Repetitive structure', 'Overuse of distinct words like delve')."
    },
    sentenceLengths: {
      type: Type.ARRAY,
      items: { type: Type.INTEGER },
      description: "An array of integers representing the word count of the first 10 sentences."
    },
    remedies: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          issue: { type: Type.STRING, description: "The specific problem identified (e.g., 'Predictable Sentence Structure')." },
          suggestion: { type: Type.STRING, description: "Actionable advice on how to fix it manually." },
          example: { type: Type.STRING, description: "A brief example of a manual fix for this specific issue." }
        },
        required: ["issue", "suggestion", "example"]
      },
      description: "A list of actionable steps the user can take to make the text sound more human."
    },
    summary: { type: Type.STRING, description: "A brief overall assessment of the writing style." }
  },
  required: ["aiScore", "burstinessScore", "perplexityScore", "detectedPatterns", "sentenceLengths", "remedies", "summary"]
};

export const analyzeText = async (input: string, tone: ToneType): Promise<AnalysisResult> => {
  const model = "gemini-2.5-flash";
  
  let toneInstruction = "";
  switch (tone) {
    case ToneType.ACADEMIC:
      toneInstruction = "Formal, well-cited style.";
      break;
    case ToneType.CASUAL:
      toneInstruction = "Conversational, blog-post style.";
      break;
    case ToneType.PROFESSIONAL:
      toneInstruction = "Business appropriate but clear and concise.";
      break;
    case ToneType.RAW:
      toneInstruction = "Draft quality, loose grammar.";
      break;
    case ToneType.STORYTELLER:
      toneInstruction = "Narrative driven, emotional.";
      break;
  }

  const prompt = `
    Act as a master editor and AI detection expert. Your goal is NOT to rewrite the text, but to analyze it for "AI hallmarks" and provide the user with a "Remedy" plan to fix it themselves.
    
    Current Text to analyze:
    "${input}"

    Intended Tone: ${toneInstruction}

    Tasks:
    1. Analyze the input for AI patterns (predictable syntax, lack of burstiness, overuse of words like 'delve', 'tapestry', 'testament', 'landscape', robotic transitions).
    2. Calculate specific scores for AI probability, burstiness, and perplexity.
    3. Generate a list of "Remedies". These should be specific instructions on how to manually edit the text to make it sound human.
       - Example Remedy: "You use 'Not only... but also' three times. Change one to a simple 'and' sentence and another to two separate sentences."
       - Example Remedy: "The word 'delve' appears contextually forced. Use 'explore' or 'dig into' instead."
    4. Return the analysis in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.7, 
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as AnalysisResult;
    }
    throw new Error("No response generated");
  } catch (error) {
    console.error("Error analyzing text:", error);
    throw error;
  }
};
