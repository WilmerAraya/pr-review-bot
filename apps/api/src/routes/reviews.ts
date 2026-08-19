import { Router } from "express";
import { getPool, listReviews, getReview, type ReviewStatus } from "@pr-bot/db";
import { config } from "../config.js";

export const reviewsRouter = Router();

const pool = getPool(config.databaseUrl);

const VALID_STATUSES: ReviewStatus[] = ["pending", "completed", "failed"];

// GET /api/reviews?owner=&repo=&status=&limit=&offset=
reviewsRouter.get("/", async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const status = typeof req.query.status === "string" ? req.query.status : undefined;

  if (status && !VALID_STATUSES.includes(status as ReviewStatus)) {
    res.status(400).json({ error: `status inválido: ${status}` });
    return;
  }

  const result = await listReviews(pool, {
    owner: typeof req.query.owner === "string" ? req.query.owner : undefined,
    repo: typeof req.query.repo === "string" ? req.query.repo : undefined,
    status: status as ReviewStatus | undefined,
    limit,
    offset,
  });

  res.status(200).json(result);
});

// GET /api/reviews/:id
reviewsRouter.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "id inválido" });
    return;
  }

  const review = await getReview(pool, id);
  if (!review) {
    res.status(404).json({ error: "review no encontrada" });
    return;
  }

  res.status(200).json(review);
});
