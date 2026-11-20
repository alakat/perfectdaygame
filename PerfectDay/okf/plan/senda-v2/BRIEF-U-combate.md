---
id: BRIEF-V2-U
type: doc
title: "La Senda v2: encargo del carril U (pantalla de partida común)"
status: borrador
tags: [doc, plan, agentes, encargo, la-senda, interfaz, combate]
relations:
  refines: [ESP-012]
  related: [ESP-011, BRIEF-V2-COMUN, BRIEF-V2-A, BRIEF-V2-C, DEC-042, DEC-048, DEC-052, DEC-053]
---

# BRIEF-V2-U — Carril U: pantalla de partida común

Lee antes [BRIEF-COMUN](BRIEF-COMUN.md). Tu especificación es [[ESP-011]] §5.1 (combate), §7 (accesibilidad), REQ-091, REQ-092 y las historias HU-060 y HU-061.

## 1. Tu carril

Rehaces la **presentación** de la pantalla de partida, que comparten todos los modos (práctica, hot-seat, reto diario, tutorial, puzles, en línea y La Senda): línea de tiempo horizontal encima del tablero, tablero centrado con marco, capas de alcance que se distinguen, y paneles con iconos. **No cambias ninguna regla ni el flujo de ningún modo.** Decisión: DEC-077.

Lo específico de La Senda (su cabecera, el medidor del tramo, la luz en el marco) no es tuyo: llega por el contenedor `BatallaSenda` del carril C, a través de las propiedades `header` y `frameColor` de `MatchScreen`.

### 1.1 Ficheros de tu carril

| Fichero | Qué hay hoy |
|---|---|
| `apps/client/src/ui/MatchScreen.tsx` (441 líneas) | Dos columnas: `.columna-tablero` (tablero, barra de coste, acciones) y `.columna-paneles` (`ActivationStack`, pronóstico, ficha, registro). Propiedades opcionales `extraPanel`, `vsAi`, `guide`, `exitLabel`, `header` y, declaradas en la fase 0 sin efecto, `frameColor`, `onUnitInfo` y `avisos` (regla cerrada 8) |
| `apps/client/src/ui/ActivationStack.tsx` | Lista vertical de las 5 próximas entradas de la pila de activación, con fila fantasma ([[DEC-048]]) |
| `apps/client/src/game/stackView.ts` | `nextEntries(state, catalog, n)`: modelo de la pila; lo reutilizas |
| `apps/client/src/ui/BoardView.tsx`, `apps/client/src/board/Board.ts` (682 líneas) | Tablero Phaser. Los resaltados se pintan en `Board.ts` con `fill(h.reach, 0xf2d84b, 0.18, 0)`, `fill(h.move, 0x3d8bff, 0.42, 1)` y `fill(h.target, 0xff3b30, 0.45, 2)`; zona de peligro con `THREAT_COLOR`; colores de bando en `SIDE_COLOR` |
| `apps/client/src/ui/ActionPanel.tsx`, `CostBar.tsx`, `ForecastPanel.tsx`, `UnitSheetPanel.tsx`, `CombatLog.tsx`, `EndScreen.tsx` | Paneles actuales |
| `apps/client/src/ui/combate/Timeline.tsx`, `PanelUnidad.tsx`, `combate.css`; `apps/client/src/game/timeline.ts` | Nuevos (el carril A deja `combate.css` creado y vacío) |
| `apps/client/test/combate.test.ts`, `tests/e2e/v2-combate.spec.ts`, `tests/cases/TC-657..674`, `765..769`, `812..817` | Nuevos |
| `tests/e2e/f2-cliente.spec.ts`, `f3-*.spec.ts`, `f4-*.spec.ts`, `ola1-*.spec.ts`, `ola2-*.spec.ts` | De otros hitos: los tocas **solo** donde tu cambio de disposición rompa un selector, conservando su TC y su intención, y lo listas en tu informe. Cambias cómo se localiza o se pulsa un elemento; **nunca** una línea `expect(...)`, un valor esperado, el título ni el número de tests, y no añades `skip` ni `fixme`: la sesión orquestadora revisa ese diff línea a línea |

