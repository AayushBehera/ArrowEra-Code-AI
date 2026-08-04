export interface AppConfig {
  server: {
    nodeEnv: string;
    port: number;
    appName: string;
  };
  ai: {
    geminiApiKey?: string;
    openaiApiKey?: string;
    anthropicApiKey?: string;
    openrouterApiKey?: string;
    ollamaUrl: string;
    dashscopeApiKey?: string;
  };
  database: {
    databaseUrl?: string;
    redisUrl?: string;
  };
  auth: {
    jwtSecret: string;
  };
}

export function validateEnv(env: Record<string, string | undefined>): AppConfig {
  return {
    server: {
      nodeEnv: env.NODE_ENV || "development",
      port: parseInt(env.PORT || "3000", 10),
      appName: env.NEXT_PUBLIC_APP_NAME || "ArrowEra Platform",
    },
    ai: {
      geminiApiKey: env.GEMINI_API_KEY || env.GOOGLE_API_KEY,
      openaiApiKey: env.OPENAI_API_KEY,
      anthropicApiKey: env.ANTHROPIC_API_KEY,
      openrouterApiKey: env.OPENROUTER_API_KEY,
      ollamaUrl: env.OLLAMA_URL || "http://localhost:11434",
      dashscopeApiKey: env.DASHSCOPE_API_KEY,
    },
    database: {
      databaseUrl: env.DATABASE_URL,
      redisUrl: env.REDIS_URL,
    },
    auth: {
      jwtSecret: env.JWT_SECRET || "arrowera-default-jwt-secret-key-32chars",
    },
  };
}
