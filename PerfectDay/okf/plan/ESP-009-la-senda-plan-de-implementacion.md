---
id: ESP-009
type: especificacion
title: "La Senda: plan de implementación"
status: borrador
tags: [especificacion, plan, roguelite, ola-3, agentes, carriles]
relations:
  refines: [ESP-008]
  traces_to: [REQ-040, REQ-041, REQ-072]
  depends_on: [DEC-054, DEC-055, DEC-056, DEC-057, DEC-058, DEC-059, DEC-060, DEC-061]
  related: [ESP-007, ESP-003, DEC-003, DEC-005, DEC-008, DEC-023, DEC-036, DEC-043, DEC-050, ESP-012]
---

# ESP-009 — La Senda: plan de implementación

> Cómo se construye el diseño de [[ESP-008]]. Está escrito para que lo ejecuten agentes con el modelo Opus 5.5, coordinados por la sesión principal. Los encargos de cada carril están en [okf/plan/senda/](senda/INDEX.md). Estado: **borrador pendiente de la revisión de Miki**. Nota del 2026-11-21: La Senda v1 (este plan) se implementó entera el 2026-11-19 y v2 la sustituye: ver [[ESP-012]], implementado y cerrado (R1 a R3) el 2026-11-21.

## 1. Resumen

- **Una fase 0 y tres rondas.** La fase 0 la hace la sesión principal (§5.1). Cada ronda termina jugable y Miki la prueba antes de abrir la siguiente. El 2026-11-19 Miki decidió encadenar R1, R2 y R3 sin probar entre rondas; su prueba es al final de R3.
- **Tres carriles** por ronda: N (núcleo y datos), C (cliente) y S (simulador y balance). El carril N va primero; C y S van después y en paralelo; la sesión principal integra.
- **Sin servidor y sin tocar el núcleo de reglas**: La Senda es un modo local como el reto diario ([[DEC-054]]). El reloj de la senda ([[DEC-055]]), la luz ([[DEC-059]]), las provisiones ([[DEC-060]]) y las penalizaciones ([[DEC-061]]) viven enteros en `packages/senda`.
- **Todo el contenido en datos**: `packages/content/data/senda.json`, validado con un esquema Zod.

| Ronda | Nombre | Qué se puede jugar al terminar | Casos de test (N / C / S) | Estado |
|---|---|---|---|---|
| R1 | Esqueleto jugable | Un acto lineal (4 batallas y jefe) con compañía persistente, heridas, caídas, cicatrices, galones, ascensos y botín; reloj de la senda con marchas, franjas y luz; afinidad de luz de los dos bandos; descansos de pago en el mapa; plazo en el alba del día 2 y vigilia; puntuación, abandono y guardado | TC-440..481 (440–457 / 458–473 / 474–481) | Hecha el 2026-11-19 (40 casos con evidencia; sin la prueba de Miki, que decidió encadenar las rondas) |
| R2 | Senda completa | Tres actos y varios días con mapa ramificado, campamento, mercado, 11 encuentros, malos encuentros, aflicciones, reliquias, pactos y maldiciones, élites, jefes, modificadores, peso nocturno de los rivales, días perfectos, despliegue manual y batalla retomable | TC-482..539 (482–505 / 506–529 / 530–539) | Hecha el 2026-11-19 (56 casos con evidencia; calibración en [[DEC-063]]) |
| R3 | Construcción y rejugabilidad | Enseñanzas (también las de luz), «de noche se ve peor», el duodécimo encuentro, crónica y desbloqueos, ascensiones, senda del día, compartir y calibración final | TC-540..579 (540–553 / 554–571 / 572–579) | Hecha el 2026-11-19 (34 casos con evidencia; calibración final en [[DEC-064]]); pendiente de la prueba de Miki |

Un caso de test (TC) corresponde a un `describe` de Vitest o a un `test` de Playwright; varios `it` del mismo `describe` comparten TC (§7). Los rangos son contiguos, no se solapan entre carriles y empiezan después del último caso existente (TC-438).

## 2. Arquitectura

```mermaid
flowchart TB
  subgraph datos [packages/content]
    J[data/senda.json]
    E[src/senda.ts<br/>esquema Zod y tipos de datos]
  end
  subgraph nucleo [packages/senda · nuevo · puro]
    R[rng.ts<br/>subsemillas]
    K[reloj, franjas y luz]
    G[generador de mapa, marchas y rivales]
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
  K --> M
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
| Datos | `packages/content/data/senda.json` | Compañías, actos, reloj, franjas, afinidades, descansos, rivales, reliquias, aflicciones, encuentros, malos encuentros y todos los números | N (estructura y valores iniciales); S (solo valores numéricos, al calibrar) |
| Núcleo de la senda | `packages/senda/src/` (salvo `bots/`) | Funciones puras: crear, acciones legales, aplicar acción, reloj y luz, preparar, jugar y resolver batalla, puntuar, serializar | N |
| Jugadores automáticos | `packages/senda/src/bots/` | Políticas que eligen una acción legal; `runSenda()` juega una senda entera | S |
| Simulador | `apps/sim/src/senda.ts` | Lanza miles de sendas y genera el informe de balance | S |
| Sesión y guardado | `apps/client/src/game/senda/` | Estado en `localStorage`, adaptador a `LocalConnectionOptions` | C |
| Pantallas | `apps/client/src/ui/senda/` y `ui/senda.css` | Inicio, compañía, mapa, descansar, antes y después de la batalla, botín, ascenso, campamento, mercado, encrucijada, mal encuentro, fin, crónica | C |
| Dependencias y lockfile | `packages/senda/package.json`, `apps/client/package.json`, `apps/sim/package.json`, `pnpm-lock.yaml` | Alta de `@perfectday/senda` y del script `senda` del simulador | N, solo en R1 |

`packages/senda` depende de `@perfectday/content`, `@perfectday/rules-core`, `@perfectday/protocol`, `@perfectday/ai` y `zod` (la misma versión que usa `packages/content`). No importa nada del cliente, del DOM ni del reloj del sistema: la fecha y la semilla llegan siempre como parámetros. El **reloj de la senda** es un número del estado (`RunState.reloj`), no el reloj del sistema.

## 3. Contrato

El contrato es este apartado. El carril N lo implementa tal cual al principio de R1, **con todos los tipos completos desde R1** aunque parte del comportamiento llegue en R2 o R3 (lo que aún no está implementado devuelve `{ ok: false, code: "NO_DISPONIBLE" }`, nunca lanza). Los nombres son los definitivos. Ampliar el contrato (añadir) está permitido si se anota en el informe; cambiar o quitar algo exige avisar antes a la sesión principal.

### 3.1 Datos (`packages/content/src/senda.ts`)

Unidades de tiempo de los datos: `reloj` y todo campo llamado `minutos` van en minutos; un «minuto del día» va de 0 (00:00) a 1439 (23:59). El reloj de la senda cuenta los minutos transcurridos desde las 00:00 del día 1: empieza en 360 (día 1, 06:00) y la medianoche que cierra el día 3 es 4320.

```ts
import type { Attr } from "./types";

export type ActoId = "marca" | "paso" | "ciudadela";       // La Marca, El Paso, La Ciudadela
export type TipoParada = "batalla" | "elite" | "jefe" | "encrucijada" | "campamento" | "mercado";
export type TipoEnsenanza = "arma" | "hechizo" | "apoyo";
export type Franja = "alba" | "dia" | "ocaso" | "noche";
export type Luz = "dia" | "crepusculo" | "noche";
export type Afinidad = "diurna" | "nocturna" | "crepuscular" | "neutra";
export type ClaseReliquia = "reliquia" | "pacto" | "maldicion";
export type TipoDescanso = "alto" | "acamparAlba" | "acamparOcaso";
/** Unidad en datos: un id del catálogo o "azar" (se sortea con la subsemilla del uso). */
export interface UnidadRef { readonly unitId: string; readonly rank: number } // unitId admite "azar"

/** Ajuste de un atributo según la luz de la batalla. `attr: "propio"` es el atributo de luz de la unidad. */
export interface AjusteLuz { readonly luz: Luz; readonly attr: Attr | "propio"; readonly delta: number }
/** Afinidad de luz de una unidad o de una clase de unidad. `attr` es su atributo de luz (null en la neutra). */
export interface AfinidadDef { readonly afinidad: Afinidad; readonly attr: Attr | null }

export interface SendaConfig {
  readonly version: 1;
  readonly reloj: {
    readonly inicio: number;                 // 360: día 1 a las 06:00
    /** Franjas ordenadas por `desde` (minuto del día en que empiezan). Antes de la primera vale la última:
     *  alba 360 (crepusculo), dia 480 (dia), ocaso 1080 (crepusculo), noche 1200 (noche). */
    readonly franjas: readonly { readonly id: Franja; readonly desde: number; readonly luz: Luz }[];
    /** Minutos del reloj de la senda por cada UT del reloj de partida (DEC-055). Valor de partida 1; se calibra (candidatos 1, 2, 3 y 5).
     *  Ninguna regla puede dar por hecho que vale 1: toda conversión pasa por `battleMinutes`. */
    readonly minutosPorUT: number;
    readonly marchas: readonly number[];     // duraciones posibles de un camino: [90, 120, 150]
    readonly marchaMin: number;              // 15: suelo de una marcha tras reliquias, pactos y encuentros
    /** Reloj en el que vence el plazo. R1 (un acto): 1800, el alba del día 2 (ESP-008 §7.5). R2: 4320, la medianoche que cierra el día 3. */
    readonly plazo: number;
    readonly recargoPorHora: number; readonly recargoMax: number;          // 0.10 y 0.50
    /** Más de `horas` sin acampar: toda la compañía sufre la aflicción `afliccion` sin gastar hueco. */
    readonly vigilia: { readonly horas: number; readonly afliccion: string }; // 24, "agotamiento"
    readonly diaPerfecto: { readonly batallas: number; readonly provisiones: number }; // 2 y 5 (R2)
  };
  readonly luz: {
    /** Qué ajusta cada afinidad con cada luz (ESP-008 §7.3). */
    readonly reglas: Readonly<Record<Afinidad, readonly AjusteLuz[]>>;
    /** Afinidad por id de unidad; si una unidad no figura, la de su clase; si tampoco, neutra. */
    readonly porUnidad: Readonly<Record<string, AfinidadDef>>;
    readonly porClase: Readonly<Record<string, AfinidadDef>>;
    /** Peso de las unidades de afinidad nocturna al sortear un rival cuya batalla empieza de noche (R2): 2. */
    readonly pesoNocturnoRival: number;
    /** «De noche se ve peor» (R3): las armas con `reach.max >= desde` suman `delta` a `reach.max`. 3 y −1. */
    readonly alcanceNoche: { readonly desde: number; readonly delta: number };
  };
  readonly compania: {
    readonly max: number; readonly despliegueMax: number; readonly maxPorClase: number;
    readonly maxHeroes: number; readonly rangoHeroe: number;
    /** Provisiones iniciales = max(0, provisionesBase − coste en puntos de la compañía). 70. */
    readonly provisionesBase: number;
  };
  readonly companias: readonly {
    readonly id: string; readonly name: string; readonly description: string;
    readonly units: readonly UnidadRef[];
    readonly desbloqueo?: string;            // id de DesbloqueoDef que la habilita; sin él, siempre disponible
  }[];
  /** R1: un solo acto ("marca"). R2: los tres. Cada acto tiene `etapas` etapas y después su jefe. */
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
    readonly nombreBatalla: string;          // nombre del rival de una batalla normal: «Patrulla enemiga»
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
  readonly economia: { readonly batalla: number; readonly elite: number; readonly jefe: number; readonly rapidezUtReferencia: number; readonly rapidezPaso: number; readonly rapidezMax: number }; // 14, 22, 32, 60, 10, 4
  readonly descansos: {
    readonly multPrecio: number;             // 1; la ascensión 4 lo sube
    readonly alto: { readonly minutos: number; readonly cura: number; readonly costePorUnidad: number };       // 120, 0.20, 1
    /** `hastaAlba` y `hastaOcaso` son minutos del día (360 y 1080). Una acampada de menos de `minimoMinutos` cuenta como un alto. */
    readonly acampar: { readonly cura: number; readonly costePorUnidad: number; readonly minimoMinutos: number; readonly hastaAlba: number; readonly hastaOcaso: number }; // 0.50, 2, 360
    /** En una parada de campamento (R2): el coste se multiplica por `factorCoste` y acampar quita `quitaAflicciones` a cada unidad. */
    readonly campamento: { readonly factorCoste: number; readonly quitaAflicciones: number;
      readonly entrenar: { readonly minutos: number; readonly coste: number; readonly galones: number } }; // 0.5, 1; 120, 4, 2
  };
  readonly botin: { readonly opciones: number; readonly tabla: readonly BotinDef[] };
  readonly recompensaElite: { readonly reliquias: number; readonly pactos: number };                           // R2: 2 y 1
  readonly recompensaJefe: { readonly reliquias: number; readonly pactos: number; readonly cura: number; readonly quitaMaldiciones: number }; // R2: 2, 1, 0.30, 1
  readonly mercado: {                                                              // R2
    readonly multPrecio: number;             // 1; la ascensión 4 lo sube
    readonly reclutas: { readonly ofertas: number; readonly rangos: Readonly<Record<ActoId, readonly number[]>> };
    readonly reliquias: { readonly ofertas: number; readonly precioMin: number; readonly precioMax: number }; // solo clase "reliquia"
    readonly ensenanzas: { readonly ofertas: number; readonly arma: number; readonly hechizo: number; readonly apoyo: number; readonly recargoLuz: number }; // R3; en R2 ofertas = 0. 15, 20, 30 y 5
    readonly curar: number; readonly quitarAfliccion: number; readonly quitarMaldicion: number; readonly quitarCicatriz: number; // 8, 8, 20, 25
  };
  readonly reliquias: { readonly maxMaldiciones: number; readonly lista: readonly ReliquiaDef[] };              // R2; 2
  readonly aflicciones: { readonly maxPorUnidad: number; readonly lista: readonly AfliccionDef[] };             // 2; en R1 la lista solo trae "agotamiento"
  readonly encuentros: readonly EncuentroDef[];      // R2 (11) y R3 (el duodécimo)
  readonly malosEncuentros: {                        // R2
    readonly probMarchaNocturna: number; readonly probAlRaso: number; readonly maxPorActo: number; // 0.20, 0.25 y 2
    readonly lista: readonly MalEncuentroDef[];
  };
  readonly modificadores: readonly ModificadorDef[]; // R2
  readonly ensenanzas: { readonly accionesMax: number; readonly deLuz: readonly EnsenanzaLuzDef[] };            // R3; 4
  readonly puntuacion: Readonly<Record<"batalla" | "elite" | "jefe" | "diaPerfecto" | "horaDeMargen" | "horasDeMargenMax" | "unidadViva" | "cicatriz" | "maldicion" | "muerte", number>>;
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
  readonly clase: ClaseReliquia;
  readonly familia: "atributos" | "curacion" | "economia" | "galones" | "luz" | "reloj";
  readonly efectos: readonly EfectoReliquia[];   // un pacto lleva su ventaja y su contrapartida en la misma lista
}
export interface AfliccionDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly duracion: number;               // batallas ganadas por la compañía que dura
  readonly efecto: EfectoAfliccion;
}
export type EfectoAfliccion =
  | { readonly kind: "atributo"; readonly attr: Attr; readonly delta: number; readonly luz?: Luz }   // con `luz`, solo en batallas de esa luz
  | { readonly kind: "pvInicial"; readonly factor: number }  // Fiebre: empieza cada batalla con sus PV × factor
  | { readonly kind: "sinGalones" };                         // Desánimo