No tocas: `ui/senda/**`, `game/senda/**`, `tests/e2e/*-senda-*.spec.ts` y `senda-fixtures.ts` (son de C), `art/**`, `ui/base/**`, `game/ayuda.ts` (son de A), `ui/editor/**`, `apps/client/src/editor/**`, `game/stackView.ts`, `game/forecast.ts`, `game/costBar.ts`, `game/threat.ts`, `game/unitSheet.ts` (sin dueño: los lees y los usas, no los editas), `packages/**`.

### 1.2 Lectura obligatoria

ESP-011 §2, §3.1, §5.1, §6 (fila «Batalla») y §7; `MatchScreen.tsx`, `ActivationStack.tsx`, `game/stackView.ts`, `game/forecast.ts`, `game/costBar.ts`, `game/threat.ts` y la función de resaltados de `Board.ts` enteros; [BRIEF-A](BRIEF-A-arte.md) §3.1 (los componentes que usas); DEC-042, DEC-044, DEC-048, DEC-052, DEC-053, DEC-077.

Puertos de tus E2E: cliente 5192 y servidor 2592. Opciones de URL para acelerar: `anim=0&ia=0`. Tu batería es **todo menos los E2E de La Senda**, que son del carril C y pueden quedar en rojo en la rama de ronda por tu cambio de disposición (ESP-012 §6.3.1): `PD_E2E_CLIENT_PORT=5192 PD_E2E_SERVER_PORT=2592 pnpm e2e $(cd tests/e2e && ls *.spec.ts | grep -v -- '-senda-')`. Cómo queda La Senda sobre tu pantalla lo comprueba y lo adapta C: en R1, que es secuencial, C va después de ti y trabaja ya sobre tu pantalla; en R2 y R3, en su integración.

## 2. Reglas cerradas de tu carril

