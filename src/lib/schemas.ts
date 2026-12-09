import { z } from "zod";

export const UserProfileSchema = z.object({
  fullName: z.string(),
  location: z.string(),
  email: z.string(),
  phone: z.string(),
  linkedinUrl: z.string().optional(),
  githubUrl: z.string().optional(),
  portfolioUrl: z.string().optional(),
});

export const ProfileDraftSchema = z.object({
  fullName: z.string(),
  location: z.string(),
  email: z.string(),
  phone: z.string(),
  linkedinUrl: z.string(),
  githubUrl: z.string(),
  portfolioUrl: z.string(),
});

const ExperienceSchema = z.object({
  role: z.string().describe("Cargo exatamente como sustentado pela fonte."),
  company: z.string().describe("Empresa exatamente como sustentada pela fonte."),
  period: z.string().describe("Período exatamente como sustentado pela fonte."),
  location: z.string().describe("Local da experiência. Vazio se a fonte não informar."),
  bullets: z
    .array(z.string())
    .describe("Resultados reescritos sem inventar métricas ausentes na fonte."),
});

const EducationSchema = z.object({
  degree: z.string().describe("Curso ou grau presente na fonte."),
  institution: z.string().describe("Instituição presente na fonte."),
  period: z.string().describe("Período presente na fonte. Vazio se não houver."),
});

export const ResumeDataSchema = z.object({
  headline: z
    .string()
    .describe("Título alinhado ao cargo da vaga, sem senioridade inventada."),
  summary: z
    .string()
    .describe("Resumo de 3 a 5 linhas, em primeira pessoa, só com fatos da fonte."),
  experiences: z.array(ExperienceSchema),
  hardSkills: z.array(z.string()),
  softSkills: z.array(z.string()),
  education: z.array(EducationSchema),
  certifications: z.array(z.string()),
});

export const AnalysisDataSchema = z.object({
  matchPercentage: z
    .number()
    .min(0)
    .max(100)
    .describe("Aderência real entre 0 e 100, sem inflar a nota."),
  matchJustification: z.string(),
  topKeywords: z
    .array(z.string())
    .describe("Até 10 palavras-chave da vaga presentes no currículo gerado."),
  missingKeywords: z
    .array(z.string())
    .describe("Termos relevantes da vaga ausentes por falta de evidência na fonte."),
  strengths: z.array(z.string()).describe("De 3 a 5 pontos fortes sustentados pela fonte."),
  gaps: z.array(z.string()).describe("Requisitos da vaga que continuam sem evidência."),
  suggestions: z
    .array(z.string())
    .describe("Cursos, certificações ou projetos recomendados, sem afirmar que já existem."),
});

export const TailoredResponseSchema = z.object({
  resume: ResumeDataSchema,
  analysis: AnalysisDataSchema,
});

export const TailorRequestSchema = z.object({
  baseResumeText: z.string().trim().min(1),
  jobDescription: z.string().trim().min(1),
});

export const RefineRequestSchema = TailorRequestSchema.extend({
  currentResume: ResumeDataSchema,
  userAddition: z.string().trim().min(1),
});

export const StoredBaseResumeSchema = z.object({
  fileName: z.string(),
  text: z.string(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;
export type ProfileDraft = z.infer<typeof ProfileDraftSchema>;
export type ResumeData = z.infer<typeof ResumeDataSchema>;
export type AnalysisData = z.infer<typeof AnalysisDataSchema>;
export type TailoredResponse = z.infer<typeof TailoredResponseSchema>;
export type StoredBaseResume = z.infer<typeof StoredBaseResumeSchema>;
