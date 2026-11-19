---
id: BRIEF-C
type: doc
title: "La Senda: encargo del carril C (cliente)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, carril-c]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-COMUN, BRIEF-N, DEC-054, DEC-055, DEC-059, DEC-060, DEC-061]
---

# BRIEF-C — Carril C: cliente

Antes de este encargo lee `BRIEF-COMUN`. La sesión principal te dirá qué ronda te toca: haz **solo** esa ronda. Cuando empiezas, el carril N de esa ronda ya está fusionado en tu rama.

## 1. Tu objetivo

Que La Senda se pueda jugar en el navegador. Tú pones pantallas, guardado y el enlace con la partida; **no pones reglas**. Toda regla está en `packages/senda`: la interfaz pregunta `legalActions()`, envía `applyAction()` y pinta el `RunState` que recibe (su campo `pendiente` trae lo que la pantalla necesita: opciones, costes, rival, luz de la batalla y sus ajustes, atributos ofrecidos). El reloj de la senda, las llegadas y los descansos tampoco se calculan en el cliente: se piden a `clockParts()`, `slotAt()`, `lightAt()`, `deadline()`, `awakeMinutes()`, `inVigil()`, `arrivals()` y `restOptions()` (ESP-009 §3.2). Si para pintar algo necesitas calcular una regla en el cliente, eso es una petición al carril N, no un atajo.

## 2. Ficheros de tu carril

| Puedes crear o modificar | Para qué | Ronda |
|---|---|---|
| `apps/client/src/game/senda/**` (nuevo) | Contexto (`SendaCtx`), sesión (`useSenda`), guardado, adaptador a `LocalConnectionOptions` | Todas |
| `apps/client/src/ui/senda/**` y `apps/client/src/ui/senda.css` (nuevos) | Pantallas, cabecera con el reloj de la senda y tinte del tablero según la luz | Todas |
| `apps/client/src/game/setup.ts` | Añadir `"senda"` al tipo `Modo` y a `parseOptions`; un campo opcional con el texto crudo de `?semilla=` | R1 |
| `apps/client/src/ui/App.tsx`, `apps/client/src/main.tsx` | Botón de entrada, enrutado e import del CSS | R1 |
| `apps/client/src/ui/MatchScreen.tsx`, `apps/client/src/ui/EndScreen.tsx` | **Solo** añadir propiedades opcionales: `exitLabel?: string` (texto del botón final; por defecto «Volver al inicio») y `header?: ReactNode` (contenido sobre el tablero; por defecto nada). Sin ellas, todo se comporta y se ve exactamente igual. El tinte del tablero **no** se hace aquí (§4) | R1 |
| `apps/client/src/net/LocalConnection.ts` | Opción `resume` (ESP-009 §4.5) | R2 |
| `apps/client/test/senda.test.ts`, `tests/e2e/ola3-senda-*.spec.ts`, `tests/e2e/senda-fixtures.ts` (nuevos) | Tests y constructor de guardados para los E2E | Todas |
| `tests/cases/TC-NNN-*.md` de tu rango | Casos | Todas |
| `tests/README.md` | Solo la sección nueva «Probarlo tú (La Senda)» | R3 |

No toques `packages/`, ningún `package.json` ni `pnpm-lock.yaml`: la dependencia `@perfectday/senda` ya está en `apps/client/package.json` (la puso el carril N).

## 3. Código que debes leer antes

| Fichero | Qué te llevas |
|---|---|
| `packages/senda/src/index.ts` y sus tests | El contrato real. Compáralo con ESP-009 §3; si difieren, dilo en tu informe |
| `okf/plan/ESP-008-la-senda-diseno.md` §7, §8.3, §8.5 y §11 | El reloj de la senda, la luz, los descansos, los malos encuentros y las pantallas que debes construir. La versión HTML del mismo documento trae una maqueta de cada pantalla (sección «Tus decisiones») |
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

**Reloj de la senda.** Todo sale del núcleo; el cliente solo da formato:

