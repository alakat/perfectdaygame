/**
 * La Senda (ESP-008, ESP-009 §3.1): esquema Zod y tipos de los datos del modo roguelite (`data/senda.json`).
 * Solo valida la FORMA y la coherencia interna; que los ids de unidad, clase, arma, hechizo, apoyo y perfil
 * existan en el catálogo lo comprueba `createRun` de packages/senda (CONFIG_INVALIDA). DEC-054, DEC-059.
 * Versión 2 (ESP-012 §4.1): tramos (DEC-065), experiencia (DEC-066), catálogo de rivales y plantillas (DEC-067,
 * DEC-068), plazas (DEC-069) y modos (DEC-080).
 */
import { z } from "zod";
import { setNumbersByPath } from "./reglas";
import {
  ATTRS,
  type Attr,
  type Ruleset,
  type Spell,
  type StateDef,
  type Support,
  type Unit,
  type Weapon,
} from "./types";

export type ActoId = "marca" | "paso" | "ciudadela"; // La Marca, El Paso, La Ciudadela
export type TipoParada = "batalla" | "elite" | "jefe" | "encrucijada" | "campamento" | "mercado";
export type TipoEnsenanza = "arma" | "hechizo" | "apoyo";
export type Franja = "alba" | "dia" | "ocaso" | "noche";
export type Luz = "dia" | "crepusculo" | "noche";
export type Afinidad = "diurna" | "nocturna" | "crepuscular" | "neutra";
export type ClaseReliquia = "reliquia" | "pacto" | "maldicion";
/** Rareza de una reliquia (DEC-133, DEC-141). */
export type Tier = "C" | "B" | "A" | "S";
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

export type ModoSenda = "permanente" | "clasico";
export type DespliegueRival = "zona" | "flancos" | "dosBordes" | "adelantado";

/** Configuración v2 de La Senda (ESP-012 §4.1). El reloj cuenta tramos; no hay horas ni minutos. DEC-065. */
/** Límite de curaciones por acto (DEC-124). */
export interface CuracionesDef {
  /** Curaciones que cuentan, como mucho, en cada acto. */
  readonly maxPorActo: number;
  /** Campamentos en cualquier camino de un acto, [mínimo, máximo]: lo impone el generador. */
  readonly campamentosPorCamino: readonly [number, number];
  /** Qué cuenta como curación: "campamento", "descanso" o "botin.<id>". */
  readonly cuentan: readonly string[];
}

