/**
 * Contrato de estado de La Senda (ESP-009 §3.2). Los nombres y las formas son los del contrato: añadir, no
 * cambiar. DEC-054, DEC-055, DEC-059.
 */
import type {
  Attr,
  Attrs,
  Catalog,
  ClaseReliquia,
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
  readonly galones: number;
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
  readonly minutos: number;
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
  readonly causa: "afinidad" | "reliquia" | "afliccion" | "vigilia" | "modificador";
}

export interface RivalPendiente {
  readonly name: string;
  readonly profileId: string;
  readonly presupuesto: number;
  readonly recargoPlazo: number;
  readonly units: readonly { readonly unitId: string; readonly rank: number }[];
}
export interface OpcionPendiente {
  readonly id: string;
  readonly texto: string;
  /** Ampliación de R2: descripción larga (la de BotinDef, ReliquiaDef…); "" si no hay. */
  readonly descripcion: string;
  readonly coste: { readonly provisiones: number; readonly minutos: number };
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
  readonly terminaVigilia: boolean;
  readonly riesgo: number;
}
export interface Llegada {
  readonly paradaId: string;
  readonly minutos: number;
  readonly reloj: number;
  readonly franja: Franja;
  readonly luz: Luz;
  readonly riesgo: number;
  readonly recargoPlazo: number;
  /** Ampliación de R2: ajustes de atributos previstos al llegar (luz, reliquias y aflicciones con luz, vigilia),
   *  por RunUnit.key; sin el modificador de la batalla, que se fija al entrar. */
  readonly ajustes: Readonly<Record<string, readonly AjusteAtributo[]>>;
}
export interface ArticuloMercado extends OpcionPendiente {
  readonly tipo:
    | "recluta"
    | "reliquia"
    | "ensenanza"
    | "curar"
    | "quitarAfliccion"
    | "quitarMaldicion"
    | "quitarCicatriz";
  readonly vendido: boolean;
  /** Ampliación de R2: la unidad que se recluta (tipo "recluta") y la reliquia que se vende (tipo "reliquia"). */
  readonly unidad: { readonly unitId: string; readonly rank: number } | null;
  readonly reliquiaId: string | null;
  /** Ampliación de R3: la enseñanza que se vende (tipo "ensenanza"); null en los demás. */
  readonly ensenanza: { readonly tipo: TipoEnsenanza; readonly id: string } | null;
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
      /** Ampliación de R2: lo que queda en curso (minutos de la marcha o del descanso, y su pago y cura). */
      readonly enCurso: {
        readonly minutos: number;
        readonly pagado: boolean;
        readonly cura: number;
        readonly coste: number;
        readonly comoAlto: boolean;
      };
    }
  | {
      readonly fase: "despliegue";
      readonly paradaId: string;
      readonly tipo: "batalla" | "elite" | "jefe";
      readonly mapId: string;
      readonly rival: RivalPendiente;
      readonly modificador: string | null;
      readonly reloj: number;
      readonly luz: Luz;
      readonly ajustes: Readonly<Record<string, readonly AjusteAtributo[]>>;
      readonly ajustesRival: readonly (readonly AjusteAtributo[])[];
      readonly maximo: number;
      readonly malheridas: readonly string[];
    }
  | {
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
    }
  | {
      readonly fase: "botin";
      readonly paradaId: string;
      readonly origen: "batalla" | "elite" | "jefe";
      readonly opciones: readonly OpcionPendiente[];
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
    }
  | { readonly tipo: "paradaVisitada"; readonly paradaId: string; readonly tipoParada: TipoParada }
  | {
      readonly tipo: "relojAvanzado";
      readonly minutos: number;
      readonly reloj: number;
      readonly causa: "marcha" | "batalla" | "descanso" | "entrenar" | "encuentro" | "malEncuentro";
    }
  | { readonly tipo: "plazoVencido"; readonly reloj: number }
  | {
      readonly tipo: "descansoHecho";
      readonly descanso: TipoDescanso;
      readonly lugar: "raso" | "campamento";
      readonly pagado: boolean;
      readonly comoAlto: boolean;
      readonly coste: number;
    }
  | { readonly tipo: "vigiliaIniciada"; readonly reloj: number }
  | { readonly tipo: "vigiliaTerminada"; readonly reloj: number }
  | {
      readonly tipo: "diaCerrado";
      readonly dia: number;
      readonly batallas: number;
      readonly caidas: number;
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
        | "diaPerfecto";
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
      readonly causa: "tiempo" | "mercado" | "campamento" | "encuentro";
    }
  | {
      readonly tipo: "unidadMuerta";
      readonly unidad: string;
      readonly nombre: string;
      readonly paradaId: string;
    }
  | {
      readonly tipo: "galonesGanados";
      readonly unidad: string;
      readonly cantidad: number;
      readonly causa:
        "batalla" | "masValiosa" | "eliteOJefe" | "botin" | "campamento" | "encuentro";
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
  | {
      readonly tipo: "ensenanzaAprendida";
      readonly unidad: string;
      readonly tipoEnsenanza: TipoEnsenanza;
      readonly id: string;
    }
  | {
      readonly tipo: "sendaTerminada";
      readonly resultado: "victoria" | "derrota" | "abandono";
      readonly paradaId: string | null;
    };

export interface RunState {
  readonly version: 1;
  readonly configHash: string;
  readonly seed: number;
  readonly companyId: string;
  readonly ascension: number;
  readonly dia: string | null;
  readonly fase: Fase;
  readonly resultado: "en_curso" | "victoria" | "derrota" | "abandono";
  readonly paradas: Readonly<Record<string, Parada>>;
  readonly visitadas: readonly string[];
  readonly reloj: number;
  readonly ultimaAcampada: number;
  readonly descansoUsado: boolean;
  readonly marchaSiguiente: number;
  readonly malosEncuentrosActo: number;
  readonly diaEnCurso: { readonly dia: number; readonly batallas: number; readonly caidas: number };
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
  | { type: "abandonar" };

export type RunResult =
  | { readonly ok: true; readonly run: RunState; readonly eventos: readonly RunEvent[] }
  | { readonly ok: false; readonly code: string; readonly message: string };

export interface BattleSetup {
  readonly paradaId: string;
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
}

/** Error como valor (ESP-009 §3.3, regla 2). */
export const fail = (code: string, message: string): RunResult => ({ ok: false, code, message });