export interface EncuentroDef {
  readonly id: string; readonly name: string; readonly texto: string;
  readonly opciones: readonly {
    readonly id: string; readonly texto: string;
    readonly coste?: { readonly provisiones: number };   // lo que hay que poder pagar para elegirla
    readonly efectos: readonly Efecto[];                 // puede estar vacía («Seguir el camino»)
  }[];
}
/** Mal encuentro: exactamente 2 opciones. `cuando` dice si puede salir al marchar de noche, al acampar al raso o en ambos. */
export interface MalEncuentroDef extends EncuentroDef { readonly cuando: readonly ("marcha" | "acampada")[] }
export interface ModificadorDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly peso: number;                   // peso en el sorteo de §4.6; 0 = solo llega por un encuentro
  readonly efectos: readonly EfectoModificador[];
}
export type EfectoModificador =
  | { readonly kind: "atributo"; readonly bando: "compania" | "rival" | "ambos"; readonly attr: Attr; readonly delta: number }
  | { readonly kind: "pvInicial"; readonly bando: "compania" | "rival" | "ambos"; readonly factor: number }
  | { readonly kind: "refuerzo"; readonly unidades: number; readonly rank: number }; // el rival suma la unidad más barata del catálogo
/** Enseñanza de luz (R3): versión de un arma, hechizo o apoyo del catálogo cuyos números cambian con la luz. */
export interface EnsenanzaLuzDef {
  readonly id: string;                     // prefijo "luz.": "luz.hoja_del_alba"
  readonly name: string; readonly description: string;
  readonly tipo: TipoEnsenanza;
  readonly baseId: string;                 // id del arma, hechizo o apoyo del catálogo del que es versión
  readonly porLuz: Readonly<Partial<Record<Luz, AjusteEnsenanza>>>; // luz sin entrada: los números de la base
}
export interface AjusteEnsenanza {
  readonly fuerza?: number;                // arma: se suma a `strength`
  readonly alcance?: number;               // arma: se suma a `reach.max`
  readonly pmFactor?: number;              // hechizo: multiplica `pmCost`
  readonly efectoFactor?: number;          // hechizo de curación: multiplica el `coef` de su efecto `heal`
  readonly modificadoresFactor?: number;   // apoyo: multiplica el `add` de cada modificador
}
export interface AscensionDef {
  readonly nivel: number; readonly name: string; readonly description: string;
  /** Ajustes sobre la configuración; `ruta` es una ruta con puntos a un número de SendaConfig ("reloj.plazo"). */
  readonly ajustes: readonly { readonly ruta: string; readonly op: "sumar" | "multiplicar" | "fijar"; readonly valor: number }[];
}
export interface DesbloqueoDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly hito:
    | { readonly kind: "actoTerminado"; readonly acto: ActoId }
    /** `sinLuz`: ninguna batalla de la senda empezó con esa luz («Los Noctámbulos»: sinLuz "dia"). */
    | { readonly kind: "victoria"; readonly ascension?: number; readonly companyId?: string; readonly sinLuz?: Luz };
  readonly otorga:
    | { readonly kind: "compania"; readonly id: string }
    | { readonly kind: "ascension"; readonly nivel: number }
    | { readonly kind: "estandarte"; readonly companyId: string };
}
export function parseSendaConfig(raw: unknown): { ok: true; config: SendaConfig } | { ok: false; errors: readonly string[] };
```

`parseSendaConfig` valida, además de la forma:

1. Ids únicos en cada lista y toda referencia interna existente (reliquias, pactos, maldiciones, aflicciones, modificadores, cicatrices, enseñanzas de luz y desbloqueos citados por efectos, compañías o `reloj.vigilia`).
2. Que cada `ruta` de ascensión apunte a un número, y que `actos`, `companias`, `nombres`, `botin.tabla`, `reloj.franjas` y `reloj.marchas` no estén vacíos.
3. Reloj: `franjas` ordenadas por `desde`, con valores entre 0 y 1439 y sin repetir; `marchas` y `marchaMin` mayores que 0; `plazo` mayor que `inicio`; `hastaAlba` y `hastaOcaso` entre 0 y 1439.
4. Luz: ningún ajuste que dependa de la luz toca `VIT` (ni `luz.reglas`, ni el atributo de luz de una `AfinidadDef`, ni un efecto con `luz` de reliquia o de aflicción), y ningún `EfectoModificador` de `kind: "atributo"` toca `VIT` (para los PV de una batalla está `pvInicial`). Así los PV máximos de una unidad no dependen de la luz ni del modificador, y los de la partida coinciden con `unitMaxPv`.
5. Reliquias: un efecto con `bando: "rival"` o con `luz` solo puede ser de `kind: "atributo"`.
6. Malos encuentros: exactamente 2 opciones; al menos una sin `coste`; ninguno usa los efectos `cicatriz`, `galones`, `reclutar`, `reliquia`, `pacto`, `ensenanza` ni `azar` (ESP-008 §8.5: ninguno mata ni deja cicatriz, y tras un mal encuentro no hay ascensos). `descansoSinCura` solo vale en malos encuentros con `cuando: ["acampada"]`.
7. El efecto `azar` no se anida, y su `prob` está entre 0 y 1.

Que los ids de unidad, clase, arma, hechizo, apoyo y perfil existan en el catálogo lo comprueba `createRun` (código `CONFIG_INVALIDA`), porque el esquema no conoce el catálogo.

Los efectos salen de un **vocabulario cerrado** (unión discriminada por `kind`), sin código por reliquia, aflicción ni encuentro:

```ts
export type Efecto =
  | { kind: "provisiones"; cantidad: number }                              // puede ser negativa; las provisiones no bajan de 0
  | { kind: "reloj"; minutos: number }                                     // siempre positivo: el reloj nunca retrocede
  | { kind: "curar"; fraccion: number; a: "todas" | "elegida" | "azar" }   // fracción de los PV máximos
  | { kind: "herir"; fraccion: number; a: "todas" | "elegida" | "azar" }   // fracción de los PV máximos; nunca deja menos de 1 PV
  | { kind: "galones"; cantidad: number; a: "elegida" | "todas" }
  | { kind: "cicatriz"; accion: "quitar" | "poner"; a: "elegida" | "azar" }   // quitar: la más antigua de la unidad
  | { kind: "afliccion"; accion: "poner"; id: string; a: "elegida" | "azar" | "todas" }  // id concreto o "azar"
  | { kind: "afliccion"; accion: "quitar"; a: "elegida" | "azar" | "todas" }             // quita la más antigua de cada unidad afectada
  | { kind: "reliquia"; id: string }                                       // clase "reliquia"; id concreto o "azar"
  | { kind: "pacto"; id: string }                                          // clase "pacto"; id concreto o "azar"
  | { kind: "maldicion"; accion: "poner"; id: string }                     // clase "maldicion"; id concreto o "azar"
  | { kind: "maldicion"; accion: "quitar" }                                // quita la más antigua
  | { kind: "reclutar"; unidad: UnidadRef; cicatrices?: number }
  | { kind: "modificadorSiguiente"; id: string }
  | { kind: "marchaSiguiente"; factor: number }                            // «El atajo del desfiladero»: 0.5
  | { kind: "descansoSinCura" }                                            // «Pesadillas»: el descanso en curso no cura
  | { kind: "azar"; prob: number; si: readonly Efecto[]; no: readonly Efecto[] } // resultado al azar con la probabilidad a la vista
  | { kind: "ensenanza"; tipo: TipoEnsenanza | "azar"; id: string };       // R3; id del catálogo, de EnsenanzaLuzDef o "azar"

export type EfectoReliquia =
  /** Se suma a los atributos. `bando` por defecto "compania"; con `luz`, solo en batallas que empiezan con esa luz. */
  | { kind: "atributo"; attr: Attr; delta: number; filtro: FiltroUnidad; bando?: "compania" | "rival"; luz?: Luz }
  | { kind: "sinPenaDeLuz"; afinidad: Afinidad }                           // Farol, Capa de medianoche: anula los ajustes negativos de afinidad
  | { kind: "curaTrasBatalla"; fraccion: number }
  | { kind: "pvRetorno"; fraccion: number }                                // sustituye a caidas.pvRetorno; si hay varias, vale la menor
  | { kind: "provisionesPorBatalla"; cantidad: number }                    // puede ser negativa (Bolsa agujereada)
  | { kind: "galonesMasValiosa"; cantidad: number }                        // sustituye a galones.masValiosa
  | { kind: "costeDescanso"; factor: number }                              // Olla de campaña: 0.5
  | { kind: "curaDescanso"; factor: number }                               // Raciones podridas: 0.5
  | { kind: "costeCurar"; factor: number }                                 // Cáliz del usurero: 2, sobre mercado.curar
  | { kind: "marcha"; minutos: number; factor: number }                    // duración = (base + minutos) × factor; neutro: 0 y 1
  | { kind: "minutosPorUT"; factor: number }                              // multiplica reloj.minutosPorUT (reliquias de conversión, ESP-008 §7.1); neutro: 1
  | { kind: "herirPorMarcha"; fraccion: number }                           // Tambor de marcha forzada: 0.05
  | { kind: "sinRiesgoAlRaso" };                                           // Brasero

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
2. **Sorteos visibles y ocultos.** Los ids `"azar"` de `reliquia`, `pacto`, `maldicion` y `ensenanza` escritos directamente en una opción se resuelven **al generar la oferta**, para que el jugador vea qué recibe (ESP-008 §11.3): en `Pendiente` ya aparecen con su id concreto. Dentro de un efecto `azar` no se resuelve nada hasta aplicar la opción: `Pendiente` conserva el efecto `azar` con su `prob`, que es lo que la pantalla enseña («30 % de que sea una maldición»).
3. `a: "azar"` y los ids `"azar"` de `reclutar` y de `afliccion` se sortean al aplicar el efecto, con la subsemilla de §4.2. Excepción: en un **mal encuentro** la unidad `"azar"` se sortea al generarlo, es la misma para sus dos opciones y viaja en `Pendiente.unidadAzar`, para que la pantalla la nombre («Pesadillas» habla de una unidad concreta).
4. `azar`: se tira un número con la subsemilla del efecto; si es menor que `prob` se aplican los efectos de `si`, y si no los de `no`.
5. Una opción no está disponible si no se puede pagar su `coste` (`PROVISIONES_INSUFICIENTES`), si recluta con la compañía llena (`COMPANIA_LLENA`) o por encima del límite por clase de unidad (`LIMITE_DE_CLASE`), si da una reliquia o un pacto y no queda ninguno sin conseguir (`SIN_RELIQUIAS`), o si **todos** sus efectos son de quitar (`cicatriz`, `afliccion` o `maldicion` con `accion: "quitar"`; `reloj` no cuenta) y no hay nada que quitar (`OBJETIVO_INVALIDO`). Con `a: "elegida"`, una unidad sin nada que quitar se rechaza con `OBJETIVO_INVALIDO`; con `a: "azar"`, se sortea entre las que tienen algo que quitar. En una opción con más efectos, un «quitar» sin objetivo se salta.
6. **Siempre hay salida.** Si ninguna opción de una encrucijada o de un mal encuentro está disponible, el núcleo añade la opción `seguir` («Seguir el camino», sin coste ni efectos). Ocurre, por ejemplo, en «La ermita» sin maldiciones, sin aflicciones o sin provisiones.
7. «Poner» que no cabe no es un error: una aflicción sobre una unidad que ya tiene `aflicciones.maxPorUnidad`, o que ya tiene esa misma, no hace nada. Una maldición con `reliquias.maxMaldiciones` ya cargadas sustituye a la más antigua (evento `reliquiaPerdida` con causa `sustituida`). Un efecto `galones` sobre una unidad con Desánimo se rechaza con `OBJETIVO_INVALIDO` si es `a: "elegida"` y se salta si es `a: "todas"`.
8. «Entrenamiento al alba» (ESP-008 §8.4) se expresa como `galones` 2 a la elegida más `herir` 0,20 a la elegida: como las heridas se arrastran, equivale a empezar la siguiente batalla con un 20 % menos de PV.
9. «El cofre sellado» se expresa como `azar` con `prob` 0,30, `si: [maldicion poner "azar"]` y `no: [reliquia "azar"]`.

### 3.2 Estado y funciones (`packages/senda/src/index.ts`)

