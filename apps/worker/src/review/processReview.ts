import type { ReviewJobData } from "@pr-bot/shared";
import { createReviewer } from "./reviewer.js";
import { getInstallationOctokit } from "../github/app.js";
import { fetchPullRequest } from "../github/fetchPullRequest.js";
import { postReviewComment } from "../github/postReviewComment.js";

// USE CASE: orquesta el review de un PR. Depende del PORT (PRReviewer) a través
// del factory, nunca de un proveedor concreto. Si mañana el reviewer es OpenAI,
// este archivo no cambia. Todo lo que SÍ es específico de GitHub (auth, traer
// el diff, postear el comentario) vive acá, no en el reviewer — así el adapter
// de IA no necesita saber nada sobre GitHub.
const reviewer = createReviewer();

export async function processReview(data: ReviewJobData): Promise<void> {
  const octokit = await getInstallationOctokit(data.installationId);

  const pr = await fetchPullRequest(octokit, {
    owner: data.owner,
    repo: data.repo,
    prNumber: data.prNumber,
  });

  const result = await reviewer.review({
    title: pr.title,
    description: pr.description,
    diff: pr.diff,
  });

  await postReviewComment(octokit, {
    owner: data.owner,
    repo: data.repo,
    prNumber: data.prNumber,
    body: result.body,
  });

  console.log(
    `[worker] review posteada en ${data.owner}/${data.repo}#${data.prNumber}`
  );
}
