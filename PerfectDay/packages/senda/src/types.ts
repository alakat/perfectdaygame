/**
 * Contrato de estado de La Senda (ESP-009 §3.2; v2: ESP-012 §4.2). Los nombres y las formas son los del contrato:
 * añadir, no cambiar. DEC-054, DEC-059, DEC-065, DEC-066, DEC-068, DEC-069, DEC-080.
 */
import type {
  Attr,
  Attrs,
  Catalog,
  ClaseReliquia,
  DespliegueRival,
  Efecto,
  Franja,
  GameMap,
  Luz,
  SendaConfig,
  TipoDescanso,
  TipoEnsenanza,
  TipoParada,
} from "@perfectday/content";
import type { ArmyInput, Cell } from "@perfectday/rules-core";

export interface SendaCtx {
  readonly catalog: Catalog;
  readonly maps: readonly GameMap[];
  readonly config: SendaConfig;
}

export type Fase =
  | "mapa"
  | "malEncuentro"
  | "despliegue"
  | "batalla"
  | "botin"
  | "ascenso"
  | "campamento"
  | "mercado"
  | "encrucijada"
  | "fin";

export interface RunUnit {
  readonly key: string;
  readonly unitId: string;
  readonly nombre: string;
  readonly rank: number;
  readonly attrs: Attrs;
  readonly pv: number;
  readonly experiencia: number;
  readonly cicatrices: readonly { readonly id: string; readonly attr: Attr | null }[];
  readonly aflicciones: readonly { readonly id: string; readonly restantes: number }[];
  readonly ensenanzas: readonly { readonly tipo: TipoEnsenanza; readonly id: string }[];
  readonly historial: {
    readonly batallas: number;
    readonly bajas: number;
    readonly masValiosa: number;
    readonly caidas: number;
  };
}

export interface Camino {
  readonly a: string;
  readonly tramos: number;
}
export interface Parada {
  readonly id: string;
  readonly acto: number;
  readonly etapa: number;
  readonly tipo: TipoParada;
  readonly siguientes: readonly Camino[];
  readonly entrada: number | null;
}

export interface AjusteAtributo {
  readonly attr: Attr;
  readonly delta: number;
  readonly causa: "afinidad" | "reliquia" | "afliccion" | "modificador" | "cicatriz" | "rango"; // DEC-137: sin "vigilia"
  /** Id de la reliquia, aflicción, modificador o cicatriz; null en afinidad y rango. */
  readonly origen: string | null;
}

