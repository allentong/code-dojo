import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { LANG_IDS, LANGUAGES, type LangId } from "./languages.ts";

export const EXERCISES_DIR = path.resolve(import.meta.dirname, "..", "exercises");

export interface ExerciseMeta {
  id: string;
  title: string;
  track: "core" | "patterns" | "build" | "idioms";
  difficulty: 1 | 2 | 3;
  minutes: number;
  skills: string[];
  summary: string;
  hints: string[];
  /** Languages whose starter is expected not to compile (type-level tests). */
  starterMayNotCompile?: LangId[];
  /** Debugging exercises: the starter is buggy code that passes some tests. */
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

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export function isLangId(value: unknown): value is LangId {
  return typeof value === "string" && (LANG_IDS as readonly string[]).includes(value);
}

function exerciseDir(id: string): string | null {
  if (!ID_PATTERN.test(id)) return null;
  const dir = path.join(EXERCISES_DIR, id);
  return existsSync(path.join(dir, "exercise.json")) ? dir : null;
}

function langFile(dir: string, lang: LangId, kind: "starter" | "tests" | "solution"): string {
  return path.join(dir, lang, `${kind}.${LANGUAGES[lang].ext}`);
}

async function readMeta(id: string, dir: string): Promise<ExerciseMeta> {
  const raw = JSON.parse(await readFile(path.join(dir, "exercise.json"), "utf8")) as Omit<ExerciseMeta, "id" | "languages">;
  const languages = LANG_IDS.filter((lang) => existsSync(langFile(dir, lang, "tests")));
  return { ...raw, hints: raw.hints ?? [], skills: raw.skills ?? [], id, languages };
}

export async function listExercises(): Promise<ExerciseMeta[]> {
  const entries = await readdir(EXERCISES_DIR, { withFileTypes: true });
  const ids = entries.filter((e) => e.isDirectory() && exerciseDir(e.name)).map((e) => e.name).sort();
  return Promise.all(ids.map((id) => readMeta(id, path.join(EXERCISES_DIR, id))));
}

export async function getExercise(id: string): Promise<ExerciseDetail | null> {
  const dir = exerciseDir(id);
  if (!dir) return null;
  const meta = await readMeta(id, dir);
  const prompt = await readFile(path.join(dir, "README.md"), "utf8");
  const files: Partial<Record<LangId, LangFiles>> = {};
  for (const lang of meta.languages) {
    const hintsPath = path.join(dir, lang, "hints.json");
    files[lang] = {
      starter: await readFile(langFile(dir, lang, "starter"), "utf8"),
      tests: await readFile(langFile(dir, lang, "tests"), "utf8"),
      hints: existsSync(hintsPath) ? (JSON.parse(await readFile(hintsPath, "utf8")) as string[]) : [],
    };
  }
  return { ...meta, prompt, files };
}

export async function getSolution(id: string, lang: LangId): Promise<string | null> {
  const dir = exerciseDir(id);
  if (!dir) return null;
  const file = langFile(dir, lang, "solution");
  return existsSync(file) ? readFile(file, "utf8") : null;
}

export async function getTests(id: string, lang: LangId): Promise<string | null> {
  const dir = exerciseDir(id);
  if (!dir) return null;
  const file = langFile(dir, lang, "tests");
  return existsSync(file) ? readFile(file, "utf8") : null;
}
