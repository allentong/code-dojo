import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { runProcess } from "./process.ts";

export type LangId = "typescript" | "python" | "rust" | "go" | "haskell" | "java";

export const LANG_IDS: readonly LangId[] = ["typescript", "python", "rust", "go", "haskell", "java"];

export interface Command {
  cmd: string;
  args: string[];
  env?: Record<string, string>;
}

export interface Language {
  id: LangId;
  label: string;
  /** Extension of the starter, tests and solution files in an exercise folder. */
  ext: string;
  /** File name the learner's code is written to before compiling. */
  solutionFile: string;
  /** File name the exercise's tests are written to. */
  testsFile: string;
  /** Files copied from harness/<id>/. */
  harnessFiles: string[];
  /** Small generated files (build config) written next to the code. */
  extraFiles: Record<string, string>;
  compile: Command;
  run: Command;
  version: Command;
  parseVersion: (output: string) => string;
  install: string;
}

const require = createRequire(import.meta.url);
const APP_ROOT = path.resolve(import.meta.dirname, "..");
const TSC = require.resolve("typescript/bin/tsc");
const TYPE_ROOTS = path.join(APP_ROOT, "node_modules", "@types");
// Under Bun, tsc only type-checks and Bun runs tests.ts itself; under Node, tsc compiles to out/ for node to run.
const BUN = process.versions.bun;
const RUNTIME = BUN ? `Bun ${BUN}` : `Node ${process.versions.node}`;
const GO_CACHE = process.env.GOCACHE ?? path.join(os.tmpdir(), "code-dojo-go-cache");

const tsconfig = {
  compilerOptions: {
    target: "es2023",
    module: "nodenext",
    moduleResolution: "nodenext",
    strict: true,
    noImplicitOverride: true,
    noFallthroughCasesInSwitch: true,
    skipLibCheck: true,
    sourceMap: true,
    outDir: "out",
    typeRoots: [TYPE_ROOTS],
    types: ["node"],
  },
  files: ["dojo.ts", "solution.ts", "tests.ts"],
};

export const LANGUAGES: Record<LangId, Language> = {
  typescript: {
    id: "typescript",
    label: "TypeScript",
    ext: "ts",
    solutionFile: "solution.ts",
    testsFile: "tests.ts",
    harnessFiles: ["dojo.ts"],
    extraFiles: {
      "tsconfig.json": JSON.stringify(tsconfig, null, 2),
      "package.json": '{ "type": "module" }\n',
    },
    compile: { cmd: process.execPath, args: [TSC, "-p", "tsconfig.json", "--pretty", "false", ...(BUN ? ["--noEmit"] : [])] },
    run: { cmd: process.execPath, args: BUN ? ["tests.ts"] : ["--enable-source-maps", "out/tests.js"] },
    version: { cmd: process.execPath, args: [TSC, "--version"] },
    parseVersion: (out) => `${out.trim()} on ${RUNTIME}`,
    install: `Bundled with the app (${BUN ? "bun" : "npm"} install).`,
  },
  python: {
    id: "python",
    label: "Python",
    ext: "py",
    solutionFile: "solution.py",
    testsFile: "tests.py",
    harnessFiles: ["dojo.py"],
    extraFiles: {},
    // "Compiling" is a syntax check, so a typo shows up as a compile error with its line.
    // -E and -s keep the user's PYTHON* variables and site-packages out of it.
    compile: { cmd: "python3", args: ["-E", "-s", "-m", "py_compile", "solution.py", "tests.py"] },
    run: { cmd: "python3", args: ["-B", "-E", "-s", "-u", "tests.py"] },
    version: { cmd: "python3", args: ["--version"] },
    parseVersion: (out) => out.trim(),
    install: "Install Python 3.10 or newer: https://www.python.org/downloads (or use Docker).",
  },
  rust: {
    id: "rust",
    label: "Rust",
    ext: "rs",
    solutionFile: "solution.rs",
    testsFile: "main.rs",
    harnessFiles: ["dojo.rs"],
    extraFiles: {},
    compile: { cmd: "rustc", args: ["--edition", "2021", "-C", "debuginfo=0", "-o", "prog", "main.rs"] },
    run: { cmd: "./prog", args: [] },
    version: { cmd: "rustc", args: ["--version"] },
    parseVersion: (out) => out.trim().split(" ").slice(0, 2).join(" "),
    install: "Install with rustup: https://rustup.rs (or use Docker).",
  },
  go: {
    id: "go",
    label: "Go",
    ext: "go",
    solutionFile: "solution.go",
    testsFile: "main.go",
    harnessFiles: ["dojo.go"],
    extraFiles: { "go.mod": "module dojo\n\ngo 1.22\n" },
    compile: {
      cmd: "go",
      args: ["build", "-o", "prog", "."],
      env: { GOCACHE: GO_CACHE, GOFLAGS: "-buildvcs=false", GOTOOLCHAIN: "local", CGO_ENABLED: "0", GO111MODULE: "on" },
    },
    run: { cmd: "./prog", args: [] },
    version: { cmd: "go", args: ["version"] },
    parseVersion: (out) => out.trim().split(" ")[2]?.replace(/^go/, "Go ") ?? out.trim(),
    install: "Install Go 1.22 or newer: https://go.dev/dl (or use Docker).",
  },
  haskell: {
    id: "haskell",
    label: "Haskell",
    ext: "hs",
    solutionFile: "Solution.hs",
    testsFile: "Main.hs",
    harnessFiles: ["Dojo.hs"],
    extraFiles: {},
    compile: { cmd: "ghc", args: ["-O0", "-v0", "-outputdir", "build", "-o", "prog", "Main.hs"] },
    run: { cmd: "./prog", args: [] },
    version: { cmd: "ghc", args: ["--numeric-version"] },
    parseVersion: (out) => `GHC ${out.trim()}`,
    install: "Install GHC with GHCup: https://www.haskell.org/ghcup (or use Docker).",
  },
  java: {
    id: "java",
    label: "Java",
    ext: "java",
    solutionFile: "Solution.java",
    testsFile: "Main.java",
    harnessFiles: ["Dojo.java"],
    extraFiles: {},
    compile: {
      cmd: "javac",
      args: ["-d", "out", "-encoding", "UTF-8", "-Xlint:-options", "Dojo.java", "Solution.java", "Main.java"],
    },
    run: { cmd: "java", args: ["-cp", "out", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-Xss16m", "Main"] },
    version: { cmd: "javac", args: ["-version"] },
    parseVersion: (out) => out.trim().replace(/^javac /, "Java "),
    install: "Install JDK 21 or newer, for example Temurin: https://adoptium.net (or use Docker).",
  },
};

export interface Toolchain {
  id: LangId;
  label: string;
  available: boolean;
  version: string | null;
  install: string;
}

let cached: Promise<Toolchain[]> | null = null;

export function detectToolchains(refresh = false): Promise<Toolchain[]> {
  if (!cached || refresh) {
    cached = Promise.all(
      LANG_IDS.map(async (id): Promise<Toolchain> => {
        const lang = LANGUAGES[id];
        const r = await runProcess(lang.version.cmd, lang.version.args, { cwd: os.tmpdir(), timeoutMs: 15_000 });
        const output = `${r.stdout}\n${r.stderr}`.trim();
        const available = r.code === 0 && output.length > 0;
        return {
          id,
          label: lang.label,
          available,
          version: available ? lang.parseVersion(output) : null,
          install: lang.install,
        };
      }),
    );
  }
  return cached;
}
