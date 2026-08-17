import { Router, Request } from "express";
import express from "express";
import { config } from "../config.js";
import { verifySignature } from "./verifySignature.js";
import { enqueueReview } from "../queue/reviewQueue.js";

// Acciones de pull_request que disparan una review. Ignoramos las demás
// (closed, labeled, etc.) para no encolar trabajo innecesario.
const REVIEWABLE_ACTIONS = new Set(["opened", "synchronize", "reopened"]);

export const webhookRouter = Router();

// express.json({ verify }) corre ANTES de parsear el JSON: nos deja capturar
// los bytes crudos del body, que son los que necesitamos para recalcular el HMAC.
// El callback recibe el request como IncomingMessage (tipo genérico de Node),
// por eso lo casteamos a Request para poder asignarle rawBody con tipos.
const captureRawBody = express.json({
  verify: (req, _res, buf) => {
    (req as Request).rawBody = buf;
  },
});

webhookRouter.post("/github", captureRawBody, async (req, res) => {
  const signature = req.header("x-hub-signature-256");
  const isValid =
    req.rawBody && verifySignature(req.rawBody, signature, config.githubWebhookSecret);

  if (!isValid) {
    res.status(401).json({ error: "Firma inválida" });
    return;
  }

  const event = req.header("x-github-event");
  const action = req.body.action ?? "(sin action, ej: ping)";
  console.log(`[webhook] evento=${event} action=${action}`);

  // Solo encolamos reviews para pull_request con acciones relevantes.
  if (event === "pull_request" && REVIEWABLE_ACTIONS.has(action)) {
    await enqueueReview({
      owner: req.body.repository.owner.login,
      repo: req.body.repository.name,
      prNumber: req.body.pull_request.number,
      installationId: req.body.installation.id,
      action,
    });
    console.log(
      `[webhook] job encolado para ${req.body.repository.owner.login}/${req.body.repository.name}#${req.body.pull_request.number}`
    );
  }

  // Respondemos 200 rápido: el trabajo pesado corre async en el worker.
  res.status(200).json({ received: true });
});
