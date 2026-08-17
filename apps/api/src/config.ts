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
  githubAppId: requireEnv("GITHUB_APP_ID"),
  // GitHub entrega la private key en formato PEM multilinea; si .env la guarda
  // en una sola linea con "\n" escapados, hay que des-escaparlos antes de usarla.
  githubPrivateKey: requireEnv("GITHUB_PRIVATE_KEY").replace(/\\n/g, "\n"),
  githubWebhookSecret: requireEnv("GITHUB_WEBHOOK_SECRET"),
  // Default a localhost para correr las apps fuera de Docker; dentro de Docker
  // el .env define redis://redis:6379 (hostname de la red de docker-compose).
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
};
