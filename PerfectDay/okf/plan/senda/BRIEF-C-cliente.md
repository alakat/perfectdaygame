---
id: BRIEF-C
type: doc
title: "La Senda: encargo del carril C (cliente)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, carril-c]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-COMUN, BRIEF-N, DEC-054, DEC-055]
---

# BRIEF-C — Carril C: cliente

Antes de este encargo lee `BRIEF-COMUN`. La sesión principal te dirá qué ronda te toca: haz **solo** esa ronda. Cuando empiezas, el carril N de esa ronda ya está fusionado en tu rama.

## 1. Tu objetivo

Que La Senda se pueda jugar en el navegador. Tú pones pantallas, guardado y el enlace con la partida; **no pones reglas**. Toda regla está en `packages/senda`: la interfaz pregunta `legalActions()`, envía `applyAction()` y pinta el `RunState` que recibe (su campo `pendiente` trae lo que la pantalla necesita: opciones, costes, rival, atributos ofrecidos). Si para pintar algo necesitas calcular una regla en el cliente, eso es una petición al carril N, no un atajo.

## 2. Ficheros de tu carril

| Puedes crear o modificar | Para qué | Ronda |
|---|---|---|
| `apps/client/src/game/senda/**` (nuevo) | Contexto (`SendaCtx`), sesión (`useSenda`), guardado, adaptador a `LocalConnectionOptions` | Todas |
| `apps/client/src/ui/senda/**` y `apps/client/src/ui/senda.css` (nuevos) | Pantallas | Todas |
| `apps/client/src/game/setup.ts` | Añadir `"senda"` al tipo `Modo` y a `parseOptions`; un campo opcional con el texto crudo de `?semilla=` | R1 |
| `apps/client/src/ui/App.tsx`, `apps/client/src/main.tsx` | Botón de entrada, enrutado e import del CSS | R1 |
| `apps/client/src/ui/MatchScreen.tsx`, `apps/client/src/ui/EndScreen.tsx` | **Solo** añadir propiedades opcionales: `exitLabel?: string` (texto del botón final; por defecto «Volver al inicio») y `header?: ReactNode` (contenido sobre el tablero; por defecto nada). Sin ellas, todo se comporta y se ve exactamente igual | R1 |
| `apps/client/src/net/LocalConnection.ts` | Opción `resume` (ESP-009 §4.5) | R2 |
| `apps/client/test/senda.test.ts`, `tests/e2e/ola3-senda-*.spec.ts`, `tests/e2e/senda-fixtures.ts` (nuevos) | Tests y constructor de guardados para los E2E | Todas |
| `tests/cases/TC-NNN-*.md` de tu rango | Casos | Todas |
| `tests/README.md` | Solo la sección nueva «Probarlo tú (La Senda)» | R3 |

No toques `packages/`, ningún `package.json` ni `pnpm-lock.yaml`: la dependencia `@perfectday/senda` ya está en `apps/client/package.json` (la puso el carril N).

## 3. Código que debes leer antes

