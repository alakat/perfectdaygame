/**
 * A-03: «Parte» de una acción de La Senda. A partir de los `RunEvent` que devuelve el núcleo y de la senda antes y
 * después de la acción, compone un resumen antes → después por recurso y por unidad: tramos y cambio de franja o de
 * día, plazo y vigilia, aflicciones, PV, reliquias, provisiones y Experiencia; y, si la opción tenía azar, qué salió
 * (`azarResuelto`). Aquí no se calcula ninguna regla: solo se da formato a los eventos y a los dos estados (DEC-079).
 * `modo` decide cómo se enseña: «breve» (aviso que se cierra solo) o «leer» (se queda hasta pulsar «Entendido»),
 * que es el de todo lo negativo o irreversible. DEC-060, DEC-065, DEC-066, DEC-072, DEC-080.
 */
import {
  deadlineReinforcements,
  effectiveConfig,
  lightAt,
  reinforcementOfDay,
  slotAt,
  unitMaxPv,
  type Efecto,
  type RefuerzoDelDia,
  type RunAction,
  type RunEvent,
  type RunState,
  type SendaConfig,
  type SendaCtx,
} from "@perfectday/senda";
import { describirEfecto, reliquiaDef } from "./efectos";
import { nombreEnsenanza } from "./ensenanzas";
import { FRANJA_TEXTO, formatFranja, formatTramos, LUZ_TEXTO, pct } from "./format";

/** Texto exacto pedido por Miki para el cambio de día (P-03; hoy el rival gana presupuesto por día, DEC-072). */
export const TEXTO_NUEVO_DIA = "Nuevo día, los enemigos son más poderosos";

/**
 * Refuerzo real de los rivales en el día que empieza, con los números del núcleo de La Senda (`reinforcementOfDay`):
 * el presupuesto (DEC-072) y, si la regla está activa, la vida (DEC-097). Null si ese día no refuerza nada.
 */
export function textoRefuerzoDelDia(r: RefuerzoDelDia): string | null {
  const partes: string[] = [];
  if (r.presupuesto > 0) partes.push(`un ${pct(r.presupuesto)} más de presupuesto`);
  if (r.vida > 0) partes.push(`un ${pct(r.vida)} más de vida`);
  if (partes.length === 0) return null;
  return `Día ${r.dia}: los rivales llegan con ${partes.join(" y ")} que el primer día.`;
}

export type TonoParte = "bueno" | "malo" | "neutro";

export type ClaseLinea =
  | "azar"
  | "reloj"
  | "franja"
  | "dia"
  | "diaCerrado"
  | "plazo"
  | "vigilia"
  | "malEncuentro"
  | "provisiones"
  | "plaza"
  | "reliquia"
  | "pv"
  | "experiencia"
  | "afliccion"
  | "cicatriz"
  | "muerte"
  | "recluta"
  | "ensenanza"
  | "ascenso"
  | "atributo"
  | "modificador"
  | "descanso";

export interface LineaParte {
  /** Clave estable dentro del parte (también su `data-testid`: `senda-parte-<id>`). */
  readonly id: string;
  readonly clase: ClaseLinea;
  /** Icono `ui.*` que acompaña al texto. */
  readonly icono: string;
  readonly texto: string;
  readonly tono: TonoParte;
  /** Unidad de la compañía a la que se refiere, si es de una unidad. */
  readonly unidad?: string;
  /** Obliga a leer el parte (negativo o irreversible). */
  readonly leer: boolean;
}

export interface Parte {
  readonly titulo: string;
  readonly lineas: readonly LineaParte[];
  /** «breve»: se cierra solo; «leer»: se queda hasta que se cierra. */
  readonly modo: "breve" | "leer";
  /** La acción cruzó un alba. */
  readonly nuevoDia: boolean;
  /** Algún día cerrado fue perfecto, y las provisiones que dio. */
  readonly diaPerfecto: boolean;
  readonly provisionesDiaPerfecto: number;
}

const signo = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

const TITULO: Readonly<Record<RunAction["type"], string>> = {
  elegirParada: "Marcha",
  descansar: "Descanso",
  desplegar: "Despliegue",
  elegirBotin: "Botín",
  asignarAscenso: "Ascenso",
  campamento: "Campamento",
  comprar: "Compra",
  salirDelMercado: "Mercado",
  elegirOpcion: "Encuentro",
  comprarPlaza: "Plaza de despliegue",
  abandonar: "Fin de la senda",
};

