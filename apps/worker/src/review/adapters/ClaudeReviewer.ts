import type { PRReviewer, ReviewInput, ReviewResult } from "../PRReviewer.js";

// ADAPTER: la implementación concreta con Claude.
// Este es el ÚNICO archivo que conoce el detalle "usamos Claude" — en Día 3
// acá adentro va a vivir la llamada a @anthropic-ai/sdk. Hoy es un stub que
// solo prueba que el cableado port -> adapter funciona de punta a punta.
export class ClaudeReviewer implements PRReviewer {
  async review(input: ReviewInput): Promise<ReviewResult> {
    // Día 3: traer el diff del PR, armar el prompt, llamar a Claude, parsear.
    return {
      summary: `(stub Claude) review pendiente de ${input.owner}/${input.repo}#${input.prNumber}`,
    };
  }
}
