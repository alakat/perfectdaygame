/**
 * La Senda (ESP-008, ESP-009 §3.1): esquema Zod y tipos de los datos del modo roguelite (`data/senda.json`).
 * Solo valida la FORMA y la coherencia interna; que los ids de unidad, clase, arma, hechizo, apoyo y perfil
 * existan en el catálogo lo comprueba `createRun` de packages/senda (CONFIG_INVALIDA). DEC-054, DEC-055, DEC-059.
 */
import { z } from "zod";
import { ATTRS, type Attr } from "./types";

export type ActoId = "marca" | "paso" | "ciudadela"; // La Marca, El Paso, La Ciudadela
export type TipoParada = "batalla" | "elite" | "jefe" | "encrucijada" | "campamento" | "mercado";
export type TipoEnsenanza = "arma" | "hechizo" | "apoyo";
export type Franja = "alba" | "dia" | "ocaso" | "noche";
export type Luz = "dia" | "crepusculo" | "noche";
export type Afinidad = "diurna" | "nocturna" | "crepuscular" | "neutra";
export type ClaseReliquia = "reliquia" | "pacto" | "maldicion";
export type TipoDescanso = "alto" | "acamparAlba" | "acamparOcaso";
/** Unidad en datos: un id del catálogo o "azar" (se sortea con la subsemilla del uso). */
export interface UnidadRef {
  readonly unitId: string;
  readonly rank: number;
}

/** Ajuste de un atributo según la luz de la batalla. `attr: "propio"` es el atributo de luz de la unidad. */
export interface AjusteLuz {
  readonly luz: Luz;
  readonly attr: Attr | "propio";
  readonly delta: number;
}
/** Afinidad de luz de una unidad o de una clase de unidad. `attr` es su atributo de luz (null en la neutra). */
export interface AfinidadDef {
  readonly afinidad: Afinidad;
  readonly attr: Attr | null;
}

export interface SendaConfig {
  readonly version: 1;
  readonly reloj: {
    readonly inicio: number;
    readonly franjas: readonly { readonly id: Franja; readonly desde: number; readonly luz: Luz }[];
    /** Minutos del reloj de la senda por cada UT del reloj de partida (DEC-055). Se calibra: nunca se da por 1. */
    readonly minutosPorUT: number;
    readonly marchas: readonly number[];
    readonly marchaMin: number;
    readonly plazo: number;
    readonly recargoPorHora: number;
    readonly recargoMax: number;
    readonly vigilia: { readonly horas: number; readonly afliccion: string };
    readonly diaPerfecto: { readonly batallas: number; readonly provisiones: number };
  };
  readonly luz: {
    readonly reglas: Readonly<Record<Afinidad, readonly AjusteLuz[]>>;
    readonly porUnidad: Readonly<Record<string, AfinidadDef>>;
    readonly porClase: Readonly<Record<string, AfinidadDef>>;
    readonly pesoNocturnoRival: number;
    readonly alcanceNoche: { readonly desde: number; readonly delta: number };
  };
  readonly compania: {
    readonly max: number;
    readonly despliegueMax: number;
    readonly maxPorClase: number;
    readonly maxHeroes: number;
    readonly rangoHeroe: number;
    readonly provisionesBase: number;
  };
  readonly companias: readonly {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly units: readonly UnidadRef[];
    readonly desbloqueo?: string;
  }[];
  readonly actos: readonly {
    readonly id: ActoId;
    readonly name: string;
    readonly etapas: number;
    readonly rangoMaxRival: number;
  }[];
  readonly generador: {
    readonly paradasPorEtapa: readonly [number, number];
    readonly pesos: Readonly<
      Record<"batalla" | "elite" | "encrucijada" | "campamento" | "mercado", number>
    >;
    readonly probModificador: number;
  };
  readonly rivales: {
    readonly presupuestoBase: number;
    readonly presupuestoPorParada: number;
    readonly multElite: number;
    readonly candidatos: number;
    readonly perfilBatalla: string;
    readonly nombreBatalla: string;
    readonly reglas: {
      readonly minUnits: number;
      readonly maxUnits: number;
      readonly maxPerClass: number;
    };
    readonly elites: readonly {
      readonly id: string;
      readonly name: string;
      readonly profileId: string;
      readonly units: readonly string[];
    }[];
    readonly jefes: { readonly rangoExtra: number; readonly mult: number };
    readonly jefeFinal: {
      readonly name: string;
      readonly profileId: string;
      readonly mult: number;
      readonly units: readonly { readonly unitId: string; readonly rank: number }[];
    };
  };
  readonly caidas: {
    readonly pvRetorno: number;
    readonly umbralMalherida: number;
    readonly maxCicatrices: number;
    readonly cicatrices: readonly {
      readonly id: string;
      readonly name: string;
      readonly attr: Attr;
      readonly delta: number;
    }[];
  };
  readonly galones: {
    readonly porBatalla: number;
    readonly masValiosa: number;
    readonly eliteOJefe: number;
    readonly umbrales: Readonly<Record<string, number>>;
  };
  readonly economia: {
    readonly batalla: number;
    readonly elite: number;
    readonly jefe: number;
    readonly rapidezUtReferencia: number;
    readonly rapidezPaso: number;
    readonly rapidezMax: number;
  };
  readonly descansos: {
    readonly multPrecio: number;
    readonly alto: {
      readonly minutos: number;
      readonly cura: number;
      readonly costePorUnidad: number;
    };
    readonly acampar: {
      readonly cura: number;
      readonly costePorUnidad: number;
      readonly minimoMinutos: number;
      readonly hastaAlba: number;
      readonly hastaOcaso: number;
    };
    readonly campamento: {
      readonly factorCoste: number;
      readonly quitaAflicciones: number;
      readonly entrenar: {
        readonly minutos: number;
        readonly coste: number;
        readonly galones: number;
      };
    };
  };
  readonly botin: { readonly opciones: number; readonly tabla: readonly BotinDef[] };
  readonly recompensaElite: { readonly reliquias: number; readonly pactos: number };
  readonly recompensaJefe: {
    readonly reliquias: number;
    readonly pactos: number;
    readonly cura: number;
    readonly quitaMaldiciones: number;
  };
  readonly mercado: {
    readonly multPrecio: number;
    readonly reclutas: {
      readonly ofertas: number;
      readonly rangos: Readonly<Record<ActoId, readonly number[]>>;
    };
    readonly reliquias: {
      readonly ofertas: number;
      readonly precioMin: number;
      readonly precioMax: number;
    };
    readonly ensenanzas: {
      readonly ofertas: number;
      readonly arma: number;
      readonly hechizo: number;
      readonly apoyo: number;
      readonly recargoLuz: number;
    };
    readonly curar: number;
    readonly quitarAfliccion: number;
    readonly quitarMaldicion: number;
    readonly quitarCicatriz: number;
  };
  readonly reliquias: { readonly maxMaldiciones: number; readonly lista: readonly ReliquiaDef[] };
  readonly aflicciones: { readonly maxPorUnidad: number; readonly lista: readonly AfliccionDef[] };
  readonly encuentros: readonly EncuentroDef[];
  readonly malosEncuentros: {
    readonly probMarchaNocturna: number;
    readonly probAlRaso: number;
    readonly maxPorActo: number;
    readonly lista: readonly MalEncuentroDef[];
  };
  readonly modificadores: readonly ModificadorDef[];
  readonly ensenanzas: { readonly accionesMax: number; readonly deLuz: readonly EnsenanzaLuzDef[] };
  readonly puntuacion: Readonly<
    Record<
      | "batalla"
      | "elite"
      | "jefe"
      | "diaPerfecto"
      | "horaDeMargen"
      | "horasDeMargenMax"
      | "unidadViva"
      | "cicatriz"
      | "maldicion"
      | "muerte",
      number
    >
  >;
  readonly nombres: readonly string[];
  readonly ascensiones: readonly AscensionDef[];
  readonly desbloqueos: readonly DesbloqueoDef[];
}