const CAUSA_PROV: Readonly<
  Record<Extract<RunEvent, { tipo: "provisionesCambiadas" }>["causa"], string>
> = {
  batalla: "la batalla",
  botin: "el botín",
  mercado: "el mercado",
  encuentro: "el encuentro",
  malEncuentro: "el mal encuentro",
  reliquia: "una reliquia",
  descanso: "el descanso",
  entrenar: "entrenar",
  diaPerfecto: "el día perfecto",
  plaza: "la plaza",
};

const CAUSA_PV: Readonly<Record<Extract<RunEvent, { tipo: "pvCambiados" }>["causa"], string>> = {
  batalla: "la batalla",
  cura: "la cura",
  herida: "la herida",
  recorte: "el cambio de sus PV máximos",
  descanso: "el descanso",
  marcha: "la marcha",
};

/** Efectos de la rama que salió de un `azar`, siguiendo `ruta` («0», «1.0»…) desde los efectos de la opción. */
export function ramaDeAzar(
  efectos: readonly Efecto[],
  ruta: string,
  salio: boolean,
): readonly Efecto[] | null {
  const pasos = ruta.split(".").map(Number);
  // Cada paso intermedio baja por una rama de un `azar` anterior; no se sabe cuál fue, así que se mira en las dos.
  const bajar = (l: readonly Efecto[], i: number): readonly Efecto[] | null => {
    const e = l[pasos[i] ?? -1];
    if (e?.kind !== "azar") return null;
    if (i === pasos.length - 1) return salio ? e.si : e.no;
    return bajar(e.si, i + 1) ?? bajar(e.no, i + 1);
  };
  return bajar(efectos, 0);
}

/** Líneas del cambio de día (P-03): el aviso con el texto de Miki y cómo terminó cada día que se cierra. */
export function lineasDeDia(config: SendaConfig, eventos: readonly RunEvent[]): LineaParte[] {
  const dias = eventos.flatMap((e) => (e.tipo === "diaCerrado" ? [e] : []));
  if (dias.length === 0) return [];
  const dp = config.reloj.diaPerfecto;
  const out: LineaParte[] = [
    {
      id: "nuevo-dia",
      clase: "dia",
      icono: "ui.tiempo.alba",
      texto: TEXTO_NUEVO_DIA,
      tono: "malo",
      leer: true,
    },
  ];
  // DEC-097: además, cuánto refuerza a los rivales el día que empieza (el siguiente al último cerrado).
  const refuerzo = textoRefuerzoDelDia(
    reinforcementOfDay(config, Math.max(...dias.map((d) => d.dia)) + 1),
  );
  if (refuerzo) {
    out.push({
      id: "refuerzo-dia",
      clase: "dia",
      icono: "ui.tiempo.alba",
      texto: refuerzo,
      tono: "malo",
      leer: true,
    });
  }
  for (const d of dias) {
    const cifras = `${d.batallas} ${d.batallas === 1 ? "batalla ganada" : "batallas ganadas"} y ${d.bajas} ${d.bajas === 1 ? "baja" : "bajas"}`;
    out.push({
      id: `dia-cerrado-${d.dia}`,
      clase: "diaCerrado",
      icono: "ui.tiempo.dia",
      texto: d.perfecto
        ? `¡Día perfecto! El día ${d.dia} terminó con ${cifras}.`
        : `El día ${d.dia} terminó con ${cifras} (un día perfecto pide ${dp.batallas} batallas ganadas con ${dp.maxBajas === 0 ? "ninguna baja" : `${dp.maxBajas} ${dp.maxBajas === 1 ? "baja" : "bajas"} como mucho`}).`,
      tono: d.perfecto ? "bueno" : "neutro",
      leer: false,
    });
  }
  return out;
}

const provisionesDiaPerfecto = (eventos: readonly RunEvent[]): number =>
  eventos.reduce(
    (n, e) => (e.tipo === "provisionesCambiadas" && e.causa === "diaPerfecto" ? n + e.cantidad : n),
    0,
  );