| Fichero | Qué te llevas |
|---|---|
| `packages/senda/src/index.ts` y sus tests | El contrato real. Compáralo con ESP-009 §3; si difieren, dilo en tu informe |
| `apps/client/src/ui/App.tsx` y `apps/client/src/game/setup.ts` | Cómo se añade un modo (mira `reto`, `tutorial` y `puzle`). `parseOptions` sustituye en silencio una semilla no válida por una al azar: por eso La Senda valida la suya aparte |
| `apps/client/src/ui/Puzles.tsx` | **El patrón de tu pantalla de batalla**: crea la `LocalConnection` en un `useEffect` con limpieza (`c.close()`), se suscribe con `c.subscribe` y envuelve a `MatchScreen` |
| `apps/client/src/ui/RetoDiario.tsx` y `apps/client/src/game/dailyChallenge.ts` | Pantallas de modo local, `browserStorage()`, `StorageLike`, lectura y escritura con `try/catch`, `utcDay()` |
| `apps/client/src/ui/MatchScreen.tsx`, `EndScreen.tsx`, `useMatch.ts` | Cómo se monta una partida. `MatchScreen` pinta `EndScreen` cuando `state.status === "ended"`, con el botón que llama a `onExit` |
| `apps/client/src/game/puzzles/index.ts` | Uso de `LocalConnectionOptions.prepare` (`puzzleConnectionOptions`) |
| `apps/client/src/game/maps.ts` | `bundledMaps()` |
| `apps/client/src/game/battleReport.ts` y `ui/BattleReportTable.tsx` | Informe de batalla reutilizable tras cada combate |
| `apps/client/src/game/tutorial.ts` | `LESSONS`, `loadCompleted()` y la clave `perfectday.tutorial.v1` (R3) |
| `apps/client/src/ui/styles.css` y `ola2-puzles.css` | Variables de color y estilo visual |
| `tests/e2e/evidence.ts`, `ola2-puzles.spec.ts`, `ola2-borrador.spec.ts`, `ola1-reto.spec.ts` | Patrón de E2E con evidencias, `data-testid`, `[alternativo]` e inyección en `localStorage` con `page.addInitScript` |

## 4. Cómo se conecta con el núcleo

**Contexto.** Una función de `game/senda/` construye el `SendaCtx` una sola vez:

- `catalog`: el de `loadContent()` de `setup.ts`.
- `maps`: `[...bundledMaps().values()]`.
- `config`: importa `packages/content/data/senda.json` con ruta relativa (como `setup.ts` importa `catalog.json`) y pásalo por `parseSendaConfig`. Si falla, La Senda muestra una pantalla de error con los mensajes y un botón para volver al inicio; el resto del juego no se ve afectado.

**Sesión.** `useSenda` guarda el `RunState` en el estado de React. Para cada decisión: calcula `applyAction(ctx, run, accion)` **fuera** de la función de actualización del estado; si `ok`, guarda en `localStorage` y actualiza el estado; si no, muestra el `message`.

**Batalla.** La pantalla de batalla sigue el patrón de `Puzles.tsx`:

1. Al entrar en la fase `batalla`, `setup = battleSetup(ctx, run)` se calcula **una sola vez** y se guarda (estado o `useMemo` con el id de la parada como clave). `battleSetup` lanza fuera de la fase `batalla`, y tras `resolveBattle` la senda ya está en otra fase: no lo llames en cada render.
2. `new LocalConnection({ catalog: setup.catalog, map: setup.map, armies: setup.armies, seed: setup.seed, controllers: { A: "humano", B: "ia" }, aiDelayMs, aiEvaluators: profileById(setup.rival.profileId).evaluators, prepare: (s) => applyInitialPv(s, setup) })`.
3. Se pinta `MatchScreen` con `options.modo = "senda"`, `header` con la hora del día y `exitLabel="Continuar"`.
4. En la suscripción a la conexión, cuando `getState().status === "ended"`, se llama **una vez** a `resolveBattle(ctx, run, { state: conn.getState(), events: conn.eventLog() })`, se guarda y se actualiza la sesión. «Continuar» lleva a la pantalla «Tras la batalla». La pantalla de batalla se mantiene montada con un estado de interfaz propio (por ejemplo `viendoBatalla`) hasta que el jugador pulsa «Continuar»; no depende de `run.fase`, que ya habrá cambiado.

**Hora del día.** `06:00 + (run.luzInicial − run.luz)` minutos. Es de noche si `run.luz <= 0`.

## 5. Reglas propias del carril

