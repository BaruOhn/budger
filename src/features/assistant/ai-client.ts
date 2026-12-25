import { ApiError } from "@/lib/api-route";

import type { AssistantModelMessage } from "./types";

/*
 * Používáme rozhraní OpenAI Chat Completions, které nabízí většina
 * poskytovatelů i lokálních řešení (OpenRouter, OpenAI, Ollama, vLLM,
 * LM Studio, e-INFRA CZ). Poskytovatele a model proto měníme jen v `.env`
 * (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`), bez úprav kódu.
 */

const DEFAULT_TIMEOUT_SECONDS = 60;

/*
 * U „přemýšlejících“ modelů (např. DeepSeek) se do limitu tokenů počítá
 * i skryté uvažování. S nízkým limitem ho model u delší konverzace
 * vyčerpal a vrátil prázdný text. Platí se jen za skutečně vygenerované
 * tokeny, vyšší limit sám nic nestojí.
 */
const DEFAULT_MAX_TOKENS = 4000;

interface ChatCompletionResponse {
  choices?: {
    finish_reason?: string | null;
    message?: { content?: string | null };
  }[];
}

interface AiConfig {
  baseUrl: string;
  apiKey: string | undefined;
  model: string;
  timeoutMs: number;
  maxTokens: number;
}

/*
 * Načte nastavení z prostředí, bez adresy nebo modelu je asistent vypnutý.
 * Klíč je volitelný, lokální modely (např. Ollama) žádný nepotřebují.
 */
function getAiConfig(): AiConfig | null {
  const baseUrl = process.env.AI_BASE_URL?.trim();
  const model = process.env.AI_MODEL?.trim();

  if (!baseUrl || !model) {
    return null;
  }

  const timeoutSeconds = Number(process.env.AI_TIMEOUT_SECONDS);
  const maxTokens = Number(process.env.AI_MAX_TOKENS);

  return {
    // Koncové lomítko odstraníme, jinak by adresa byla „…/v1//chat/completions“.
    baseUrl: baseUrl.replace(/\/+$/, ""),
    apiKey: process.env.AI_API_KEY?.trim() || undefined,
    model,
    timeoutMs:
      (Number.isFinite(timeoutSeconds) && timeoutSeconds > 0
        ? timeoutSeconds
        : DEFAULT_TIMEOUT_SECONDS) * 1000,
    maxTokens:
      Number.isInteger(maxTokens) && maxTokens > 0
        ? maxTokens
        : DEFAULT_MAX_TOKENS,
  };
}

/**
 * Zjistí, jestli je asistent zapnutý, tedy jestli má v `.env` adresu
 * i model.
 *
 * Do prohlížeče posíláme jen ano, nebo ne, adresu ani klíč ne.
 */
export function isAssistantConfigured(): boolean {
  return getAiConfig() !== null;
}

/**
 * Pošle konverzaci modelu a vrátí text odpovědi.
 *
 * Technické podrobnosti od poskytovatele zapíšeme jen do logu serveru,
 * aby se k uživateli nedostaly interní informace.
 *
 * @throws {ApiError} se srozumitelnou zprávou pro uživatele.
 */
export async function askAssistantModel(
  messages: AssistantModelMessage[],
): Promise<string> {
  const config = getAiConfig();

  if (!config) {
    throw new ApiError(
      503,
      "AI asistent zatím není nastavený. Správce aplikace ho zapne v konfiguraci.",
    );
  }

  let response: Response;

  try {
    response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: 0.25,
        max_tokens: config.maxTokens,
      }),

      // Bez časového limitu by požadavek při výpadku poskytovatele visel donekonečna.
      signal: AbortSignal.timeout(config.timeoutMs),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new ApiError(
        504,
        "Asistent neodpověděl včas. Zkus to prosím znovu.",
      );
    }

    console.error("[AI_CLIENT] Request failed", error);

    throw new ApiError(
      502,
      "Nepodařilo se spojit s AI asistentem. Zkus to prosím později.",
    );
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");

    console.error(
      `[AI_CLIENT] Provider returned ${response.status}`,
      errorText.slice(0, 500),
    );

    throw new ApiError(
      502,
      "Budger momentálně nemůže odpovědět. Zkus to prosím znovu později.",
    );
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const choice = data.choices?.[0];
  const content = choice?.message?.content?.trim();

  if (!content) {
    // `length` u prázdné odpovědi znamená vyčerpaný limit tokenů.
    const hitTokenLimit = choice?.finish_reason === "length";

    console.error(
      hitTokenLimit
        ? `[AI_CLIENT] Empty response, token limit ${config.maxTokens} reached (raise AI_MAX_TOKENS)`
        : "[AI_CLIENT] Empty response",
      JSON.stringify(data).slice(0, 500),
    );

    throw new ApiError(
      502,
      hitTokenLimit
        ? "Asistent nestihl odpověď dopsat. Zkus otázku zkrátit nebo začít novou konverzaci."
        : "Asistent vrátil prázdnou odpověď. Zkus to prosím znovu.",
    );
  }

  return content;
}
