---
id: BRIEF-V2-C
type: doc
title: "La Senda v2: encargo del carril C (cliente de La Senda)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, la-senda, cliente, interfaz]
relations:
  refines: [ESP-012]
  related: [ESP-010, ESP-011, BRIEF-V2-COMUN, BRIEF-V2-A, BRIEF-V2-U, BRIEF-V2-N, DEC-054]
---

# BRIEF-V2-C — Carril C: cliente de La Senda

Lee antes [BRIEF-COMUN](BRIEF-COMUN.md). Tu especificación es [[ESP-011]] (pantallas) y [[ESP-012]] §4 (lo que el núcleo te da). Las historias que cubres: HU-041 a HU-053 y HU-060 a HU-069 en su parte de interfaz.

## 1. Tu carril

Llevas las pantallas de La Senda a la versión 2. En R1 **adaptas** la interfaz actual a las reglas nuevas (tramos, Experiencia, plazas, muerte permanente) para que se pueda jugar; en R2 **rehaces** las pantallas con el lenguaje visual nuevo; en R3 pules, haces accesible y escribes la guía de prueba.

**La interfaz no decide reglas** (DEC-079): todo número que pintes sale de `@perfectday/senda` (`arrivals`, `restOptions`, `legalActions`, `slotOffer`, `attrBreakdown`, `previewAscension`, `clockParts`, `battleStretches`, `runScore`…) o del núcleo de reglas (pronóstico, calculadora de daño esperado). Si te falta un dato, es una petición al carril N, no un cálculo en el cliente.

### 1.1 Ficheros de tu carril

| Fichero | Qué hay hoy |
|---|---|
| `apps/client/src/ui/senda/SendaScreen.tsx` | Pantalla raíz: decide qué fase pintar |
| `ui/senda/Inicio.tsx` | `InicioSenda`, `ElegirCompania`, `diaValido` |
| `ui/senda/Cabecera.tsx` | `Cabecera`, `ArcoDelDia` (arco de 24 horas: desaparece) |
| `ui/senda/Mapa.tsx` | `Mapa`, `TIPO_ICONO` (caracteres: desaparecen), `Descansar`, `TarjetaDescanso` |
| `ui/senda/Batalla.tsx` | `Despliegue`, `BatallaSenda` (envuelve a `MatchScreen`), `TrasBatalla` |
| `ui/senda/Fases.tsx` | `Botin`, `Ascenso`, `FinSenda`, `AvisoDia` |
| `ui/senda/Paradas.tsx` | `Opciones`, `Encrucijada`, `Campamento`, `Mercado`, `MalEncuentro` |
| `ui/senda/Compania.tsx` | `ReliquiasCabecera`, `DetallePacto`, `FichaUnidad` |
| `ui/senda/Ensenanzas.tsx`, `Cronica.tsx` | Enseñanzas y crónica |
| `ui/senda.css` | Estilos |
| `apps/client/src/game/senda/format.ts` | `formatHora`, `formatReloj`, `formatDuracion`, `formatEquivalencia` (desaparecen), `FRANJA_TEXTO`, `LUZ_TEXTO`, `LUZ_ICONO`, `ATTR_TEXTO`, `CAUSA_TEXTO`, `motivoTexto` |
| `game/senda/storage.ts` | `SENDA_RUN_KEY` (`…run.v1`), `SENDA_BATALLA_KEY` (`…batalla.v1`), `loadRun`, `saveRun`, registro de batalla |
| `game/senda/cronica.ts`, `session.ts`, `useSenda.ts`, `efectos.ts`, `ensenanzas.ts`, `context.ts` | Crónica, sesión, textos de efectos |
| `apps/client/test/senda.test.ts`, `tests/e2e/ola3-senda-*.spec.ts`, `tests/e2e/senda-fixtures.ts` | Tus tests de v1 (TC-458..473, 506..528, 554..569) |
| `tests/e2e/v2-senda-*.spec.ts` | Nuevos |
| `tests/README.md`, sección «Probarlo tú (La Senda)» | Guía de prueba |

