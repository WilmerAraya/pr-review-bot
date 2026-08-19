// Espejo del shape que devuelve GET /api/reviews (ver apps/api/src/routes/reviews.ts
// y packages/db/src/reviews.ts). Se duplica a propósito: el contrato real acá es
// el JSON de la respuesta HTTP, no un tipo TS compartido — el dashboard no debería
// depender de @pr-bot/db (arrastra "pg", un paquete de Node con bindings nativos
// que no tiene sentido en un bundle de navegador).
export type ReviewStatus = "pending" | "completed" | "failed";

export interface Review {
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

export interface ReviewsResponse {
  rows: Review[];
  total: number;
}
