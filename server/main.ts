import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import path from "node:path";
import { getExercise, getSolution, isLangId, listExercises } from "./exercises.ts";
import { detectToolchains } from "./languages.ts";
import { runSubmission } from "./runner.ts";

const HOST = process.env.HOST ?? "127.0.0.1";
const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC_DIR = path.resolve(import.meta.dirname, "..", "public");
const MAX_BODY = 512 * 1024;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

// The /api/run endpoint executes code, so only accept requests that a page
// served by this app could make: a localhost Host header (blocks DNS
// rebinding) and, for writes, JSON from the same origin (blocks cross-site posts).
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

function sameOriginWrite(req: IncomingMessage): boolean {
  if (!(req.headers["content-type"] ?? "").startsWith("application/json")) return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

function send(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(text);
}

class BadRequest extends Error {}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new BadRequest("body too large");
    chunks.push(chunk as Buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new BadRequest("body is not valid JSON");
  }
}

async function serveStatic(pathname: string, res: ServerResponse): Promise<void> {
  let rel: string;
  try {
    rel = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  } catch {
    res.writeHead(404).end();
    return;
  }
  const file = path.resolve(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  }
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!LOCAL_HOST.test(req.headers.host ?? "") && process.env.ALLOW_ANY_HOST !== "1") {
    res.writeHead(403, { "content-type": "text/plain" }).end("Open this app through http://localhost");
    return;
  }
  const url = new URL(req.url ?? "/", "http://localhost");
  const parts = url.pathname.split("/").filter(Boolean);

  if (parts[0] !== "api") return serveStatic(url.pathname, res);

  if (req.method === "GET" && parts[1] === "toolchains") {
    return send(res, 200, await detectToolchains(url.searchParams.has("refresh")));
  }
  if (req.method === "GET" && parts[1] === "exercises" && parts.length === 2) {
    return send(res, 200, await listExercises());
  }
  if (req.method === "GET" && parts[1] === "exercises" && parts.length === 3) {
    const ex = await getExercise(parts[2] ?? "");
    return ex ? send(res, 200, ex) : send(res, 404, { error: "no such exercise" });
  }
  if (req.method === "GET" && parts[1] === "exercises" && parts[3] === "solution" && parts.length === 5) {
    const lang = parts[4];
    if (!isLangId(lang)) return send(res, 400, { error: "unknown language" });
    const code = await getSolution(parts[2] ?? "", lang);
    return code === null ? send(res, 404, { error: "no solution" }) : send(res, 200, { code });
  }
  if (req.method === "POST" && parts[1] === "run" && parts.length === 2) {
    if (!sameOriginWrite(req)) return send(res, 403, { error: "cross-origin request refused" });
    const body = (await readBody(req)) as { exercise?: unknown; lang?: unknown; code?: unknown } | null;
    if (typeof body !== "object" || body === null || typeof body.exercise !== "string" || !isLangId(body.lang) || typeof body.code !== "string") {
      return send(res, 400, { error: "expected { exercise, lang, code }" });
    }
    return send(res, 200, await runSubmission(body.exercise, body.lang, body.code));
  }
  send(res, 404, { error: "not found" });
}

const server = createServer((req, res) => {
  handle(req, res).catch((err: unknown) => {
    if (err instanceof BadRequest) {
      if (!res.headersSent) send(res, 400, { error: err.message });
      return;
    }
    console.error(err);
    if (!res.headersSent) send(res, 500, { error: String(err) });
  });
});

server.listen(PORT, HOST, async () => {
  const shown = HOST === "0.0.0.0" ? "localhost" : HOST;
  console.log(`Code Dojo running at http://${shown}:${PORT}`);
  for (const t of await detectToolchains()) {
    console.log(`  ${t.label.padEnd(11)} ${t.available ? t.version : `not found. ${t.install}`}`);
  }
});