| Qué se pinta | De dónde sale |
|---|---|
| Día y hora («Día 2 · 17:40») | `clockParts(run.reloj)` |
| Franja y luz actuales | `slotAt(ctx.config, run.reloj)` y `lightAt(ctx.config, run.reloj)` |
| Posición del sol o de la luna en el arco de 24 horas | `run.reloj % 1440` sobre 1440; luna en la franja `noche`, sol en las demás |
| Horas que quedan hasta el plazo, o de retraso | `deadline(ctx, run) − run.reloj` |
| Recargo del plazo vigente | `deadlineSurcharge(ctx, run)` |
| Horas sin acampar y aviso de vigilia | `awakeMinutes(run)` e `inVigil(ctx, run)` |
| Duración de cada marcha, hora, franja y luz de llegada, riesgo de mal encuentro | `arrivals(ctx, run)` |
| Los tres descansos del mapa con su coste, hora final, cura y riesgo | `restOptions(ctx, run)` |
| Luz de la batalla y su efecto en cada unidad propia y rival | `pendiente.luz`, `pendiente.ajustes` y `pendiente.ajustesRival` (fase `despliegue`) |
| Atributos de una unidad con una luz | `unitAttrs(ctx, run, key, luz)` |

**Batalla.** La pantalla de batalla sigue el patrón de `Puzles.tsx`:

1. Al entrar en la fase `batalla`, `setup = battleSetup(ctx, run)` se calcula **una sola vez** y se guarda (estado o `useMemo` con el id de la parada como clave). `battleSetup` lanza fuera de la fase `batalla`, y tras `resolveBattle` la senda ya está en otra fase: no lo llames en cada render.
2. `new LocalConnection({ catalog: setup.catalog, map: setup.map, armies: setup.armies, seed: setup.seed, controllers: { A: "humano", B: "ia" }, aiDelayMs, aiEvaluators: profileById(setup.rival.profileId).evaluators, prepare: (s) => applyInitialPv(s, setup) })`. Los atributos de los dos bandos ya llevan la afinidad de luz y `setup.catalog` ya es el de esa luz: no hay nada que ajustar en el cliente.
3. Se pinta `MatchScreen` con `options.modo = "senda"`, `header` con el día, la hora y la luz con las que empezó la batalla (`setup.reloj` y `setup.luz`; no cambian mientras dura) y `exitLabel="Continuar"`.
4. **Tinte del tablero.** `MatchScreen` va dentro de un contenedor propio de `ui/senda/` con `data-testid="senda-batalla"` y `data-luz="dia" | "crepusculo" | "noche"`. `ui/senda.css` tiñe desde ahí la columna del tablero (`.senda-batalla[data-luz="noche"] .columna-tablero`, por ejemplo con un filtro o una capa semitransparente que no capture el ratón). Es solo presentación: no cambia casillas, alcances ni pronóstico, y no se toca `MatchScreen`, `BoardView` ni sus CSS.
5. En la suscripción a la conexión, cuando `getState().status === "ended"`, se llama **una vez** a `resolveBattle(ctx, run, { state: conn.getState(), events: conn.eventLog() })`, se guarda y se actualiza la sesión. «Continuar» lleva a la pantalla «Tras la batalla». La pantalla de batalla se mantiene montada con un estado de interfaz propio (por ejemplo `viendoBatalla`) hasta que el jugador pulsa «Continuar»; no depende de `run.fase`, que ya habrá cambiado.

## 5. Reglas propias del carril

1. **Cada elemento con el que interactúa un test lleva `data-testid`** con prefijo `senda-` (`senda-continuar`, `senda-parada-a1e2p0`, `senda-botin-0`, `senda-descansar`, `senda-descanso-acamparAlba`, `senda-reloj`…). El botón de la portada es `data-testid="senda"`. Lista todos los que crees en «Anexos del carril» de tu informe.
2. **El coste siempre a la vista** (ESP-008 §11.3): toda opción muestra lo que cuesta en horas, provisiones o riesgo (con su porcentaje) antes de pulsarla. Una opción con `disponible: false` se ve desactivada y explica su `motivo` en español. Un descanso con `pagado: false` se puede elegir y avisa: «sin provisiones: no cura». Desplegar una unidad malherida muestra «si cae, se llevará una cicatriz».
   - **La conversión de UT a minutos no es fija**: la cabecera de la batalla y la pantalla posterior muestran el tiempo con `battleMinutes()` del núcleo y enseñan la equivalencia vigente («1 UT = N min») leída de la configuración efectiva y las reliquias; no hay ningún «1 UT = 1 minuto» escrito en el cliente.
