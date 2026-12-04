import { spawn } from "node:child_process";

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
}

/**
 * Runs a command in its own process group, kills the whole group on timeout,
 * and caps captured output. Never rejects: spawn errors come back as code -1.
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

    child.stdout.on("data", (chunk: Buffer) => {
      if (outBytes < maxBytes) out.push(chunk);
      else truncated = true;
      outBytes += chunk.length;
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
      resolve({
        code,
        signal,
        stdout: Buffer.concat(out).toString("utf8"),
        stderr: Buffer.concat(err).toString("utf8") + extraErr,
        timedOut,
        truncated,
        ms: Math.round(performance.now() - started),
      });
    };

    child.on("error", (e) => finish(-1, null, `could not start ${cmd}: ${e.message}`));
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
    if (this.active >= this.limit) {
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    }
    this.active++;
    try {
      return await task();
    } finally {
      this.active--;
      this.waiting.shift()?.();
    }
  }
}
