---
id: BRIEF-S
type: doc
title: "La Senda: encargo del carril S (simulador y balance)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, carril-s]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-COMUN, BRIEF-N, DEC-038, DEC-054, DEC-055, DEC-059, DEC-060, DEC-061]
---

# BRIEF-S — Carril S: simulador y balance

Antes de este encargo lee `BRIEF-COMUN`. La sesión principal te dirá qué ronda te toca: haz **solo** esa ronda. Cuando empiezas, el carril N de esa ronda ya está fusionado en tu rama.

## 1. Tu objetivo

Medir La Senda antes de que la juegue una persona y ajustar sus números con datos. Construyes jugadores automáticos que recorren sendas enteras —y que deciden también el reloj de la senda: cuándo descansar, si marchar de noche y con qué luz llegar a cada batalla—, un simulador que lanza miles, y un informe que dice si los indicadores se cumplen. **Solo cambias valores numéricos de `senda.json`, nunca reglas ni estructura.** Si un indicador no se arregla con números, lo explicas y propones el cambio de regla para que lo decida Miki.

## 2. Ficheros de tu carril

| Puedes crear o modificar | Para qué |
|---|---|
| `packages/senda/src/bots/**` | Jugadores automáticos, `runSenda()`, el duelo de luz y la construcción del informe (función pura). `bots/index.ts` ya existe vacío y `packages/senda/src/index.ts` ya lo reexporta: no toques `index.ts` |
| `packages/senda/test/bots*.test.ts` (nuevos) | Tus tests. Reutiliza `packages/senda/test/support.ts` sin modificarlo |
| `apps/sim/src/senda.ts` (nuevo) | Simulador: lee argumentos, lanza las sendas y escribe el informe. El script `senda` y la dependencia ya están en `apps/sim/package.json` |
| `packages/content/data/senda.json` | **Solo valores numéricos** (números ya existentes, incluidos pesos, rangos, duraciones de marcha, horas de las franjas, el plazo, probabilidades y deltas de afinidad), en commits propios titulados «calibración». No añades, quitas ni renombras claves, ids ni elementos de listas, y no cambias a qué atributo afecta una afinidad ni qué `baseId` tiene una enseñanza de luz |
| `tests/cases/TC-NNN-*.md` de tu rango | Casos. Trazan a `REQ-075` y `ESP-009` |

No toques ningún `package.json`, `pnpm-lock.yaml`, ni los tests del carril N (`packages/senda/test/*.test.ts` que no empiecen por `bots`, `packages/content/src/senda.test.ts`). Si un test del carril N falla por un cambio tuyo de números, **no lo edites**: ese test no debería fijar números. Mantén tu commit de calibración, y anota en «Peticiones a otros carriles» el test, el campo y los valores anterior y nuevo.

## 3. Código que debes leer antes

| Fichero | Qué te llevas |
|---|---|
| `packages/senda/src/index.ts` y sus tests | El contrato real: `legalActions`, `applyAction`, `arrivals`, `restOptions`, `lightAt`, `deadline`, `inVigil`, `unitAffinity`, `battleSetup`, `playBattle`, `resolveBattle`, `unitMaxPv`, `subSeed`. Compáralo con ESP-009 §3; si difieren, dilo en tu informe |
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
  /** Se llama con el RunState en fase "batalla", justo antes de jugarla. No puede cambiar la senda: su valor de retorno se ignora. */
  onBatalla?: (run: RunState) => void;
}): {
  readonly run: RunState;            // estado final
  readonly batallas: readonly { paradaId: string; ganada: boolean; atascada: boolean; ut: number; caidas: number; luz: Luz }[];
  readonly acciones: readonly RunAction[];
  readonly error: string | null;     // código si la política devolvió una acción ilegal o se superó el límite de acciones
};
/** Luz propia y luz contraria de una compañía: las que hacen máxima y mínima la suma de sus ajustes de afinidad; `diferencia` es máximo − mínimo.
 *  En empate gana la primera en el orden "dia", "crepusculo", "noche". null si el valor es igual con las tres luces. */
export function lucesDe(ctx: SendaCtx, run: RunState): { readonly propia: Luz; readonly contraria: Luz; readonly diferencia: number } | null;
/** Duelo de luz (R2): rejuega la batalla pendiente de `run` (fase "batalla") con cada luz, con la misma semilla. */
export function dueloDeLuz(ctx: SendaCtx, run: RunState, luces: readonly Luz[], maxEvents?: number):
  readonly { readonly luz: Luz; readonly ganada: boolean; readonly atascada: boolean }[];
