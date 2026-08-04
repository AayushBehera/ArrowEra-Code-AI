import dotenv from "dotenv";
import { validateEnv, AppConfig } from "../../../../packages/shared/src/config-schema";

dotenv.config();

export const config: AppConfig = validateEnv(process.env);

export function getEnv(key: string, defaultValue = ""): string {
  return process.env[key] || defaultValue;
}
