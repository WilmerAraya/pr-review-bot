import { Worker } from "bullmq";
import { Redis } from "ioredis";
import { QUEUE_NAME, type ReviewJobData } from "@pr-bot/shared";
import { config } from "./config.js";
import { processReview } from "./review/processReview.js";

// BullMQ exige maxRetriesPerRequest: null en la conexión del worker.
const connection = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

// El Worker escucha la cola y ejecuta el processor por cada job. Los reintentos
// y el backoff se definieron al encolar (ver enqueueReview en el api); acá solo
// consumimos. Si el processor lanza, BullMQ reintenta según esa config.
const worker = new Worker<ReviewJobData>(
  QUEUE_NAME,
  async (job) => {
    await processReview(job.data);
  },
  { connection }
);

worker.on("completed", (job) => {
  console.log(`[worker] job ${job.id} completado`);
});

worker.on("failed", (job, err) => {
  console.error(`[worker] job ${job?.id} falló:`, err.message);
});

console.log(`Worker escuchando la cola "${QUEUE_NAME}"...`);
