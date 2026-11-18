---
id: ESP-009
type: especificacion
title: "La Senda: plan de implementación"
status: borrador
tags: [especificacion, plan, roguelite, ola-3, agentes, carriles]
relations:
  refines: [ESP-008]
  traces_to: [REQ-040, REQ-041, REQ-072]
  depends_on: [DEC-054, DEC-055, DEC-056, DEC-057, DEC-058]
  related: [ESP-007, ESP-003, DEC-003, DEC-005, DEC-008, DEC-023, DEC-036, DEC-043, DEC-050]
---

# ESP-009 — La Senda: plan de implementación

> Cómo se construye el diseño de [[ESP-008]]. Está escrito para que lo ejecuten agentes con el modelo Opus 5.5, coordinados por la sesión principal. Los encargos de cada carril están en [okf/plan/senda/](senda/INDEX.md). Estado: **borrador pendiente de la revisión de Miki**.

## 1. Resumen

- **Una fase 0 y tres rondas.** La fase 0 la hace la sesión principal (§5.1). Cada ronda termina jugable y Miki la prueba antes de abrir la siguiente.
- **Tres carriles** por ronda: N (núcleo y datos), C (cliente) y S (simulador y balance). El carril N va primero; C y S van después y en paralelo; la sesión principal integra.
- **Sin servidor y sin tocar el núcleo de reglas**: La Senda es un modo local como el reto diario ([[DEC-054]]).
- **Todo el contenido en datos**: `packages/content/data/senda.json`, validado con un esquema Zod.

| Ronda | Nombre | Qué se puede jugar al terminar | Casos de test (N / C / S) | Estado |
|---|---|---|---|---|
| R1 | Esqueleto jugable | Un acto lineal (4 batallas y jefe) con compañía persistente, heridas, caídas, cicatrices, galones, ascensos, botín, luz del día con noche, puntuación, abandono y guardado | TC-440..469 (440–451 / 452–463 / 464–469) | Pendiente |
| R2 | Senda completa | Tres actos con mapa ramificado, campamento, mercado, 9 encuentros, reliquias, élites, jefes, modificadores, despliegue manual y batalla retomable | TC-470..509 (470–485 / 486–501 / 502–509) | Pendiente |
| R3 | Construcción y rejugabilidad | Enseñanzas y el décimo encuentro, crónica y desbloqueos, ascensiones, senda del día, compartir y calibración final | TC-510..539 (510–519 / 520–533 / 534–539) | Pendiente |

Un caso de test (TC) corresponde a un `describe` de Vitest o a un `test` de Playwright; varios `it` del mismo `describe` comparten TC (§7).

## 2. Arquitectura

```mermaid
flowchart TB
  subgraph datos [packages/content]
    J[data/senda.json]
    E[src/senda.ts<br/>esquema Zod y tipos de datos]
  end
  subgraph nucleo [packages/senda · nuevo · puro]
    R[rng.ts<br/>subsemillas]
    G[generador de mapa y rivales]
    M[máquina de estados de la senda]
    B[batalla: preparación, playBattle y resolución]
    P[bots/ · jugadores automáticos]
  end
  subgraph existentes [sin cambios]
    RC[packages/rules-core]
    AI[packages/ai]
    PR[packages/protocol]
  end
  subgraph cliente [apps/client]
    GS[game/senda/<br/>sesión y guardado]
    UI[ui/senda/<br/>pantallas]
    LC[net/LocalConnection]
  end
  SIM[apps/sim/src/senda.ts]
  J --> E --> M
  R --> G --> M
  M --> B
  B --> RC
  B --> AI
  G --> PR
  M --> GS --> UI
  B --> GS
  GS --> LC
  P --> SIM
  M --> SIM
```

| Pieza | Dónde | Responsabilidad | Carril |
|---|---|---|---|
| Esquema y tipos de datos | `packages/content/src/senda.ts` | `SendaConfig` en Zod; `parseSendaConfig()` | N |
| Datos | `packages/content/data/senda.json` | Compañías, actos, rivales, reliquias, encuentros y todos los números | N (estructura y valores iniciales); S (solo valores numéricos, al calibrar) |
| Núcleo de la senda | `packages/senda/src/` (salvo `bots/`) | Funciones puras: crear, acciones legales, aplicar acción, preparar, jugar y resolver batalla, puntuar, serializar | N |
| Jugadores automáticos | `packages/senda/src/bots/` | Políticas que eligen una acción legal; `runSenda()` juega una senda entera | S |
| Simulador | `apps/sim/src/senda.ts` | Lanza miles de sendas y genera el informe de balance | S |
| Sesión y guardado | `apps/client/src/game/senda/` | Estado en `localStorage`, adaptador a `LocalConnectionOptions` | C |
| Pantallas | `apps/client/src/ui/senda/` y `ui/senda.css` | Inicio, compañía, mapa, antes y después de la batalla, botín, ascenso, campamento, mercado, encrucijada, fin, crónica | C |
| Dependencias y lockfile | `packages/senda/package.json`, `apps/client/package.json`, `apps/sim/package.json`, `pnpm-lock.yaml` | Alta de `@perfectday/senda` y del script `senda` del simulador | N, solo en R1 |

`packages/senda` depende de `@perfectday/content`, `@perfectday/rules-core`, `@perfectday/protocol`, `@perfectday/ai` y `zod` (la misma versión que usa `packages/content`). No importa nada del cliente, del DOM ni del reloj del sistema: la fecha y la semilla llegan siempre como parámetros.

## 3. Contrato

El contrato es este apartado. El carril N lo implementa tal cual al principio de R1, **con todos los tipos completos desde R1** aunque parte del comportamiento llegue en R2 o R3 (lo que aún no está implementado devuelve `{ ok: false, code: "NO_DISPONIBLE" }`, nunca lanza). Los nombres son los definitivos. Ampliar el contrato (añadir) está permitido si se anota en el informe; cambiar o quitar algo exige avisar antes a la sesión principal.

### 3.1 Datos (`packages/content/src/senda.ts`)

