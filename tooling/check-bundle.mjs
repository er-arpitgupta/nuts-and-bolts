/**
 * Post-build bundle guard. Run after `vite build`.
 *
 * Fails when:
 *  - two JS chunks import each other (a cycle between vendor chunks once caused a production-only
 *    white screen: "Cannot read properties of undefined (reading 'useLayoutEffect')");
 *  - a chunk that must stay lazy (other languages' dictionaries) is loaded on start-up;
 *  - the JavaScript downloaded on first load exceeds the gzip budget.
 *
 * Usage: node tooling/check-bundle.mjs [distDir]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const dist = process.argv[2] || "dist";
const assets = join(dist, "assets");
const INITIAL_JS_GZIP_BUDGET_KB = 190;
// Every language dictionary (English included) is its own lazily loaded "locale-xx" chunk.
const MUST_BE_LAZY = [/^locale-/];

const chunks = new Map();
for (const file of readdirSync(assets).filter((name) => name.endsWith(".js"))) {
  const code = readFileSync(join(assets, file), "utf8");
  // Static imports only (`import … from "./x.js"`), not dynamic `import()` or the preload map.
  const imports = [
    ...code.matchAll(/(?:^|[;}\s])import\s*(?:[\w${},*\s]+from\s*)?"\.\/([^"]+\.js)"/g),
  ].map((match) => match[1]);
  chunks.set(file, { imports, gzip: gzipSync(code).length });
}

const failures = [];

// 1. Cycles between chunks (depth-first search with colouring).
const state = new Map();
const stack = [];
function visit(file) {
  state.set(file, "visiting");
  stack.push(file);
  for (const dep of chunks.get(file)?.imports ?? []) {
    if (state.get(dep) === "visiting") {
      failures.push(
        `circular chunk import: ${[...stack.slice(stack.indexOf(dep)), dep].join(" -> ")}`
      );
    } else if (!state.has(dep)) visit(dep);
  }
  stack.pop();
  state.set(file, "done");
}
for (const file of chunks.keys()) if (!state.has(file)) visit(file);

// 2. What index.html loads up front: entry scripts, modulepreloads and their static imports.
const html = readFileSync(join(dist, "index.html"), "utf8");
const initial = new Set();
const queue = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((match) => match[1]);
while (queue.length) {
  const file = queue.shift();
  if (initial.has(file) || !chunks.has(file)) continue;
  initial.add(file);
  queue.push(...chunks.get(file).imports);
}
for (const file of initial) {
  if (MUST_BE_LAZY.some((pattern) => pattern.test(file)))
    failures.push(`${file} is loaded on every page but should be lazy`);
}

// 3. Size budget for the first load.
const initialKb = [...initial].reduce((total, file) => total + chunks.get(file).gzip, 0) / 1024;
console.log(
  `Initial JS (gzip): ${initialKb.toFixed(1)} kB / budget ${INITIAL_JS_GZIP_BUDGET_KB} kB`
);
console.log(
  `  ${[...initial].map((file) => `${file} ${(chunks.get(file).gzip / 1024).toFixed(1)} kB`).join(", ")}`
);
if (initialKb > INITIAL_JS_GZIP_BUDGET_KB)
  failures.push(
    `initial JS ${initialKb.toFixed(1)} kB gzip exceeds the ${INITIAL_JS_GZIP_BUDGET_KB} kB budget`
  );

if (failures.length) {
  console.error(`\nBundle check failed:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(`Bundle check passed: ${chunks.size} chunks, no cycles, lazy chunks stay lazy.`);
