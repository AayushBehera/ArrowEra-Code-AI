import { config } from "./env";

export interface EnvironmentValidationResult {
  valid: boolean;
  warnings: string[];
  missingCriticalKeys: string[];
  missingOptionalKeys: string[];
}

/**
 * Validates required and optional environment variables on server startup.
 * Logs descriptive warnings for missing critical keys to prevent runtime crashes
 * and enable graceful fallback behaviors.
 */
export function validateEnvironment(): EnvironmentValidationResult {
  const warnings: string[] = [];
  const missingCriticalKeys: string[] = [];
  const missingOptionalKeys: string[] = [];

  // Check critical AI Provider keys
  if (!config.ai.geminiApiKey) {
    missingCriticalKeys.push("GEMINI_API_KEY");
    warnings.push(
      "[Config Warning] GEMINI_API_KEY (or GOOGLE_API_KEY) is not defined. AI interactions will run in local simulation/fallback mode."
    );
  }

  // Check JWT secret
  if (!process.env.JWT_SECRET) {
    missingOptionalKeys.push("JWT_SECRET");
    warnings.push(
      "[Config Warning] JWT_SECRET is using a default development fallback key. Provide a secure 32+ character JWT_SECRET in production."
    );
  }

  // Check Database connection URL
  if (!config.database.databaseUrl) {
    missingOptionalKeys.push("DATABASE_URL");
    warnings.push(
      "[Config Info] DATABASE_URL is not set. Data persistence will operate in transient in-memory mode."
    );
  }

  // Check Redis URL
  if (!config.database.redisUrl) {
    missingOptionalKeys.push("REDIS_URL");
    warnings.push(
      "[Config Info] REDIS_URL is not set. Distributed caching will fallback to local in-memory caching."
    );
  }

  // Log summary on server startup
  console.log("=================================================");
  console.log("[ArrowEra Environment Validation]");
  console.log(`- Node Environment: ${config.server.nodeEnv}`);
  console.log(`- Port: ${config.server.port}`);
  console.log(`- App Name: ${config.server.appName}`);
  
  if (warnings.length > 0) {
    console.warn("-------------------------------------------------");
    warnings.forEach((warn) => console.warn(warn));
  } else {
    console.log("✔ All critical and optional environment variables are properly configured.");
  }
  console.log("=================================================");

  return {
    valid: missingCriticalKeys.length === 0,
    warnings,
    missingCriticalKeys,
    missingOptionalKeys,
  };
}
