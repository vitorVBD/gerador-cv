import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { SYSTEM_PROMPT } from "@/lib/prompts";
import { TailoredResponseSchema, type TailoredResponse } from "@/lib/schemas";

export const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-6.2-sol";

let client: OpenAI | undefined;

export function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY não configurada. Crie um arquivo .env.local com a chave da OpenAI.",
    );
  }

  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  return client;
}

export async function createStructuredResume(
  userPrompt: string,
  schemaName: "tailored_resume" | "refined_resume",
): Promise<TailoredResponse> {
  const completion = await getOpenAIClient().chat.completions.parse({
    model: OPENAI_MODEL,
    temperature: 0.2,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    response_format: zodResponseFormat(TailoredResponseSchema, schemaName),
  });

  const message = completion.choices[0]?.message;
  if (!message?.parsed) {
    throw new Error(message?.refusal || "A OpenAI não retornou um currículo estruturado.");
  }

  return TailoredResponseSchema.parse(message.parsed);
}

export function openAIErrorResponse(error: unknown): Response {
  console.error(error instanceof Error ? error.message : "Falha ao consultar a OpenAI.");

  if (error instanceof Error && error.message.includes("OPENAI_API_KEY")) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(
    {
      error: "Não foi possível gerar o currículo com a OpenAI. Verifique a chave e tente novamente.",
    },
    { status: 502 },
  );
}
