---
id: BRIEF-S
type: doc
title: "La Senda: encargo del carril S (simulador y balance)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, carril-s]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-COMUN, BRIEF-N, DEC-038, DEC-054]
---

# BRIEF-S — Carril S: simulador y balance

Antes de este encargo lee `BRIEF-COMUN`. La sesión principal te dirá qué ronda te toca: haz **solo** esa ronda. Cuando empiezas, el carril N de esa ronda ya está fusionado en tu rama.

## 1. Tu objetivo

Medir La Senda antes de que la juegue una persona y ajustar sus números con datos. Construyes jugadores automáticos que recorren sendas enteras, un simulador que lanza miles, y un informe que dice si los indicadores se cumplen. **Solo cambias valores numéricos de `senda.json`, nunca reglas ni estructura.** Si un indicador no se arregla con números, lo explicas y propones el cambio de regla para que lo decida Miki.

## 2. Ficheros de tu carril

| Puedes crear o modificar | Para qué |
|---|---|
| `packages/senda/src/bots/**` | Jugadores automáticos, `runSenda()` y la construcción del informe (función pura). `bots/index.ts` ya existe vacío y `packages/senda/src/index.ts` ya lo reexporta: no toques `index.ts` |
| `packages/senda/test/bots*.test.ts` (nuevos) | Tus tests. Reutiliza `packages/senda/test/support.ts` sin modificarlo |
| `apps/sim/src/senda.ts` (nuevo) | Simulador: lee argumentos, lanza las sendas y escribe el informe. El script `senda` y la dependencia ya están en `apps/sim/package.json` |
| `packages/content/data/senda.json` | **Solo valores numéricos** (números ya existentes, incluidos pesos y rangos), en commits propios titulados «calibración». No añades, quitas ni renombras claves, ids ni elementos de listas |
| `tests/cases/TC-NNN-*.md` de tu rango | Casos. Trazan a `REQ-075` y `ESP-009` |

No toques ningún `package.json`, `pnpm-lock.yaml`, ni los tests del carril N (`packages/senda/test/*.test.ts` que no empiecen por `bots`, `packages/content/src/senda.test.ts`). Si un test del carril N falla por un cambio tuyo de números, **no lo edites**: ese test no debería fijar números. Mantén tu commit de calibración, y anota en «Peticiones a otros carriles» el test, el campo y los valores anterior y nuevo.

## 3. Código que debes leer antes

| Fichero | Qué te llevas |
|---|---|
| `packages/senda/src/index.ts` y sus tests | El contrato real: `legalActions`, `applyAction`, `battleSetup`, `playBattle`, `resolveBattle`, `unitMaxPv`, `subSeed`. Compáralo con ESP-009 §3; si difieren, dilo en tu informe |
| `packages/senda/test/support.ts` | Carga de catálogo, mapas y `senda.json`, y `evidence()` |
| `apps/sim/src/calibrate.ts` y `main.ts` | Cómo lee argumentos un script del simulador, cómo carga los datos y cómo escribe en `tests/results/` (DEC-038) |
| `packages/ai/src/simulate.ts` | Solo como referencia: **no la uses**. No admite un estado preparado y no puede aplicar los PV iniciales |

## 4. Diseño que debes seguir

```ts
export type Politica = (ctx: SendaCtx, run: RunState, legales: readonly RunAction[]) => RunAction;
export const POLITICAS: Readonly<Record<string, Politica>>;   // "aleatorio", "cauto" y, desde R2, "codicioso"
export function runSenda(ctx: SendaCtx, input: {
  seed: number; companyId: string; politica: Politica;
  ascension?: number; desbloqueos?: readonly string[]; maxEvents?: number;
}): {
  readonly run: RunState;            // estado final
  readonly batallas: readonly { paradaId: string; ganada: boolean; atascada: boolean; ut: number; caidas: number }[];
  readonly acciones: readonly RunAction[];
  readonly error: string | null;     // código si la política devolvió una acción ilegal o se superó el límite de acciones
};
```

