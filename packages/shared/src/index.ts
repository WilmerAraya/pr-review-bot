// Contrato compartido entre api (producer) y worker (consumer).
// Vive en @pr-bot/shared porque ambos lados deben coincidir en la forma del job.

/** Nombre de la cola de BullMQ. Constante única para no repetir el string. */
export const QUEUE_NAME = "pr-reviews";

/** Datos que viajan en cada job de review, del api al worker. */
export interface ReviewJobData {
  owner: string;
  repo: string;
  prNumber: number;
  installationId: number;
  action: string;
}

/**
 * Clave de idempotencia: {owner}/{repo}#{pr_number} (regla del proyecto).
 * BullMQ deduplica jobs con el mismo jobId, así que si GitHub reenvía el
 * webhook del mismo PR, no se procesa dos veces.
 */
export function buildJobId(
  data: Pick<ReviewJobData, "owner" | "repo" | "prNumber">
): string {
  return `${data.owner}/${data.repo}#${data.prNumber}`;
}