3. **La luz se ve** (ESP-008 §11.3): sol o luna sobre el arco de la cabecera, fondo del mapa según la franja y tinte del tablero según la luz de la batalla. Toda la información que da el color se da también con texto o icono (franja y luz escritas).
4. **Guardado tras cada acción aceptada**, con las claves de ESP-009 §4.5. Toda lectura y escritura de `localStorage` va en `try/catch`: sin almacenamiento, La Senda se juega igual, sin «Continuar» y con un aviso en la cabecera (`senda-sin-guardado`).
5. **Un guardado que no se puede cargar no rompe la pantalla.** `parseRun` devuelve `FORMATO`, `VERSION` o `CONFIG_DISTINTA`: en los tres casos se muestra un aviso (`senda-guardado-invalido`, con texto distinto para `CONFIG_DISTINTA`: «Esta senda se guardó con otra versión de las reglas») y se ofrece empezar otra. El guardado no se borra hasta que el jugador empieza otra senda.
6. **Fallo de cuota.** Si `setItem` lanza al guardar la senda, el juego sigue y aparece `senda-sin-guardado`. Si lanza al guardar el registro de la batalla (R2), se borra la clave de la batalla y se avisa de que recargar la reiniciará.
7. **React StrictMode monta cada efecto dos veces** (`main.tsx`). Por eso:
   - La conexión se crea en un `useEffect` con su limpieza, como en `Puzles.tsx`.
   - `resolveBattle`, `applyAction` y las escrituras en `localStorage` **no** se llaman en el cuerpo de un efecto ni dentro de una función de actualización de estado o de un reductor: solo en manejadores de eventos y en la suscripción a la conexión.
   - Resolver la batalla es idempotente: si la senda ya no está en fase `batalla` para esa parada, la segunda llamada no hace nada.
8. **Las ayudas existentes siguen activas en las batallas de La Senda**: zona de peligro, pronóstico de combate, línea de tiempo predictiva y movimiento en borrador (`draftAllowed("senda")` ya devuelve `true`).
9. **Semilla.** Es válida si es un entero entre 0 y 4 294 967 295 escrito solo con dígitos. Se valida en el campo de texto de «Senda nueva» y al llegar por `?semilla=`: una no válida muestra `senda-semilla-error` y propone una sorteada, sin crear la senda. Sin semilla, el cliente sortea una.
10. **Opciones de URL para pruebas**: `?modo=senda&semilla=<n>&anim=0&ia=0`. `ia` es la pausa de la IA **rival** en milisegundos, no «IA juega por mí». Para que una batalla se juegue sola, el test marca la casilla `data-testid="ia-por-mi"`.
11. **Sin dependencias nuevas.** React y CSS propio, como el resto del cliente. El mapa de la senda y el arco de la cabecera se dibujan con SVG.
12. **Tamaños**: las pantallas propias de La Senda (las de `ui/senda/`) se usan en 1280×800 y en 390×844 sin desplazamiento horizontal. La pantalla de batalla es la existente y queda fuera de esta regla.
13. **Sin números de balance en los tests.** Un E2E no afirma «14 provisiones» ni «llega a las 08:00»: lee el valor esperado de la configuración y de las funciones del núcleo que carga `senda-fixtures.ts` (`arrivals`, `restOptions`), o compara antes y después.
14. **Términos del glosario** en los textos: reloj de la senda, franja, luz, afinidad de luz, marcha, descanso (alto y acampar), plazo, recargo del plazo, vigilia, provisiones, reliquia, pacto, maldición, aflicción, mal encuentro, día perfecto, senda perfecta. Los actos se llaman La Marca, El Paso y La Ciudadela; «alba» y «ocaso» son franjas.

### 5.1 E2E: guardados inyectados

