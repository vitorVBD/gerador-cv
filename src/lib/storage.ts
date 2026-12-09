import {
  ProfileDraftSchema,
  StoredBaseResumeSchema,
  type ProfileDraft,
  type StoredBaseResume,
} from "@/lib/schemas";

const PROFILE_KEY = "ats-resume-tailor:profile";
const BASE_RESUME_KEY = "ats-resume-tailor:base-resume";

export const emptyProfile: ProfileDraft = {
  fullName: "",
  location: "",
  email: "",
  phone: "",
  linkedinUrl: "",
  githubUrl: "",
  portfolioUrl: "",
};

function readRaw(key: string): unknown {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: unknown): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage cheio ou bloqueado. O estado em memória segue válido nesta sessão.
  }
}

const profileListeners = new Set<() => void>();
const baseResumeListeners = new Set<() => void>();
let profileSnapshot: ProfileDraft = emptyProfile;
let profileReady = false;
let baseResumeSnapshot: StoredBaseResume | null = null;
let baseResumeReady = false;

function emit(listeners: Set<() => void>): void {
  listeners.forEach((listener) => listener());
}

export function loadProfile(): ProfileDraft {
  const parsed = ProfileDraftSchema.safeParse(readRaw(PROFILE_KEY));
  return parsed.success ? parsed.data : emptyProfile;
}

export function subscribeProfile(listener: () => void): () => void {
  profileListeners.add(listener);
  return () => profileListeners.delete(listener);
}

export function getProfileSnapshot(): ProfileDraft {
  if (!profileReady && typeof window !== "undefined") {
    profileSnapshot = loadProfile();
    profileReady = true;
  }
  return profileSnapshot;
}

export function getServerProfileSnapshot(): ProfileDraft {
  return emptyProfile;
}

export function saveProfile(profile: ProfileDraft): void {
  const parsed = ProfileDraftSchema.safeParse(profile);
  if (!parsed.success) return;
  profileSnapshot = parsed.data;
  profileReady = true;
  writeRaw(PROFILE_KEY, parsed.data);
  emit(profileListeners);
}

export function loadBaseResume(): StoredBaseResume | null {
  const parsed = StoredBaseResumeSchema.safeParse(readRaw(BASE_RESUME_KEY));
  if (!parsed.success || !parsed.data.text.trim()) return null;
  return parsed.data;
}

export function subscribeBaseResume(listener: () => void): () => void {
  baseResumeListeners.add(listener);
  return () => baseResumeListeners.delete(listener);
}

export function getBaseResumeSnapshot(): StoredBaseResume | null {
  if (!baseResumeReady && typeof window !== "undefined") {
    baseResumeSnapshot = loadBaseResume();
    baseResumeReady = true;
  }
  return baseResumeSnapshot;
}

export function getServerBaseResumeSnapshot(): StoredBaseResume | null {
  return null;
}

export function saveBaseResume(resume: StoredBaseResume): void {
  const parsed = StoredBaseResumeSchema.safeParse(resume);
  if (!parsed.success) return;
  baseResumeSnapshot = parsed.data;
  baseResumeReady = true;
  writeRaw(BASE_RESUME_KEY, parsed.data);
  emit(baseResumeListeners);
}

export function clearBaseResume(): void {
  baseResumeSnapshot = null;
  baseResumeReady = true;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(BASE_RESUME_KEY);
    } catch {
      // Ignore storage failures and keep the in-memory edit.
    }
  }
  emit(baseResumeListeners);
}

export function normalizeExternalUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^[a-z][a-z\d+\-.]*:/i.test(trimmed)) {
    return /^https?:\/\//i.test(trimmed) ? trimmed : null;
  }
  return `https://${trimmed}`;
}

export function buildResumeFileName(fullName: string, headline: string): string {
  const part = (value: string, fallback: string) => {
    const cleaned = value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 48);
    return cleaned || fallback;
  };

  return `Curriculo_${part(fullName, "Nome")}_${part(headline, "Cargo")}.pdf`;
}
