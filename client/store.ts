// Progress lives in localStorage, so it survives restarts of the server or container.
import { LANGS, type LangId } from "./api.ts";

export interface Attempt {
  /** Latest editor contents; undefined until the learner types something. */
  code?: string;
  runs: number;
  /** Time spent with the page visible and recent activity, in ms. */
  activeMs: number;
  hintsShown: number;
  /** Reference solution was opened. */
  peeked: boolean;
  /** Reference solution was opened before the first passing run. */
  assisted: boolean;
  firstRunAt?: number;
  solvedAt?: number;
  /** Active time at the moment of the first passing run. */
  solvedInMs?: number;
  /** Runs it took to pass. */
  solvedInRuns?: number;
  lastPassed?: number;
  lastTotal?: number;
}

export type Status = "new" | "started" | "solved" | "assisted";

interface Saved {
  version: 1;
  attempts: Record<string, Attempt>;
  lastLang?: LangId;
  vim?: boolean;
}

const KEY = "code-dojo:v1";

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Saved;
      if (parsed.version === 1 && parsed.attempts) return parsed;
    }
  } catch {
    // Corrupt storage: start fresh rather than break the app.
  }
  return { version: 1, attempts: {} };
}

let state = load();
let saveTimer: number | undefined;

function persist(): void {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => localStorage.setItem(KEY, JSON.stringify(state)), 250);
}

export function flush(): void {
  window.clearTimeout(saveTimer);
  localStorage.setItem(KEY, JSON.stringify(state));
}

const key = (exercise: string, lang: LangId) => `${exercise}/${lang}`;

export function attempt(exercise: string, lang: LangId): Attempt {
  return (state.attempts[key(exercise, lang)] ??= {
    runs: 0,
    activeMs: 0,
    hintsShown: 0,
    peeked: false,
    assisted: false,
  });
}

export function peekAttempt(exercise: string, lang: LangId): Attempt | undefined {
  return state.attempts[key(exercise, lang)];
}

export function update(exercise: string, lang: LangId, change: (a: Attempt) => void): Attempt {
  const a = attempt(exercise, lang);
  change(a);
  persist();
  return a;
}

export function status(exercise: string, lang: LangId): Status {
  const a = peekAttempt(exercise, lang);
  if (!a) return "new";
  if (a.solvedAt) return a.assisted ? "assisted" : "solved";
  if (a.runs > 0 || a.code !== undefined) return "started";
  return "new";
}

export function lastLang(): LangId | undefined {
  return state.lastLang;
}

export function setLastLang(lang: LangId): void {
  state.lastLang = lang;
  persist();
}

export function vimMode(): boolean {
  return state.vim === true;
}

export function setVimMode(on: boolean): void {
  state.vim = on;
  flush();
}

export function allAttempts(): Record<string, Attempt> {
  return state.attempts;
}

export function exportJson(): string {
  return JSON.stringify(state, null, 2);
}

export function importJson(text: string): void {
  const parsed = JSON.parse(text) as Saved;
  const attempts: unknown = parsed?.attempts;
  if (parsed?.version !== 1 || typeof attempts !== "object" || attempts === null || Array.isArray(attempts)) {
    throw new Error("Not a Code Dojo progress file.");
  }
  if (parsed.lastLang && !LANGS.includes(parsed.lastLang)) delete parsed.lastLang;
  state = parsed;
  flush();
}

export function resetAll(): void {
  // Progress goes; the editor preference stays.
  state = { version: 1, attempts: {}, vim: state.vim };
  flush();
}

// Another tab saved: take its state, so this tab doesn't later write back stale
// progress or settings over it.
export function onOtherTabChange(handler: () => void): void {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    window.clearTimeout(saveTimer);
    state = load();
    handler();
  });
}
