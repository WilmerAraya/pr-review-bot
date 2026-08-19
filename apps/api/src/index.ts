import express from "express";
import cors from "cors";
import { getPool, runMigrations } from "@pr-bot/db";
import { config } from "./config.js";
import { webhookRouter } from "./webhook/router.js";
import { reviewsRouter } from "./routes/reviews.js";

const app = express();

app.use(cors({ origin: config.dashboardOrigin }));

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/webhooks", webhookRouter);
app.use("/api/reviews", reviewsRouter);

// Migraciones al arrancar: el api es el único dueño del schema. El worker
// nunca recibe jobs antes de que esto termine (llegan vía webhook, que el
// api todavía no está escuchando), así que no hay carrera entre procesos.
const pool = getPool(config.databaseUrl);
await runMigrations(pool);

app.listen(config.port, () => {
  console.log(`API escuchando en http://localhost:${config.port}`);
});
