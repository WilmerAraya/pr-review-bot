import { composePaginateRest } from "@octokit/plugin-paginate-rest";
import type { InstallationOctokit } from "./app.js";

export interface PullRequestContent {
  title: string;
  description: string;
  diff: string;
}

// Archivos que no aportan señal para una review de código y solo gastan
// tokens (lockfiles autogenerados, binarios sin diff legible).
const IGNORED_FILE_PATTERNS = [
  /package-lock\.json$/,
  /pnpm-lock\.yaml$/,
  /yarn\.lock$/,
  /\.(png|jpg|jpeg|gif|svg|ico|woff2?|ttf)$/i,
];

// Tope de caracteres del diff que mandamos a Claude. Un PR gigante igual
// entra en el context window, pero preferimos truncar explícitamente
// (y avisarlo en el prompt) antes que gastar de más en diffs enormes.
const MAX_DIFF_CHARS = 60_000;

/**
 * Trae título, descripción, y un diff armado a partir de los archivos
 * cambiados del PR (filtrando ruido y acotando el tamaño total).
 */
export async function fetchPullRequest(
  octokit: InstallationOctokit,
  params: { owner: string; repo: string; prNumber: number }
): Promise<PullRequestContent> {
  const { owner, repo, prNumber } = params;

  const { data: pr } = await octokit.request(
    "GET /repos/{owner}/{repo}/pulls/{pull_number}",
    { owner, repo, pull_number: prNumber }
  );

  const files = await composePaginateRest(
    octokit,
    "GET /repos/{owner}/{repo}/pulls/{pull_number}/files",
    { owner, repo, pull_number: prNumber, per_page: 100 }
  );

  const chunks: string[] = [];
  let totalChars = 0;

  for (const file of files) {
    if (IGNORED_FILE_PATTERNS.some((pattern) => pattern.test(file.filename))) {
      continue;
    }
    // Los archivos binarios o con diff demasiado grande no traen "patch".
    if (!file.patch) continue;

    const chunk = `--- ${file.filename} (${file.status}) ---\n${file.patch}\n`;
    if (totalChars + chunk.length > MAX_DIFF_CHARS) {
      chunks.push(`\n[... diff truncado: quedaban más archivos por mostrar ...]`);
      break;
    }
    chunks.push(chunk);
    totalChars += chunk.length;
  }

  return {
    title: pr.title,
    description: pr.body ?? "",
    diff: chunks.join("\n"),
  };
}
