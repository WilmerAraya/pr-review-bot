import Anthropic from "@anthropic-ai/sdk";
import type { PRReviewer, ReviewInput, ReviewResult } from "../PRReviewer.js";
import { SYSTEM_PROMPT, buildUserMessage } from "../prompt.js";
import { config } from "../../config.js";

// ADAPTER: la implementación concreta con Claude (Anthropic directo, no vía proxy).
// Este es el ÚNICO archivo que conoce el detalle "usamos Claude" — arma el
// request específico de este proveedor (adaptive thinking, effort).
export class ClaudeReviewer implements PRReviewer {
  private client = new Anthropic({ apiKey: config.anthropicApiKey });

  async review(input: ReviewInput): Promise<ReviewResult> {
    // Streaming: el diff puede ser largo y la review también, así que
    // evitamos el timeout HTTP de un request no-streaming.
    const stream = this.client.messages.stream({
      model: config.claudeModel,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      thinking: { type: "adaptive" },
      output_config: { effort: config.claudeEffort as Anthropic.Messages.OutputConfig["effort"] },
      messages: [{ role: "user", content: buildUserMessage(input) }],
    });

    const response = await stream.finalMessage();

    const usage = {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    };

    if (response.stop_reason === "refusal") {
      return { body: "⚠️ Claude no pudo generar la review (refusal de seguridad).", usage };
    }

    const textBlock = response.content.find((b) => b.type === "text");
    return { body: textBlock?.text ?? "(Claude no devolvió contenido de texto)", usage };
  }
}