No tocas: `ui/MatchScreen.tsx`, `ui/combate/**`, `board/**` (carril U); `art/**`, `ui/base/**`, `ui/tokens.css`, `game/ayuda.ts`, `main.tsx` (carril A); `packages/**` (carriles N y S).

### 1.2 Lo que usas de otros carriles

| De | Qué | Dónde está su contrato |
|---|---|---|
| A | `Icono`, `Ayuda`, `Retrato`, `Popup`, `Leyenda`, `useLeyenda`, `AYUDA`, `ICONO_ATRIBUTO`, `ICONO_FRANJA`, `ICONO_PARADA`, variables `--pd-*` | [BRIEF-A](BRIEF-A-arte.md) §3.1 |
| U | `MatchScreen` con `header`, `frameColor`, `onUnitInfo` y `avisos`. Las tres últimas están **declaradas desde la fase 0**; U les da comportamiento en U1-01 (`frameColor`), U1-06 (`onUnitInfo`) y U2-01 (`avisos`). En R1 U va antes que tú, así que las dos primeras ya funcionan cuando empiezas; en R2 se te lanza con U ya fusionado en la rama de ronda | ESP-012 §4.5, punto 1; [BRIEF-U](BRIEF-U-combate.md) §2, regla 8 |
| N | Todo `@perfectday/senda`, incluido `typicalRival` (el rival tipo) | ESP-012 §4 |
| Nadie (solo lectura) | `expectedStrike` de `apps/client/src/editor/preview.ts` (la calculadora de daño esperado del editor) y `game/unitSheet.ts` | ESP-012 §4.4, regla 16 |

### 1.3 Lectura obligatoria

ESP-011 entera; ESP-012 §4 y §8; ESP-010 §2.3, §2.4 (tabla «Información que necesita ver el jugador»), §3.2, §4.5, §4.8 y §5; ESP-009 §4.5 (guardado y batalla retomable) y sus «Reglas cerradas» del carril C; `SendaScreen.tsx`, `Batalla.tsx`, `storage.ts`, `cronica.ts` y `tests/e2e/senda-fixtures.ts` enteros.

Puertos de tus E2E: cliente 5191 y servidor 2591 (`PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e`, la batería completa: eres el único carril que ejecuta los E2E de La Senda). URL: `?modo=senda&semilla=<n>&anim=0&ia=0`.

## 2. Reglas cerradas de tu carril

Las de ESP-009 §4.6 («Reglas cerradas por los carriles C y S», puntos de C) siguen valiendo. Además:

