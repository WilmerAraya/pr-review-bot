// PORT (Clean Architecture): el contrato que la lógica de review espera.
// No sabe NADA de Claude, OpenAI ni ningún proveedor concreto. Los adapters
// (ClaudeReviewer, etc.) implementan esta interface; el use case depende solo
// de acá. Así, cambiar de modelo no toca la lógica, solo se agrega un adapter.

/** Lo que necesita un reviewer para trabajar. En Día 3 sumará diff, archivos, etc. */
export interface ReviewInput {
  owner: string;
  repo: string;
  prNumber: number;
}

/** El resultado de una review. En Día 3 sumará los comentarios concretos. */
export interface ReviewResult {
  summary: string;
}

/** Cualquier motor capaz de revisar un PR implementa esto. */
export interface PRReviewer {
  review(input: ReviewInput): Promise<ReviewResult>;
}
