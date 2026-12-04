import { spawn } from "node:child_process";
import { StringDecoder } from "node:string_decoder";

export interface ProcessResult {
  code: number | null;
  signal: string | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  truncated: boolean;
  ms: number;
}

export interface ProcessOptions {
  cwd: string;
  timeoutMs: number;
  env?: Record<string, string>;
  maxBytes?: number;
  /** Past the stdout cap, still keep lines containing this marker (from the marker on). */
  keepMarker?: string;
}

/**
 * Runs a command in its own process group and kills the whole group when the
 * command exits or times out, so nothing it started keeps running. Caps captured
 * output. Never rejects: spawn errors come back as code -1.
 */
export function runProcess(cmd: string, args: string[], opts: ProcessOptions): Promise<ProcessResult> {
  const maxBytes = opts.maxBytes ?? 256 * 1024;
  const started = performance.now();
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd,
      env: { ...process.env, ...opts.env },
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    // Once stdout passes the cap, only marker lines are kept, so test results survive heavy debug output.
    let capped: string | null = null;
    const markerLines: string[] = [];
    let partial = "";
    const decoder = new StringDecoder("utf8");
    let outBytes = 0;
    let errBytes = 0;
    let truncated = false;
    let timedOut = false;
    let settled = false;

    const killGroup = () => {
      if (child.pid === undefined) return;
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        // Already gone.
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
    }, opts.timeoutMs);

    const keepMarkers = (text: string) => {
      const marker = opts.keepMarker;
      if (!marker) return;
      const lines = (partial + text).split("\n");
      partial = lines.pop() ?? "";
      for (const line of lines) {
        const at = line.indexOf(marker);
        if (at >= 0) markerLines.push(line.slice(at));
      }
      if (partial.length > maxBytes) partial = partial.slice(-maxBytes);
    };

    child.stdout.on("data", (chunk: Buffer) => {
      outBytes += chunk.length;
      if (capped === null && outBytes <= maxBytes) {
        out.push(chunk);
        return;
      }
      truncated = true;
      if (capped === null) {
        // Keep whole lines up to the cap; the unfinished last line goes to the marker scan.
        const text = Buffer.concat(out).toString("utf8") + decoder.write(chunk);
        const cut = text.lastIndexOf("\n", maxBytes) + 1;
        capped = text.slice(0, cut);
        keepMarkers(text.slice(cut));
      } else {
        keepMarkers(decoder.write(chunk));
      }
      if (outBytes > maxBytes * 4) killGroup();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      if (errBytes < maxBytes) err.push(chunk);
      else truncated = true;
      errBytes += chunk.length;
      if (errBytes > maxBytes * 4) killGroup();
    });

    const finish = (code: number | null, signal: string | null, extraErr = "") => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      killGroup();
      if (capped !== null) keepMarkers(`${decoder.end()}\n`);
      const stdout = capped === null ? Buffer.concat(out).toString("utf8") : capped + markerLines.map((l) => `${l}\n`).join("");
      resolve({
        code,
        signal,
        stdout,
        stderr: Buffer.concat(err).toString("utf8") + extraErr,
        timedOut,
        truncated,
        ms: Math.round(performance.now() - started),
      });
    };

    child.on("error", (e) => finish(-1, null, `could not start ${cmd}: ${e.message}`));
    // Kill leftovers as soon as the command exits: a background child holding the pipes open would otherwise delay "close".
    child.on("exit", killGroup);
    child.on("close", (code, signal) => finish(code, signal));
  });
}

/** Limits how many submissions compile and run at the same time. */
export class Semaphore {
  private active = 0;
  private readonly waiting: Array<() => void> = [];
  private readonly limit: number;

  constructor(limit: number) {
    this.limit = limit;
  }

  async use<T>(task: () => Promise<T>): Promise<T> {
    if (this.active < this.limit) this.active++;
    // A finishing task hands its slot straight to the next waiter, so `active` never dips and lets a newcomer in.
    else await new Promise<void>((resolve) => this.waiting.push(resolve));
    try {
      return await task();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }
}