```ts
import type { Attr, Attrs, Catalog, GameMap } from "@perfectday/content";
import type { ArmyInput, Cell, DomainEvent, MatchState } from "@perfectday/rules-core";
import type { Evaluator } from "@perfectday/ai";

export interface SendaCtx { readonly catalog: Catalog; readonly maps: readonly GameMap[]; readonly config: SendaConfig }

export type Fase = "mapa" | "malEncuentro" | "despliegue" | "batalla" | "botin" | "ascenso" | "campamento" | "mercado" | "encrucijada" | "fin";

export interface RunUnit {
  readonly key: string;            // estable en toda la senda: "u1", "u2"…
  readonly unitId: string;         // siempre el id del catálogo base (la variante de R3 solo existe en BattleSetup)
  readonly nombre: string;
  readonly rank: number;
  readonly attrs: Attrs;           // persistentes: base + puntos de rango + ascensos − cicatrices; sin reliquias, aflicciones ni luz
  readonly pv: number;             // PV actuales; entre 1 y unitMaxPv()
  readonly galones: number;
  readonly cicatrices: readonly { readonly id: string; readonly attr: Attr | null }[]; // attr null = cicatriz sin efecto
  /** En orden de llegada; `restantes` son las batallas ganadas que le quedan. La de la vigilia no figura aquí. */
  readonly aflicciones: readonly { readonly id: string; readonly restantes: number }[];
  readonly ensenanzas: readonly { readonly tipo: TipoEnsenanza; readonly id: string }[];
  readonly historial: { readonly batallas: number; readonly bajas: number; readonly masValiosa: number; readonly caidas: number };
}

/** Camino hacia una parada de la etapa siguiente. `minutos` es la duración base de la marcha, sin reliquias. */
export interface Camino { readonly a: string; readonly minutos: number }
export interface Parada {
  readonly id: string;             // "a1e2p0": acto 1, etapa 2, parada 0; el jefe del acto 1 es "a1e5p0"
  readonly acto: number; readonly etapa: number;   // ambos desde 1; el jefe ocupa la etapa etapas + 1
  readonly tipo: TipoParada;
  readonly siguientes: readonly Camino[];          // paradas de la etapa siguiente del mismo acto; vacío en el jefe
  /** Solo en la etapa 1: minutos de la marcha de entrada al acto (desde el inicio de la senda o desde el jefe anterior). En las demás, null. */
  readonly entrada: number | null;
}

/** Ajuste nominal de un atributo en una batalla (antes de aplicar el suelo 1). */
export interface AjusteAtributo { readonly attr: Attr; readonly delta: number; readonly causa: "afinidad" | "reliquia" | "afliccion" | "vigilia" | "modificador" }

export interface RivalPendiente {
  readonly name: string; readonly profileId: string;
  readonly presupuesto: number;                    // ya con élite, jefe y recargo del plazo
  readonly recargoPlazo: number;                   // 0 … reloj.recargoMax
  readonly units: readonly { readonly unitId: string; readonly rank: number }[];
}
export interface OpcionPendiente {
  readonly id: string; readonly texto: string;
  readonly descripcion: string;                    // R2: la descripción larga (BotinDef, ReliquiaDef…); "" si no hay
  /** `provisiones`: el `coste` de la opción o el precio. `minutos`: suma de los efectos `reloj` directos de la opción (no los de dentro
   *  de un `azar`); en un descanso, `hasta − run.reloj`; en entrenar, `entrenar.minutos`. 0 si no cuesta. «Sin coste» significa `coste.provisiones === 0`. */
  readonly coste: { readonly provisiones: number; readonly minutos: number };
  readonly efectos: readonly Efecto[];             // con los "azar" visibles ya resueltos (§3.1, regla 2)
  readonly pideUnidad: boolean;
  readonly disponible: boolean; readonly motivo: string | null;            // código de error si no está disponible
}
/** Un descanso con todo lo que la pantalla debe enseñar antes de elegirlo. `coste.minutos` = `hasta − run.reloj`; `efectos` es `[]`. */
export interface OpcionDescanso extends OpcionPendiente {
  readonly descanso: TipoDescanso;
  readonly hasta: number;                          // reloj al terminar
  readonly comoAlto: boolean;                      // acampada de menos de acampar.minimoMinutos: vale como un alto
  readonly pagado: boolean;                        // false: no alcanzan las provisiones; no cobra y no cura
  readonly cura: number;                           // fracción de los PV máximos que curará (0 si no está pagado)
  readonly terminaVigilia: boolean;
  readonly riesgo: number;                         // probabilidad de mal encuentro, de 0 a 1
}
/** Lo que pasaría al marchar ahora a una parada elegible, si no sale un mal encuentro. */
export interface Llegada {
  readonly paradaId: string;
  readonly minutos: number;                        // duración efectiva de la marcha
  readonly reloj: number; readonly franja: Franja; readonly luz: Luz;      // al llegar
  readonly riesgo: number;                         // probabilidad de mal encuentro de esta marcha, de 0 a 1
  readonly recargoPlazo: number;                   // el que tendría un rival al llegar
  /** R2: ajustes de atributos previstos al llegar, por RunUnit.key (afinidad, reliquias y aflicciones con luz y
   *  vigilia, como `pendiente.ajustes`), sin el modificador de la batalla, que se fija al entrar en la parada. */
  readonly ajustes: Readonly<Record<string, readonly AjusteAtributo[]>>;
}
export interface ArticuloMercado extends OpcionPendiente {
  readonly tipo: "recluta" | "reliquia" | "ensenanza" | "curar" | "quitarAfliccion" | "quitarMaldicion" | "quitarCicatriz";
  readonly vendido: boolean;                       // recluta, reliquia y enseñanza se venden una vez; curar y los tres «quitar» se repiten
  // `efectos` es `[]` en todo artículo: lo que hace lo dice `tipo`
  readonly unidad: { readonly unitId: string; readonly rank: number } | null; // R2: la unidad del recluta; null en los demás
  readonly reliquiaId: string | null;              // R2: la reliquia que se vende; null en los demás
}
/** Lo que la fase actual espera del jugador. Es null solo en las fases "mapa" y "fin". */
export type Pendiente =
  | { readonly fase: "malEncuentro"; readonly encuentroId: string; readonly texto: string;
      readonly origen: "marcha" | "acampada";
      readonly destino: string | null;             // parada a la que se marchaba (origen "marcha")
      readonly descanso: TipoDescanso | null;      // descanso en curso (origen "acampada")
      readonly unidadAzar: string | null;          // RunUnit.key de la unidad sorteada, si alguna opción la usa
      readonly opciones: readonly OpcionPendiente[];
      /** R2: lo que queda en curso. `minutos`: duración de la marcha o del descanso calculada al empezarlo; `pagado`,
       *  `cura`, `coste` y `comoAlto`: los del descanso (en una marcha, true, 0, 0 y false). */
      readonly enCurso: { readonly minutos: number; readonly pagado: boolean; readonly cura: number; readonly coste: number; readonly comoAlto: boolean } }
  | { readonly fase: "despliegue"; readonly paradaId: string; readonly tipo: "batalla" | "elite" | "jefe"; readonly mapId: string;
      readonly rival: RivalPendiente; readonly modificador: string | null;
      readonly reloj: number; readonly luz: Luz;   // minuto en que empieza la batalla y su luz
      readonly ajustes: Readonly<Record<string, readonly AjusteAtributo[]>>;       // RunUnit.key → ajustes de esta batalla
      readonly ajustesRival: readonly (readonly AjusteAtributo[])[];               // en el orden de rival.units
      readonly maximo: number; readonly malheridas: readonly string[] }
  | { readonly fase: "batalla"; readonly paradaId: string; readonly tipo: "batalla" | "elite" | "jefe"; readonly mapId: string;
      readonly rival: RivalPendiente; readonly modificador: string | null;
      readonly reloj: number; readonly luz: Luz;
      readonly desplegadas: readonly string[]; readonly casillas: readonly Cell[] }
  | { readonly fase: "botin"; readonly paradaId: string; readonly origen: "batalla" | "elite" | "jefe"; readonly opciones: readonly OpcionPendiente[] }
  | { readonly fase: "ascenso"; readonly unidad: string; readonly rangoNuevo: number; readonly punto: number; readonly puntos: number;
      readonly opciones: readonly Attr[] }          // exactamente 2 atributos distintos
  | { readonly fase: "campamento"; readonly paradaId: string;
      readonly descansos: readonly OpcionDescanso[];                               // los tres, con riesgo 0
      readonly entrenar: OpcionPendiente }                                         // id "entrenar"; pideUnidad
  | { readonly fase: "mercado"; readonly paradaId: string; readonly articulos: readonly ArticuloMercado[] }
  | { readonly fase: "encrucijada"; readonly paradaId: string; readonly encuentroId: string; readonly texto: string; readonly opciones: readonly OpcionPendiente[] };

/** Registro de lo ocurrido. Unión por `tipo`; `unidad` es siempre RunUnit.key. */
export type RunEvent =
  | { readonly tipo: "sendaIniciada"; readonly seed: number; readonly companyId: string; readonly ascension: number; readonly dia: string | null }
  | { readonly tipo: "paradaVisitada"; readonly paradaId: string; readonly tipoParada: TipoParada }
  | { readonly tipo: "relojAvanzado"; readonly minutos: number; readonly reloj: number;
      readonly causa: "marcha" | "batalla" | "descanso" | "entrenar" | "encuentro" | "malEncuentro" }
  | { readonly tipo: "plazoVencido"; readonly reloj: number }                       // una vez: el primer avance que deja el reloj por encima del plazo
  | { readonly tipo: "descansoHecho"; readonly descanso: TipoDescanso; readonly lugar: "raso" | "campamento";
      readonly pagado: boolean; readonly comoAlto: boolean; readonly coste: number }
  | { readonly tipo: "vigiliaIniciada"; readonly reloj: number }
  | { readonly tipo: "vigiliaTerminada"; readonly reloj: number }
  | { readonly tipo: "diaCerrado"; readonly dia: number; readonly batallas: number; readonly caidas: number; readonly perfecto: boolean }
  | { readonly tipo: "malEncuentro"; readonly encuentroId: string; readonly origen: "marcha" | "acampada" }
  | { readonly tipo: "batallaResuelta"; readonly paradaId: string; readonly ganada: boolean;
      readonly motivo: "victoria" | "derrota" | "empate" | "atascada"; readonly ut: number; readonly rival: string; readonly masValiosa: string | null;
      readonly reloj: number; readonly luz: Luz }   // minuto de inicio y luz de la batalla
  | { readonly tipo: "provisionesCambiadas"; readonly cantidad: number; readonly provisiones: number;
      readonly causa: "batalla" | "botin" | "mercado" | "encuentro" | "malEncuentro" | "reliquia" | "descanso" | "entrenar" | "diaPerfecto" }
  | { readonly tipo: "pvCambiados"; readonly unidad: string; readonly delta: number; readonly pv: number;
      readonly causa: "batalla" | "cura" | "herida" | "recorte" | "descanso" | "marcha" }
  | { readonly tipo: "unidadCaida"; readonly unidad: string; readonly pv: number; readonly malherida: boolean }
  | { readonly tipo: "cicatrizRecibida"; readonly unidad: string; readonly cicatrizId: string; readonly attr: Attr | null }
  | { readonly tipo: "cicatrizQuitada"; readonly unidad: string; readonly cicatrizId: string }
  | { readonly tipo: "afliccionRecibida"; readonly unidad: string; readonly afliccionId: string; readonly restantes: number }
  | { readonly tipo: "afliccionPasada"; readonly unidad: string; readonly afliccionId: string;
      readonly causa: "tiempo" | "mercado" | "campamento" | "encuentro" }
  | { readonly tipo: "unidadMuerta"; readonly unidad: string; readonly nombre: string; readonly paradaId: string }
  | { readonly tipo: "galonesGanados"; readonly unidad: string; readonly cantidad: number; readonly causa: "batalla" | "masValiosa" | "eliteOJefe" | "botin" | "campamento" | "encuentro" }
  | { readonly tipo: "ascenso"; readonly unidad: string; readonly rango: number }
  | { readonly tipo: "atributoSubido"; readonly unidad: string; readonly attr: Attr }
  | { readonly tipo: "botinElegido"; readonly paradaId: string; readonly opcionId: string }
  | { readonly tipo: "campamentoUsado"; readonly paradaId: string; readonly accion: TipoDescanso | "entrenar" | "seguir" }
  | { readonly tipo: "compra"; readonly paradaId: string; readonly articuloId: string; readonly precio: number }
  | { readonly tipo: "opcionElegida"; readonly paradaId: string | null; readonly encuentroId: string; readonly opcionId: string } // paradaId null en un mal encuentro
  | { readonly tipo: "reliquiaObtenida"; readonly reliquiaId: string; readonly clase: ClaseReliquia }
  | { readonly tipo: "reliquiaPerdida"; readonly reliquiaId: string; readonly causa: "mercado" | "jefe" | "encuentro" | "sustituida" }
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
  readonly reloj: number;          // minutos desde las 00:00 del día 1; empieza en reloj.inicio y nunca retrocede
  readonly ultimaAcampada: number; // reloj al terminar la última acampada que cuenta (no un alto); al crear, reloj.inicio
  readonly descansoUsado: boolean; // ya se descansó en el mapa en este tramo; vuelve a false al llegar a una parada
  readonly marchaSiguiente: number;        // factor de la próxima marcha (1 = normal); lo fija un encuentro y se gasta al marchar
  readonly malosEncuentrosActo: number;    // malos encuentros del acto en curso; vuelve a 0 al vencer a un jefe
  /** Día de la senda en curso (de alba a alba; el día 1 empieza en reloj.inicio) y lo que cuenta para el día perfecto. */
  readonly diaEnCurso: { readonly dia: number; readonly batallas: number; readonly caidas: number };
  readonly diasCerrados: number;   // días ya terminados
  readonly diasPerfectos: number;  // cuántos de ellos fueron perfectos
  readonly provisiones: number;
  readonly compania: readonly RunUnit[];
  readonly muertas: readonly RunUnit[];    // muertes definitivas, con el estado que tenían al morir
  readonly unidadesCreadas: number;        // contador para la siguiente key
  readonly reliquias: readonly string[];   // reliquias, pactos y maldiciones en orden de llegada; la clase está en config
  readonly modificadorSiguiente: string | null;  // fijado por un encuentro para la próxima batalla
  readonly pendiente: Pendiente | null;
  readonly cronica: readonly RunEvent[];   // todos los eventos de la senda, en orden
}

export type RunAction =
  | { type: "elegirParada"; paradaId: string }                        // emprende la marcha hacia esa parada
  | { type: "descansar"; descanso: TipoDescanso }                     // en el mapa, antes de marchar
  | { type: "desplegar"; unidades: readonly string[]; casillas?: readonly Cell[] }
  | { type: "elegirBotin"; opcionId: string; unidad?: string }        // también acepta un pacto: es una opción más del botín
  | { type: "asignarAscenso"; unidad: string; attr: Attr }
  | { type: "campamento"; accion: TipoDescanso | "entrenar" | "seguir"; unidad?: string }
  | { type: "comprar"; articuloId: string; unidad?: string; objetivo?: string } // objetivo: id de la aflicción o de la maldición que se quita
  | { type: "salirDelMercado" }
  | { type: "elegirOpcion"; opcionId: string; unidad?: string }       // encrucijada y mal encuentro
  | { type: "abandonar" };

export type RunResult =
  | { readonly ok: true; readonly run: RunState; readonly eventos: readonly RunEvent[] }   // los eventos de esta acción
  | { readonly ok: false; readonly code: string; readonly message: string };

export function subSeed(seed: number, ...etiquetas: readonly (string | number)[]): number;
export function createRun(ctx: SendaCtx, input: { seed: number; companyId: string; ascension?: number; dia?: string | null; desbloqueos?: readonly string[] }): RunResult;
export function legalActions(ctx: SendaCtx, run: RunState): readonly RunAction[];
export function applyAction(ctx: SendaCtx, run: RunState, action: RunAction): RunResult;

// Reloj de la senda y luz. Funciones puras; las tres primeras no necesitan una senda.
export function slotAt(config: SendaConfig, reloj: number): Franja;                 // franja del minuto del día reloj % 1440
export function lightAt(config: SendaConfig, reloj: number): Luz;
export function clockParts(reloj: number): { readonly dia: number; readonly hora: number; readonly minuto: number }; // 360 → { dia: 1, hora: 6, minuto: 0 }
export function deadline(ctx: SendaCtx, run: RunState): number;                     // reloj.plazo de la configuración efectiva
/** Minutos por UT vigentes (R2): reloj.minutosPorUT de la configuración efectiva por el producto de los `factor` de los efectos `minutosPorUT` de las reliquias. */
export function minutesPerUt(ctx: SendaCtx, run: RunState): number;
/** Minutos del reloj de la senda que consume una batalla de `ut` UT: `max(1, round(ut × minutesPerUt(ctx, run)))` (§4.6). */
export function battleMinutes(ctx: SendaCtx, run: RunState, ut: number): number;
/** Recargo del plazo en el minuto `reloj` (por defecto run.reloj): 0 hasta el plazo incluido; después, por hora empezada. */
export function deadlineSurcharge(ctx: SendaCtx, run: RunState, reloj?: number): number;
export function awakeMinutes(run: RunState): number;                                // run.reloj − run.ultimaAcampada
export function inVigil(ctx: SendaCtx, run: RunState, reloj?: number): boolean;     // más de reloj.vigilia.horas sin acampar
/** Una entrada por parada elegible, en el orden de legalActions. Solo en fase "mapa"; en las demás, []. */
export function arrivals(ctx: SendaCtx, run: RunState): readonly Llegada[];
/** Los tres descansos del mapa (al raso). Solo en fase "mapa"; en las demás, []. Con el descanso del tramo ya usado: disponible false y motivo "DESCANSO_USADO". */
export function restOptions(ctx: SendaCtx, run: RunState): readonly OpcionDescanso[];

/** Atributos de una unidad de la compañía con suelo 1. Sin `luz`: persistentes + reliquias y aflicciones que no dependen de la luz + vigilia.
 *  Con `luz`: además la afinidad de luz y las reliquias y aflicciones condicionadas a esa luz (lo que valdrán en una batalla con esa luz, sin modificador). */
export function unitAttrs(ctx: SendaCtx, run: RunState, key: string, luz?: Luz): Attrs;
export function unitMaxPv(ctx: SendaCtx, run: RunState, key: string): number;       // no depende de la luz (§3.1, validación 4)
/** Afinidad de luz que resuelve la configuración para una unidad del catálogo (unidad → clase → neutra). */
export function unitAffinity(ctx: SendaCtx, unitId: string): AfinidadDef;

export interface BattleSetup {
  readonly paradaId: string;
  readonly map: GameMap;
  readonly catalog: Catalog;                 // el base, o el derivado de runCatalog() (R3)
  readonly armies: readonly ArmyInput[];     // A = compañía, B = rival; todas las unidades con `attrs` ya calculados
  readonly seed: number;                     // subSeed(run.seed, "batalla", paradaId)
  readonly rival: { readonly name: string; readonly profileId: string; readonly presupuesto: number };
  readonly modificador: string | null;
  readonly reloj: number; readonly luz: Luz; // los de pendiente: minuto de inicio y luz de la batalla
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

export function runScore(ctx: SendaCtx, run: RunState): {
  readonly total: number;
  readonly lineas: readonly { readonly concepto: string; readonly cantidad: number; readonly puntos: number }[];
  readonly diasPerfectos: number; readonly horasDeMargen: number; readonly sendaPerfecta: boolean;
};
export function serializeRun(run: RunState): string;
export function parseRun(ctx: SendaCtx, text: string): { ok: true; run: RunState } | { ok: false; code: "FORMATO" | "VERSION" | "CONFIG_DISTINTA" };
/** Catálogo con el que se libra una batalla de esta senda con esa luz (§4.4). R3; en R1 y R2 devuelve ctx.catalog. */
export function runCatalog(ctx: SendaCtx, run: RunState, luz: Luz): Catalog;
export function runUnlocks(ctx: SendaCtx, run: RunState): readonly string[];     // R3; ids de DesbloqueoDef que gana esta senda; en R1 y R2, []
/** Configuración con los ajustes de las ascensiones 1..ascension aplicados. Identidad en R1 y R2. Todas las funciones del contrato la derivan de `run.ascension`; nadie la guarda. El cliente la usa para mostrar datos antes de crear la senda. */
export function effectiveConfig(ctx: SendaCtx, ascension: number): SendaConfig;
export function shareText(ctx: SendaCtx, run: RunState): string;                 // R3; en R1 y R2 devuelve ""
```

