import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";

// dotenv.config() sin path busca el .env relativo a process.cwd(), que varía
// según desde dónde se invoque (ej: npm -w cambia el cwd a apps/api). El .env
// vive en la raíz del monorepo (mismo que usa docker-compose), así que
// resolvemos la ruta relativa a este archivo para que sea siempre la misma.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno requerida: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  // El api solo valida la firma del webhook y encola — ya no habla con la API
  // de GitHub directamente (eso lo hace el worker), así que no necesita
  // GITHUB_APP_ID/GITHUB_PRIVATE_KEY.
  githubWebhookSecret: requireEnv("GITHUB_WEBHOOK_SECRET"),
  // Default a localhost para correr las apps fuera de Docker; dentro de Docker
  // el .env define redis://redis:6379 (hostname de la red de docker-compose).
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  databaseUrl: requireEnv("DATABASE_URL"),
  // Origen permitido para las requests del dashboard (CORS). En dev, Vite
  // sirve en el puerto 5173 por default.
  dashboardOrigin: process.env.DASHBOARD_ORIGIN ?? "http://localhost:5173",
};
