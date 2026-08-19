import type { ReviewsResponse, ReviewStatus } from "./types";

// En dev, Vite expone las env vars prefijadas VITE_ vía import.meta.env.
// Default a localhost:3000 (donde corre el api en dev / docker-compose).
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export interface ListReviewsParams {
  status?: ReviewStatus;
  owner?: string;
  repo?: string;
  limit: number;
  offset: number;
}

export async function fetchReviews(params: ListReviewsParams): Promise<ReviewsResponse> {
  const query = new URLSearchParams();
  query.set("limit", String(params.limit));
  query.set("offset", String(params.offset));
  if (params.status) query.set("status", params.status);
  if (params.owner) query.set("owner", params.owner);
  if (params.repo) query.set("repo", params.repo);

  const res = await fetch(`${API_URL}/api/reviews?${query}`);
  if (!res.ok) {
    throw new Error(`GET /api/reviews falló: ${res.status}`);
  }
  return res.json();
}