export interface BotinDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly peso: number;
  readonly efectos: readonly Efecto[];
}
export interface ReliquiaDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly clase: ClaseReliquia;
  readonly familia: "atributos" | "curacion" | "economia" | "galones" | "luz" | "reloj";
  readonly efectos: readonly EfectoReliquia[];
}
export interface AfliccionDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly duracion: number;
  readonly efecto: EfectoAfliccion;
}
export type EfectoAfliccion =
  | { readonly kind: "atributo"; readonly attr: Attr; readonly delta: number; readonly luz?: Luz }
  | { readonly kind: "pvInicial"; readonly factor: number }
  | { readonly kind: "sinGalones" };
export interface EncuentroDef {
  readonly id: string;
  readonly name: string;
  readonly texto: string;
  readonly opciones: readonly {
    readonly id: string;
    readonly texto: string;
    readonly coste?: { readonly provisiones: number };
    readonly efectos: readonly Efecto[];
  }[];
}
export interface MalEncuentroDef extends EncuentroDef {
  readonly cuando: readonly ("marcha" | "acampada")[];
}
export interface ModificadorDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly peso: number;
  readonly efectos: readonly EfectoModificador[];
}
export type EfectoModificador =
  | {
      readonly kind: "atributo";
      readonly bando: "compania" | "rival" | "ambos";
      readonly attr: Attr;
      readonly delta: number;
    }
  | {
      readonly kind: "pvInicial";
      readonly bando: "compania" | "rival" | "ambos";
      readonly factor: number;
    }
  | { readonly kind: "refuerzo"; readonly unidades: number; readonly rank: number };