export interface UnidadRival {
  readonly unitId: string;
  readonly rank: number;
  readonly sentencia: boolean;
}
export interface AsaltoPendiente {
  readonly nombre: string;
  readonly despliegue: DespliegueRival;
  readonly units: readonly UnidadRival[];
}
export type AvisoRival = "sentencia" | "fueraDeZona" | "refuerzos" | "superioridad";
export interface RivalPendiente {
  readonly name: string;
  readonly profileId: string;
  readonly plantillaId: string;
  /** Ya con multiplicador de plantilla y escalado por día. */
  readonly presupuesto: number;
  readonly asaltos: readonly AsaltoPendiente[];
  readonly avisos: readonly AvisoRival[];
}
export interface OpcionPendiente {
  readonly id: string;
  readonly texto: string;
  /** Ampliación de R2: descripción larga (la de BotinDef, ReliquiaDef…); "" si no hay. */
  readonly descripcion: string;
  readonly coste: { readonly provisiones: number; readonly tramos: number };
  readonly efectos: readonly Efecto[];
  readonly pideUnidad: boolean;
  readonly disponible: boolean;
  readonly motivo: string | null;
}
export interface OpcionDescanso extends OpcionPendiente {
  readonly descanso: TipoDescanso;
  readonly hasta: number;
  readonly comoAlto: boolean;
  readonly pagado: boolean;
  readonly cura: number;
  readonly riesgo: number;
}
export interface Llegada {
  readonly paradaId: string;
  readonly tramos: number;
  readonly reloj: number;
  readonly franja: Franja;
  readonly luz: Luz;
  readonly riesgo: number;
  /** Ampliación de R2: ajustes de atributos previstos al llegar (luz, reliquias y aflicciones con luz),
   *  por RunUnit.key; sin el modificador de la batalla, que se fija al entrar. */
  readonly ajustes: Readonly<Record<string, readonly AjusteAtributo[]>>;
  /** Rival que habría al llegar a una parada de combate; null en las demás paradas. */
  readonly rival: RivalPendiente | null;
  /**
   * A-06: modificador de la batalla que habría al llegar a una parada de combate (el fijado por un encuentro o el
   * sorteado con la semilla y la parada; el mismo que fija `enterStop`); null sin modificador y en las demás paradas.
   */
  readonly modificador: string | null;
}
export interface ArticuloMercado extends OpcionPendiente {
  readonly tipo:
    | "recluta"
    | "reliquia"
    | "ensenanza"
    | "curar"
    | "quitarAfliccion"
    | "quitarMaldicion"
    | "quitarCicatriz"
    | "plaza";
  readonly vendido: boolean;
  /** Ampliación de R2: la unidad que se recluta (tipo "recluta") y la reliquia que se vende (tipo "reliquia"). */
  readonly unidad: { readonly unitId: string; readonly rank: number } | null;
  readonly reliquiaId: string | null;
  /** Ampliación de R3: la enseñanza que se vende (tipo "ensenanza"); null en los demás. */
  readonly ensenanza: { readonly tipo: TipoEnsenanza; readonly id: string } | null;
  /**
   * DEC-149: precio del artículo del mercado antes de `precioMercado` (sin redondear). El precio (`coste`) se recalcula
   * con él en cada refresco, así que una reliquia de descuento ganada en ese mercado abarata lo que queda. Ausente en
   * el recluta del campamento y en mercados guardados antes del cambio (se conserva su `coste`).
   */
  readonly precioBase?: number;
}
/** Oferta de la siguiente plaza de despliegue (DEC-069). */
export interface OfertaPlaza {
  /** Número de la plaza que se compraría; null con el máximo. */
  readonly siguiente: number | null;
  readonly precio: number | null;
  readonly disponible: boolean;
  readonly motivo: string | null;
  /**
   * Ampliación de R2 (petición del carril C, C2-04): número y precio de cada plaza que queda por comprar, desde la
   * siguiente hasta plazasMax, con el multiplicador ya aplicado. Vacío con el máximo.
   */
  readonly precios: readonly { readonly plaza: number; readonly precio: number }[];
}
/** Campos de una parada de combate que se arrastran entre asaltos (ESP-012 §4.2). */
export interface EstadoAsalto {
  /** Asalto en curso, desde 1. */
  readonly asalto: number;
  readonly asaltos: number;
  /** Unidades que cayeron en esta parada. */
  readonly bloqueadas: readonly string[];
  readonly participantes: readonly string[];
  readonly utPrevias: number;
  /** PV arrastrados de las rivales, por índice de unidad; null en el primer asalto. */
  readonly pvRival: Readonly<Record<string, number>> | null;
  /**
   * PM arrastrados de la compañía, por key (ampliación de R2, N2-06: BattleSetup.pmIniciales los aplica). Sin él o
   * null, ninguno (primer asalto).
   */
  readonly pmCompania?: Readonly<Record<string, number>> | null;
}
export type Pendiente =
  | {
      readonly fase: "malEncuentro";
      readonly encuentroId: string;
      readonly texto: string;
      readonly origen: "marcha" | "acampada";
      readonly destino: string | null;
      readonly descanso: TipoDescanso | null;
      readonly unidadAzar: string | null;
      readonly opciones: readonly OpcionPendiente[];
      /** Lo que queda en curso (tramos de la marcha o del descanso, y su pago y cura). */
      readonly enCurso: {
        readonly tramos: number;
        readonly pagado: boolean;
        readonly cura: number;
        readonly coste: number;
        readonly comoAlto: boolean;
      };
    }
  | ({
      readonly fase: "despliegue";
      readonly paradaId: string;
      readonly tipo: "batalla" | "elite" | "jefe";
      readonly mapId: string;
      readonly rival: RivalPendiente;
      readonly modificador: string | null;
      readonly reloj: number;
      readonly luz: Luz;
      readonly ajustes: Readonly<Record<string, readonly AjusteAtributo[]>>;
      /** Ajustes de las rivales del asalto en curso, por índice de unidad. */
      readonly ajustesRival: readonly (readonly AjusteAtributo[])[];
      /** Plazas efectivas en esta batalla (deploySlots). */
      readonly plazas: number;
      /** min(plazas, unidades no bloqueadas). */
      readonly maximo: number;
      readonly malheridas: readonly string[];
    } & EstadoAsalto)
  | ({
      readonly fase: "batalla";
      readonly paradaId: string;
      readonly tipo: "batalla" | "elite" | "jefe";
      readonly mapId: string;
      readonly rival: RivalPendiente;
      readonly modificador: string | null;
      readonly reloj: number;
      readonly luz: Luz;
      readonly desplegadas: readonly string[];
      readonly casillas: readonly Cell[];
    } & EstadoAsalto)
  | {
      readonly fase: "botin";
      readonly paradaId: string;
      readonly origen: "batalla" | "elite" | "jefe";
      readonly opciones: readonly OpcionPendiente[];
      /** Unidades que participaron en la batalla recién ganada: las únicas que admite «Experiencia». */
      readonly participantes: readonly string[];
    }
  | {
      readonly fase: "ascenso";
      readonly unidad: string;
      readonly rangoNuevo: number;
      readonly punto: number;
      readonly puntos: number;
      readonly opciones: readonly Attr[];
    }
  | {
      readonly fase: "campamento";
      readonly paradaId: string;
      readonly descansos: readonly OpcionDescanso[];
      readonly entrenar: OpcionPendiente;
      /** Oferta de plaza; null con el máximo. */
      readonly plaza: OpcionPendiente | null;
      /** Recluta del campamento con muerte permanente; null si no hay. */
      readonly recluta: ArticuloMercado | null;
    }
  | {
      readonly fase: "mercado";
      readonly paradaId: string;
      readonly articulos: readonly ArticuloMercado[];
    }
  | {
      readonly fase: "encrucijada";
      readonly paradaId: string;
      readonly encuentroId: string;
      readonly texto: string;
      readonly opciones: readonly OpcionPendiente[];
    };