function cerrar(titulo: string, lineas: LineaParte[], eventos: readonly RunEvent[]): Parte | null {
  if (lineas.length === 0) return null;
  const dias = eventos.flatMap((e) => (e.tipo === "diaCerrado" ? [e] : []));
  return {
    titulo,
    lineas,
    modo: lineas.some((l) => l.leer) ? "leer" : "breve",
    nuevoDia: dias.length > 0,
    diaPerfecto: dias.some((d) => d.perfecto),
    provisionesDiaPerfecto: provisionesDiaPerfecto(eventos),
  };
}

/**
 * Parte del cambio de día tras una batalla: lo demás (PV, provisiones, plazo, vigilia…) ya lo enseña «Tras la
 * batalla» (A-04). Null si la batalla no cruzó un alba.
 */
export function parteDeDia(
  ctx: SendaCtx,
  run: RunState,
  eventos: readonly RunEvent[],
): Parte | null {
  const config = effectiveConfig(ctx, run.ascension);
  const lineas = lineasDeDia(config, eventos);
  const ganadas = provisionesDiaPerfecto(eventos);
  if (ganadas > 0)
    lineas.push({
      id: "provisiones",
      clase: "provisiones",
      icono: "ui.recurso.prov",
      texto: `+${ganadas} provisiones por el día perfecto.`,
      tono: "bueno",
      leer: false,
    });
  return cerrar("Amanece", lineas, eventos);
}

/**
 * Parte de una acción de la senda. `antes` es la senda sobre la que se aplicó `action`; `despues` y `eventos`, lo
 * que devolvió el núcleo. Null si la acción no cambió nada que contar (desplegar, salir del mercado…).
 */
