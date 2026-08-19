import { composePaginateRest } from "@octokit/plugin-paginate-rest";
import type { InstallationOctokit } from "./app.js";

// Marcador oculto (no se ve renderizado en GitHub) para identificar nuestros
// propios comentarios entre todos los del PR — así editamos en vez de
// duplicar cuando el mismo PR se re-revisa (ej. tras un push nuevo).
const BOT_MARKER = "<!-- pr-review-bot:review -->";

/**
 * Postea la review como comentario del PR. Si el bot ya había comentado
 * antes en este PR, edita ese comentario en vez de crear uno nuevo
 * (regla del proyecto: verificar que el bot no comentó antes).
 */
export async function postReviewComment(
  octokit: InstallationOctokit,
  params: { owner: string; repo: string; prNumber: number; body: string }
): Promise<string> {
  const { owner, repo, prNumber, body } = params;
  const fullBody = `${BOT_MARKER}\n${body}`;

  const comments = await composePaginateRest(
    octokit,
    "GET /repos/{owner}/{repo}/issues/{issue_number}/comments",
    { owner, repo, issue_number: prNumber, per_page: 100 }
  );

  const existing = comments.find((c: { body?: string }) => c.body?.includes(BOT_MARKER));

  if (existing) {
    const { data } = await octokit.request(
      "PATCH /repos/{owner}/{repo}/issues/comments/{comment_id}",
      { owner, repo, comment_id: existing.id, body: fullBody }
    );
    return data.html_url;
  }

  const { data } = await octokit.request(
    "POST /repos/{owner}/{repo}/issues/{issue_number}/comments",
    { owner, repo, issue_number: prNumber, body: fullBody }
  );
  return data.html_url;
}
