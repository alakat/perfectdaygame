/**
 * Texto en español de los efectos de La Senda (ESP-009 §3.1, vocabulario cerrado): opciones de encrucijada,
 * botín, reliquias, pactos y maldiciones. Solo da formato a lo que trae el núcleo en `pendiente` y en la
 * configuración; no decide nada. El coste siempre a la vista (ESP-008 §11.3). Tiempo en tramos y «Experiencia»
 * (ESP-012 §4.1). DEC-060, DEC-061, DEC-065.
 */
import type {
  ClaseReliquia,
  Efecto,
  EfectoReliquia,
  FiltroUnidad,
  OpcionPendiente,
  ReliquiaDef,
  SendaConfig,
  SendaCtx,
} from "@perfectday/senda";
import { formatTramos, LUZ_TEXTO, pct } from "./format";

const QUIEN_BASE: Readonly<Record<"todas" | "elegida" | "azar", string>> = {
  todas: "toda la compañía",
  elegida: "la unidad que elijas",
  azar: "una unidad al azar",
};

/** «el doble», «la mitad» o «un 150 % de lo normal». */
const proporcion = (f: number): string =>
  f === 2 ? "el doble" : f === 0.5 ? "la mitad" : `un ${pct(f)} de lo normal`;

const signo = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

/** Nombre de una reliquia, pacto o maldición de la configuración. */
export function reliquiaDef(config: SendaConfig, id: string): ReliquiaDef | undefined {
  return config.reliquias.lista.find((r) => r.id === id);
}

export const CLASE_TEXTO: Readonly<Record<ClaseReliquia, string>> = {
  reliquia: "reliquia",
  pacto: "pacto",
  maldicion: "maldición",
};

/** Una frase por efecto: «+10 provisiones», «35 %: una maldición (Bolsa agujereada); si no: …». */
/**
 * `azar`: nombre de la unidad ya sorteada (en un mal encuentro, `pendiente.unidadAzar`); sin él, «una unidad al
 * azar».
 */
export function describirEfecto(ctx: SendaCtx, e: Efecto, azar?: string): string {
  const QUIEN: Readonly<Record<"todas" | "elegida" | "azar", string>> = {
    ...QUIEN_BASE,
    ...(azar ? { azar } : {}),
  };
  const config = ctx.config;
  switch (e.kind) {
    case "provisiones":
      return `${signo(e.cantidad)} provisiones`;
    case "reloj":
      return `+${formatTramos(e.tramos)} en el reloj de la senda`;
    case "curar":
      return `cura un ${pct(e.fraccion)} de sus PV a ${QUIEN[e.a]}`;
    case "herir":
      return `quita un ${pct(e.fraccion)} de sus PV a ${QUIEN[e.a]} (nunca por debajo de 1 PV)`;
    case "experiencia":
      return `${signo(e.cantidad)} de Experiencia a ${e.a === "todas" ? "cada unidad" : QUIEN[e.a]}`;
    case "cicatriz":
      return e.accion === "quitar"
        ? `quita la cicatriz más antigua a ${QUIEN[e.a]}`
        : `deja una cicatriz a ${QUIEN[e.a]}`;
    case "afliccion": {
      if (e.accion === "quitar") return `quita la aflicción más antigua a ${QUIEN[e.a]}`;
      const def = config.aflicciones.lista.find((a) => a.id === e.id);
      const que = def ? `la aflicción ${def.name}` : "una aflicción al azar";
      return `${que} para ${QUIEN[e.a]}`;
    }
    case "reliquia":
    case "pacto": {
      const def = reliquiaDef(config, e.id);
      const clase = e.kind === "reliquia" ? "la reliquia" : "el pacto";
      return def
        ? `${clase} ${def.name}: ${def.description}`
        : `${e.kind === "reliquia" ? "una reliquia" : "un pacto"} al azar`;
    }
    case "maldicion": {
      if (e.accion === "quitar") return "quita la maldición más antigua";
      const def = reliquiaDef(config, e.id);
      return def ? `la maldición ${def.name}: ${def.description}` : "una maldición al azar";
    }
    case "reclutar": {
      const nombre =
        e.unidad.unitId === "azar"
          ? "una unidad al azar"
          : (ctx.catalog.units[e.unidad.unitId]?.name ?? e.unidad.unitId);
      const cic = e.cicatrices ?? 0;
      return `se une ${nombre} de rango ${e.unidad.rank}${cic > 0 ? ` con ${cic} ${cic === 1 ? "cicatriz" : "cicatrices"}` : ""}`;
    }
    case "modificadorSiguiente": {
      const m = config.modificadores.find((x) => x.id === e.id);
      return `la siguiente batalla: ${m ? `${m.name} (${m.description})` : e.id}`;
    }
    case "marchaSiguiente":
      return e.factor === 0.5
        ? "la siguiente marcha dura la mitad"
        : `la siguiente marcha dura un ${pct(e.factor)} de lo normal`;
    case "descansoSinCura":
      return "este descanso no cura a nadie";
    case "azar": {
      const si = e.si.map((x) => describirEfecto(ctx, x, azar)).join(" y ") || "nada";
      const no = e.no.map((x) => describirEfecto(ctx, x, azar)).join(" y ") || "nada";
      return `${pct(e.prob)} de probabilidad de ${si}; si no, ${no}`;
    }
    case "ensenanza": {
      const tipo = e.tipo === "azar" ? "" : ` de ${e.tipo}`;
      if (e.id === "azar") return `una enseñanza${tipo} al azar para la unidad que elijas`;
      const luz = config.ensenanzas.deLuz.find((d) => d.id === e.id);
      const nombre =
        luz?.name ??
        ctx.catalog.weapons[e.id]?.name ??
        ctx.catalog.spells[e.id]?.name ??
        ctx.catalog.supports[e.id]?.name ??
        e.id;
      return `enseña ${nombre}${tipo}${luz ? " (enseñanza de luz)" : ""} a la unidad que elijas`;
    }
    default:
      return "";
  }
}