- **Batallas**: en fase `batalla`, `runSenda` llama a `battleSetup`, a `playBattle(ctx, setup, { maxEvents })` y a `resolveBattle` con su resultado. **No escribas otro bucle de batalla.**
- **Batalla atascada**: `resolveBattle` la trata como derrota; `runSenda` la marca con `atascada: true` y el informe la cuenta aparte.
- **Sin bucles infinitos**: `runSenda` corta a las 2 000 acciones con `error: "LIMITE_DE_ACCIONES"`. Si una política devuelve una acción que `applyAction` rechaza, corta con el código recibido. Ninguno de los dos casos lanza.
- **Determinismo**: toda política es determinista. Si necesita azar usa `subSeed(run.seed, "bot", nombre, run.cronica.length)`.
- **Las políticas eligen entre `legales`** (ESP-009 §3.3 regla 3): para `desplegar` solo usan los representantes canónicos, sin `casillas`.

«PV de la compañía» es la suma de `pv` entre la suma de `unitMaxPv` de sus unidades. Una unidad está malherida por debajo de `config.caidas.umbralMalherida` de sus PV máximos.

| Fase | `aleatorio` | `cauto` | `codicioso` (R2) |
|---|---|---|---|
| Mapa | Al azar | Campamento si los PV de la compañía están por debajo del 50 %; nunca élite si hay alguna unidad malherida; en lo demás, la primera elegible | Élite si la hay; si no, mercado; si no, la primera |
| Despliegue | Al azar | Todas las unidades no malheridas, hasta el máximo, las más sanas primero; si son menos de 2, completa hasta 3 con las malheridas más sanas | Las de más galones, hasta el máximo |
| Botín | Al azar | Vendas con los PV de la compañía por debajo del 60 %; si no, galón para la unidad a la que le falten menos galones para ascender; si no, la primera. Entre reliquias, la primera | Reliquia o enseñanza si la hay; si no, galón |
| Ascenso | Al azar | El primer atributo ofrecido | El primer atributo ofrecido |
| Campamento | Al azar | Descansar por debajo del 50 %; si no, seguir de largo | Entrenar a la unidad con más galones; nunca descansa |
| Mercado | Al azar, con salida obligada tras 3 compras | Curar a las malheridas que pueda pagar, quitar una cicatriz si puede, y salir | Compra lo más caro que pueda pagar hasta que no pueda más, y sale |
| Encrucijada | Al azar | La primera opción disponible sin coste y sin efectos `herir` ni `cicatriz` de tipo `poner`; si no hay, la primera disponible | La primera opción disponible que dé reliquia, recluta o galones; si no hay, la primera disponible |

El jugador automático se llama `cauto`. No lo confundas con el perfil de IA `prudente` de `packages/ai` (La Guardiana), que es el rival de una batalla y no cambia.

## 5. El simulador y el informe de balance

```bash
pnpm --filter @perfectday/sim senda [sendas] [semillaInicial] [politica] [ronda] [fecha]
```

| Argumento | Por defecto | Valores |
|---|---|---|
| `sendas` | `1000` | Sendas por cada política y compañía inicial |
| `semillaInicial` | `1` | Se usan las semillas `semillaInicial` a `semillaInicial + sendas − 1` |
| `politica` | `todas` | `aleatorio`, `cauto`, `codicioso` o `todas` |
| `ronda` | `1` | `1`, `2` o `3`; solo da nombre al fichero |
| `fecha` | La del sistema, `AAAA-MM-DD` | `apps/sim` puede leer el reloj; `packages/senda` no |

Un argumento no válido termina con código de salida 1 y un mensaje que dice cuál. La orden escribe `tests/results/senda-balance/<fecha>-r<ronda>.json` y `.md` (por ejemplo `2026-11-20-r1.md`) y muestra por consola la tabla final. Esa carpeta no va a git y desaparece con tu worktree: **pega la tabla final (apartado 8) y la lista de ajustes en «Anexos del carril» de tu informe.**

