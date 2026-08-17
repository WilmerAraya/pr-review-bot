import express from "express";
import { config } from "./config.js";
import { webhookRouter } from "./webhook/router.js";

const app = express();

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/webhooks", webhookRouter);

app.listen(config.port, () => {
  console.log(`API escuchando en http://localhost:${config.port}`);
});
