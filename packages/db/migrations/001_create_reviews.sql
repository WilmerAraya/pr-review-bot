-- Un row por INTENTO de review (no por PR) — así los reintentos fallidos
-- también quedan en el log, no solo el resultado final.
CREATE TABLE reviews (
  id             SERIAL PRIMARY KEY,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  owner          TEXT NOT NULL,
  repo           TEXT NOT NULL,
  pr_number      INTEGER NOT NULL,
  pr_title       TEXT,
  action         TEXT NOT NULL,

  provider       TEXT NOT NULL,
  model          TEXT NOT NULL,

  status         TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'completed', 'failed')),
  review_body    TEXT,
  comment_url    TEXT,
  error_message  TEXT,
  duration_ms    INTEGER,
  input_tokens   INTEGER,
  output_tokens  INTEGER
);

-- El dashboard filtra/ordena por estas columnas constantemente.
CREATE INDEX reviews_owner_repo_pr_idx ON reviews (owner, repo, pr_number);
CREATE INDEX reviews_created_at_idx ON reviews (created_at DESC);
