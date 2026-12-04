// Bundles client/ into public/app.js. The zip ships the built file, so only
// people changing the client need to run this (npm install && npm run build).
import { build } from "esbuild";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

await build({
  entryPoints: [path.join(root, "client/main.ts")],
  outfile: path.join(root, "public/app.js"),
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: true,
  sourcemap: false,
  legalComments: "none",
  logLevel: "info",
});