export interface EnsenanzaLuzDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly tipo: TipoEnsenanza;
  readonly baseId: string;
  readonly porLuz: Readonly<Partial<Record<Luz, AjusteEnsenanza>>>;
}
export interface AjusteEnsenanza {
  readonly fuerza?: number;
  readonly alcance?: number;
  readonly pmFactor?: number;
  readonly efectoFactor?: number;
  readonly modificadoresFactor?: number;
}
export interface AscensionDef {
  readonly nivel: number;
  readonly name: string;
  readonly description: string;
  readonly ajustes: readonly {
    readonly ruta: string;
    readonly op: "sumar" | "multiplicar" | "fijar";
    readonly valor: number;
  }[];
}
export interface DesbloqueoDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly hito:
    | { readonly kind: "actoTerminado"; readonly acto: ActoId }
    | {
        readonly kind: "victoria";
        readonly ascension?: number;
        readonly companyId?: string;
        readonly sinLuz?: Luz;
      };
  readonly otorga:
    | { readonly kind: "compania"; readonly id: string }
    | { readonly kind: "ascension"; readonly nivel: number }
    | { readonly kind: "estandarte"; readonly companyId: string };
}

export type Efecto =
  | { kind: "provisiones"; cantidad: number }
  | { kind: "reloj"; minutos: number }
  | { kind: "curar"; fraccion: number; a: "todas" | "elegida" | "azar" }
  | { kind: "herir"; fraccion: number; a: "todas" | "elegida" | "azar" }
  | { kind: "galones"; cantidad: number; a: "elegida" | "todas" }
  | { kind: "cicatriz"; accion: "quitar" | "poner"; a: "elegida" | "azar" }
  | { kind: "afliccion"; accion: "poner"; id: string; a: "elegida" | "azar" | "todas" }
  | { kind: "afliccion"; accion: "quitar"; a: "elegida" | "azar" | "todas" }
  | { kind: "reliquia"; id: string }
  | { kind: "pacto"; id: string }
  | { kind: "maldicion"; accion: "poner"; id: string }
  | { kind: "maldicion"; accion: "quitar" }
  | { kind: "reclutar"; unidad: UnidadRef; cicatrices?: number }
  | { kind: "modificadorSiguiente"; id: string }
  | { kind: "marchaSiguiente"; factor: number }
  | { kind: "descansoSinCura" }
  | { kind: "azar"; prob: number; si: readonly Efecto[]; no: readonly Efecto[] }
  | { kind: "ensenanza"; tipo: TipoEnsenanza | "azar"; id: string };

export type EfectoReliquia =
  | {
      kind: "atributo";
      attr: Attr;
      delta: number;
      filtro: FiltroUnidad;
      bando?: "compania" | "rival";
      luz?: Luz;
    }
  | { kind: "sinPenaDeLuz"; afinidad: Afinidad }
  | { kind: "curaTrasBatalla"; fraccion: number }
  | { kind: "pvRetorno"; fraccion: number }
  | { kind: "provisionesPorBatalla"; cantidad: number }
  | { kind: "galonesMasValiosa"; cantidad: number }
  | { kind: "costeDescanso"; factor: number }
  | { kind: "curaDescanso"; factor: number }
  | { kind: "costeCurar"; factor: number }
  | { kind: "marcha"; minutos: number; factor: number }
  | { kind: "minutosPorUT"; factor: number }
  | { kind: "herirPorMarcha"; fraccion: number }
  | { kind: "sinRiesgoAlRaso" };

export type FiltroUnidad =
  | { kind: "todas" }
  | { kind: "clases"; classIds: readonly string[] }
  | { kind: "rangoMin"; rank: number }
  | { kind: "rangoMax"; rank: number }
  | { kind: "atributoMax"; attr: Attr; valor: number }
  | { kind: "conHechizo" };

// ── Esquema Zod ─────────────────────────────────────────────────────────────────────────────────

const attr = z.enum(ATTRS);
const luz = z.enum(["dia", "crepusculo", "noche"]);
const afinidad = z.enum(["diurna", "nocturna", "crepuscular", "neutra"]);
const actoId = z.enum(["marca", "paso", "ciudadela"]);
const id = z.string().min(1).max(80);
const texto = z.string().trim().min(1).max(400);
const num = z.number().finite();
const nonNeg = num.min(0);
const pos = num.gt(0);
const int = z.number().int();
const fraccion = num.min(0).max(1);
const minutoDelDia = int.min(0).max(1439);
const objetivo3 = z.enum(["todas", "elegida", "azar"]);
const unidadRef = z.strictObject({ unitId: id, rank: int.min(1).max(6) });

