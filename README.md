# Code Dojo

A local practice site for writing code by hand again in TypeScript, Python, Rust, Go, Haskell and Java. You read a prompt, write the solution in a plain editor, and the server compiles it and runs real tests against it.

The editor has syntax highlighting, bracket matching, search and optional Vim keybindings. It has no autocomplete, no snippets and no AI.

## Start it

### With Docker (all six languages)

Needs Docker Desktop or any Docker engine.

```sh
docker compose up --build
```

Open http://localhost:3000. The first build downloads the Go, Rust, GHC, Python and JDK toolchains and takes a few minutes. The image is about 4 GB. Later starts take seconds.

Stop it with `Ctrl+C`, or `docker compose down` if you started it with `-d`.

### Without Docker

Needs Node.js 22.18 or newer, or Bun 1.4 or newer. Languages whose toolchain isn't installed show up struck through; the rest work.

```sh
npm install --omit=dev
npm start
```

Or with Bun:

```sh
bun install --production --frozen-lockfile
bun run start:bun
```

Under Bun, `tsc` only type-checks TypeScript submissions and Bun runs them directly. Under Node, `tsc` compiles them and Node runs the output. The tests are the same either way.

Open http://127.0.0.1:3000. The terminal lists which toolchains it found:

| Language | Needs on PATH | Install |
|---|---|---|
| TypeScript | nothing extra | comes with `npm install` or `bun install` |
| Python | `python3` 3.10+ | https://www.python.org/downloads |
| Rust | `rustc` | https://rustup.rs |
| Go | `go` 1.22+ | https://go.dev/dl |
| Haskell | `ghc` | https://www.haskell.org/ghcup |
| Java | `javac` and `java` 21+ | https://adoptium.net |

After installing a toolchain, open *How to practise* and press *Check again*.

## Using it

- **Core** (01 to 08): fundamentals in all six languages. Solve one in a language you know, then redo it in one you don't.
- **Patterns** (09 to 20): the common interview patterns in all six languages, each framed as a real task: two pointers, sliding window (a rate limiter), monotonic stack and deque, prefix sums, binary trees, a trie (autocomplete), heaps, grid BFS, Dijkstra, backtracking, 1D and 2D dynamic programming (a line diff).
- **Build** (21 to 25): multi-level practical tasks like the ones in many current interview loops: an in-memory database, a payments ledger with idempotent transfers, profiler samples to trace events, a chat history API with pagination, and a bug hunt in plausible generated code.
- **Idioms** (26 to 31): one language's signature feature each: TypeScript generics, Rust lifetimes, Go concurrency, Haskell parser combinators, Java streams, Python generators.
- `Ctrl+Enter` (`⌘↵` on a Mac) runs the tests. The *Vim* button in the editor bar turns on Vim keybindings, where `:w` also runs the tests. Click a `solution.x:12` location in compiler output to jump to that line.
- Hints unlock one at a time. The reference solution unlocks after your first run. Opening it before your code passes marks the exercise *solved with help*.
- Your code and progress live in the browser's local storage. *Progress → Export* saves them to a file.

The *How to practise* page in the app has the full routine and a four-week plan.

## Settings

Environment variables, all optional:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `HOST` | `127.0.0.1` (`0.0.0.0` in Docker) | Interface to bind |
| `MAX_PARALLEL` | `2` | Submissions compiled at the same time |
| `COMPILE_TIMEOUT_MS` | `90000` | Compile time limit |
| `RUN_TIMEOUT_MS` | `10000` | Test run time limit |

## Safety

The server compiles and runs whatever code is submitted, with your user's permissions (or the container's). It only accepts requests addressed to `localhost`, and Docker Compose publishes the port on `127.0.0.1` only. Don't expose it to a network.

## Checking the exercises

```sh
npm run selftest                        # every exercise in every installed language
npm run selftest -- --lang rust         # one language
npm run selftest -- --exercise 02-rle   # one exercise
docker compose run --rm dojo npm run selftest   # all six, inside the image
bun run selftest:bun                    # the same checks with Bun running the server code
```

For each pair the selftest checks that the reference solution passes every test, and that the starter compiles and passes none.

## Adding an exercise

```
exercises/32-my-exercise/
  exercise.json          title, track, difficulty, minutes, skills, summary, hints
  README.md              the prompt, in Markdown
  <language>/
    starter.<ext>        what the learner starts from: exact signatures, bodies that throw
    tests.<ext>          the tests
    solution.<ext>       the reference solution
    hints.json           language-specific hints (array of strings)
```

`<language>` is one of `typescript`, `python`, `rust`, `go`, `haskell`, `java`. A language appears for an exercise once its `tests` file exists. Copy an existing exercise for the test-file shape; the assertion helpers live in `harness/<language>/`. `track` is `core`, `patterns`, `build` or `idioms`. If a starter can't compile by design, list the language in `starterMayNotCompile`. For a debugging exercise whose starter is buggy code, set `"starterMayPass": true`.

## Changing the web client

The built client (`public/app.js`) ships in the repo. To change `client/`:

```sh
npm install
npm run build       # bundles client/ into public/app.js
npm run typecheck
npm test            # server tests (bun run test:bun runs them under Bun)
```

## Layout

```
server/      HTTP server, compile-and-run pipeline (TypeScript run directly by Node or Bun)
harness/     tiny test runner per language
exercises/   prompts, starters, tests, reference solutions
client/      web client source
public/      what the browser loads
scripts/     selftest and client build
```
