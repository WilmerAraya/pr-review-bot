import OpenAI from "openai";
import type { PRReviewer, ReviewInput, ReviewResult } from "../PRReviewer.js";
import { SYSTEM_PROMPT, buildUserMessage } from "../prompt.js";
import { config } from "../../config.js";

// ADAPTER: Gemini vía su capa de compatibilidad con OpenAI
// (https://generativelanguage.googleapis.com/v1beta/openai/). A diferencia de
// DeepSeek, Gemini NO expone un endpoint compatible con el wire format de
// Anthropic — solo con el de OpenAI — así que este adapter usa el SDK `openai`
// en vez de `@anthropic-ai/sdk`. El PORT (PRReviewer) no se entera de la
// diferencia: sigue siendo review(input) -> { body }.
export class GeminiReviewer implements PRReviewer {
  private client = new OpenAI({
    apiKey: config.geminiApiKey,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
  });

  async review(input: ReviewInput): Promise<ReviewResult> {
    const completion = await this.client.chat.completions.create({
      model: config.geminiModel,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserMessage(input) },
      ],
    });

    const body = completion.choices[0]?.message?.content;
    return {
      body: body ?? "(Gemini no devolvió contenido de texto)",
      usage: {
        inputTokens: completion.usage?.prompt_tokens ?? null,
        outputTokens: completion.usage?.completion_tokens ?? null,
      },
    };
  }
}