const efecto: z.ZodType = z.lazy(() =>
  z.union([
    z.strictObject({ kind: z.literal("provisiones"), cantidad: int }),
    z.strictObject({ kind: z.literal("reloj"), minutos: int.min(1) }),
    z.strictObject({ kind: z.literal("curar"), fraccion: pos.max(1), a: objetivo3 }),
    z.strictObject({ kind: z.literal("herir"), fraccion: pos.max(1), a: objetivo3 }),
    z.strictObject({
      kind: z.literal("galones"),
      cantidad: int.min(1),
      a: z.enum(["elegida", "todas"]),
    }),
    z.strictObject({
      kind: z.literal("cicatriz"),
      accion: z.enum(["quitar", "poner"]),
      a: z.enum(["elegida", "azar"]),
    }),
    z.strictObject({ kind: z.literal("afliccion"), accion: z.literal("poner"), id, a: objetivo3 }),
    z.strictObject({ kind: z.literal("afliccion"), accion: z.literal("quitar"), a: objetivo3 }),
    z.strictObject({ kind: z.literal("reliquia"), id }),
    z.strictObject({ kind: z.literal("pacto"), id }),
    z.strictObject({ kind: z.literal("maldicion"), accion: z.literal("poner"), id }),
    z.strictObject({ kind: z.literal("maldicion"), accion: z.literal("quitar") }),
    z.strictObject({
      kind: z.literal("reclutar"),
      unidad: unidadRef,
      cicatrices: int.min(0).max(5).optional(),
    }),
    z.strictObject({ kind: z.literal("modificadorSiguiente"), id }),
    z.strictObject({ kind: z.literal("marchaSiguiente"), factor: pos }),
    z.strictObject({ kind: z.literal("descansoSinCura") }),
    z.strictObject({
      kind: z.literal("azar"),
      prob: num,
      si: z.array(efecto),
      no: z.array(efecto),
    }),
    z.strictObject({
      kind: z.literal("ensenanza"),
      tipo: z.enum(["arma", "hechizo", "apoyo", "azar"]),
      id,
    }),
  ]),
);

const filtro = z.union([
  z.strictObject({ kind: z.literal("todas") }),
  z.strictObject({ kind: z.literal("clases"), classIds: z.array(id).min(1) }),
  z.strictObject({ kind: z.literal("rangoMin"), rank: int.min(1) }),
  z.strictObject({ kind: z.literal("rangoMax"), rank: int.min(1) }),
  z.strictObject({ kind: z.literal("atributoMax"), attr, valor: int }),
  z.strictObject({ kind: z.literal("conHechizo") }),
]);