```ts
import type { Attr } from "./types";

export type ActoId = "alba" | "mediodia" | "ocaso";
export type TipoParada = "batalla" | "elite" | "jefe" | "encrucijada" | "campamento" | "mercado";
export type TipoEnsenanza = "arma" | "hechizo" | "apoyo";
/** Unidad en datos: un id del catálogo o "azar" (se sortea con la subsemilla del uso). */
export interface UnidadRef { readonly unitId: string; readonly rank: number } // unitId admite "azar"

export interface SendaConfig {
  readonly version: 1;
  /** Luz inicial de una senda = porActo × actos.length (240 × 3 = 720; en R1, con un acto, 240). */
  readonly luz: { readonly porActo: number; readonly recargoPorHora: number; readonly recargoMax: number };
  readonly compania: {
    readonly max: number; readonly despliegueMax: number; readonly maxPorClase: number;
    readonly maxHeroes: number; readonly rangoHeroe: number;
    /** Provisiones iniciales = max(0, provisionesBase − coste en puntos de la compañía). */
    readonly provisionesBase: number;
  };
  readonly companias: readonly {
    readonly id: string; readonly name: string; readonly description: string;
    readonly units: readonly UnidadRef[];
    readonly desbloqueo?: string;            // id de DesbloqueoDef que la habilita; sin él, siempre disponible
  }[];
  /** R1: un solo acto ("alba"). R2: los tres. Cada acto tiene `etapas` etapas y después su jefe. */
  readonly actos: readonly { readonly id: ActoId; readonly name: string; readonly etapas: number; readonly rangoMaxRival: number }[];
  readonly generador: {
    readonly paradasPorEtapa: readonly [number, number];   // mínimo y máximo; R1: [1, 1]
    readonly pesos: Readonly<Record<"batalla" | "elite" | "encrucijada" | "campamento" | "mercado", number>>;
    /** Probabilidad de que una batalla o élite lleve un modificador sorteado (R1: 0). */
    readonly probModificador: number;
  };
  readonly rivales: {
    readonly presupuestoBase: number; readonly presupuestoPorParada: number; readonly multElite: number;
    readonly candidatos: number;
    readonly perfilBatalla: string;          // ProfileId de las batallas normales: "equilibrada"
    readonly reglas: { readonly minUnits: number; readonly maxUnits: number; readonly maxPerClass: number };
    /** `units` es una cantera de ids de unidad, no una composición fija (§4.6). */
    readonly elites: readonly { readonly id: string; readonly name: string; readonly profileId: string; readonly units: readonly string[] }[];
    /** Jefes de acto no finales: una élite sorteada, con tope de rango y presupuesto ampliados. */
    readonly jefes: { readonly rangoExtra: number; readonly mult: number };
    /** Jefe del último acto: `units` es su núcleo fijo; el resto del presupuesto × mult se rellena (§4.6). */
    readonly jefeFinal: { readonly name: string; readonly profileId: string; readonly mult: number; readonly units: readonly { readonly unitId: string; readonly rank: number }[] };
  };
  readonly caidas: {
    readonly pvRetorno: number; readonly umbralMalherida: number; readonly maxCicatrices: number;
    readonly cicatrices: readonly { readonly id: string; readonly name: string; readonly attr: Attr; readonly delta: number }[];
  };
  readonly galones: { readonly porBatalla: number; readonly masValiosa: number; readonly eliteOJefe: number; readonly umbrales: Readonly<Record<string, number>> }; // {"2":2,"3":5,"4":9,"5":14}
  readonly economia: { readonly batalla: number; readonly elite: number; readonly jefe: number; readonly rapidezUtReferencia: number; readonly rapidezPaso: number; readonly rapidezMax: number };
  readonly botin: { readonly opciones: number; readonly tabla: readonly BotinDef[] };
  readonly recompensaElite: { readonly reliquias: number };                        // R2
  readonly recompensaJefe: { readonly reliquias: number; readonly cura: number };  // R2
  readonly campamento: { readonly curaDescanso: number; readonly luzDescanso: number; readonly galonesEntrenar: number; readonly luzEntrenar: number }; // R2
  readonly mercado: {                                                              // R2
    readonly multPrecio: number;             // 1; las ascensiones lo suben
    readonly reclutas: { readonly ofertas: number; readonly rangos: Readonly<Record<ActoId, readonly number[]>> };
    readonly reliquias: { readonly ofertas: number; readonly precioMin: number; readonly precioMax: number };
    readonly ensenanzas: { readonly ofertas: number; readonly arma: number; readonly hechizo: number; readonly apoyo: number }; // R3; en R2 ofertas = 0
    readonly curar: number; readonly quitarCicatriz: number;
  };
  readonly reliquias: readonly ReliquiaDef[];        // R2
  readonly encuentros: readonly EncuentroDef[];      // R2 (9) y R3 (el décimo)
  readonly modificadores: readonly ModificadorDef[]; // R2
  readonly ensenanzas: { readonly accionesMax: number };                           // R3; 4
  readonly puntuacion: Readonly<Record<"batalla" | "elite" | "jefe" | "minutoDeLuz" | "unidadViva" | "cicatriz" | "muerte", number>>;
  readonly nombres: readonly string[];               // al menos 24
  readonly ascensiones: readonly AscensionDef[];     // R3
  readonly desbloqueos: readonly DesbloqueoDef[];    // R3
}

export interface BotinDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly peso: number;                   // peso en el sorteo de la oferta; 0 = no se ofrece
  readonly efectos: readonly Efecto[];
}
export interface ReliquiaDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly familia: "atributos" | "curacion" | "economia" | "galones" | "luz";
  readonly efecto: EfectoReliquia;
}
export interface EncuentroDef {
  readonly id: string; readonly name: string; readonly texto: string;
  readonly opciones: readonly {
    readonly id: string; readonly texto: string;
    readonly coste?: { readonly provisiones: number };   // lo que hay que poder pagar para elegirla
    readonly efectos: readonly Efecto[];                 // puede estar vacía («Seguir el camino»)
  }[];
}
export interface ModificadorDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly peso: number;                   // peso en el sorteo de §4.6; 0 = solo llega por un encuentro
  readonly efectos: readonly EfectoModificador[];
}
export type EfectoModificador =
  | { readonly kind: "atributo"; readonly bando: "compania" | "rival" | "ambos"; readonly attr: Attr; readonly delta: number }
  | { readonly kind: "pvInicial"; readonly bando: "compania" | "rival" | "ambos"; readonly factor: number }
  | { readonly kind: "refuerzo"; readonly unidades: number; readonly rank: number }; // el rival suma la unidad más barata del catálogo
export interface AscensionDef {
  readonly nivel: number; readonly name: string; readonly description: string;
  /** Ajustes sobre la configuración; `ruta` es una ruta con puntos a un número de SendaConfig ("luz.porActo"). */
  readonly ajustes: readonly { readonly ruta: string; readonly op: "sumar" | "multiplicar" | "fijar"; readonly valor: number }[];
}
export interface DesbloqueoDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly hito:
    | { readonly kind: "actoTerminado"; readonly acto: ActoId }
    | { readonly kind: "victoria"; readonly ascension?: number; readonly companyId?: string };
  readonly otorga:
    | { readonly kind: "compania"; readonly id: string }
    | { readonly kind: "ascension"; readonly nivel: number }
    | { readonly kind: "estandarte"; readonly companyId: string };
}
export function parseSendaConfig(raw: unknown): { ok: true; config: SendaConfig } | { ok: false; errors: readonly string[] };
```

`parseSendaConfig` valida, además de la forma: ids únicos en cada lista; que toda referencia interna exista (reliquias, modificadores, cicatrices y desbloqueos citados por efectos o compañías); que cada `ruta` de ascensión apunte a un número; y que `actos`, `companias`, `nombres` y `botin.tabla` no estén vacíos. Que los ids de unidad, arma, hechizo, apoyo y perfil existan en el catálogo lo comprueba `createRun` (código `CONFIG_INVALIDA`), porque el esquema no conoce el catálogo.

Los efectos salen de un **vocabulario cerrado** (unión discriminada por `kind`), sin código por reliquia ni por encuentro:

```ts
export type Efecto =
  | { kind: "provisiones"; cantidad: number }                              // puede ser negativa; las provisiones no bajan de 0
  | { kind: "luz"; minutos: number }                                       // puede ser negativa; la luz sí puede bajar de 0
  | { kind: "curar"; fraccion: number; a: "todas" | "elegida" | "azar" }   // fracción de los PV máximos
  | { kind: "herir"; fraccion: number; a: "todas" | "elegida" | "azar" }   // fracción de los PV máximos; nunca deja menos de 1 PV
  | { kind: "galones"; cantidad: number; a: "elegida" | "todas" }
  | { kind: "cicatriz"; accion: "quitar" | "poner"; a: "elegida" | "azar" }
  | { kind: "reliquia"; id: string }                                       // id concreto o "azar"
  | { kind: "reclutar"; unidad: UnidadRef; cicatrices?: number }
  | { kind: "modificadorSiguiente"; id: string }
  | { kind: "ensenanza"; tipo: TipoEnsenanza | "azar"; id: string };       // R3; id concreto o "azar"

export type EfectoReliquia =
  | { kind: "atributo"; attr: Attr; delta: number; filtro: FiltroUnidad }  // se suma a los atributos de la unidad
  | { kind: "curaTrasBatalla"; fraccion: number }
  | { kind: "pvRetorno"; fraccion: number }                                // sustituye a caidas.pvRetorno
  | { kind: "provisionesPorBatalla"; cantidad: number }
  | { kind: "galonesMasValiosa"; cantidad: number }                        // sustituye a galones.masValiosa
  | { kind: "luz"; minutos: number }                                       // una sola vez, al conseguirla
  | { kind: "costeDescanso"; factor: number };

export type FiltroUnidad =
  | { kind: "todas" }
  | { kind: "clases"; classIds: readonly string[] }
  | { kind: "rangoMin"; rank: number }
  | { kind: "rangoMax"; rank: number }
  | { kind: "atributoMax"; attr: Attr; valor: number }   // sobre los atributos persistentes, sin reliquias
  | { kind: "conHechizo" };
```

Reglas de los efectos:

1. Todos los efectos `a: "elegida"` de una misma opción se aplican a la misma unidad, la que llega en el campo `unidad` de la acción. Si la opción tiene algún efecto así, la acción sin `unidad` se rechaza con `FALTA_UNIDAD`.
2. `a: "azar"` y los ids `"azar"` de `reclutar` se sortean al aplicar el efecto, con la subsemilla de §4.2. Los ids `"azar"` de `reliquia` y `ensenanza` se resuelven **al generar la oferta**, para que el jugador vea qué recibe (ESP-008 §11.3): en `Pendiente` ya aparecen con su id concreto.
3. Una opción no está disponible si no se puede pagar su `coste` (`PROVISIONES_INSUFICIENTES`), si recluta con la compañía llena (`COMPANIA_LLENA`) o por encima del límite por clase de unidad (`LIMITE_DE_CLASE`), si quita una cicatriz y nadie tiene (`OBJETIVO_INVALIDO`), o si da una reliquia y no queda ninguna sin conseguir (`SIN_RELIQUIAS`).
4. «Entrenamiento al alba» (ESP-008 §8.4) se expresa como `galones` 2 a la elegida más `herir` 0,20 a la elegida: como las heridas se arrastran, equivale a empezar la siguiente batalla con un 20 % menos de PV.

