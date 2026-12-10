/**
 * A-04 y A-07: textos de «Tras la batalla» y de la derrota a partir de los eventos de la senda. A-04: caídas,
 * cicatrices, aflicciones que pasan, provisiones con su desglose (`recompensaBatalla`: tipo de parada, rapidez,
 * reliquias y botín nocturno), cura de jefe o de reliquia, maldición retirada y plazo, vigilia o alba cruzados
 * durante la batalla. A-07: por qué terminó la senda (`batallaResuelta.motivo`) y ante quién. Aquí no se calcula
 * ninguna regla: se da formato a lo que emite el núcleo (DEC-079). DEC-060, DEC-065, DEC-071, DEC-080.
 */
import {
  effectiveConfig,
  reinforcementOfDay,
  type RunEvent,
  type RunState,
  type SendaConfig,
  type SendaCtx,
} from "@perfectday/senda";
import { reliquiaDef } from "./efectos";
import { TEXTO_NUEVO_DIA, textoRefuerzoDelDia } from "./parte";

type Recompensa = Extract<RunEvent, { tipo: "recompensaBatalla" }>;
type Resuelta = Extract<RunEvent, { tipo: "batallaResuelta" }>;

const TIPO_PARADA: Readonly<Record<Recompensa["tipoParada"], string>> = {
  batalla: "batalla",
  elite: "élite",
  jefe: "jefe",
};

const signo = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

export interface ParteRecompensa {
  readonly id: "base" | "rapidez" | "reliquias" | "nocturno";
  readonly etiqueta: string;
  readonly cantidad: number;
}

/**
 * Desglose de «Provisiones +N» de una batalla ganada (A-04): la base del tipo de parada y la rapidez siempre (la
 * rapidez, sobre su máximo, para que se vea que existe aunque sea 0); reliquias y botín nocturno, solo si suman o
 * restan algo.
 */
export function desgloseRecompensa(config: SendaConfig, e: Recompensa): readonly ParteRecompensa[] {
  const partes: ParteRecompensa[] = [
    { id: "base", etiqueta: `${TIPO_PARADA[e.tipoParada]} ${signo(e.base)}`, cantidad: e.base },
    {
      id: "rapidez",
      etiqueta: `rapidez ${signo(e.rapidez)} (máximo +${config.economia.rapidezMax}: +1 por cada ${config.economia.rapidezPaso} UT por debajo de ${config.economia.rapidezUtReferencia})`,
      cantidad: e.rapidez,
    },
  ];
  if (e.reliquias !== 0)
    partes.push({
      id: "reliquias",
      etiqueta: `reliquias ${signo(e.reliquias)}`,
      cantidad: e.reliquias,
    });
  if (e.nocturno !== 0)
    partes.push({
      id: "nocturno",
      etiqueta: `botín nocturno ${signo(e.nocturno)}`,
      cantidad: e.nocturno,
    });
  return partes;
}

export interface LineaTras {
  readonly k: string;
  readonly testid: string;
  readonly icono: string;
  readonly t: string;
  readonly tono: "bueno" | "malo" | "neutro";
}

/**
 * Consecuencias de la batalla, en el orden en que ocurrieron (A-04). `nombre` da el nombre de una unidad por su key
 * (viva, muerta o de la senda de antes).
 */