1. **Cada elemento con el que interactúa un test lleva `data-testid`** con prefijo `senda-` (`senda-continuar`, `senda-parada-a1e2p0`, `senda-botin-0`…). El botón de la portada es `data-testid="senda"`. Lista todos los que crees en «Anexos del carril» de tu informe.
2. **El coste siempre a la vista** (ESP-008 §11.3): toda opción muestra lo que cuesta en luz, provisiones o riesgo antes de pulsarla. Una opción con `disponible: false` se ve desactivada y explica su `motivo` en español. Desplegar una unidad malherida muestra «si cae, se llevará una cicatriz».
3. **Guardado tras cada acción aceptada**, con las claves de ESP-009 §4.5. Toda lectura y escritura de `localStorage` va en `try/catch`: sin almacenamiento, La Senda se juega igual, sin «Continuar» y con un aviso en la cabecera (`senda-sin-guardado`).
4. **Un guardado que no se puede cargar no rompe la pantalla.** `parseRun` devuelve `FORMATO`, `VERSION` o `CONFIG_DISTINTA`: en los tres casos se muestra un aviso (`senda-guardado-invalido`, con texto distinto para `CONFIG_DISTINTA`: «Esta senda se guardó con otra versión de las reglas») y se ofrece empezar otra. El guardado no se borra hasta que el jugador empieza otra senda.
5. **Fallo de cuota.** Si `setItem` lanza al guardar la senda, el juego sigue y aparece `senda-sin-guardado`. Si lanza al guardar el registro de la batalla (R2), se borra la clave de la batalla y se avisa de que recargar la reiniciará.
6. **React StrictMode monta cada efecto dos veces** (`main.tsx`). Por eso:
   - La conexión se crea en un `useEffect` con su limpieza, como en `Puzles.tsx`.
   - `resolveBattle`, `applyAction` y las escrituras en `localStorage` **no** se llaman en el cuerpo de un efecto ni dentro de una función de actualización de estado o de un reductor: solo en manejadores de eventos y en la suscripción a la conexión.
   - Resolver la batalla es idempotente: si la senda ya no está en fase `batalla` para esa parada, la segunda llamada no hace nada.
7. **Las ayudas existentes siguen activas en las batallas de La Senda**: zona de peligro, pronóstico de combate, línea de tiempo predictiva y movimiento en borrador (`draftAllowed("senda")` ya devuelve `true`).
8. **Semilla.** Es válida si es un entero entre 0 y 4 294 967 295 escrito solo con dígitos. Se valida en el campo de texto de «Senda nueva» y al llegar por `?semilla=`: una no válida muestra `senda-semilla-error` y propone una sorteada, sin crear la senda. Sin semilla, el cliente sortea una.
9. **Opciones de URL para pruebas**: `?modo=senda&semilla=<n>&anim=0&ia=0`. `ia` es la pausa de la IA **rival** en milisegundos, no «IA juega por mí». Para que una batalla se juegue sola, el test marca la casilla `data-testid="ia-por-mi"`.
10. **Sin dependencias nuevas.** React y CSS propio, como el resto del cliente. El mapa de la senda se dibuja con SVG.
11. **Tamaños**: las pantallas propias de La Senda (las de `ui/senda/`) se usan en 1280×800 y en 390×844 sin desplazamiento horizontal. La pantalla de batalla es la existente y queda fuera de esta regla.
12. **Sin números de balance en los tests.** Un E2E no afirma «12 provisiones»: lee el valor esperado de la configuración que carga `senda-fixtures.ts`, o compara antes y después.

### 5.1 E2E: guardados inyectados

Los E2E **no dependen del resultado de una batalla con una semilla**, porque el carril S recalibra `senda.json` en paralelo. Para llegar a una situación concreta se inyecta un guardado:

1. `tests/e2e/senda-fixtures.ts` construye el `SendaCtx` leyendo los ficheros de `packages/content/data/` e importa por ruta relativa `../../packages/senda/src/index` y `../../packages/content/src/index` (Playwright compila esos ficheros sin más configuración).
2. Parte de `createRun` y avanza con `applyAction`; después ajusta el `RunState` con una copia modificada (es un objeto plano) y lo convierte con `serializeRun`. Como se crea al ejecutar el test, su `configHash` es siempre el de la configuración actual.
3. Lo inyecta con `page.addInitScript`, escribiendo la clave `perfectday.senda.run.v1` solo si está vacía (para que recargar no pise lo que el juego guarde), como hace `tests/e2e/ola1-reto.spec.ts`.