export type RunEvent =
  | {
      readonly tipo: "sendaIniciada";
      readonly seed: number;
      readonly companyId: string;
      readonly ascension: number;
      readonly dia: string | null;
      readonly muertePermanente: boolean;
    }
  | { readonly tipo: "paradaVisitada"; readonly paradaId: string; readonly tipoParada: TipoParada }
  | {
      readonly tipo: "relojAvanzado";
      readonly tramos: number;
      readonly reloj: number;
      readonly causa: "marcha" | "batalla" | "descanso" | "entrenar" | "encuentro" | "malEncuentro";
    }
  | {
      readonly tipo: "descansoHecho";
      readonly descanso: TipoDescanso;
      readonly lugar: "raso" | "campamento";
      readonly pagado: boolean;
      readonly comoAlto: boolean;
      readonly coste: number;
    }
  | {
      readonly tipo: "diaCerrado";
      readonly dia: number;
      readonly batallas: number;
      readonly bajas: number;
      readonly perfecto: boolean;
    }
  | {
      readonly tipo: "malEncuentro";
      readonly encuentroId: string;
      readonly origen: "marcha" | "acampada";
    }
  | {
      readonly tipo: "batallaResuelta";
      readonly paradaId: string;
      readonly ganada: boolean;
      readonly motivo: "victoria" | "derrota" | "empate" | "atascada";
      readonly ut: number;
      readonly rival: string;
      readonly masValiosa: string | null;
      readonly reloj: number;
      readonly luz: Luz;
      /** Tramos gastados (0 si no se ganó). */
      readonly tramos: number;
      readonly asaltos: number;
      readonly plantillaId: string;
      readonly unidadesRival: number;
      readonly participantes: readonly string[];
    }
  | {
      readonly tipo: "asaltoResuelto";
      readonly paradaId: string;
      readonly asalto: number;
      readonly ut: number;
    }
  | {
      readonly tipo: "plazaComprada";
      readonly plazas: number;
      readonly precio: number;
      readonly lugar: "mercado" | "campamento";
    }
  | {
      readonly tipo: "provisionesCambiadas";
      readonly cantidad: number;
      readonly provisiones: number;
      readonly causa:
        | "batalla"
        | "botin"
        | "mercado"
        | "encuentro"
        | "malEncuentro"
        | "reliquia"
        | "descanso"
        | "entrenar"
        | "diaPerfecto"
        | "plaza";
    }
  | {
      readonly tipo: "pvCambiados";
      readonly unidad: string;
      readonly delta: number;
      readonly pv: number;
      readonly causa: "batalla" | "cura" | "herida" | "recorte" | "descanso" | "marcha";
    }
  | {
      readonly tipo: "unidadCaida";
      readonly unidad: string;
      readonly pv: number;
      readonly malherida: boolean;
    }
  | {
      readonly tipo: "cicatrizRecibida";
      readonly unidad: string;
      readonly cicatrizId: string;
      readonly attr: Attr | null;
    }
  | { readonly tipo: "cicatrizQuitada"; readonly unidad: string; readonly cicatrizId: string }
  | {
      readonly tipo: "afliccionRecibida";
      readonly unidad: string;
      readonly afliccionId: string;
      readonly restantes: number;
    }
  | {
      readonly tipo: "afliccionPasada";
      readonly unidad: string;
      readonly afliccionId: string;
      readonly causa: "tiempo" | "mercado" | "campamento" | "encuentro" | "reliquia"; // DEC-141
    }
  | {
      readonly tipo: "unidadMuerta";
      readonly unidad: string;
      readonly nombre: string;
      readonly paradaId: string;
      readonly causa: "muertePermanente" | "cicatrices";
    }
  | {
      readonly tipo: "experienciaGanada";
      readonly unidad: string;
      readonly cantidad: number;
      readonly causa:
        "batalla" | "masValiosa" | "elite" | "jefe" | "botin" | "campamento" | "encuentro";
    }
  | { readonly tipo: "ascenso"; readonly unidad: string; readonly rango: number }
  | { readonly tipo: "atributoSubido"; readonly unidad: string; readonly attr: Attr }
  | { readonly tipo: "botinElegido"; readonly paradaId: string; readonly opcionId: string }
  | {
      readonly tipo: "campamentoUsado";
      readonly paradaId: string;
      readonly accion: TipoDescanso | "entrenar" | "seguir";
    }
  | {
      readonly tipo: "compra";
      readonly paradaId: string;
      readonly articuloId: string;
      readonly precio: number;
    }
  | {
      readonly tipo: "opcionElegida";
      readonly paradaId: string | null;
      readonly encuentroId: string;
      readonly opcionId: string;
    }
  | {
      readonly tipo: "reliquiaObtenida";
      readonly reliquiaId: string;
      readonly clase: ClaseReliquia;
    }
  | {
      readonly tipo: "reliquiaPerdida";
      readonly reliquiaId: string;
      readonly causa: "mercado" | "jefe" | "encuentro" | "sustituida";
    }
  | {
      readonly tipo: "unidadReclutada";
      readonly unidad: string;
      readonly unitId: string;
      readonly rank: number;
    }
  | { readonly tipo: "modificadorFijado"; readonly id: string }
  /**
   * A-04: desglose de las provisiones de una batalla ganada (ESP-009 §4.6, paso 7; DEC-071). `base` es la del tipo de
   * parada; `rapidez`, el bono por UT; `reliquias`, lo que suman o multiplican las reliquias (con su redondeo);
   * `nocturno`, el botín nocturno. `total = base + rapidez + reliquias + nocturno` es lo que se suma a las provisiones
   * (el `provisionesCambiadas` de causa "batalla" que le sigue).
   */
  | {
      readonly tipo: "recompensaBatalla";
      readonly paradaId: string;
      readonly tipoParada: "batalla" | "elite" | "jefe";
      readonly base: number;
      readonly rapidez: number;
      readonly reliquias: number;
      readonly nocturno: number;
      readonly total: number;
    }
  /**
   * A-03: resultado de un efecto `azar` de una opción (encrucijada, mal encuentro o botín): `salio` es true si se
   * aplicó la rama `si` (probabilidad `prob`) y false si la rama `no`. `ruta` es el índice del efecto dentro de los
   * efectos de la opción («0», «1.0» para uno anidado).
   */
  | {
      readonly tipo: "azarResuelto";
      readonly opcionId: string;
      readonly ruta: string;
      readonly prob: number;
      readonly salio: boolean;
    }
  | {
      readonly tipo: "ensenanzaAprendida";
      readonly unidad: string;
      readonly tipoEnsenanza: TipoEnsenanza;
      readonly id: string;
      readonly origen: "botin" | "trofeo" | "mercado" | "encuentro";
    }
  | {
      readonly tipo: "sendaTerminada";
      readonly resultado: "victoria" | "derrota" | "abandono";
      readonly paradaId: string | null;
    };