export interface SendaConfig {
  readonly version: 2;
  readonly reloj: {
    /** Tramos de cada franja. El día tiene 4 × tramosPorFranja tramos. */
    readonly tramosPorFranja: number;
    /** Siempre 4 entradas, en este orden: alba, dia, ocaso, noche. */
    readonly franjas: readonly { readonly id: Franja; readonly luz: Luz }[];
    /** UT del reloj de partida que gastan un tramo en batalla (DEC-065). */
    readonly utPorTramo: number;
    readonly utPorTramoMin: number;
    readonly tramosMinBatalla: number;
    readonly marchas: readonly number[];
    readonly marchaMin: number;
    // DEC-137: sin plazo, recargo ni vigilia.
    readonly diaPerfecto: {
      readonly batallas: number;
      readonly maxBajas: number;
      readonly provisiones: number;
    };
  };
  readonly luz: {
    readonly reglas: Readonly<Record<Afinidad, readonly AjusteLuz[]>>;
    readonly porUnidad: Readonly<Record<string, AfinidadDef>>;
    readonly porClase: Readonly<Record<string, AfinidadDef>>;
    /** «De noche se ve peor». `excluidas`: armas a las que no afecta (arco de sombras; ampliación de R2, N2-02). */
    readonly alcanceNoche: {
      readonly desde: number;
      readonly delta: number;
      readonly excluidas: readonly string[];
    };
    /**
     * Apoyos de luz del catálogo de rivales (ampliación de R2, N2-02): con una luz de `luces` el apoyo actúa; con
     * otra, `runCatalog` lo sustituye por su entrada `inactivo` (mismo id en la batalla).
     */
    readonly apoyosDeLuz: Readonly<
      Record<string, { readonly luces: readonly Luz[]; readonly inactivo: string }>
    >;
    /** Fracción extra de provisiones por batalla ganada de noche (R2, N2-09). */
    readonly botinNoche: number;
  };
  /** Modos de la senda (DEC-080). */
  readonly modos: {
    readonly porDefecto: ModoSenda;
    readonly muertePermanente: {
      readonly multPuntuacion: number;
      /** Reclutas que ofrece el campamento con muerte permanente (0 = ninguno). */
      readonly reclutaEnCampamento: number;
      readonly reclutasMinMercado: number;
    };
  };
  readonly compania: {
    readonly max: number;
    /** Plazas de despliegue (DEC-069). */
    readonly plazasIniciales: number;
    readonly plazasMax: number;
    readonly plazasMin: number;
    /** Precio de la plaza plazasIniciales+1, +2…; longitud = plazasMax − plazasIniciales. */
    readonly preciosPlaza: readonly number[];
    readonly multPrecioPlaza: number;
    readonly maxPorClase: number;
    readonly maxHeroes: number;
    readonly rangoHeroe: number;
    readonly provisionesBase: number;
    /**
     * Supervivencia de la compañía, solo en La Senda (DEC-083; ampliación del contrato en R3): la VIT de partida de
     * las unidades de la compañía es `min(10, max(vitMin, ceil(VIT × vitFactor)))` sobre la VIT base de su unidad del
     * catálogo (`companyCatalog`). Neutro: 1 y 1. No toca catalog.json, rules-core ni a los rivales.
     */
    readonly supervivencia: { readonly vitMin: number; readonly vitFactor: number };
  };
  readonly companias: readonly {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly units: readonly UnidadRef[];
    readonly desbloqueo?: string;
    readonly iconId?: string;
  }[];
  readonly actos: readonly {
    readonly id: ActoId;
    readonly name: string;
    readonly etapas: number;
    readonly rangoMaxRival: number;
    readonly iconId?: string;
  }[];
  readonly generador: {
    readonly paradasPorEtapa: readonly [number, number];
    readonly pesos: Readonly<
      Record<"batalla" | "elite" | "encrucijada" | "campamento" | "mercado", number>
    >;
    readonly probModificador: number;
  };
  /**
   * Límite de curaciones por acto (DEC-124, ola 7; definición PROVISIONAL pendiente de Miki). Ausente: sin límite.
   * `cuentan` dice qué es una curación: "campamento" (parada de campamento: el generador lo garantiza con
   * `campamentosPorCamino`), "descanso" (alto o acampada al raso) y "botin.<id>" (una opción de botín, p. ej. «Vendas»).
   */
  readonly curaciones?: CuracionesDef;
  readonly rivales: {
    readonly presupuestoBase: number;
    readonly presupuestoPorParada: number;
    /**
     * Curva del presupuesto por acto (DEC-125, ola 7): base + porActo[acto − 1] + porEtapa × (etapa − 1). Ausente:
     * la curva por parada global de DEC-072 (base + presupuestoPorParada × (parada − 1)).
     */
    readonly escalado?: { readonly porActo: readonly number[]; readonly porEtapa: number };
    /** Escalado del presupuesto por cada alba pasada desde el día 2 (R2, N2-04). */
    readonly escaladoPorDia: number;
    /**
     * Refuerzo diario de los rivales (P-03, DEC-097; ESP-013 §6). Solo está en la configuración si la pieza `p03`
     * del conjunto de reglas está activa (`applySendaRuleset` lo retira si no): ausente = sin refuerzo.
     */
    readonly refuerzoDiario?: RefuerzoDiarioDef;
    /** Por acto. */
    readonly unidadesMin: readonly number[];
    readonly unidadesMax: readonly number[];
    readonly maxPorClase: number;
    /**
     * Unidad de relleno (la morralla del catálogo de rivales): completa el mínimo de un asalto, sustituye a la cantera
     * vacía en las unidades extra y es la del modificador «refuerzo». Antes era `reloj.recargo.unidad` (DEC-137).
     */
    readonly unidadDeRelleno: string;
    /** Catálogo de rivales (DEC-067): entradas con la forma del catálogo resuelto del juego. */
    readonly catalogo: {
      readonly units: Readonly<Record<string, Unit>>;
      readonly weapons: Readonly<Record<string, Weapon>>;
      readonly spells: Readonly<Record<string, Spell>>;
      readonly supports: Readonly<Record<string, Support>>;
      readonly states: Readonly<Record<string, StateDef>>;
    };
    /** Plantillas de encuentro (DEC-068). */
    readonly plantillas: readonly PlantillaDef[];
    /** Unidades añadidas al primer asalto, por tipo de plantilla y acto (ESP-012 §4.4, regla 18). */
    readonly unidadesExtra: {
      readonly batalla: readonly number[];
      readonly elite: readonly number[];
      readonly jefe: readonly number[];
    };
    /** Rango mínimo de núcleo y relleno, por acto. */
    readonly rangoMin: readonly number[];
    readonly jefes: { readonly rangoExtra: number };
    readonly jefeFinal: { readonly asaltosExtra: number; readonly rangoGuardiaExtra: number };
    /** Rival tipo (ESP-012 §4.4, regla 16): id de la única unidad contra la que compara la interfaz, a rango 1. */
    readonly rivalTipo: string;
    readonly sentencia: {
      readonly spellId: string;
      readonly maxPorBatalla: number;
      readonly maxJefeFinal: number;
      readonly probElite: number;
      readonly probBatalla: number;
      /**
       * Dónde puede salir (ESP-010 §4.3, «Reglas de Sentencia»; ampliación de R2, N2-08): élites y jefes de acto
       * desde `actoMinElite`; batallas solo desde `actoMinBatalla` y solo en las plantillas `plantillasBatalla`.
       */
      readonly actoMinElite: number;
      readonly actoMinBatalla: number;
      readonly plantillasBatalla: readonly string[];
    };
    /** Enseñanzas de rival (R3): piezas de `catalogo` que la compañía puede aprender. */
    readonly ensenables: readonly {
      readonly id: string;
      readonly tipo: TipoEnsenanza;
      readonly recargo: number;
    }[];
    readonly ensenanzaDeRival: { readonly probBotin: number; readonly actoMercado: number };
  };
  /** Caídas: rigen solo en el modo clásico (DEC-056, DEC-080). */
  readonly caidas: {
    readonly pvRetorno: number;
    readonly umbralMalherida: number;
    readonly maxCicatrices: number;
    readonly cicatrices: readonly {
      readonly id: string;
      readonly name: string;
      readonly attr: Attr;
      readonly delta: number;
      readonly iconId?: string;
    }[];
  };
  /** Experiencia de las unidades (DEC-066). */
  readonly experiencia: {
    readonly porBatalla: number;
    readonly masValiosa: number;
    readonly elite: number;
    readonly jefe: number;
    readonly umbrales: Readonly<Record<string, number>>;
    /** Si true, también participa la portadora de un apoyo que cubrió a una aliada atacada (R3, N3-02). */
    readonly participaApoyo: boolean;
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
      readonly tramos: number;
      readonly cura: number;
      readonly costePorUnidad: number;
    };
    /** Una acampada de menos de `minimoTramos` cuenta como un alto. */
    readonly acampar: {
      readonly cura: number;
      readonly costePorUnidad: number;
      readonly minimoTramos: number;
    };
    readonly campamento: {
      readonly factorCoste: number;
      /** Cura de los descansos en una parada de campamento (DEC-124); ausente: la de `alto` y `acampar`. */
      readonly cura?: { readonly alto: number; readonly acampar: number };
      readonly quitaAflicciones: number;
      readonly entrenar: {
        readonly tramos: number;
        readonly coste: number;
        readonly experiencia: number;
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
  /** Sprite de las unidades del catálogo base que no declaran `spriteId` (ESP-012 §4.5, punto 2). */
  readonly sprites: Readonly<Record<string, string>>;
  /**
   * Ajustes de balance de unidades del catálogo base, solo en La Senda (DEC-085): unidad → atributo → cuánto se suma
   * a su atributo base (con suelo en 0) en los catálogos de la senda (`companyCatalog` y `rivalCatalog`). No toca
   * catalog.json, rules-core ni los demás modos. Omitido o vacío: sin ajustes.
   */
  readonly ajustesUnidad?: Readonly<Record<string, Readonly<Partial<Record<Attr, number>>>>>;
  readonly puntuacion: Readonly<
    Record<
      | "batalla"
      | "elite"
      | "jefe"
      | "diaPerfecto"
      | "unidadViva"
      | "cicatriz"
      | "maldicion"
      | "muerte"
      | "plazaSinComprar",
      number
    >
  >;
  readonly nombres: readonly string[];
  readonly ascensiones: readonly AscensionDef[];
  readonly desbloqueos: readonly DesbloqueoDef[];
}

/** Plantilla de encuentro (ESP-012 §4.1, DEC-068). */
export interface PlantillaDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly tipo: "batalla" | "elite" | "jefe" | "jefeFinal";
  /** Obligatoria en las de tipo "jefe": id de la élite de la que deriva. */
  readonly familia?: string;
  readonly profileId: string;
  readonly actos: readonly number[];
  readonly luces: readonly Luz[];
  readonly peso: number;
  readonly mult: number;
  readonly mapas?: readonly string[];
  readonly asaltos: readonly AsaltoDef[];
  readonly iconId?: string;
}
export interface AsaltoDef {
  readonly nombre: string;
  readonly fraccion: number;
  readonly nucleo: readonly NucleoRef[];
  readonly cantera: readonly string[];
  readonly despliegue: DespliegueRival;
  readonly ajustes?: readonly EfectoModificador[];
  readonly arrastraSupervivientes: boolean;
  /** Solo en la plantilla "jefeFinal" y en sus últimos asaltos: lo activa `rivales.jefeFinal.asaltosExtra`. */
  readonly extra?: boolean;
}
/** Unidad de núcleo; rank 0 = «rango máximo del acto». `guardia` solo en la plantilla "jefeFinal". */
export interface NucleoRef {
  readonly unitId: string;
  readonly rank: number;
  readonly guardia?: boolean;
}

export interface BotinDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly peso: number;
  readonly efectos: readonly Efecto[];
  readonly iconId?: string;
}
export interface ReliquiaDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly clase: ClaseReliquia;
  readonly familia:
    "atributos" | "curacion" | "economia" | "experiencia" | "luz" | "reloj" | "plazas" | "mercado";
  /** DEC-133, DEC-141. */
  readonly tier: Tier;
  /** Reliquia de encargo: solo ella admite `efectos: []` (su efecto lo da un encargo). */
  readonly encargo?: true;
  readonly efectos: readonly EfectoReliquia[];
  readonly iconId?: string;
  /** Modo en el que existe (DEC-080); sin él, en los dos. */
  readonly soloModo?: ModoSenda;
}
export interface AfliccionDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly duracion: number;
  readonly efecto: EfectoAfliccion;
  readonly iconId?: string;
}
export type EfectoAfliccion =
  | { readonly kind: "atributo"; readonly attr: Attr; readonly delta: number; readonly luz?: Luz }
  | { readonly kind: "pvInicial"; readonly factor: number }
  | { readonly kind: "sinExperiencia" };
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
  readonly iconId?: string;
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
  readonly iconId?: string;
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
  readonly iconId?: string;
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
  readonly iconId?: string;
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
        /** Batallas ganadas con alguna de esas luces (Los Noctámbulos). */
        readonly batallasConLuz?: { readonly luces: readonly Luz[]; readonly minimo: number };
      };
  readonly otorga:
    | { readonly kind: "compania"; readonly id: string }
    | { readonly kind: "ascension"; readonly nivel: number }
    | { readonly kind: "estandarte"; readonly companyId: string };
  readonly iconId?: string;
}