| Situación | Cómo se construye |
|---|---|
| Victoria segura | Fase `despliegue` con `pendiente.rival.units` sustituido por una sola unidad de rango 1 y la compañía con todos sus PV |
| Derrota segura | Fase `despliegue` con todas las unidades de la compañía a 1 PV y `pendiente.rival.units` con 5 unidades de rango 2 |
| Botín o ascenso | Se llega con `createRun`, `applyAction`, `playBattle` y `resolveBattle` en el propio constructor, o se fija la fase y su `pendiente` |
| Noche caída | `luz` negativa |

Puertos y órdenes:

```bash
PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e ola3-senda   # solo los tuyos, mientras trabajas
PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e              # la batería completa, una vez, antes de terminar
```

La batería completa tiene 17 ficheros anteriores a La Senda, 2 procesos en paralelo y 1 reintento: lánzala una sola vez al final. Para un test ajeno que falle, aplica la regla de tests inestables de BRIEF-COMUN §6.

## 6. Tareas por ronda

Cada fila es una tarea con su criterio de «hecho» y el caso que la cubre. Los casos sin `[alternativo]` son de camino feliz. Salvo que se indique «Vitest», son E2E.

### Ronda 1 — Esqueleto jugable (casos TC-452..TC-463)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Modo `senda`, contexto (§4) y botón «La Senda» en la portada (`data-testid="senda"`) | La portada lleva a La Senda; `?modo=senda` también | TC-452 |
| 2 | Inicio de La Senda: «Continuar» si hay guardado y «Senda nueva» con semilla opcional | Sin guardado no aparece «Continuar» | TC-452 |
| 3 | Validación de la semilla (regla 8) | TC-453 [alternativo]: una semilla no válida muestra el aviso y propone otra | TC-453 |
| 4 | Confirmación antes de sustituir una senda guardada | TC-454 [alternativo]: «Senda nueva» con otra guardada pide confirmar; cancelar la conserva | TC-454 |
| 5 | Elección de compañía (ESP-008 §6.1): unidades, estilo y provisiones de cada una | Al elegir, se crea la senda, se guarda y se ve el mapa con la hora 06:00 y la semilla, que se puede copiar | TC-452 |
| 6 | Mapa del acto (lineal en R1) con la parada actual y la elegible | Solo la parada elegible se puede pulsar; en 390×844 no hay desplazamiento horizontal | TC-455 |
| 7 | Cabecera fija: sol sobre un arco, hora, provisiones, resumen de la compañía (nombre y PV de cada unidad) y botón «Abandonar» | TC-459: con un guardado de luz negativa, la cabecera muestra la noche y la pantalla previa a la batalla avisa del recargo | TC-459 |
| 8 | Antes de la batalla: rival (nombre, perfil y unidades), mapa, quién se despliega (elección de unidades; casillas automáticas en R1) y avisos | Una unidad malherida muestra el aviso de cicatriz | TC-455 |
| 9 | Batalla con la pantalla de partida existente (§4), propiedades `header` y `exitLabel`, y `resolveBattle()` al terminar | TC-456: con el guardado de «victoria segura» e «IA juega por mí», la batalla termina y «Continuar» lleva a «Tras la batalla» | TC-456 |
| 10 | Tras la batalla: informe de batalla, caídas, cicatrices, galones y luz gastada, leídos de los eventos de la senda | La hora de la cabecera ha avanzado lo que marcaba el reloj de partida | TC-456 |
| 11 | Derrota: fin de la senda | TC-457 [alternativo]: con el guardado de «derrota segura», se ve el fin con resultado y puntuación | TC-457 |
| 12 | Botín (1 de 3) y ascenso (2 atributos por punto) | TC-458: elegir un botín y asignar un punto de ascenso cambia lo que muestra la cabecera o la compañía | TC-458 |
| 13 | Fin de la senda: resultado, puntuación desglosada (`runScore`) y «Otra senda»; y «Continuar» tras recargar | TC-457 comprueba además, en la pantalla de fin, la puntuación desglosada y que «Otra senda» vuelve al inicio de La Senda. TC-460: recargar la página en el mapa y «Continuar» devuelve la misma compañía, luz y provisiones | TC-457, TC-460 |
| 14 | Guardado no válido (regla 4) | TC-461 [alternativo]: tres guardados inyectados (texto roto, `version` 2, `configHash` cambiado) muestran su aviso y permiten empezar otra senda | TC-461 |
| 15 | Abandonar, con confirmación | TC-463 [alternativo]: abandonar lleva al fin con resultado «abandono»; cancelar no cambia nada | TC-463 |
| 16 | Tests de Vitest en `apps/client/test/senda.test.ts`: adaptador a `LocalConnectionOptions` (los PV iniciales de la partida son los de la compañía); sesión sin almacenamiento y con un almacenamiento que lanza al escribir; resolver dos veces la misma batalla no cambia el estado la segunda; `mostValuable()` coincide con `battleReport().mvp.A` en 20 batallas jugadas con `playBattle` | En verde, con evidencia | TC-462 (Vitest) |