Los E2E **no dependen del resultado de una batalla con una semilla ni de la hora a la que se llegaría jugando**, porque el carril S recalibra `senda.json` en paralelo. Para llegar a una situación concreta se inyecta un guardado:

1. `tests/e2e/senda-fixtures.ts` construye el `SendaCtx` leyendo los ficheros de `packages/content/data/` e importa por ruta relativa `../../packages/senda/src/index` y `../../packages/content/src/index` (Playwright compila esos ficheros sin más configuración).
2. Parte de `createRun` y avanza con `applyAction`; después ajusta el `RunState` con una copia modificada (es un objeto plano) y lo convierte con `serializeRun`. Como se crea al ejecutar el test, su `configHash` es siempre el de la configuración actual.
3. Lo inyecta con `page.addInitScript`, escribiendo la clave `perfectday.senda.run.v1` solo si está vacía (para que recargar no pise lo que el juego guarde), como hace `tests/e2e/ola1-reto.spec.ts`.

| Situación | Cómo se construye |
|---|---|
| Victoria segura | Fase `despliegue` con `pendiente.rival.units` sustituido por una sola unidad de rango 1 (y `pendiente.ajustesRival` con una sola entrada) y la compañía con todos sus PV |
| Derrota segura | Fase `despliegue` con todas las unidades de la compañía a 1 PV y `pendiente.rival.units` con 5 unidades de rango 2 (y 5 entradas en `ajustesRival`) |
| Botín o ascenso | Se llega con `createRun`, `applyAction`, `playBattle` y `resolveBattle` en el propio constructor, o se fija la fase y su `pendiente` |
| Una hora concreta (de noche, en el crepúsculo) | `reloj` fijado **antes** de aplicar `elegirParada`, para que el núcleo calcule la luz y los ajustes de la batalla. Las horas se toman de `config.reloj.franjas`, no se escriben a mano |
| Plazo vencido | `reloj` por encima de `deadline(ctx, run)` antes de `elegirParada` |
| Vigilia | `ultimaAcampada` más de `config.reloj.vigilia.horas` horas por detrás de `reloj` |
| Sin provisiones | `provisiones: 0` |
| Mal encuentro (R2) | Se genera con una copia de la configuración con `probMarchaNocturna` o `probAlRaso` a 1 y el reloj de noche; al `RunState` resultante (fase `malEncuentro`) se le pone el `configHash` de la configuración real |
| Marcha nocturna sin mal encuentro (R2) | Reloj de noche y `malosEncuentrosActo` igual a `config.malosEncuentros.maxPorActo`: el núcleo no sortea y `arrivals().riesgo` es 0 |
| Aflicción, maldición o pacto (R2) | Entrada añadida a `RunUnit.aflicciones` o id añadido a `run.reliquias`, con ids tomados de la configuración |

Puertos y órdenes:

```bash
PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e ola3-senda   # solo los tuyos, mientras trabajas
PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e              # la batería completa, una vez, antes de terminar
```

La batería completa tiene 15 ficheros `*.spec.ts` anteriores a La Senda, 2 procesos en paralelo y 1 reintento: lánzala una sola vez al final. Para un test ajeno que falle, aplica la regla de tests inestables de BRIEF-COMUN §6.

## 6. Tareas por ronda

Cada fila es una tarea con su criterio de «hecho» y el caso que la cubre. Los casos sin `[alternativo]` son de camino feliz. Salvo que se indique «Vitest», son E2E.

