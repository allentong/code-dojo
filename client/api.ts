export type LangId = "typescript" | "python" | "rust" | "go" | "haskell" | "java";

export const LANGS: readonly LangId[] = ["typescript", "python", "rust", "go", "haskell", "java"];

export const LANG_LABEL: Record<LangId, string> = {
  typescript: "TypeScript",
  python: "Python",
  rust: "Rust",
  go: "Go",
  haskell: "Haskell",
  java: "Java",
};

/** File name the code is compiled as, shown above the editor and used to find error lines. */
export const SOLUTION_FILE: Record<LangId, string> = {
  typescript: "solution.ts",
  python: "solution.py",
  rust: "solution.rs",
  go: "solution.go",
  haskell: "Solution.hs",
  java: "Solution.java",
};

export const TESTS_FILE: Record<LangId, string> = {
  typescript: "tests.ts",
  python: "tests.py",
  rust: "main.rs",
  go: "main.go",
  haskell: "Main.hs",
  java: "Main.java",
};

export interface Toolchain {
  id: LangId;
  label: string;
  available: boolean;
  version: string | null;
  install: string;
}

export interface ExerciseMeta {
  id: string;
  title: string;
  track: "core" | "patterns" | "build" | "idioms";
  difficulty: 1 | 2 | 3;
  minutes: number;
  skills: string[];
  summary: string;
  hints: string[];
  /** Debugging exercise: the starter is buggy code to fix. */
  starterMayPass?: boolean;
  languages: LangId[];
}

export interface LangFiles {
  starter: string;
  tests: string;
  hints: string[];
}

export interface ExerciseDetail extends ExerciseMeta {
  prompt: string;
  files: Partial<Record<LangId, LangFiles>>;
}

export interface TestResult {
  name: string;
  status: "pass" | "fail";
  message?: string;
  output?: string;
}

export type RunStatus = "passed" | "failed" | "compile-error" | "crashed" | "timeout" | "unavailable";

export interface RunResult {
  status: RunStatus;
  compile: { ok: boolean; output: string; ms: number } | null;
  tests: TestResult[];
  planned: number;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: string | null;
  runMs: number;
  note?: string;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

export const api = {
  toolchains: (refresh = false) => getJson<Toolchain[]>(`/api/toolchains${refresh ? "?refresh=1" : ""}`),
  exercises: () => getJson<ExerciseMeta[]>("/api/exercises"),
  exercise: (id: string) => getJson<ExerciseDetail>(`/api/exercises/${encodeURIComponent(id)}`),
  solution: (id: string, lang: LangId) =>
    getJson<{ code: string }>(`/api/exercises/${encodeURIComponent(id)}/solution/${lang}`).then((r) => r.code),
  async run(exercise: string, lang: LangId, code: string): Promise<RunResult> {
    const res = await fetch("/api/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ exercise, lang, code }),
    });
    if (!res.ok) throw new Error(`run failed: ${res.status} ${await res.text()}`);
    return (await res.json()) as RunResult;
  },
};