Limitación conocida de R1, que debes anotar en tu informe y no arreglar: recargar la página durante una batalla la reinicia desde el principio (la batalla retomable es de R2).

Historias cubiertas: HU-041 (TC-452, 453, 454), HU-042 (TC-455), HU-043 (TC-456, 457, 462), HU-044 (TC-458), HU-045 (TC-459), HU-046 (TC-460, 461, 463).

### Ronda 2 — Senda completa (casos TC-486..TC-501)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Mapa ramificado de tres actos en SVG: tipo de cada parada con icono y texto, caminos, paradas elegibles resaltadas, acto actual | TC-486: se ve todo el acto y se avanza por un camino. TC-487 [alternativo]: una parada no conectada no se puede elegir y explica por qué | TC-486, TC-487 |
| 2 | Campamento | TC-488: descansar muestra su coste, cura y avanza la hora. TC-489 [alternativo]: entrenar exige elegir unidad; «Seguir de largo» no gasta luz | TC-488, TC-489 |
| 3 | Mercado: reclutas, reliquias, curar, quitar cicatriz y salir | TC-490: comprar descuenta provisiones y el artículo queda vendido. TC-491 [alternativo]: sin provisiones o con la compañía llena, el artículo está desactivado con su motivo | TC-490, TC-491 |
| 4 | Encrucijada: texto del encuentro y opciones con sus efectos y costes | TC-492: elegir una opción aplica sus efectos. TC-493 [alternativo]: una opción que no se puede pagar está desactivada con su motivo | TC-492, TC-493 |
| 5 | Reliquias en la cabecera, con su descripción; elección de reliquia tras élite y jefe | TC-494: tras elegirla aparece en la cabecera | TC-494 |
| 6 | Ficha de unidad de la compañía: atributos (con reliquias), PV, galones, cicatrices e historial | TC-495: se abre desde la cabecera y desde el despliegue | TC-495 |
| 7 | Despliegue manual en la zona de despliegue, con «Despliegue automático» como atajo | TC-496: colocar unidades y empezar la batalla con ellas en esas casillas. TC-497 [alternativo]: una casilla fuera de la zona no se acepta | TC-496, TC-497 |
| 8 | Batalla retomable: opción `resume` en `LocalConnection` con el algoritmo de ESP-009 §4.5, y guardado de `{ paradaId, seed, eventos }` tras cada actualización | TC-498 (Vitest): una conexión creada con `resume` y `prepare` desde el registro de otra a medias tiene el mismo `stableHash` de estado, conserva los PV iniciales, y su `eventLog()` continúa el registro; sin `resume`, los tests existentes de `LocalConnection` no cambian. TC-499 [alternativo]: recargar a mitad de batalla la retoma en el mismo punto | TC-498, TC-499 |
| 9 | Registro de batalla que no vale o no cabe (reglas 4 y 5) | TC-500 [alternativo]: con un registro de otra parada, la batalla empieza de nuevo; con un almacenamiento que lanza al escribir, se avisa y se sigue jugando. La evidencia incluye el tamaño en bytes del registro al terminar una batalla; si pasa de 1 MB, dilo en tu informe | TC-500 |
| 10 | Pantalla previa de élite y de jefe con el nombre y el perfil del rival, modificador de la batalla, y aviso del recargo de la noche | TC-501 | TC-501 |

