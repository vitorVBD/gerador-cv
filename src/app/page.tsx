"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, Undo2 } from "lucide-react";
import { AnalysisPanel } from "@/components/AnalysisPanel";
import { ResumePreview } from "@/components/ResumePreview";
import { SetupForm } from "@/components/SetupForm";
import { TailoredResponseSchema, type TailoredResponse } from "@/lib/schemas";
import {
  clearBaseResume,
  getBaseResumeSnapshot,
  getProfileSnapshot,
  getServerBaseResumeSnapshot,
  getServerProfileSnapshot,
  saveBaseResume,
  saveProfile,
  subscribeBaseResume,
  subscribeProfile,
} from "@/lib/storage";

type Step = "setup" | "review";

async function postTailored(url: string, body: unknown): Promise<TailoredResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Não foi possível contatar o servidor.");
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Não foi possível concluir a solicitação.";
    throw new Error(message);
  }

  const parsed = TailoredResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error("A resposta do servidor veio em um formato inesperado.");
  }

  return parsed.data;
}

export default function HomePage() {
  const profile = useSyncExternalStore(
    subscribeProfile,
    getProfileSnapshot,
    getServerProfileSnapshot,
  );
  const baseResume = useSyncExternalStore(
    subscribeBaseResume,
    getBaseResumeSnapshot,
    getServerBaseResumeSnapshot,
  );
  const [step, setStep] = useState<Step>("setup");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<TailoredResponse | null>(null);
  const [history, setHistory] = useState<TailoredResponse[]>([]);
  const [userAddition, setUserAddition] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    setError(null);
    if (!baseResume?.text.trim()) {
      setError("Envie o PDF do currículo base antes de analisar.");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Cole a descrição da vaga.");
      return;
    }

    setSubmitting(true);
    try {
      const next = await postTailored("/api/tailor", {
        baseResumeText: baseResume.text,
        jobDescription,
      });
      setResult(next);
      setHistory([]);
      setUserAddition("");
      setStep("review");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao adaptar o currículo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function refine() {
    if (!result || !baseResume?.text.trim() || !userAddition.trim()) return;

    setError(null);
    setUpdating(true);
    try {
      const next = await postTailored("/api/refine", {
        baseResumeText: baseResume.text,
        jobDescription,
        currentResume: result.resume,
        userAddition,
      });
      setHistory((current) => [...current, result]);
      setResult(next);
      setUserAddition("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao atualizar o currículo.");
    } finally {
      setUpdating(false);
    }
  }

  function undo() {
    const previous = history[history.length - 1];
    if (!previous || updating) return;
    setResult(previous);
    setHistory((current) => current.slice(0, -1));
    setError(null);
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-teal-900 uppercase">ATS Resume Tailor</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl">
            {step === "review" && result ? result.resume.headline : "Adapte o currículo à vaga"}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-stone-600">
            A IA reorganiza somente o que já existe no currículo base. Nada é inventado.
          </p>
        </div>
        {step === "review" ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50"
              onClick={() => {
                setError(null);
                setStep("setup");
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              Nova vaga / Editar base
            </button>
            {history.length > 0 ? (
              <button
                type="button"
                disabled={updating}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
                onClick={undo}
              >
                <Undo2 className="h-4 w-4" />
                Desfazer última atualização
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      {step === "setup" || !result ? (
        <SetupForm
          profile={profile}
          onProfileChange={saveProfile}
          baseResume={baseResume}
          onBaseResumeChange={(resume) => {
            if (resume) saveBaseResume(resume);
            else clearBaseResume();
          }}
          jobDescription={jobDescription}
          onJobDescriptionChange={setJobDescription}
          onSubmit={() => void analyze()}
          submitting={submitting}
          error={error}
          canReturnToReview={result !== null}
          onReturnToReview={() => {
            setError(null);
            setStep("review");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ResumePreview profile={profile} resume={result.resume} />
          </div>
          <div className="lg:col-span-5">
            <AnalysisPanel
              profile={profile}
              resume={result.resume}
              analysis={result.analysis}
              userAddition={userAddition}
              onUserAdditionChange={setUserAddition}
              onUpdate={() => void refine()}
              updating={updating}
              error={error}
            />
          </div>
        </div>
      )}
    </main>
  );
}
