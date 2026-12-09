"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import type { ProfileDraft, StoredBaseResume } from "@/lib/schemas";

const MAX_PDF_BYTES = 5 * 1024 * 1024;

const fieldClassName =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-teal-800 focus:ring-2 focus:ring-teal-800/20";

const profileFields: Array<{
  key: keyof ProfileDraft;
  label: string;
  placeholder: string;
  autoComplete: string;
  span?: boolean;
}> = [
  { key: "fullName", label: "Nome completo", placeholder: "Ana Souza", autoComplete: "name" },
  {
    key: "location",
    label: "Cidade/Estado",
    placeholder: "São Paulo, SP",
    autoComplete: "address-level2",
  },
  {
    key: "email",
    label: "E-mail",
    placeholder: "ana@email.com",
    autoComplete: "email",
  },
  { key: "phone", label: "Telefone", placeholder: "(11) 90000-0000", autoComplete: "tel" },
  {
    key: "linkedinUrl",
    label: "LinkedIn",
    placeholder: "https://linkedin.com/in/seu-perfil",
    autoComplete: "url",
    span: true,
  },
  {
    key: "githubUrl",
    label: "GitHub",
    placeholder: "https://github.com/seu-usuario",
    autoComplete: "url",
    span: true,
  },
  {
    key: "portfolioUrl",
    label: "Portfólio",
    placeholder: "https://seusite.com",
    autoComplete: "url",
    span: true,
  },
];

type SetupFormProps = {
  profile: ProfileDraft;
  onProfileChange: (profile: ProfileDraft) => void;
  baseResume: StoredBaseResume | null;
  onBaseResumeChange: (resume: StoredBaseResume | null) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
  errorHelpUrl?: string | null;
  canReturnToReview: boolean;
  onReturnToReview: () => void;
};

export function SetupForm({
  profile,
  onProfileChange,
  baseResume,
  onBaseResumeChange,
  jobDescription,
  onJobDescriptionChange,
  onSubmit,
  submitting,
  error,
  errorHelpUrl,
  canReturnToReview,
  onReturnToReview,
}: SetupFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function uploadFile(file: File) {
    setUploadError(null);

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setUploadError("Envie um arquivo PDF.");
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setUploadError("O PDF deve ter no máximo 5 MB.");
      return;
    }

    const formData = new FormData();
    formData.set("file", file);
    setUploading(true);

    try {
      const response = await fetch("/api/parse-pdf", { method: "POST", body: formData });
      const payload = (await response.json().catch(() => null)) as { text?: string; error?: string } | null;
      if (!response.ok || !payload?.text) {
        throw new Error(payload?.error || "Não foi possível extrair o texto do PDF.");
      }

      onBaseResumeChange({ fileName: file.name, text: payload.text });
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : "Falha ao enviar o PDF.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const busy = submitting || uploading;

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onSubmit();
      }}
    >
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-stone-900">Meu perfil fixo</h2>
          <p className="mt-1 text-sm text-stone-600">
            Salvo automaticamente neste navegador. Esses dados vão direto para o cabeçalho do PDF e não são enviados à IA.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {profileFields.map((field) => (
            <label key={field.key} className={field.span ? "block sm:col-span-2" : "block"}>
              <span className="mb-1.5 block text-sm font-medium text-stone-700">{field.label}</span>
              <input
                className={fieldClassName}
                value={profile[field.key]}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                onChange={(event) =>
                  onProfileChange({ ...profile, [field.key]: event.target.value })
                }
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-stone-900">Currículo base</h2>
          <p className="mt-1 text-sm text-stone-600">
            Fonte da verdade. A adaptação só pode usar o que estiver neste texto.
          </p>
        </div>

        <input
          ref={inputRef}
          id="base-resume-file"
          className="sr-only"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadFile(file);
          }}
        />

        {!baseResume ? (
          <label
            htmlFor="base-resume-file"
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files[0];
              if (file) void uploadFile(file);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition ${
              dragging ? "border-teal-800 bg-teal-50" : "border-stone-300 bg-stone-50 hover:bg-stone-100"
            }`}
          >
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-teal-800" />
            ) : (
              <Upload className="h-6 w-6 text-teal-800" />
            )}
            <span className="mt-3 text-sm font-medium text-stone-800">
              {uploading ? "Extraindo texto do PDF..." : "Enviar PDF do currículo"}
            </span>
            <span className="mt-1 text-xs text-stone-500">PDF com texto selecionável, até 5 MB.</span>
          </label>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-stone-50 px-3 py-2">
              <p className="flex min-w-0 items-center gap-2 text-sm text-stone-700">
                <FileText className="h-4 w-4 shrink-0 text-teal-800" />
                <span className="truncate">{baseResume.fileName}</span>
              </p>
              <div className="flex gap-2">
                <label
                  htmlFor="base-resume-file"
                  className="cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
                >
                  {uploading ? "Lendo..." : "Trocar PDF"}
                </label>
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
                  onClick={() => onBaseResumeChange(null)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover
                </button>
              </div>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-stone-700">
                Texto extraído
              </span>
              <textarea
                className={`${fieldClassName} min-h-56 resize-y font-mono text-[13px] leading-6`}
                value={baseResume.text}
                onChange={(event) =>
                  onBaseResumeChange({ ...baseResume, text: event.target.value })
                }
              />
            </label>
          </div>
        )}

        {uploadError ? (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {uploadError}
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <label className="block">
          <span className="text-lg font-semibold text-stone-900">Vaga alvo</span>
          <span className="mt-1 mb-4 block text-sm text-stone-600">
            Cole a descrição completa da vaga, incluindo requisitos e responsabilidades.
          </span>
          <textarea
            className={`${fieldClassName} min-h-56 resize-y leading-6`}
            value={jobDescription}
            placeholder="Cole aqui a descrição da vaga..."
            onChange={(event) => onJobDescriptionChange(event.target.value)}
          />
        </label>
      </section>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
          {errorHelpUrl ? (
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

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-900 px-5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-stone-400"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? "Analisando currículo..." : "Analisar e Adaptar Currículo"}
        </button>
        {canReturnToReview ? (
          <button
            type="button"
            className="h-12 cursor-pointer rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            onClick={onReturnToReview}
          >
            Voltar à revisão
          </button>
        ) : null}
      </div>
    </form>
  );
}
