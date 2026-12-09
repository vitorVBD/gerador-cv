import { buildRefineUserPrompt } from "@/lib/prompts";
import { createStructuredResume, openAIErrorResponse } from "@/lib/openai";
import { RefineRequestSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const parsed = RefineRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Informe o complemento, o currículo atual, a base e a vaga." },
      { status: 400 },
    );
  }

  try {
    const result = await createStructuredResume(
      buildRefineUserPrompt(parsed.data),
      "refined_resume",
    );

    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return openAIErrorResponse(error);
  }
}
