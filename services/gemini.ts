import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ToneType, HumanizeResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    analysis: {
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
        rewriteExplanation: { type: Type.STRING, description: "A brief explanation of what was changed to make it sound human." }
      },
      required: ["aiScore", "burstinessScore", "perplexityScore", "detectedPatterns", "sentenceLengths", "rewriteExplanation"]
    },
    humanizedText: {
      type: Type.STRING,
      description: "The rewritten text matching the requested tone."
    }
  },
  required: ["analysis", "humanizedText"]
};

export const humanizeText = async (input: string, tone: ToneType, imperfectionLevel: number): Promise<HumanizeResponse> => {
  const model = "gemini-2.5-flash";
  
  let toneInstruction = "";
  switch (tone) {
    case ToneType.ACADEMIC:
      toneInstruction = "Formal, well-cited style but avoid robotic transitions like 'In conclusion'. Use varied sentence structures.";
      break;
    case ToneType.CASUAL:
      toneInstruction = "Conversational, blog-post style. Use contractions, direct address, and simpler vocabulary.";
      break;
    case ToneType.PROFESSIONAL:
      toneInstruction = "Business appropriate but clear and concise. Avoid jargon overkill.";
      break;
    case ToneType.RAW:
      toneInstruction = "Draft quality. Include minor grammatical looseness, sentence fragments, run-on sentences, and lowercase styling to mimic a quick human typist. Do not be perfect.";
      break;
    case ToneType.STORYTELLER:
      toneInstruction = "Narrative driven. Use sensory details, metaphors that aren't clichés, and emotional resonance.";
      break;
  }

  const prompt = `
    Act as a master editor and ghostwriter. Your goal is to take the provided text (which may be AI-generated) and rewrite it to sound authentically human.
    
    Current Text to analyze and rewrite:
    "${input}"

    Tone Goal: ${toneInstruction}
    Imperfection Level (0-100): ${imperfectionLevel}. (If high, introduce more natural stylistic flaws like long meandering sentences or abrupt short ones).

    Tasks:
    1. Analyze the input for "AI hallmarks" (predictable patterns, lack of burstiness, specific vocabulary like 'delve', 'tapestry').
    2. Rewrite the text completely. 
       - Increase "Burstiness" (vary sentence length significantly).
       - Increase "Perplexity" (use unexpected but fitting vocabulary).
       - If 'Raw' tone is selected, simulate human error patterns (informal grammar).
       - Remove all "AI-isms".
    3. Return the analysis and the rewrite in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 1.2, // Higher temperature for more creative/random human-like output
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as HumanizeResponse;
    }
    throw new Error("No response generated");
  } catch (error) {
    console.error("Error humanizing text:", error);
    throw error;
  }
};