### 3.2 Estado y funciones (`packages/senda/src/index.ts`)

```ts
import type { Attr, Attrs, Catalog, GameMap } from "@perfectday/content";
import type { ArmyInput, Cell, DomainEvent, MatchState } from "@perfectday/rules-core";
import type { Evaluator } from "@perfectday/ai";

export interface SendaCtx { readonly catalog: Catalog; readonly maps: readonly GameMap[]; readonly config: SendaConfig }

export type Fase = "mapa" | "despliegue" | "batalla" | "botin" | "ascenso" | "campamento" | "mercado" | "encrucijada" | "fin";

export interface RunUnit {
  readonly key: string;            // estable en toda la senda: "u1", "u2"…
  readonly unitId: string;         // siempre el id del catálogo base (la variante de R3 solo existe en BattleSetup)
  readonly nombre: string;
  readonly rank: number;
  readonly attrs: Attrs;           // persistentes: base + puntos de rango + ascensos − cicatrices; sin reliquias
  readonly pv: number;             // PV actuales; entre 1 y unitMaxPv()
  readonly galones: number;
  readonly cicatrices: readonly { readonly id: string; readonly attr: Attr | null }[]; // attr null = cicatriz sin efecto
  readonly ensenanzas: readonly { readonly tipo: TipoEnsenanza; readonly id: string }[];
  readonly historial: { readonly batallas: number; readonly bajas: number; readonly masValiosa: number; readonly caidas: number };
}

export interface Parada {
  readonly id: string;             // "a1e2p0": acto 1, etapa 2, parada 0; el jefe del acto 1 es "a1e5p0"
  readonly acto: number; readonly etapa: number;   // ambos desde 1; el jefe ocupa la etapa etapas + 1
  readonly tipo: TipoParada;
  readonly siguientes: readonly string[];          // paradas de la etapa siguiente del mismo acto; vacío en el jefe
}

export interface RivalPendiente {
  readonly name: string; readonly profileId: string;
  readonly presupuesto: number;                    // ya con élite, jefe y recargo de la noche
  readonly recargoNoche: number;                   // 0 … recargoMax
  readonly units: readonly { readonly unitId: string; readonly rank: number }[];
}
export interface OpcionPendiente {
  readonly id: string; readonly texto: string;
  readonly coste: { readonly provisiones: number; readonly luz: number };  // 0 si no cuesta
  readonly efectos: readonly Efecto[];             // con los "azar" de reliquia y enseñanza ya resueltos
  readonly pideUnidad: boolean;
  readonly disponible: boolean; readonly motivo: string | null;            // código de error si no está disponible
}
export interface ArticuloMercado extends OpcionPendiente {
  readonly tipo: "recluta" | "reliquia" | "ensenanza" | "curar" | "quitarCicatriz";
  readonly vendido: boolean;                       // recluta, reliquia y enseñanza se venden una vez; curar y quitar cicatriz se repiten
}
/** Lo que la fase actual espera del jugador. Es null solo en las fases "mapa" y "fin". */
export type Pendiente =
  | { readonly fase: "despliegue"; readonly paradaId: string; readonly tipo: "batalla" | "elite" | "jefe"; readonly mapId: string;
      readonly rival: RivalPendiente; readonly modificador: string | null;
      readonly maximo: number; readonly malheridas: readonly string[] }
  | { readonly fase: "batalla"; readonly paradaId: string; readonly tipo: "batalla" | "elite" | "jefe"; readonly mapId: string;
      readonly rival: RivalPendiente; readonly modificador: string | null;
      readonly desplegadas: readonly string[]; readonly casillas: readonly Cell[] }
  | { readonly fase: "botin"; readonly paradaId: string; readonly origen: "batalla" | "elite" | "jefe"; readonly opciones: readonly OpcionPendiente[] }
  | { readonly fase: "ascenso"; readonly unidad: string; readonly rangoNuevo: number; readonly punto: number; readonly puntos: number;
      readonly opciones: readonly Attr[] }          // exactamente 2 atributos distintos
  | { readonly fase: "campamento"; readonly paradaId: string; readonly opciones: readonly OpcionPendiente[] } // ids "descansar", "entrenar", "seguir"
  | { readonly fase: "mercado"; readonly paradaId: string; readonly articulos: readonly ArticuloMercado[] }
  | { readonly fase: "encrucijada"; readonly paradaId: string; readonly encuentroId: string; readonly texto: string; readonly opciones: readonly OpcionPendiente[] };

/** Registro de lo ocurrido. Unión por `tipo`; `unidad` es siempre RunUnit.key. */
export type RunEvent =
  | { readonly tipo: "sendaIniciada"; readonly seed: number; readonly companyId: string; readonly ascension: number; readonly dia: string | null }
  | { readonly tipo: "paradaVisitada"; readonly paradaId: string; readonly tipoParada: TipoParada }
  | { readonly tipo: "batallaResuelta"; readonly paradaId: string; readonly ganada: boolean;
      readonly motivo: "victoria" | "derrota" | "empate" | "atascada"; readonly ut: number; readonly rival: string; readonly masValiosa: string | null }
  | { readonly tipo: "luzCambiada"; readonly minutos: number; readonly luz: number; readonly causa: "batalla" | "campamento" | "encuentro" | "reliquia" }
  | { readonly tipo: "nocheCaida"; readonly paradaId: string }
  | { readonly tipo: "provisionesCambiadas"; readonly cantidad: number; readonly provisiones: number; readonly causa: "batalla" | "botin" | "mercado" | "encuentro" | "reliquia" }
  | { readonly tipo: "pvCambiados"; readonly unidad: string; readonly delta: number; readonly pv: number; readonly causa: "batalla" | "cura" | "herida" | "recorte" }
  | { readonly tipo: "unidadCaida"; readonly unidad: string; readonly pv: number; readonly malherida: boolean }
  | { readonly tipo: "cicatrizRecibida"; readonly unidad: string; readonly cicatrizId: string; readonly attr: Attr | null }
  | { readonly tipo: "cicatrizQuitada"; readonly unidad: string; readonly cicatrizId: string }
  | { readonly tipo: "unidadMuerta"; readonly unidad: string; readonly nombre: string; readonly paradaId: string }
  | { readonly tipo: "galonesGanados"; readonly unidad: string; readonly cantidad: number; readonly causa: "batalla" | "masValiosa" | "eliteOJefe" | "botin" | "campamento" | "encuentro" }
  | { readonly tipo: "ascenso"; readonly unidad: string; readonly rango: number }
  | { readonly tipo: "atributoSubido"; readonly unidad: string; readonly attr: Attr }
  | { readonly tipo: "botinElegido"; readonly paradaId: string; readonly opcionId: string }
  | { readonly tipo: "campamentoUsado"; readonly paradaId: string; readonly accion: "descansar" | "entrenar" | "seguir" }
  | { readonly tipo: "compra"; readonly paradaId: string; readonly articuloId: string; readonly precio: number }
  | { readonly tipo: "opcionElegida"; readonly paradaId: string; readonly encuentroId: string; readonly opcionId: string }
  | { readonly tipo: "reliquiaObtenida"; readonly reliquiaId: string }
  | { readonly tipo: "unidadReclutada"; readonly unidad: string; readonly unitId: string; readonly rank: number }
  | { readonly tipo: "modificadorFijado"; readonly id: string }
  | { readonly tipo: "ensenanzaAprendida"; readonly unidad: string; readonly tipoEnsenanza: TipoEnsenanza; readonly id: string } // R3
  | { readonly tipo: "sendaTerminada"; readonly resultado: "victoria" | "derrota" | "abandono"; readonly paradaId: string | null };

export interface RunState {
  readonly version: 1;
  readonly configHash: string;     // stableHash(ctx.config) al crear la senda
  readonly seed: number;
  readonly companyId: string;
  readonly ascension: number;
  readonly dia: string | null;     // senda del día (AAAA-MM-DD) o null
  readonly fase: Fase;
  readonly resultado: "en_curso" | "victoria" | "derrota" | "abandono";
  readonly paradas: Readonly<Record<string, Parada>>;
  readonly visitadas: readonly string[];   // en orden; la última es la actual
  readonly luzInicial: number;     // luz con la que empezó la senda (ya con ascensiones); la hora es 06:00 + (luzInicial − luz)
  readonly luz: number;            // minutos que quedan; 0 o menos = noche
  readonly provisiones: number;
  readonly compania: readonly RunUnit[];
  readonly muertas: readonly RunUnit[];    // muertes definitivas, con el estado que tenían al morir
  readonly unidadesCreadas: number;        // contador para la siguiente key
  readonly reliquias: readonly string[];
  readonly modificadorSiguiente: string | null;  // fijado por un encuentro para la próxima batalla
  readonly pendiente: Pendiente | null;
  readonly cronica: readonly RunEvent[];   // todos los eventos de la senda, en orden
}

export type RunAction =
  | { type: "elegirParada"; paradaId: string }
  | { type: "desplegar"; unidades: readonly string[]; casillas?: readonly Cell[] }
  | { type: "elegirBotin"; opcionId: string; unidad?: string }
  | { type: "asignarAscenso"; unidad: string; attr: Attr }
  | { type: "campamento"; accion: "descansar" | "entrenar" | "seguir"; unidad?: string }
  | { type: "comprar"; articuloId: string; unidad?: string }
  | { type: "salirDelMercado" }
  | { type: "elegirOpcion"; opcionId: string; unidad?: string }
  | { type: "abandonar" };

export type RunResult =
  | { readonly ok: true; readonly run: RunState; readonly eventos: readonly RunEvent[] }   // los eventos de esta acción
  | { readonly ok: false; readonly code: string; readonly message: string };

export function subSeed(seed: number, ...etiquetas: readonly (string | number)[]): number;
export function createRun(ctx: SendaCtx, input: { seed: number; companyId: string; ascension?: number; dia?: string | null; desbloqueos?: readonly string[] }): RunResult;
export function legalActions(ctx: SendaCtx, run: RunState): readonly RunAction[];
export function applyAction(ctx: SendaCtx, run: RunState, action: RunAction): RunResult;

/** Atributos de una unidad de la compañía con las reliquias aplicadas y suelo 1; y sus PV máximos. */
export function unitAttrs(ctx: SendaCtx, run: RunState, key: string): Attrs;
export function unitMaxPv(ctx: SendaCtx, run: RunState, key: string): number;

export interface BattleSetup {
  readonly paradaId: string;
  readonly map: GameMap;
  readonly catalog: Catalog;                 // el base, o runCatalog() si hay enseñanzas (R3)
  readonly armies: readonly ArmyInput[];     // A = compañía, B = rival; todas las unidades con `attrs` ya calculados
  readonly seed: number;                     // subSeed(run.seed, "batalla", paradaId)
  readonly rival: { readonly name: string; readonly profileId: string; readonly presupuesto: number };
  readonly modificador: string | null;
  readonly pvIniciales: Readonly<Record<string, number>>; // id de unidad en partida ("A1", "B2") → PV; incluye a todas
  readonly unidades: Readonly<Record<string, string>>;    // "A1" → RunUnit.key (solo bando A)
}
export function battleSetup(ctx: SendaCtx, run: RunState): BattleSetup;                 // solo en fase "batalla"; fuera de ella lanza
export function applyInitialPv(state: MatchState, setup: BattleSetup): MatchState;      // para LocalConnection.prepare
export function playBattle(ctx: SendaCtx, setup: BattleSetup, opts?: { maxEvents?: number; evaluatorsA?: readonly Evaluator[] }):
  { readonly state: MatchState; readonly events: readonly DomainEvent[]; readonly atascada: boolean };
export function resolveBattle(ctx: SendaCtx, run: RunState, outcome: { state: MatchState; events: readonly DomainEvent[] }): RunResult;
/** Unidad más valiosa de un bando (id de partida), con la misma regla que battleReport() del cliente (DEC-044). */
export function mostValuable(events: readonly DomainEvent[], state: MatchState, side: "A" | "B"): string | null;

export function runScore(ctx: SendaCtx, run: RunState): { readonly total: number; readonly lineas: readonly { readonly concepto: string; readonly puntos: number }[]; readonly diaPerfecto: boolean };
export function serializeRun(run: RunState): string;
export function parseRun(ctx: SendaCtx, text: string): { ok: true; run: RunState } | { ok: false; code: "FORMATO" | "VERSION" | "CONFIG_DISTINTA" };
export function runCatalog(ctx: SendaCtx, run: RunState): Catalog;               // R3; en R1 y R2 devuelve ctx.catalog
export function runUnlocks(ctx: SendaCtx, run: RunState): readonly string[];     // R3; ids de DesbloqueoDef que gana esta senda; en R1 y R2, []
/** Configuración con los ajustes de las ascensiones 1..ascension aplicados. Identidad en R1 y R2. Todas las funciones del contrato la derivan de `run.ascension`; nadie la guarda. El cliente la usa para mostrar datos antes de crear la senda. */
export function effectiveConfig(ctx: SendaCtx, ascension: number): SendaConfig;
export function shareText(ctx: SendaCtx, run: RunState): string;                 // R3; en R1 y R2 devuelve ""
```