1. **Sin horas ni minutos.** Ninguna pantalla enseña una hora. `formatHora`, `formatReloj`, `formatDuracion` y `formatEquivalencia` se borran. Formatos nuevos en `format.ts`: `formatTramos(n)` → «1 tramo», «3 tramos»; `formatMomento(config, reloj)` → «Día 2 · Ocaso · tramo 3»; `formatFranja(config, reloj)` → «Día 2 · Ocaso».
2. **Qué enseña el reloj** (ESP-011 §5.3): las 4 franjas del día y los 10 tramos de la franja actual. Nunca los 40 tramos a la vez.
3. **Previsualización**: el tramo o la franja de llegada sale de `arrivals()[i].reloj` o de `restOptions()[i].hasta`; no lo calculas.
4. **«Experiencia»**, con mayúscula inicial cuando es el nombre del recurso. La palabra «galón» no aparece en ningún texto, `data-testid` ni identificador.
5. **Modo**: el selector de muerte permanente viene activado según `ctx.config.modos.porDefecto`. Textos: «Muerte permanente» y «Sin muerte permanente». El sello usa `ui.recurso.muerte`.
6. **Guardado** (decisión de Miki, ESP-012 §5, tarea 0.7): claves `perfectday.senda.run.v2` y `perfectday.senda.batalla.v2`. Al abrir La Senda, si existe `perfectday.senda.run.v1` o `perfectday.senda.batalla.v1`: bórralas **sin leerlas** y muestra una vez el aviso `data-testid="senda-descartada"`: «Había una senda guardada de una versión anterior y se ha descartado». No se archiva nada en la crónica.
7. **Crónica**: misma clave (`perfectday.senda.cronica.v1`); su `version` interna pasa a 2; cada `EntradaSenda` y cada `Epitafio` ganan `modo: "permanente" | "clasico"`; `parseCronica` acepta la versión 1 y la convierte (entradas sin `modo` → `"clasico"`). La crónica gana además `reliquiasVistas: readonly string[]` (regla 16). La firma de una senda (`firmaSenda`) incluye el modo.
8. **Plazas**: la compra se ofrece en mercado y campamento con lo que diga `legalActions` (acción `comprarPlaza`) y `slotOffer`. En la pantalla de despliegue, el estandarte con candado abre un cuadro informativo sin botón de compra (confirmado por Miki).
9. **Relevo**: es la misma pantalla de despliegue con `pendiente.asalto > 1`; las unidades de `pendiente.bloqueadas` no se pueden elegir.
10. **Batalla retomable por asalto**: el registro de `SENDA_BATALLA_KEY` guarda también el número de asalto; si no coincide con `pendiente.asalto`, se descarta y el asalto empieza de nuevo.
11. **Ficha de unidad**: un solo componente `FichaUnidad` dentro de `Popup`, para propias (con `attrBreakdown`) y rivales (con `rivalCatalog`; sin Experiencia ni historial). En combate se abre con `onUnitInfo` de `MatchScreen`.
12. **Unidades y objetivos elegibles** salen siempre de `legalActions()` (regla de v1).
13. **`data-testid`**: conserva los de v1 que sigan teniendo sentido; los nuevos, en español y con guiones (`reloj-franja-ocaso`, `reloj-tramo-3`, `plaza-4`, `modo-muerte-permanente`, `sello-modo`, `medidor-tramo`, `asalto-2`, `muerta-u3`). Lista completa en tu anexo.
14. **Estilos**: solo variables `--pd-*`; ningún color escrito a mano en `senda.css` salvo transparencias de esas variables.
15. **Textos con números**: los E2E los componen con `sendaCtx().config`, no los escriben a mano.
16. **Reliquias descubiertas** (decisión de Miki): una reliquia, pacto o maldición está «descubierta» si su id está en `cronica.reliquiasVistas`. Se añade (función `anotarVistas(cronica, ids)` en `game/senda/cronica.ts`, que guarda solo si hay ids nuevos) cada vez que el jugador la **ve**: aparece en una opción de botín, de recompensa, de encuentro o de mal encuentro, en un artículo del mercado, o entra en `run.reliquias`. El descubrimiento es para siempre y de todas las sendas. Sin descubrir: solo la silueta de su clase con candado; ni nombre, ni efecto, ni `aria-label` con el nombre («Reliquia sin descubrir»).
17. **Rival tipo** (decisiones de Miki; ESP-012 §4.4, regla 16): en la ficha y en el ascenso, acierto y daño se enseñan contra el rival tipo, que es **siempre un soldado de rango 1**, sea cual sea el rango de la unidad. No lo eliges ni lo construyes: en la ficha es `typicalRival(ctx)`; en el ascenso, `previewAscension(...).rivalTipo` (el mismo valor), para el antes y el después. Los números salen de `expectedStrike` (`apps/client/src/editor/preview.ts`) con los atributos de la unidad (`unitAttrs`, o `attrsAntes` y `attrsDespues`) como atacante y `rivalTipo.attrs` como defensor; «ser acertada», con la primera arma de `rivalTipo.unit` y los papeles cambiados. La pantalla dice quién es componiendo el texto con `rivalTipo.unit.name` y `rivalTipo.rank` («contra un Soldado de rango 1»).
18. **Mercado y descanso son paradas distintas** (decisión de Miki): la pantalla de mercado no tiene panel de descanso; el descanso está en el mapa (al raso) y en el campamento. En la maqueta son dos pantallas: `Mercado` y `Descanso`.
19. **Recibes tu código sin compilar** (solo R1; ESP-012 §6.3.1). R1 es secuencial y vas el último (A → U → N → S → C). El carril N ha cambiado el contrato y **no ha tocado tus ficheros**: `ui/senda/**`, `game/senda/**`, `apps/client/test/senda.test.ts`, `senda-fixtures.ts` y tus E2E usan API eliminada (`galones`, minutos, `formatHora` sobre el reloj, `rival.units`, `recargoPlazo`…) y no compilan; mientras tanto el cliente no carga y ningún E2E pasa. Es el estado esperado, no un fallo de la rama. Tu primera tarea (C1-01) es adaptarlos con la **tabla de migración** de N, que viene en tus «Notas de esta ronda». No desactivas ningún test: al entregar no hay ningún `skip` que no estuviera en v1.
20. **Tus E2E corren contra todo lo demás.** En R1 trabajas ya sobre la pantalla de combate nueva del carril U (está en tu rama desde el principio): adaptas tus E2E a esa disposición en C1-09, sin tocar ficheros de U, y no hay paso de integración aparte. En R2 y R3 hay carriles en paralelo y tu rama se fusiona la última (**integración de C**, ESP-012 §6.3.1, punto 6): la sesión orquestadora trae a tu rama lo de los demás y ejecuta la batería E2E completa; si algo de tus ficheros falla, se te relanza con la salida.
21. **Despliegue propuesto**: la pantalla de despliegue propone las primeras `pendiente.maximo` unidades no bloqueadas en el orden de `run.compania`. Con Los Cazadores (cuatro unidades y 3 plazas) el druida, que es la cuarta, queda en la reserva si el jugador no lo cambia.