El informe `.md` contiene, por política y por compañía inicial:

1. Sendas ganadas (%).
2. Parada en la que se pierde: histograma y mediana.
3. Luz al terminar las sendas ganadas, y % que llegan antes de la noche.
4. Caídas, cicatrices y muertes por senda.
5. UT por batalla: p10, mediana y p90, por acto.
6. Frecuencia con la que se elige cada opción de botín, cada artículo del mercado y cada opción de cada encuentro (desde R2).
7. Batallas atascadas (número y %) y sendas cortadas con `error`.
8. Tabla final: cada indicador de la ronda, su objetivo, el valor medido y «cumple» o «no cumple».

Indicadores:

| Ronda | Indicador | Objetivo |
|---|---|---|
| R1 (un acto, **provisionales**) | Sendas ganadas por `cauto` | 50–70 % |
| R1 | Sendas ganadas por `aleatorio` | Menos del 25 % |
| R1 | Sendas ganadas que terminan antes de la noche | 40–60 % |
| R1 | Batallas atascadas | Menos del 1 % |
| R2 y R3 (senda completa) | Los de ESP-008 §14, salvo la duración jugada por una persona, que mide Miki | Los de esa tabla |
| R2 y R3 | Batallas atascadas | Menos del 1 % |

Los indicadores de R1 son provisionales: sin campamentos ni élites, `cauto` y `aleatorio` se distinguen poco. Sirven para detectar números rotos (una senda imposible o regalada, una noche que nunca llega), no para dar el balance por bueno. No subas ni bajes presupuestos para alcanzar en un acto los objetivos de la senda completa.

## 6. Cómo calibrar

Coste: una batalla tarda entre 6 y 17 ms; una senda de un acto son unas 5 batallas y una completa unas 10.

1. Lanza la **línea base con 1 000 sendas** por política y compañía y guarda el informe.
2. **Itera con 200 sendas** y las mismas semillas. Cambia un grupo de números cada vez (por ejemplo, solo el presupuesto rival) y vuelve a medir.
3. Para cada ajuste que te quedes, anota: campo, valor anterior, valor nuevo e indicador que corrige.
4. Para cuando todos los indicadores cumplen o cuando lleves 8 iteraciones. En el segundo caso entrega la mejor configuración encontrada y explica qué no cumple y por qué.
5. **Confirma la configuración final con 1 000 sendas.** Esa es la tabla que pegas en tu informe.
6. No ajustes para que gane un jugador automático concreto a costa de romper otro indicador: los jugadores automáticos juegan las batallas peor que una persona y los objetivos ya lo descuentan.
7. Tras cada commit de calibración ejecuta `pnpm test`. Si falla un test del carril N, aplica §2.

## 7. Tareas por ronda

### Ronda 1 (casos TC-464..TC-469)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | `aleatorio`, `cauto`, `POLITICAS` y `runSenda()` | Dos ejecuciones con la misma entrada dan el mismo `stableHash` del resultado; 50 sendas por política terminan en `victoria` o `derrota` con `error: null` | TC-464 |
| 2 | Cortes de `runSenda` | TC-465 [alternativo]: con `maxEvents: 50` las batallas quedan `atascada: true` y la senda termina en derrota; una política que devuelve una acción ilegal corta con su código; ninguna lanza | TC-465 |
| 3 | Comportamiento de `cauto` | Con estados construidos a medida: elige vendas por debajo del 60 % y galón por encima; no despliega a una malherida si hay 2 sanas | TC-468 |
| 4 | Construcción del informe (función pura en `bots/`) y `apps/sim/src/senda.ts` | TC-466: con resultados de prueba, el informe tiene los apartados 1 a 5, 7 y 8, y la tabla final marca «cumple» y «no cumple» según los objetivos de R1. TC-467 [alternativo]: la validación de argumentos es una función pura `parseSimArgs(argv)` en `bots/`, probada en `packages/senda/test/bots-*.test.ts` (`apps/sim` no tiene tests): una política desconocida o `sendas` menor que 1 devuelven un error con su mensaje, y `apps/sim/src/senda.ts` solo lo traduce a `process.exit(1)` | TC-466, TC-467 |
| 5 | Línea base con 1 000 sendas por política y compañía | Existen `tests/results/senda-balance/<fecha>-r1.json` y `.md` | — |
| 6 | Calibración de un acto contra los indicadores de R1: presupuesto rival, caídas, economía y luz | Tabla final con 1 000 sendas pegada en tu informe; cada ajuste, en un commit «calibración» | TC-469 |
| 7 | Propuesta razonada de números para la senda de tres actos, marcada como provisional | En «Propuestas» de tu informe, con el dato que la apoya | — |