### Ronda 1 — Esqueleto jugable (casos TC-458..TC-473)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Modo `senda`, contexto (§4) y botón «La Senda» en la portada (`data-testid="senda"`) | La portada lleva a La Senda; `?modo=senda` también | TC-458 |
| 2 | Inicio de La Senda: «Continuar» si hay guardado y «Senda nueva» con semilla opcional | Sin guardado no aparece «Continuar» | TC-458 |
| 3 | Validación de la semilla (regla 9) | TC-459 [alternativo]: una semilla no válida muestra el aviso y propone otra | TC-459 |
| 4 | Confirmación antes de sustituir una senda guardada | TC-460 [alternativo]: «Senda nueva» con otra guardada pide confirmar; cancelar la conserva | TC-460 |
| 5 | Elección de compañía (ESP-008 §6.1): unidades, estilo, luz que le conviene y provisiones de cada una. La vista previa de cada compañía se obtiene con `createRun(ctx, { seed, companyId })`, sin guardarlo (de ahí salen sus unidades, nombres, atributos y provisiones); el estilo y la luz van escritos en `companias[].description` | Al elegir, se crea la senda, se guarda y se ve el mapa en el día 1 a las 06:00 con la semilla, que se puede copiar | TC-458 |
| 6 | Mapa del acto (lineal en R1) con la parada actual y la elegible, la duración de cada marcha y, en la elegible, la hora, la franja y la luz de llegada (`arrivals`) | Solo la parada elegible se puede pulsar; lo que muestra coincide con `arrivals()` del guardado inyectado; en 390×844 no hay desplazamiento horizontal | TC-461 |
| 7 | Cabecera fija (`senda-reloj`): arco de 24 horas con sol o luna, día y hora, franja, horas hasta el plazo, horas sin acampar, provisiones, resumen de la compañía (nombre y PV de cada unidad) y botón «Abandonar» | TC-465: tras una marcha y tras una batalla, el día y la hora de la cabecera son los de `clockParts(run.reloj)` del guardado, y con un guardado de noche se ve la luna y la franja «noche» | TC-465 |
| 8 | Pantalla de descansar (ESP-008 §8.3 y §11.1), abierta desde el botón del mapa: los tres descansos con su coste en provisiones, la hora a la que terminan, lo que curan y si terminan la vigilia | TC-466: elegir «Acampar hasta el alba» deja el reloj, los PV y las provisiones que anunciaba la opción, y el botón de descansar queda desactivado hasta la parada siguiente | TC-466 |
| 9 | Avisos del reloj: descanso sin provisiones, plazo vencido y vigilia | TC-467 [alternativo]: con 0 provisiones el descanso se puede elegir y avisa de que no cura; con el plazo vencido la cabecera lo dice y la pantalla previa a la batalla avisa del recargo del plazo con su porcentaje; con vigilia, la cabecera la muestra y el resumen de cada unidad en la cabecera lleva Agotamiento | TC-467 |
| 10 | Antes de la batalla: rival (nombre, perfil y unidades), mapa, **luz de la batalla y su efecto en cada unidad propia y rival** (`pendiente.ajustes` y `pendiente.ajustesRival`), quién se despliega (elección de unidades; casillas automáticas en R1) y avisos | TC-468: con un guardado de batalla nocturna, la pantalla lista por unidad el ajuste de su afinidad de luz, en los dos bandos, y el tablero de la batalla lleva `data-luz="noche"`. Una unidad malherida muestra el aviso de cicatriz | TC-461, TC-468 |
| 11 | Aviso de luz desfavorable | TC-469 [alternativo]: una unidad con un ajuste negativo por la luz lo muestra destacado antes de desplegarla, y sigue pudiendo desplegarse | TC-469 |
| 12 | Batalla con la pantalla de partida existente (§4), propiedades `header` y `exitLabel`, contenedor con el tinte, y `resolveBattle()` al terminar | TC-462: con el guardado de «victoria segura» e «IA juega por mí», la batalla termina y «Continuar» lleva a «Tras la batalla» | TC-462 |
| 13 | Tras la batalla: informe de batalla, caídas, cicatrices, galones y tiempo gastado, leídos de los eventos de la senda | La hora de la cabecera ha avanzado lo que marcaba el reloj de partida | TC-462 |
| 14 | Derrota: fin de la senda | TC-463 [alternativo]: con el guardado de «derrota segura», se ve el fin con resultado y puntuación | TC-463 |
| 15 | Botín (1 de 3) y ascenso (2 atributos por punto) | TC-464: elegir un botín y asignar un punto de ascenso cambia lo que muestra la cabecera o la compañía | TC-464 |
| 16 | Fin de la senda: resultado, día y hora finales, puntuación desglosada (`runScore`, con las horas de margen) y «Otra senda»; y «Continuar» tras recargar | TC-463 comprueba además, en la pantalla de fin, la puntuación desglosada y que «Otra senda» vuelve al inicio de La Senda. TC-470: recargar la página en el mapa y «Continuar» devuelve la misma compañía, día, hora y provisiones | TC-463, TC-470 |
| 17 | Guardado no válido (regla 5) | TC-471 [alternativo]: tres guardados inyectados (texto roto, `version` 2, `configHash` cambiado) muestran su aviso y permiten empezar otra senda | TC-471 |
| 18 | Abandonar, con confirmación | TC-472 [alternativo]: abandonar lleva al fin con resultado «abandono»; cancelar no cambia nada | TC-472 |
| 19 | Tests de Vitest en `apps/client/test/senda.test.ts`: adaptador a `LocalConnectionOptions` (los PV iniciales de la partida son los de la compañía y los atributos de los dos bandos son los de `battleSetup`); sesión sin almacenamiento y con un almacenamiento que lanza al escribir; resolver dos veces la misma batalla no cambia el estado la segunda; `mostValuable()` coincide con `battleReport().mvp.A` en 20 batallas jugadas con `playBattle`; el formato de día y hora de la cabecera en los cambios de franja y de día | En verde, con evidencia | TC-473 (Vitest) |