## 3. Ronda 1 — Adaptar (TC-620..644)

R1 es secuencial: se te lanza solo y el último, con A, U, N y S ya fusionados en la rama de ronda. Las pantallas conservan su estructura de v1; cambia lo que enseñan. Estado de partida esperado (regla cerrada 19): pasa la verificación de núcleo y simulador del carril S (ESP-012 §10.1); **no** pasan `pnpm typecheck`, `pnpm test` ni `pnpm build` en `apps/client`, ni ningún E2E. Al entregar debes dejar en verde la verificación completa de BRIEF-COMUN §7 y la batería E2E completa: después de ti la rama de ronda se fusiona en `perfectday/senda`, así que no puede quedar nada en rojo. Empieza por C1-01 (sin él nada compila) y deja C1-09 para cuando las pantallas ya estén adaptadas.

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| C1-01 Compilar y adaptar a v2 | `game/senda/**`, `ui/senda/**`, `apps/client/test/senda.test.ts`, `tests/e2e/senda-fixtures.ts` (lo justo para que compile; el resto, en C1-09) | Regla cerrada 19: con la tabla de migración de N, sustituye cada uso de la API eliminada por lo correcto en v2 (no por lo mínimo que compile: lo que enseñaba horas pasa a enseñar tramos con los formatos de la regla 1). Reglas cerradas 1 y 4. `efectos.ts` describe los efectos nuevos (`reloj` en tramos, `experiencia`, `marcha`, `utPorTramo`, `tramosBatalla`, `plazas`, `provisionesBatallaFactor`, `ultimoAliento`). `LUZ_ICONO` y `TIPO_ICONO` dejan de ser caracteres: usan `Icono` con `ICONO_FRANJA` e `ICONO_PARADA` | `pnpm typecheck` y `pnpm --filter @perfectday/client build` en verde; el cliente carga en `?modo=senda`; `grep -rniE "gal[oó]n\|formatHora\|minutos" apps/client/src apps/client/test` vacío | TC-620 (unitario: `formatTramos`, `formatMomento` y la descripción de cada efecto nuevo) |
| C1-02 Guardado v2 | `game/senda/storage.ts`, `cronica.ts`, `useSenda.ts`, `SendaScreen.tsx` | Reglas cerradas 6 y 7 | Una senda v2 se guarda y se continúa; con una clave v1 presente (válida o con basura) se borra, sale el aviso una vez y la crónica no cambia; una crónica v1 se lee y se conserva | TC-621 (continuar v2), TC-622 [alternativo] (clave v1 presente y crónica v1) |
| C1-03 Cabecera | `Cabecera.tsx`, `senda.css` | ESP-011 §5.3. Componente nuevo `RelojTramos` (4 franjas con `Icono` y 10 tramos de la franja actual; propiedad `llegada?: number` para la previsualización). Plazo («quedan N tramos», bandera), vela de la vigilia (N de `vigilia.tramos`; aviso cuando falten 5 o menos), provisiones, plazas («3/6»), sello del modo, reliquias como en v1 y botón de leyenda (`useLeyenda`). Borra `ArcoDelDia` | Los tramos gastados, el actual y los que quedan se distinguen por clase CSS y por `aria-label`; plazo vencido en rojo con el número de refuerzos de `deadlineReinforcements` | TC-623 (reloj en cada franja, con guardados `enTramo`), TC-624 (plazo, vigilia, plazas, sello y reliquias llevadas con su detalle), TC-625 [alternativo] (plazo vencido; sin reliquias; sin almacenamiento) |
| C1-04 Modo de muerte permanente | `Inicio.tsx`, `Fases.tsx` (`FinSenda`), `Cronica.tsx`, `cronica.ts` | ESP-011 §5.10: selector en la elección de compañía, activado por defecto, con su frase; `createRun` recibe `muertePermanente`. Sello en «Continuar», fin, crónica y en el texto de compartir (lo da `shareText`) | Empezar con el selector desactivado crea una senda en modo clásico; el sello se ve en los cuatro sitios | TC-626 (por defecto), TC-627 (modo clásico), TC-628 [alternativo] (con la senda empezada no hay selector) |
| C1-05 Mapa y descansos en tramos | `Mapa.tsx` | Cada camino enseña sus tramos; el detalle de la parada, `formatFranja` de la llegada y su luz; al seleccionar una parada o pasar por un descanso, `RelojTramos` recibe `llegada`. Descansos: tramos, «hasta», cura, precio, riesgo y aviso de «cuenta como un alto» | La luz anunciada coincide con la de la batalla al llegar (guardado inyectado y marcha real) | TC-629, TC-630 [alternativo] (marcha que empieza de noche: aviso con porcentaje y confirmación; descanso sin provisiones) |
| C1-06 Plazas | `Batalla.tsx` (`Despliegue`), `Paradas.tsx` (`Mercado`, `Campamento`) | Despliegue: fila de plazas (compradas, siguiente con precio, vacías), contador, tarjetas «En batalla» y «Reserva» con la propuesta de la regla cerrada 21, aviso de plazas llenas con el texto de ESP-011 §5.6, cuadro informativo del candado. Mercado y campamento: artículo o botón de plaza con confirmación (provisiones antes → después). Campamento con muerte permanente: tarjeta del recluta | Comprar sube el contador de la cabecera y el máximo de la batalla siguiente | TC-631 (desplegar con 3 plazas y 4 unidades), TC-632 (comprar en mercado), TC-633 (comprar y reclutar en campamento), TC-634 [alternativo] (sin provisiones: dice cuánto falta; plazas llenas; máximo de plazas) |
| C1-07 Tras la batalla | `Batalla.tsx` (`TrasBatalla`), `Fases.tsx` (`Botin`) | ESP-011 §5.8, primera parte, con la estructura de v1: UT y tramos gastados (de `batallaResuelta`), Experiencia por unidad con su desglose (eventos `experienciaGanada`), motivo de quien no gana («Desplegada: no llegó a combatir», «Reserva: no participó», «Desánimo»), muertes con epitafio (modo permanente) o caídas (modo clásico). Botín «Experiencia»: solo las unidades que ofrece `legalActions` | Con un guardado de victoria con una muerte: se ve la muerta y la compañía tiene una unidad menos; en una derrota se va al fin | TC-635 (permanente), TC-636 (clásico), TC-637 [alternativo] (derrota; botín Experiencia sin participantes elegibles) |
| C1-08 Medidor del tramo | `Batalla.tsx` (`BatallaSenda`) | En el `header` que pasas a `MatchScreen`: `RelojTramos` compacto, plantilla o nombre del rival y número de unidades, luz, sello del modo y **medidor del tramo**: barra de `ut mod utPerStretch` sobre `utPerStretch` y contador de tramos gastados (`battleStretches` con las UT del estado de la partida). Pasa `frameColor` según la luz (`--pd-alba`, `--pd-dia`, `--pd-ocaso` o `--pd-noche`): la propiedad ya existe en `MatchScreen` y en R1 U ya la pinta (va antes que tú en la cadena) | El medidor avanza al pasar UT y el contador sube al llenarse (partida con «IA juega por mí»); el filete del marco toma el color de la luz | TC-638 |
| C1-09 E2E de v1 y fixtures | `tests/e2e/ola3-senda-*.spec.ts`, `senda-fixtures.ts`, `apps/client/test/senda.test.ts`, `tests/cases/TC-45x…56x` | Adapta los casos de v1 conservando su TC, a las reglas de v2 **y a la pantalla de combate nueva de U** (localizadores de la línea de tiempo, del panel de unidad y de la barra de acciones; BRIEF-U §2, regla 9); marca `obsoleto` los del arco de 24 horas y la equivalencia UT-minutos. Fixtures nuevas de ESP-012 §8.2 (`cronicaCompleta`, `conPlazas`, `enModo`, `enTramo`, `conMuerta`); `inicioFranja` y `enFranja` pasan a tramos; `enBotin(galonesU1)` pasa a `enBotin(experienciaU1)`. **Todas las fixtures inyectan `cronicaCompleta()`** | Batería E2E **completa** en verde (5191 y 2591), salvo los inestables de la línea base; lista de TC adaptados y obsoletos | TC-639 (unitario: cada fixture produce un guardado que `parseRun` acepta) |