TC-469 es un test que carga el `senda.json` real, juega 30 sendas de `cauto` por compañía y comprueba que ninguna tiene `error` y que hay menos de un 1 % de batallas atascadas; lleva `timeout` de 120 segundos. No comprueba porcentajes de victoria.

### Ronda 2 (casos TC-502..TC-509)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | `cauto` y `aleatorio` saben recorrer el mapa ramificado, el campamento, el mercado y las encrucijadas (tabla de §4) | 20 sendas completas por política terminan con `error: null`; `timeout` de 180 segundos | TC-502 |
| 2 | Política `codicioso` | Con estados a medida: elige élite si la hay, nunca descansa, compra lo más caro que puede pagar | TC-503 |
| 3 | Comportamiento de `cauto` en la senda completa | Con estados a medida: descansa por debajo del 50 % y evita la élite con una unidad malherida | TC-504 |
| 4 | Cortes | TC-505 [alternativo]: una política que nunca sale del mercado corta con `LIMITE_DE_ACCIONES` | TC-505 |
| 5 | Informe completo con los 8 apartados e indicadores de ESP-008 §14 | TC-506: el apartado 6 cuenta las elecciones a partir de `run.cronica`; la tabla final lleva todos los indicadores de §5. TC-507 [alternativo]: con cero sendas ganadas, el informe no divide por cero y marca «no cumple» | TC-506, TC-507 |
| 6 | Calibración de la senda completa (línea base y confirmación con 1 000; iteraciones con 200) | Indicadores dentro de objetivo, o desviaciones explicadas; tabla final en tu informe | TC-508 |
| 7 | Lista de opciones dominadas (elegidas menos del 8 %) o dominantes (más del 45 %) por `codicioso`, con una propuesta para cada una | En «Propuestas» de tu informe | — |

TC-508 es el equivalente de TC-469 con la senda completa (20 sendas de `cauto` por compañía, `timeout` de 240 segundos). TC-509 queda de reserva.

### Ronda 3 (casos TC-534..TC-539)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Las políticas usan enseñanzas: `codicioso` las compra y las elige en el botín; `cauto` solo las acepta del botín. Destinataria: la unidad con más galones que pueda aprenderla | Con estados a medida | TC-534 |
| 2 | `runSenda` con `ascension` y `desbloqueos` | 10 sendas con ascensión 5 y «Los Errantes» terminan con `error: null`; sin el desbloqueo, `runSenda` devuelve el `error` de `createRun` | TC-535, TC-536 [alternativo] |
| 3 | El informe desglosa por ascensión | TC-537 | TC-537 |
| 4 | Calibración final con las **cinco compañías** (las tres iniciales, «Los Errantes» y «La Vieja Guardia») y las ascensiones 0, 1, 3 y 5 | Informe final con 1 000 sendas en ascensión 0 y 200 en las demás; números definitivos confirmados | TC-538 |

TC-538 es el test de humo con el `senda.json` definitivo (como TC-508, con las cinco compañías). TC-539 queda de reserva.

## 8. Hecho cuando

El simulador se ejecuta con la orden indicada, el informe existe y su tabla final está pegada en «Anexos del carril», los cambios de `senda.json` están en commits de calibración que solo tocan números, y la verificación de BRIEF-COMUN §7 pasa (o el único fallo es un test del carril N que fija un número, anotado como petición).