export interface RunState {
  /** 3 desde DEC-137 (sin `ultimaAcampada`); los guardados de la versión 2 no se cargan. */
  readonly version: 3;
  /** Modo de la senda: se elige en createRun y no cambia (DEC-080). */
  readonly muertePermanente: boolean;
  /** Plazas compradas más las iniciales, sin efectos de reliquias (DEC-069). */
  readonly plazas: number;
  /** Ids de `rivales.ensenables` vistos en rivales vencidos (R3). */
  readonly ensenanzasVistas: readonly string[];
  readonly configHash: string;
  /**
   * Conjunto de reglas con el que se creó la senda (`runRulesTag`, DEC-096). Ausente = reglas originales (v1): una
   * senda guardada antes de existir los conjuntos de reglas es de v1.
   */
  readonly reglas?: string;
  readonly seed: number;
  readonly companyId: string;
  readonly ascension: number;
  readonly dia: string | null;
  readonly fase: Fase;
  readonly resultado: "en_curso" | "victoria" | "derrota" | "abandono";
  readonly paradas: Readonly<Record<string, Parada>>;
  readonly visitadas: readonly string[];
  readonly reloj: number;
  readonly descansoUsado: boolean;
  readonly marchaSiguiente: number;
  readonly malosEncuentrosActo: number;
  /**
   * Curaciones que cuentan para el límite del acto en curso (DEC-124, ola 7). Ausente en las sendas guardadas antes
   * del límite: cuenta como 0.
   */
  readonly curacionesActo?: number;
  readonly diaEnCurso: { readonly dia: number; readonly batallas: number; readonly bajas: number };
  readonly diasCerrados: number;
  readonly diasPerfectos: number;
  readonly provisiones: number;
  readonly compania: readonly RunUnit[];
  readonly muertas: readonly RunUnit[];
  readonly unidadesCreadas: number;
  readonly reliquias: readonly string[];
  readonly modificadorSiguiente: string | null;
  readonly pendiente: Pendiente | null;
  readonly cronica: readonly RunEvent[];
}