export function generarParte(
  ctx: SendaCtx,
  antes: RunState,
  despues: RunState,
  eventos: readonly RunEvent[],
  action: RunAction,
): Parte | null {
  const config = effectiveConfig(ctx, despues.ascension);
  const lineas: LineaParte[] = [];
  const nombre = (key: string): string =>
    despues.compania.find((u) => u.key === key)?.nombre ??
    antes.compania.find((u) => u.key === key)?.nombre ??
    despues.muertas.find((u) => u.key === key)?.nombre ??
    key;
  const afliccion = (id: string) => config.aflicciones.lista.find((a) => a.id === id);

  // 1. Azar: qué salió (la rama se describe con los efectos de la opción tal como la ofrecía el núcleo).
  const p = antes.pendiente;
  const opciones =
    p?.fase === "encrucijada" || p?.fase === "malEncuentro" || p?.fase === "botin"
      ? p.opciones
      : [];
  const azarada =
    p?.fase === "malEncuentro" && p.unidadAzar
      ? antes.compania.find((u) => u.key === p.unidadAzar)?.nombre
      : undefined;
  eventos.forEach((e, i) => {
    if (e.tipo !== "azarResuelto") return;
    const opcion = opciones.find((o) => o.id === e.opcionId);
    const rama = opcion ? ramaDeAzar(opcion.efectos, e.ruta, e.salio) : null;
    const que =
      rama === null
        ? e.salio
          ? "ocurrió"
          : "no ocurrió"
        : rama.length === 0
          ? "nada"
          : rama.map((x) => describirEfecto(ctx, x, azarada)).join(" y ");
    const prob = e.salio ? e.prob : 1 - e.prob;
    lineas.push({
      id: `azar-${i}`,
      clase: "azar",
      icono: "ui.senda.encrucijada",
      texto: `La suerte decidió: salió «${que}» (tenía un ${pct(prob)} de probabilidad).`,
      tono: "neutro",
      leer: true,
    });
  });

  // 2. Reloj, franja y día.
  const tramos = eventos.reduce((n, e) => (e.tipo === "relojAvanzado" ? n + e.tramos : n), 0);
  if (tramos > 0) {
    lineas.push({
      id: "reloj",
      clase: "reloj",
      icono: "ui.tiempo.tramo",
      texto: `Reloj: ${formatFranja(config, antes.reloj)} → ${formatFranja(config, despues.reloj)} (+${formatTramos(tramos)}).`,
      tono: "neutro",
      leer: false,
    });
    const fAntes = slotAt(config, antes.reloj);
    const fDespues = slotAt(config, despues.reloj);
    if (fAntes !== fDespues) {
      const luz = lightAt(config, despues.reloj);
      lineas.push({
        id: "franja",
        clase: "franja",
        icono: `ui.tiempo.${fDespues}`,
        texto: `Cambia la franja: de ${FRANJA_TEXTO[fAntes]} a ${FRANJA_TEXTO[fDespues]}; ahora hay luz de ${LUZ_TEXTO[luz]}.`,
        tono: "neutro",
        leer: false,
      });
    }
  }
  lineas.push(...lineasDeDia(config, eventos));

  // 3. Plazo, vigilia y mal encuentro.
  for (const e of eventos) {
    if (e.tipo === "plazoVencido") {
      const n = deadlineReinforcements(ctx, despues);
      lineas.push({
        id: "plazo",
        clase: "plazo",
        icono: "ui.tiempo.plazo",
        texto: `Plazo vencido: desde ahora los rivales traen refuerzos (ahora, ${n} ${n === 1 ? "unidad" : "unidades"} más por batalla).`,
        tono: "malo",
        leer: true,
      });
    } else if (e.tipo === "vigiliaIniciada") {
      const a = afliccion(config.reloj.vigilia.afliccion);
      lineas.push({
        id: "vigilia-inicio",
        clase: "vigilia",
        icono: "ui.tiempo.vigilia",
        texto: `Empieza la vigilia: la compañía lleva más de ${formatTramos(config.reloj.vigilia.tramos)} sin acampar y todas sus unidades sufren ${a?.name ?? "Agotamiento"} hasta que acampe.`,
        tono: "malo",
        leer: true,
      });
    } else if (e.tipo === "vigiliaTerminada") {
      lineas.push({
        id: "vigilia-fin",
        clase: "vigilia",
        icono: "ui.tiempo.vigilia",
        texto: "Termina la vigilia: la compañía ha acampado y deja de sufrir sus efectos.",
        tono: "bueno",
        leer: false,
      });
    } else if (e.tipo === "malEncuentro") {
      lineas.push({
        id: "mal-encuentro",
        clase: "malEncuentro",
        icono: "ui.senda.malencuentro",
        texto:
          e.origen === "marcha"
            ? "Mal encuentro al marchar de noche: hay que resolverlo antes de seguir la marcha."
            : "Mal encuentro al acampar al raso: hay que resolverlo antes de terminar el descanso.",
        tono: "malo",
        leer: false,
      });
    } else if (e.tipo === "descansoHecho" && !e.pagado) {
      lineas.push({
        id: "descanso-sin-cura",
        clase: "descanso",
        icono: "ui.tiempo.descanso",
        texto: "Sin provisiones para pagarlo: el descanso no ha curado a nadie.",
        tono: "malo",
        leer: false,
      });
    }
  }

  // 4. Provisiones y plazas.
  if (antes.provisiones !== despues.provisiones) {
    const porCausa = new Map<string, number>();
    for (const e of eventos)
      if (e.tipo === "provisionesCambiadas")
        porCausa.set(CAUSA_PROV[e.causa], (porCausa.get(CAUSA_PROV[e.causa]) ?? 0) + e.cantidad);
    const detalle = [...porCausa].map(([c, n]) => `${signo(n)} por ${c}`).join(", ");
    lineas.push({
      id: "provisiones",
      clase: "provisiones",
      icono: "ui.recurso.prov",
      texto: `Provisiones: ${antes.provisiones} → ${despues.provisiones}${detalle ? ` (${detalle})` : ""}.`,
      tono: despues.provisiones >= antes.provisiones ? "bueno" : "neutro",
      leer: false,
    });
  }
  if (antes.plazas !== despues.plazas)
    lineas.push({
      id: "plazas",
      clase: "plaza",
      icono: "ui.recurso.plaza",
      texto: `Plazas de despliegue: ${antes.plazas} → ${despues.plazas}.`,
      tono: "bueno",
      leer: false,
    });

  // 5. Reliquias, pactos y maldiciones.
  for (const e of eventos) {
    if (e.tipo === "reliquiaObtenida") {
      const def = reliquiaDef(config, e.reliquiaId);
      const maldita = e.clase === "maldicion";
      lineas.push({
        id: `reliquia-${e.reliquiaId}`,
        clase: "reliquia",
        icono: maldita
          ? "ui.senda.maldicion"
          : e.clase === "pacto"
            ? "ui.senda.pacto"
            : "ui.senda.reliquia",
        texto: `${maldita ? "Maldición recibida" : e.clase === "pacto" ? "Pacto aceptado" : "Reliquia obtenida"}: ${def?.name ?? e.reliquiaId}${def?.description ? ` — ${def.description}` : ""}`,
        tono: maldita ? "malo" : "bueno",
        leer: maldita,
      });
    } else if (e.tipo === "reliquiaPerdida") {
      const def = reliquiaDef(config, e.reliquiaId);
      const maldita = def?.clase === "maldicion";
      lineas.push({
        id: `reliquia-perdida-${e.reliquiaId}`,
        clase: "reliquia",
        icono: maldita ? "ui.senda.maldicion" : "ui.senda.reliquia",
        texto: `${maldita ? "Maldición retirada" : "Reliquia perdida"}: ${def?.name ?? e.reliquiaId}.`,
        tono: maldita ? "bueno" : "malo",
        leer: !maldita,
      });
    }
  }

  // 6. Unidades: PV, Experiencia, aflicciones, cicatrices, muertes, reclutas, enseñanzas y ascensos.
  const keys = [
    ...new Set(
      eventos.flatMap((e) => ("unidad" in e && typeof e.unidad === "string" ? [e.unidad] : [])),
    ),
  ].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  for (const key of keys) {
    const propios = eventos.filter((e) => "unidad" in e && e.unidad === key);
    const uAntes = antes.compania.find((u) => u.key === key);
    const uDespues = despues.compania.find((u) => u.key === key);
    const n = nombre(key);
    const recluta = propios.find((e) => e.tipo === "unidadReclutada");
    if (recluta?.tipo === "unidadReclutada")
      lineas.push({
        id: `recluta-${key}`,
        clase: "recluta",
        icono: "ui.senda.recluta",
        texto: `${n} se une a la compañía (${ctx.catalog.units[recluta.unitId]?.name ?? recluta.unitId} de rango ${recluta.rank}).`,
        tono: "bueno",
        unidad: key,
        leer: false,
      });
    const pvs = propios.flatMap((e) => (e.tipo === "pvCambiados" ? [e] : []));
    const ultimo = pvs[pvs.length - 1];
    if (ultimo && uAntes && uAntes.pv !== ultimo.pv) {
      const delta = ultimo.pv - uAntes.pv;
      const causas = [...new Set(pvs.map((e) => CAUSA_PV[e.causa]))].join(" y ");
      const max = uDespues ? unitMaxPv(ctx, despues, key) : null;
      lineas.push({
        id: `pv-${key}`,
        clase: "pv",
        icono: "ui.recurso.pv",
        texto: `${n}: PV ${uAntes.pv} → ${ultimo.pv}${max !== null ? ` de ${max}` : ""} (${signo(delta)} por ${causas}).`,
        tono: delta < 0 ? "malo" : "bueno",
        unidad: key,
        leer: delta < 0 && pvs.some((e) => e.causa === "herida"),
      });
    }
    const exp = propios.reduce((s, e) => (e.tipo === "experienciaGanada" ? s + e.cantidad : s), 0);
    if (exp > 0 && uAntes) {
      const total = uAntes.experiencia + exp;
      const umbral = config.experiencia.umbrales[String(uAntes.rank + 1)];
      const pd = despues.pendiente;
      const rangoNuevo =
        propios.flatMap((e) => (e.tipo === "ascenso" ? [e.rango] : []))[0] ??
        (pd?.fase === "ascenso" && pd.unidad === key ? pd.rangoNuevo : null);
      lineas.push({
        id: `experiencia-${key}`,
        clase: "experiencia",
        icono: "ui.recurso.exp",
        texto: `${n}: Experiencia ${uAntes.experiencia} → ${total}${umbral !== undefined ? `/${umbral}` : ""} (+${exp})${rangoNuevo !== null ? ` · ¡Ascenso a rango ${rangoNuevo}!` : ""}.`,
        tono: "bueno",
        unidad: key,
        leer: false,
      });
    }
    for (const e of propios) {
      if (e.tipo === "afliccionRecibida") {
        const a = afliccion(e.afliccionId);
        lineas.push({
          id: `afliccion-${key}-${e.afliccionId}`,
          clase: "afliccion",
          icono: "ui.recurso.afliccion",
          texto: `${n} sufre ${a?.name ?? e.afliccionId}${a?.description ? `: ${a.description}` : ""} (dura ${e.restantes} ${e.restantes === 1 ? "batalla ganada" : "batallas ganadas"}).`,
          tono: "malo",
          unidad: key,
          leer: true,
        });
      } else if (e.tipo === "afliccionPasada") {
        lineas.push({
          id: `afliccion-pasada-${key}-${e.afliccionId}`,
          clase: "afliccion",
          icono: "ui.recurso.afliccion",
          texto: `A ${n} se le pasa ${afliccion(e.afliccionId)?.name ?? e.afliccionId}.`,
          tono: "bueno",
          unidad: key,
          leer: false,
        });
      } else if (e.tipo === "cicatrizRecibida") {
        const c = config.caidas.cicatrices.find((x) => x.id === e.cicatrizId);
        lineas.push({
          id: `cicatriz-${key}-${e.cicatrizId}`,
          clase: "cicatriz",
          icono: "ui.recurso.cicatriz",
          texto: `${n} se lleva una cicatriz: ${c?.name ?? e.cicatrizId}${e.attr ? ` (−1 ${e.attr}, permanente)` : ""}.`,
          tono: "malo",
          unidad: key,
          leer: true,
        });
      } else if (e.tipo === "cicatrizQuitada") {
        const c = config.caidas.cicatrices.find((x) => x.id === e.cicatrizId);
        lineas.push({
          id: `cicatriz-quitada-${key}-${e.cicatrizId}`,
          clase: "cicatriz",
          icono: "ui.recurso.cicatriz",
          texto: `A ${n} se le quita la cicatriz ${c?.name ?? e.cicatrizId}.`,
          tono: "bueno",
          unidad: key,
          leer: false,
        });
      } else if (e.tipo === "unidadMuerta") {
        lineas.push({
          id: `muerte-${key}`,
          clase: "muerte",
          icono: "ui.recurso.muerte",
          texto: `${e.nombre} ha muerto y deja la compañía.`,
          tono: "malo",
          unidad: key,
          leer: true,
        });
      } else if (e.tipo === "ensenanzaAprendida") {
        lineas.push({
          id: `ensenanza-${key}-${e.id}`,
          clase: "ensenanza",
          icono: "ui.senda.ensenanza",
          texto: `${n} aprende ${nombreEnsenanza(ctx, config, e.id)}.`,
          tono: "bueno",
          unidad: key,
          leer: false,
        });
      } else if (e.tipo === "atributoSubido") {
        lineas.push({
          id: `atributo-${key}-${e.attr}-${lineas.length}`,
          clase: "atributo",
          icono: "ui.recurso.rango",
          texto: `${n}: +1 ${e.attr}.`,
          tono: "bueno",
          unidad: key,
          leer: false,
        });
      } else if (e.tipo === "ascenso") {
        lineas.push({
          id: `ascenso-${key}`,
          clase: "ascenso",
          icono: "ui.recurso.rango",
          texto: `${n} asciende a rango ${e.rango}.`,
          tono: "bueno",
          unidad: key,
          leer: false,
        });
      }
    }
  }

  // 7. Modificador fijado para la batalla siguiente (A-06).
  for (const e of eventos) {
    if (e.tipo !== "modificadorFijado") continue;
    const m = config.modificadores.find((x) => x.id === e.id);
    lineas.push({
      id: `modificador-${e.id}`,
      clase: "modificador",
      icono: "ui.senda.batalla",
      texto: `Próxima batalla: ${m?.name ?? e.id}${m?.description ? ` — ${m.description}` : ""}`,
      tono: "neutro",
      leer: false,
    });
  }

  const pe = antes.pendiente;
  const encuentro =
    pe?.fase === "encrucijada"
      ? config.encuentros.find((x) => x.id === pe.encuentroId)?.name
      : pe?.fase === "malEncuentro"
        ? config.malosEncuentros.lista.find((x) => x.id === pe.encuentroId)?.name
        : undefined;
  return cerrar(encuentro ?? TITULO[action.type], lineas, eventos);
}