`packages/senda/src/index.ts` reexporta además los tipos de datos de §3.1 y, desde R1, `export * from "./bots"` (el carril N crea `bots/index.ts` vacío; lo rellena el carril S).

### 3.3 Reglas del contrato

1. **Pureza**: ninguna función lee reloj, red, almacenamiento ni `Math.random`. Mismas entradas, misma salida.
2. **Errores como valores**: una acción ilegal devuelve `{ ok: false, code }`; no lanza. La única excepción es `battleSetup` fuera de la fase `batalla`, que es un error de programación. Códigos, en mayúsculas y en español:

| Código | Cuándo |
|---|---|
| `SEMILLA_INVALIDA` | `seed` no es un entero entre 0 y 4 294 967 295 |
| `DIA_INVALIDO` | `dia` no tiene la forma `AAAA-MM-DD` o no es una fecha real |
| `COMPANIA_DESCONOCIDA`, `COMPANIA_BLOQUEADA`, `ASCENSION_BLOQUEADA` | `createRun` con una compañía que no existe, o que exige un desbloqueo que no llega en `desbloqueos`, o con una ascensión sin su desbloqueo |
| `CONFIG_INVALIDA` | La configuración cita un id que no existe en el catálogo |
| `FASE_INCORRECTA` | La acción no corresponde a la fase actual |
| `SENDA_TERMINADA` | Cualquier acción en fase `fin` |
| `PARADA_NO_CONECTADA` | `elegirParada` con una parada que no es elegible |
| `DESPLIEGUE_INVALIDO` | Unidades repetidas, desconocidas, ninguna, más de `despliegueMax`, o `casillas` que no valen |
| `OPCION_DESCONOCIDA`, `FALTA_UNIDAD`, `UNIDAD_DESCONOCIDA`, `OBJETIVO_INVALIDO` | Opción, artículo o unidad que no existe o no sirve para ese efecto |
| `ATRIBUTO_NO_OFRECIDO` | `asignarAscenso` con un atributo que no está entre los 2 ofrecidos, o con otra unidad |
| `PROVISIONES_INSUFICIENTES`, `COMPANIA_LLENA`, `LIMITE_DE_CLASE`, `SIN_RELIQUIAS`, `ARTICULO_VENDIDO` | Compras y opciones que no se pueden pagar o aplicar |
| `ACCIONES_MAXIMAS` | Enseñar una acción más a una unidad que ya tiene `ensenanzas.accionesMax` (R3) |
| `BATALLA_AJENA` | `resolveBattle` con un estado cuya semilla no es la de `battleSetup` |
| `NO_DISPONIBLE` | Parte del contrato que llega en una ronda posterior |

3. **`legalActions` y `applyAction`**:
   - Toda acción que devuelve `legalActions` la acepta `applyAction`.
   - `legalActions` enumera una acción por cada combinación válida de opción y `unidad`. Para `desplegar` devuelve solo **representantes canónicos**: cada subconjunto no vacío de la compañía de hasta `despliegueMax` unidades, con `unidades` en orden de `key` y sin `casillas` (62 acciones como máximo).
   - `applyAction` acepta además, y solo para `desplegar`, cualquier orden de `unidades` y cualquier `casillas` válidas (R2). Fuera de eso, lo que no está en `legalActions` se rechaza.
   - En fase `batalla` la única acción legal es `abandonar`; de la batalla se sale con `resolveBattle`. En fase `fin` no hay ninguna. En las demás fases `abandonar` es siempre legal.
4. **Subsemillas** ([[DEC-058]]): cada sorteo usa `subSeed(run.seed, etiqueta, …)` con las etiquetas de §4.2. Lo que pasa en una parada no cambia lo que se sortea en otra.
5. **Serialización versionada**: `serializeRun` es `JSON.stringify` del estado (sin `Map`, `Set`, funciones ni `undefined` con significado). `parseRun` valida con Zod y no lanza: `FORMATO` si no es JSON o no encaja, `VERSION` si `version` no es 1, `CONFIG_DISTINTA` si `configHash` no coincide con `stableHash(ctx.config)`.
6. **Atributos**: después de cicatrices, reliquias o modificadores, ningún atributo queda por debajo de 1. No hay tope superior: una unidad puede superar `rules.balance.attrMax` del catálogo y la batalla debe funcionar igual.
7. **PV**: `unitMaxPv = round(unitAttrs.VIT × catalog.rules.damageScale)`. `RunUnit.pv` se recorta a ese máximo cada vez que cambian los atributos, el rango o las reliquias (evento `pvCambiados` con causa `recorte`), y nunca baja de 1 en una unidad de la compañía. Todo porcentaje de cura, herida o retorno es una fracción de `unitMaxPv`, redondeada con `Math.round`.
8. **Semilla y día**: si `createRun` recibe `dia`, la semilla es el entero `AAAAMMDD` de ese día y `seed` se ignora.

