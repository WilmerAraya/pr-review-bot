// PORT (Clean Architecture): el contrato que la lógica de review espera.
// No sabe NADA de Claude, OpenAI ni ningún proveedor concreto. Los adapters
// (ClaudeReviewer, etc.) implementan esta interface; el use case depende solo
// de acá. Así, cambiar de modelo no toca la lógica, solo se agrega un adapter.

/** Lo que necesita un reviewer para trabajar: el contenido del PR, no cómo se obtuvo. */
export interface ReviewInput {
  title: string;
  description: string;
  /** Diff ya armado en texto (filtrado y acotado por el use case antes de llegar acá). */
  diff: string;
}

/** El resultado de una review: markdown listo para postear como comentario. */
export interface ReviewResult {
  body: string;
  /**
   * Consumo de tokens, normalizado al formato del port. Cada adapter lo
   * traduce desde la forma que use su SDK (Anthropic: input_tokens/
   * output_tokens; OpenAI: prompt_tokens/completion_tokens). null si el
   * proveedor no lo reporta.
   */
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
  };
}

/** Cualquier motor capaz de revisar un PR implementa esto. */
export interface PRReviewer {
  review(input: ReviewInput): Promise<ReviewResult>;
}