1. **Mismos datos, otra forma.** La línea de tiempo pinta exactamente las entradas de la pila de activación del núcleo (`nextEntries`); no calcula un orden propio. El número de orden 1 es quien actúa ahora.
2. **Eje en UT relativas a «ahora»** (decisión de Miki): de «+0» a 30 UT más adelante, marcas cada UT y cifras cada 5 («+5», «+10»…). Tooltips y etiquetas accesibles dicen «dentro de N UT (+N)». Lo que cae más allá va a una marca «más tarde» con su UT relativa. El registro de combate no cambia. El eje tiene **dos carriles**: arriba el bando del jugador local (en hot-seat, el bando A) y abajo el otro.
3. **Misma UT, lado a lado** (decisión de Miki): las fichas que coinciden en una UT y un carril se pintan **todas, una al lado de otra**, en orden de actuación, sin solaparse, sin apilarse y sin contador («+2»). Un **corchete hueco** (marco sin relleno, `data-testid="tl-grupo"`) las rodea y baja hasta su marca del eje. El grupo empieza en su UT y crece hacia la derecha; una ficha posterior que quedaría pisada se desplaza lo justo a la derecha y conserva una línea fina hasta su marca. Si el grupo no cabe antes del final del eje, pasa entero a «más tarde».
4. **Ataque preparado**: banda rayada desde la UT de inicio de la preparación hasta la del impacto, con el retrato del atacante en el impacto y el del objetivo superpuesto en pequeño. El inicio, el impacto y el objetivo salen del estado de la partida (la entrada `ataque-preparado` de la pila y la unidad que prepara). Si no puedes obtener la UT de inicio del estado, la banda nace en «ahora» y lo anotas en «Desviaciones».
5. **Capas de alcance** (ESP-011 §5.1): movimiento azul `0x3fb0ff` al 42 % con trama de puntos y borde continuo; alcance naranja `0xff9a3d` al 36 % con rayas a 45° y borde discontinuo; objetivo rojo `0xff4d4d` con retícula de cuatro esquinas que late; peligro magenta `0xe04aa8` con rayas y borde fino. Bajo cada borde de color va una línea oscura más ancha. Una capa de acción visible cada vez, más la de peligro si está activada.
6. **Bando**: compañía o jugador, base ovalada azul `0x5b9bf0`; rival, base en rombo roja `0xee7a6e`. Nunca solo el color.
7. **Sprites siempre**: toda unidad se pinta con `spriteFor(def, unit.unitId)` del carril A (ESP-012 §4.5, punto 2), que nunca devuelve vacío; pasa siempre el id de catálogo como segundo argumento, que es lo que distingue al druida. En `Board.ts` sustituye la llamada de hoy, `artFor(def)`, por esa (`artFor` sigue existiendo sin cambios para el editor: no la uses para pintar). Desaparece la ficha con inicial.
8. **Propiedades nuevas de `MatchScreen`** (ESP-012 §4.5, punto 1): `frameColor?: string` (color del filete del marco; por defecto el acento), `onUnitInfo?: (unitId: string) => void` (si se pasa, «Ficha completa» la llama en lugar de abrir la ficha propia) y `avisos?: Readonly<Record<string, string>>` (insignia con texto sobre unidades marcadas). **Ya están declaradas** en `Props` desde la fase 0, sin efecto: no cambies sus nombres ni sus tipos. Les das comportamiento tú: `frameColor` en U1-01, `onUnitInfo` en U1-06 y `avisos` en U2-01. Sin pasarlas, nada cambia. No cambies las propiedades existentes ni la forma de `Props` de `UnitSheetPanel` (la usa también el editor de unidades).
9. **`data-testid` que se conservan** si existen hoy: `ia-por-mi` y los que usan los E2E de otros modos. Los nuevos empiezan por `tl-` (línea de tiempo), `capa-` (leyenda del tablero) y `accion-`.
10. **Animaciones**: los latidos respetan `prefers-reduced-motion` y `anim=0`.
11. **Sin dependencias nuevas.** Las tramas de Phaser se hacen con las primitivas de `Graphics` (puntos y líneas dentro de la casilla).
12. **La pantalla nueva es la de todos los modos** (DEC-077, confirmada por Miki para partidas normales y en línea): no hay opción `layout` ni disposición antigua; `ActivationStack.tsx` se borra cuando `Timeline` lo sustituye.
13. **«Ataque preparado»**, nunca «ataque cargado».

## 3. Ronda 1 (TC-657..674)