TC-640 a TC-644: reserva.

`traces_to` de tus casos: la tabla de ESP-012 §6.5.1 dice a qué historia traza cada uno (en R1: TC-623 a TC-626 y TC-628 a TC-638). TC-008 falla en el cierre de R1 si falta alguno.

## 4. Ronda 2 — Rehacer (TC-710..749)

Dos partes (BRIEF-ORQUESTACION §2.3): parte 1, C2-01 a C2-06; parte 2, C2-07 a C2-12. Se te lanza con N y U de R2 fusionados en la rama de ronda, en paralelo con S. Si tus notas traen rojos heredados (tests tuyos de Vitest que fallan por un cambio de comportamiento de N; ESP-012 §6.3.1, punto 5), empieza por ellos. Referencia visual: la maqueta descrita en ESP-011 §5 y §10 (doce pantallas; mercado y descanso son dos) (si la sesión orquestadora te pasa capturas en las notas, úsalas; mandan los textos de ESP-011).

| Tarea | Ficheros | Qué hacer (sección de ESP-011) | Hecho cuando | Casos |
|---|---|---|---|---|
| C2-01 Mapa | `Mapa.tsx`, `senda.css` | §5.5: grafo con `Icono` grande por parada, «Estás aquí» con `Retrato`, elegibles latiendo, caminos con una marca por tramo, panel de detalle (tipo, tramos, llegada, efecto de la luz por unidad con `Llegada.ajustes`, riesgo, qué ofrece y, en combate, plantilla, unidades por asalto y avisos de `Llegada.rival`), tira de compañía con tarjetas que abren la ficha. Desaparece la lista textual de etapas | — | TC-710, TC-711 (panel de una parada de combate), TC-712 [alternativo] (parada no elegible: explica por qué) |
| C2-02 Ficha de unidad | `Compania.tsx` | §5.2, regla cerrada 11: tres columnas; atributos con `attrBreakdown` (base, fichas de cada ajuste con su origen, efectivo en verde o rojo); tarjetas de acción con daño y acierto contra el rival tipo (regla cerrada 17), coste en UT, «preparada» y mini rejilla de alcance (usa `game/unitSheet.ts` y la calculadora que ya usa la enciclopedia); afinidad por franja; huecos vacíos con su texto; flechas de anterior y siguiente | El valor efectivo de cada atributo es el de `unitAttrs`; el rival tipo que nombra la ficha es el de `typicalRival(ctx)` (un soldado de rango 1, también para una unidad de rango 4) | TC-713 (propia), TC-714 (rival: sin Experiencia ni historial), TC-715 [alternativo] (unidad muerta: se cierra y avisa) |
| C2-03 Inventario de reliquias | `ui/senda/Reliquias.tsx` (nuevo), `Compania.tsx` | §5.4 y regla cerrada 16: tres estantes con todas las de `senda.json` válidas en el modo de la senda (`soloModo`), en tres estados (llevada, descubierta, sin descubrir); `anotarVistas` llamada desde `useSenda` tras cada acción con los ids visibles en `run.pendiente` y en `run.reliquias`; detalle con efecto (`describirEfectoReliquia`), a qué unidades afecta ahora y cómo llega y cómo se quita. Se abre desde la cabecera en cualquier fase | — | TC-716 (tres estados), TC-717 [alternativo] (sin ninguna descubierta; id desconocido en un guardado), TC-743 (una reliquia ofrecida en un botín y no elegida queda descubierta y sigue así en una senda nueva) |
| C2-04 Pantalla previa | `Batalla.tsx` (`Despliegue`) | §5.6 entera: rival por asaltos con `Retrato` y arquetipo, avisos (`superioridad`, `refuerzos`, `fueraDeZona`, `sentencia` con la unidad que la lleva), «si pierdes, la senda termina» y el modo, mini tablero con las casillas reales del rival, plazas, compañía, «¿potenciar o añadir?» (precios de `slotOffer` y de la configuración) | — | TC-718, TC-719 (avisos), TC-720 (potenciar o añadir), TC-721 [alternativo] (ninguna unidad elegida; menos unidades vivas que plazas) |
| C2-05 Relevo y retomar | `Batalla.tsx`, `storage.ts`, `senda-fixtures.ts` | Reglas cerradas 9 y 10; fixture `enRelevo` | Ganar el asalto 1 lleva al relevo con la caída bloqueada; recargar a mitad del asalto 2 lo retoma | TC-722, TC-723 (retomar), TC-724 [alternativo] (unidad bloqueada; registro de otro asalto) |
| C2-06 Ascenso | `Fases.tsx` (`Ascenso`) | §5.7: la unidad entera, las opciones y «qué cambia» con `previewAscension` (atributos, PV y PM) y, para armas y hechizos, daño y acierto de antes y de después contra `previewAscension(...).rivalTipo` (regla cerrada 17); lo que no cambia; «no cambia ninguna de sus acciones» cuando proceda | Los valores previsualizados coinciden con los de la unidad tras confirmar | TC-725, TC-726 (opción que no cambia nada), TC-727 [alternativo] (una sola opción; recargar sin confirmar mantiene el ascenso pendiente) |
| C2-07 Botín y Experiencia | `Fases.tsx`, `Batalla.tsx` | §5.8: una pantalla con la Experiencia arriba (barra con lo que tenía y lo ganado) y el botín abajo (tres cartas con icono y «qué pasaría» por unidad, calculado aplicando la opción a una copia con `applyAction` sin guardarla); el informe de batalla, en un desplegable | — | TC-728, TC-729 (qué pasaría), TC-730 [alternativo] (sin carta elegida no se continúa) |
| C2-08 Mercado, campamento y descanso | `Paradas.tsx`, `Mapa.tsx` | §5.8 y regla cerrada 18 (el mercado no lleva panel de descanso): puestos por categoría con imagen, destinatario y precio; cesta (mete y saca; total y resto; al pagar se aplican las acciones `comprar` en orden, y si una falla se detiene y lo dice); intendencia con la plaza; campamento con descansos, entrenar, plaza y recluta; descanso con una marca por tramo | — | TC-731 (cesta), TC-732 (campamento), TC-733 (descanso), TC-734 [alternativo] (cesta que no alcanza; categoría vacía; descanso que vence el plazo) |
| C2-09 Detalle de reliquia común | `Reliquias.tsx`, `Fases.tsx`, `Paradas.tsx`, `Cabecera.tsx` | El detalle de C2-03 como `Popup` al pulsar una reliquia en botín, mercado y cabecera (las que se ofrecen ya están descubiertas por el hecho de verse) | — | TC-735 |
| C2-10 Encrucijada y mal encuentro | `Paradas.tsx` | §5.11: piel nueva; cada opción con el icono de lo que cuesta o da; costes de tiempo en tramos | — | TC-736, TC-737 [alternativo] (opción no disponible con su motivo) |
| C2-11 Inicio, fin y crónica | `Inicio.tsx`, `Fases.tsx`, `Cronica.tsx` | §5.10 y §5.11: compañías con los `Retrato` de sus unidades y su afinidad; fin con muertas, epitafios y puntuación desglosada con el multiplicador del modo; crónica con retratos y sello | — | TC-738, TC-739, TC-740 [alternativo] (compañía bloqueada: este caso **no** inyecta `cronicaCompleta`) |
| C2-12 Rivales en combate | `Batalla.tsx` (`BatallaSenda`) | `onUnitInfo` abre `FichaUnidad` (propia o rival); `avisos` de `MatchScreen` con «Lleva Sentencia» en la unidad marcada (las dos propiedades ya están implementadas: U de R2 se fusiona antes de lanzarte); cabecera con «asalto N de M» y, si `rival.avisos` incluye `fueraDeZona`, el aviso «Despliega fuera de su zona» | La insignia se ve sobre la unidad marcada y la ficha se abre desde «Ficha completa» | TC-741, TC-742 |

