import { Router, Request } from "express";
import express from "express";
import { config } from "../config.js";
import { verifySignature } from "./verifySignature.js";
import { getInstallationOctokit } from "../github/app.js";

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

  const installationId = req.body.installation?.id;
  if (installationId) {
    try {
      await getInstallationOctokit(installationId);
      console.log(`[webhook] installation token OK para installation=${installationId}`);
    } catch (err) {
      console.error("[webhook] fallo al obtener installation token", err);
    }
  }

  res.status(200).json({ received: true });
});