R1 es secuencial (A → U → N → S → C): se te lanza solo, con el carril A ya fusionado en la rama de ronda y **antes** que el carril N, porque necesitas que el cliente compile y N lo deja sin compilar hasta que termina C. Estado de partida esperado: la verificación completa de BRIEF-COMUN §7 y toda la batería E2E en verde (salvo los inestables de la línea base). Al entregar, lo único que puede quedar en rojo son los E2E de La Senda que pasan por tu pantalla.

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| U1-01 Disposición y marco | `MatchScreen.tsx`, `BoardView.tsx`, `combate/combate.css` | Tres columnas: panel de unidad activa (izquierda), tablero con línea de tiempo encima y barra de acciones debajo (centro), pronóstico, leyenda del tablero y registro (derecha). Por debajo de 1 200 px de ancho, los paneles laterales pasan debajo. Marco del tablero: borde oscuro, filete `frameColor` y esquinas doradas. `header`, `guide` y `extraPanel` siguen funcionando. `frameColor` pinta el filete (regla cerrada 8) | A 1 440 y a 1 200 px el centro del tablero está a menos de 8 px del centro de la ventana; el marco es visible | TC-657 (centrado y marco a 1 440; con `frameColor`, el filete toma ese color), TC-658 [alternativo] (a 1 200 y a 1 000 px: paneles debajo, nada se solapa) |
| U1-02 Línea de tiempo | `game/timeline.ts`, `combate/Timeline.tsx` | Modelo puro `timelineModel(state, catalog, ghost): { ahora, fin, fichas, bandas, masTarde }` construido sobre `nextEntries`; componente con eje, carriles, fichas con `Retrato` y número de orden, **grupos de misma UT lado a lado con su corchete** (regla cerrada 3; el modelo devuelve `grupos: { ut, carril, fichas[] }[]` y la posición horizontal ya resuelta de cada ficha), y tooltip (`Ayuda`) por ficha: quién y en qué UT. Pasar por una ficha resalta la unidad en el tablero (`onHover` de hoy). Sustituye a `ActivationStack` en `MatchScreen` | El orden numerado coincide con el de la pila del núcleo en todos los estados de una partida de prueba jugada con la IA (el test recorre cada estado); la línea tiene el ancho del tablero | TC-659 (modelo: orden, UT relativas y posición), TC-660 (E2E: encima del tablero y alineada), TC-661 (tres unidades en la misma UT: las tres fichas son visibles, sus cajas no se solapan y hay un `tl-grupo` que las contiene; y «más tarde»), TC-662 [alternativo] (pila vacía y partida terminada) |
| U1-03 Ataques preparados y fantasma | `game/timeline.ts`, `combate/Timeline.tsx` | Regla cerrada 4. Fantasma de [[DEC-048]]: al pasar por una acción, retrato con borde discontinuo donde quedaría la siguiente activación de la unidad activa y, si el arma tiene preparación, banda fantasma hasta su impacto (reutiliza `timelineFromCost` y `forecast.timeline`, que hoy alimentan `ghost`) | Un ataque preparado se distingue sin leer texto (banda e icono de impacto); el tooltip dice inicio, impacto, objetivo y qué lo anula | TC-663, TC-664 |
| U1-04 Capas de alcance | `board/Board.ts`, `MatchScreen.tsx`, `combate/combate.css` | Regla cerrada 5. Leyenda del tablero siempre visible en la columna derecha, con muestra de cada capa | Captura del tablero pasada a escala de grises: movimiento y alcance se distinguen (el test compara, **dentro de la misma captura** y con `anim=0`, la luminancia media de una casilla de movimiento y de una de alcance conocidas, que deben diferir al menos un 10 %, y la presencia de trama en cada una; no compara contra una imagen guardada ni exige valores exactos de color); relleno del alcance con opacidad de 0,35 o más | TC-665, TC-666 [alternativo] (sin casillas alcanzables y con la zona de peligro superpuesta) |
| U1-05 Unidades en el tablero | `board/Board.ts` | Reglas cerradas 6 y 7. Barra de PV bajo cada unidad, anillo dorado en la activa, insignia de preparación sobre quien tiene un ataque preparado en curso | Ninguna unidad se pinta como ficha con inicial en ningún modo | TC-667 |
| U1-06 Panel de unidad y acciones | `combate/PanelUnidad.tsx`, `ActionPanel.tsx`, `CostBar.tsx` | Panel izquierdo: `Retrato`, nombre, clase y rango, barras de PV y PM, los ocho atributos con `Icono` y `Ayuda` (valor efectivo; la diferencia respecto a la base si el estado de la partida la da), armas, hechizos y apoyo con daño y coste en UT. Barra de acciones: un botón por acción con icono, nombre, coste en UT y una línea de detalle; la no disponible, apagada con el motivo debajo, nunca oculta. Conmutadores de zona de peligro, deshacer e «IA juega por mí». «Ficha completa»: con `onUnitInfo`, llama a esa función con el id de la unidad; sin ella, abre la ficha de hoy | Los ocho atributos tienen icono y tooltip con el texto de `game/ayuda.ts`; una acción sin objetivo está apagada con su motivo | TC-668 (panel de unidad con sus atributos, iconos y ayuda; «Ficha completa» llama a `onUnitInfo` con el id de la unidad), TC-669 [alternativo] (acción no disponible: apagada y con su motivo; «Ficha completa» sobre una unidad que ya ha caído no abre nada ni llama a `onUnitInfo`) |
| U1-07 Pronóstico y registro | `ForecastPanel.tsx`, `CombatLog.tsx` | Iconos por línea del registro; estado vacío del pronóstico («Elige un arma y un objetivo para ver el pronóstico») | — | TC-670 |
| U1-08 Regresión de los demás modos | `tests/e2e/*.spec.ts` de otros hitos (solo selectores; nunca los `*-senda-*`) | Ejecuta tu batería E2E (todo menos La Senda, §1.2). Adapta los selectores que tu disposición rompa, con los límites de §1.1. Aplica el protocolo de ESP-012 §8.4, punto 3, a TC-162 y TC-436 | Tu batería en verde salvo los inestables de la línea base; lista de specs tocados en tu informe, con cada línea cambiada y su motivo; ninguna línea `expect(...)` cambiada | TC-671 (práctica y hot-seat de principio a fin con la pantalla nueva), TC-672 (tutorial y un puzle: la guía y los marcos de casilla objetivo siguen viéndose) |

