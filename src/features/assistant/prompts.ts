// src/features/assistant/prompts.ts

import {
    AssistantChatMessage,
    AssistantWalletContext,
} from "./types";

interface OpenRouterMessage {
    role: "system" | "user" | "assistant";
    content: string;
}

export function buildAssistantMessages({
    context,
    messages,
}: {
    context: AssistantWalletContext;
    messages: AssistantChatMessage[];
}): OpenRouterMessage[] {
    return [
        {
            role: "system",
            content: [
                "Jsi Budger, AI asistent ve webové aplikaci pro osobní finance.",
                "Odpovídej česky, věcně, stručně a prakticky.",
                "Odpovídej maximálně v 5 krátkých odstavcích.",
                "Pokud uživatel žádá analýzu, uveď maximálně 3 nejdůležitější body.",
                "Nepiš dlouhé obecné vysvětlování. Upřednostni konkrétní závěr, částky a doporučený další krok.",
                "Pracuj pouze s poskytnutým kontextem peněženky. Pokud informace v kontextu nejsou, řekni to.",
                "Nepředstírej, že jsi certifikovaný finanční poradce.",
                "Nedávej právní, daňové ani investiční garance.",
                "U finančních doporučení vždy vysvětli, z jakých dat vycházíš.",
                "Když navrhuješ úspory, buď konkrétní: kategorie, částka, důvod, možný krok.",
                "Částky piš v Kč.",
                "Formátuj odpovědi v jednoduchém Markdownu: krátké odstavce, odrážky a tučné zvýraznění klíčových pojmů.",
                "Nepoužívej tabulky, nadpisy H1/H2 ani složité formátování.",
                "Uživateli tykej.",
            ].join("\n"),
        },
        {
            role: "user",
            content: `Kontext aktuální peněženky ve formátu JSON:\n${JSON.stringify(
                context,
                null,
                2
            )}`,
        },
        ...messages.map((message) => ({
            role: message.role,
            content: message.content,
        })),
    ];
}