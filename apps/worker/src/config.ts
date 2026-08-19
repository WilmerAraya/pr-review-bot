import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Mismo criterio que apps/api: el .env vive en la raíz del monorepo, así que
// resolvemos la ruta relativa a este archivo (no al cwd, que varía con npm -w).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno requerida: ${name}`);
  }
  return value;
}

// Qué proveedor de IA revisa los PRs. Cambiar esto (o el factory) es lo único
// necesario para reemplazar el modelo. Default: claude.
const reviewProvider = process.env.REVIEW_PROVIDER ?? "claude";

const MODEL_BY_PROVIDER: Record<string, string> = {
  claude: process.env.CLAUDE_MODEL ?? "claude-opus-5",
  deepseek: process.env.DEEPSEEK_MODEL ?? "deepseek-v4-pro",
  gemini: process.env.GEMINI_MODEL ?? "gemini-3.7-flash",
};

// Solo exigimos al arrancar la credencial del proveedor seleccionado — no
// tiene sentido fallar por falta de ANTHROPIC_API_KEY si REVIEW_PROVIDER=deepseek.
export const config = {
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  databaseUrl: requireEnv("DATABASE_URL"),
  reviewProvider,
  // El modelo del proveedor activo — el log de la DB no necesita saber
  // que hay tres proveedores distintos, solo "qué modelo se usó".
  model: MODEL_BY_PROVIDER[reviewProvider] ?? "desconocido",

  githubAppId: requireEnv("GITHUB_APP_ID"),
  githubPrivateKey: requireEnv("GITHUB_PRIVATE_KEY").replace(/\\n/g, "\n"),

  anthropicApiKey:
    reviewProvider === "claude" ? requireEnv("ANTHROPIC_API_KEY") : (process.env.ANTHROPIC_API_KEY ?? ""),
  claudeModel: process.env.CLAUDE_MODEL ?? "claude-opus-5",
  claudeEffort: process.env.CLAUDE_EFFORT ?? "high",

  deepseekApiKey:
    reviewProvider === "deepseek" ? requireEnv("DEEPSEEK_API_KEY") : (process.env.DEEPSEEK_API_KEY ?? ""),
  deepseekModel: process.env.DEEPSEEK_MODEL ?? "deepseek-v4-pro",

  geminiApiKey:
    reviewProvider === "gemini" ? requireEnv("GEMINI_API_KEY") : (process.env.GEMINI_API_KEY ?? ""),
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-3.7-flash",
};