export type Efecto =
  | { kind: "provisiones"; cantidad: number }
  | { kind: "reloj"; tramos: number }
  | { kind: "curar"; fraccion: number; a: "todas" | "elegida" | "azar" }
  | { kind: "herir"; fraccion: number; a: "todas" | "elegida" | "azar" }
  | { kind: "experiencia"; cantidad: number; a: "elegida" | "todas" }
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
  | { kind: "experienciaMasValiosa"; cantidad: number }
  | { kind: "costeDescanso"; factor: number }
  | { kind: "curaDescanso"; factor: number }
  | { kind: "costeCurar"; factor: number }
  /** Marcha = ceil((base + Σ tramos) × Π factor), mínimo marchaMin (DEC-065). */
  | { kind: "marcha"; tramos: number; factor: number }
  /** Suma `delta` a reloj.utPorTramo (con suelo utPorTramoMin). */
  | { kind: "utPorTramo"; delta: number }
  /** Tramos de batalla: resta `gratis` y suma `extra`. */
  | { kind: "tramosBatalla"; gratis: number; extra: number }
  /** Plazas de despliegue; `solo: "jefe"`, solo en batallas contra jefes (DEC-069). */
  | { kind: "plazas"; delta: number; solo?: "jefe" }
  | { kind: "provisionesBatallaFactor"; factor: number }
  /** Muerte permanente: la primera baja de cada parada ganada sobrevive con 1 PV (DEC-080). */
  | { kind: "ultimoAliento" }
  | { kind: "herirPorMarcha"; fraccion: number }
  | { kind: "sinRiesgoAlRaso" }
  // DEC-141
  | { kind: "precioMercado"; factor: number }
  | { kind: "quitaAfliccionTrasBatalla"; cantidad: number }
  | { kind: "afliccionAlEmpezar"; afliccion: string; luz?: Luz }
  | { kind: "sinCicatrices" };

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