/** Coste de una opción en provisiones y en tramos del reloj de la senda; «sin coste» si no cuesta nada. */
export function describirCoste(o: Pick<OpcionPendiente, "coste">): string {
  const partes = [
    o.coste.provisiones > 0 ? `${o.coste.provisiones} provisiones` : null,
    o.coste.tramos > 0 ? formatTramos(o.coste.tramos) : null,
  ].filter((x): x is string => x !== null);
  return partes.length > 0 ? partes.join(" y ") : "sin coste";
}

function describirFiltro(ctx: SendaCtx, f: FiltroUnidad): string {
  switch (f.kind) {
    case "todas":
      return "todas tus unidades";
    case "clases":
      return f.classIds.map((c) => ctx.catalog.classes[c]?.name ?? c).join(", ");
    case "rangoMin":
      return `tus unidades de rango ${f.rank} o más`;
    case "rangoMax":
      return `tus unidades de rango ${f.rank} o menos`;
    case "atributoMax":
      return `tus unidades con ${f.attr} ${f.valor} o menos`;
    case "conHechizo":
      return "tus unidades con algún hechizo";
    default:
      return "";
  }
}

/** Una frase por efecto de reliquia, pacto o maldición (la ventaja y la contrapartida de un pacto, a la vista). */
export function describirEfectoReliquia(ctx: SendaCtx, e: EfectoReliquia): string {
  switch (e.kind) {
    case "atributo": {
      const quien = e.bando === "rival" ? "las unidades rivales" : describirFiltro(ctx, e.filtro);
      const cuando = e.luz ? ` en las batallas que empiezan con luz de ${LUZ_TEXTO[e.luz]}` : "";
      return `${e.attr} ${signo(e.delta)} a ${quien}${cuando}`;
    }
    case "sinPenaDeLuz":
      return `tus unidades de afinidad ${e.afinidad} no sufren su penalización de luz`;
    case "curaTrasBatalla":
      return `tras cada batalla ganada, toda la compañía recupera un ${pct(e.fraccion)} de sus PV`;
    case "pvRetorno":
      return `las unidades caídas vuelven con el ${pct(e.fraccion)} de sus PV`;
    case "provisionesPorBatalla":
      return `${signo(e.cantidad)} provisiones por batalla ganada`;
    case "experienciaMasValiosa":
      return `la unidad más valiosa gana ${e.cantidad} de Experiencia más`;
    case "costeDescanso":
      return `los descansos cuestan ${proporcion(e.factor)}`;
    case "curaDescanso":
      return `los descansos curan ${proporcion(e.factor)}`;
    case "costeCurar":
      return `curar en el mercado cuesta ${proporcion(e.factor)}`;
    case "marcha": {
      const partes = [
        e.tramos !== 0 ? `${e.tramos > 0 ? "+" : "−"}${formatTramos(Math.abs(e.tramos))}` : null,
        e.factor !== 1 ? `un ${pct(e.factor)} de su duración` : null,
      ].filter(Boolean);
      return `las marchas: ${partes.join(" y ")}`;
    }
    case "utPorTramo":
      return `cada tramo de batalla dura ${Math.abs(e.delta)} UT ${e.delta < 0 ? "menos" : "más"}: las batallas gastan ${e.delta < 0 ? "más" : "menos"} tramos`;
    case "tramosBatalla": {
      const partes = [
        e.gratis > 0 ? `${formatTramos(e.gratis)} menos` : null,
        e.extra > 0 ? `${formatTramos(e.extra)} más` : null,
      ].filter(Boolean);
      return `cada batalla gasta ${partes.join(" y ")} del reloj de la senda`;
    }
    case "plazas": {
      const n = Math.abs(e.delta);
      return `${signo(e.delta)} ${n === 1 ? "plaza" : "plazas"} de despliegue${e.solo === "jefe" ? " en las batallas contra jefes" : ""}`;
    }
    case "provisionesBatallaFactor":
      return `las provisiones de cada batalla ganada: ${proporcion(e.factor)}`;
    case "ultimoAliento":
      return "la primera unidad que cae en cada batalla ganada sobrevive con 1 PV";
    case "herirPorMarcha":
      return `cada marcha quita un ${pct(e.fraccion)} de sus PV a toda la compañía (nunca por debajo de 1 PV)`;
    case "sinRiesgoAlRaso":
      return "acampar al raso no tiene riesgo de mal encuentro";
    // DEC-141: efectos de las piezas nuevas de ESP-015 §9.
    case "precioMercado":
      // DEC-149: el porcentaje sale del factor del dato; la regla (dónde y cuándo se aplica) es del núcleo.
      return e.factor === 1
        ? "en el mercado cobran lo normal"
        : `en el mercado cobran un ${pct(Math.abs(1 - e.factor))} ${e.factor < 1 ? "menos" : "más"}`;
    case "quitaAfliccionTrasBatalla":
      return `tras cada batalla ganada, se quita ${e.cantidad === 1 ? "una aflicción" : `${e.cantidad} aflicciones`} a una unidad al azar`;
    case "afliccionAlEmpezar": {
      const nombre =
        ctx.config.aflicciones.lista.find((a) => a.id === e.afliccion)?.name ?? e.afliccion;
      const cuando = e.luz ? ` de ${LUZ_TEXTO[e.luz]}` : "";
      return `al empezar cada batalla${cuando}, una unidad tuya al azar recibe ${nombre}`;
    }
    case "sinCicatrices":
      return "tus unidades no reciben cicatrices negativas"; // DEC-149
    default:
      return "";
  }
}