TC-673 y TC-674: reserva.

`traces_to` de tus casos: la tabla de ESP-012 §6.5.1 (HU-060: TC-659 a TC-664; HU-061: TC-665 a TC-667; HU-062: TC-668 y TC-669). TC-008 falla en el cierre de R1 si falta alguno.

## 4. Ronda 2 (TC-765..769)

Se te lanza al abrir la ronda, en paralelo con el carril N, y se te fusiona en la rama de ronda antes que a N y antes de lanzar al carril C, que usa `avisos` y `onUnitInfo`.

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| U2-01 Ajustes y avisos | Los de R1 | Ajustes que traigan las «Notas de esta ronda», si los hay (las rondas se encadenan: puede no haber ninguno). Propiedad `avisos` de `MatchScreen` (regla cerrada 8): insignia con `Ayuda` sobre cada unidad marcada, en el tablero y en su ficha de la línea de tiempo. La usa el carril C para «lleva Sentencia» | Una unidad marcada enseña la insignia y su texto; sin `avisos`, nada cambia | TC-765, TC-766 [alternativo] (id de unidad que no existe: se ignora) |
| U2-02 Ficha en popup en todos los modos | `MatchScreen.tsx`, `UnitSheetPanel.tsx` | Fuera de La Senda, «Ficha completa» abre el contenido de `UnitSheetPanel` dentro del `Popup` del carril A en lugar de en la columna lateral. Con `onUnitInfo`, se llama a esa función (ya lo hace U1-06). `UnitSheetPanel` conserva su `Props` y sigue incrustada en el editor de unidades | Se abre, se cierra con Escape y devuelve el foco | TC-767 |

## 5. Ronda 3 (TC-812..817)

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| U3-01 Accesibilidad del combate | `MatchScreen.tsx`, `combate/Timeline.tsx`, `ActionPanel.tsx` | Atajos de ESP-011 §7: H leyenda (del carril A), F ficha de la unidad activa, P zona de peligro, Z deshacer, Intro terminar, 1 a 6 acciones; ninguno actúa con el foco en un campo de texto. La línea de tiempo expone una lista ordenada accesible («Orden 4: Goliat rival, ataque preparado, impacta en UT 14 sobre Elvira») y se recorre con el tabulador en orden de actuación. Foco visible en todo lo pulsable; zonas pulsables de 40 × 40 px como mínimo | Una activación completa (mover, atacar, terminar) solo con teclado; la lista accesible coincide con el modelo | TC-812 (teclado), TC-813 (lista accesible), TC-814 [alternativo] (atajos inactivos al escribir en el chat de una partida en línea) |

## 6. Anexos de tu informe

- Lista de `data-testid` nuevos y de los que hayan cambiado.
- Lista de specs E2E de otros hitos que has tocado, con el motivo.
- Propiedades de `MatchScreen` añadidas.