### 3.4 Máquina de estados

```mermaid
stateDiagram-v2
  [*] --> mapa: createRun
  mapa --> despliegue: elegirParada (batalla, élite o jefe)
  mapa --> campamento: elegirParada
  mapa --> mercado: elegirParada
  mapa --> encrucijada: elegirParada
  despliegue --> batalla: desplegar
  batalla --> botin: resolveBattle (victoria)
  batalla --> fin: resolveBattle (derrota, empate o atascada)
  batalla --> fin: resolveBattle (victoria sobre el jefe del último acto)
  botin --> ascenso: elegirBotin, si alguien asciende
  botin --> mapa: elegirBotin
  campamento --> ascenso: entrenar, si asciende
  campamento --> mapa
  encrucijada --> ascenso: elegirOpcion, si alguien asciende
  encrucijada --> mapa
  mercado --> mapa: salirDelMercado
  ascenso --> mapa: último punto asignado
  mapa --> fin: abandonar (legal en toda fase salvo fin)
```

| Transición | Qué hace el núcleo |
|---|---|
| `createRun` | Valida la entrada; calcula la configuración efectiva (ascensiones, R3); genera las paradas de **todos** los actos; crea la compañía (`key`, nombre, atributos, PV al máximo); provisiones y luz iniciales (`luzInicial` = `luz.porActo × actos.length`); fase `mapa` |
| `elegirParada` | Elegibles: las paradas de la etapa 1 del primer acto al empezar; `siguientes` de la última visitada después; tras vencer a un jefe, las de la etapa 1 del acto siguiente. Añade la parada a `visitadas`. En paradas de combate fija mapa, rival (con el recargo de la noche según la luz de ese momento) y modificador, y los guarda en `pendiente` |
| `desplegar` | Guarda unidades y casillas (las de `autoDeploy` si no llegan) y pasa a `batalla` |
| `resolveBattle` | §4.6: resultado, luz, heridas, caídas, cicatrices, muertes, galones, provisiones, curas, historial y oferta de botín |
| `elegirBotin`, `campamento`, `elegirOpcion`, `comprar` | Cobran el coste, aplican los efectos y registran los eventos. Tras ellos (salvo `comprar`) se comprueba si alguna unidad alcanza el umbral de galones de su rango siguiente |
| `asignarAscenso` | Suma 1 al atributo elegido. Tras el último punto sube el rango. Si quedan más ascensos (otra unidad u otro rango), genera el siguiente `pendiente`; si no, vuelve a `mapa` |
| `abandonar` | Fase `fin`, resultado `abandono`, evento `sendaTerminada` |

Detalles del ascenso: se procesan por orden de `key` y de rango; los puntos de un ascenso son `attrPoints(rango nuevo) − attrPoints(rango anterior)` de `catalog.ranks` (2, 2, 2 y 4 con el catálogo actual); los 2 atributos de cada punto se sortean con `pickWeightedAttr` y los pesos de crecimiento de la clase de unidad, el segundo excluyendo al primero. Una unidad no asciende a `compania.rangoHeroe` si la compañía ya tiene `maxHeroes` héroes: conserva sus galones y su rango.

## 4. Decisiones técnicas

### 4.1 Modo local, sin servidor ([[DEC-054]])

Como el reto diario ([[DEC-043]]): todo se ejecuta en el navegador con `LocalConnection`. La validación en servidor por reproducción queda para O3-4 y es posible porque el núcleo es puro y determinista.

### 4.2 Subsemillas por parada ([[DEC-058]])

`subSeed(seed, ...etiquetas)` es el entero de los 8 primeros dígitos hexadecimales de `stableHash([seed, ...etiquetas])` de `packages/content`. `stableHash` devuelve la cadena `"sha256:<hex>"`, así que es `parseInt(hash.slice(7, 15), 16)`: un entero entre 0 y 4 294 967 295.

El generador pseudoaleatorio de los sorteos de la senda es propio de `packages/senda/src/rng.ts` (mulberry32, como el de `apps/client/src/game/dailyChallenge.ts`). Donde una función del núcleo de reglas pide su propio generador (`rollRankAttrs`) se usa `createRng(subSeed(…))`. Las tiradas dentro de la batalla siguen siendo las del núcleo de reglas ([[DEC-008]]).

| Etiquetas | Sorteo |
|---|---|
| `("mapa", acto)` | Paradas y caminos del acto |
| `("jefes")` | Qué élite es el jefe de cada acto no final (sin repetir) |
| `("nombre", key)` | Nombre propio de la unidad; si ya está en uso, el siguiente libre de la lista |
| `("atributos", key)` | Atributos iniciales de una unidad de la compañía o de un recluta: `rollRankAttrs(catalog, unitId, rank, createRng(subSeed(seed, "atributos", key))).attrs` |
| `("compania", indice)` | Unidad `"azar"` de una compañía inicial |
| `("mapa-batalla", paradaId)` | Mapa de la batalla, entre `ctx.maps` ordenados por `id` |
| `("elite", paradaId)` | Qué élite ocupa una parada de élite |
| `("rival", paradaId, candidato)` | Cada ejército candidato del rival |
| `("atributos-rival", paradaId, indice)` | Atributos de cada unidad rival, con `rollRankAttrs`. Es lo único que `battleSetup` sortea: la composición del rival, el mapa y el modificador se sortean al entrar en la parada y quedan guardados en `pendiente` (`pendiente.rival.units`, `pendiente.mapId`, `pendiente.modificador`); `battleSetup` los lee de ahí y no los vuelve a sortear. La unidad de «Refuerzos» ya figura en `pendiente.rival.units` |
| `("modificador", paradaId)` | Si la batalla lleva modificador y cuál |
| `("batalla", paradaId)` | Semilla de la partida |
| `("cicatriz", key, paradaId)` | Cicatriz que recibe una unidad |
| `("botin", paradaId)` | Oferta de botín o de reliquias |
| `("ascenso", key, rango, punto)` | Los 2 atributos ofrecidos en un punto de ascenso |
| `("mercado", paradaId, …)` | Reclutas, reliquias, precios y enseñanzas del mercado |
| `("encuentro", paradaId)` | Qué encuentro toca y sus ids `"azar"` |
| `("efecto", paradaId, opcionId, indice)` | Objetivos y unidades `"azar"` al aplicar un efecto |
| `("bot", …)` | Reservada al carril S para las políticas |

### 4.3 Cómo entra la compañía en una batalla sin tocar el núcleo

| Necesidad | Mecanismo existente |
|---|---|
| Atributos persistentes | `ArmyUnitInput.attrs` de `initMatch()`; `battleSetup` los pasa siempre, para los dos bandos |
| Heridas (PV iniciales) | `LocalConnectionOptions.prepare`, como los puzles ([[DEC-050]]); `applyInitialPv` sigue el modelo de `applyPuzzlePv` de `packages/ai/src/puzzle.ts` |
| Perfil del rival | `LocalConnectionOptions.aiEvaluators` con `profileById()` ([[DEC-045]]) |
| Reliquias y modificadores de atributos | Se suman a `attrs` en `battleSetup()`, con suelo 1 |
| Modificadores de PV iniciales | `BattleSetup.pvIniciales` incluye también a las unidades rivales |
| Unidad más valiosa | `mostValuable()` de `packages/senda`: reimplementa la regla de `battleReport()` del cliente ([[DEC-044]]) |

`simulate()` de `packages/ai` crea la partida dentro con `initMatch` y **no admite un estado preparado**, así que no sirve para La Senda. La única función que juega una batalla entera sin interfaz es `playBattle(ctx, setup, opts)`:

1. `initMatch(setup.catalog, setup.map, setup.armies, setup.seed)`.
2. `applyInitialPv(state, setup)`.
3. `advance` y `applyAll`, y después el bucle `chooseIntent` + `step` hasta `status === "ended"`. El bando A usa `opts.evaluatorsA` (por defecto, los del perfil `equilibrada`); el bando B, los de `profileById(setup.rival.profileId)`.
4. Si se superan `opts.maxEvents` eventos (10 000 por defecto), si `chooseIntent` lanza o si `step` rechaza la intención, corta y devuelve `atascada: true`.

La usan los tests del carril N, `runSenda` del carril S y los tests del carril C. **Nadie más escribe un bucle de batalla.**