Historias cubiertas: HU-042 (TC-486, 487), HU-045 (TC-488, 489, 501), HU-044 (TC-490 a 495), HU-043 (TC-496 a 500).

### Ronda 3 — Construcción y rejugabilidad (casos TC-520..TC-533)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Enseñanzas en botín y mercado; la ficha de unidad muestra lo aprendido | TC-520: una unidad aprende y la ficha lo muestra. TC-521 [alternativo]: una quinta acción aparece desactivada con su motivo | TC-520, TC-521 |
| 2 | Crónica entre sendas en `perfectday.senda.cronica.v1`: mejores puntuaciones, epitafios de las unidades muertas y desbloqueos (los de `runUnlocks()` al terminar cada senda) | TC-522: terminar una senda la añade a la crónica. TC-523 [alternativo]: una crónica dañada o sin almacenamiento no rompe la pantalla | TC-522, TC-523 |
| 3 | Compañías desbloqueables: las bloqueadas se ven con lo que hay que hacer para conseguirlas; `createRun` recibe los desbloqueos de la crónica | TC-524: con el desbloqueo en la crónica, «Los Errantes» se puede elegir. TC-525 [alternativo]: sin él, no | TC-524, TC-525 |
| 4 | Selector de ascensión | TC-526: empezar con ascensión 1 la muestra en la cabecera. TC-527 [alternativo]: una ascensión no desbloqueada no se puede elegir | TC-526, TC-527 |
| 5 | Senda del día: entrada en el inicio de La Senda y por `?modo=senda&dia=AAAA-MM-DD`; guarda la mejor puntuación local del día | TC-528: dos entradas el mismo día dan la misma senda. TC-529 [alternativo]: un día no válido juega la de hoy y avisa, como el reto diario | TC-528, TC-529 |
| 6 | Texto para compartir (`shareText`) con botón de copiar | TC-530: el texto copiado es el de `shareText`. TC-531 [alternativo]: sin portapapeles, el texto se muestra para copiarlo a mano | TC-530, TC-531 |
| 7 | Sugerencia del tutorial jugable a quien no ha completado todas las lecciones (`loadCompleted()` frente a `LESSONS`) | TC-532: aparece sin progreso y no aparece con el tutorial completo | TC-532 |
| 8 | Guía «Probarlo tú (La Senda)» en `tests/README.md`, con el formato de «Probarlo tú (Ola 2 del roadmap…)», y test de Vitest de la lógica de la crónica (mejor puntuación, epitafios, desbloqueos acumulados) | Guía escrita; test en verde | TC-533 (Vitest) |

Historias cubiertas: HU-044 (TC-520, 521), HU-046 (TC-522 a 527, 530, 531, 533), HU-041 (TC-528, 529, 532).

## 7. Hecho cuando

Las tareas de tu ronda están en verde, la batería E2E completa pasa (o sus fallos están clasificados según BRIEF-COMUN §6), cada caso tiene su evidencia con capturas, los tests de los demás modos no han cambiado de resultado, y tu informe lleva en «Anexos del carril» la lista de `data-testid` creados.
