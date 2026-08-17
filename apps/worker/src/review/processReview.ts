import type { ReviewJobData } from "@pr-bot/shared";
import { createReviewer } from "./reviewer.js";

// USE CASE: orquesta el review de un PR. Depende del PORT (PRReviewer) a través
// del factory, nunca de un proveedor concreto. Si mañana el reviewer es OpenAI,
// este archivo no cambia.
const reviewer = createReviewer();

export async function processReview(data: ReviewJobData): Promise<void> {
  const result = await reviewer.review({
    owner: data.owner,
    repo: data.repo,
    prNumber: data.prNumber,
  });

  console.log(`[worker] ${data.owner}/${data.repo}#${data.prNumber} -> ${result.summary}`);
  // Día 3: usar installationId para autenticarse y postear el comentario en GitHub.
}
