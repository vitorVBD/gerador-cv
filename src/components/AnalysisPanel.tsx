"use client";

import { useState } from "react";
import { AlertTriangle, Check, Lightbulb, Loader2 } from "lucide-react";
import type { AnalysisData, ProfileDraft, ResumeData } from "@/lib/schemas";
import { buildResumeFileName } from "@/lib/storage";

type AnalysisPanelProps = {
  profile: ProfileDraft;
  resume: ResumeData;
  analysis: AnalysisData;
  userAddition: string;
  onUserAdditionChange: (value: string) => void;
  onUpdate: () => void;
  updating: boolean;
  error: string | null;
  errorHelpUrl?: string | null;
};

function matchTone(value: number) {
  if (value >= 80) {
    return {
      bar: "bg-emerald-600",
      text: "text-emerald-700",
      chip: "bg-emerald-50 text-emerald-800",
    };
  }
  if (value >= 60) {
    return {
      bar: "bg-amber-500",
      text: "text-amber-700",
      chip: "bg-amber-50 text-amber-900",
    };
  }
  return {
    bar: "bg-red-600",
    text: "text-red-700",
    chip: "bg-red-50 text-red-800",
  };
}

const fieldClassName =
  "w-full resize-y rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm leading-6 text-stone-900 outline-none placeholder:text-stone-400 focus:border-teal-800 focus:ring-2 focus:ring-teal-800/20";

export function AnalysisPanel({
  profile,
  resume,
  analysis,
  userAddition,
  onUserAdditionChange,
  onUpdate,
  updating,
  error,
  errorHelpUrl,
}: AnalysisPanelProps) {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const percentage = Math.max(0, Math.min(100, analysis.matchPercentage));
  const tone = matchTone(percentage);
  const busy = updating || pdfLoading;
  const canUpdate = userAddition.trim().length > 0 && !busy;

  async function downloadPdf() {
    setPdfError(null);
    setPdfLoading(true);

    try {
      const [{ pdf }, { ResumePdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/ResumePdfDocument"),
      ]);
      const blob = await pdf(
        <ResumePdfDocument profile={profile} resume={resume} />,
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = buildResumeFileName(profile.fullName, resume.headline);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setPdfError("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]">
      <div className="space-y-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">Aderência</p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className={`text-4xl font-semibold tracking-tight ${tone.text}`}>
              {Math.round(percentage)}%
            </p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone.chip}`}>
              {percentage >= 80 ? "Forte" : percentage >= 60 ? "Parcial" : "Baixa"}
            </span>
          </div>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percentage)}
            aria-label="Aderência à vaga"
          >
            <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${percentage}%` }} />
          </div>
          <p className="mt-3 text-sm leading-6 text-stone-700">{analysis.matchJustification}</p>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-stone-900">Palavras-chave ATS</h2>
          <p className="mt-3 text-xs font-medium tracking-wide text-emerald-800 uppercase">Presentes</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {analysis.topKeywords.length === 0 ? (
              <span className="text-sm text-stone-500">Nenhuma palavra-chave confirmada.</span>
            ) : (
              analysis.topKeywords.map((keyword, index) => (
                <span
                  key={`${keyword}-${index}`}
                  className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900"
                >
                  {keyword}
                </span>
              ))
            )}
          </div>
          <p className="mt-4 text-xs font-medium tracking-wide text-amber-800 uppercase">Ausentes</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {analysis.missingKeywords.length === 0 ? (
              <span className="text-sm text-stone-500">Nenhum termo relevante ficou de fora.</span>
            ) : (
              analysis.missingKeywords.map((keyword, index) => (
                <span
                  key={`${keyword}-${index}`}
                  className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-950"
                >
                  {keyword}
                </span>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-stone-900">Pontos fortes</h2>
          <ul className="mt-3 space-y-2">
            {analysis.strengths.map((item, index) => (
              <li key={`${item}-${index}`} className="flex gap-2 text-sm leading-6 text-stone-700">
                <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-950">
            <AlertTriangle className="h-4 w-4" />
            Gaps identificados
          </h2>
          {analysis.gaps.length === 0 ? (
            <p className="mt-3 text-sm text-amber-950">Nenhum gap restante com base no material enviado.</p>
          ) : (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-950">
              {analysis.gaps.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Lightbulb className="h-4 w-4 text-teal-800" />
            Sugestões adicionais
          </h2>
          {analysis.suggestions.length === 0 ? (
            <p className="mt-3 text-sm text-stone-500">Nenhuma sugestão extra nesta rodada.</p>
          ) : (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-stone-700">
              {analysis.suggestions.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <form
        className="shrink-0 rounded-2xl border border-stone-200 bg-[#f7f4ee] p-4 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          if (canUpdate) onUpdate();
        }}
      >
        <label className="block">
          <span className="text-sm font-semibold text-stone-900">Complementar informações reais</span>
          <textarea
            className={`${fieldClassName} mt-2 min-h-24`}
            value={userAddition}
            disabled={busy}
            placeholder="A análise apontou algum gap ou palavra-chave que você já domina? Ex.: Tenho experiência com Docker e CI/CD na empresa X..."
            onChange={(event) => onUserAdditionChange(event.target.value)}
          />
        </label>
        {error || pdfError ? (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {error || pdfError}
            {error && errorHelpUrl ? (
              <>
                {" "}
                <a
                  href={errorHelpUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="cursor-pointer font-medium underline underline-offset-2"
                >
                  Abrir a cobrança da OpenAI
                </a>
              </>
            ) : null}
          </p>
        ) : null}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="submit"
            disabled={!canUpdate}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-900 px-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {updating ? "Atualizando" : "Atualizar"}
          </button>
          <button
            type="button"
            disabled={busy}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
            onClick={() => void downloadPdf()}
          >
            {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {pdfLoading ? "Gerando" : "Gerar PDF"}
          </button>
        </div>
      </form>
    </div>
  );
}
