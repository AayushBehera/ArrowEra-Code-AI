import { GoogleGenAI } from "@google/genai";
import { config } from "./env";

let aiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  if (config.ai.geminiApiKey && !aiClient) {
    try {
      aiClient = new GoogleGenAI({
        apiKey: config.ai.geminiApiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    } catch (e) {
      console.warn("[ArrowEra AI Config] Failed to initialize Gemini SDK:", e);
    }
  }
  return aiClient;
}

export function isAIConfigured(): boolean {
  return Boolean(config.ai.geminiApiKey);
}

export function getActiveModelName(): string {
  if (config.ai.geminiApiKey) {
    return process.env.GEMINI_MODEL || process.env.GOOGLE_MODEL || "gemini-3.6-flash";
  }
  return "ArrowEra-Internal-Engine";
}
