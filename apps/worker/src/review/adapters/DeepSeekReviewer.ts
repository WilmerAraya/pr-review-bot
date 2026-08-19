import Anthropic from "@anthropic-ai/sdk";
import type { PRReviewer, ReviewInput, ReviewResult } from "../PRReviewer.js";
import { SYSTEM_PROMPT, buildUserMessage } from "../prompt.js";
import { config } from "../../config.js";

// ADAPTER: DeepSeek vía su proxy compatible con el wire format de Anthropic
// (https://api.deepseek.com/anthropic). Mismo SDK que ClaudeReviewer, pero
// apuntando a otra baseURL/modelo — así de chico es el cambio gracias al port.
//
// No mandamos `thinking`/`output_config.effort`: son parámetros específicos
// de los modelos Claude y no está confirmado que el proxy de DeepSeek los
// soporte en este wire format — arrancamos con el request mínimo.
export class DeepSeekReviewer implements PRReviewer {
  private client = new Anthropic({
    apiKey: config.deepseekApiKey,
    baseURL: "https://api.deepseek.com/anthropic",
  });

  async review(input: ReviewInput): Promise<ReviewResult> {
    const stream = this.client.messages.stream({
      model: config.deepseekModel,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserMessage(input) }],
    });

    const response = await stream.finalMessage();

    const textBlock = response.content.find((b) => b.type === "text");
    return {
      body: textBlock?.text ?? "(DeepSeek no devolvió contenido de texto)",
      usage: {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      },
    };
  }
}
