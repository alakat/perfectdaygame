/**
 * Ola 4, P-12 (DEC-111 propuesta): crónica de una senda terminada, parada a parada, para la web «Crónica» que se
 * comparte con un enlace. Sale de la crónica de eventos (`run.cronica`) y de la configuración, con NOMBRES y no ids
 * (rival, encuentro, opción, artículo, reliquia, enseñanza, unidad), para que la web se pinte sin la configuración
 * ni el estado de la senda. La interfaz no recalcula nada (DEC-079): agrupa y nombra lo que ya pasó.
 */
import type { Franja, Luz, TipoDescanso, TipoParada } from "@perfectday/content";
import { clockParts, effectiveConfig } from "./clock";
import { teachingName } from "./effects";
import { runScore } from "./score";
import type { RunEvent, RunState, SendaCtx } from "./types";

/** Lo que pasó en una parada, en orden. `unidad` es la clave de `CronicaSenda.unidades`. */
export type HechoCronica =
  | {
      readonly k: "batalla";
      readonly rival: string;
      readonly ganada: boolean;
      readonly motivo: "victoria" | "derrota" | "empate" | "atascada";
      readonly luz: Luz;
      readonly asaltos: number;
      readonly unidad: string | null;
      readonly participantes: readonly string[];
    }
  | { readonly k: "compra"; readonly texto: string; readonly precio: number }
  | { readonly k: "botin"; readonly texto: string }
  | { readonly k: "opcion"; readonly encuentro: string; readonly texto: string }
  | { readonly k: "malEncuentro"; readonly texto: string; readonly origen: "marcha" | "acampada" }
  | { readonly k: "campamento"; readonly texto: string }
  | { readonly k: "descanso"; readonly texto: string }
  | { readonly k: "ascenso"; readonly unidad: string; readonly rango: number }
  | { readonly k: "caida"; readonly unidad: string }
  | { readonly k: "muerte"; readonly unidad: string }
  | { readonly k: "cicatriz"; readonly unidad: string }
  | { readonly k: "reliquia"; readonly texto: string }
  | { readonly k: "recluta"; readonly unidad: string }
  | { readonly k: "ensenanza"; readonly unidad: string; readonly texto: string }
  | { readonly k: "dia"; readonly dia: number; readonly perfecto: boolean };

export interface ParadaCronica {
  readonly tipo: TipoParada;
  readonly acto: string;
  readonly etapa: number;
  /** Día y franja en que se llegó. */
  readonly dia: number;
  readonly franja: Franja;
  /** Provisiones ganadas (+) o gastadas (−) desde esta parada hasta la siguiente. */
  readonly provisiones: number;
  readonly hechos: readonly HechoCronica[];
}

export interface UnidadCronica {
  readonly key: string;
  readonly nombre: string;
  readonly unitId: string;
  readonly rango: number;
  readonly viva: boolean;
  readonly masValiosa: number;
}

export interface CronicaSenda {
  readonly version: 1;
  readonly compania: { readonly id: string; readonly nombre: string };
  readonly seed: number;
  readonly dia: string | null;
  readonly ascension: number;
  readonly muertePermanente: boolean;
  readonly resultado: "victoria" | "derrota" | "abandono";
  readonly puntos: number;
  readonly multiplicador: number;
  readonly puntuacion: readonly {
    readonly concepto: string;
    readonly cantidad: number;
    readonly puntos: number;
  }[];
  readonly diasPerfectos: number;
  readonly diasCerrados: number;
  /** Día y franja del final. */
  readonly fin: { readonly dia: number; readonly franja: Franja };
  readonly unidades: readonly UnidadCronica[];
  readonly paradas: readonly ParadaCronica[];
}

const DESCANSO: Readonly<Record<TipoDescanso, string>> = {
  alto: "Alto en el camino",
  acamparAlba: "Acampar hasta el alba",
  acamparOcaso: "Acampar hasta el ocaso",
};

const ARTICULO_FIJO: Readonly<Record<string, string>> = {
  curar: "Curar del todo a una unidad",
  quitarAfliccion: "Quitar una aflicción",
  quitarMaldicion: "Quitar una maldición",
  quitarCicatriz: "Quitar una cicatriz",
  plaza: "Plaza de despliegue",
};

