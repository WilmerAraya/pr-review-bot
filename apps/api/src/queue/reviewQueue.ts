import { Queue } from "bullmq";
import { Redis } from "ioredis";
import { QUEUE_NAME, buildJobId, type ReviewJobData } from "@pr-bot/shared";
import { config } from "../config.js";

// BullMQ exige maxRetriesPerRequest: null en la conexión (si no, ioredis
// aborta comandos que BullMQ mantiene bloqueados esperando jobs).
const connection = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

const reviewQueue = new Queue<ReviewJobData>(QUEUE_NAME, { connection });

/**
 * Encola un job de review. La lógica pesada (traer diff, Claude, comentar)
 * la hace el worker de forma asíncrona; acá solo dejamos el trabajo anotado.
 */
export async function enqueueReview(data: ReviewJobData): Promise<void> {
  await reviewQueue.add("review", data, {
    // Idempotencia: mismo PR => mismo jobId => BullMQ no duplica.
    jobId: buildJobId(data),
    // Reintentos con backoff exponencial (1s, 2s, 4s) ante fallos del worker.
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
    // Limpiar los completados; conservar los fallidos para poder inspeccionarlos.
    removeOnComplete: true,
    removeOnFail: false,
  });
}