`packages/senda/src/index.ts` reexporta además los tipos de datos de §3.1 y, desde R1, `export * from "./bots"` (el carril N crea `bots/index.ts` vacío; lo rellena el carril S).

Qué acción cubre cada decisión nueva del diseño:

| Decisión del jugador (ESP-008 §11.2) | Acción | Fase |
|---|---|---|
| Descansar en el mapa antes de marchar | `descansar` | `mapa` |
| Descansar o entrenar en una parada de campamento | `campamento` | `campamento` |
| Marchar (de día o de noche) | `elegirParada` | `mapa` |
| Resolver un mal encuentro | `elegirOpcion` | `malEncuentro` |
| Aceptar un pacto | `elegirBotin` con la opción cuyo efecto es `pacto` | `botin` |
| Quitar una aflicción, una maldición o una cicatriz en el mercado | `comprar` con `unidad` (aflicción y cicatriz) y `objetivo` (aflicción y maldición) | `mercado` |

### 3.3 Reglas del contrato

1. **Pureza**: ninguna función lee reloj del sistema, red, almacenamiento ni `Math.random`. Mismas entradas, misma salida.
2. **Errores como valores**: una acción ilegal devuelve `{ ok: false, code }`; no lanza. La única excepción es `battleSetup` fuera de la fase `batalla`, que es un error de programación. Códigos, en mayúsculas y en español:

| Código | Cuándo |
|---|---|
| `SEMILLA_INVALIDA` | `seed` no es un entero entre 0 y 4 294 967 295 |
| `DIA_INVALIDO` | `dia` no tiene la forma `AAAA-MM-DD` o no es una fecha real |
| `COMPANIA_DESCONOCIDA`, `COMPANIA_BLOQUEADA`, `ASCENSION_BLOQUEADA` | `createRun` con una compañía que no existe, o que exige un desbloqueo que no llega en `desbloqueos`, o con una ascensión sin su desbloqueo. Una ascensión que no existe en `ascensiones` (o que no es un entero de 0 en adelante) da también `ASCENSION_BLOQUEADA`; la 0 siempre está disponible |
| `CONFIG_INVALIDA` | La configuración cita un id que no existe en el catálogo |
| `FASE_INCORRECTA` | La acción no corresponde a la fase actual |
| `SENDA_TERMINADA` | Cualquier acción en fase `fin` |
| `PARADA_NO_CONECTADA` | `elegirParada` con una parada que no es elegible |
| `DESCANSO_USADO` | `descansar` cuando ya se descansó en este tramo |
| `DESPLIEGUE_INVALIDO` | Unidades repetidas, desconocidas, ninguna, más de `despliegueMax`, o `casillas` que no valen |
| `OPCION_DESCONOCIDA`, `FALTA_UNIDAD`, `UNIDAD_DESCONOCIDA`, `OBJETIVO_INVALIDO` | Opción, artículo, unidad u `objetivo` que no existe o no sirve para ese efecto |
| `ATRIBUTO_NO_OFRECIDO` | `asignarAscenso` con un atributo que no está entre los 2 ofrecidos, o con otra unidad |
| `PROVISIONES_INSUFICIENTES`, `COMPANIA_LLENA`, `LIMITE_DE_CLASE`, `SIN_RELIQUIAS`, `ARTICULO_VENDIDO` | Compras y opciones que no se pueden pagar o aplicar. Un descanso **no** devuelve `PROVISIONES_INSUFICIENTES`: sin provisiones se descansa sin curar (regla 9) |
| `ACCIONES_MAXIMAS` | Enseñar una acción más a una unidad que ya tiene `ensenanzas.accionesMax` (R3) |
| `BATALLA_AJENA` | `resolveBattle` con un estado cuya semilla no es la de `battleSetup` |
| `NO_DISPONIBLE` | Parte del contrato que llega en una ronda posterior. Tiene prioridad sobre `FASE_INCORRECTA`: una acción que la ronda aún no implementa devuelve `NO_DISPONIBLE` en cualquier fase |

3. **`legalActions` y `applyAction`**:
   - Toda acción que devuelve `legalActions` la acepta `applyAction`.
   - `legalActions` enumera una acción por cada combinación válida de opción, `unidad` y `objetivo`. Para `desplegar` devuelve solo **representantes canónicos**: cada subconjunto no vacío de la compañía de hasta `despliegueMax` unidades, con `unidades` en orden de `key` y sin `casillas` (62 acciones como máximo).
   - `applyAction` acepta además, y solo para `desplegar`, cualquier orden de `unidades` y cualquier `casillas` válidas (R2). Fuera de eso, lo que no está en `legalActions` se rechaza.
   - En fase `mapa` son legales `elegirParada` (una por parada elegible), `descansar` (una por cada `TipoDescanso`, solo si `descansoUsado` es false) y `abandonar`.
   - En fase `batalla` la única acción legal es `abandonar`; de la batalla se sale con `resolveBattle`. En fase `fin` no hay ninguna. En las demás fases `abandonar` es siempre legal.
4. **Subsemillas** ([[DEC-058]]): cada sorteo usa `subSeed(run.seed, etiqueta, …)` con las etiquetas de §4.2. Lo que pasa en una parada no cambia lo que se sortea en otra.
5. **Serialización versionada**: `serializeRun` es `JSON.stringify` del estado (sin `Map`, `Set`, funciones ni `undefined` con significado). `parseRun` valida con Zod y no lanza: `FORMATO` si no es JSON o no encaja, `VERSION` si `version` no es 1, `CONFIG_DISTINTA` si `configHash` no coincide con `stableHash(ctx.config)`.
6. **Atributos**: después de cicatrices, reliquias, aflicciones, vigilia, afinidad de luz o modificadores, ningún atributo queda por debajo de 1. No hay tope superior: una unidad puede superar `rules.balance.attrMax` del catálogo y la batalla debe funcionar igual.
7. **PV**: `unitMaxPv = round(unitAttrs(ctx, run, key).VIT × catalog.rules.damageScale)`, sin luz. `RunUnit.pv` se recorta a ese máximo cada vez que cambian los atributos, el rango, las reliquias o las aflicciones (evento `pvCambiados` con causa `recorte`), y nunca baja de 1 en una unidad de la compañía. Todo porcentaje de cura, herida o retorno es una fracción de `unitMaxPv`, redondeada con `Math.round`.
8. **Semilla y día**: si `createRun` recibe `dia`, la semilla es el entero `AAAAMMDD` de ese día y `seed` se ignora. `dia` es la fecha de la senda del día; no tiene relación con los días del reloj de la senda.
9. **Reloj de la senda** ([[DEC-055]]):
   - **Dos formas de contar los días** (ESP-008 §7.1 y §7.8). La cabecera, el plazo y `clockParts()` usan el **día de calendario**, que cambia a las 00:00 (`dia = floor(reloj / 1440) + 1`). El día perfecto usa el **día de alba a alba**: el día `n` de `diaEnCurso` va de `reloj.inicio + (n − 1) × 1440` al minuto anterior a `reloj.inicio + n × 1440`, de modo que una batalla que empieza de madrugada cuenta para el día anterior.
   - `reloj` solo avanza. Lo mueven la marcha (`elegirParada`), la batalla (`resolveBattle`, `Math.round(state.time)` minutos), los descansos, entrenar y los efectos `reloj`.
   - Franja y luz de un minuto: se toma `reloj % 1440` y la última franja de `reloj.franjas` cuyo `desde` no lo supera; antes de la primera, la última de la lista. Con los datos de ESP-008 §7.2: 05:59 es noche, 06:00 alba, 08:00 día, 18:00 ocaso y 20:00 noche.
   - Duración efectiva de una marcha: `max(reloj.marchaMin, round((base + Σ minutos) × Π factor × run.marchaSiguiente))`, con los efectos `marcha` de las reliquias que se llevan. `base` es `Camino.minutos` o `Parada.entrada`.
   - **Plazo**: `deadline()`. El recargo del plazo es 0 si `reloj <= plazo`; si no, `min(recargoMax, recargoPorHora × ceil((reloj − plazo) / 60))`. Se calcula con el reloj de llegada a la parada de combate. La senda no termina por pasar el plazo.
   - **Vigilia**: hay vigilia en un minuto si `reloj − ultimaAcampada > vigilia.horas × 60`. Mientras dura, toda unidad de la compañía sufre el efecto de la aflicción `vigilia.afliccion` sin que figure en `RunUnit.aflicciones` ni gaste hueco; si la unidad ya tiene esa misma aflicción, no se suma dos veces. Solo la termina una acampada que no cuente como alto.
   - **Descanso**: uno por tramo en el mapa, siempre antes de emprender la marcha (en fase `mapa`; ante una parada ya no se puede). Hacer un alto nunca tiene riesgo de mal encuentro; acampar al raso, sí. Coste = `ceil(costePorUnidad × unidades de la compañía × descansos.multPrecio × Π costeDescanso)`, y en una parada de campamento además `× campamento.factorCoste` dentro del mismo `ceil`. Todo precio con multiplicador redondea hacia arriba: entrenar cuesta `ceil(entrenar.coste × descansos.multPrecio)`, y un artículo del mercado, `ceil(precio × mercado.multPrecio)` (curar, además, `× Π costeCurar` dentro del `ceil`). Si las provisiones no alcanzan, no se cobra nada y el descanso no cura (`pagado: false`); el reloj avanza igual y la acampada sigue terminando la vigilia. Cura = fracción del descanso `× Π curaDescanso`.
   - **Acampada corta**: si de `reloj` a la hora de destino hay menos de `acampar.minimoMinutos`, la acampada vale en todo como un alto (coste, cura, sin fin de vigilia, sin quitar aflicciones y sin riesgo de mal encuentro) salvo en su duración, que sigue siendo hasta la hora de destino.
10. **Luz** ([[DEC-059]]): la luz de una batalla es `lightAt(reloj de llegada a la parada)`, se guarda en `pendiente.luz` y no cambia aunque la batalla cruce de franja. `battleSetup` calcula todos los ajustes a partir de `pendiente.luz`, nunca de `run.reloj`; así una batalla se puede rejugar con otra luz cambiando solo ese campo (lo usa el simulador, §6).

### 3.4 Máquina de estados

