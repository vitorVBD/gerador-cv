import { buildTailorUserPrompt } from "@/lib/prompts";
import { createStructuredResume, openAIErrorResponse } from "@/lib/openai";
import { TailorRequestSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const parsed = TailorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Informe o currículo base e a descrição da vaga." },
      { status: 400 },
    );
  }

  try {
    const result = await createStructuredResume(
      buildTailorUserPrompt(parsed.data.baseResumeText, parsed.data.jobDescription),
      "tailored_resume",
    );

    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return openAIErrorResponse(error);
  }
}