export function lineasTrasBatalla(
  ctx: SendaCtx,
  run: RunState,
  ev: readonly RunEvent[],
  nombre: (key: string) => string,
): readonly LineaTras[] {
  const config = effectiveConfig(ctx, run.ascension);
  const lineas: LineaTras[] = [];
  const cicatriz = (id: string) => config.caidas.cicatrices.find((c) => c.id === id)?.name ?? id;
  const recompensa = ev.find((e): e is Recompensa => e.tipo === "recompensaBatalla");
  const curas = ev.flatMap((e) => (e.tipo === "pvCambiados" && e.causa === "cura" ? [e] : []));
  let curaPuesta = false;
  ev.forEach((e, i) => {
    switch (e.tipo) {
      case "unidadCaida":
        lineas.push({
          k: `c${i}`,
          testid: `senda-tras-caida-${e.unidad}`,
          icono: "ui.recurso.herida",
          tono: "malo",
          t: `${nombre(e.unidad)} cayó y vuelve con ${e.pv} PV${e.malherida ? " (había entrado malherida)" : ""}.`,
        });
        break;
      case "cicatrizRecibida":
        lineas.push({
          k: `s${i}`,
          testid: `senda-tras-cicatriz-${e.unidad}`,
          icono: "ui.recurso.cicatriz",
          tono: "malo",
          t: `${nombre(e.unidad)} se lleva una cicatriz: ${cicatriz(e.cicatrizId)}${e.attr ? ` (−1 ${e.attr})` : " (sin efecto)"}.`,
        });
        break;
      case "unidadMuerta":
        if (e.causa === "cicatrices")
          lineas.push({
            k: `m${i}`,
            testid: `senda-tras-muerte-${e.unidad}`,
            icono: "ui.recurso.muerte",
            tono: "malo",
            t: `${e.nombre} ha muerto por sus cicatrices.`,
          });
        break;
      case "afliccionPasada":
        lineas.push({
          k: `a${i}`,
          testid: `senda-tras-afliccion-${e.unidad}-${e.afliccionId}`,
          icono: "ui.recurso.afliccion",
          tono: "bueno",
          t: `A ${nombre(e.unidad)} se le pasa ${config.aflicciones.lista.find((a) => a.id === e.afliccionId)?.name ?? e.afliccionId}.`,
        });
        break;
      case "provisionesCambiadas":
        if (e.causa === "batalla") {
          const partes = recompensa ? desgloseRecompensa(config, recompensa) : [];
          lineas.push({
            k: `p${i}`,
            testid: "senda-tras-provisiones",
            icono: "ui.recurso.prov",
            tono: "bueno",
            t: `Provisiones ${signo(e.cantidad)} (ahora ${e.provisiones})${partes.length > 0 ? `: ${partes.map((x) => x.etiqueta).join(" · ")}` : ""}.`,
          });
        } else {
          lineas.push({
            k: `p${i}`,
            testid: `senda-tras-provisiones-${e.causa}`,
            icono: "ui.recurso.prov",
            tono: e.cantidad >= 0 ? "bueno" : "malo",
            t: `Provisiones ${signo(e.cantidad)} por ${e.causa === "diaPerfecto" ? "el día perfecto" : e.causa === "reliquia" ? "una reliquia" : e.causa} (ahora ${e.provisiones}).`,
          });
        }
        break;
      case "pvCambiados":
        // Cura de jefe (`recompensaJefe.cura`) o de reliquia (`curaTrasBatalla`): una sola línea con todas.
        if (e.causa === "cura" && !curaPuesta) {
          curaPuesta = true;
          const porUnidad = new Map<string, number>();
          for (const c of curas) porUnidad.set(c.unidad, (porUnidad.get(c.unidad) ?? 0) + c.delta);
          const detalle = [...porUnidad].map(([k, d]) => `${nombre(k)} ${signo(d)} PV`).join(", ");
          lineas.push({
            k: `h${i}`,
            testid: "senda-tras-cura",
            icono: "ui.senda.curar",
            tono: "bueno",
            t: `${recompensa?.tipoParada === "jefe" ? "Cura por vencer al jefe" : "Cura tras la batalla"}: ${detalle}.`,
          });
        }
        break;
      case "reliquiaPerdida":
        lineas.push({
          k: `r${i}`,
          testid: `senda-tras-reliquia-perdida-${e.reliquiaId}`,
          icono: "ui.senda.maldicion",
          tono: e.causa === "jefe" ? "bueno" : "malo",
          t:
            e.causa === "jefe"
              ? `Maldición retirada por vencer al jefe: ${reliquiaDef(config, e.reliquiaId)?.name ?? e.reliquiaId}.`
              : `La compañía pierde ${reliquiaDef(config, e.reliquiaId)?.name ?? e.reliquiaId}.`,
        });
        break;
      case "plazoVencido":
        lineas.push({
          k: `z${i}`,
          testid: "senda-tras-plazo",
          icono: "ui.tiempo.plazo",
          tono: "malo",
          t: "Durante la batalla ha vencido el plazo: desde ahora los rivales traen refuerzos.",
        });
        break;
      case "vigiliaIniciada":
        lineas.push({
          k: `v${i}`,
          testid: "senda-tras-vigilia",
          icono: "ui.tiempo.vigilia",
          tono: "malo",
          t: `Durante la batalla ha empezado la vigilia: toda la compañía sufre ${config.aflicciones.lista.find((a) => a.id === config.reloj.vigilia.afliccion)?.name ?? "Agotamiento"} hasta que acampe.`,
        });
        break;
      case "diaCerrado":
        lineas.push({
          k: `d${i}`,
          testid: `senda-tras-dia-cerrado-${e.dia}`,
          icono: "ui.tiempo.alba",
          tono: "malo",
          // DEC-097: con el refuerzo real del día que empieza.
          t: [
            `Ha amanecido durante la batalla. ${TEXTO_NUEVO_DIA}.`,
            textoRefuerzoDelDia(reinforcementOfDay(config, e.dia + 1)),
          ]
            .filter((x) => x !== null)
            .join(" "),
        });
        break;
      default:
        break;
    }
  });
  return lineas;
}