```

- **Batallas**: en fase `batalla`, `runSenda` llama a `battleSetup`, a `playBattle(ctx, setup, { maxEvents })` y a `resolveBattle` con su resultado. **No escribas otro bucle de batalla.**
- **Batalla atascada**: `resolveBattle` la trata como derrota; `runSenda` la marca con `atascada: true` y el informe la cuenta aparte.
- **Sin bucles infinitos**: `runSenda` corta a las 2 000 acciones con `error: "LIMITE_DE_ACCIONES"`. Si una política devuelve una acción que `applyAction` rechaza, corta con el código recibido. Ninguno de los dos casos lanza.
- **Determinismo**: toda política es determinista. Si necesita azar usa `subSeed(run.seed, "bot", nombre, run.cronica.length)`.
- **Las políticas eligen entre `legales`** (ESP-009 §3.3 regla 3): para `desplegar` solo usan los representantes canónicos, sin `casillas`.
- **`abandonar` no se elige nunca.** Es legal en toda fase salvo `fin`: los tests de sendas al azar y todas las políticas (también `aleatorio`) la excluyen de las acciones entre las que eligen.
- **Fase desconocida.** Toda política, en una fase o tipo de acción que no conoce, elige la primera acción legal que no sea `abandonar`. Así una política de una ronda anterior no se queda bloqueada cuando el núcleo gana fases.
- **«Sin coste»** en las tablas significa `coste.provisiones === 0` (ESP-009 §3.2); una opción puede costar minutos y seguir siendo «sin coste».
- **Duelo de luz**: `dueloDeLuz` no pasa por `applyAction`. Para cada luz construye `{ ...run, pendiente: { ...run.pendiente, luz } }`, llama a `battleSetup` y a `playBattle`, y anota el resultado; no llama a `resolveBattle`. Funciona porque `battleSetup` calcula los ajustes desde `pendiente.luz` (ESP-009 §3.3 regla 10). El rival es el mismo en todas las luces: no se vuelve a sortear.

Definiciones que usan las políticas:

| Término | Definición |
|---|---|
| PV de la compañía | Suma de `pv` entre la suma de `unitMaxPv` de sus unidades |
| Malherida | Unidad por debajo de `config.caidas.umbralMalherida` de sus PV máximos |
| Valor de una luz para la compañía | Suma, sobre sus unidades, de los `delta` de afinidad que les da esa luz (`unitAffinity` y `config.luz.reglas`) |
| Luz propia y luz contraria | Las de valor máximo y mínimo (`lucesDe`). En empate gana la primera en el orden `dia`, `crepusculo`, `noche`. Con los datos de ESP-008: La Guardia `dia`/`noche` (diferencia 6), El Círculo `noche`/`dia` (diferencia 4), Los Cazadores `crepusculo`/`dia` (diferencia 3) |
| Descanso largo | `acamparAlba` si la luz propia es `dia` o no hay luz propia; `acamparOcaso` si es `noche` o `crepusculo`. Si esa opción llega con `comoAlto: true`, se usa la otra acampada; si las dos son cortas, `alto` |

| Fase | `aleatorio` | `cauto` | `codicioso` (R2) |
|---|---|---|---|
| Mapa: descansar (antes de marchar, si `descansar` es legal) | Al azar entre todas las acciones legales del mapa, descansos incluidos | Descanso largo si hay vigilia (`inVigil`), si los PV de la compañía están por debajo del 50 % o si es de noche (`slotAt` es `noche`) y la luz propia no es `noche`. Si el plazo no ha vencido y el `hasta` del descanso largo supera `deadline()`, `cauto` hace `alto` (si puede pagarlo) en su lugar. Si no toca descanso largo, `alto` cuando los PV están por debajo del 70 % y puede pagarlo. Si no, no descansa | Descanso largo solo si hay vigilia. En lo demás, nunca descansa y marcha a cualquier hora |
| Mapa: elegir parada | — | Campamento si los PV de la compañía están por debajo del 50 %; nunca élite si hay alguna unidad malherida; entre las que queden, la de combate a la que llegue con mayor valor de luz (`arrivals().luz`); en empate, o si no queda ninguna candidata, la primera parada elegible | Élite si la hay; si no, mercado; si no, la primera |
| Mal encuentro (R2) | Al azar | La primera opción disponible con coste en provisiones; si no hay, la primera disponible | La primera opción disponible sin coste; si no hay, la primera disponible |
| Despliegue | Al azar | Todas las unidades no malheridas, hasta el máximo, las más sanas primero; si son menos de 2, completa hasta 3 con las malheridas más sanas | Las de más galones, hasta el máximo |
| Botín | Al azar | Vendas con los PV de la compañía por debajo del 60 %; si no, galón para la unidad a la que le falten menos galones para ascender; si no, la primera. Entre reliquias y pacto, la primera reliquia; nunca un pacto | Pacto si lo hay; si no, reliquia o enseñanza; si no, galón |
| Ascenso | Al azar | El primer atributo ofrecido | El primer atributo ofrecido |
| Campamento | Al azar | Descanso largo por debajo del 50 %, con vigilia o con alguna aflicción; si no, seguir de largo | Entrenar a la unidad con más galones; nunca descansa |
| Mercado | Al azar, con salida obligada tras 3 compras | Curar a las malheridas que pueda pagar, quitar una maldición, una aflicción y una cicatriz (en ese orden) si puede, y salir | Compra lo más caro que pueda pagar entre reclutas, reliquias y enseñanzas hasta que no pueda más, y sale |
| Encrucijada | Al azar | La primera opción disponible sin coste y sin efectos `herir`, `cicatriz` o `afliccion` de tipo `poner`, `maldicion` de tipo `poner` ni `azar`; si no hay, la primera disponible | La primera opción disponible que dé reliquia, recluta o galones (también dentro de un `azar`); si no hay, la primera disponible |

En R1 no existen las fases de mal encuentro, campamento, mercado ni encrucijada, ni los pactos: de la tabla aplican el mapa, el despliegue, el botín y el ascenso.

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
| `ronda` | `1` | `1`, `2` o `3`; da nombre al fichero y decide qué indicadores lleva la tabla final |
| `fecha` | La del sistema, `AAAA-MM-DD` | `apps/sim` puede leer el reloj del sistema; `packages/senda` no |

Un argumento no válido termina con código de salida 1 y un mensaje que dice cuál. La orden escribe `tests/results/senda-balance/<fecha>-r<ronda>.json` y `.md` (por ejemplo `2026-11-20-r1.md`) y muestra por consola la tabla final. Esa carpeta no va a git y desaparece con tu worktree: **pega la tabla final (apartado 11) y la lista de ajustes en «Anexos del carril» de tu informe.**

El informe `.md` contiene, por política y por compañía inicial:

1. Sendas ganadas (%).
2. Parada en la que se pierde: histograma y mediana.
3. Reloj de la senda: días que dura una senda ganada (`(reloj final − reloj.inicio) / 1440`, media y mediana), % de sendas ganadas que terminan antes del plazo (`reloj final <= deadline()`), horas de margen o de retraso (mediana) y batallas libradas con recargo del plazo.
4. Luz: batallas que empiezan con cada luz (%, por la `luz` de `batallaResuelta`) y sendas ganadas según la luz de la mayoría de sus batallas.
5. Descansos: número de altos y de acampadas por senda, al raso y en campamento; provisiones gastadas en descansos (suma de `coste` de `descansoHecho`) como % del ingreso (suma de las `provisionesCambiadas` con cantidad positiva); horas en vigilia por senda.
6. Caídas, cicatrices y muertes por senda.
7. Penalizaciones (desde R2): malos encuentros por senda (eventos `malEncuentro`), separados por origen; aflicciones recibidas y maldiciones cargadas al terminar; días perfectos por senda ganada (`run.diasPerfectos`) y sendas perfectas.
8. UT por batalla: p10, mediana y p90, por acto.
9. Frecuencia con la que se elige cada opción de botín, cada artículo del mercado, cada opción de cada encuentro y de cada mal encuentro, y cada pacto (desde R2).
10. Batallas atascadas (número y %) y sendas cortadas con `error`. Desde R2, el duelo de luz por compañía: % de victorias con la luz propia, con la contraria y la diferencia en puntos.
11. Tabla final: cada indicador de la ronda, su objetivo, el valor medido y «cumple» o «no cumple».

**Duelo de luz (R2).** Se hace solo con las compañías iniciales cuya `lucesDe().diferencia` es 4 o más (la constante `DUELO_DIFERENCIA_MIN = 4` vive en `bots/`; con los datos de ESP-008 entran La Guardia y El Círculo, y Los Cazadores quedan fuera con 3). Al jugar las sendas de `cauto` de esas compañías, el simulador pasa a `runSenda` un `onBatalla(run)` que, en la primera batalla de cada acto, llama a `dueloDeLuz(ctx, run, [propia, contraria])` y guarda el resultado; la senda sigue después su curso normal con su luz real. La **ventaja de luz** de una compañía es el % de esas batallas ganadas con la luz propia menos el % ganadas con la contraria. El indicador es la media de las compañías que entran en el duelo; si no entra ninguna, «no cumple».

Indicadores:

| Ronda | Indicador | Objetivo |
|---|---|---|
| R1 (un acto, **provisionales**) | Sendas ganadas por `cauto` | 50–70 % |
| R1 | Sendas ganadas por `aleatorio` | Menos del 25 % |
| R1 | Sendas ganadas que terminan antes del plazo | 40–70 % |
| R1 | Batallas que empiezan de noche o en el crepúsculo | 10–45 % |
| R1 | Batallas atascadas | Menos del 1 % |
| R2 y R3 (senda completa) | Los 13 de ESP-008 §14 que mide el simulador: todos menos la duración jugada por una persona, que mide Miki | Los de esa tabla |
| R2 y R3 | Batallas atascadas | Menos del 1 % |

Cómo se mide cada indicador de ESP-008 §14:

| Indicador de ESP-008 §14 | Medida |
|---|---|
| Sendas ganadas por `cauto` y por `aleatorio` | Apartado 1, media de las compañías iniciales |
| Parada mediana en la que pierde `cauto` | Apartado 2; cumple si su acto es el segundo |
| Sendas ganadas que terminan antes del plazo | Apartado 3, con `cauto` |
| Días que dura una senda ganada | Apartado 3, media con `cauto` |
| Batallas que empiezan de noche o en el crepúsculo | Apartado 4, con `cauto` |
| Ventaja de luchar en la luz propia frente a la contraria | Duelo de luz |
| Días perfectos por senda ganada | Apartado 7, con `cauto` |
| Provisiones gastadas en descansos | Apartado 5, con `cauto` |
| Malos encuentros por senda | Apartado 7, con `cauto` |
| Ganadas con cada compañía inicial | Diferencia entre la mejor y la peor en el apartado 1, con `cauto` |
| Muertes definitivas por senda ganada | Apartado 6, con `cauto` |
| Opción de botín más y menos elegida por `codicioso` | Apartado 9 |

Los indicadores de R1 son provisionales: sin campamentos ni élites, `cauto` y `aleatorio` se distinguen poco, y el plazo de R1 (el alba del día 2, reloj 1800) no es el de la senda completa. Sirven para detectar números rotos (una senda imposible o regalada, una noche que nunca llega, un descanso que nadie puede pagar), no para dar el balance por bueno. No subas ni bajes presupuestos para alcanzar en un acto los objetivos de la senda completa.

## 6. Cómo calibrar

Coste: una batalla tarda entre 6 y 17 ms; una senda de un acto son unas 5 batallas y una completa unas 10. El duelo de luz añade hasta 6 batallas por senda de `cauto` (2 por acto) en las compañías que entran en él: con los datos de ESP-008, dos de las tres iniciales.

1. Lanza la **línea base con 1 000 sendas** por política y compañía y guarda el informe.
2. **Itera con 200 sendas** y las mismas semillas. Cambia un grupo de números cada vez (por ejemplo, solo el presupuesto rival, o solo los precios de los descansos) y vuelve a medir.
3. Para cada ajuste que te quedes, anota: campo, valor anterior, valor nuevo e indicador que corrige.
4. Para cuando todos los indicadores cumplen o cuando lleves 8 iteraciones. En el segundo caso entrega la mejor configuración encontrada y explica qué no cumple y por qué.
5. **Confirma la configuración final con 1 000 sendas.** Esa es la tabla que pegas en tu informe.
6. No ajustes para que gane un jugador automático concreto a costa de romper otro indicador: los jugadores automáticos juegan las batallas peor que una persona y los objetivos ya lo descuentan.
7. Tras cada commit de calibración ejecuta `pnpm test`. Si falla un test del carril N, aplica §2.

**Barrido obligatorio de la conversión** (pedido por Miki, DEC-055): en cada ronda, antes de calibrar lo demás, mide la línea base con `reloj.minutosPorUT` en 1, 2, 3 y 5 (200 sendas por valor, mismas semillas) e incluye en el informe, por valor: días por senda, batallas por luz, sendas antes del plazo y gasto en descansos. Recomienda un valor y justifícalo; el plazo se reajusta junto con él. Para estimar el tiempo de una batalla usa siempre `battleMinutes()`.

Qué grupo de números mueve cada indicador del reloj:

| Indicador fuera de objetivo | Números que tocar primero |
|---|---|
| Días por senda, o sendas antes del plazo | `reloj.minutosPorUT` (candidatos 1, 2, 3 y 5), `reloj.marchas`, `reloj.plazo`, `descansos.alto.minutos` |
| Batallas por luz | `reloj.marchas` y las horas de `reloj.franjas` |
| Ventaja de luz | Los `delta` de `luz.reglas` |
| Gasto en descansos | `descansos.*.costePorUnidad`, `descansos.campamento.factorCoste`, `economia` |
| Malos encuentros por senda | `malosEncuentros.probMarchaNocturna`, `probAlRaso`, `maxPorActo` |
| Días perfectos | `reloj.diaPerfecto.batallas`; después, presupuesto rival |

## 7. Tareas por ronda

### Ronda 1 (casos TC-474..TC-481)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | `aleatorio`, `cauto`, `POLITICAS`, `lucesDe` y `runSenda()` | Dos ejecuciones con la misma entrada dan el mismo `stableHash` del resultado; 50 sendas por política terminan en `victoria` o `derrota` con `error: null` | TC-474 |
| 2 | Cortes de `runSenda` | TC-475 [alternativo]: con `maxEvents: 50` las batallas quedan `atascada: true` y la senda termina en derrota; una política que devuelve una acción ilegal corta con su código; una política que solo descansa no entra en bucle (un descanso por tramo) y la senda sigue; ninguna lanza | TC-475 |
| 3 | Construcción del informe (función pura en `bots/`) y `apps/sim/src/senda.ts` | TC-476: con resultados de prueba, el informe tiene los apartados 1 a 6, 8, 10 (sin duelo de luz) y 11, y la tabla final marca «cumple» y «no cumple» según los objetivos de R1. TC-477 [alternativo]: la validación de argumentos es una función pura `parseSimArgs(argv)` en `bots/`, probada en `packages/senda/test/bots-*.test.ts` (`apps/sim` no tiene tests): una política desconocida o `sendas` menor que 1 devuelven un error con su mensaje, y `apps/sim/src/senda.ts` solo lo traduce a `process.exit(1)` | TC-476, TC-477 |
| 4 | Comportamiento de `cauto` en botín y despliegue | Con estados construidos a medida: elige vendas por debajo del 60 % y galón por encima; no despliega a una malherida si hay 2 sanas | TC-478 |
| 5 | Comportamiento de `cauto` con el reloj de la senda | Con estados construidos a medida: con vigilia o por debajo del 50 % hace el descanso largo; el descanso largo es `acamparAlba` con La Guardia y `acamparOcaso` con El Círculo; de noche, La Guardia acampa y El Círculo marcha; sin provisiones no hace un alto; con el plazo sin vencer y un descanso largo que lo superaría, hace un alto; `lucesDe` da `dia`/`noche` para La Guardia, `noche`/`dia` para El Círculo y `crepusculo`/`dia` para Los Cazadores (empate resuelto por el orden de las luces) | TC-479 |
| 6 | Línea base con 1 000 sendas por política y compañía | Existen `tests/results/senda-balance/<fecha>-r1.json` y `.md` | — |
| 7 | Calibración de un acto contra los indicadores de R1: presupuesto rival, caídas, economía, descansos y marchas | Tabla final con 1 000 sendas pegada en tu informe; cada ajuste, en un commit «calibración» | TC-480 |
| 8 | Propuesta razonada de números para la senda de tres actos y varios días, marcada como provisional | En «Propuestas» de tu informe, con el dato que la apoya | — |

TC-480 es un test que carga el `senda.json` real, juega 30 sendas de `cauto` por compañía y comprueba que ninguna tiene `error`, que el reloj final de todas es mayor que el inicial y que hay menos de un 1 % de batallas atascadas; lleva `timeout` de 120 segundos. No comprueba porcentajes de victoria. TC-481 queda de reserva.

### Ronda 2 (casos TC-530..TC-539)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | `cauto` y `aleatorio` saben recorrer el mapa ramificado, el campamento, el mercado, las encrucijadas y los malos encuentros (tabla de §4) | 20 sendas completas por política terminan con `error: null`; `timeout` de 180 segundos | TC-530 |
| 2 | Política `codicioso` | Con estados a medida: elige élite si la hay, acepta el pacto del botín, solo descansa con vigilia, marcha de noche, compra lo más caro que puede pagar y en un mal encuentro elige la opción sin coste | TC-531 |
| 3 | Comportamiento de `cauto` en la senda completa | Con estados a medida: descansa por debajo del 50 %, evita la élite con una unidad malherida, entre dos paradas de combate elige la de mejor luz, nunca acepta un pacto, en un mal encuentro paga si puede, y en el mercado quita maldición y aflicción antes que cicatriz | TC-532 |
| 4 | Cortes | TC-533 [alternativo]: una política que nunca sale del mercado corta con `LIMITE_DE_ACCIONES` | TC-533 |
| 5 | Informe completo con los 11 apartados e indicadores de ESP-008 §14 | TC-534: el apartado 9 cuenta las elecciones a partir de `run.cronica`; la tabla final lleva todos los indicadores de §5. TC-535 [alternativo]: con cero sendas ganadas, o sin ninguna compañía que entre en el duelo de luz, el informe no divide por cero y marca «no cumple» | TC-534, TC-535 |
| 6 | Duelo de luz: `dueloDeLuz` y su apartado en el informe | TC-536: con un estado a medida y una configuración de prueba con ajustes de afinidad muy grandes, la luz propia gana y la contraria pierde; el rival y la semilla son los mismos en las dos; el `run` de entrada no cambia; `onBatalla` se llama una vez por batalla y no altera el resultado de `runSenda` | TC-536 |
| 7 | Métricas del reloj y de las penalizaciones (apartados 3, 4, 5 y 7) | TC-537: con crónicas de prueba, días por senda, batallas por luz, gasto en descansos, malos encuentros y días perfectos dan los valores esperados | TC-537 |
| 8 | Calibración de la senda completa (línea base y confirmación con 1 000; iteraciones con 200) | Indicadores dentro de objetivo, o desviaciones explicadas; tabla final en tu informe | TC-538 |
| 9 | Lista de opciones dominadas (elegidas menos del 8 %) o dominantes (más del 45 %) por `codicioso`, con una propuesta para cada una, y de pactos, maldiciones y aflicciones que no cambian el resultado | En «Propuestas» de tu informe | — |

TC-538 es el equivalente de TC-480 con la senda completa (20 sendas de `cauto` por compañía, `timeout` de 240 segundos). TC-539 queda de reserva.

### Ronda 3 (casos TC-572..TC-579)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Las políticas usan enseñanzas: `codicioso` las compra y las elige en el botín; `cauto` solo las acepta del botín. Destinataria: la unidad con más galones que pueda aprenderla. Una enseñanza de luz cuenta para el valor de una luz como +1 en las luces en las que mejora a su base y −1 en las que la empeora | Con estados a medida | TC-572 |
| 2 | `runSenda` con `ascension` y `desbloqueos` | 10 sendas con ascensión 5 y «Los Errantes» terminan con `error: null`; sin el desbloqueo, `runSenda` devuelve el `error` de `createRun` | TC-573, TC-574 [alternativo] |
| 3 | El informe desglosa por ascensión, y el duelo de luz se repite con las enseñanzas de luz y la regla de alcance nocturno activas | TC-575 | TC-575 |
| 4 | Calibración final con las **seis compañías** (las tres iniciales, «Los Errantes», «La Vieja Guardia» y «Los Noctámbulos») y las ascensiones 0, 1, 3 y 5 | Informe final con 1 000 sendas en ascensión 0 y 200 en las demás; números definitivos confirmados | TC-576 |
| 5 | Hito de «Los Noctámbulos»: % de sendas ganadas por `codicioso` y por `cauto` sin ninguna batalla de día | Dato en el informe y en «Propuestas» si es 0 % (hito inalcanzable para un jugador automático) | TC-577 |

TC-576 es el test de humo con el `senda.json` definitivo (como TC-538, con las seis compañías). TC-577 comprueba con crónicas de prueba que el informe cuenta bien las sendas sin batallas de día. TC-578 y TC-579 quedan de reserva.

## 8. Hecho cuando

El simulador se ejecuta con la orden indicada, el informe existe y su tabla final está pegada en «Anexos del carril», los cambios de `senda.json` están en commits de calibración que solo tocan números, y la verificación de BRIEF-COMUN §7 pasa (o el único fallo es un test del carril N que fija un número, anotado como petición).
