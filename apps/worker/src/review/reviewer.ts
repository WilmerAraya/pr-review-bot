import type { PRReviewer } from "./PRReviewer.js";
import { ClaudeReviewer } from "./adapters/ClaudeReviewer.js";
import { config } from "../config.js";

// FACTORY: el único punto que decide QUÉ modelo revisa los PRs.
// Para agregar otro proveedor (ej. OpenAI):
//   1. crear apps/worker/src/review/adapters/OpenAIReviewer.ts (implements PRReviewer)
//   2. sumar un case acá abajo
//   3. setear REVIEW_PROVIDER=openai en el .env
// El resto del sistema (use case, worker) no cambia una sola línea.
export function createReviewer(): PRReviewer {
  switch (config.reviewProvider) {
    case "claude":
      return new ClaudeReviewer();
    default:
      throw new Error(`REVIEW_PROVIDER desconocido: ${config.reviewProvider}`);
  }
}
