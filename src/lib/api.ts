import type { Problem } from "@/lib/problems";
import type { SkillId } from "@/lib/skills";

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Attempt {
  id: string;
  skill: SkillId;
  level: number;
  passed: boolean;
  passed_count: number;
  total: number;
  seconds: number;
  created_at: string;
  problem_id?: string;
  disqualified?: number;
}

export interface CertificateEntry {
  skill: SkillId;
  level: number;
  label: string;
  issuedAt: string;
}

export type DoctorLang = "auto" | "en" | "hi";

export interface DoctorMessage {
  role: "user" | "doctor";
  text: string;
}

/** What Crazy Doctor may know about the page the learner is on. */
export interface DoctorContext {
  page: "home" | "test" | "solution";
  skill?: SkillId;
  skillName?: string;
  level?: number;
  levelLabel?: string;
  title?: string;
  statement?: string;
  requirements?: string[];
  examples?: { call: string; result: string }[];
  fileName?: string;
  code?: string;
  css?: string;
  lastResult?: string;
  solutionShown?: boolean;
}

async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init?.method ?? "GET",
      credentials: "same-origin",
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new Error("The server is not reachable. Check that the API server is running.");
  }
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Not JSON. Handled below.
  }
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : "Something went wrong. Try again.";
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  me: () => request<{ user: User | null }>("/api/auth/me"),
  signup: (name: string, email: string, password: string) =>
    request<{ user: User }>("/api/auth/signup", { method: "POST", body: { name, email, password } }),
  login: (email: string, password: string) =>
    request<{ user: User }>("/api/auth/login", { method: "POST", body: { email, password } }),
  googleConfig: () => request<{ clientId: string | null }>("/api/auth/google/config"),
  loginWithGoogle: (credential: string) =>
    request<{ user: User }>("/api/auth/google", { method: "POST", body: { credential } }),
  logout: () => request<{ ok: true }>("/api/auth/logout", { method: "POST", body: {} }),
  saveAttempt: (input: {
    skill: SkillId;
    level: number;
    passed: boolean;
    passedCount: number;
    total: number;
    seconds: number;
    code: string;
    css: string;
    problemId: string;
    solutionViewed: boolean;
  }) => request<{ attempt: Attempt }>("/api/attempts", { method: "POST", body: input }),
  attempts: () => request<{ attempts: Attempt[] }>("/api/attempts"),
  certificate: () => request<{ entries: CertificateEntry[] }>("/api/certificate"),

  // Crazy Doctor: hints, voice and new questions.
  chat: (input: { messages: DoctorMessage[]; lang: DoctorLang; context: DoctorContext }) =>
    request<{ reply: string; replyLang: string }>("/api/chat", { method: "POST", body: input }),
  tts: (text: string) =>
    request<{ audio: string; mime: string }>("/api/tts", { method: "POST", body: { text } }),
  stt: (audio: string, mime: string) =>
    request<{ text: string; limit: number; remaining: number }>("/api/stt", {
      method: "POST",
      body: { audio, mime },
    }),
  voiceUsage: () => request<{ limit: number; used: number; remaining: number }>("/api/voice/usage"),
  generateQuestion: (input: { skill: SkillId; level: number; avoid: string[] }) =>
    request<{ question: Problem }>("/api/questions/generate", { method: "POST", body: input }),

  // Solution views: viewing a solution ends the test on that question.
  markSolutionViewed: (input: { problemId: string; skill: SkillId; level: number }) =>
    request<{ ok: true; viewed: true }>("/api/solutions/view", { method: "POST", body: input }),
  isSolutionViewed: (problemId: string) =>
    request<{ viewed: boolean }>(`/api/solutions/view?problemId=${encodeURIComponent(problemId)}`),
};
