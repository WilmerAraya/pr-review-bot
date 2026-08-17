import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Mismo criterio que apps/api: el .env vive en la raíz del monorepo, así que
// resolvemos la ruta relativa a este archivo (no al cwd, que varía con npm -w).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

export const config = {
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  // Qué proveedor de IA revisa los PRs. Cambiar esto (o el factory) es lo
  // único necesario para reemplazar el modelo. Default: claude.
  reviewProvider: process.env.REVIEW_PROVIDER ?? "claude",
};