export interface ExplicacionDerrota {
  readonly motivo: Exclude<Resuelta["motivo"], "victoria">;
  readonly rival: string;
  readonly etapa: number | null;
  readonly acto: number | null;
  /** Título corto: «Derrota», «Empate: cuenta como derrota»… */
  readonly titulo: string;
  /** «La senda termina aquí: caíste ante X en la etapa N del acto M.» */
  readonly texto: string;
  /** Por qué cuenta como derrota un empate o una batalla atascada; "" en una derrota normal. */
  readonly nota: string;
  /** Una sola frase para el fin de la senda: «Derrota: caíste ante X en la etapa N del acto M.» */
  readonly resumen: string;
}

/**
 * A-07: explicación de la derrota que terminó la senda, con el `motivo` de su `batallaResuelta` (la última de la
 * crónica de la senda, o la de `eventos` si se pasan). Null si la última batalla se ganó o no hubo ninguna.
 */
export function explicacionDerrota(
  run: RunState,
  eventos: readonly RunEvent[] = run.cronica,
): ExplicacionDerrota | null {
  let r: Resuelta | undefined;
  for (let i = eventos.length - 1; i >= 0 && !r; i--) {
    const e = eventos[i];
    if (e?.tipo === "batallaResuelta") r = e;
  }
  if (!r || r.ganada || r.motivo === "victoria") return null;
  const parada = run.paradas[r.paradaId];
  const donde = parada ? ` en la etapa ${parada.etapa} del acto ${parada.acto}` : "";
  const verbo =
    r.motivo === "empate"
      ? `empataste con ${r.rival}`
      : r.motivo === "atascada"
        ? `la batalla contra ${r.rival} se atascó sin vencedor`
        : `caíste ante ${r.rival}`;
  const hecho = `${verbo}${donde}.`;
  return {
    motivo: r.motivo,
    rival: r.rival,
    etapa: parada?.etapa ?? null,
    acto: parada?.acto ?? null,
    titulo:
      r.motivo === "empate"
        ? "Empate: cuenta como derrota"
        : r.motivo === "atascada"
          ? "Batalla atascada: cuenta como derrota"
          : "Derrota",
    texto: `La senda termina aquí: ${hecho}`,
    resumen:
      r.motivo === "empate"
        ? `Empate, que cuenta como derrota: ${hecho}`
        : r.motivo === "atascada"
          ? `Batalla atascada, que cuenta como derrota: ${hecho}`
          : `Derrota: ${hecho}`,
    nota:
      r.motivo === "empate"
        ? "En La Senda solo vale ganar: un empate termina la senda igual que una derrota."
        : r.motivo === "atascada"
          ? "En La Senda solo vale ganar: una batalla que no acaba con un vencedor termina la senda igual que una derrota."
          : "",
  };
}

/**
 * DEC-120 (ola 5): la senda que enseña la cabecera durante una batalla. El núcleo resuelve la batalla en cuanto la
 * conexión la da por terminada, pero el tablero aún anima el último golpe (reproducción sincronizada, DEC-099): hasta
 * que la pantalla enseña el final, la cabecera (barras de la compañía, reloj…) sigue con la senda de antes.
 */
export function runDeCabecera(
  run: RunState,
  batalla: { readonly runAntes: RunState; readonly finMostrado: boolean } | null,
): RunState {
  return batalla && !batalla.finMostrado ? batalla.runAntes : run;
}