TC-744 a TC-749: reserva.

## 5. Ronda 3 — Pulir (TC-780..799)

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| C3-01 Accesibilidad | `ui/senda/**` | ESP-011 §7 y REQ-099: todo lo pulsable es botón o enlace con foco visible; tooltips con foco; popups con foco atrapado; avisos de error en región de alerta; iconos decorativos ocultos y botones solo-icono con etiqueta; latidos desactivados con movimiento reducido y `anim=0` | Una etapa completa (mapa, despliegue, botín, ascenso, mercado) solo con teclado | TC-780 (teclado), TC-781 (etiquetas y regiones), TC-782 (movimiento reducido), TC-783 [alternativo] (Escape cierra el popup de arriba y no el de debajo) |
| C3-02 Ancho y estados | `senda.css`, `ui/senda/**` | A 1 200 px nada se solapa y la cabecera cabe; repasa los estados «vacío y error» de cada apartado de ESP-011 §5 | Capturas a 1 440 y 1 200 px de cada pantalla | TC-784, TC-785 [alternativo] |
| C3-03 Recorrido completo | `tests/e2e/v2-senda-recorrido.spec.ts` | Con guardados inyectados encadenados: inicio → mapa → previa → relevo → botín → ascenso → mercado → campamento → jefe → fin → crónica, en los dos modos | — | TC-786 (permanente), TC-787 (clásico) |
| C3-04 Guía de prueba | `tests/README.md` | Sustituye la sección «Probarlo tú (La Senda)» por «Probarlo tú (La Senda v2)»: arranque en 5187 y 2587, y los pasos para ver cada cambio (reloj por tramos y medidor, muerte permanente y modo clásico, Experiencia y participación, plazas, plantillas y asaltos, Sentencia, ficha y leyenda, ascenso con previsualización, enseñanzas de rival, fin y crónica), con una semilla recomendada para cada uno | La sesión orquestadora puede seguirla sin más contexto | — |
| C3-05 Enseñanzas de rival | `Fases.tsx`, `Paradas.tsx`, `Ensenanzas.tsx`, `game/senda/ensenanzas.ts` | Carta «Trofeo» en la recompensa de élite y jefe con «Lo llevaba: …» (de `OpcionPendiente.descripcion`); oferta de rival en el mercado marcada como tal; `numerosEntrada` resuelve ids de rival con `rivalCatalog` | — | TC-788, TC-789 [alternativo] (sin unidad con hueco de acción) |

TC-790 a TC-799: reserva.

## 6. Anexos de tu informe

- Lista de `data-testid` nuevos, cambiados y eliminados.
- Lista de TC de v1 adaptados y obsoletos.
- Tamaño máximo medido del registro de batalla en `localStorage` con asaltos (ESP-009 §4.5).
- Datos que te han faltado del núcleo (peticiones al carril N).
