#!/usr/bin/env nub

import { join } from "node:path";
import { build } from "esbuild";

// `import "zod"` evaluates every locale, and in Node most of that cost is opening 63 files
const index = join(import.meta.dirname, "../packages/zod/v4/locales/index.js");
await build({
  entryPoints: [index],
  outfile: index,
  allowOverwrite: true,
  bundle: true,
  format: "esm",
  charset: "utf8",
  // classic already loads `en` for its default error map
  external: ["../core/*", "./en.js"],
});