`mostValuable`: valor = daño infligido + curación + 100 por baja (el 100 es la constante `VALOR_BAJA` de [[DEC-044]], no un número de balance). Gana el valor más alto; en empate, quien tenga más bajas; si sigue, la primera en orden de despliegue; `null` si nadie del bando tiene valor mayor que 0. `battleReport()` se queda en el cliente: el carril N no lo mueve ni lo importa. El test que comprueba que `mostValuable` coincide con `battleReport().mvp` está en `apps/client/test/senda.test.ts` (carril C).

### 4.4 Catálogo derivado para las enseñanzas ([[DEC-057]], ronda 3)

Una unidad con enseñanzas necesita acciones o apoyo distintos de los de su definición. `runCatalog(ctx, run)` devuelve una copia del catálogo con una variante por unidad enseñada (`unit.senda_<key>`, por ejemplo `unit.senda_u3`), validada con el mismo cargador que cualquier catálogo (`loadCatalog`). `BattleSetup.catalog` es ese catálogo y `BattleSetup.armies` usa el id de la variante; `RunUnit.unitId` no cambia. La batalla se crea con ese catálogo, igual que una partida en línea se crea con su instantánea ([[DEC-036]]). En R1 y R2 `runCatalog` devuelve el catálogo base. `runCatalog` es determinista: el mismo `run` da un catálogo con el mismo `stableHash`, de modo que al retomar una batalla (§4.5) el catálogo reconstruido es el de su registro.

Por eso el efecto `ensenanza` y el encuentro «La ofrenda del túmulo» son de R3. R3 empieza con una prueba de concepto de `runCatalog`; **si falla, el agente del carril N se detiene e informa, y decide Miki**. No hay alternativa diseñada.

### 4.5 Guardado y batalla retomable

| Clave de `localStorage` | Contenido | Ronda |
|---|---|---|
| `perfectday.senda.run.v1` | `serializeRun(run)` tras cada acción aceptada | R1 |
| `perfectday.senda.batalla.v1` | `{ paradaId, seed, eventos }` de la batalla en curso | R2 |
| `perfectday.senda.cronica.v1` | Mejores puntuaciones, epitafios y desbloqueos | R3 |

Las claves siguen la convención del cliente (`perfectday.reto.v1`, `perfectday.puzles.v1`, `perfectday.tutorial.v1`).

**Guardado de otra configuración.** Si el carril S recalibra `senda.json`, un guardado anterior ya no se puede rejugar con los mismos números. `parseRun` devuelve `CONFIG_DISTINTA`; el cliente avisa («Esta senda se guardó con otra versión de las reglas») y ofrece empezar otra. Lo mismo para `FORMATO` y `VERSION`.

**Batalla retomable (R2).** `LocalConnectionOptions` gana `resume?: readonly DomainEvent[]`. El ajuste de PV de `prepare` no es un evento (`UnitDeployed` crea las unidades con `damage: 0` y los daños son incrementos), así que `replay(resume)` solo no basta. Con `resume`, el constructor de `LocalConnection` hace esto en lugar de llamar a `initMatch`:

1. `i` = posición del evento `MatchStarted` en `resume`.
2. `base = replay(resume.slice(0, i + 1))`.
3. `preparado = prepare ? prepare(base) : base`.
4. `state = applyAll(preparado, resume.slice(i + 1))`.
5. `this.log = [...resume]` (el registro continúa desde ahí) y después `scheduleAi()`.

`resume` y `prepare` se pasan siempre juntos. Sin `resume`, `LocalConnection` se comporta exactamente como hoy. El cliente guarda `connection.eventLog()` tras cada actualización y, al cargar, solo retoma si `paradaId` y `seed` coinciden con los de `battleSetup(ctx, run)`; si no, descarta la clave y empieza la batalla de nuevo.

**Limitación de R1.** En R1 no hay batalla retomable: recargar la página durante una batalla la reinicia desde el principio. El criterio de HU-043 «al volver se retoma en el mismo punto» se cumple en R2; su caso de test es de R2.

**Fallo de almacenamiento.** Toda lectura y escritura va en `try/catch`. Si falla la escritura de la senda, el juego sigue y la cabecera avisa de que no se está guardando. Si falla la de la batalla (por ejemplo, cuota agotada), se borra esa clave para no retomar un registro incompleto, y se avisa de que recargar reiniciará la batalla.

### 4.6 Reglas de generación y de resolución

Todos los números salen de `ctx.config`.

**Compañía inicial.** Cada `UnidadRef` de la compañía elegida da una unidad con `key` `u1`, `u2`… en orden. `"azar"` sortea entre los ids de unidad del catálogo ordenados, sin superar `compania.maxPorClase`. Atributos y nombre, con las subsemillas de §4.2. PV al máximo.

**Presupuesto rival.** `n` es el número global de la parada: `(acto − 1) × (etapas + 1) + etapa`, de 1 a 15 en la senda completa. `base = presupuestoBase + presupuestoPorParada × (n − 1)`. Se multiplica por `multElite` en una élite, por `jefes.mult` en un jefe de acto y por `jefeFinal.mult` en el jefe del último acto. Con la noche caída se multiplica además por `1 + recargo`, donde `recargo = min(recargoMax, recargoPorHora × ceil(−luz / 60))` y vale 0 si `luz ≥ 0`. Se redondea al entero más cercano.

**Ejército rival.** Generador propio (no `randomArmy` de `packages/protocol`, que sortea rangos de 1 a 4 fijos): reutiliza `unitCost` y `validateArmy`.

| Parada | Cantera | Tope de rango | Perfil |
|---|---|---|---|
| Batalla | Todas las unidades del catálogo | `rangoMaxRival` del acto | `rivales.perfilBatalla` |
| Élite | `elites[].units` de la élite sorteada | `rangoMaxRival` | El de la élite |
| Jefe de acto | `units` de la élite que le tocó al acto | `rangoMaxRival + jefes.rangoExtra` | El de esa élite |
| Jefe final | Núcleo fijo `jefeFinal.units`; el presupuesto que sobre se rellena como una batalla | `rangoMaxRival` para el relleno | `jefeFinal.profileId` |

Para cada uno de los `candidatos` se añaden unidades sorteadas de la cantera (id y rango entre 1 y el tope) mientras `validateArmy` las acepte con las reglas `{ budget: presupuesto, minUnits: 1, maxUnits, maxPerClass, heroRankFrom: compania.rangoHeroe, maxHeroes: 1 }`, hasta `maxUnits` o 40 intentos fallidos. Un candidato vale si tiene al menos `minUnits`. Se elige el de mayor `armyCost` (el primero en caso de empate). Si ninguno vale, el rival son `minUnits` unidades, las más baratas de la cantera a rango 1. El núcleo del jefe final entra siempre entero aunque supere el presupuesto. Las posiciones de los dos bandos salen de `autoDeploy`, salvo las `casillas` del jugador.

**Mapa.** El de índice `subSeed(seed, "mapa-batalla", paradaId) % maps.length` entre `ctx.maps` ordenados por `id`; si su zona de despliegue no tiene sitio para alguno de los dos ejércitos, el siguiente.

**Modificador.** Si `run.modificadorSiguiente` no es null, es ese (y se limpia). Si no, en batallas y élites se sortea con probabilidad `generador.probModificador` entre los modificadores con `peso > 0`. Los jefes no llevan modificador sorteado. `refuerzo` añade al rival la unidad de menor `unitCost` a ese rango (en empate, el menor `unitId`), aunque supere el presupuesto.

**Resolución de la batalla (`resolveBattle`).** La batalla está ganada solo si `state.status === "ended"` y `state.winner === "A"`. Empate (`winner: null`), derrota y batalla atascada (estado sin terminar) son **derrota**: la senda pasa a `fin`. En una victoria, en este orden:

1. La luz baja `Math.round(state.time)` minutos. Si pasa de 0 o más a negativa, evento `nocheCaida`. La noche empieza con luz negativa (`luz < 0`): con luz exactamente 0 todavía es de día y no hay recargo.
2. Cada unidad desplegada que sigue viva en la partida queda con `maxPv − damage` de la partida, recortado a `unitMaxPv`.
3. Cada unidad desplegada eliminada **cae**. Si empezó la batalla malherida (PV iniciales por debajo de `umbralMalherida × unitMaxPv`): con menos de `maxCicatrices` cicatrices recibe una; con `maxCicatrices`, muere y pasa a `muertas`. Si no muere, vuelve con `pvRetorno × unitMaxPv` (mínimo 1).
4. Cicatriz: se sortea una de `caidas.cicatrices`; si su atributo ya vale 1 en esa unidad, se pasa a la siguiente de la lista (circular); si ninguna puede aplicarse, se anota la sorteada con `attr: null` y sin efecto. Cuenta igualmente para el máximo. Quitar una cicatriz devuelve el punto si tenía efecto.
5. Galones: `porBatalla` a cada desplegada que siga en la compañía; `masValiosa` más a la que indique `mostValuable(events, state, "A")`; `eliteOJefe` más a cada desplegada si era élite o jefe.
6. Provisiones: las del tipo de parada, más `min(rapidezMax, floor(max(0, rapidezUtReferencia − ut) / rapidezPaso))`, más las reliquias.
7. Curas: reliquia `curaTrasBatalla` y, tras un jefe, `recompensaJefe.cura`.
8. Si era el jefe del último acto: fase `fin`, resultado `victoria`. Si no: fase `botin`. La oferta es de `botin.opciones` entradas de `botin.tabla` sorteadas por peso y sin repetir; tras una élite o un jefe es de reliquias no conseguidas (`recompensaElite.reliquias` o `recompensaJefe.reliquias`); si no queda ninguna reliquia, se ofrece botín normal.