Limitaciones conocidas de R1, que debes anotar en tu informe y no arreglar: recargar la página durante una batalla la reinicia desde el principio (la batalla retomable es de R2); al raso no hay riesgo porque los malos encuentros son de R2 (`riesgo` llega a 0 y no se muestra).

Historias cubiertas: HU-041 (TC-458, 459, 460), HU-042 (TC-461), HU-043 (TC-462, 463, 473), HU-044 (TC-464), HU-045 (TC-465, 466, 467), HU-047 (TC-468, 469), HU-046 (TC-470, 471, 472).

### Ronda 2 — Senda completa (casos TC-506..TC-529)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Mapa ramificado de tres actos en SVG: tipo de cada parada con icono y texto, caminos con la duración de su marcha, paradas elegibles resaltadas con su hora, franja y luz de llegada, acto actual por su nombre | TC-506: se ve todo el acto y se avanza por un camino; dos paradas elegibles muestran llegadas distintas. TC-507 [alternativo]: una parada no conectada no se puede elegir y explica por qué | TC-506, TC-507 |
| 2 | Campamento: los tres descansos a mitad de precio y sin riesgo, entrenar y seguir de largo | TC-508: acampar muestra su coste, cura, avanza la hora y quita una aflicción a una unidad que la tenía. TC-509 [alternativo]: entrenar exige elegir unidad; «Seguir de largo» no gasta horas ni provisiones | TC-508, TC-509 |
| 3 | Varios días en la cabecera y en el mapa: día 2 y día 3, cuenta atrás del plazo de la senda completa, fondo del mapa según la franja | TC-510: con guardados en tres franjas distintas del día 2, la cabecera muestra el día, la franja y las horas hasta el plazo que da el núcleo | TC-510 |
| 4 | Mercado: reclutas, reliquias, curar, quitar cicatriz y salir | TC-511: comprar descuenta provisiones y el artículo queda vendido. TC-512 [alternativo]: sin provisiones o con la compañía llena, el artículo está desactivado con su motivo | TC-511, TC-512 |
| 5 | Encrucijada: texto del encuentro y opciones con sus efectos y costes; un efecto `azar` muestra su porcentaje | TC-513: elegir una opción aplica sus efectos. TC-514 [alternativo]: una opción que no se puede pagar está desactivada con su motivo, y «El cofre sellado» muestra su probabilidad antes de abrirlo | TC-513, TC-514 |
| 6 | Reliquias en la cabecera agrupadas por clase (reliquias, pactos, maldiciones), con su descripción y, en las maldiciones, cómo quitarlas; elección tras élite y jefe | TC-515: tras elegir una reliquia aparece en su grupo de la cabecera | TC-515 |
| 7 | Oferta de pacto tras élite y jefe: dos reliquias y un pacto, con la ventaja y la contrapartida del pacto a la vista y el aviso de que no se puede quitar | TC-516: aceptar el pacto lo añade al grupo de pactos; la oferta permite elegir una reliquia en su lugar | TC-516 |
| 8 | Ficha de unidad de la compañía: atributos (con reliquias y aflicciones), afinidad de luz y atributo de luz, PV, galones, cicatrices, **aflicciones con las batallas que les quedan y cómo quitarlas**, e historial | TC-517: se abre desde la cabecera y desde el despliegue, y una unidad con una aflicción inyectada la muestra con lo que le queda | TC-517 |
| 9 | Marcha nocturna: el mapa muestra el riesgo de mal encuentro de cada marcha (`arrivals().riesgo`) antes de elegirla. Pantalla de mal encuentro: texto, unidad afectada (`unidadAzar`) y dos opciones con su efecto | TC-518: con el guardado de «mal encuentro» de marcha, elegir una opción aplica su efecto y lleva a la parada de destino. TC-519 [alternativo]: una opción impagable está desactivada con su motivo y la otra se puede elegir | TC-518, TC-519 |
| 10 | Acampar al raso: la pantalla de descansar muestra el riesgo de cada acampada (`restOptions().riesgo`) | TC-520: con el guardado de «mal encuentro» de acampada, tras elegir una opción se vuelve al mapa con el descanso hecho | TC-520 |
| 11 | Mercado: quitar una aflicción (eligiendo unidad y aflicción) y quitar una maldición (eligiéndola) | TC-521: tras pagar, la aflicción desaparece de la ficha y la maldición de la cabecera | TC-521 |
| 12 | Despliegue manual en la zona de despliegue, con «Despliegue automático» como atajo | TC-522: colocar unidades y empezar la batalla con ellas en esas casillas. TC-523 [alternativo]: una casilla fuera de la zona no se acepta | TC-522, TC-523 |
| 13 | Batalla retomable: opción `resume` en `LocalConnection` con el algoritmo de ESP-009 §4.5, y guardado de `{ paradaId, seed, eventos }` tras cada actualización | TC-524 (Vitest): una conexión creada con `resume` y `prepare` desde el registro de otra a medias tiene el mismo `stableHash` de estado, conserva los PV iniciales, y su `eventLog()` continúa el registro; sin `resume`, los tests existentes de `LocalConnection` no cambian. TC-525 [alternativo]: recargar a mitad de batalla la retoma en el mismo punto y con la misma luz | TC-524, TC-525 |
| 14 | Registro de batalla que no vale o no cabe (reglas 5 y 6) | TC-526 [alternativo]: con un registro de otra parada, la batalla empieza de nuevo; con un almacenamiento que lanza al escribir, se avisa y se sigue jugando. La evidencia incluye el tamaño en bytes del registro al terminar una batalla; si pasa de 1 MB, dilo en tu informe | TC-526 |
| 15 | Pantalla previa de élite y de jefe con el nombre y el perfil del rival, modificador de la batalla, luz y ajustes de los dos bandos, y aviso del recargo del plazo | TC-527 | TC-527 |
| 16 | Día perfecto: «Tras la batalla» muestra cómo va el día en curso (batallas ganadas y caídas) y las aflicciones que se pasan; al cruzar un alba con el día perfecto, aviso con las provisiones ganadas; el fin de la senda muestra los días perfectos y si fue senda perfecta | TC-528: con un guardado a una marcha del alba y el día en condiciones, tras marchar aparece el aviso y suben las provisiones | TC-528 |

