import { ApiError } from "@/lib/api-route";

import type { AssistantModelMessage } from "./types";

/*
 * Klient jazykového modelu.
 *
 * Používá rozhraní OpenAI Chat Completions (POST {AI_BASE_URL}/chat/completions),
 * které nabízí většina poskytovatelů i lokálních řešení: OpenRouter, OpenAI,
 * Ollama, vLLM, LM Studio, e-INFRA CZ a další. Poskytovatel a model se proto
 * mění jen v .env (AI_BASE_URL, AI_API_KEY, AI_MODEL), bez úprav kódu.
 */

const DEFAULT_TIMEOUT_SECONDS = 60;

/*
 * Nejvyšší počet tokenů odpovědi. U „přemýšlejících“ modelů (např.
 * DeepSeek) se do limitu počítá i jejich skryté uvažování: s dřívějším
 * limitem 1 600 ho model u delší konverzace vyčerpal na uvažování
 * a vrátil prázdný text (finish_reason „length“). Platí se jen za
 * skutečně vygenerované tokeny, vyšší limit sám nic nestojí.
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

/**
 * Načte nastavení z prostředí. Bez adresy nebo modelu je asistent vypnutý.
 * Klíč je volitelný, protože lokální modely (např. Ollama) žádný nepotřebují.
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
    // Koncové lomítko by vedlo na adresu „…/v1//chat/completions“.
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
 * Jestli je asistent zapnutý (v .env je adresa i model). Stránka asistenta
 * podle toho rovnou ukáže informaci a vypne pole pro zprávu; do prohlížeče
 * jde jen ano/ne, adresa ani klíč ne.
 */
export function isAssistantConfigured(): boolean {
  return getAiConfig() !== null;
}

/**
 * Pošle konverzaci modelu a vrátí text odpovědi.
 *
 * Chyby převádí na ApiError se srozumitelnou zprávou pro uživatele.
 * Technické podrobnosti (odpověď poskytovatele) jen loguje na serveru,
 * aby se k uživateli nedostaly interní informace.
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

      // Bez limitu by požadavek při výpadku poskytovatele visel donekonečna.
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
    // Model narazil na limit tokenů dřív, než začal psát odpověď.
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