/** Crónica parada a parada de una senda TERMINADA (lanza si sigue en curso: no hay nada que compartir). */
export function sendaChronicle(ctx: SendaCtx, run: RunState): CronicaSenda {
  if (run.resultado === "en_curso") throw new Error("La senda está en curso: no tiene crónica");
  const config = effectiveConfig(ctx, run.ascension);
  const score = runScore(ctx, run);
  const nombreReliquia = (id: string) =>
    config.reliquias.lista.find((r) => r.id === id)?.name ?? id;
  const encuentro = (id: string) =>
    config.encuentros.find((e) => e.id === id) ??
    config.malosEncuentros.lista.find((e) => e.id === id);
  const unitIdDe = new Map([...run.compania, ...run.muertas].map((u) => [u.key, u.unitId]));
  const nombreUnidad = (unitId: string) => ctx.catalog.units[unitId]?.name ?? unitId;
  const articulo = (id: string, siguientes: readonly RunEvent[]): string => {
    if (ARTICULO_FIJO[id]) return ARTICULO_FIJO[id];
    if (id.startsWith("reliquia.")) return nombreReliquia(id.slice("reliquia.".length));
    if (id.startsWith("ensenanza.")) return teachingName(ctx, run, id.slice("ensenanza.".length));
    if (id.startsWith("recluta.")) {
      const r = siguientes.find((e) => e.tipo === "unidadReclutada");
      return r?.tipo === "unidadReclutada"
        ? `Recluta: ${nombreUnidad(r.unitId)} de rango ${r.rank}`
        : "Recluta";
    }
    return id;
  };
  const botin = (id: string): string =>
    config.botin.tabla.find((b) => b.id === id)?.name ??
    (id.startsWith("reliquia.") ? nombreReliquia(id.slice("reliquia.".length)) : null) ??
    config.reliquias.lista.find((r) => r.id === id)?.name ??
    id;

  const paradas: {
    base: Omit<ParadaCronica, "hechos" | "provisiones">;
    hechos: HechoCronica[];
    prov: number;
  }[] = [];
  let reloj = 0;
  const actual = () => paradas.at(-1);
  const anota = (h: HechoCronica) => actual()?.hechos.push(h);
  const ev = run.cronica;
  ev.forEach((e, i) => {
    switch (e.tipo) {
      case "relojAvanzado":
        reloj = e.reloj;
        break;
      case "paradaVisitada": {
        const p = run.paradas[e.paradaId];
        const { dia, franja } = clockParts(config, reloj);
        paradas.push({
          base: {
            tipo: e.tipoParada,
            acto: config.actos[(p?.acto ?? 1) - 1]?.name ?? "",
            etapa: p?.etapa ?? 0,
            dia,
            franja,
          },
          hechos: [],
          prov: 0,
        });
        break;
      }
      case "batallaResuelta":
        anota({
          k: "batalla",
          rival: e.rival,
          ganada: e.ganada,
          motivo: e.motivo,
          luz: e.luz,
          asaltos: e.asaltos,
          unidad: e.masValiosa,
          participantes: e.participantes,
        });
        break;
      case "compra":
        anota({
          k: "compra",
          texto: articulo(e.articuloId, ev.slice(i + 1, i + 6)),
          precio: e.precio,
        });
        break;
      case "botinElegido":
        anota({ k: "botin", texto: botin(e.opcionId) });
        break;
      case "opcionElegida": {
        const d = encuentro(e.encuentroId);
        anota({
          k: "opcion",
          encuentro: d?.name ?? e.encuentroId,
          texto: d?.opciones.find((o) => o.id === e.opcionId)?.texto ?? e.opcionId,
        });
        break;
      }
      case "malEncuentro":
        anota({
          k: "malEncuentro",
          texto: encuentro(e.encuentroId)?.name ?? e.encuentroId,
          origen: e.origen,
        });
        break;
      case "campamentoUsado":
        anota({
          k: "campamento",
          texto:
            e.accion === "entrenar"
              ? "Entrenar"
              : e.accion === "seguir"
                ? "Seguir sin descansar"
                : DESCANSO[e.accion],
        });
        break;
      case "descansoHecho":
        if (e.lugar === "raso") anota({ k: "descanso", texto: DESCANSO[e.descanso] });
        break;
      case "ascenso":
        anota({ k: "ascenso", unidad: e.unidad, rango: e.rango });
        break;
      case "unidadCaida":
        anota({ k: "caida", unidad: e.unidad });
        break;
      case "unidadMuerta":
        anota({ k: "muerte", unidad: e.unidad });
        break;
      case "cicatrizRecibida":
        anota({ k: "cicatriz", unidad: e.unidad });
        break;
      case "reliquiaObtenida":
        anota({ k: "reliquia", texto: nombreReliquia(e.reliquiaId) });
        break;
      case "unidadReclutada":
        anota({ k: "recluta", unidad: e.unidad });
        break;
      case "ensenanzaAprendida":
        anota({ k: "ensenanza", unidad: e.unidad, texto: teachingName(ctx, run, e.id) });
        break;
      case "diaCerrado":
        anota({ k: "dia", dia: e.dia, perfecto: e.perfecto });
        break;
      case "provisionesCambiadas": {
        const p = actual();
        if (p) p.prov += e.cantidad;
        break;
      }
      default:
        break;
    }
  });
  const fin = clockParts(config, run.reloj);
  const todas = [...run.compania, ...run.muertas];
  return {
    version: 1,
    compania: {
      id: run.companyId,
      nombre: ctx.config.companias.find((c) => c.id === run.companyId)?.name ?? run.companyId,
    },
    seed: run.seed,
    dia: run.dia,
    ascension: run.ascension,
    muertePermanente: run.muertePermanente,
    resultado: run.resultado,
    puntos: score.total,
    multiplicador: score.multiplicador,
    // `+ 0` normaliza el −0 (penalización por cero cicatrices) para que la crónica sea JSON estable.
    puntuacion: score.lineas.map((l) => ({
      concepto: l.concepto,
      cantidad: l.cantidad + 0,
      puntos: l.puntos + 0,
    })),
    diasPerfectos: score.diasPerfectos,
    diasCerrados: run.diasCerrados,
    fin: { dia: fin.dia, franja: fin.franja },
    unidades: todas.map((u) => ({
      key: u.key,
      nombre: u.nombre,
      unitId: unitIdDe.get(u.key) ?? u.unitId,
      rango: u.rank,
      viva: run.compania.some((x) => x.key === u.key),
      masValiosa: u.historial.masValiosa,
    })),
    paradas: paradas.map((p) => ({ ...p.base, provisiones: p.prov, hechos: p.hechos })),
  };
}