TC-529 queda de reserva.

Es la ronda más grande de tu carril y la sesión principal la lanza **en dos partes**, cada una con su informe: primero las tareas 1 a 8 (TC-506 a TC-517) y después, sobre la misma rama, las tareas 9 a 16 (TC-518 a TC-528). Las «Notas de esta ronda» dicen qué parte te toca; haz solo esa. Si no puedes terminar tu parte, entrega un informe parcial (BRIEF-COMUN §6) con las tareas hechas confirmadas; el orden de la tabla es el orden de trabajo. La batería E2E completa se lanza al final de cada parte.

Historias cubiertas: HU-042 (TC-506, 507), HU-045 (TC-508, 509, 510), HU-044 (TC-511 a 516), HU-048 (TC-517 a 521), HU-043 (TC-522 a 526), HU-047 (TC-527), HU-046 (TC-528).

### Ronda 3 — Construcción y rejugabilidad (casos TC-554..TC-571)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Enseñanzas en botín y mercado; la ficha de unidad muestra lo aprendido | TC-554: una unidad aprende y la ficha lo muestra. TC-555 [alternativo]: una quinta acción aparece desactivada con su motivo | TC-554, TC-555 |
| 2 | Enseñanzas de luz: en el mercado, el botín y la ficha se ve su efecto con cada luz (de `config.ensenanzas.deLuz`); en la pantalla previa a la batalla, los números que tendrá con la luz de esa batalla (leídos de `runCatalog(ctx, run, pendiente.luz)`) | TC-556: una unidad con una enseñanza de luz inyectada muestra números distintos en una batalla de día y en una de noche | TC-556 |
| 3 | «De noche se ve peor»: la pantalla previa a una batalla nocturna avisa de qué armas de los dos bandos pierden alcance | TC-557 [alternativo]: de noche, una unidad propia con arco muestra el aviso y su alcance reducido; de día, no | TC-557 |
| 4 | Crónica entre sendas en `perfectday.senda.cronica.v1`: mejores puntuaciones, días perfectos y sendas perfectas, epitafios de las unidades muertas y desbloqueos (los de `runUnlocks()` al terminar cada senda) | TC-558: terminar una senda la añade a la crónica. TC-559 [alternativo]: una crónica dañada o sin almacenamiento no rompe la pantalla | TC-558, TC-559 |
| 5 | Compañías desbloqueables: las bloqueadas se ven con lo que hay que hacer para conseguirlas; `createRun` recibe los desbloqueos de la crónica | TC-560: con el desbloqueo en la crónica, «Los Errantes» se puede elegir. TC-561 [alternativo]: sin él, no | TC-560, TC-561 |
| 6 | Selector de ascensión | TC-562: empezar con ascensión 1 la muestra en la cabecera, con el plazo adelantado que da `deadline()`. TC-563 [alternativo]: una ascensión no desbloqueada no se puede elegir | TC-562, TC-563 |
| 7 | Senda del día: entrada en el inicio de La Senda y por `?modo=senda&dia=AAAA-MM-DD`; guarda la mejor puntuación local del día | TC-564: dos entradas el mismo día dan la misma senda. TC-565 [alternativo]: un día no válido juega la de hoy y avisa, como el reto diario | TC-564, TC-565 |
| 8 | Texto para compartir (`shareText`) con botón de copiar | TC-566: el texto copiado es el de `shareText`. TC-567 [alternativo]: sin portapapeles, el texto se muestra para copiarlo a mano | TC-566, TC-567 |
| 9 | Sugerencia del tutorial jugable a quien no ha completado todas las lecciones (`loadCompleted()` frente a `LESSONS`) | TC-568: aparece sin progreso y no aparece con el tutorial completo | TC-568 |
| 10 | Guía «Probarlo tú (La Senda)» en `tests/README.md`, con el formato de «Probarlo tú (Ola 2 del roadmap…)», y test de Vitest de la lógica de la crónica (mejor puntuación, epitafios, desbloqueos acumulados) | Guía escrita, con un apartado para probar el reloj de la senda, la luz y los malos encuentros; test en verde | TC-569 (Vitest) |

TC-570 y TC-571 quedan de reserva.

Historias cubiertas: HU-044 (TC-554, 555), HU-047 (TC-556, 557), HU-046 (TC-558 a 563, 566, 567, 569), HU-041 (TC-564, 565, 568).

## 7. Hecho cuando

Las tareas de tu ronda están en verde, la batería E2E completa pasa (o sus fallos están clasificados según BRIEF-COMUN §6), cada caso tiene su evidencia con capturas, los tests de los demás modos no han cambiado de resultado, y tu informe lleva en «Anexos del carril» la lista de `data-testid` creados.
