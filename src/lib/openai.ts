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

function rejectsCustomTemperature(error: unknown): boolean {
  if (!(error instanceof Error) || !("status" in error)) return false;
  const status = (error as { status?: unknown }).status;
  return status === 400 && error.message.toLowerCase().includes("temperature");
}

async function requestStructuredResume(
  userPrompt: string,
  schemaName: "tailored_resume" | "refined_resume",
  temperature?: number,
) {
  return getOpenAIClient().chat.completions.parse({
    model: OPENAI_MODEL,
    ...(temperature === undefined ? {} : { temperature }),
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    response_format: zodResponseFormat(TailoredResponseSchema, schemaName),
  });
}

export async function createStructuredResume(
  userPrompt: string,
  schemaName: "tailored_resume" | "refined_resume",
): Promise<TailoredResponse> {
  let completion;
  try {
    completion = await requestStructuredResume(userPrompt, schemaName, 0.2);
  } catch (error) {
    if (!rejectsCustomTemperature(error)) throw error;
    completion = await requestStructuredResume(userPrompt, schemaName);
  }

  const message = completion.choices[0]?.message;
  if (!message?.parsed) {
    throw new Error(message?.refusal || "A OpenAI não retornou um currículo estruturado.");
  }

  return TailoredResponseSchema.parse(message.parsed);
}

const BILLING_HELP_URL = "https://platform.openai.com/settings/organization/billing";

type OpenAIFailure = {
  status?: number;
  code: string;
  type: string;
  message: string;
};

function readFailure(error: Error): OpenAIFailure | null {
  if (!("status" in error)) return null;
  const record = error as Error & { status?: unknown; code?: unknown; type?: unknown };
  return {
    message: record.message,
    status: typeof record.status === "number" ? record.status : undefined,
    code: typeof record.code === "string" ? record.code : "",
    type: typeof record.type === "string" ? record.type : "",
  };
}

function isOutOfCredits(failure: OpenAIFailure): boolean {
  const markers = `${failure.code} ${failure.type} ${failure.message}`.toLowerCase();
  return (
    failure.status === 402 ||
    markers.includes("insufficient_quota") ||
    markers.includes("billing_hard_limit") ||
    markers.includes("billing_not_active") ||
    markers.includes("exceeded your current quota") ||
    markers.includes("check your plan and billing")
  );
}

function errorJson(message: string, status: number, helpUrl?: string): Response {
  return Response.json(helpUrl ? { error: message, helpUrl } : { error: message }, { status });
}

export function openAIErrorResponse(error: unknown): Response {
  console.error(error instanceof Error ? error.message : "Falha ao consultar a OpenAI.");

  if (!(error instanceof Error)) {
    return errorJson("Não foi possível gerar o currículo agora. Tente novamente.", 502);
  }

  if (error.message.includes("OPENAI_API_KEY")) {
    return errorJson(error.message, 500);
  }

  const failure = readFailure(error);
  if (!failure) {
    return errorJson("Não foi possível gerar o currículo agora. Tente novamente.", 502);
  }

  if (failure.status === undefined) {
    return errorJson(
      "Não foi possível conectar à OpenAI. Verifique sua internet e tente novamente.",
      503,
    );
  }

  if (isOutOfCredits(failure)) {
    return errorJson(
      "Os créditos da OpenAI acabaram ou a cota desta chave foi atingida. Adicione saldo na conta da OpenAI e tente novamente.",
      402,
      BILLING_HELP_URL,
    );
  }

  if (failure.status === 429) {
    return errorJson(
      "A OpenAI recebeu pedidos demais neste momento. Espere um pouco e tente novamente.",
      429,
    );
  }

  if (failure.status === 401) {
    return errorJson(
      "A chave da OpenAI foi recusada. Confira OPENAI_API_KEY no arquivo .env.local e reinicie o servidor.",
      401,
    );
  }

  if (failure.status === 403) {
    return errorJson("Esta chave não tem permissão para usar o modelo configurado.", 403);
  }

  if (failure.status === 404) {
    return errorJson("O modelo configurado em OPENAI_MODEL não foi encontrado para esta chave.", 404);
  }

  if (failure.status === 400) {
    return errorJson(
      "A OpenAI recusou este pedido. Confira o modelo em OPENAI_MODEL e reinicie o servidor.",
      400,
    );
  }

  if (failure.status >= 500) {
    return errorJson("A OpenAI está indisponível agora. Tente novamente em instantes.", 502);
  }

  return errorJson("Não foi possível gerar o currículo agora. Tente novamente.", 502);
}