```mermaid
stateDiagram-v2
  [*] --> mapa: createRun
  mapa --> mapa: descansar (sin mal encuentro)
  mapa --> malEncuentro: descansar al raso o elegirParada de noche, si sale el sorteo
  malEncuentro --> mapa: elegirOpcion (origen acampada)
  malEncuentro --> despliegue: elegirOpcion (origen marcha)
  malEncuentro --> campamento: elegirOpcion (origen marcha)
  malEncuentro --> mercado: elegirOpcion (origen marcha)
  malEncuentro --> encrucijada: elegirOpcion (origen marcha)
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
| `createRun` | Valida la entrada; calcula la configuración efectiva (ascensiones, R3); genera las paradas y los caminos de **todos** los actos, con la duración de cada marcha; crea la compañía (`key`, nombre, atributos, PV al máximo); provisiones iniciales; `reloj` y `ultimaAcampada` = `reloj.inicio`; `diaEnCurso` = día 1 sin batallas; fase `mapa` |
| `descansar` | §4.6 «Descanso». Marca `descansoUsado`. Si es una acampada al raso que no cuenta como alto, sortea el mal encuentro (R2): si sale, fase `malEncuentro` con `origen: "acampada"` y el descanso queda en curso; si no, lo completa y sigue en `mapa` |
| `elegirParada` | Elegibles: las paradas de la etapa 1 del primer acto al empezar; `siguientes` de la última visitada después; tras vencer a un jefe, las de la etapa 1 del acto siguiente. Si la marcha empieza de noche, sortea el mal encuentro (R2): si sale, fase `malEncuentro` con `origen: "marcha"` y `destino`. Si no, completa la marcha (§4.6 «Marcha») y entra en la parada |
| `elegirOpcion` en `malEncuentro` | Cobra y aplica la opción. Después completa lo que quedó en curso: la marcha hasta `destino` (y entra en la parada) o el descanso (y vuelve a `mapa`) |
| Entrada en una parada | Añade la parada a `visitadas` y pone `descansoUsado` a false. En paradas de combate fija `reloj` y `luz` de la batalla, mapa, rival (con el recargo del plazo y, en R2, el peso nocturno), modificador y ajustes de atributos de los dos bandos, y los guarda en `pendiente` |
| `desplegar` | Guarda unidades y casillas (las de `autoDeploy` si no llegan) y pasa a `batalla` |
| `resolveBattle` | §4.6: resultado, día en curso, reloj, heridas, caídas, cicatrices, muertes, galones, provisiones, curas, aflicciones, historial y oferta de botín |
| `elegirBotin`, `campamento`, `elegirOpcion`, `comprar` | Cobran el coste, aplican los efectos y registran los eventos. Tras ellos (salvo `comprar`) se comprueba si alguna unidad alcanza el umbral de galones de su rango siguiente |
| `asignarAscenso` | Suma 1 al atributo elegido. Tras el último punto sube el rango. Si quedan más ascensos (otra unidad u otro rango), genera el siguiente `pendiente`; si no, vuelve a `mapa` |
| `abandonar` | Fase `fin`, resultado `abandono`, evento `sendaTerminada` |

**Cierre de día (R2).** Cada vez que una transición hace avanzar el reloj, el núcleo comprueba si ha cruzado un alba (`reloj.inicio + k × 1440`, con `k` de 1 en adelante). Por cada alba cruzada: cierra `diaEnCurso` (evento `diaCerrado`), suma 1 a `diasCerrados` y, si el día tuvo al menos `diaPerfecto.batallas` batallas ganadas y ninguna caída, suma 1 a `diasPerfectos` y `diaPerfecto.provisiones` a las provisiones; después abre el día siguiente a cero. En R1 el seguimiento no se actualiza: `diasCerrados` y `diasPerfectos` valen 0.

Detalles del ascenso: se procesan por orden de `key` y de rango; los puntos de un ascenso son `attrPoints(rango nuevo) − attrPoints(rango anterior)` de `catalog.ranks` (2, 2, 2 y 4 con el catálogo actual); los 2 atributos de cada punto se sortean con `pickWeightedAttr` y los pesos de crecimiento de la clase de unidad, el segundo excluyendo al primero. Una unidad no asciende a `compania.rangoHeroe` si la compañía ya tiene `maxHeroes` héroes: conserva sus galones y su rango.

## 4. Decisiones técnicas

### 4.1 Modo local, sin servidor ([[DEC-054]])

Como el reto diario ([[DEC-043]]): todo se ejecuta en el navegador con `LocalConnection`. La validación en servidor por reproducción queda para O3-4 y es posible porque el núcleo es puro y determinista.

### 4.2 Subsemillas por parada ([[DEC-058]])

`subSeed(seed, ...etiquetas)` es el entero de los 8 primeros dígitos hexadecimales de `stableHash([seed, ...etiquetas])` de `packages/content`. `stableHash` devuelve la cadena `"sha256:<hex>"`, así que es `parseInt(hash.slice(7, 15), 16)`: un entero entre 0 y 4 294 967 295.

El generador pseudoaleatorio de los sorteos de la senda es propio de `packages/senda/src/rng.ts` (mulberry32, como el de `apps/client/src/game/dailyChallenge.ts`). Donde una función del núcleo de reglas pide su propio generador (`rollRankAttrs`) se usa `createRng(subSeed(…))`. Las tiradas dentro de la batalla siguen siendo las del núcleo de reglas ([[DEC-008]]).

En las etiquetas, `origen` es el id de la última parada visitada o, si el acto aún no tiene ninguna, `"a<acto>"` (`"a1"`, `"a2"`…): identifica el tramo sin depender de lo que el jugador hizo antes.

| Etiquetas | Sorteo |
|---|---|
| `("mapa", acto)` | Paradas y caminos del acto |
| `("marcha", origen, destino)` | Duración base de la marcha de ese camino, entre `reloj.marchas`. Se sortea en `createRun` y se guarda en `Camino.minutos` o en `Parada.entrada` |
| `("jefes")` | Qué élite es el jefe de cada acto no final (sin repetir) |
| `("nombre", key)` | Nombre propio de la unidad; si ya está en uso, el siguiente libre de la lista |
| `("atributos", key)` | Atributos iniciales de una unidad de la compañía o de un recluta: `rollRankAttrs(catalog, unitId, rank, createRng(subSeed(seed, "atributos", key))).attrs` |
| `("compania", indice)` | Unidad `"azar"` de una compañía inicial |
| `("mal-encuentro", "marcha", origen, destino)` | Con un solo generador y en este orden: si la marcha nocturna tiene mal encuentro, cuál (entre los que admiten `"marcha"`), su unidad `"azar"` y sus ids `"azar"` visibles (por ejemplo, la maldición de «El ídolo del camino») |
| `("mal-encuentro", "acampada", origen)` | Lo mismo para una acampada al raso (entre los que admiten `"acampada"`) |
| `("mapa-batalla", paradaId)` | Mapa de la batalla, entre `ctx.maps` ordenados por `id` |
| `("elite", paradaId)` | Qué élite ocupa una parada de élite |
| `("rival", paradaId, candidato)` | Cada ejército candidato del rival |
| `("atributos-rival", paradaId, indice)` | Atributos de cada unidad rival, con `rollRankAttrs`. Es lo único que `battleSetup` sortea: la composición del rival, el mapa, el modificador y la luz se fijan al entrar en la parada y quedan guardados en `pendiente` (`pendiente.rival.units`, `pendiente.mapId`, `pendiente.modificador`, `pendiente.luz`); `battleSetup` los lee de ahí y no los vuelve a sortear. La unidad de «Refuerzos» ya figura en `pendiente.rival.units` |
| `("modificador", paradaId)` | Si la batalla lleva modificador y cuál |
| `("batalla", paradaId)` | Semilla de la partida |
| `("cicatriz", key, paradaId)` | Cicatriz que recibe una unidad |
| `("botin", paradaId)` | Oferta de botín, o de reliquias y pacto |
| `("ascenso", key, rango, punto)` | Los 2 atributos ofrecidos en un punto de ascenso |
| `("mercado", paradaId, …)` | Reclutas, reliquias, precios y enseñanzas del mercado |
| `("encuentro", paradaId)` | Qué encuentro toca y sus ids `"azar"` visibles |
| `("efecto", lugar, opcionId, indice)` | Objetivos, unidades e ids `"azar"` y tirada de un efecto `azar` al aplicar un efecto. `lugar` es el `paradaId` o, en un mal encuentro, `"mal:" + origen` |
| `("bot", …)` | Reservada al carril S para las políticas |

### 4.3 Cómo entran la compañía y la luz en una batalla sin tocar el núcleo

| Necesidad | Mecanismo existente |
|---|---|
| Atributos persistentes | `ArmyUnitInput.attrs` de `initMatch()`; `battleSetup` los pasa siempre, para los dos bandos |
| Heridas (PV iniciales) | `LocalConnectionOptions.prepare`, como los puzles ([[DEC-050]]); `applyInitialPv` sigue el modelo de `applyPuzzlePv` de `packages/ai/src/puzzle.ts` |
| Perfil del rival | `LocalConnectionOptions.aiEvaluators` con `profileById()` ([[DEC-045]]) |
| Reliquias, aflicciones, vigilia y modificadores de atributos | Se suman a `attrs` en `battleSetup()`, con suelo 1 |
| **Afinidad de luz de los dos bandos** ([[DEC-059]]) | También en `attrs`: `initMatch` acepta `attrs` en las unidades de cualquier bando, así que el rival se ajusta igual que la compañía |
| Modificadores de PV iniciales y Fiebre | `BattleSetup.pvIniciales` incluye a todas las unidades de los dos bandos |
| Enseñanzas de luz y «de noche se ve peor» (R3) | Catálogo derivado de la batalla, `runCatalog(ctx, run, luz)` (§4.4) |
| Unidad más valiosa | `mostValuable()` de `packages/senda`: reimplementa la regla de `battleReport()` del cliente ([[DEC-044]]) |

`initMatch` calcula con esos `attrs` los PV máximos (`round(VIT × damageScale)`) y los PM (`round(AM × 100)`): un ajuste de luz sobre AM cambia también los PM con los que la unidad empieza esa batalla. Como ningún ajuste de luz toca VIT (§3.1, validación 4), los PV máximos de la partida coinciden con `unitMaxPv`.

**Atributos de una batalla (`battleSetup`).** Para cada unidad, en este orden, y con suelo 1 al final:

| Bando | Suma |
|---|---|
| Compañía | `RunUnit.attrs` + reliquias `atributo` sin `luz` + aflicciones `atributo` sin `luz` + vigilia (según `pendiente.reloj`) + afinidad de luz (salvo los ajustes negativos anulados por `sinPenaDeLuz`) + reliquias `atributo` con `luz` igual a la de la batalla + aflicciones `atributo` con esa `luz` + modificador (`bando` `compania` o `ambos`) |
| Rival | `rollRankAttrs` con la subsemilla `("atributos-rival", …)` + afinidad de luz + reliquias `atributo` con `bando: "rival"` (Luna de sangre; con su `luz`) + modificador (`bando` `rival` o `ambos`) |

La afinidad de una unidad es `unitAffinity(ctx, unitId)`; sus ajustes son los de `luz.reglas[afinidad]` cuya `luz` es la de la batalla, con `"propio"` sustituido por su atributo de luz. `pendiente.ajustes` y `pendiente.ajustesRival` llevan esos mismos sumandos que dependen de la batalla (afinidad, reliquias y aflicciones con `luz`, vigilia y modificador) como valores nominales, para que la pantalla previa los enseñe sin calcular reglas.

**PV iniciales.** Compañía: `RunUnit.pv`; con una aflicción `pvInicial` (Fiebre), `max(1, round(pv × factor))`; después, los modificadores `pvInicial`. Rival: sus PV máximos por los modificadores `pvInicial`. La pérdida por Fiebre es real: tras la batalla la unidad queda con lo que le reste. `pendiente.malheridas` y la regla de la cicatriz usan estos PV iniciales, ya con la Fiebre.

`simulate()` de `packages/ai` crea la partida dentro con `initMatch` y **no admite un estado preparado**, así que no sirve para La Senda. La única función que juega una batalla entera sin interfaz es `playBattle(ctx, setup, opts)`:

1. `initMatch(setup.catalog, setup.map, setup.armies, setup.seed)`.
2. `applyInitialPv(state, setup)`.
3. `advance` y `applyAll`, y después el bucle `chooseIntent` + `step` hasta `status === "ended"`. El bando A usa `opts.evaluatorsA` (por defecto, los del perfil `equilibrada`); el bando B, los de `profileById(setup.rival.profileId)`.
4. Si se superan `opts.maxEvents` eventos (10 000 por defecto), si `chooseIntent` lanza o si `step` rechaza la intención, corta y devuelve `atascada: true`.

La usan los tests del carril N, `runSenda` del carril S y los tests del carril C. **Nadie más escribe un bucle de batalla.**

`mostValuable`: valor = daño infligido + curación + 100 por baja (el 100 es la constante `VALOR_BAJA` de [[DEC-044]], no un número de balance). Gana el valor más alto; en empate, quien tenga más bajas; si sigue, la primera en orden de despliegue; `null` si nadie del bando tiene valor mayor que 0. `battleReport()` se queda en el cliente: el carril N no lo mueve ni lo importa. El test que comprueba que `mostValuable` coincide con `battleReport().mvp` está en `apps/client/test/senda.test.ts` (carril C).

### 4.4 Catálogo derivado por batalla y luz ([[DEC-057]], [[DEC-059]], ronda 3)

Una unidad con enseñanzas necesita acciones o apoyo distintos de los de su definición, y la luz cambia los números de algunas armas, hechizos y apoyos. `runCatalog(ctx, run, luz)` devuelve una copia del catálogo construida así:

| Paso | Qué añade o cambia | Campos del catálogo que toca |
|---|---|---|
| 1. Enseñanzas de luz | Por cada `EnsenanzaLuzDef` que tenga alguna unidad de la compañía, una entrada nueva copiada de `baseId` con los números de `porLuz[luz]`: `weapon.senda_<nombre>`, `spell.senda_<nombre>` o `support.senda_<nombre>` (`<nombre>` es el id sin el prefijo `luz.`) | `Weapon.strength` (`fuerza`), `Weapon.reach.max` (`alcance`), `Spell.pmCost` (`pmFactor`), `coef` del `effect` de tipo `heal` (`efectoFactor`), `Modifier.add` de `Support.modifiers` (`modificadoresFactor`), y `name` |
| 2. Unidades enseñadas | Una variante por unidad con enseñanzas (`unit.senda_<key>`, por ejemplo `unit.senda_u3`), copia de su unidad con `actions` ampliadas y `supportId` sustituido | `Unit.actions`, `Unit.supportId` |
| 3. «De noche se ve peor» | Solo con `luz` `noche`: toda arma (del catálogo o del paso 1) con `reach.max >= luz.alcanceNoche.desde` suma `luz.alcanceNoche.delta` a `reach.max`, sin bajar de `reach.min`. Vale para los dos bandos. Los hechizos no cambian | `Weapon.reach.max` |

Los resultados se recortan a lo que admite el esquema del catálogo (`packages/content/src/schema.ts`): `strength` entero entre 0 y 10, `pmCost` entero entre 0 y 1000 (`Math.round`), `coef` entre 0 y 10, `add` entero entre −10 y 10 (`Math.round`), `reach.max` nunca menor que `reach.min`. Nada más del catálogo cambia: ni fórmulas de impacto o de daño, ni estados, ni reglas.

`BattleSetup.catalog` es ese catálogo y `BattleSetup.armies` usa el id de la variante; `RunUnit.unitId` no cambia y `RunUnit.ensenanzas` guarda el id de la enseñanza (el del catálogo o el `luz.…`). La batalla se crea con ese catálogo, igual que una partida en línea se crea con su instantánea ([[DEC-036]]): el pronóstico de combate, la IA y la zona de peligro leen de él y por tanto ven ya los números de esa luz. `runCatalog` es determinista: el mismo `run` y la misma `luz` dan un catálogo con el mismo `stableHash`, de modo que al retomar una batalla (§4.5) el catálogo reconstruido es el de su registro. En R1 y R2 `runCatalog` devuelve el catálogo base con cualquier luz.

**Validación del derivado.** `loadCatalog` de `packages/content` valida un catálogo **de autoría** (con `schemaVersion`, `presets` y referencias), y `ctx.catalog` es el catálogo ya resuelto. La prueba de concepto con la que empieza R3 debe demostrar una vía de validar el derivado sin tocar `packages/content/src` fuera de `senda.ts`: o bien construir un documento de autoría equivalente y pasarlo por `loadCatalog`, o bien validar cada entrada nueva con los esquemas que `packages/content` ya exporta. Además debe jugar una batalla con él.

Por eso el efecto `ensenanza`, las enseñanzas de luz, la regla de alcance nocturno y el encuentro «La ofrenda del túmulo» son de R3. R3 empieza con esa prueba de concepto; **si falla, el agente del carril N se detiene e informa, y decide Miki**. No hay alternativa diseñada. Las afinidades de luz no dependen de esto: van por `attrs` y llegan en R1.

### 4.5 Guardado y batalla retomable

| Clave de `localStorage` | Contenido | Ronda |
|---|---|---|
| `perfectday.senda.run.v1` | `serializeRun(run)` tras cada acción aceptada | R1 |
| `perfectday.senda.batalla.v1` | `{ paradaId, seed, eventos }` de la batalla en curso | R2 |
| `perfectday.senda.cronica.v1` | Mejores puntuaciones, epitafios y desbloqueos | R3 |

Las claves siguen la convención del cliente (`perfectday.reto.v1`, `perfectday.puzles.v1`, `perfectday.tutorial.v1`).

El reloj, la marca de la última acampada, el descanso usado, el día en curso, las aflicciones y la luz de la batalla pendiente forman parte de `RunState`: se guardan con él y no necesitan clave propia. Un mal encuentro a medio resolver se guarda como cualquier otra fase (`fase: "malEncuentro"` y su `pendiente`), de modo que recargar la página no repite el sorteo.

**Guardado de otra configuración.** Si el carril S recalibra `senda.json`, un guardado anterior ya no se puede rejugar con los mismos números. `parseRun` devuelve `CONFIG_DISTINTA`; el cliente avisa («Esta senda se guardó con otra versión de las reglas») y ofrece empezar otra. Lo mismo para `FORMATO` y `VERSION`.

**Batalla retomable (R2).** `LocalConnectionOptions` gana `resume?: readonly DomainEvent[]`. El ajuste de PV de `prepare` no es un evento (`UnitDeployed` crea las unidades con `damage: 0` y los daños son incrementos), así que `replay(resume)` solo no basta. Con `resume`, el constructor de `LocalConnection` hace esto en lugar de llamar a `initMatch`:

1. `i` = posición del evento `MatchStarted` en `resume`.
2. `base = replay(resume.slice(0, i + 1))`.
3. `preparado = prepare ? prepare(base) : base`.
4. `state = applyAll(preparado, resume.slice(i + 1))`.
5. `this.log = [...resume]` (el registro continúa desde ahí) y después `scheduleAi()`.

`resume` y `prepare` se pasan siempre juntos. Sin `resume`, `LocalConnection` se comporta exactamente como hoy. El cliente guarda `connection.eventLog()` tras cada actualización y, al cargar, solo retoma si `paradaId` y `seed` coinciden con los de `battleSetup(ctx, run)`; si no, descarta la clave y empieza la batalla de nuevo. Como la luz está en `pendiente`, la batalla retomada conserva su luz y sus atributos.

**Limitación de R1.** En R1 no hay batalla retomable: recargar la página durante una batalla la reinicia desde el principio. El criterio de HU-043 «al volver se retoma en el mismo punto» se cumple en R2; su caso de test es de R2.

**Fallo de almacenamiento.** Toda lectura y escritura va en `try/catch`. Si falla la escritura de la senda, el juego sigue y la cabecera avisa de que no se está guardando. Si falla la de la batalla (por ejemplo, cuota agotada), se borra esa clave para no retomar un registro incompleto, y se avisa de que recargar reiniciará la batalla.

### 4.6 Reglas de generación y de resolución

Todos los números salen de `effectiveConfig(ctx, run.ascension)`.

**Mapa de la senda.** Para la regla 5 del generador (ESP-008 §5.2: todo camino de un acto pasa por al menos 2 batallas además del jefe), una élite cuenta como batalla.

**Compañía inicial.** Cada `UnidadRef` de la compañía elegida da una unidad con `key` `u1`, `u2`… en orden. `"azar"` sortea entre los ids de unidad del catálogo ordenados, sin superar `compania.maxPorClase`. Atributos y nombre, con las subsemillas de §4.2. PV al máximo, sin aflicciones.

**Caminos y marchas.** Al generar el mapa, cada camino recibe su duración base, sorteada entre `reloj.marchas` con la subsemilla `("marcha", origen, destino)`. La entrada a un acto es también una marcha: cada parada de la etapa 1 lleva la suya en `entrada`. Un acto tiene por tanto 5 marchas.

**Marcha (`elegirParada`).**

1. `minutos` = duración efectiva (§3.3, regla 9).
2. Mal encuentro (R2): si `slotAt(run.reloj)` es `noche`, `malosEncuentrosActo < malosEncuentros.maxPorActo` y hay algún mal encuentro que admita `"marcha"`, se sortea con probabilidad `probMarchaNocturna`. Si sale: `malosEncuentrosActo + 1`, evento `malEncuentro`, fase `malEncuentro`; la marcha queda en curso y se completa (pasos 3 a 5) al elegir la opción, sumando antes los efectos `reloj` de esa opción.
3. El reloj avanza `minutos` (evento `relojAvanzado` con causa `marcha`) y `marchaSiguiente` vuelve a 1.
4. Cada reliquia `herirPorMarcha` quita esa fracción de sus PV máximos a toda la compañía, sin dejar a nadie por debajo de 1 PV.
5. Se entra en la parada (§3.4).

`arrivals()` aplica los pasos 1 y 3 sin cambiar el estado y añade el `riesgo` del paso 2 (0 si no se cumplen sus condiciones) y el recargo del plazo que habría al llegar. Si la lista de malos encuentros está vacía (R1), el riesgo es 0 y nunca sale ninguno.

**Descanso (`descansar` en el mapa y `campamento` en una parada de campamento).**

1. Se calcula la `OpcionDescanso`: `hasta` es `reloj + alto.minutos` en un alto; en una acampada, el primer minuto posterior a `reloj` cuyo minuto del día es `acampar.hastaAlba` o `acampar.hastaOcaso`. `comoAlto`, `pagado`, coste y cura, según §3.3, regla 9.
2. Se cobra el coste si `pagado`.
3. Mal encuentro (R2): solo en el mapa (al raso), si la acampada no cuenta como alto, ninguna reliquia tiene `sinRiesgoAlRaso`, `malosEncuentrosActo < maxPorActo` y hay algún mal encuentro que admita `"acampada"`; probabilidad `probAlRaso`. Si sale, fase `malEncuentro` y el descanso se completa (pasos 4 a 6) al elegir la opción; si esa opción lleva `descansoSinCura`, el paso 5 no cura.
4. El reloj pasa a `hasta` (evento `relojAvanzado` con causa `descanso`).
5. Si `pagado`, toda la compañía recupera la fracción de cura. En una parada de campamento, una acampada que no cuenta como alto quita además a cada unidad sus `campamento.quitaAflicciones` aflicciones más antiguas, esté pagada o no.
6. Si es una acampada que no cuenta como alto, `ultimaAcampada = hasta` (y evento `vigiliaTerminada` si había vigilia). Evento `descansoHecho`.

En una parada de campamento se elige **una sola cosa**: un descanso, `entrenar` (el reloj avanza `entrenar.minutos`, se cobra el precio de entrenar (§3.3, regla 9) —si no alcanzan las provisiones, `PROVISIONES_INSUFICIENTES`— y la unidad elegida gana `entrenar.galones`) o `seguir`. Después la fase vuelve a `mapa`, donde el descanso del tramo sigue disponible: descansar en la parada no gasta el descanso al raso del tramo siguiente.

**Presupuesto rival.** `n` es el número global de la parada: `(acto − 1) × (etapas + 1) + etapa`, de 1 a 15 en la senda completa. `base = presupuestoBase + presupuestoPorParada × (n − 1)`. Se multiplica por `multElite` en una élite, por `multElite × jefes.mult` en un jefe de acto y por `jefeFinal.mult` en el jefe del último acto. Pasado el plazo se multiplica además por `1 + deadlineSurcharge()` con el reloj de llegada a la parada. Se redondea al entero más cercano.

**Ejército rival.** Generador propio (no `randomArmy` de `packages/protocol`, que sortea rangos de 1 a 4 fijos): reutiliza `unitCost` y `validateArmy`.

| Parada | Cantera | Tope de rango | Perfil |
|---|---|---|---|
| Batalla | Todas las unidades del catálogo | `rangoMaxRival` del acto | `rivales.perfilBatalla` |
| Élite | `elites[].units` de la élite sorteada | `rangoMaxRival` | El de la élite |
| Jefe de acto | `units` de la élite que le tocó al acto | `rangoMaxRival + jefes.rangoExtra` | El de esa élite |
| Jefe final | Núcleo fijo `jefeFinal.units`; el presupuesto que sobre se rellena como una batalla | `rangoMaxRival` para el relleno | `jefeFinal.profileId` |

Nombre del rival (`RivalPendiente.name`): en una batalla, `rivales.nombreBatalla`; en una élite y en un jefe de acto, el `name` de su élite (`elites[].name`); en el jefe final, `jefeFinal.name`.

Para cada uno de los `candidatos` se añaden unidades sorteadas de la cantera (id y rango entre 1 y el tope) mientras `validateArmy` las acepte con las reglas `{ budget: presupuesto, minUnits: 1, maxUnits, maxPerClass, heroRankFrom: compania.rangoHeroe, maxHeroes: 1 }`, hasta `maxUnits` o 40 intentos fallidos. **Peso nocturno (R2)**: si la luz de la batalla es `noche`, al sortear el id cada unidad de la cantera cuya afinidad (`unitAffinity`) es `nocturna` pesa `luz.pesoNocturnoRival` y las demás 1; con otra luz, y siempre en R1, todas pesan 1. Un candidato vale si tiene al menos `minUnits`. Se elige el de mayor `armyCost` (el primero en caso de empate). Si ninguno vale, el rival son `minUnits` unidades, las más baratas de la cantera a rango 1. El núcleo del jefe final entra siempre entero aunque supere el presupuesto. Las posiciones de los dos bandos salen de `autoDeploy`, salvo las `casillas` del jugador.

**Mapa.** El de índice `subSeed(seed, "mapa-batalla", paradaId) % maps.length` entre `ctx.maps` ordenados por `id`; si su zona de despliegue no tiene sitio para alguno de los dos ejércitos, el siguiente.

**Modificador.** Si `run.modificadorSiguiente` no es null, es ese (y se limpia). Si no, en batallas y élites se sortea con probabilidad `generador.probModificador` entre los modificadores con `peso > 0`. Los jefes no llevan modificador sorteado. `refuerzo` añade al rival la unidad de menor `unitCost` a ese rango (en empate, el menor `unitId`), aunque supere el presupuesto.

**Resolución de la batalla (`resolveBattle`).** La batalla está ganada solo si `state.status === "ended"` y `state.winner === "A"`. Empate (`winner: null`), derrota y batalla atascada (estado sin terminar) son **derrota**: la senda pasa a `fin`. En una victoria, en este orden:

1. Día en curso (R2): suma 1 a `diaEnCurso.batallas`. La batalla cuenta para el día en que **empezó**.
2. El reloj avanza `battleMinutes(ctx, run, state.time)` minutos (evento `relojAvanzado` con causa `batalla`): `Math.max(1, Math.round(state.time × reloj.minutosPorUT × producto de los `factor` de los efectos `minutosPorUT` de las reliquias))`. `battleMinutes` es una función pura exportada; el cliente y el simulador la usan para mostrar o estimar el tiempo de una batalla y nunca multiplican por su cuenta. El premio de rapidez y `BatallaResuelta.ut` siguen en UT.
3. Cada unidad desplegada que sigue viva en la partida queda con `maxPv − damage` de la partida, recortado a `unitMaxPv`.
4. Cada unidad desplegada eliminada **cae** (y suma 1 a `diaEnCurso.caidas`, R2). Si empezó la batalla malherida (PV iniciales por debajo de `umbralMalherida × unitMaxPv`): con menos de `maxCicatrices` cicatrices recibe una; con `maxCicatrices`, muere y pasa a `muertas`. Si no muere, vuelve con `pvRetorno × unitMaxPv` (mínimo 1); `pvRetorno` es el de `caidas` o, si alguna reliquia lleva el efecto `pvRetorno`, el menor de los suyos.
5. Cicatriz: se sortea una de `caidas.cicatrices`; si su atributo ya vale 1 en esa unidad, se pasa a la siguiente de la lista (circular); si ninguna puede aplicarse, se anota la sorteada con `attr: null` y sin efecto. Cuenta igualmente para el máximo. Quitar una cicatriz (por un efecto o en el mercado) quita siempre la más antigua de la unidad y devuelve el punto si tenía efecto.
6. Galones: `porBatalla` a cada desplegada que siga en la compañía; `masValiosa` (o la reliquia `galonesMasValiosa`) más a la que indique `mostValuable(events, state, "A")`; `eliteOJefe` más a cada desplegada si era élite o jefe. Una unidad con una aflicción `sinGalones` no recibe ninguno.
7. Provisiones: las del tipo de parada, más `min(rapidezMax, floor(max(0, rapidezUtReferencia − ut) / rapidezPaso))` (solo cuentan los tramos enteros: con los valores de ESP-008 §8.1, 50 UT dan 1 y 52 UT dan 0), más la suma de los efectos `provisionesPorBatalla` (puede restar; las provisiones no bajan de 0).
8. Curas: reliquia `curaTrasBatalla` y, tras un jefe, `recompensaJefe.cura`. Tras un jefe se quitan además las `recompensaJefe.quitaMaldiciones` maldiciones más antiguas (evento `reliquiaPerdida` con causa `jefe`).
9. Aflicciones (R2): a cada aflicción de cada unidad de la compañía, desplegada o no, se le resta 1 de `restantes`; las que llegan a 0 se quitan (evento `afliccionPasada` con causa `tiempo`). Una aflicción recibida con duración 2 afecta por tanto a las dos batallas siguientes que gane la compañía.
10. Cierre de día (R2), por si el paso 2 cruzó un alba (§3.4).
11. Si era el jefe del último acto: se cierra también el día en curso con lo que lleve (sin dar provisiones), fase `fin`, resultado `victoria`. Si no: fase `botin`, y tras un jefe `malosEncuentrosActo` vuelve a 0. La oferta de botín es de `botin.opciones` entradas de `botin.tabla` sorteadas por peso y sin repetir. Tras una élite o un jefe es de `reliquias` reliquias de clase `reliquia` no conseguidas más `pactos` pactos no conseguidos (`recompensaElite` o `recompensaJefe`); cada reliquia o pacto que falte se sustituye por una entrada de `botin.tabla`, de modo que siempre hay al menos una opción que no es un pacto.

Una batalla ganada deja siempre al menos una unidad viva, así que la compañía nunca se queda vacía. En una derrota o un abandono el día en curso no se cierra y no puede ser perfecto.

**Aflicciones (R2).** Recibir una aflicción la añade al final de `RunUnit.aflicciones` con `restantes = duracion` (§3.1, regla 7, para cuando no cabe). Efectos: `atributo` entra en `unitAttrs` (y, con `luz`, solo en las batallas de esa luz); `pvInicial` actúa en `battleSetup`; `sinGalones` bloquea los galones de cualquier origen. La vigilia aplica el efecto de `reloj.vigilia.afliccion` a toda la compañía mientras dura (§3.3, regla 9). En R1 solo existe esta última vía.

**Reliquias, pactos y maldiciones (R2).** Las tres clases comparten lista (`run.reliquias`) y vocabulario de efectos. Una reliquia o un pacto no se consiguen dos veces; una maldición sí puede volver tras quitarla. El mercado solo vende la clase `reliquia`. Un pacto no se puede quitar. Una maldición se quita en el mercado (`quitarMaldicion`, eligiéndola con `objetivo`), al vencer a un jefe o con un efecto `maldicion` `quitar`.

**Puntuación.** `runScore` aplica la tabla de ESP-008 §10.1 con `config.puntuacion`, una línea por concepto con su `cantidad`:

| Concepto | Cantidad |
|---|---|
| `batalla`, `elite`, `jefe` | Batallas ganadas de cada tipo (eventos `batallaResuelta`) |
| `diaPerfecto` | `run.diasPerfectos` |
| `horaDeMargen` | Solo en una victoria: `min(horasDeMargenMax, floor((plazo − reloj) / 60))` si `reloj < plazo`; si no, 0 |
| `unidadViva` | Unidades de la compañía al terminar, con cualquier resultado |
| `cicatriz` | Cicatrices de las unidades de la compañía (puntos negativos) |
| `maldicion` | Maldiciones que siguen en `run.reliquias` (puntos negativos) |
| `muerte` | `run.muertas.length` (puntos negativos) |

**Senda perfecta**: resultado `victoria`, `reloj <= plazo` al vencer al jefe final, ninguna muerte, ninguna cicatriz en la compañía y `diasPerfectos === diasCerrados` con al menos un día cerrado.

**Texto para compartir (R3).** `shareText` devuelve tres líneas separadas por `\n`, sin salto final. Los miles se separan con un espacio normal y la hora va con dos dígitos (`19:40`).

| Línea | Contenido |
|---|---|
| 1 | `PerfectDay · La Senda · semilla <seed>`; en la senda del día, `PerfectDay · La Senda · senda del día <AAAA-MM-DD>` |
| 2 | Victoria: `<jefe final> vencida el día <d> a las <hh:mm> · <n> batallas · <m> muertes`. Derrota: `Derrota ante <rival> el día <d> a las <hh:mm> · <n> batallas · <m> muertes`. Abandono: `Senda abandonada el día <d> a las <hh:mm> · <n> batallas · <m> muertes`. `<n>` son las batallas ganadas |
| 3 | `<k> días perfectos · <p> puntos` (`1 día perfecto` en singular); en una senda perfecta empieza por `Senda perfecta · ` |

#### Reglas cerradas por el carril N en R1 (2026-11-19)

1. `pendiente.maximo` es `compania.despliegueMax`.
2. Una acción con `unidad` en una opción que no la pide se rechaza con `UNIDAD_DESCONOCIDA`; una acción con `type` desconocido, con `OPCION_DESCONOCIDA`.
3. `vigiliaIniciada` se emite con el reloj tras el avance que la provoca; una acampada real solo emite `vigiliaTerminada` si la compañía estaba en vigilia al empezarla.
4. Los galones son acumulados y no se reinician al ascender: el umbral `galones.umbrales[rango + 1]` se compara con el total.
5. Un jefe de acto no final sin élites disponibles usa la cantera de todo el catálogo con `perfilBatalla` y `nombreBatalla`.
6. `createRun` comprueba ya `COMPANIA_BLOQUEADA` y `ASCENSION_BLOQUEADA` (ascensión inexistente); que el desbloqueo llegue en `desbloqueos` se comprueba en R3.
7. `recompensaJefe.cura` se aplica también tras el jefe final, antes de cerrar la senda (no afecta a la puntuación).
8. Redondeos: el recargo del plazo a 6 decimales; los precios con `ceil(x − 1e-9)`.
9. Una opción de botín con un efecto que la ronda aún no implementa se marca no disponible con motivo `NO_DISPONIBLE`, para que `legalActions` y `applyAction` no diverjan. `desplegar` con `casillas` devuelve `NO_DISPONIBLE` antes que `SENDA_TERMINADA`.
10. `src/index.ts` reexporta también `parseSendaConfig`.

#### Reglas cerradas por los carriles C y S en R1 (2026-11-19)

1. (C) No se pide confirmación al sustituir una senda guardada terminada o que no se puede cargar; una senda terminada no muestra «Continuar».
2. (C) La cabecera de la senda sigue visible durante la batalla (`abandonar` es legal en esa fase); abandonar desmonta la batalla.
3. (C) La resolución de la batalla en el cliente es idempotente por fase y parada; la pantalla «Tras la batalla» se muestra también en una derrota, antes del fin.
4. (C) El tinte del tablero es un `filter` sobre `.columna-tablero canvas` y un marco `::after` sin eventos; no se toca `MatchScreen` ni `BoardView`.
5. (C) El aviso `senda-sin-guardado` sigue visible hasta que una escritura posterior funcione.
6. (S) `runSenda().run` es `null` solo cuando `createRun` rechaza la entrada. `parseSimArgs` devuelve `fecha: null` y la fecha del sistema la pone `apps/sim`.
7. (S) `cauto`: en empate de luz elige la primera parada empatada; si el descanso largo pasaría del plazo y no puede pagar el alto, no descansa; botín en el orden vendas, galón, reliquia y primera que no sea pacto; las horas en vigilia no cuentan el tiempo de una acampada.

#### Reglas cerradas por el carril N en R2 (2026-11-19)

1. Al pasar a tres actos, los números calibrados en R1 ([[DEC-062]]) volvieron a los de ESP-008; el carril S los recalibra sobre la senda completa.
2. El generador impone sus reglas sobre los pesos: etapa 1 toda de batallas; un campamento sorteado en la etapa 4 si no hay ninguno; si un camino tiene dos paradas seguidas sin combate, la primera pasa a batalla; si aun así falla la regla 5, todas las etapas salvo la última pasan a combate. Los caminos se sortean entre los conjuntos válidos de 1 o 2 paradas contiguas sin cruces.
3. El azar de `afliccion poner` excluye la aflicción de la vigilia; el de `maldicion poner` excluye las que ya se llevan, y una maldición concreta que ya se lleva no hace nada.
4. `cicatriz poner` sobre una unidad con `maxCicatrices` no hace nada: fuera de una batalla no hay muerte.
5. Mercado: «curar» solo para unidades por debajo de su máximo (si no, `OBJETIVO_INVALIDO`); `objetivo` es obligatorio al quitar aflicción o maldición y en los demás artículos da `OBJETIVO_INVALIDO`. Ids de artículos: `recluta.<i>`, `reliquia.<id>`, `curar`, `quitarAfliccion`, `quitarMaldicion`, `quitarCicatriz`. Salir del mercado vuelve al mapa sin comprobar ascensos.
6. Una unidad elegida sin nada que quitar se rechaza con `OBJETIVO_INVALIDO` solo si la opción es de solo quitar; en las demás, ese quitar se salta.
7. En los efectos de un mal encuentro, `lugar` es `"mal:" + <última parada visitada>`.
8. Las reliquias de conversión de ESP-008 §6.6 (Clepsidra, Reloj del coloso, Arena espesa) se añadieron a `senda.json` en la integración: 17 reliquias, 4 pactos y 7 maldiciones.

#### Reglas cerradas por los carriles C y S en R2 (2026-11-19)

1. (C) Las unidades y objetivos que se ofrecen al elegir (botín, campamento, mercado, encrucijadas) salen siempre de `legalActions()`.
2. (C) El registro de la batalla en curso se guarda tras cada actualización, nunca al crear la conexión, y se borra al resolver o al abandonar. Si el registro de `resume` no trae `MatchStarted`, la partida empieza de nuevo.
3. (C) El aviso del día perfecto sale de los eventos `diaCerrado` de cualquier acción. En pantallas estrechas el mapa SVG conserva un ancho mínimo y se desplaza dentro de su marco.
4. (S) `runSenda` admite `maxAcciones` (2 000 por defecto). `dueloDeLuz` devuelve `[]` fuera de la fase batalla; luz propia y contraria se calculan con la compañía del momento, y la entrada al duelo con la inicial.
5. (S) Las políticas, en opciones que piden unidad: galones a la que menos le falta para ascender, curar a la más herida y herir a la más sana. `cauto` en el campamento no comprueba el plazo.
6. (S) `rivales.presupuestoBase` no puede bajar de 20 (coste de las dos unidades más baratas).

#### Reglas cerradas por el carril N en R3 (2026-11-19)

1. Vía de validación del catálogo derivado ([[DEC-057]]): se reescribe como documento de autoría equivalente (todo en línea, sin presets), se carga con `loadCatalog` y se compara su `stableHash`; no se toca `packages/content/src`. `battleSetup` lanza si el derivado no valida. Export nuevo `validateRunCatalog(catalog)`.
2. Un efecto `ensenanza` va a la unidad elegida; dentro de un `azar` se sortea al aplicarlo (primero el tipo, después el id entre los del catálogo de ese tipo más los de luz, ordenados por id) y, sin hueco de acción, no hace nada. Una opción sin ninguna unidad con hueco queda no disponible con `ACCIONES_MAXIMAS`. Se permite enseñar una acción que la unidad ya tiene.
3. Ids del catálogo derivado: variante de unidad `unit.senda_<key>` con el nombre de su unidad base; enseñanzas de luz `weapon|spell|support.senda_<nombre>`; `version` igual a la del catálogo base.
4. `ArticuloMercado.ensenanza: { tipo, id } | null`.
5. La ascensión n exige un desbloqueo que otorgue el nivel n; el hito `victoria.ascension` se cumple con `run.ascension >= n`. Ids de desbloqueo: `errantes`, `vieja_guardia`, `noctambulos`, `ascension_1..5`, `estandarte_<compañía>`.
6. `shareText` devuelve `""` en una senda en curso y separa los miles solo en números (no en la semilla ni en la fecha).
7. Valores provisionales sin fuente en el diseño: La Vieja Guardia con soldado y lancero de rango 2; peso de la enseñanza en el botín 0,25; 2 ofertas de enseñanza por mercado.

#### Reglas cerradas por los carriles C y S en R3 (2026-11-19)

1. (C) Crónica `version: 1`: cada senda se anota una sola vez por su firma (semilla, compañía, ascensión, día, resultado, reloj y número de eventos); se conservan 10 mejores puntuaciones y 30 epitafios.
2. (C) La validez del día y la disponibilidad de compañías y ascensiones se preguntan a `createRun` por su código de error; el cliente no las calcula. En la senda del día se puede elegir compañía y ascensión (pendiente de Miki).
3. (S) Valor de luz de una enseñanza de luz: +1 o −1 según el signo de lo que mejora y empeora (fuerza o alcance por encima de 0, `pmFactor` por debajo de 1, `efectoFactor` o `modificadoresFactor` por encima de 1).
4. (S) En R3 el simulador juega las seis compañías y las ascensiones 0, 1, 3 y 5 (como mucho 200 sendas fuera de la 0); el duelo de luz solo con `cauto` en la ascensión 0, decidiendo la entrada por semilla.

### 4.7 Lo que no se toca

- `packages/rules-core`, `packages/protocol` y `apps/server`: ningún cambio. Si un agente cree necesitar uno, se detiene y lo consulta. La luz no añade ninguna regla al núcleo: entra por `attrs` y por el catálogo de la batalla.
- Modos existentes (práctica, hot-seat, reto diario, tutorial, puzles, en línea): no cambian de comportamiento; sus tests deben seguir en verde. `MatchScreen` y `EndScreen` solo ganan propiedades opcionales cuyo valor por defecto deja todo como está. El tinte del tablero según la luz se hace desde un contenedor propio de La Senda que envuelve a `MatchScreen`, con CSS de `ui/senda.css`.

## 5. Fase 0, rondas y carriles

### 5.1 Fase 0 — Preparación (sesión principal, antes de R1)

Sin esta fase los worktrees no contienen los encargos y los casos de test no validan. La hace la sesión principal, no un carril. El detalle de órdenes está en [BRIEF-ORQUESTACION](senda/BRIEF-ORQUESTACION.md) §1.

| # | Tarea | Hecho cuando |
|---|---|---|
| 0.1 | Miki aprueba ESP-008 y ESP-009; DEC-054 a DEC-061 pasan a `vigente` | Los ocho ficheros tienen `status: vigente` |
| 0.2 | Confirmar en git, en `perfectday/okf-iteracion0`: ESP-008, ESP-009, `okf/plan/senda/`, DEC-054..061, `decisions/INDEX.md`, `GLOSARIO.md`, `okf/INDEX.md` y `okf/plan/INDEX.md` | `git ls-files` los lista todos y `git status --short` no muestra ninguno |
| 0.3 | Alta de REQ-075 y HU-041..048 (texto en ESP-008 §13) en `tools/gen_requisitos.py` y `tools/gen_hu.py`, adaptando los generadores, y regenerar. Adaptar también `tools/gen_decisiones.py`, que hoy reescribe `decisions/INDEX.md` sin la introducción ni las secciones escritas a mano de DEC-041 a DEC-061 | Existen `okf/requisitos/REQ-075-*.md` y `okf/hu/HU-041-*.md` a `HU-048-*.md`; los ficheros que ya existían no cambian; ejecutar los tres generadores no cambia nada (`git status` limpio); `python3 tools/validate_okf.py` da 0 errores; confirmado en git |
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
| Los E2E del carril C no dependen del resultado de una batalla con una semilla ni de la hora a la que se llega jugando: para forzar victoria, derrota, una luz, la vigilia o un mal encuentro inyectan un guardado construido con `serializeRun` | C y S trabajan en paralelo sobre los mismos datos |
| `pnpm-lock.yaml` y las dependencias de `apps/client/package.json` y `apps/sim/package.json` las pone el carril N en R1; C y S no tocan ningún `package.json` ni el lockfile | El lockfile tiene un solo dueño |

### 5.3 Ronda 1 — Esqueleto jugable

Alcance de diseño: un acto (La Marca) lineal. Entra el reloj de la senda completo salvo el cierre de días; entra la afinidad de luz de los dos bandos; entran los descansos de pago al raso (sin riesgo, porque no hay malos encuentros), el plazo de un acto (el alba del día 2, reloj 1800: quien acampa hasta el alba llega justo al plazo, y quien sigue despierto hasta entonces entra en vigilia) y la vigilia. No entran paradas que no sean de combate, reliquias, aflicciones recibidas, malos encuentros ni días perfectos.

| Carril | Tareas | Hecho cuando |
|---|---|---|
| N | Paquete `packages/senda` con el contrato de §3 completo; dependencias y lockfile; esquema y `senda.json` de R1 (un acto, plazo en 1800); `subSeed`; senda lineal de un acto (4 batallas y jefe) con la duración de sus 5 marchas; funciones de reloj y luz (`slotAt`, `lightAt`, `clockParts`, `deadline`, `deadlineSurcharge`, `awakeMinutes`, `inVigil`, `arrivals`, `restOptions`); rivales por presupuesto con recargo del plazo; `battleSetup` con la afinidad de luz de los dos bandos, `applyInitialPv`, `playBattle`, `resolveBattle` (heridas, caídas, cicatrices, muerte, galones, reloj, provisiones); descansos al raso (`descansar`) con su coste, y vigilia; botín (galón, vendas, provisiones); ascensos con elección; `abandonar`; puntuación; serialización con `configHash` | TC-440..456 en verde (TC-457 queda de reserva), entre ellos uno que juega 200 sendas enteras con acciones legales al azar sin errores, otro de determinismo y otro con atributos extremos |
| C | Modo `senda` en `setup.ts` y `App.tsx`; inicio, elección de compañía, mapa lineal con la duración de cada marcha y la hora y la luz de llegada, pantalla de descansar, antes y después de la batalla (con el efecto de la luz en cada unidad propia y rival), botín, ascenso, fin; cabecera con día, hora, franja, plazo y vigilia sobre un arco de 24 horas; tinte del tablero según la luz; botón de abandonar; guardado y «Continuar»; avisos de guardado dañado, de otra versión o de otra configuración | TC-458..473 en verde con evidencias; batería E2E completa en verde |
| S | Jugadores automáticos `aleatorio` y `cauto`, que deciden también cuándo descansar; `runSenda()`; `apps/sim/src/senda.ts`; calibración de un acto contra los indicadores provisionales de §6 | TC-474..480 en verde (TC-481 queda de reserva); informe con 1 000 sendas por jugador automático y compañía, tabla final pegada en su informe y propuesta de números para R2 |

### 5.4 Ronda 2 — Senda completa

Alcance de diseño: los tres actos y el reloj de varios días (plazo en 4320), y todo lo que ocurre fuera de las batallas salvo las enseñanzas.

| Carril | Tareas | Hecho cuando |
|---|---|---|
| N | Generador de mapa ramificado con sus 5 reglas y la duración de cada camino; tres actos; cierre de días, día perfecto y senda perfecta; campamento (descansos a mitad de precio, seguros, que quitan aflicciones; entrenar), mercado (reclutas, reliquias, curar y quitar aflicción, maldición y cicatriz) y encrucijadas con **11 encuentros** (todos menos «La ofrenda del túmulo»); 6 aflicciones; 16 reliquias, 3 pactos y 6 maldiciones; 7 malos encuentros con sus probabilidades y su límite por acto; 4 élites; jefes de acto y recompensa de jefe; 5 modificadores; peso nocturno de los rivales; despliegue manual (`casillas`); límites de compañía | TC-482..505 en verde: las 5 reglas del generador en 1 000 semillas; un test por cada `kind` de `Efecto` salvo `ensenanza`, de `EfectoReliquia`, de `EfectoAfliccion` y de `EfectoModificador`; 60 sendas completas al azar |
| C | Mapa ramificado con marchas y llegadas; pantallas de campamento, mercado, encrucijada y mal encuentro; riesgo a la vista al marchar de noche y al acampar al raso; reliquias por clase en la cabecera; elección entre reliquias y pacto; ficha de unidad de la compañía con aflicciones; aviso de día perfecto; despliegue manual; batalla retomable (`resume`); pantalla previa de élite y de jefe | TC-506..528 en verde con evidencias (TC-529 queda de reserva), incluida la recarga a mitad de batalla |
| S | Jugador automático `codicioso`; las políticas deciden descansos, marchas nocturnas, malos encuentros y pactos; duelo de luz; informe con todos los indicadores de [[ESP-008]] §14; ajuste de números en `senda.json` | TC-530..538 en verde (TC-539 queda de reserva); indicadores dentro de objetivo o desviaciones explicadas |

### 5.5 Ronda 3 — Construcción y rejugabilidad

| Carril | Tareas | Hecho cuando |
|---|---|---|
| N | Prueba de concepto de `runCatalog` (si falla, se detiene e informa); efecto `ensenanza` en botín, mercado y encuentros; las 6 enseñanzas de luz y «de noche se ve peor» en el catálogo derivado de cada batalla; duodécimo encuentro «La ofrenda del túmulo»; desbloqueos, `runUnlocks` y las compañías «Los Errantes», «La Vieja Guardia» y «Los Noctámbulos»; 5 ascensiones; senda del día; `shareText` | TC-540..551 en verde (TC-552 y TC-553 quedan de reserva): catálogo derivado válido, una unidad enseñada usa su nueva acción en batalla y una enseñanza de luz lleva en cada batalla los números de su luz |
| C | Enseñanzas en botín y mercado, con los números de las de luz según la luz; aviso de alcance nocturno; crónica; ascensiones; senda del día; compartir; aviso de tutorial pendiente; guía «Probarlo tú (La Senda)» | TC-554..569 en verde con evidencias (TC-570 y TC-571 quedan de reserva); guía escrita en `tests/README.md` |
| S | Las políticas usan enseñanzas; calibración final con las **seis compañías** (las tres iniciales y las tres desbloqueables) y las ascensiones 0, 1, 3 y 5 | TC-572..577 en verde (TC-578 y TC-579 quedan de reserva); informe final y números definitivos |

Lo que una ronda no implementa sigue devolviendo `NO_DISPONIBLE` o su valor neutro (§3): en R1, `campamento`, `comprar`, `salirDelMercado`, `elegirOpcion` y `desplegar` con `casillas`; en R1 y R2, el efecto `ensenanza`, y `runCatalog` devuelve el catálogo base.

## 6. Simulador y balance

- **Jugadores automáticos** (`packages/senda/src/bots/`): una política es `(ctx, run, legales) => RunAction`. Deciden también el reloj: cuándo descansar, si marchar de noche y a qué hora llegar a una batalla, con `arrivals()` y `restOptions()`.
  - `aleatorio` elige al azar entre las acciones legales con su propia subsemilla (descansos incluidos).
  - `cauto` descansa si la compañía está por debajo del 50 % de PV o si está en vigilia, no marcha de noche si puede acampar (salvo que acampar le hiciera pasar el plazo: entonces hace un alto), evita élites con unidades malheridas, prefiere la parada a la que llega con mejor luz para su compañía y despliega primero a las más sanas.
  - `codicioso` (R2) busca élites y reliquias, acepta todos los pactos, marcha de noche y solo acampa cuando entra en vigilia.
  - El detalle por fase está en [BRIEF-S](senda/BRIEF-S-simulador.md) §4. El jugador automático «cauto» no tiene nada que ver con el perfil de IA `prudente` de `packages/ai` (La Guardiana), que no cambia de nombre.
- **`abandonar` no se elige nunca.** Es legal en toda fase salvo `fin`, así que los tests de sendas al azar y todas las políticas la excluyen de las acciones entre las que eligen. En una fase o tipo de acción que no conoce, una política elige la primera acción legal que no sea `abandonar`.
- **Batallas**: `playBattle()` de `packages/senda` (§4.3). `simulate()` de `packages/ai` no se usa.
- **Duelo de luz (R2)**: para medir la ventaja de luchar en la luz propia, el simulador toma batallas de sendas ya jugadas y las repite dos veces con la misma compañía, el mismo rival y la misma semilla, cambiando solo `pendiente.luz` (§3.3, regla 10): una vez con la luz propia de la compañía y otra con la contraria. No pasa por `applyAction`. `runSenda` acepta un `onBatalla(run)` opcional que recibe el `RunState` en fase `batalla` justo antes de jugarla; el simulador lo usa para lanzar ahí el duelo. Solo se hace con las compañías cuya luz propia y contraria difieren en 4 puntos o más de valor de luz (con los datos de ESP-008, La Guardia y El Círculo).
- **Uso**: `pnpm --filter @perfectday/sim senda [sendas] [semillaInicial] [politica] [ronda] [fecha]`. `ronda` es `1`, `2` o `3`. Valores por defecto: `1000`, `1`, `todas`, `1`, y la fecha del sistema (`apps/sim` es una herramienta y puede leer el reloj del sistema, como `calibrate.ts`; `packages/senda` no).
- **Salida**: `tests/results/senda-balance/<fecha>-r<ronda>.json` y `.md` (por ejemplo `2026-11-20-r1.md`). Esa carpeta no va a git y desaparece con el worktree, así que el carril S **pega la tabla final en el apartado «Anexos del carril» de su informe**.
- **Coste de cálculo**: una batalla tarda entre 6 y 17 ms. Una senda de un acto son unas 5 batallas; una completa, unas 10. El carril S itera con 200 sendas por política y compañía, y confirma con 1 000 solo la línea base y la configuración final.
- **Ajustes**: el carril S solo cambia valores numéricos de `senda.json`, nunca reglas ni estructura. Cada ajuste se anota con el antes, el después y el indicador que corrige.
- **Aviso**: los jugadores automáticos juegan las batallas peor que una persona con el pronóstico de combate. Los objetivos ya lo descuentan; la duración real y la sensación las valida Miki jugando.

Métricas que el informe saca de `run.cronica` (definición exacta en BRIEF-S §5):

| Métrica | De dónde sale |
|---|---|
| Días que dura una senda | `(reloj final − reloj.inicio) / 1440` |
| Batallas por luz | `luz` de cada evento `batallaResuelta` |
| Sendas ganadas antes del plazo | `reloj final <= deadline()` |
| Días perfectos por senda | `run.diasPerfectos` |
| Gasto en descansos | Suma de `coste` de los eventos `descansoHecho`, frente a los ingresos de `provisionesCambiadas` con cantidad positiva |
| Malos encuentros por senda | Eventos `malEncuentro` |
| Ventaja de luz | Duelo de luz |

Indicadores:

| Ronda | Alcance | Indicadores y objetivo |
|---|---|---|
| R1 | Un acto. **Provisionales**: sirven para detectar números rotos, no para dar el balance por bueno; sin campamentos ni élites, `cauto` y `aleatorio` se distinguen poco | Sendas ganadas por `cauto`: 50–70 % · por `aleatorio`: menos del 25 % · sendas ganadas que terminan antes del plazo: 40–70 % · batallas que empiezan de noche o en el crepúsculo: 10–45 % · batallas atascadas: menos del 1 % |
| R2 y R3 | Senda completa | Los de [[ESP-008]] §14, más batallas atascadas por debajo del 1 % |

## 7. Pruebas y evidencias

| Nivel | Dónde | Qué cubre | Carril |
|---|---|---|---|
| Unitario | `packages/content/src/senda.test.ts`, `packages/senda/test/*.test.ts` | Esquema, determinismo, reloj y luz, reglas del generador, cada transición, cada efecto, serialización | N |
| Unitario | `packages/senda/test/bots*.test.ts` | Políticas, `runSenda`, duelo de luz, forma del informe | S |
| Integración | `packages/senda/test/` | Sendas completas con `playBattle` | N |
| Integración | `apps/client/test/senda.test.ts` | Sesión, guardado, adaptador a `LocalConnection`, `resume`, equivalencia de la unidad más valiosa | C |
| E2E | `tests/e2e/ola3-senda-*.spec.ts` | Flujos de HU-041 a HU-048 en el navegador, con capturas | C |

Casos nuevos que trae el reloj de varios días, repartidos en los encargos de cada carril:

| Tema | HU | N | C | S |
|---|---|---|---|---|
| Reloj, marchas, franjas y plazo | HU-045 | TC-448, 449 (R1); TC-484 (R2) | TC-465 (R1); TC-510 (R2) | TC-476 (R1); TC-537 (R2) |
| Descansos de pago y vigilia | HU-045 | TC-450, 451 (R1); TC-484, 485 (R2) | TC-466, 467 (R1); TC-508, 509 (R2) | TC-479 (R1) |
| Luz y afinidades | HU-047 | TC-452, 453 (R1); TC-503 (R2); TC-543, 544 (R3) | TC-468, 469 (R1); TC-527 (R2); TC-556, 557 (R3) | TC-536 (R2) |
| Aflicciones, maldiciones y malos encuentros | HU-048 | TC-450, 451 (R1, por la vigilia y su Agotamiento); TC-492 a 497 (R2) | TC-517 a 521 (R2) | TC-532 (R2) |
| Pactos y reliquias por clase | HU-044 | TC-490, 491 (R2) | TC-515, 516 (R2) | TC-531 (R2) |
| Día perfecto y senda perfecta | HU-046 | TC-504 (R2) | TC-528 (R2) | TC-537 (R2) |

Convención de casos y evidencias (es la que ya usa el proyecto, [[DEC-023]]):

1. **Un TC por `describe` de Vitest o por `test` de Playwright.** Cada caso tiene su definición en `tests/cases/TC-NNN-<slug>.md` (formato de `tests/cases/TC-430-*.md`), con `traces_to` hacia su HU e `implemented_by` hacia el fichero de test.
2. **El título empieza por `TC-NNN`.** En Vitest, el título de **cada `it`** del `describe` empieza por el mismo `TC-NNN` (`tests/run_tests.py` lee el título del `it`, no el del `describe`). En Playwright lo exige `tests/e2e/evidence.ts`, que lanza un error si no.
3. **Caminos de error**: el título lleva `[alternativo]` detrás del número (`TC-459 [alternativo] una semilla no válida…`) y la definición, el tag `error-path`.
4. **Evidencias de Vitest**: `evidence(tc, nombre, contenido)`. El carril N crea `packages/senda/test/support.ts` copiando `packages/ai/test/support.ts` (carga de catálogo, de mapas y `evidence`) y le añade la carga de `senda.json`; el carril S lo reutiliza. El carril C usa el de `apps/client/test/support.ts`.
5. **Evidencias de Playwright**: se importa `test` y `expect` de `./evidence` y se llama a `await evidencia(page, "paso")` en cada punto clave (al menos inicio, punto clave y fin).
6. Las evidencias van a `tests/evidence/<fecha>/<TC>/`. La fecha es la del reloj del sistema en UTC. Un caso sin evidencia no cuenta como probado.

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
| El catálogo derivado no pasa la validación o cambia el hash de forma inesperada | Media | Se deja para R3 con prueba de concepto al empezar (§4.4); si falla, el carril N se detiene y decide Miki. El id derivado solo vive en `BattleSetup`, no en el guardado. Las afinidades de luz no dependen de él |
| El reloj de la senda y la luz resultan irrelevantes o agobiantes | Media | Todo son números en datos; en R1 el plazo es el alba del día 2 (reloj 1800), para que el ocaso, la noche, acampar hasta el alba y la vigilia se puedan dar jugando un solo acto; indicadores «ganadas antes del plazo» y «batallas que no empiezan de día»; prueba de Miki en R1 |
| La afinidad de luz desequilibra a una compañía (la diurna de día, la nocturna de noche) | Media | Duelo de luz en R2 con objetivo de 8 a 15 puntos; diferencia máxima de 10 puntos entre compañías; los ajustes son datos |
| Las penalizaciones se acumulan y hunden la senda por mala suerte | Media | Límites en datos (2 aflicciones por unidad, 2 maldiciones, 2 malos encuentros por acto), opción `seguir` garantizada y el indicador «malos encuentros por senda» |
| R2 concentra mucho alcance nuevo (varios días, tres clases de reliquia, aflicciones, malos encuentros) | Media | Una tarea y un commit por pieza, tests por `kind` de efecto con configuraciones de prueba, e informe parcial si no se termina (BRIEF-COMUN §6). Si el carril N de R2 entrega parcial, la sesión principal lo relanza con lo pendiente antes de abrir C y S |
| Los jugadores automáticos no representan a una persona, y menos al decidir el reloj | Alta | Se usan para comparar opciones entre sí; los indicadores de R1 son provisionales; cada ronda termina con Miki jugando |
| Conflictos entre carriles | Baja | Ficheros con dueño único, lockfile solo de N, tests de N sin números de balance, E2E de C con guardados inyectados (§5.2) |
| Un guardado queda obsoleto al recalibrar | Media | `configHash` en `RunState` y código `CONFIG_DISTINTA` (§4.5) |
| Atributos fuera del rango habitual (0 o más de 6) | Media | Suelo 1 en el contrato (§3.3) y test con atributos extremos en R1; la luz no toca VIT |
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