/** Refuerzo diario de los rivales (P-03, DEC-097): parámetros propios para poder cambiarlo u optimizarlo aparte. */
export interface RefuerzoDiarioDef {
  /** Incremento por día a partir del segundo (0,1 = +10 %). 0 apaga la regla. */
  readonly porDia: number;
  /** «lineal»: 1 + p·(día − 1). «compuesta»: (1 + p)^(día − 1). */
  readonly forma: "lineal" | "compuesta";
  /** A qué se aplica. «vida»: PV máximos de las unidades rivales. */
  readonly aplicaA: readonly "vida"[];
  /** En qué tipos de parada. */
  readonly en: readonly ("batalla" | "elite" | "jefe")[];
  /** Tope del factor. */
  readonly max: number;
}
const texto = z.string().trim().min(1).max(400);
const num = z.number().finite();
const nonNeg = num.min(0);
const pos = num.gt(0);
const int = z.number().int();
const fraccion = num.min(0).max(1);
const iconId = id.optional();
const objetivo3 = z.enum(["todas", "elegida", "azar"]);
const unidadRef = z.strictObject({ unitId: id, rank: int.min(1).max(6) });

const efecto: z.ZodType = z.lazy(() =>
  z.union([
    z.strictObject({ kind: z.literal("provisiones"), cantidad: int }),
    z.strictObject({ kind: z.literal("reloj"), tramos: int.min(1) }),
    z.strictObject({ kind: z.literal("curar"), fraccion: pos.max(1), a: objetivo3 }),
    z.strictObject({ kind: z.literal("herir"), fraccion: pos.max(1), a: objetivo3 }),
    z.strictObject({
      kind: z.literal("experiencia"),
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
  z.strictObject({ kind: z.literal("experienciaMasValiosa"), cantidad: int.min(0) }),
  z.strictObject({ kind: z.literal("costeDescanso"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("curaDescanso"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("costeCurar"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("marcha"), tramos: int, factor: pos }),
  z.strictObject({ kind: z.literal("utPorTramo"), delta: int }),
  z.strictObject({ kind: z.literal("tramosBatalla"), gratis: int.min(0), extra: int.min(0) }),
  z.strictObject({ kind: z.literal("plazas"), delta: int, solo: z.literal("jefe").optional() }),
  z.strictObject({ kind: z.literal("provisionesBatallaFactor"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("ultimoAliento") }),
  z.strictObject({ kind: z.literal("herirPorMarcha"), fraccion: pos.max(1) }),
  z.strictObject({ kind: z.literal("sinRiesgoAlRaso") }),
  // DEC-141
  z.strictObject({ kind: z.literal("precioMercado"), factor: nonNeg }),
  z.strictObject({ kind: z.literal("quitaAfliccionTrasBatalla"), cantidad: int.min(1) }),
  z.strictObject({ kind: z.literal("afliccionAlEmpezar"), afliccion: id, luz: luz.optional() }),
  z.strictObject({ kind: z.literal("sinCicatrices") }),
]);

const efectoAfliccion = z.union([
  z.strictObject({ kind: z.literal("atributo"), attr, delta: int, luz: luz.optional() }),
  z.strictObject({ kind: z.literal("pvInicial"), factor: pos.max(1) }),
  z.strictObject({ kind: z.literal("sinExperiencia") }),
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
const encuentroShape = {
  id,
  name: texto,
  texto,
  opciones: z.array(opcion).min(1).max(3),
  iconId,
};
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

const modo = z.enum(["permanente", "clasico"]);
const porActo = (min: number) => z.array(int.min(min)).min(1);
const catalogoEntrada = z.looseObject({ id, name: texto });
const nucleoRef = z.strictObject({
  unitId: id,
  rank: int.min(0).max(6),
  guardia: z.boolean().optional(),
});
const asalto = z.strictObject({
  nombre: texto,
  fraccion: num.gt(0).max(1),
  nucleo: z.array(nucleoRef),
  cantera: z.array(id),
  despliegue: z.enum(["zona", "flancos", "dosBordes", "adelantado"]),
  ajustes: z.array(efectoModificador).optional(),
  arrastraSupervivientes: z.boolean(),
  extra: z.boolean().optional(),
});
const plantilla = z.strictObject({
  id,
  name: texto,
  description: texto,
  tipo: z.enum(["batalla", "elite", "jefe", "jefeFinal"]),
  familia: id.optional(),
  profileId: id,
  actos: z.array(int.min(1)).min(1),
  luces: z.array(luz).min(1),
  peso: nonNeg,
  mult: pos,
  mapas: z.array(id).min(1).optional(),
  asaltos: z.array(asalto).min(1).max(3),
  iconId,
});

export const sendaConfigSchema = z.strictObject({
  version: z.literal(2),
  reloj: z.strictObject({
    tramosPorFranja: int.min(1),
    franjas: z.array(z.strictObject({ id: z.enum(["alba", "dia", "ocaso", "noche"]), luz })),
    utPorTramo: int.min(1),
    utPorTramoMin: int.min(1),
    tramosMinBatalla: int.min(0),
    marchas: z.array(int.min(1)).min(1),
    marchaMin: int.min(1),
    diaPerfecto: z.strictObject({
      batallas: int.min(1),
      maxBajas: int.min(0),
      provisiones: int.min(1),
    }),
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
    alcanceNoche: z.strictObject({ desde: int.min(0), delta: int, excluidas: z.array(id) }),
    apoyosDeLuz: z.record(id, z.strictObject({ luces: z.array(luz).min(1), inactivo: id })),
    botinNoche: nonNeg,
  }),
  modos: z.strictObject({
    porDefecto: modo,
    muertePermanente: z.strictObject({
      multPuntuacion: pos,
      reclutaEnCampamento: int.min(0),
      reclutasMinMercado: int.min(0),
    }),
  }),
  compania: z.strictObject({
    max: int.min(1),
    plazasIniciales: int.min(1),
    plazasMax: int.min(1),
    plazasMin: int.min(1),
    preciosPlaza: z.array(int.min(0)),
    multPrecioPlaza: nonNeg,
    maxPorClase: int.min(1),
    maxHeroes: int.min(0),
    rangoHeroe: int.min(1).max(6),
    provisionesBase: int.min(0),
    supervivencia: z.strictObject({ vitMin: int.min(1).max(10), vitFactor: pos }),
  }),
  companias: z
    .array(
      z.strictObject({
        id,
        name: texto,
        description: texto,
        units: z.array(unidadRef).min(1),
        desbloqueo: id.optional(),
        iconId,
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
        iconId,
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
  // DEC-124 (ola 7)
  curaciones: z
    .strictObject({
      maxPorActo: int.min(0),
      campamentosPorCamino: z.tuple([int.min(0), int.min(0)]),
      cuentan: z.array(z.string().regex(/^(campamento|descanso|botin\.[a-z0-9_]+)$/)),
    })
    .optional(),
  rivales: z.strictObject({
    presupuestoBase: int.min(1),
    presupuestoPorParada: nonNeg,
    escalado: z.strictObject({ porActo: z.array(nonNeg).min(1), porEtapa: nonNeg }).optional(), // DEC-125
    escaladoPorDia: nonNeg,
    // DEC-097 (P-03)
    refuerzoDiario: z
      .strictObject({
        porDia: z.number().min(0).max(5),
        forma: z.enum(["lineal", "compuesta"]),
        aplicaA: z.array(z.enum(["vida"])).max(4),
        en: z.array(z.enum(["batalla", "elite", "jefe"])).max(3),
        max: z.number().min(1).max(100),
      })
      .optional(),
    unidadesMin: porActo(1),
    unidadesMax: porActo(1),
    maxPorClase: int.min(1),
    unidadDeRelleno: id, // DEC-137: antes reloj.recargo.unidad
    catalogo: z.strictObject({
      units: z.record(id, catalogoEntrada.extend({ classId: id })),
      weapons: z.record(id, catalogoEntrada),
      spells: z.record(id, catalogoEntrada),
      supports: z.record(id, catalogoEntrada),
      states: z.record(id, catalogoEntrada),
    }),
    plantillas: z.array(plantilla).min(1),
    unidadesExtra: z.strictObject({ batalla: porActo(0), elite: porActo(0), jefe: porActo(0) }),
    rangoMin: porActo(1),
    jefes: z.strictObject({ rangoExtra: int.min(0) }),
    jefeFinal: z.strictObject({ asaltosExtra: int.min(0), rangoGuardiaExtra: int.min(0) }),
    rivalTipo: id,
    sentencia: z.strictObject({
      spellId: id,
      maxPorBatalla: int.min(0),
      maxJefeFinal: int.min(0),
      probElite: fraccion,
      probBatalla: fraccion,
      actoMinElite: int.min(1),
      actoMinBatalla: int.min(1),
      plantillasBatalla: z.array(id),
    }),
    ensenables: z.array(
      z.strictObject({ id, tipo: z.enum(["arma", "hechizo", "apoyo"]), recargo: int.min(0) }),
    ),
    ensenanzaDeRival: z.strictObject({ probBotin: fraccion, actoMercado: int.min(1) }),
  }),
  caidas: z.strictObject({
    pvRetorno: pos.max(1),
    umbralMalherida: fraccion,
    maxCicatrices: int.min(0),
    cicatrices: z.array(z.strictObject({ id, name: texto, attr, delta: int, iconId })).min(1),
  }),
  experiencia: z.strictObject({
    porBatalla: int.min(0),
    masValiosa: int.min(0),
    elite: int.min(0),
    jefe: int.min(0),
    umbrales: z.record(z.string().regex(/^[1-6]$/), int.min(0)),
    participaApoyo: z.boolean(),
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
    alto: z.strictObject({ tramos: int.min(1), cura: fraccion, costePorUnidad: nonNeg }),
    acampar: z.strictObject({ cura: fraccion, costePorUnidad: nonNeg, minimoTramos: int.min(0) }),
    campamento: z.strictObject({
      factorCoste: nonNeg,
      cura: z.strictObject({ alto: fraccion, acampar: fraccion }).optional(), // DEC-124
      quitaAflicciones: int.min(0),
      entrenar: z.strictObject({ tramos: int.min(1), coste: nonNeg, experiencia: int.min(0) }),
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
          iconId,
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
        familia: z.enum([
          "atributos",
          "curacion",
          "economia",
          "experiencia",
          "luz",
          "reloj",
          "plazas",
          "mercado",
        ]),
        tier: z.enum(["C", "B", "A", "S"]), // DEC-133, DEC-141
        encargo: z.literal(true).optional(),
        efectos: z.array(efectoReliquia),
        iconId,
        soloModo: modo.optional(),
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
        iconId,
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
      iconId,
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
        iconId,
      }),
    ),
  }),
  sprites: z.record(id, id),
  ajustesUnidad: z.record(id, z.partialRecord(attr, int.min(-5).max(5))).optional(), // DEC-085
  puntuacion: z.strictObject({
    batalla: int,
    elite: int,
    jefe: int,
    diaPerfecto: int,
    unidadViva: int,
    cicatriz: int,
    maldicion: int,
    muerte: int,
    plazaSinComprar: int,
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
      iconId,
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
          batallasConLuz: z
            .strictObject({ luces: z.array(luz).min(1), minimo: int.min(1) })
            .optional(),
        }),
      ]),
      otorga: z.union([
        z.strictObject({ kind: z.literal("compania"), id }),
        z.strictObject({ kind: z.literal("ascension"), nivel: int.min(1) }),
        z.strictObject({ kind: z.literal("estandarte"), companyId: id }),
      ]),
      iconId,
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
  unique(c.rivales.plantillas, (x) => x.id, ["rivales", "plantillas"]);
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

  // 3. Reloj (v2, DEC-065): exactamente las cuatro franjas en su orden.
  const ORDEN_FRANJAS = ["alba", "dia", "ocaso", "noche"];
  if (
    c.reloj.franjas.length !== ORDEN_FRANJAS.length ||
    c.reloj.franjas.some((f, i) => f.id !== ORDEN_FRANJAS[i])
  ) {
    err(["reloj", "franjas"], "deben ser exactamente alba, dia, ocaso y noche, en ese orden");
  }
  errors.push(...v2Errors(c));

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
  c.reliquias.lista.forEach((r, i) => {
    // DEC-141: solo una reliquia de encargo admite `efectos: []`.
    if (r.efectos.length === 0 && r.encargo !== true) {
      err(
        ["reliquias", "lista", i, "efectos"],
        "una reliquia sin `encargo` exige al menos un efecto",
      );
    }
    r.efectos.forEach((e, j) => {
      if (e.kind === "afliccionAlEmpezar" && !aflicciones.has(e.afliccion)) {
        err(
          ["reliquias", "lista", i, "efectos", j, "afliccion"],
          `aflicción inexistente: ${e.afliccion}`,
        );
      }
      if (e.kind === "atributo" && e.luz !== undefined && e.attr === "VIT") {
        err(
          ["reliquias", "lista", i, "efectos", j, "attr"],
          "un efecto con luz no puede tocar VIT",
        );
      }
    });
  });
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
    "experiencia",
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

/** Validaciones de la versión 2 (ESP-012 §4.1). */
function v2Errors(c: SendaConfig): string[] {
  const errors: string[] = [];
  const err = (p: Path, msg: string) => errors.push(`${at(p)}: ${msg}`);
  const nActos = c.actos.length;
  const actos = Array.from({ length: nActos }, (_, i) => i + 1);
  const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];

  // Plazas (DEC-069).
  const cp = c.compania;
  if (cp.preciosPlaza.length !== cp.plazasMax - cp.plazasIniciales) {
    err(["compania", "preciosPlaza"], "debe tener plazasMax − plazasIniciales precios");
  }
  if (!(cp.plazasMin <= cp.plazasIniciales && cp.plazasIniciales <= cp.plazasMax)) {
    err(["compania", "plazasIniciales"], "debe estar entre plazasMin y plazasMax");
  }

  // Números por acto.
  const rv = c.rivales;
  const porActo = (xs: readonly number[], p: Path) => {
    if (xs.length !== nActos) err(p, `debe tener una entrada por acto (${nActos})`);
  };
  porActo(rv.unidadesMin, ["rivales", "unidadesMin"]);
  porActo(rv.unidadesMax, ["rivales", "unidadesMax"]);
  porActo(rv.unidadesExtra.batalla, ["rivales", "unidadesExtra", "batalla"]);
  porActo(rv.unidadesExtra.elite, ["rivales", "unidadesExtra", "elite"]);
  porActo(rv.unidadesExtra.jefe, ["rivales", "unidadesExtra", "jefe"]);
  porActo(rv.rangoMin, ["rivales", "rangoMin"]);
  if (rv.escalado) porActo(rv.escalado.porActo, ["rivales", "escalado", "porActo"]); // DEC-125
  // DEC-124: límite de curaciones coherente y con ids de botín que existen.
  const cu = c.curaciones;
  if (cu) {
    const [minC, maxC] = cu.campamentosPorCamino;
    if (minC > maxC) err(["curaciones", "campamentosPorCamino"], "el mínimo pasa del máximo");
    if (cu.cuentan.includes("campamento") && maxC > cu.maxPorActo)
      err(["curaciones", "campamentosPorCamino"], "más campamentos por camino que maxPorActo");
    cu.cuentan.forEach((k, i) => {
      const idBotin = k.startsWith("botin.") ? k.slice(6) : null;
      if (idBotin !== null && !c.botin.tabla.some((b) => b.id === idBotin))
        err(["curaciones", "cuentan", i], `opción de botín inexistente: ${idBotin}`);
    });
  }
  rv.unidadesMin.forEach((m, i) => {
    const max = rv.unidadesMax[i];
    if (max !== undefined && m > max) err(["rivales", "unidadesMin", i], "mayor que unidadesMax");
  });

  // Catálogo de rivales: prefijos (DEC-067).
  const PREFIJOS = {
    units: "unit.rival_",
    weapons: "weapon.rival_",
    spells: "spell.rival_",
    supports: "support.rival_",
    states: "state.senda_",
  } as const;
  for (const [k, pre] of Object.entries(PREFIJOS) as [keyof typeof PREFIJOS, string][]) {
    for (const [cid, entry] of Object.entries(rv.catalogo[k])) {
      if (!cid.startsWith(pre))
        err(["rivales", "catalogo", k, cid], `el id debe empezar por ${pre}`);
      if (entry.id !== cid)
        err(["rivales", "catalogo", k, cid, "id"], "debe coincidir con su clave");
    }
  }

  // Apoyos de luz (N2-02): el apoyo y su entrada inactiva, en el catálogo de rivales.
  for (const [sid, a] of Object.entries(c.luz.apoyosDeLuz)) {
    if (rv.catalogo.supports[sid] === undefined)
      err(["luz", "apoyosDeLuz", sid], "apoyo inexistente en rivales.catalogo");
    if (rv.catalogo.supports[a.inactivo] === undefined)
      err(["luz", "apoyosDeLuz", sid, "inactivo"], "apoyo inexistente en rivales.catalogo");
  }

  // Plantillas (DEC-068).
  const heroe = cp.rangoHeroe;
  rv.plantillas.forEach((t, i) => {
    const p: Path = ["rivales", "plantillas", i];
    t.actos.forEach((a, j) => {
      if (a < 1 || a > nActos) err([...p, "actos", j], `acto inexistente: ${a}`);
    });
    if (t.tipo === "jefe" && (t.familia === undefined || t.familia === "")) {
      err([...p, "familia"], "una plantilla jefe lleva familia");
    }
    if (t.tipo !== "jefe" && t.familia !== undefined) {
      err([...p, "familia"], "solo las plantillas jefe llevan familia");
    }
    const normales = t.asaltos.filter((x) => x.extra !== true);
    if (normales.length === 0) err([...p, "asaltos"], "al menos un asalto sin extra");
    const suma = normales.reduce((s2, x) => s2 + x.fraccion, 0);
    if (Math.abs(suma - 1) > 0.001) err([...p, "asaltos"], `las fracciones suman ${suma}, no 1`);
    let vistoExtra = false;
    const minMax = Math.min(...t.actos.map((a) => rv.unidadesMax[a - 1] ?? Infinity));
    let heroes = 0;
    t.asaltos.forEach((x, j) => {
      const pa: Path = [...p, "asaltos", j];
      if (x.extra === true) {
        vistoExtra = true;
        if (t.tipo !== "jefeFinal") err([...pa, "extra"], "extra solo en la plantilla jefeFinal");
      } else if (vistoExtra) {
        err([...pa, "extra"], "los asaltos extra van al final");
      }
      if (x.nucleo.length > minMax) err([...pa, "nucleo"], "el núcleo supera unidadesMax");
      x.nucleo.forEach((n, k) => {
        if (n.guardia !== undefined && t.tipo !== "jefeFinal") {
          err([...pa, "nucleo", k, "guardia"], "guardia solo en la plantilla jefeFinal");
        }
        if (n.rank >= heroe) heroes += 1;
      });
    });
    if (heroes > 1) err([...p, "asaltos"], "más de una unidad de núcleo de rango de héroe");
  });
  const validas = (tipo: PlantillaDef["tipo"], acto: number, l: Luz) =>
    rv.plantillas.filter(
      (t) => t.tipo === tipo && t.peso > 0 && t.actos.includes(acto) && t.luces.includes(l),
    );
  for (const a of actos) {
    for (const l of LUCES) {
      if (validas("batalla", a, l).length < 4)
        err(["rivales", "plantillas"], `acto ${a}, luz ${l}: menos de 4 plantillas batalla`);
      if (validas("elite", a, l).length < 1)
        err(["rivales", "plantillas"], `acto ${a}, luz ${l}: ninguna plantilla elite`);
    }
  }
  // Jefes por familia (ESP-012 §4.4, regla 18).
  const familias = [
    ...new Set(rv.plantillas.flatMap((t) => (t.tipo === "jefe" && t.familia ? [t.familia] : []))),
  ];
  if (familias.length < nActos - 1) {
    err(["rivales", "plantillas"], `hacen falta al menos ${nActos - 1} familias de jefe`);
  }
  for (const f of familias) {
    for (const a of actos.slice(0, -1)) {
      for (const l of LUCES) {
        if (!validas("jefe", a, l).some((t) => t.familia === f)) {
          err(["rivales", "plantillas"], `familia ${f}: sin plantilla jefe en acto ${a}, luz ${l}`);
        }
      }
    }
  }
  const finales = rv.plantillas.filter((t) => t.tipo === "jefeFinal");
  const final = finales[0];
  if (finales.length !== 1) err(["rivales", "plantillas"], "debe haber exactamente una jefeFinal");
  else if (
    final &&
    (!final.actos.includes(nActos) || !LUCES.every((l) => final.luces.includes(l)))
  ) {
    err(["rivales", "plantillas"], "la jefeFinal debe valer en el último acto y en las tres luces");
  }
  const extras = final ? final.asaltos.filter((x) => x.extra === true).length : 0;
  if (rv.jefeFinal.asaltosExtra > extras) {
    err(["rivales", "jefeFinal", "asaltosExtra"], `mayor que los asaltos extra (${extras})`);
  }

  // Sentencia: sin el hechizo en el catálogo de rivales, sus números valen 0 (R1).
  const st = rv.sentencia;
  if (
    rv.catalogo.spells[st.spellId] === undefined &&
    (st.maxPorBatalla !== 0 || st.maxJefeFinal !== 0 || st.probElite !== 0 || st.probBatalla !== 0)
  ) {
    err(["rivales", "sentencia"], `sin ${st.spellId} en el catálogo de rivales todo vale 0`);
  }
  st.plantillasBatalla.forEach((pid, i) => {
    if (!rv.plantillas.some((t) => t.id === pid && t.tipo === "batalla"))
      err(["rivales", "sentencia", "plantillasBatalla", i], `no es una plantilla batalla: ${pid}`);
  });

  // Enseñanzas de rival (ESP-012 §4.4, regla 13): piezas del catálogo de rivales de su tipo, sin repetir, nunca
  // «Sentencia».
  const deTipo = {
    arma: rv.catalogo.weapons,
    hechizo: rv.catalogo.spells,
    apoyo: rv.catalogo.supports,
  };
  const vistos = new Set<string>();
  rv.ensenables.forEach((e, i) => {
    if (deTipo[e.tipo][e.id] === undefined)
      err(
        ["rivales", "ensenables", i, "id"],
        `no es un ${e.tipo} del catálogo de rivales: ${e.id}`,
      );
    if (e.id === st.spellId) err(["rivales", "ensenables", i, "id"], "«Sentencia» no se enseña");
    if (vistos.has(e.id)) err(["rivales", "ensenables", i, "id"], `repetida: ${e.id}`);
    vistos.add(e.id);
  });

  // La experiencia fuera de una batalla se compra (ESP-012 §4.4, regla 5; DEC-066).
  const conExperiencia = (xs: readonly Efecto[]): boolean =>
    xs.some(
      (e) => e.kind === "experiencia" || (e.kind === "azar" && conExperiencia([...e.si, ...e.no])),
    );
  const listas = [
    ["encuentros", c.encuentros],
    ["malosEncuentros.lista", c.malosEncuentros.lista],
  ] as const;
  for (const [nombre, lista] of listas) {
    lista.forEach((e, i) =>
      e.opciones.forEach((o, j) => {
        if (conExperiencia(o.efectos) && !((o.coste?.provisiones ?? 0) > 0)) {
          err(
            [...nombre.split("."), i, "opciones", j, "coste"],
            "una opción que da experiencia debe costar provisiones",
          );
        }
      }),
    );
  }
  return errors;
}

/** Bloque `reglas` de senda.json: ajustes de la propia configuración que solo valen con una pieza activa. DEC-096 */
const sendaRulesBlockSchema = z.strictObject({
  d3: z
    .strictObject({
      ajustes: z
        .array(z.strictObject({ ruta: z.string().min(1).max(200), valor: z.number() }))
        .max(500)
        .default([]),
      /**
       * Ajustes de balance de unidades del catálogo base solo con D-3 (mismo formato que `ajustesUnidad`, DEC-085):
       * se suman, atributo a atributo, a los de la configuración.
       */
      ajustesUnidad: z.record(id, z.partialRecord(attr, int.min(-5).max(5))).default({}),
    })
    .optional(),
});

/**
 * senda.json para un conjunto de reglas (DEC-096, DEC-097; ESP-013 §7.2). Sobre una copia: 1) con la pieza D-3,
 * aplica `reglas.d3.ajustes` (números de la propia configuración: rivales, presupuesto, supervivencia) y suma
 * `reglas.d3.ajustesUnidad` a `ajustesUnidad`; 2) retira el
 * bloque `reglas`; 3) sin la pieza P-03, retira `rivales.refuerzoDiario`. Con las reglas originales el resultado es,
 * por tanto, la configuración de v1 sin nada nuevo (mismo `configHash`: las sendas guardadas con v1 se cargan).
 * Idempotente. Un ajuste que no lleva a un número es un error de datos.
 */
export function applySendaRuleset(
  raw: unknown,
  reglas: Ruleset | undefined,
): { ok: true; config: unknown } | { ok: false; errors: readonly string[] } {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw))
    return { ok: true, config: raw };
  let doc = { ...(raw as Record<string, unknown>) };
  const bloque = doc["reglas"];
  delete doc["reglas"];
  if (bloque !== undefined) {
    const b = sendaRulesBlockSchema.safeParse(bloque);
    if (!b.success) {
      return {
        ok: false,
        errors: b.error.issues.map((i) => `reglas.${i.path.join(".")}: ${i.message}`),
      };
    }
    if (reglas?.piezas.d3 && b.data.d3) {
      const r = setNumbersByPath(doc, b.data.d3.ajustes);
      if (!r.ok) {
        return {
          ok: false,
          errors: [`reglas.d3.ajustes: la ruta ${r.ruta} no lleva a un número de la configuración`],
        };
      }
      doc = r.doc as Record<string, unknown>;
      const extra = Object.entries(b.data.d3.ajustesUnidad);
      if (extra.length > 0) {
        const previos = (doc["ajustesUnidad"] ?? {}) as Record<string, Record<string, number>>;
        const suma: Record<string, Record<string, number>> = { ...previos };
        for (const [unitId, delta] of extra) {
          const u = { ...(suma[unitId] ?? {}) };
          for (const [a, d] of Object.entries(delta)) u[a] = (u[a] ?? 0) + (d ?? 0);
          suma[unitId] = u;
        }
        doc = { ...doc, ajustesUnidad: suma };
      }
    }
  }
  const rivales = doc["rivales"];
  if (
    !reglas?.piezas.p03 &&
    rivales !== null &&
    typeof rivales === "object" &&
    "refuerzoDiario" in rivales
  ) {
    const resto = { ...(rivales as Record<string, unknown>) };
    delete resto["refuerzoDiario"];
    doc = { ...doc, rivales: resto };
  }
  return { ok: true, config: doc };
}

/**
 * Valida `senda.json`: forma, las validaciones de ESP-009 §3.1 y las de v2 (ESP-012 §4.1). Nunca lanza.
 * `reglas` es el conjunto de reglas del catálogo con el que se va a jugar (`catalog.rules.reglas`; sin indicar, las
 * originales): la configuración se resuelve antes para ese conjunto con `applySendaRuleset`. DEC-096
 */
export function parseSendaConfig(
  raw: unknown,
  reglas?: Ruleset,
): { ok: true; config: SendaConfig } | { ok: false; errors: readonly string[] } {
  const resuelta = applySendaRuleset(raw, reglas);
  if (!resuelta.ok) return resuelta;
  const r = sendaConfigSchema.safeParse(resuelta.config);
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