Una batalla ganada deja siempre al menos una unidad viva, así que la compañía nunca se queda vacía.

**Puntuación.** `runScore` aplica la tabla de ESP-008 §10.1 con `config.puntuacion`. Los minutos de luz sobrantes solo puntúan en una victoria y si son positivos. Día perfecto: victoria, luz mayor que 0, ninguna muerte y ninguna cicatriz en la compañía.

### 4.7 Lo que no se toca

- `packages/rules-core`, `packages/protocol` y `apps/server`: ningún cambio. Si un agente cree necesitar uno, se detiene y lo consulta.
- Modos existentes (práctica, hot-seat, reto diario, tutorial, puzles, en línea): no cambian de comportamiento; sus tests deben seguir en verde. `MatchScreen` y `EndScreen` solo ganan propiedades opcionales cuyo valor por defecto deja todo como está.

## 5. Fase 0, rondas y carriles

### 5.1 Fase 0 — Preparación (sesión principal, antes de R1)

Sin esta fase los worktrees no contienen los encargos y los casos de test no validan. La hace la sesión principal, no un carril. El detalle de órdenes está en [BRIEF-ORQUESTACION](senda/BRIEF-ORQUESTACION.md) §1.

| # | Tarea | Hecho cuando |
|---|---|---|
| 0.1 | Miki aprueba ESP-008 y ESP-009; DEC-054 a DEC-058 pasan a `vigente` | Los cinco ficheros tienen `status: vigente` |
| 0.2 | Confirmar en git, en `perfectday/okf-iteracion0`: ESP-008, ESP-009, `okf/plan/senda/`, DEC-054..058, `decisions/INDEX.md`, `GLOSARIO.md`, `okf/INDEX.md` y `okf/plan/INDEX.md` | `git ls-files` los lista todos y `git status --short` no muestra ninguno |
| 0.3 | Alta de REQ-075 y HU-041..046 (texto en ESP-008 §13) en `tools/gen_requisitos.py` y `tools/gen_hu.py`, adaptando los generadores, y regenerar | Existen `okf/requisitos/REQ-075-*.md` y `okf/hu/HU-041-*.md` a `HU-046-*.md`; los ficheros que ya existían no cambian; `python3 tools/validate_okf.py` da 0 errores; confirmado en git |
| 0.4 | Rama de integración `perfectday/senda` y su worktree `senda-base`, con `pnpm install` y la verificación de §7 en verde | Verificación en verde anotada como estado de partida |

**El alta de las HU (0.3) es precondición de R1**: `validate_okf.py` (regla E6) exige que cada caso de test trace a una HU que exista.

### 5.2 Orden dentro de cada ronda

```mermaid
flowchart LR
  F0[Fase 0<br/>sesión principal] --> N[Carril N<br/>núcleo y datos]
  N --> C[Carril C<br/>cliente]
  N --> S[Carril S<br/>simulador y balance]
  S --> I[Integración<br/>sesión principal]
  C --> I
  I --> M[Prueba de Miki]
  M --> SIG[Siguiente ronda]
```

- Rama de integración: `perfectday/senda`, creada desde `perfectday/okf-iteracion0`.
- Cada carril trabaja en su worktree `/Users/miki/Desarrollo/GIT/.claude/worktrees/senda-<carril>` y su rama `perfectday/senda-<carril>-r<ronda>`, con el carril y la ronda en minúsculas (`senda-n`, `perfectday/senda-n-r1`), creada desde `perfectday/senda` en el momento de empezar. Los worktrees se eliminan al cerrar la ronda.
- La sesión principal fusiona N en `perfectday/senda` antes de lanzar C y S. Al integrar, fusiona S antes que C.
- **Ninguna ronda se abre sin que Miki haya jugado la anterior.**

Reglas para que los carriles no se rompan entre sí:

| Regla | Motivo |
|---|---|
| Los tests del carril N no fijan números de balance: leen los valores de `ctx.config` | S puede recalibrar `senda.json` sin romper tests de N |
| El carril S no edita tests del carril N; si un test de N falla por un cambio de números, es un defecto de ese test y va a «Peticiones a otros carriles» | Ficheros con dueño único |
| Los E2E del carril C no dependen del resultado de una batalla con una semilla: para forzar victoria o derrota inyectan un guardado construido con `serializeRun` | C y S trabajan en paralelo sobre los mismos datos |
| `pnpm-lock.yaml` y las dependencias de `apps/client/package.json` y `apps/sim/package.json` las pone el carril N en R1; C y S no tocan ningún `package.json` ni el lockfile | El lockfile tiene un solo dueño |

### 5.3 Ronda 1 — Esqueleto jugable

| Carril | Tareas | Hecho cuando |
|---|---|---|
| N | Paquete `packages/senda` con el contrato de §3 completo; dependencias y lockfile; esquema y `senda.json` de R1 (un acto, luz de 240 minutos); `subSeed`; senda lineal de un acto (4 batallas y jefe); rivales por presupuesto; `battleSetup`, `applyInitialPv`, `playBattle`, `resolveBattle` (heridas, caídas, cicatrices, muerte, galones, luz, noche y su recargo, provisiones); botín (galón, vendas, provisiones); ascensos con elección; `abandonar`; puntuación; serialización con `configHash` | TC-440..451 en verde, entre ellos uno que juega 200 sendas enteras con acciones legales al azar sin errores, otro de determinismo y otro con atributos extremos |
| C | Modo `senda` en `setup.ts` y `App.tsx`; inicio, elección de compañía, mapa lineal, antes y después de la batalla, botín, ascenso, fin; cabecera con sol, hora y noche; botón de abandonar; guardado y «Continuar»; avisos de guardado dañado, de otra versión o de otra configuración | TC-452..463 en verde con evidencias; batería E2E completa en verde |
| S | Jugadores automáticos `aleatorio` y `cauto`; `runSenda()`; `apps/sim/src/senda.ts`; calibración de un acto contra los indicadores provisionales de §6 | TC-464..469 en verde; informe con 1 000 sendas por jugador automático y compañía, tabla final pegada en su informe y propuesta de números para R2 |

### 5.4 Ronda 2 — Senda completa

| Carril | Tareas | Hecho cuando |
|---|---|---|
| N | Generador de mapa ramificado con sus 5 reglas; tres actos y luz de 720 minutos; campamento, mercado (con reclutas y reliquias) y encrucijadas con **9 encuentros** (todos menos «La ofrenda del túmulo»); 12 reliquias; 4 élites; jefes de acto y recompensa de jefe; 5 modificadores; despliegue manual (`casillas`); límites de compañía | TC-470..485 en verde: las 5 reglas del generador en 1 000 semillas; un test por cada `kind` de `Efecto` salvo `ensenanza`, de `EfectoReliquia` y de `EfectoModificador`; 60 sendas completas al azar |
| C | Mapa ramificado; pantallas de campamento, mercado y encrucijada; reliquias en la cabecera; ficha de unidad de la compañía; despliegue manual; batalla retomable (`resume`); pantalla previa de élite y de jefe | TC-486..501 en verde con evidencias, incluida la recarga a mitad de batalla |
| S | Jugador automático `codicioso`; informe con todos los indicadores de [[ESP-008]] §14; ajuste de números en `senda.json` | TC-502..509 en verde; indicadores dentro de objetivo o desviaciones explicadas |

### 5.5 Ronda 3 — Construcción y rejugabilidad

