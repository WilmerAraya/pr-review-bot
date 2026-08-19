import type { ReviewJobData } from "@pr-bot/shared";
import { getPool, createPendingReview, markReviewCompleted, markReviewFailed } from "@pr-bot/db";
import { createReviewer } from "./reviewer.js";
import { getInstallationOctokit } from "../github/app.js";
import { fetchPullRequest } from "../github/fetchPullRequest.js";
import { postReviewComment } from "../github/postReviewComment.js";
import { config } from "../config.js";

// USE CASE: orquesta el review de un PR. Depende del PORT (PRReviewer) a través
// del factory, nunca de un proveedor concreto. Si mañana el reviewer es OpenAI,
// este archivo no cambia. Todo lo que SÍ es específico de GitHub (auth, traer
// el diff, postear el comentario) vive acá, no en el reviewer — así el adapter
// de IA no necesita saber nada sobre GitHub.
const reviewer = createReviewer();
const pool = getPool(config.databaseUrl);

export async function processReview(data: ReviewJobData): Promise<void> {
  const octokit = await getInstallationOctokit(data.installationId);

  const pr = await fetchPullRequest(octokit, {
    owner: data.owner,
    repo: data.repo,
    prNumber: data.prNumber,
  });

  // Row "pending" desde ANTES de llamar a la IA: si el proceso se cae a
  // mitad de camino, el log ya refleja que el intento existió.
  const reviewId = await createPendingReview(pool, {
    owner: data.owner,
    repo: data.repo,
    prNumber: data.prNumber,
    prTitle: pr.title,
    action: data.action,
    provider: config.reviewProvider,
    model: config.model,
  });

  const startedAt = Date.now();

  try {
    const result = await reviewer.review({
      title: pr.title,
      description: pr.description,
      diff: pr.diff,
    });

    const commentUrl = await postReviewComment(octokit, {
      owner: data.owner,
      repo: data.repo,
      prNumber: data.prNumber,
      body: result.body,
    });

    await markReviewCompleted(pool, reviewId, {
      reviewBody: result.body,
      commentUrl,
      durationMs: Date.now() - startedAt,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
    });

    console.log(
      `[worker] review posteada en ${data.owner}/${data.repo}#${data.prNumber} (id=${reviewId})`
    );
  } catch (err) {
    await markReviewFailed(pool, reviewId, {
      errorMessage: err instanceof Error ? err.message : String(err),
      durationMs: Date.now() - startedAt,
    });
    // Re-lanzamos para que BullMQ registre el fallo y aplique su propio
    // backoff/reintento — el log en Postgres es un registro, no un manejo
    // de errores alternativo.
    throw err;
  }
}
