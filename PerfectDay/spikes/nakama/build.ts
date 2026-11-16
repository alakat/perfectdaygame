// T2.0 (ESP-005): empaqueta rules-core + ai + match handler en build/index.js para el runtime JS (goja) de Nakama.
// Uso: tsx build.ts [glue|naive] [target] [slim]   (por defecto: glue es2020; slim = sin Zod)
import { mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { loadCatalog, loadTiledMap } from "@perfectday/content";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = resolve(HERE, "../../packages/content/data");
const mode = process.argv[2] ?? "glue";
const target = process.argv[3] ?? "es2020";
const slim = process.argv[4] === "slim";
mkdirSync(join(HERE, "build"), { recursive: true });

// 1. Catálogo resuelto y mapa en JSON (la validación Zod se hace en Node, en tiempo de build).
const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) throw new Error("catálogo inválido");
const map = loadTiledMap(
  JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
  loaded.catalog,
);
writeFileSync(join(HERE, "build/data.json"), JSON.stringify({ catalog: loaded.catalog, map }));

// 2. Bundle IIFE (goja no admite módulos ES).
const t0 = performance.now();
const NAMES = [
  "matchInit",
  "matchJoinAttempt",
  "matchJoin",
  "matchLeave",
  "matchLoop",
  "matchTerminate",
  "matchSignal",
];
const naiveEntry = `
import { handlers, rpcCreateMatch, rpcMatchLog } from "./src/match";
function InitModule(ctx, logger, nk, initializer) {
  initializer.registerMatch("pd_match", handlers);
  initializer.registerRpc("create_match", rpcCreateMatch);
  initializer.registerRpc("match_log", rpcMatchLog);
}
(globalThis as any).InitModule = InitModule;
`;
// Pegamento: Nakama localiza los handlers por NOMBRE de función global (analiza el AST de InitModule).
const glueFooter = `
function InitModule(ctx, logger, nk, initializer) {
  initializer.registerMatch("pd_match", { ${NAMES.map((n) => `${n}: ${n}`).join(", ")} });
  initializer.registerRpc("create_match", rpcCreateMatch);
  initializer.registerRpc("match_log", rpcMatchLog);
}
${NAMES.map((n) => `function ${n}(a, b, c, d, e, f, g, h, i) { return PD.handlers.${n}(a, b, c, d, e, f, g, h, i); }`).join("\n")}
function rpcCreateMatch(a, b, c, d) { return PD.rpcCreateMatch(a, b, c, d); }
function rpcMatchLog(a, b, c, d) { return PD.rpcMatchLog(a, b, c, d); }
`;
const result = await build({
  ...(mode === "naive"
    ? { stdin: { contents: naiveEntry, resolveDir: HERE, loader: "ts" } }
    : { entryPoints: [join(HERE, "src/match.ts")], globalName: "PD", footer: { js: glueFooter } }),
  bundle: true,
  ...(slim ? { alias: { "@perfectday/content": join(HERE, "src/content-slim.ts") } } : {}),
  format: "iife",
  platform: "neutral",
  target,
  mainFields: ["module", "main"],
  outfile: join(HERE, "build/index.js"),
  metafile: true,
  logLevel: "error",
});
const size = statSync(join(HERE, "build/index.js")).size;
const inputs = Object.entries(result.metafile.inputs)
  .map(
    ([f, i]) =>
      [f.replace(/^.*node_modules\//, "nm/").replace(/^\.\.\/\.\.\//, ""), i.bytes] as const,
  )
  .sort((a, b) => b[1] - a[1])
  .slice(0, 8);
console.log(
  `build ${mode} ${target}${slim ? " slim" : ""}: ${(size / 1024).toFixed(1)} KiB en ${(performance.now() - t0).toFixed(0)} ms`,
);
console.log(
  "entradas más grandes:",
  inputs.map(([f, b]) => `${f} ${(b / 1024).toFixed(1)}K`).join(" | "),
);
