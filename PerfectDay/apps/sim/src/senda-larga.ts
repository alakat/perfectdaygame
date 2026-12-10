// Ola 7 (MACRO-01, DEC-123..DEC-126): cifras por acto de sendas jugadas con un jugador automático, para comparar la
// senda corta (antes) con la larga (después). Por acto: paradas, combates, encrucijadas, malos encuentros, curaciones
// (las de la definición de `curaciones.cuentan` y las de la definición amplia: todo descanso que cura y «Vendas»),
// presupuesto del rival al llegar al jefe y, al final, el rango medio de las vivas. Uso:
//   pnpm --filter @perfectday/sim senda-larga [sendas=100] [politica=cauto] [--set ruta=valor]…
// PD_SENDA_JSON=<fichero> juega con otra senda.json (por ejemplo, la de antes de la ola 7).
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
  runSenda,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";

const DATA = join(
  resolve(dirname(fileURLToPath(import.meta.url)), "../../.."),
  "packages/content/data",
);
const argv = process.argv.slice(2);
const posicionales: string[] = [];
const sets: string[] = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i] ?? "";
  if (a === "--set") sets.push("--set", argv[++i] ?? "");
  else if (a.startsWith("--set=")) sets.push(a);
  else posicionales.push(a);
}
const sendas = Number(posicionales[0] ?? 100);
const politica = posicionales[1] ?? "cauto";
const args = parseSimArgs(["1", "1", "todas", "1", "2026-01-01", ...sets]);
if (!args.ok) throw new Error(args.message);
const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) throw new Error("catálogo inválido");
const catalog = withRuleset(loaded.catalog);
const fichero = process.env.PD_SENDA_JSON ?? join(DATA, "senda.json");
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
const jugar = POLITICAS[politica];
if (!jugar) throw new Error(`política desconocida: ${politica}`);
const actos = ctx.config.actos.length;
const cuentan = new Set(ctx.config.curaciones?.cuentan ?? []);

interface PorActo {
  paradas: number;
  combates: number;
  encrucijadas: number;
  malos: number;
  curaciones: number;
  curacionesAmplias: number;
  presupuestoJefe: number;
  presupuestoUltimaBatalla: number;
}
const nuevo = (): PorActo => ({
  paradas: 0,
  combates: 0,
  encrucijadas: 0,
  malos: 0,
  curaciones: 0,
  curacionesAmplias: 0,
  presupuestoJefe: 0,
  presupuestoUltimaBatalla: 0,
});
const total = Array.from({ length: actos }, nuevo);
const actosCompletos = Array.from({ length: actos }, () => 0);
let ganadas = 0;
let jugadas = 0;
let rangoFinal = 0;
let titulares = 0;
let dias = 0;
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);
for (const companyId of companias) {
  for (let seed = 1; seed <= sendas; seed++) {
    const presupuestos: { acto: number; tipo: string; p: number }[] = [];
    const res = runSenda(ctx, {
      seed,
      companyId,
      politica: jugar,
      onBatalla: (run: RunState) => {
        const p = run.pendiente;
        if (p?.fase !== "batalla") return;
        const parada = run.paradas[p.paradaId];
        if (parada && p.asalto === 1)
          presupuestos.push({ acto: parada.acto, tipo: parada.tipo, p: p.rival.presupuesto });
      },
    });
    const run = res.run;
    if (!run) continue;
    jugadas++;
    const porActo = Array.from({ length: actos }, nuevo);
    let actoActual = 1;
    for (const e of run.cronica) {
      if (e.tipo === "paradaVisitada") {
        actoActual = run.paradas[e.paradaId]?.acto ?? actoActual;
        const a = porActo[actoActual - 1] as PorActo;
        a.paradas++;
        if (e.tipoParada === "encrucijada") a.encrucijadas++;
        if (e.tipoParada === "batalla" || e.tipoParada === "elite" || e.tipoParada === "jefe")
          a.combates++;
      }
      const a = porActo[actoActual - 1] as PorActo;
      if (e.tipo === "malEncuentro") a.malos++;
      if (e.tipo === "campamentoUsado" && e.accion !== "entrenar" && e.accion !== "seguir") {
        a.curacionesAmplias++;
        if (cuentan.has("campamento")) a.curaciones++;
      }
      if (e.tipo === "botinElegido" && e.opcionId === "vendas") {
        a.curacionesAmplias++;
        if (cuentan.has("botin.vendas")) a.curaciones++;
      }
      if (e.tipo === "descansoHecho" && e.lugar === "raso" && e.pagado) {
        a.curacionesAmplias++;
        if (cuentan.has("descanso")) a.curaciones++;
      }
    }
    for (const b of presupuestos) {
      const a = porActo[b.acto - 1] as PorActo;
      if (b.tipo === "jefe") a.presupuestoJefe = b.p;
      else a.presupuestoUltimaBatalla = b.p;
    }
    // Solo cuentan los actos completos (pasado su jefe, o el último de una senda ganada).
    const vencidos = run.cronica.filter(
      (e) => e.tipo === "batallaResuelta" && e.ganada && run.paradas[e.paradaId]?.tipo === "jefe",
    ).length;
    for (let i = 0; i < vencidos; i++) {
      const t = total[i] as PorActo;
      const a = porActo[i] as PorActo;
      for (const k of Object.keys(t) as (keyof PorActo)[]) t[k] += a[k];
      actosCompletos[i] = (actosCompletos[i] ?? 0) + 1;
    }
    if (run.resultado === "victoria") {
      ganadas++;
      dias += run.reloj / (4 * ctx.config.reloj.tramosPorFranja);
      for (const u of run.compania) {
        rangoFinal += u.rank;
        titulares++;
      }
    }
  }
}
const f = (x: number, n: number) => (n > 0 ? (x / n).toFixed(2).replace(".", ",") : "—");
console.log(
  `senda larga · ${politica} · ${sendas} sendas por compañía (${companias.join(", ")}) · ganadas ${ganadas}/${jugadas}`,
);
console.log(
  "| Acto | Actos completos | Paradas | Combates | Encrucijadas | Malos encuentros | Curaciones (definición vigente) | Curaciones (amplia: campamento, Vendas, descansos al raso) | Presupuesto rival última batalla | Presupuesto rival jefe |",
);
console.log("|---|---|---|---|---|---|---|---|---|---|");
total.forEach((t, i) => {
  const n = actosCompletos[i] ?? 0;
  console.log(
    `| ${i + 1} | ${n} | ${f(t.paradas, n)} | ${f(t.combates, n)} | ${f(t.encrucijadas, n)} | ${f(t.malos, n)} | ${f(t.curaciones, n)} | ${f(t.curacionesAmplias, n)} | ${f(t.presupuestoUltimaBatalla, n)} | ${f(t.presupuestoJefe, n)} |`,
  );
});
console.log(
  `Sendas ganadas: rango medio final de las vivas ${f(rangoFinal, titulares)}; días ${f(dias, ganadas)}.`,
);