/**
 * Icono de la biblioteca (`ui.*`) de lo que da o quita un efecto (ESP-011 §4 y §5.11; BRIEF-C, C2-07 y C2-10). Una
 * reliquia, pacto o maldición usa su propio icono si lo declara.
 */
export function iconoEfecto(config: SendaConfig, e: Efecto): string {
  switch (e.kind) {
    case "provisiones":
      return "ui.recurso.prov";
    case "reloj":
    case "marchaSiguiente":
      return "ui.tiempo.tramo";
    case "curar":
      return "ui.senda.curar";
    case "herir":
      return "ui.recurso.herida";
    case "experiencia":
      return "ui.recurso.exp";
    case "cicatriz":
      return "ui.recurso.cicatriz";
    case "afliccion":
      return "ui.recurso.afliccion";
    case "reliquia":
    case "pacto":
      return reliquiaDef(config, e.id)?.iconId ?? `ui.senda.${e.kind}`;
    case "maldicion":
      return (
        (e.accion === "poner" ? reliquiaDef(config, e.id)?.iconId : undefined) ??
        "ui.senda.maldicion"
      );
    case "reclutar":
      return "ui.senda.recluta";
    case "modificadorSiguiente":
      return "ui.combate.peligro";
    case "descansoSinCura":
      return "ui.tiempo.descanso";
    case "azar":
      return "ui.senda.cofre";
    case "ensenanza":
      return "ui.senda.ensenanza";
  }
}

/** Icono principal de una opción: el de su primer efecto o, sin efectos, el de su coste. */
export function iconoOpcion(
  config: SendaConfig,
  o: Pick<OpcionPendiente, "efectos" | "coste">,
): string {
  const e = o.efectos[0];
  if (e) return iconoEfecto(config, e);
  return o.coste.tramos > 0 ? "ui.tiempo.tramo" : "ui.recurso.prov";
}
