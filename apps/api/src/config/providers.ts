export interface AIProviderInfo {
  name: string;
  id: string;
  models: string[];
  isConfigured: boolean;
}

import { config } from "./env";

export function getProviderCapabilities(): AIProviderInfo[] {
  return [
    {
      name: "Google Gemini",
      id: "gemini",
      models: ["gemini-3.6-flash", "gemini-3.1-pro-preview"],
      isConfigured: Boolean(config.ai.geminiApiKey),
    },
    {
      name: "OpenAI",
      id: "openai",
      models: ["gpt-4o", "gpt-4o-mini"],
      isConfigured: Boolean(config.ai.openaiApiKey),
    },
    {
      name: "Anthropic",
      id: "anthropic",
      models: ["claude-3-5-sonnet"],
      isConfigured: Boolean(config.ai.anthropicApiKey),
    },
    {
      name: "Ollama Local",
      id: "ollama",
      models: ["qwen2.5-coder", "llama3.1"],
      isConfigured: Boolean(config.ai.ollamaUrl),
    },
  ];
}