| Carril | Tareas | Hecho cuando |
|---|---|---|
| N | Prueba de concepto de `runCatalog` (si falla, se detiene e informa); efecto `ensenanza` en botín, mercado y encuentros; décimo encuentro «La ofrenda del túmulo»; desbloqueos, `runUnlocks` y las compañías «Los Errantes» y «La Vieja Guardia»; 5 ascensiones; senda del día; `shareText` | TC-510..519 en verde: catálogo derivado válido y una unidad enseñada usa su nueva acción en batalla |
| C | Enseñanzas en botín y mercado; crónica; ascensiones; senda del día; compartir; aviso de tutorial pendiente; guía «Probarlo tú (La Senda)» | TC-520..533 en verde con evidencias; guía escrita en `tests/README.md` |
| S | Las políticas usan enseñanzas; calibración final con las **cinco compañías** (las tres iniciales y las dos desbloqueables) y las ascensiones 0, 1, 3 y 5 | TC-534..539 en verde; informe final y números definitivos |

## 6. Simulador y balance

- **Jugadores automáticos** (`packages/senda/src/bots/`): una política es `(ctx, run, legales) => RunAction`. `aleatorio` elige al azar con su propia subsemilla; `cauto` descansa si la compañía está por debajo del 50 % de PV, evita élites con unidades malheridas y despliega primero a las más sanas; `codicioso` (R2) busca élites y reliquias y nunca descansa. El jugador automático «cauto» no tiene nada que ver con el perfil de IA `prudente` de `packages/ai` (La Guardiana), que no cambia de nombre.
- **Batallas**: `playBattle()` de `packages/senda` (§4.3). `simulate()` de `packages/ai` no se usa.
- **Uso**: `pnpm --filter @perfectday/sim senda [sendas] [semillaInicial] [politica] [ronda] [fecha]`. `ronda` es `1`, `2` o `3`. Valores por defecto: `1000`, `1`, `todas`, `1`, y la fecha del sistema (`apps/sim` es una herramienta y puede leer el reloj, como `calibrate.ts`; `packages/senda` no).
- **Salida**: `tests/results/senda-balance/<fecha>-r<ronda>.json` y `.md` (por ejemplo `2026-11-20-r1.md`). Esa carpeta no va a git y desaparece con el worktree, así que el carril S **pega la tabla final en el apartado «Anexos del carril» de su informe**.
- **Coste de cálculo**: una batalla tarda entre 6 y 17 ms. Una senda de un acto son unas 5 batallas; una completa, unas 10. El carril S itera con 200 sendas por política y compañía, y confirma con 1 000 solo la línea base y la configuración final.
- **Ajustes**: el carril S solo cambia valores numéricos de `senda.json`, nunca reglas ni estructura. Cada ajuste se anota con el antes, el después y el indicador que corrige.
- **Aviso**: los jugadores automáticos juegan las batallas peor que una persona con el pronóstico de combate. Los objetivos ya lo descuentan; la duración real y la sensación las valida Miki jugando.

Indicadores:

| Ronda | Alcance | Indicadores y objetivo |
|---|---|---|
| R1 | Un acto. **Provisionales**: sirven para detectar números rotos, no para dar el balance por bueno; sin campamentos ni élites, `cauto` y `aleatorio` se distinguen poco | Sendas ganadas por `cauto`: 50–70 % · por `aleatorio`: menos del 25 % · sendas ganadas que terminan antes de la noche: 40–60 % · batallas atascadas: menos del 1 % |
| R2 y R3 | Senda completa | Los de [[ESP-008]] §14, más batallas atascadas por debajo del 1 % |

## 7. Pruebas y evidencias

| Nivel | Dónde | Qué cubre | Carril |
|---|---|---|---|
| Unitario | `packages/content/src/senda.test.ts`, `packages/senda/test/*.test.ts` | Esquema, determinismo, reglas del generador, cada transición, cada efecto, serialización | N |
| Unitario | `packages/senda/test/bots*.test.ts` | Políticas, `runSenda`, forma del informe | S |
| Integración | `packages/senda/test/` | Sendas completas con `playBattle` | N |
| Integración | `apps/client/test/senda.test.ts` | Sesión, guardado, adaptador a `LocalConnection`, `resume`, equivalencia de la unidad más valiosa | C |
| E2E | `tests/e2e/ola3-senda-*.spec.ts` | Flujos de HU-041 a HU-046 en el navegador, con capturas | C |

Convención de casos y evidencias (es la que ya usa el proyecto, [[DEC-023]]):

1. **Un TC por `describe` de Vitest o por `test` de Playwright.** Cada caso tiene su definición en `tests/cases/TC-NNN-<slug>.md` (formato de `tests/cases/TC-430-*.md`), con `traces_to` hacia su HU e `implemented_by` hacia el fichero de test.
2. **El título empieza por `TC-NNN`.** En Vitest, el título de **cada `it`** del `describe` empieza por el mismo `TC-NNN` (`tests/run_tests.py` lee el título del `it`, no el del `describe`). En Playwright lo exige `tests/e2e/evidence.ts`, que lanza un error si no.
3. **Caminos de error**: el título lleva `[alternativo]` detrás del número (`TC-453 [alternativo] una semilla no válida…`) y la definición, el tag `error-path`.
4. **Evidencias de Vitest**: `evidence(tc, nombre, contenido)`. El carril N crea `packages/senda/test/support.ts` copiando `packages/ai/test/support.ts` (carga de catálogo, de mapas y `evidence`) y le añade la carga de `senda.json`; el carril S lo reutiliza. El carril C usa el de `apps/client/test/support.ts`.
5. **Evidencias de Playwright**: se importa `test` y `expect` de `./evidence` y se llama a `await evidencia(page, "paso")` en cada punto clave (al menos inicio, punto clave y fin).
6. Las evidencias van a `tests/evidence/<fecha>/<TC>/`. La fecha es la del reloj en UTC. Un caso sin evidencia no cuenta como probado.

Puertos de E2E para no chocar con el `pnpm dev` de Miki (5173 y 2567): carril C, cliente 5191 y servidor 2591; integración, 5187 y 2587. Opciones de URL para acelerar: `?modo=senda&semilla=<n>&anim=0&ia=0` (`ia` es la pausa de la IA rival en milisegundos) y la casilla «IA juega por mí» (`data-testid="ia-por-mi"`).

Verificación de **todos** los carriles:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
python3 tools/validate_okf.py
```

Solo el carril C y la integración ejecutan además los E2E (los carriles N y S no tienen):

```bash
PD_E2E_CLIENT_PORT=<puerto> PD_E2E_SERVER_PORT=<puerto> pnpm e2e
```

La sesión principal, al cerrar cada ronda, genera el informe HTML con `python3 tests/run_tests.py` (`tests/results/report.html`).

## 8. Riesgos

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| El combate es tan letal que la senda se hunde pronto | Alta | Caídas en lugar de muertes; presupuesto rival por debajo del valor de la compañía; el simulador lo mide en R1 antes de construir el resto |
| El catálogo derivado no pasa la validación o cambia el hash de forma inesperada | Media | Se deja para R3 con prueba de concepto al empezar; si falla, el carril N se detiene y decide Miki. El id derivado solo vive en `BattleSetup`, no en el guardado |
| La luz del día resulta irrelevante o agobiante | Media | Es un número en datos; en R1 la jornada es de 240 minutos para que la noche llegue; indicador «ganadas antes de la noche» entre 40 y 60 %; prueba de Miki en R1 |
| Los jugadores automáticos no representan a una persona | Alta | Se usan para comparar opciones entre sí; los indicadores de R1 son provisionales; cada ronda termina con Miki jugando |
| Conflictos entre carriles | Baja | Ficheros con dueño único, lockfile solo de N, tests de N sin números de balance, E2E de C con guardados inyectados (§5.2) |
| Un guardado queda obsoleto al recalibrar | Media | `configHash` en `RunState` y código `CONFIG_DISTINTA` (§4.5) |
| Atributos fuera del rango habitual (0 o más de 6) | Media | Suelo 1 en el contrato (§3.3) y test con atributos extremos en R1 |
| El registro de la batalla no cabe en `localStorage` | Baja | El carril C mide el tamaño en R2 y trata el fallo de cuota (§4.5) |
| Un agente se queda a medias | Media | Verificación al empezar, commits pequeños e informe parcial (BRIEF-COMUN §6 y §8) |
| Crece el alcance | Media | Lo que no está en la tabla de su ronda no se hace: se anota como propuesta |

## 9. Cómo lanzarlo

La sesión principal sigue [BRIEF-ORQUESTACION](senda/BRIEF-ORQUESTACION.md). Cada agente recibe como encargo su brief de carril y la ronda que le toca:

| Carril | Encargo | Modelo |
|---|---|---|
| N | [BRIEF-N-nucleo](senda/BRIEF-N-nucleo.md) | Opus 5.5 |
| C | [BRIEF-C-cliente](senda/BRIEF-C-cliente.md) | Opus 5.5 |
| S | [BRIEF-S-simulador](senda/BRIEF-S-simulador.md) | Opus 5.5 |

Todos leen antes [BRIEF-COMUN](senda/BRIEF-COMUN.md).