// Validación 5 (ESP-009 §3.1): `bando` y `luz` solo existen en el efecto `atributo`.
const efectoReliquia = z.union([
  z.strictObject({
    kind: z.literal("atributo"),
    attr,
    delta: int,
    filtro,
    bando: z.enum(["compania", "rival"]).optional(),
    luz: luz.optional(),
  }),
  z.strictObject({ kind: z.literal("sinPenaDeLuz"), afinidad }),
  z.strictObject({ kind: z.literal("curaTrasBatalla"), fraccion: pos.max(1) }),
  z.strictObject({ kind: z.literal("pvRetorno"), fraccion: pos.max(1) }),
  z.strictObject({ kind: z.literal("provisionesPorBatalla"), cantidad: int }),
  z.strictObject({ kind: z.literal("galonesMasValiosa"), cantidad: int.min(0) }),
  z.strictObject({ kind: z.literal("costeDescanso"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("curaDescanso"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("costeCurar"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("marcha"), minutos: int, factor: pos }),
  z.strictObject({ kind: z.literal("minutosPorUT"), factor: pos }),
  z.strictObject({ kind: z.literal("herirPorMarcha"), fraccion: pos.max(1) }),
  z.strictObject({ kind: z.literal("sinRiesgoAlRaso") }),
]);

const efectoAfliccion = z.union([
  z.strictObject({ kind: z.literal("atributo"), attr, delta: int, luz: luz.optional() }),
  z.strictObject({ kind: z.literal("pvInicial"), factor: pos.max(1) }),
  z.strictObject({ kind: z.literal("sinGalones") }),
]);

const bando3 = z.enum(["compania", "rival", "ambos"]);
const efectoModificador = z.union([
  z.strictObject({ kind: z.literal("atributo"), bando: bando3, attr, delta: int }),
  z.strictObject({ kind: z.literal("pvInicial"), bando: bando3, factor: pos }),
  z.strictObject({ kind: z.literal("refuerzo"), unidades: int.min(1), rank: int.min(1).max(6) }),
]);

const opcion = z.strictObject({
  id,
  texto,
  coste: z.strictObject({ provisiones: int.min(0) }).optional(),
  efectos: z.array(efecto),
});
const encuentroShape = { id, name: texto, texto, opciones: z.array(opcion).min(1).max(3) };
const encuentro = z.strictObject(encuentroShape);
const malEncuentro = z.strictObject({
  ...encuentroShape,
  cuando: z.array(z.enum(["marcha", "acampada"])).min(1),
});

const ajusteLuz = z.strictObject({ luz, attr: z.union([attr, z.literal("propio")]), delta: int });
const afinidadDef = z.strictObject({ afinidad, attr: attr.nullable() });
const ajusteEnsenanza = z.strictObject({
  fuerza: int.optional(),
  alcance: int.optional(),
  pmFactor: pos.optional(),
  efectoFactor: pos.optional(),
  modificadoresFactor: pos.optional(),
});

export const sendaConfigSchema = z.strictObject({
  version: z.literal(1),
  reloj: z.strictObject({
    inicio: int.min(0),
    franjas: z
      .array(
        z.strictObject({
          id: z.enum(["alba", "dia", "ocaso", "noche"]),
          desde: minutoDelDia,
          luz,
        }),
      )
      .min(1),
    minutosPorUT: pos,
    marchas: z.array(int.min(1)).min(1),
    marchaMin: int.min(1),
    plazo: int.min(1),
    recargoPorHora: nonNeg,
    recargoMax: nonNeg,
    vigilia: z.strictObject({ horas: pos, afliccion: id }),
    diaPerfecto: z.strictObject({ batallas: int.min(0), provisiones: int.min(0) }),
  }),
  luz: z.strictObject({
    reglas: z.strictObject({
      diurna: z.array(ajusteLuz),
      nocturna: z.array(ajusteLuz),
      crepuscular: z.array(ajusteLuz),
      neutra: z.array(ajusteLuz),
    }),
    porUnidad: z.record(id, afinidadDef),
    porClase: z.record(id, afinidadDef),
    pesoNocturnoRival: nonNeg,
    alcanceNoche: z.strictObject({ desde: int.min(0), delta: int }),
  }),
  compania: z.strictObject({
    max: int.min(1),
    despliegueMax: int.min(1),
    maxPorClase: int.min(1),
    maxHeroes: int.min(0),
    rangoHeroe: int.min(1).max(6),
    provisionesBase: int.min(0),
  }),
  companias: z
    .array(
      z.strictObject({
        id,
        name: texto,
        description: texto,
        units: z.array(unidadRef).min(1),
        desbloqueo: id.optional(),
      }),
    )
    .min(1),
  actos: z
    .array(
      z.strictObject({
        id: actoId,
        name: texto,
        etapas: int.min(1),
        rangoMaxRival: int.min(1).max(6),
      }),
    )
    .min(1),
  generador: z.strictObject({
    paradasPorEtapa: z.tuple([int.min(1), int.min(1)]),
    pesos: z.strictObject({
      batalla: nonNeg,
      elite: nonNeg,
      encrucijada: nonNeg,
      campamento: nonNeg,
      mercado: nonNeg,
    }),
    probModificador: fraccion,
  }),
  rivales: z.strictObject({
    presupuestoBase: int.min(1),
    presupuestoPorParada: int.min(0),
    multElite: pos,
    candidatos: int.min(1),
    perfilBatalla: id,
    nombreBatalla: texto,
    reglas: z.strictObject({
      minUnits: int.min(1),
      maxUnits: int.min(1),
      maxPerClass: int.min(1),
    }),
    elites: z.array(z.strictObject({ id, name: texto, profileId: id, units: z.array(id).min(1) })),
    jefes: z.strictObject({ rangoExtra: int.min(0), mult: pos }),
    jefeFinal: z.strictObject({
      name: texto,
      profileId: id,
      mult: pos,
      units: z.array(unidadRef),
    }),
  }),
  caidas: z.strictObject({
    pvRetorno: pos.max(1),
    umbralMalherida: fraccion,
    maxCicatrices: int.min(0),
    cicatrices: z.array(z.strictObject({ id, name: texto, attr, delta: int })).min(1),
  }),
  galones: z.strictObject({
    porBatalla: int.min(0),
    masValiosa: int.min(0),
    eliteOJefe: int.min(0),
    umbrales: z.record(z.string().regex(/^[1-6]$/), int.min(0)),
  }),
  economia: z.strictObject({
    batalla: int.min(0),
    elite: int.min(0),
    jefe: int.min(0),
    rapidezUtReferencia: nonNeg,
    rapidezPaso: pos,
    rapidezMax: int.min(0),
  }),
  descansos: z.strictObject({
    multPrecio: nonNeg,
    alto: z.strictObject({ minutos: int.min(1), cura: fraccion, costePorUnidad: nonNeg }),
    acampar: z.strictObject({
      cura: fraccion,
      costePorUnidad: nonNeg,
      minimoMinutos: int.min(0),
      hastaAlba: minutoDelDia,
      hastaOcaso: minutoDelDia,
    }),
    campamento: z.strictObject({
      factorCoste: nonNeg,
      quitaAflicciones: int.min(0),
      entrenar: z.strictObject({ minutos: int.min(1), coste: nonNeg, galones: int.min(0) }),
    }),
  }),
  botin: z.strictObject({
    opciones: int.min(1),
    tabla: z
      .array(
        z.strictObject({
          id,
          name: texto,
          description: texto,
          peso: nonNeg,
          efectos: z.array(efecto),
        }),
      )
      .min(1),
  }),
  recompensaElite: z.strictObject({ reliquias: int.min(0), pactos: int.min(0) }),
  recompensaJefe: z.strictObject({
    reliquias: int.min(0),
    pactos: int.min(0),
    cura: fraccion,
    quitaMaldiciones: int.min(0),
  }),
  mercado: z.strictObject({
    multPrecio: nonNeg,
    reclutas: z.strictObject({
      ofertas: int.min(0),
      rangos: z.strictObject({
        marca: z.array(int.min(1).max(6)),
        paso: z.array(int.min(1).max(6)),
        ciudadela: z.array(int.min(1).max(6)),
      }),
    }),
    reliquias: z.strictObject({
      ofertas: int.min(0),
      precioMin: int.min(0),
      precioMax: int.min(0),
    }),
    ensenanzas: z.strictObject({
      ofertas: int.min(0),
      arma: int.min(0),
      hechizo: int.min(0),
      apoyo: int.min(0),
      recargoLuz: int.min(0),
    }),
    curar: int.min(0),
    quitarAfliccion: int.min(0),
    quitarMaldicion: int.min(0),
    quitarCicatriz: int.min(0),
  }),
  reliquias: z.strictObject({
    maxMaldiciones: int.min(0),
    lista: z.array(
      z.strictObject({
        id,
        name: texto,
        description: texto,
        clase: z.enum(["reliquia", "pacto", "maldicion"]),
        familia: z.enum(["atributos", "curacion", "economia", "galones", "luz", "reloj"]),
        efectos: z.array(efectoReliquia).min(1),
      }),
    ),
  }),
  aflicciones: z.strictObject({
    maxPorUnidad: int.min(0),
    lista: z.array(
      z.strictObject({
        id,
        name: texto,
        description: texto,
        duracion: int.min(1),
        efecto: efectoAfliccion,
      }),
    ),
  }),
  encuentros: z.array(encuentro),
  malosEncuentros: z.strictObject({
    probMarchaNocturna: fraccion,
    probAlRaso: fraccion,
    maxPorActo: int.min(0),
    lista: z.array(malEncuentro),
  }),
  modificadores: z.array(
    z.strictObject({
      id,
      name: texto,
      description: texto,
      peso: nonNeg,
      efectos: z.array(efectoModificador).min(1),
    }),
  ),
  ensenanzas: z.strictObject({
    accionesMax: int.min(1),
    deLuz: z.array(
      z.strictObject({
        id: z.string().regex(/^luz\.[a-z0-9_]+$/),
        name: texto,
        description: texto,
        tipo: z.enum(["arma", "hechizo", "apoyo"]),
        baseId: id,
        porLuz: z.strictObject({
          dia: ajusteEnsenanza.optional(),
          crepusculo: ajusteEnsenanza.optional(),
          noche: ajusteEnsenanza.optional(),
        }),
      }),
    ),
  }),
  puntuacion: z.strictObject({
    batalla: int,
    elite: int,
    jefe: int,
    diaPerfecto: int,
    horaDeMargen: int,
    horasDeMargenMax: int.min(0),
    unidadViva: int,
    cicatriz: int,
    maldicion: int,
    muerte: int,
  }),
  nombres: z.array(z.string().trim().min(1).max(20)).min(1),
  ascensiones: z.array(
    z.strictObject({
      nivel: int.min(1),
      name: texto,
      description: texto,
      ajustes: z
        .array(
          z.strictObject({
            ruta: z.string().min(1),
            op: z.enum(["sumar", "multiplicar", "fijar"]),
            valor: num,
          }),
        )
        .min(1),
    }),
  ),
  desbloqueos: z.array(
    z.strictObject({
      id,
      name: texto,
      description: texto,
      hito: z.union([
        z.strictObject({ kind: z.literal("actoTerminado"), acto: actoId }),
        z.strictObject({
          kind: z.literal("victoria"),
          ascension: int.min(0).optional(),
          companyId: id.optional(),
          sinLuz: luz.optional(),
        }),
      ]),
      otorga: z.union([
        z.strictObject({ kind: z.literal("compania"), id }),
        z.strictObject({ kind: z.literal("ascension"), nivel: int.min(1) }),
        z.strictObject({ kind: z.literal("estandarte"), companyId: id }),
      ]),
    }),
  ),
});

// ── Validaciones semánticas (ESP-009 §3.1, 1 a 7) ───────────────────────────────────────────────

type Path = readonly (string | number)[];
const at = (p: Path) => p.join(".");

/** Recorre todos los efectos (también los anidados en `azar`) con su ruta y su profundidad de `azar`. */
function walkEfectos(
  list: readonly Efecto[],
  path: Path,
  fn: (e: Efecto, p: Path, depth: number) => void,
  depth = 0,
): void {
  list.forEach((e, i) => {
    const p = [...path, i];
    fn(e, p, depth);
    if (e.kind === "azar") {
      walkEfectos(e.si, [...p, "si"], fn, depth + 1);
      walkEfectos(e.no, [...p, "no"], fn, depth + 1);
    }
  });
}

function semanticErrors(c: SendaConfig): string[] {
  const errors: string[] = [];
  const err = (p: Path, msg: string) => errors.push(`${at(p)}: ${msg}`);

  // 1. Ids únicos en cada lista.
  const unique = <T>(list: readonly T[], key: (x: T) => string | number, path: Path) => {
    const seen = new Set<string | number>();
    list.forEach((x, i) => {
      const k = key(x);
      if (seen.has(k)) err([...path, i], `id repetido: ${k}`);
      seen.add(k);
    });
  };
  unique(c.reloj.franjas, (f) => f.id, ["reloj", "franjas"]);
  unique(c.companias, (x) => x.id, ["companias"]);
  unique(c.actos, (x) => x.id, ["actos"]);
  unique(c.rivales.elites, (x) => x.id, ["rivales", "elites"]);
  unique(c.caidas.cicatrices, (x) => x.id, ["caidas", "cicatrices"]);
  unique(c.botin.tabla, (x) => x.id, ["botin", "tabla"]);
  unique(c.reliquias.lista, (x) => x.id, ["reliquias", "lista"]);
  unique(c.aflicciones.lista, (x) => x.id, ["aflicciones", "lista"]);
  unique(c.encuentros, (x) => x.id, ["encuentros"]);
  unique(c.malosEncuentros.lista, (x) => x.id, ["malosEncuentros", "lista"]);
  unique(c.modificadores, (x) => x.id, ["modificadores"]);
  unique(c.ensenanzas.deLuz, (x) => x.id, ["ensenanzas", "deLuz"]);
  unique(c.ascensiones, (x) => x.nivel, ["ascensiones"]);
  unique(c.desbloqueos, (x) => x.id, ["desbloqueos"]);
  unique(c.nombres, (x) => x, ["nombres"]);
  c.encuentros.forEach((e, i) => unique(e.opciones, (o) => o.id, ["encuentros", i, "opciones"]));
  c.malosEncuentros.lista.forEach((e, i) =>
    unique(e.opciones, (o) => o.id, ["malosEncuentros", "lista", i, "opciones"]),
  );

  // 1. Referencias internas.
  const clase = new Map(c.reliquias.lista.map((r) => [r.id, r.clase]));
  const aflicciones = new Set(c.aflicciones.lista.map((a) => a.id));
  const modificadores = new Set(c.modificadores.map((m) => m.id));
  const deLuz = new Set(c.ensenanzas.deLuz.map((e) => e.id));
  const desbloqueos = new Set(c.desbloqueos.map((d) => d.id));
  const companias = new Set(c.companias.map((x) => x.id));
  if (!aflicciones.has(c.reloj.vigilia.afliccion)) {
    err(["reloj", "vigilia", "afliccion"], `aflicción inexistente: ${c.reloj.vigilia.afliccion}`);
  }
  c.companias.forEach((x, i) => {
    if (x.desbloqueo !== undefined && !desbloqueos.has(x.desbloqueo)) {
      err(["companias", i, "desbloqueo"], `desbloqueo inexistente: ${x.desbloqueo}`);
    }
  });
  c.desbloqueos.forEach((d, i) => {
    if (d.otorga.kind === "compania" && !companias.has(d.otorga.id)) {
      err(["desbloqueos", i, "otorga", "id"], `compañía inexistente: ${d.otorga.id}`);
    }
    if (d.otorga.kind === "estandarte" && !companias.has(d.otorga.companyId)) {
      err(["desbloqueos", i, "otorga", "companyId"], `compañía inexistente: ${d.otorga.companyId}`);
    }
    if (
      d.hito.kind === "victoria" &&
      d.hito.companyId !== undefined &&
      !companias.has(d.hito.companyId)
    ) {
      err(["desbloqueos", i, "hito", "companyId"], `compañía inexistente: ${d.hito.companyId}`);
    }
  });
  const checkRefs = (e: Efecto, p: Path) => {
    const relic = (want: ClaseReliquia, rid: string) => {
      if (rid === "azar") return;
      const k = clase.get(rid);
      if (k === undefined) err([...p, "id"], `reliquia inexistente: ${rid}`);
      else if (k !== want) err([...p, "id"], `${rid} es de clase ${k}, no ${want}`);
    };
    if (e.kind === "reliquia") relic("reliquia", e.id);
    if (e.kind === "pacto") relic("pacto", e.id);
    if (e.kind === "maldicion" && e.accion === "poner") relic("maldicion", e.id);
    if (
      e.kind === "afliccion" &&
      e.accion === "poner" &&
      e.id !== "azar" &&
      !aflicciones.has(e.id)
    ) {
      err([...p, "id"], `aflicción inexistente: ${e.id}`);
    }
    if (e.kind === "modificadorSiguiente" && !modificadores.has(e.id)) {
      err([...p, "id"], `modificador inexistente: ${e.id}`);
    }
    if (e.kind === "ensenanza" && e.id.startsWith("luz.") && !deLuz.has(e.id)) {
      err([...p, "id"], `enseñanza de luz inexistente: ${e.id}`);
    }
    // 7. `azar`: probabilidad entre 0 y 1.
    if (e.kind === "azar" && !(e.prob >= 0 && e.prob <= 1)) {
      err([...p, "prob"], `probabilidad fuera de [0, 1]: ${e.prob}`);
    }
  };
  const allOptions: { efectos: readonly Efecto[]; path: Path }[] = [
    ...c.botin.tabla.map((b, i) => ({
      efectos: b.efectos,
      path: ["botin", "tabla", i, "efectos"],
    })),
    ...c.encuentros.flatMap((e, i) =>
      e.opciones.map((o, j) => ({
        efectos: o.efectos,
        path: ["encuentros", i, "opciones", j, "efectos"],
      })),
    ),
    ...c.malosEncuentros.lista.flatMap((e, i) =>
      e.opciones.map((o, j) => ({
        efectos: o.efectos,
        path: ["malosEncuentros", "lista", i, "opciones", j, "efectos"],
      })),
    ),
  ];
  for (const o of allOptions) {
    walkEfectos(o.efectos, o.path, (e, p, depth) => {
      checkRefs(e, p);
      // 7. `azar` no se anida.
      if (e.kind === "azar" && depth > 0) err(p, "un efecto azar no puede ir dentro de otro");
    });
  }

  // 2. Rutas de ascensión y listas no vacías (las vacías ya las rechaza la forma).
  c.ascensiones.forEach((a, i) =>
    a.ajustes.forEach((aj, j) => {
      let v: unknown = c;
      for (const k of aj.ruta.split(".")) {
        v = v !== null && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined;
      }
      if (typeof v !== "number") {
        err(["ascensiones", i, "ajustes", j, "ruta"], `no apunta a un número: ${aj.ruta}`);
      }
    }),
  );

  // 3. Reloj.
  c.reloj.franjas.forEach((f, i) => {
    const prev = c.reloj.franjas[i - 1];
    if (prev && f.desde <= prev.desde) {
      err(
        ["reloj", "franjas", i, "desde"],
        "las franjas deben ir ordenadas por desde y sin repetir",
      );
    }
  });
  if (c.reloj.plazo <= c.reloj.inicio)
    err(["reloj", "plazo"], "el plazo debe ser posterior al inicio");

  // 4. Luz: ningún ajuste que dependa de la luz toca VIT; ningún modificador de atributo tampoco.
  for (const af of ["diurna", "nocturna", "crepuscular", "neutra"] as const) {
    c.luz.reglas[af].forEach((a, i) => {
      if (a.attr === "VIT")
        err(["luz", "reglas", af, i, "attr"], "un ajuste de luz no puede tocar VIT");
    });
  }
  for (const k of ["porUnidad", "porClase"] as const) {
    for (const [uid, def] of Object.entries(c.luz[k])) {
      if (def.attr === "VIT") err(["luz", k, uid, "attr"], "el atributo de luz no puede ser VIT");
    }
  }
  c.reliquias.lista.forEach((r, i) =>
    r.efectos.forEach((e, j) => {
      if (e.kind === "atributo" && e.luz !== undefined && e.attr === "VIT") {
        err(
          ["reliquias", "lista", i, "efectos", j, "attr"],
          "un efecto con luz no puede tocar VIT",
        );
      }
    }),
  );
  c.aflicciones.lista.forEach((a, i) => {
    if (a.efecto.kind === "atributo" && a.efecto.luz !== undefined && a.efecto.attr === "VIT") {
      err(["aflicciones", "lista", i, "efecto", "attr"], "un efecto con luz no puede tocar VIT");
    }
  });
  c.modificadores.forEach((m, i) =>
    m.efectos.forEach((e, j) => {
      if (e.kind === "atributo" && e.attr === "VIT") {
        err(
          ["modificadores", i, "efectos", j, "attr"],
          "un modificador no puede tocar VIT (usa pvInicial)",
        );
      }
    }),
  );

  // 6. Malos encuentros.
  const prohibidos = new Set([
    "cicatriz",
    "galones",
    "reclutar",
    "reliquia",
    "pacto",
    "ensenanza",
    "azar",
  ]);
  c.malosEncuentros.lista.forEach((m, i) => {
    const p: Path = ["malosEncuentros", "lista", i];
    if (m.opciones.length !== 2)
      err([...p, "opciones"], "un mal encuentro tiene exactamente 2 opciones");
    if (!m.opciones.some((o) => o.coste === undefined)) {
      err([...p, "opciones"], "al menos una opción debe ir sin coste");
    }
    m.opciones.forEach((o, j) =>
      o.efectos.forEach((e, k) => {
        if (prohibidos.has(e.kind)) {
          err(
            [...p, "opciones", j, "efectos", k, "kind"],
            `efecto no permitido en un mal encuentro: ${e.kind}`,
          );
        }
        if (
          e.kind === "descansoSinCura" &&
          !(m.cuando.length === 1 && m.cuando[0] === "acampada")
        ) {
          err(
            [...p, "opciones", j, "efectos", k, "kind"],
            "descansoSinCura solo vale con cuando [acampada]",
          );
        }
      }),
    );
  });
  // descansoSinCura fuera de un mal encuentro tampoco vale.
  for (const o of allOptions) {
    if (o.path[0] === "malosEncuentros") continue;
    walkEfectos(o.efectos, o.path, (e, p) => {
      if (e.kind === "descansoSinCura") err(p, "descansoSinCura solo vale en malos encuentros");
    });
  }
  return errors;
}

/** Valida `senda.json`: forma y las 7 validaciones de ESP-009 §3.1. Nunca lanza. */
export function parseSendaConfig(
  raw: unknown,
): { ok: true; config: SendaConfig } | { ok: false; errors: readonly string[] } {
  const r = sendaConfigSchema.safeParse(raw);
  if (!r.success) {
    return {
      ok: false,
      errors: r.error.issues.map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`),
    };
  }
  const config = r.data as unknown as SendaConfig;
  const errors = semanticErrors(config);
  return errors.length > 0 ? { ok: false, errors } : { ok: true, config };
}
