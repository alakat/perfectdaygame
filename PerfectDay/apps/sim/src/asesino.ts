// P-18 (ola 7, DEC-127): golpes de asesino en sendas reales con los jugadores automáticos. Por bando (propio = compañía,
// rival), cuenta los golpes con daño de las unidades de clase asesino y qué parte derriba de un golpe a un objetivo a
// vida completa (daño ≥ PV máximos del objetivo), con y sin crítico, y qué parte es letal (deja al objetivo a 0 PV).
// Uso: pnpm --filter @perfectday/sim asesino [sendas=100] [politica=cauto] [--set ruta=valor]…
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  applySendaRuleset,
  loadCatalog,
  loadTiledMap,
  parseSendaConfig,
  withRuleset,
} from "@perfectday/content";
import {
  aplicarSets,
  parseSimArgs,
  POLITICAS,
  rivalCatalog,
  runSenda,
  type SendaCtx,
} from "@perfectday/senda";

const DATA = join(
  resolve(dirname(fileURLToPath(import.meta.url)), "../../.."),
  "packages/content/data",
);
const argv = process.argv.slice(2);
const libres = argv.filter(
  (a) => !a.startsWith("--") && !argv[argv.indexOf(a) - 1]?.startsWith("--set"),
);
const sendas = Number(libres[0] ?? 100);
const politica = libres[1] ?? "cauto";
const sets = argv.filter((a, i) => argv[i - 1] === "--set" || a.startsWith("--set="));
const args = parseSimArgs([
  "1",
  "1",
  "todas",
  "1",
  "2026-01-01",
  ...sets.flatMap((s) => (s.startsWith("--set=") ? [s] : ["--set", s])),
]);
if (!args.ok) throw new Error(args.message);
const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) throw new Error("catálogo inválido");
const catalog = withRuleset(loaded.catalog);
// PD_SENDA_JSON: otra senda.json (p. ej. la de antes de la ola 7) para comparar.
const fichero = process.env.PD_SENDA_JSON ?? join(DATA, "senda.json");
// Como el simulador: primero el conjunto de reglas y después los --set.
const resuelta = applySendaRuleset(JSON.parse(readFileSync(fichero, "utf8")), catalog.rules.reglas);
if (!resuelta.ok) throw new Error(resuelta.errors.join("; "));
const con = aplicarSets(resuelta.config, args.args.sets);
if (!con.ok) throw new Error(con.message);
const cfg = parseSendaConfig(con.config, catalog.rules.reglas);
if (!cfg.ok) throw new Error(cfg.errors.join("; "));
const maps = readdirSync(join(DATA, "maps"))
  .filter((f) => f.endsWith(".tmj"))
  .sort()
  .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), catalog));
const ctx: SendaCtx = { catalog, maps, config: cfg.config };
const rivales = rivalCatalog(ctx);
/** PD_CLASE: otra clase para comparar (por defecto, la del asesino). */
const clase = process.env.PD_CLASE ?? "class.assassin";
const esAsesino = (unitId: string) =>
  (rivales.units[unitId] ?? catalog.units[unitId])?.classId === clase;

type Cuenta = {
  golpes: number;
  unGolpe: number;
  unGolpeCrit: number;
  crit: number;
  letales: number;
  letalesSinCrit: number;
};
const nueva = (): Cuenta => ({
  golpes: 0,
  unGolpe: 0,
  unGolpeCrit: 0,
  crit: 0,
  letales: 0,
  letalesSinCrit: 0,
});
const porBando: Record<string, Cuenta> = { propio: nueva(), rival: nueva() };
const porUnidad: Record<string, Cuenta> = {};
const porObjetivo: Record<string, Cuenta> = {};
const porPv: Record<string, Cuenta> = {};
const politicaFn = POLITICAS[politica];
if (!politicaFn) throw new Error(`política desconocida: ${politica}`);
// Las tres compañías iniciales y, para tener asesino propio seguro, también Los Cazadores en todas.
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);
for (const companyId of companias) {
  for (let seed = 1; seed <= sendas; seed++) {
    runSenda(ctx, {
      seed,
      companyId,
      politica: politicaFn,
      onAsalto: (_setup, partida) => {
        for (const e of partida.events) {
          if (e.type !== "AttackResolved" && e.type !== "CounterAttackResolved") continue;
          if (e.damage <= 0) continue;
          const at = partida.state.units[e.attackerId];
          const df = partida.state.units[e.defenderId];
          if (!at || !df || !esAsesino(at.unitId)) continue;
          const bando = at.side === "A" ? "propio" : "rival";
          const tramo = df.maxPv <= 30 ? "objetivo de 30 PV o menos" : "objetivo de más de 30 PV";
          const cuentas = [
            porBando[bando] as Cuenta,
            (porUnidad[`${bando} ${at.unitId}`] ??= nueva()),
            (porPv[`${bando} · ${tramo}`] ??= nueva()),
          ];
          cuentas.push((porObjetivo[`${bando} → ${df.unitId} (${df.maxPv} PV)`] ??= nueva()));
          for (const c of cuentas) {
            c.golpes++;
            if (e.crit) c.crit++;
            if (e.damage >= df.maxPv) {
              c.unGolpe++;
              if (e.crit) c.unGolpeCrit++;
            }
            if (e.defenderPv === 0) {
              c.letales++;
              if (!e.crit) c.letalesSinCrit++;
            }
          }
        }
      },
    });
  }
}
const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)} %` : "—");
const fila = (k: string, c: Cuenta) =>
  `| ${k} | ${c.golpes} | ${pct(c.crit, c.golpes)} | ${pct(c.unGolpe, c.golpes)} | ${pct(c.unGolpe - c.unGolpeCrit, c.golpes - c.crit)} | ${pct(c.letales, c.golpes)} | ${pct(c.letalesSinCrit, c.golpes - c.crit)} |`;
console.log(
  `P-18 · ${clase} · ${politica} · ${sendas} sendas por compañía (${companias.join(", ")})`,
);
console.log(
  "| Atacante | Golpes | Críticos | Derriban de un golpe (daño ≥ PV máx.) | Ídem sin crítico | Letales | Letales sin crítico |",
);
console.log("|---|---|---|---|---|---|---|");
for (const [k, c] of Object.entries(porBando)) console.log(fila(k, c));
for (const [k, c] of Object.entries(porPv).sort()) console.log(fila(k, c));
for (const [k, c] of Object.entries(porUnidad).sort()) console.log(fila(k, c));
if (process.env.PD_DETALLE)
  for (const [k, c] of Object.entries(porObjetivo).sort())
    if (c.golpes >= 10) console.log(fila(k, c));