export type RunAction =
  | { type: "elegirParada"; paradaId: string }
  | { type: "descansar"; descanso: TipoDescanso }
  | { type: "desplegar"; unidades: readonly string[]; casillas?: readonly Cell[] }
  | { type: "elegirBotin"; opcionId: string; unidad?: string }
  | { type: "asignarAscenso"; unidad: string; attr: Attr }
  | { type: "campamento"; accion: TipoDescanso | "entrenar" | "seguir"; unidad?: string }
  | { type: "comprar"; articuloId: string; unidad?: string; objetivo?: string }
  | { type: "salirDelMercado" }
  | { type: "elegirOpcion"; opcionId: string; unidad?: string }
  | { type: "comprarPlaza" }
  | { type: "abandonar" };

export type RunResult =
  | { readonly ok: true; readonly run: RunState; readonly eventos: readonly RunEvent[] }
  | { readonly ok: false; readonly code: string; readonly message: string };

export interface BattleSetup {
  readonly paradaId: string;
  readonly asalto: number;
  readonly asaltos: number;
  readonly plantillaId: string;
  /** PM iniciales arrastrados entre asaltos (vacío en el primero). */
  readonly pmIniciales: Readonly<Record<string, number>>;
  readonly map: GameMap;
  readonly catalog: Catalog;
  readonly armies: readonly ArmyInput[];
  readonly seed: number;
  readonly rival: {
    readonly name: string;
    readonly profileId: string;
    readonly presupuesto: number;
  };
  readonly modificador: string | null;
  readonly reloj: number;
  readonly luz: Luz;
  readonly pvIniciales: Readonly<Record<string, number>>;
  readonly unidades: Readonly<Record<string, string>>;
  /**
   * `experiencia.participaApoyo` de la configuración efectiva (N3-02; ampliación del contrato en R3): `participants`
   * añade las portadoras de un apoyo que cubría a una aliada atacada. Sin él, como `false`.
   */
  readonly participaApoyo?: boolean;
}

/** Error como valor (ESP-009 §3.3, regla 2). */
export const fail = (code: string, message: string): RunResult => ({ ok: false, code, message });
