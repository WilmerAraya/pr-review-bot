import { useEffect, useState } from "react";
import { fetchReviews } from "./api";
import type { Review, ReviewStatus } from "./types";

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: "⏳ Pendiente",
  completed: "✅ Completada",
  failed: "❌ Falló",
};

export function App() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | "">("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchReviews({ limit: PAGE_SIZE, offset, status: statusFilter || undefined })
      .then((data) => {
        setReviews(data.rows);
        setTotal(data.total);
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [offset, statusFilter]);

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 1000, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>PR Review Bot — Dashboard</h1>

      <div style={{ marginBottom: "1rem" }}>
        <label>
          Estado:{" "}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as ReviewStatus | "");
              setOffset(0);
            }}
          >
            <option value="">Todos</option>
            <option value="pending">Pendiente</option>
            <option value="completed">Completada</option>
            <option value="failed">Falló</option>
          </select>
        </label>
      </div>

      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}
      {loading && <p>Cargando...</p>}

      {!loading && !error && (
        <>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "2px solid #ccc" }}>
                <th>Repo</th>
                <th>PR</th>
                <th>Proveedor</th>
                <th>Estado</th>
                <th>Duración</th>
                <th>Tokens (in/out)</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <ReviewRow
                  key={review.id}
                  review={review}
                  expanded={expandedId === review.id}
                  onToggle={() => setExpandedId(expandedId === review.id ? null : review.id)}
                />
              ))}
            </tbody>
          </table>

          {reviews.length === 0 && <p>No hay reviews todavía.</p>}

          <div style={{ marginTop: "1rem", display: "flex", gap: "1rem", alignItems: "center" }}>
            <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
              ← Anterior
            </button>
            <span>
              {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} de {total}
            </span>
            <button disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)}>
              Siguiente →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ReviewRow({
  review,
  expanded,
  onToggle,
}: {
  review: Review;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        style={{ cursor: "pointer", borderBottom: "1px solid #eee" }}
        title="Click para ver el detalle"
      >
        <td>
          {review.owner}/{review.repo}
        </td>
        <td>
          #{review.prNumber} {review.prTitle ? `— ${review.prTitle}` : ""}
        </td>
        <td>
          {review.provider} <small style={{ color: "#888" }}>({review.model})</small>
        </td>
        <td>{STATUS_LABEL[review.status]}</td>
        <td>{review.durationMs != null ? `${(review.durationMs / 1000).toFixed(1)}s` : "—"}</td>
        <td>
          {review.inputTokens ?? "—"} / {review.outputTokens ?? "—"}
        </td>
        <td>{new Date(review.createdAt).toLocaleString()}</td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={7} style={{ background: "#f9f9f9", padding: "1rem" }}>
            {review.status === "failed" && review.errorMessage && (
              <p style={{ color: "crimson" }}>
                <strong>Error:</strong> {review.errorMessage}
              </p>
            )}
            {review.commentUrl && (
              <p>
                <a href={review.commentUrl} target="_blank" rel="noreferrer">
                  Ver comentario en GitHub →
                </a>
              </p>
            )}
            {review.reviewBody && (
              <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{review.reviewBody}</pre>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
