import type pg from "pg";

export type ReviewStatus = "pending" | "completed" | "failed";

export interface ReviewRecord {
  id: number;
  createdAt: string;
  owner: string;
  repo: string;
  prNumber: number;
  prTitle: string | null;
  action: string;
  provider: string;
  model: string;
  status: ReviewStatus;
  reviewBody: string | null;
  commentUrl: string | null;
  errorMessage: string | null;
  durationMs: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
}

// La tabla usa snake_case (convención SQL); el resto del código TS usa
// camelCase. Este es el único lugar que traduce entre las dos.
function mapRow(row: Record<string, unknown>): ReviewRecord {
  return {
    id: row.id as number,
    createdAt: (row.created_at as Date).toISOString(),
    owner: row.owner as string,
    repo: row.repo as string,
    prNumber: row.pr_number as number,
    prTitle: row.pr_title as string | null,
    action: row.action as string,
    provider: row.provider as string,
    model: row.model as string,
    status: row.status as ReviewStatus,
    reviewBody: row.review_body as string | null,
    commentUrl: row.comment_url as string | null,
    errorMessage: row.error_message as string | null,
    durationMs: row.duration_ms as number | null,
    inputTokens: row.input_tokens as number | null,
    outputTokens: row.output_tokens as number | null,
  };
}

export interface CreatePendingInput {
  owner: string;
  repo: string;
  prNumber: number;
  prTitle: string | null;
  action: string;
  provider: string;
  model: string;
}

/** Crea el row al arrancar el procesamiento del job — antes de llamar a la IA. */
export async function createPendingReview(pool: pg.Pool, input: CreatePendingInput): Promise<number> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO reviews (owner, repo, pr_number, pr_title, action, provider, model, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
     RETURNING id`,
    [input.owner, input.repo, input.prNumber, input.prTitle, input.action, input.provider, input.model]
  );
  return rows[0].id;
}

export interface MarkCompletedInput {
  reviewBody: string;
  commentUrl: string;
  durationMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
}

export async function markReviewCompleted(pool: pg.Pool, id: number, input: MarkCompletedInput): Promise<void> {
  await pool.query(
    `UPDATE reviews
     SET status = 'completed', review_body = $2, comment_url = $3,
         duration_ms = $4, input_tokens = $5, output_tokens = $6
     WHERE id = $1`,
    [id, input.reviewBody, input.commentUrl, input.durationMs, input.inputTokens, input.outputTokens]
  );
}

export async function markReviewFailed(
  pool: pg.Pool,
  id: number,
  input: { errorMessage: string; durationMs: number }
): Promise<void> {
  await pool.query(
    `UPDATE reviews SET status = 'failed', error_message = $2, duration_ms = $3 WHERE id = $1`,
    [id, input.errorMessage, input.durationMs]
  );
}

export interface ListReviewsFilters {
  owner?: string;
  repo?: string;
  status?: ReviewStatus;
  limit: number;
  offset: number;
}

export async function listReviews(
  pool: pg.Pool,
  filters: ListReviewsFilters
): Promise<{ rows: ReviewRecord[]; total: number }> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.owner) {
    params.push(filters.owner);
    conditions.push(`owner = $${params.length}`);
  }
  if (filters.repo) {
    params.push(filters.repo);
    conditions.push(`repo = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    conditions.push(`status = $${params.length}`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countResult = await pool.query<{ count: string }>(`SELECT COUNT(*) FROM reviews ${where}`, params);

  params.push(filters.limit, filters.offset);
  const { rows } = await pool.query(
    `SELECT * FROM reviews ${where} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return { rows: rows.map(mapRow), total: Number(countResult.rows[0].count) };
}

export async function getReview(pool: pg.Pool, id: number): Promise<ReviewRecord | null> {
  const { rows } = await pool.query("SELECT * FROM reviews WHERE id = $1", [id]);
  return rows[0] ? mapRow(rows[0]) : null;
}
