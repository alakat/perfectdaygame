---
id: ESP-012
type: especificacion
title: "La Senda v2: plan de implementación"
status: vigente
tags: [especificacion, plan, roguelite, ola-3, agentes, carriles, la-senda]
relations:
  depends_on: [ESP-010, ESP-011]
  refines: [ESP-009]
  traces_to: [REQ-075]
  related: [ESP-008, DEC-054, DEC-055, DEC-056, DEC-057, DEC-058, DEC-059, DEC-060, DEC-061, DEC-064, DEC-039, DEC-042, DEC-048]
---

# ESP-012 — La Senda v2: plan de implementación

> Retirado por DEC-137: en todo el documento, el plazo, `reloj.recargo` (salvo su unidad, que pasa a `rivales.unidadDeRelleno`, DEC-142), la vigilia, `refuerzosPlazo`, `deadlineReinforcements` e `inVigil`. Se conserva como historial.


> Cómo se construyen el diseño de juego de [[ESP-010]] y la interfaz de [[ESP-011]]. Está escrito para que lo ejecute una sesión orquestadora con el modelo Opus 5.5 a esfuerzo medio, que lanza agentes Opus por carriles en worktrees, igual que en v1 ([[ESP-009]]). Los encargos de cada carril están en [okf/plan/senda-v2/](senda-v2/INDEX.md). Estado: **vigente, aprobado por Miki el 2026-11-20; implementado**: fase 0 y rondas R1, R2 y R3 cerradas el 2026-11-21 en `perfectday/senda` (fusiones de cierre c99de42, 517c113 y 58451b5), con DEC-082 y DEC-083 por el camino y la calibración final en [[DEC-074]] (desviaciones aceptadas por Miki). Falta la prueba jugando de Miki (§10.3, punto 6).
>
> Regla de lectura: **este documento manda sobre el contrato (§4), los rangos de casos de test (§6.5) y las reglas entre carriles; el encargo de cada carril manda sobre el detalle de sus tareas.** Si se contradicen, el agente no elige: lo anota en «Dudas abiertas».

## 1. Objetivo y alcance

### 1.1 Objetivo

Llevar La Senda de su versión 1 (hecha en tres rondas, [[ESP-009]] §1) a la versión 2 que pide Miki tras su primera partida del 2026-11-20: reglas más claras y más duras, y una interfaz visual.

| Bloque | Qué entra | Fuente |
|---|---|---|
| Reloj por tramos | 40 tramos por día, 10 por franja; las UT de la batalla gastan tramos; sin horas ni minutos | ESP-010 §2 |
| Experiencia | «Galón» pasa a «Experiencia»; solo la gana quien participa; curva 40, 100, 170 y 260 | ESP-010 §3 |
| Rivales | Catálogo de rivales (13 arquetipos, armas, hechizos y apoyos propios), plantillas de encuentro, despliegue rival, asaltos, escalado y ascensiones discretas | ESP-010 §4 |
| Sin retirada y muerte permanente | Perder una batalla termina la senda; modo de muerte permanente elegible al empezar y activado por defecto | ESP-010 §4.7 y §4.8 |
| Plazas de despliegue | 3 iniciales, hasta 6, a 80, 130 y 200 provisiones, en mercado y campamento | ESP-010 §5 |
| Economía y luz v2 | Sumideros, entrenamiento a su precio, afinidades con el crepúsculo a medio día | ESP-010 §2.5, §5.5 y §6 |
| Enseñanzas de rival | Piezas del catálogo de rivales que la compañía aprende como trofeo, en el botín o en el mercado (R3) | ESP-010 §4.9 |
| Simulador | 34 indicadores en los dos modos, políticas «ancho», «alto» y «nocturno», calibración | ESP-010 §8 |
| Interfaz | Lenguaje visual, iconos con ayuda y leyenda, línea de tiempo horizontal, tablero centrado con marco, ficha en popup, ascenso con previsualización, cabecera por franjas y tramos, inventario de reliquias, plazas, botín y mercado visuales, accesibilidad | ESP-011 |

### 1.2 Fuera de alcance

- `packages/rules-core`, `packages/protocol` y `apps/server`: no se tocan. `packages/ai`: no se toca (los evaluadores opcionales de ESP-010 §4.1 están aparcados).
- Mercenario y cualquier unidad temporal; retirada; reloj de 12 casillas (ESP-010 §11, ideas aparcadas).
- Pixel art ([[DEC-019]]): los iconos y sprites siguen siendo recetas en datos ([[DEC-039]]).
- Fusionar `perfectday/senda` en `perfectday/okf-iteracion0`: lo decide Miki al final; el plan termina en la rama de integración.
- Servidor, cuentas o guardado en la nube para La Senda ([[DEC-054]] se mantiene: modo local).

### 1.3 Decisiones

Decisiones firmes de Miki del 2026-11-20, ya incorporadas a ESP-010 y ESP-011:

| Tema | Decisión |
|---|---|
| Derrota | Perder una batalla siempre termina la senda. La retirada (DEC-070 propuesta) queda **rechazada** y no se registra |
| Muerte permanente | Modo elegible al empezar, activado por defecto. Decisión nueva: DEC-080 |
| Reloj | 40 tramos por día, 10 por franja (cuatro franjas iguales). Las UT de la batalla gastan tramos. La unidad se llama «tramo» |
| Experiencia | Fuera la de las desplegadas que no participan y la del botín a cualquiera; el entrenamiento de pago se mantiene. Fuera de una batalla solo se gana experiencia **pagando provisiones**: entrenar en el campamento o una opción de encuentro con coste. Ningún encuentro la regala (§4.4, regla 5) |
| Plazas | 3 iniciales; 80, 130 y 200; permanentes; en mercado y campamento |
| Mercenario | No por ahora |
| Asaltos | Jefes en dos asaltos y oleadas en algunas plantillas: sí |
| Despliegue rival | Puede desplegar fuera de su zona, siempre anunciado en la pantalla previa |
| «Sentencia» | Disponible para más rivales que el jefe final, con tope por batalla, aviso previo e indicador (ESP-010 §4.3) |
| Los Cazadores | Titulares: arquero, asesino y **lancero** (el lancero sustituye al druida). El druida sigue en la compañía como cuarta unidad y empieza en la reserva, porque hay 3 plazas. Desde la primera batalla |
| Duración de una senda | 60–80 minutos, con 5 paradas por acto. Son las 4 etapas del acto más su jefe: `actos[].etapas` ya vale 4 en `senda.json` y **no cambia** (§4.4, regla 17) |
| Enseñanzas de rival | Las armas, hechizos y apoyos rivales que funcionen se pueden aprender ya en v2 (ESP-010 §4.9); entra en R3, tras calibrar los rivales |
| Rival tipo | Siempre un **soldado de rango 1**: una única unidad fija, escrita en datos (`rivales.rivalTipo`), sin escalado por el rango de la unidad del jugador (P-19; §4.4, regla 16) |
| Encuentros con experiencia | Los encuentros que daban experiencia pasan a ser de pago (confirmado; P-20; §4.4, regla 5) |
| Sprites | Sprite por unidad, con el de su clase como respaldo (confirmado; P-21; §4.5, punto 2) |
| Ronda 1 | **Secuencial**, sin carriles en paralelo: N → S → C, con A y U antes. Sin puente de compilación: el carril N no adapta código de otros carriles. Todos los carriles se fusionan en una rama de ronda y `perfectday/senda` recibe una sola fusión por ronda (P-22; DEC-081; §6.3 y §6.3.1) |

Decisiones que la sesión orquestadora registra en `decisions/` en la fase 0 (ficheros escritos a mano, como DEC-054 a DEC-064). `tools/gen_decisiones.py` no toca esos ficheros, pero regenera `decisions/INDEX.md` entero a partir de su frontmatter: por eso la fase 0 amplía antes el script (BRIEF-ORQUESTACION §1.1). Todas nacen con `status: vigente`, salvo DEC-074, que nace `borrador`. Texto de «Decisión» y «Razón»: el de ESP-010 §9 para DEC-065 a DEC-074 y DEC-080; el de esta tabla para DEC-075 a DEC-079 y DEC-081.

| ID | Título | Decisión | Razón | Sustituye o modifica |
|---|---|---|---|---|
| DEC-065 | La Senda: reloj por tramos | ESP-010 §9 | ESP-010 §9 | Sustituye a DEC-055 (pasa a `sustituida`) |
| DEC-066 | La Senda: experiencia por participación | ESP-010 §9 | ESP-010 §9 | Modifica valores de DEC-064 |
| DEC-067 | La Senda: catálogo de rivales en el catálogo derivado | ESP-010 §9 | ESP-010 §9 | Amplía DEC-057 |
| DEC-068 | La Senda: plantillas de encuentro, despliegue rival y asaltos | ESP-010 §9 | ESP-010 §9 | Amplía DEC-059 |
| DEC-069 | La Senda: plazas de despliegue de pago | ESP-010 §9 | ESP-010 §9 | Coherente con DEC-060 |
| DEC-070 | — | **No se registra** (rechazada) | — | — |
| DEC-071 | La Senda: luz v2 | ESP-010 §9 | ESP-010 §9 | Modifica valores de DEC-059 |
| DEC-072 | La Senda: escalado por día y ascensiones discretas | ESP-010 §9 | ESP-010 §9 | Modifica valores de DEC-064 |
| DEC-073 | La Senda: economía v2 y compañías | ESP-010 §9 | ESP-010 §9 | Modifica valores de DEC-064 |
| DEC-074 | La Senda: indicadores de calibración v2 | ESP-010 §9 | ESP-010 §9 | Nace con `status: borrador` (el índice la lista como «propuesta»): hasta el cierre de R3 la calibración vigente es DEC-064. Al cerrar R3 pasa a `vigente` con `supersedes: [DEC-064]` y DEC-064 pasa a `sustituida` |
| DEC-075 | La Senda v2: lenguaje visual | Paleta, tipografías (Pixelify Sans y Atkinson Hyperlegible, empaquetadas en el cliente) e inventario cerrado de iconos de ESP-011 §3 y §4. Todo concepto nuevo exige icono y texto de ayuda | Miki pidió una interfaz mucho más visual, con iconos para todo. Un inventario cerrado evita que cada pantalla invente los suyos | Amplía DEC-039 |
| DEC-076 | Iconos de interfaz en la biblioteca procedural | La biblioteca `apps/client/src/art/library.ts` gana el tipo de entrada `ui` (ids `ui.<grupo>.<nombre>`) y la primitiva de trazado `path`. Sin librería externa de iconos | DEC-019 descartó packs de terceros y DEC-039 fijó el arte como recetas en datos; cuando llegue el pixel art, los mismos ids apuntarán a imágenes | Amplía DEC-039 |
| DEC-077 | Pantalla de partida común rediseñada | La línea de tiempo horizontal sobre el tablero, el tablero centrado con marco y las capas de alcance con color, trama y borde se aplican a la pantalla de partida de todos los modos (práctica, hot-seat, reto diario, tutorial, puzles, en línea y La Senda) | La pantalla es compartida; mantener dos disposiciones duplicaría el coste y Miki pidió los cambios sobre el combate en general. Confirmada por Miki el 2026-11-20 para todas las partidas, normales y en línea | Modifica la presentación de DEC-042 y DEC-048 (sus reglas no cambian) |
| DEC-078 | Detalle en popups y ayuda de fuente única | La ficha de unidad es un único popup para unidades propias y rivales, dentro y fuera del combate, **en todos los modos**. En La Senda es `FichaUnidad` (carril C); en los demás modos, el contenido de `UnitSheetPanel` dentro del `Popup` (carril U, tarea U2-02). El editor de unidades conserva su ficha incrustada. Los textos de ayuda de tooltips y leyenda salen de una sola tabla | Miki pidió poder consultar unidades y reliquias sin cambiar de pantalla | — |
| DEC-079 | La interfaz no recalcula reglas | Desglose de atributos, previsualización de ascenso, llegada de marchas y descansos, precio de plazas y participación los expone `packages/senda`; el cliente solo los pinta | Evita que la interfaz y el núcleo diverjan (la previsualización del ascenso debe coincidir con el resultado) | Coherente con DEC-054 |
| DEC-080 | La Senda: muerte permanente por defecto | ESP-010 §9 | ESP-010 §9 | Sustituye parcialmente a DEC-056 (que sigue vigente como regla del modo clásico y de «perder termina la senda») |
| DEC-081 | La Senda v2: R1 secuencial y rama de ronda | Los carriles de cada ronda se fusionan en una **rama de ronda** (`perfectday/senda2-r<n>`), no en `perfectday/senda`, que recibe **una sola fusión por ronda**, la de cierre, con la verificación completa, la batería E2E y `tests/run_tests.py` en verde. La **ronda 1 es secuencial**, de uno en uno (A → U → N → S → C): cada carril nace de la rama de ronda tal como la dejó el anterior y la entrega con su propia verificación en verde (completa; de núcleo; de núcleo y simulador). **No hay puente de compilación ni cuarentena de tests**: ningún carril adapta, toca ni desactiva código o tests de otro; los rojos intermedios viven solo en la rama de ronda y son los de las tablas de ESP-012 §6.3.1. Las rondas 2 y 3 mantienen carriles en paralelo, con orden de fusión fijo e integración del carril C al final | Decisión de Miki del 2026-11-20 (P-22). En v1 los carriles en paralelo se fusionaban directamente en la rama de integración sobre un contrato que cambiaba. En v2 el carril N elimina API que usan S y C: la alternativa (un puente de compilación con cuarentena) obligaba a N a tocar código ajeno y a desactivar tests. La cadena tarda más (la duración de R1 es la suma de sus cinco carriles), pero cada eslabón se verifica por separado y `perfectday/senda` nunca recibe una ronda a medias | No sustituye ninguna decisión: cambia el procedimiento de v1 (ESP-009), que no tenía decisión registrada. Trazabilidad: ESP-012 §6.3, §6.3.1 y §6.6; BRIEF-ORQUESTACION §2 |

Los títulos de DEC-075 a DEC-079 y de DEC-081 de esta tabla son los definitivos: la sesión orquestadora los registra tal cual.

## 2. Reconciliación ESP-010 ↔ ESP-011

Hecha el 2026-11-20. Regla aplicada: **en reglas y números manda ESP-010; en presentación manda ESP-011**; donde Miki decidió, manda Miki.

### 2.1 Qué se contradecía y cómo queda

| Tema | ESP-010 (primera redacción) | ESP-011 y maqueta (primera redacción) | Queda | Documento que cambió |
|---|---|---|---|---|
| Reloj | 12 campanadas (1-5-1-5); batalla 1, +1 cada 45 UT | 4 franjas por día, una casilla por franja | 40 tramos por día, 10 por franja; batalla 1 tramo por cada 10 UT | Los dos (decisión de Miki) |
| Qué enseña la cabecera | «Tira de 12 campanadas» | Un grupo de 4 casillas por día y la vela del plazo | Las 4 franjas del día y los 10 tramos de la franja actual; bandera del plazo; vela de la vigilia | ESP-011 §5.3; ESP-010 §2.4 |
| Icono del plazo | Bandera; la vela es de la vigilia | Vela | Bandera (plazo) y vela (vigilia) | ESP-011 §4 |
| Marchas | 1 campanada (2 en caminos largos) | 1 o 2 franjas | 2, 3 o 4 tramos (las tres marchas de v1) | Los dos |
| Descansos | Alto 1; acampar lo que falte; menos de 3 es un alto | 1, 3 y 4 franjas; 35, 75 y 100 % | Alto 3 tramos; acampar los que falten; menos de 10 es un alto; 35 y 75 % | Los dos |
| Experiencia | +10 y +5; umbrales 40, 100, 170 y 260 | +2 y +1; umbrales 4 y 9 | Los de ESP-010 | ESP-011 §5.8 y §9; maqueta |
| Plazas | 3 iniciales, hasta 6; 80, 130 y 200; mercado y campamento | 3, hasta 5; 30 y 45; también en la pantalla de despliegue | Las de ESP-010 (confirmadas por Miki); la pantalla de despliegue las enseña pero no las vende (P-04) | ESP-011 §5.6, REQ-097, HU-067; maqueta |
| Mercenario | 25 provisiones | No lo contemplaba | Fuera de v2 | ESP-010 §5 y §11 |
| Rivales | Plantillas de encuentro, 3 a 7 unidades, asaltos | «Patrulla reforzada», 7 unidades, un solo combate | Plantilla con asaltos en la pantalla previa y relevo entre asaltos | ESP-011 §5.1, §5.5 y §5.6; maqueta |
| Retirada | Dos por senda | No la contemplaba | Descartada por Miki: no hay nada que enseñar | ESP-010 §4.7 |
| Muerte permanente | No existía | No existía | Modo por defecto: selector en el inicio, sello en la cabecera, muertes con epitafio, crónica y compartir | ESP-010 §4.8; ESP-011 §5.3, §5.8 y §5.10 |
| Afinidad de luz | +2 y −1 | +1 | +2 en su luz, −1 en la contraria, nada en el crepúsculo (medio día) | ESP-011 §9; maqueta |
| «Batalla larga» y reloj de arena | Reloj de arena hasta la campanada extra | No lo dibujaba | Medidor del tramo en la cabecera de combate | ESP-011 §5.1 |
| Línea de tiempo | — | UT absolutas; las que coinciden se apilan | UT relativas a «ahora»; las que coinciden, lado a lado dentro de un corchete (Miki) | ESP-011 §5.1 |
| Reliquias sin conseguir | — | Enseñan su efecto | Solo silueta hasta descubrirlas (Miki) | ESP-011 §5.4 |
| Sendas guardadas v1 | Se archivan | — | Se borran con un aviso (Miki) | ESP-010 §2.4 |
| Lo que el núcleo expone a la interfaz | Sin contrato | Lista de necesidades (§9) | Contrato de §4 de este documento | ESP-011 §9 |
| Numeración de decisiones | DEC-065 a DEC-074 | «DEC-076 en adelante» | DEC-065 a DEC-081 según §1.3 | Los dos |
| Arte de los arquetipos de rival | No decía nada | «Toda unidad con sprite» | Cada arquetipo declara el sprite de una clase existente | ESP-011 §3.3 |
| Descanso dentro del mercado | No (mapa y campamento) | Panel en «Mercado y descanso» | Mapa y campamento: mercado y descanso son paradas distintas (Miki) | ESP-011 §5.8 |

### 2.2 Cambios en la maqueta

Fuentes de la maqueta: directorio temporal de la sesión, `scratchpad/v2/canvas/project/`; generador en `scratchpad/v2/gen/`. Los cambios se hicieron en el generador con `scratchpad/v2/recon_patch.py` (copia del generador original en `scratchpad/v2/bak-recon/`) y se regeneraron los ficheros. Tras la evaluación del plan (§15), `scratchpad/v2/recon_patch3.py` separó el descanso del mercado (copia previa en `scratchpad/v2/bak-eval1/`). **La maqueta no se ha publicado.**

| Fichero | Cambios |
|---|---|
| Los 9 con cabecera de la senda (`Mapa`, `Ficha`, `Reliquias`, `Plazas`, `Relevo`, `Botin`, `Ascenso`, `Mercado` y, compacta, `Main`) | Reloj: 4 franjas y los 10 tramos de la franja actual; plazo y vela de la vigilia en tramos; plazas «3/6»; sello «Muerte permanente»; «Acabarías en…» al previsualizar |
| `Main.dc.html` (combate) | Línea de tiempo en UT relativas (+0, +6, +11…) con tres rivales en la misma UT (+17) lado a lado dentro de un corchete «mismo momento»; cabecera compacta por tramos; medidor «Tramo: 9 de 10 UT · gastados 0»; sello del modo; Experiencia 85/100; luz de día +2 |
| `Mapa.dc.html` | Caminos de 2, 3 y 4 tramos; llegada en tramos; riesgo de marcha según la regla (solo si empieza de noche); 3 de 6 plazas |
| `Plazas.dc.html` | Rival «Retaguardia» con dos asaltos (4 y 6 unidades de arquetipos); aviso «si pierdes, la senda termina; quien caiga no vuelve»; plazas a 80, 130 y 200 que no se compran aquí; «potenciar o añadir» con recluta y entrenamiento; sin mercenario |
| `Botin.dc.html` | +10 y +5 de Experiencia; «desplegada: no llegó a combatir» y «reserva: no participó»; «38 UT de batalla: 3 tramos gastados»; «ninguna muerte»; vendas al 30 %; 10 provisiones |
| `Mercado.dc.html` | Solo mercado: puestos, plaza a 80 en la intendencia, cesta con la lista de lo elegido y 95 provisiones. **Sin panel de descanso**: un aviso dice «En el mercado no se descansa» y enlaza con `Descanso.dc.html` |
| `Descanso.dc.html` (nuevo) | La pantalla del botón «Descansar» del mapa (al raso) y de la parada de campamento: descansos en tramos (alto 3, hasta el alba 24, hasta el ocaso 4 con aviso de que cuenta como un alto) con previsualización en la cabecera, y lo que añade el campamento (entrenar, plaza, recluta, quitar una aflicción) |
| `Inicio.dc.html` (nuevo) | Elección de compañía (retratos, afinidad, provisiones, 3 plazas; Los Cazadores con reserva) y panel destacado «Muerte permanente», activado por defecto, con interruptor y botón de empezar que repite el modo |
| `Relevo.dc.html` (nuevo) | Pantalla previa del asalto 2: supervivientes con sus PV y refuerzos, unidad caída bloqueada, relevo desde la reserva dentro de las plazas y «qué se arrastra entre asaltos» |
| `Reliquias.dc.html` | Tres estados: llevada, descubierta y sin descubrir (silueta con candado, sin nombre ni efecto) |
| `Ficha.dc.html`, `Reliquias.dc.html`, `Ascenso.dc.html` | Experiencia 85/100; afinidad +2; reliquias de tiempo y «Cuerno de guerra» con los textos nuevos |
| `Leyenda.dc.html` | Iconos nuevos: tramo, plazo (bandera), vela de la vigilia, asalto y muerte permanente; textos de franja con sus tramos |
| `canvas.json` | Notas de cada pantalla actualizadas: lo reconciliado y las preguntas que siguen abiertas |

La maqueta tiene 12 pantallas en cuatro filas (`canvas.json`: «Combate», «La senda», «Inicio y asaltos» y «Tras la batalla y paradas»).

## 3. Decisiones pendientes de Miki

Estado al 2026-11-20: P-03 a P-10, P-14 a P-16 y P-19 a P-22 están **resueltas** por Miki (y P-12 y P-13, que ya no figuran). Quedan abiertas solo P-01 (aprobación) y los valores de partida (P-02, P-11, P-17 y P-18). El plan adopta la **opción por defecto** de cada pregunta abierta. Ninguna tarea queda bloqueada: si Miki elige la alternativa, la última columna dice qué hacer. La sesión orquestadora presenta esta tabla a Miki en la fase 0 (tarea 0.1) y anota las respuestas en «Notas de esta ronda» de los carriles afectados.

| N.º | Pregunta | Opción por defecto | Si Miki elige otra cosa |
|---|---|---|---|
| P-01 | ¿Aprueba ESP-010, ESP-011 y ESP-012 y que DEC-065 a DEC-081 (sin la 070) pasen a vigentes? | Sí | No se lanza ningún carril; se corrigen los documentos |
| P-02 | ¿Valores de partida del reloj: 10 UT por tramo, marchas 2, 3 y 4, alto 3, plazo en el tramo 130? | Sí | Son números de `senda.json`: el carril N usa los que diga Miki en su tarea N1-03 y el carril S los calibra igual. Ningún test fija esos números (§8.1) |
| P-03 | ¿La línea de tiempo en UT absolutas o relativas a «ahora»? | **RESUELTA por Miki (2026-11-20).** Relativas (+0, +3, +8…) | — |
| P-04 | ¿Se pueden comprar plazas justo antes de la batalla? | **RESUELTA por Miki (2026-11-20).** No: solo en mercado y campamento | — |
| P-05 | ¿«Ataque preparado» o «ataque cargado» en pantalla? | **RESUELTA por Miki (2026-11-20).** «Ataque preparado» | — |
| P-06 | ¿La nueva pantalla de combate se aplica a todas las partidas (DEC-077)? | **RESUELTA por Miki (2026-11-20).** Sí, a todas: normales y en línea | — |
| P-07 | ¿Las reliquias que aún no se tienen enseñan su efecto? | **RESUELTA por Miki (2026-11-20).** Solo silueta hasta descubrirlas; vista una vez en cualquier senda, revelada para siempre (tareas C2-03 y C2-09) | — |
| P-08 | ¿Panel de descanso también dentro del mercado? | **RESUELTA por Miki (2026-11-20).** No: mercado y descanso son paradas distintas; en el mercado no se descansa | — |
| P-09 | ¿El ascenso compara contra el rival tipo o contra el próximo rival conocido? | **RESUELTA por Miki (2026-11-20).** Rival tipo | — |
| P-10 | ¿Iconos y sprites por código o pixel art ya? | **RESUELTA por Miki (2026-11-20).** SVG propio ahora; pixel art en una entrega posterior | — |
| P-11 | Sin muerte permanente, ¿la unidad que cae habiendo participado gana experiencia? | Sí | Carril N, tarea N1-05: `resolveBattle` excluye a las caídas; cambia un `it` de TC-587 |
| P-14 | ¿Qué pasa con las sendas guardadas en formato v1? | **RESUELTA por Miki (2026-11-20).** Se borran sin más, con un aviso breve; no se archivan | — |
| P-15 | ¿Los desbloqueos y las ascensiones se consiguen también sin muerte permanente? | **RESUELTA por Miki (2026-11-20).** Sí: el modo clásico cuenta igual para los desbloqueos | — |
| P-16 | ¿Miki prueba al final de cada ronda o se encadenan las tres como en v1? | **RESUELTA por Miki (2026-11-20).** Se encadenan R1, R2 y R3 sin parar; Miki prueba al final. La sesión orquestadora solo se detiene ante un bloqueo, un fallo de verificación que no pueda resolver o una calibración que no converge | — |
| P-17 | ¿Multiplicador de puntuación de la muerte permanente (× 1,5)? | Sí | Es un número de `senda.json` (`modos.muertePermanente.multPuntuacion`) |
| P-18 | Prioridad e iteración de REQ-076 a REQ-099 en el generador de requisitos | `should`, iteración 2, como REQ-075 | La sesión orquestadora cambia los valores en `tools/gen_requisitos.py` **y pone la misma iteración en `HITOS["S2"]` de `tools/gen_hu.py`** (su cuarto valor: `gen_hu.py` falla en un `assert` si un requisito de una historia no es de la iteración de su hito), y regenera los dos |
| P-19 | ¿Qué unidad es el «rival tipo» (§4.4, regla 16)? | **RESUELTA por Miki (2026-11-20).** Siempre un soldado de rango 1: una única unidad fija, en datos (`rivales.rivalTipo: "unit.soldier"`), sin escalado por el rango de la unidad del jugador. No hay lista por rango ni cambia en R2 | — |
| P-20 | Los encuentros que daban experiencia sin combatir, ¿pasan a ser de pago? | **RESUELTA por Miki (2026-11-20).** Sí: fuera de una batalla la experiencia solo se compra (§4.4, regla 5; tarea N1-05) | — |
| P-21 | ¿Sprite por clase o por unidad? | **RESUELTA por Miki (2026-11-20).** Por unidad, con el sprite de su clase como respaldo (§4.5, punto 2) | — |
| P-22 | ¿Carriles en paralelo en la ronda 1? | **RESUELTA por Miki (2026-11-20).** No: R1 es secuencial (N → S → C, con A y U antes) y sin puente de compilación; R2 y R3 mantienen el paralelo (§6.3) | — |

## 4. Contrato v2

Parte del contrato de [[ESP-009]] §3, que es el del código actual (`packages/content/src/senda.ts` y `packages/senda/src/types.ts`). Aquí solo está **lo que cambia, se añade o se quita**; todo lo demás sigue como en ESP-009 §3 y en el código. El carril N lo implementa entero en la ronda 1 (tipos y esquema completos, aunque parte del comportamiento llegue en R2: lo no implementado devuelve `{ ok: false, code: "NO_DISPONIBLE" }` o su valor neutro, nunca lanza). Ampliar (añadir) está permitido si se anota en el informe; cambiar o quitar exige avisar antes a la sesión orquestadora.

Unidad de tiempo de los datos y del estado: el **tramo**. `reloj` y todo campo llamado `tramos` son tramos; `RunState.reloj` cuenta los tramos transcurridos desde el alba del día 1 (0 al empezar). No queda ningún campo en minutos.

### 4.1 Datos (`packages/content/src/senda.ts`, `packages/content/data/senda.json`)

```ts
export type ModoSenda = "permanente" | "clasico";
export type DespliegueRival = "zona" | "flancos" | "dosBordes" | "adelantado";

export interface SendaConfig {
  readonly version: 2;                                   // antes 1
  readonly reloj: {
    /** Tramos de cada franja. El día tiene 4 × tramosPorFranja tramos. Valor de partida 10. */
    readonly tramosPorFranja: number;
    /** Siempre 4 entradas, en este orden: alba (crepusculo), dia (dia), ocaso (crepusculo), noche (noche). Sin `desde`. */
    readonly franjas: readonly { readonly id: Franja; readonly luz: Luz }[];
    /** UT del reloj de partida que gastan un tramo en batalla. Valor de partida 10. Sustituye a minutosPorUT. */
    readonly utPorTramo: number;
    readonly utPorTramoMin: number;                      // 3: suelo tras reliquias
    readonly tramosMinBatalla: number;                   // 1
    readonly marchas: readonly number[];                 // [2, 3, 4]
    readonly marchaMin: number;                          // 1
    readonly plazo: number;                              // 130
    /** Pasado el plazo: 1 unidad `unidad` de rango 1 por cada `tramosPorUnidad` tramos de retraso empezados, hasta `maxUnidades`. */
    readonly recargo: { readonly tramosPorUnidad: number; readonly maxUnidades: number; readonly unidad: string }; // 6, 3, "unit.rival_morralla"
    readonly vigilia: { readonly tramos: number; readonly afliccion: string };            // 40, "agotamiento"
    readonly diaPerfecto: { readonly batallas: number; readonly maxBajas: number; readonly provisiones: number }; // 2, 1, 5
  };
  readonly luz: {
    readonly reglas: Readonly<Record<Afinidad, readonly AjusteLuz[]>>;                    // sin cambios de forma
    readonly porUnidad: Readonly<Record<string, AfinidadDef>>;                            // incluye los arquetipos de rival
    readonly porClase: Readonly<Record<string, AfinidadDef>>;
    readonly alcanceNoche: { readonly desde: number; readonly delta: number };
    readonly botinNoche: number;                         // 0.25: fracción extra de provisiones por batalla ganada de noche
    // se elimina pesoNocturnoRival
  };
  readonly modos: {
    readonly porDefecto: ModoSenda;                      // "permanente"
    readonly muertePermanente: {
      readonly multPuntuacion: number;                   // 1.5
      readonly reclutaEnCampamento: number;              // 1 (0 = no ofrece); número para que una ascensión lo pueda fijar
      readonly reclutasMinMercado: number;               // 2
    };
  };
  readonly compania: {
    readonly max: number;                                // 6
    readonly plazasIniciales: number;                    // 3
    readonly plazasMax: number;                          // 6
    readonly plazasMin: number;                          // 2: suelo tras maldiciones
    /** Precio de la plaza plazasIniciales+1, +2…; longitud = plazasMax − plazasIniciales. [80, 130, 200]. */
    readonly preciosPlaza: readonly number[];
    readonly multPrecioPlaza: number;                    // 1; la ascensión 4 lo sube
    readonly maxPorClase: number; readonly maxHeroes: number; readonly rangoHeroe: number; readonly provisionesBase: number;
    // se elimina despliegueMax
  };
  /** Sustituye a `galones`. */
  readonly experiencia: {
    readonly porBatalla: number; readonly masValiosa: number; readonly elite: number; readonly jefe: number; // 10, 5, 5, 10
    readonly umbrales: Readonly<Record<string, number>>;                                  // {"2":40,"3":100,"4":170,"5":260}
    /** Si true, también participa la unidad cuyo apoyo cubrió a una aliada en un golpe (ESP-010 §3.2). R1: false. */
    readonly participaApoyo: boolean;
  };
  readonly rivales: {
    readonly presupuestoBase: number; readonly presupuestoPorParada: number;              // 22, 2
    readonly escaladoPorDia: number;                     // 0.05 por cada alba pasada desde el día 2
    readonly unidadesMin: readonly number[];             // por acto: [3, 3, 4]
    readonly unidadesMax: readonly number[];             // por acto: [5, 6, 7]
    readonly maxPorClase: number;
    /** Catálogo de rivales (DEC-067): entradas con la forma del catálogo del juego (los esquemas de schema.ts).
     *  Ids con prefijo `unit.rival_`, `weapon.rival_`, `spell.rival_`, `support.rival_`, `state.senda_`. */
    readonly catalogo: {
      readonly units: Readonly<Record<string, Unit>>; readonly weapons: Readonly<Record<string, Weapon>>;
      readonly spells: Readonly<Record<string, Spell>>; readonly supports: Readonly<Record<string, Support>>;
      readonly states: Readonly<Record<string, StateDef>>;
    };
    readonly plantillas: readonly PlantillaDef[];
    /** Efectos estructurales de las ascensiones, como números (§4.4, regla 18). En la ascensión 0 y en R1 valen su neutro. */
    readonly unidadesExtra: {                             // unidades añadidas al primer asalto, por tipo de plantilla y acto
      readonly batalla: readonly number[];                // [0, 0, 0]; la ascensión 6 suma 1 al acto 3
      readonly elite: readonly number[];                  // [0, 0, 0]; la ascensión 2 suma 1 a cada acto
      readonly jefe: readonly number[];                   // [0, 0, 0]; vale también para el jefe final; la ascensión 2 suma 1 a cada acto
    };
    readonly rangoMin: readonly number[];                 // por acto: [1, 1, 1]; rango mínimo de núcleo y relleno; la ascensión 7 suma 1 al acto 1
    readonly jefes: { readonly rangoExtra: number };      // 1. Se elimina unidadExtraAscension: pasa a unidadesExtra.jefe
    /** Solo los dos números de la ascensión 5; la composición del jefe final está en su plantilla. 0 y 0. */
    readonly jefeFinal: { readonly asaltosExtra: number; readonly rangoGuardiaExtra: number };
    /** Rival tipo (§4.4, regla 16; decisión de Miki): id de la única unidad de rivalCatalog contra la que compara la
     *  interfaz, siempre a rango 1. Valor: "unit.soldier". No cambia en R2 ni lo calibra el carril S. */
    readonly rivalTipo: string;
    /** spellId es siempre "spell.rival_sentencia". R1: el hechizo aún no está en `catalogo.spells` y los cuatro números valen 0.
     *  R2 (N2-08): 1, 2, 0.25 y 0.15. */
    readonly sentencia: { readonly spellId: string; readonly maxPorBatalla: number; readonly maxJefeFinal: number;
                          readonly probElite: number; readonly probBatalla: number };
    /** Enseñanzas de rival (ESP-010 §4.9, R3): piezas de `catalogo` que la compañía puede aprender. `recargo` se suma al precio de su tipo. */
    readonly ensenables: readonly { readonly id: string; readonly tipo: TipoEnsenanza; readonly recargo: number }[];
    readonly ensenanzaDeRival: { readonly probBotin: number; readonly actoMercado: number };   // 0.5 y 2
    // se eliminan multElite, candidatos, perfilBatalla, nombreBatalla, reglas, elites, jefes.mult y el jefeFinal de v1 (name, profileId, mult, units): pasan a `plantillas`
  };
  readonly caidas: { /* sin cambios de forma; rige solo en el modo clásico */ };
  readonly economia: { /* como en v1 */ };
  readonly descansos: {
    readonly multPrecio: number;
    readonly alto: { readonly tramos: number; readonly cura: number; readonly costePorUnidad: number };       // 3
    /** Una acampada de menos de `minimoTramos` cuenta como un alto. hastaAlba y hastaOcaso desaparecen: son el inicio de esas franjas. */
    readonly acampar: { readonly cura: number; readonly costePorUnidad: number; readonly minimoTramos: number }; // 10
    readonly campamento: { readonly factorCoste: number; readonly quitaAflicciones: number;
      readonly entrenar: { readonly tramos: number; readonly coste: number; readonly experiencia: number } };   // 3, 8, 10
  };
  /** Sprite de las unidades del catálogo base que no declaran `spriteId` (§4.5, punto 2). Partida: { "unit.druid": "sprite.druid.1" }. */
  readonly sprites: Readonly<Record<string, string>>;
  readonly puntuacion: Readonly<Record<"batalla" | "elite" | "jefe" | "diaPerfecto" | "tramoDeMargen" | "tramosDeMargenMax"
    | "unidadViva" | "cicatriz" | "maldicion" | "muerte" | "plazaSinComprar", number>>;   // tramoDeMargen 9, max 40, plazaSinComprar 50
  // sin cambios de forma: companias, actos, generador, botin, recompensaElite, recompensaJefe, mercado, reliquias,
  // aflicciones, encuentros, malosEncuentros, modificadores, ensenanzas, nombres, ascensiones, desbloqueos
}

export interface PlantillaDef {
  readonly id: string; readonly name: string; readonly description: string;
  readonly tipo: "batalla" | "elite" | "jefe" | "jefeFinal";
  readonly familia?: string;                             // obligatoria en las de tipo "jefe": id de la élite de la que deriva (§4.4, regla 18)
  readonly profileId: string;                            // perfil de IA de packages/ai
  readonly actos: readonly number[];                     // actos (desde 1) en los que puede salir
  readonly luces: readonly Luz[];                        // luces con las que puede salir
  readonly peso: number;                                 // peso en el sorteo; 0 = no se sortea
  readonly mult: number;                                 // multiplicador del presupuesto (batalla 1, élite 1.2, jefe 1.3, jefe final 1.5)
  readonly mapas?: readonly string[];                    // ids de mapa válidos; sin él, cualquiera
  readonly asaltos: readonly AsaltoDef[];                // de 1 a 3: 1 o 2 en general; 3 solo en «Columna» y en el jefe final (el tercero, con `extra: true`)
}
export interface AsaltoDef {
  readonly nombre: string;
  readonly fraccion: number;                             // parte del presupuesto de la parada; las de los asaltos sin `extra` suman 1
  readonly nucleo: readonly NucleoRef[];                 // obligatorias; rank 0 = «rango máximo del acto»
  readonly cantera: readonly string[];                   // ids para rellenar hasta el presupuesto; [] = sin relleno
  readonly despliegue: DespliegueRival;
  readonly ajustes?: readonly EfectoModificador[];       // «atrincherados»: +2 DEF y −1 MOV al bando rival
  readonly arrastraSupervivientes: boolean;              // las rivales vivas del asalto anterior entran con sus PV
  /** Solo en la plantilla "jefeFinal" y solo en sus últimos asaltos: no se juega salvo que `rivales.jefeFinal.asaltosExtra`
   *  lo active (ascensión 5). Su `fraccion` es presupuesto añadido y no entra en la suma (§4.4, regla 18). */
  readonly extra?: boolean;
}
/** Unidad de núcleo. `guardia: true` (solo en la plantilla "jefeFinal") la marca como guardia: `jefeFinal.rangoGuardiaExtra` le sube el rango. */
export interface NucleoRef extends UnidadRef { readonly guardia?: boolean }
export interface ReliquiaDef { /* … */ readonly iconId?: string; readonly soloModo?: ModoSenda;
  readonly familia: "atributos" | "curacion" | "economia" | "experiencia" | "luz" | "reloj" | "plazas" }
// Todas las *Def con nombre visible ganan `iconId?: string` (id `ui.*` de la biblioteca de arte).
```

Vocabulario de efectos (uniones cerradas por `kind`), cambios:

```ts
// Efecto
| { kind: "reloj"; tramos: number }                                        // antes minutos
| { kind: "experiencia"; cantidad: number; a: "elegida" | "todas" }        // antes "galones"
| { kind: "marchaSiguiente"; factor: number }                              // sin cambios (redondeo hacia arriba, mínimo marchaMin)
// EfectoAfliccion
| { kind: "sinExperiencia" }                                               // antes "sinGalones"
// EfectoReliquia: se eliminan "galonesMasValiosa" y "minutosPorUT"; "marcha" cambia de forma
| { kind: "experienciaMasValiosa"; cantidad: number }
| { kind: "marcha"; tramos: number; factor: number }                       // tramos = ceil((base + tramos) × factor); neutro: 0 y 1
| { kind: "utPorTramo"; delta: number }                                    // Reloj del coloso: −5
| { kind: "tramosBatalla"; gratis: number; extra: number }                 // Clepsidra: gratis 1; Arena espesa: extra 1
| { kind: "plazas"; delta: number; solo?: "jefe" }                         // Cuerno de llamada: +1 solo jefes; Leva forzosa: +1; Filas rotas: −1
| { kind: "provisionesBatallaFactor"; factor: number }                     // Leva forzosa: 0.7
| { kind: "ultimoAliento" }                                                // muerte permanente: la primera baja de cada batalla ganada sobrevive con 1 PV
// EfectoModificador "refuerzo": la unidad sale de reloj.recargo.unidad (morralla), no «la más barata del catálogo»
// DesbloqueoDef.hito "victoria": se añade `batallasConLuz?: { luces: Luz[]; minimo: number }` (Los Noctámbulos: noche o crepúsculo, 6)
```

`parseSendaConfig` valida, además de lo de ESP-009 §3.1: `version === 2`; `reloj.franjas` con exactamente las cuatro franjas en su orden; los campos numéricos de `reloj`, enumerados: `tramosPorFranja`, `utPorTramo`, `utPorTramoMin`, `marchaMin`, `plazo`, cada elemento de `marchas`, `recargo.tramosPorUnidad`, `vigilia.tramos`, `diaPerfecto.batallas` y `diaPerfecto.provisiones`, enteros y mayores que 0; `tramosMinBatalla`, `recargo.maxUnidades` y `diaPerfecto.maxBajas`, enteros y mayores o iguales que 0 (`franjas`, `recargo.unidad` y `vigilia.afliccion` no son números: se validan por su forma, y `recargo.unidad` como las unidades de plantilla); `preciosPlaza.length === plazasMax − plazasIniciales`; `unidadesMin` y `unidadesMax` con una entrada por acto y `min <= max`; en cada plantilla, `asaltos` con 1, 2 o 3 elementos, fracciones de los asaltos sin `extra` que suman 1 (± 0,001), `extra` solo en la plantilla `jefeFinal`, solo en sus últimos asaltos y con `fraccion` entre 0 (excluido) y 1, al menos un asalto sin `extra`, `guardia` solo en núcleos de la plantilla `jefeFinal`, un núcleo por asalto que no supere `unidadesMax` del menor de sus actos, como mucho una unidad de núcleo con `rank` mayor o igual que `compania.rangoHeroe` en toda la plantilla, actos existentes y toda unidad de `nucleo` y `cantera` presente en `rivales.catalogo.units` o citada para comprobarla contra el catálogo base en `createRun`; **para cada acto y cada luz, al menos 4 plantillas de tipo `batalla` y al menos 1 de tipo `elite`** (en los dos recuentos solo cuentan las de `peso` mayor que 0: una plantilla con `peso: 0` no se sortea y no cuenta para ningún mínimo); **jefes**: toda plantilla `jefe` lleva `familia` no vacía (las demás no la llevan), hay al menos tantas familias distintas como actos menos uno, y **cada familia tiene, para cada acto que no sea el último y para cada luz, al menos 1 plantilla `jefe` con `peso` mayor que 0** (así el jefe de un acto existe llegue la compañía con la luz que llegue, y el del acto 2 puede ser de otra élite); exactamente una plantilla `jefeFinal`, válida en el último acto y en las tres luces; `unidadesExtra.batalla`, `.elite` y `.jefe` y `rangoMin` con una entrada por acto, enteros, mayores o iguales que 0 los primeros y que 1 el último; `jefeFinal.asaltosExtra` y `jefeFinal.rangoGuardiaExtra` enteros mayores o iguales que 0, y `asaltosExtra` no mayor que el número de asaltos `extra` de la plantilla `jefeFinal`; ningún id de `rivales.catalogo` sin su prefijo; `soloModo` válido; `rivales.rivalTipo` no vacío (que exista en el catálogo se comprueba en `createRun`, como las unidades de plantilla); si `rivales.sentencia.spellId` no está en `rivales.catalogo.spells`, los cuatro números de `sentencia` deben valer 0 (así R1 es válida sin el hechizo); y **toda opción de `encuentros` o de `malosEncuentros` con un efecto `experiencia` debe llevar `coste.provisiones > 0`** (§4.4, regla 5). Sigue valiendo la regla de v1 de que toda ruta de `ascensiones` apunta a un número de la configuración: por eso N1-01 convierte las ascensiones de v1 a rutas que existen en v2. Las plantillas de ESP-010 §4.4 cumplen el mínimo de 4 por acto y luz (acto 1: 4 de día, 5 en el crepúsculo y 4 de noche, con «Pinza» desde el acto 1). Que el catálogo de rivales cumpla el esquema del catálogo y los límites de balance lo comprueba `validateRunCatalog` (como en v1, DEC-057) dentro de `createRun` (`CONFIG_INVALIDA`).

### 4.2 Estado (`packages/senda/src/types.ts`)

```ts
export interface RunUnit { /* … */ readonly experiencia: number; }             // antes `galones`
export interface Camino { readonly a: string; readonly tramos: number }        // antes `minutos`
export interface Parada { /* … */ readonly entrada: number | null }            // tramos de la marcha de entrada al acto

export interface AjusteAtributo { readonly attr: Attr; readonly delta: number;
  readonly causa: "afinidad" | "reliquia" | "afliccion" | "vigilia" | "modificador" | "cicatriz" | "rango";
  readonly origen: string | null }                                             // id de la reliquia, aflicción, modificador o cicatriz; null en afinidad, vigilia y rango

export interface UnidadRival { readonly unitId: string; readonly rank: number; readonly sentencia: boolean }
export interface AsaltoPendiente { readonly nombre: string; readonly despliegue: DespliegueRival; readonly units: readonly UnidadRival[] }
export interface RivalPendiente {
  readonly name: string; readonly profileId: string;
  readonly plantillaId: string;
  readonly presupuesto: number;                    // ya con multiplicador de plantilla y escalado por día
  readonly refuerzosPlazo: number;                 // unidades de refuerzo por el plazo, ya incluidas en el primer asalto; sustituye a recargoPlazo
  readonly asaltos: readonly AsaltoPendiente[];    // sustituye a `units`
  readonly avisos: readonly ("sentencia" | "fueraDeZona" | "refuerzos" | "superioridad")[];
}
export interface OpcionPendiente { /* … */ readonly coste: { readonly provisiones: number; readonly tramos: number } } // antes minutos
export interface OpcionDescanso extends OpcionPendiente { /* `hasta` es un reloj en tramos; el resto no cambia */ }
export interface Llegada {
  readonly paradaId: string;
  readonly tramos: number;                         // antes minutos
  readonly reloj: number; readonly franja: Franja; readonly luz: Luz;
  readonly riesgo: number;
  readonly refuerzosPlazo: number;                 // antes recargoPlazo
  readonly ajustes: Readonly<Record<string, readonly AjusteAtributo[]>>;
  /** Rival que habría al llegar a una parada de combate (plantilla, asaltos y unidades); null en las demás paradas. */
  readonly rival: RivalPendiente | null;
}
export interface ArticuloMercado extends OpcionPendiente {
  readonly tipo: "recluta" | "reliquia" | "ensenanza" | "curar" | "quitarAfliccion" | "quitarMaldicion" | "quitarCicatriz" | "plaza";
  /* … */ }
export interface OfertaPlaza {
  readonly siguiente: number | null;               // número de la plaza que se compraría (4, 5 o 6); null con el máximo
  readonly precio: number | null;
  readonly disponible: boolean;                    // se puede comprar ahora mismo (fase, provisiones y tope)
  readonly motivo: string | null;                  // "FASE_INCORRECTA" | "PROVISIONES_INSUFICIENTES" | "PLAZAS_MAXIMAS" | null
}

// Pendiente, cambios por fase:
//  "malEncuentro": enCurso.tramos (antes minutos)
//  "despliegue": + asalto: number (desde 1); + asaltos: number; + plazas: number (plazas efectivas en esta batalla);
//                + bloqueadas: readonly string[] (unidades que cayeron en esta parada); + participantes: readonly string[];
//                + utPrevias: number; + pvRival: Readonly<Record<string, number>> | null (PV arrastrados, por índice de unidad).
//                `maximo` = min(plazas, unidades no bloqueadas). `rival` es RivalPendiente (todos los asaltos).
//  "batalla":    + asalto, asaltos, bloqueadas, participantes, utPrevias, pvRival (los mismos campos, arrastrados).
//  "botin":      + participantes: readonly string[] (las de la batalla recién ganada; las únicas que admite la opción «Experiencia»).
//  "campamento": + plaza: OpcionPendiente | null (null con el máximo); + recluta: ArticuloMercado | null.
//  "mercado":    `articulos` incluye uno de tipo "plaza" (id "plaza") mientras no se llegue al máximo.

// RunEvent, cambios:
//  sendaIniciada: + muertePermanente: boolean
//  relojAvanzado: { tramos, reloj, causa } (antes minutos)
//  batallaResuelta: + tramos: number; + asaltos: number; + plantillaId: string; + unidadesRival: number;
//                   + participantes: readonly string[]
//  experienciaGanada (sustituye a galonesGanados): { unidad, cantidad, causa: "batalla" | "masValiosa" | "elite" | "jefe"
//                   | "botin" | "campamento" | "encuentro" }
//  + asaltoResuelto: { paradaId, asalto, ut }
//  + plazaComprada: { plazas, precio, lugar: "mercado" | "campamento" }
//  ensenanzaAprendida: + origen: "botin" | "trofeo" | "mercado" | "encuentro"
//  unidadMuerta: + causa: "muertePermanente" | "cicatrices"
//  unidadCaida: solo en el modo clásico
//  provisionesCambiadas.causa: + "plaza"

export interface RunState {
  readonly version: 2;                             // antes 1
  readonly muertePermanente: boolean;              // nuevo
  readonly plazas: number;                         // nuevo: plazas compradas más las iniciales, sin efectos de reliquias
  /** Nuevo (R3): ids de `rivales.ensenables` que llevaba alguna unidad rival vencida en esta senda, en orden de aparición. */
  readonly ensenanzasVistas: readonly string[];
  readonly reloj: number;                          // tramos desde el alba del día 1
  readonly ultimaAcampada: number;                 // tramos
  readonly diaEnCurso: { readonly dia: number; readonly batallas: number; readonly bajas: number }; // `caidas` pasa a `bajas`
  /* el resto, como en v1 */
}

export type RunAction =
  /* las de v1 */
  | { type: "comprarPlaza" };                      // legal solo en las fases "mercado" y "campamento"
// El relevo entre asaltos no tiene acción propia: es `desplegar` en la fase "despliegue" con `pendiente.asalto > 1`.
```

### 4.3 Funciones (`packages/senda/src/index.ts`)

```ts
// reloj (clock.ts). Se eliminan: minutesPerUt, battleMinutes, deadlineSurcharge, awakeMinutes.
export function slotAt(config: SendaConfig, reloj: number): Franja;            // sin cambios de firma
export function lightAt(config: SendaConfig, reloj: number): Luz;
export function clockParts(config: SendaConfig, reloj: number): { readonly dia: number; readonly franja: Franja;
  readonly tramo: number; readonly tramosFranja: number };                      // tramo desde 1; día desde 1 (empieza en el alba)
export function nextSlotStart(config: SendaConfig, reloj: number, franja: Franja): number; // primer reloj > `reloj` en que empieza esa franja
export function deadline(ctx: SendaCtx, run: RunState): number;
export function deadlineReinforcements(ctx: SendaCtx, run: RunState, reloj?: number): number; // 0 hasta el plazo incluido
export function awakeStretches(run: RunState): number;
export function inVigil(ctx: SendaCtx, run: RunState, reloj?: number): boolean;
export function utPerStretch(ctx: SendaCtx, run: RunState): number;             // reloj.utPorTramo + reliquias, con suelo utPorTramoMin
/** Tramos que gasta una batalla (o una parada con varios asaltos) de `ut` UT en total:
 *  max(tramosMinBatalla, floor(ut / utPerStretch)) − gratis + extra, nunca menos de 0. Única conversión de UT a tramos. */
export function battleStretches(ctx: SendaCtx, run: RunState, ut: number): number;
export function marchStretches(ctx: SendaCtx, run: RunState, base: number): number;

// senda (run.ts)
export function createRun(ctx: SendaCtx, input: { seed: number; companyId: string; ascension?: number; dia?: string | null;
  desbloqueos?: readonly string[]; muertePermanente?: boolean }): RunResult;   // por defecto, config.modos.porDefecto === "permanente"
export function slotOffer(ctx: SendaCtx, run: RunState): OfertaPlaza;
export function deploySlots(ctx: SendaCtx, run: RunState, tipo: PlantillaDef["tipo"]): number; // run.plazas + reliquias, entre plazasMin y plazasMax; "jefeFinal" cuenta como "jefe"

// atributos (attrs.ts)
export interface DesgloseAtributo { readonly base: number; readonly ajustes: readonly AjusteAtributo[]; readonly efectivo: number }
/** Desglose por origen de cada atributo de una unidad de la compañía. Sin `luz`, sin ajustes de luz.
 *  `base` = atributos persistentes más cicatrices (como ajustes de causa "cicatriz"). `efectivo` coincide con unitAttrs(). */
export function attrBreakdown(ctx: SendaCtx, run: RunState, key: string, luz?: Luz): Readonly<Record<Attr, DesgloseAtributo>>;
/** Lo que resultaría de asignar `attr` en el ascenso pendiente, sin aplicarlo. Exige fase "ascenso" y esa unidad. */
export function previewAscension(ctx: SendaCtx, run: RunState, unidad: string, attr: Attr):
  | { readonly ok: true; readonly antes: RunUnit; readonly despues: RunUnit; readonly attrsAntes: Attrs; readonly attrsDespues: Attrs;
      readonly pvMaxAntes: number; readonly pvMaxDespues: number }
  | { readonly ok: false; readonly code: string };
// El resultado `ok: true` de previewAscension lleva además `rivalTipo: RivalTipo` (= typicalRival(ctx)): la interfaz compara
// el antes y el después contra ese mismo rival.

// rival tipo (rival.ts) — §4.4, regla 16
export interface RivalTipo { readonly unitId: string; readonly rank: number; readonly unit: Unit;
  readonly attrs: Attrs; readonly pvMax: number }
/** El rival tipo: la unidad `rivales.rivalTipo` a rango 1 (`rank` vale siempre 1). Función pura de la configuración:
 *  no depende de la senda, de la parada, de la luz ni del rango de la unidad propia. Memorizada por `ctx`. */
export function typicalRival(ctx: SendaCtx): RivalTipo;

// batalla (battle.ts)
/** Claves de RunUnit que han participado según los eventos de dominio de un asalto (ESP-010 §3.2). */
export function participants(setup: BattleSetup, events: readonly DomainEvent[]): readonly string[];
// battleSetup(ctx, run): prepara el asalto `pendiente.asalto`; semilla subSeed(seed, "batalla", paradaId, asalto).
// BattleSetup gana: asalto: number; asaltos: number; plantillaId: string; pmIniciales: Readonly<Record<string, number>>.
// resolveBattle(ctx, run, outcome): si quedan asaltos y se ganó, devuelve la fase "despliegue" del asalto siguiente.

// catálogo (catalog.ts)
/** Catálogo base más el catálogo de rivales (sin enseñanzas ni noche). Para que la interfaz pinte fichas de rivales. */
export function rivalCatalog(ctx: SendaCtx): Catalog;
// runCatalog(ctx, run, luz) parte ahora de rivalCatalog(ctx).
// R1 (N1-08): rivalCatalog ya existe en su forma mínima (catálogo base más `rivales.catalogo`, memorizado por `ctx`): lo necesita
// typicalRival. R2 (N2-03) le añade el `spriteId` de `sprites`, las afinidades de los arquetipos y la validación en createRun.

// guardado y puntuación (score.ts)
// parseRun: una senda con version !== 2 devuelve { ok: false, code: "VERSION" }.
// runScore: multiplica por modos.muertePermanente.multPuntuacion si run.muertePermanente.
// shareText: la primera línea nombra el modo.
```

### 4.4 Reglas del contrato

Las de ESP-009 §3.3 siguen valiendo. Se añaden o cambian estas:

1. **Tramos enteros.** Toda función que avanza el reloj suma un entero mayor o igual que 0. Ningún redondeo fuera de `battleStretches` y `marchStretches`.
2. **Día y franja.** Con `T = reloj.tramosPorFranja` y `D = 4 × T`: día `floor(reloj / D) + 1`; franja `franjas[floor((reloj mod D) / T)]`. El día perfecto y la cabecera usan el mismo día.
3. **Batalla y asaltos.** Los tramos de una parada se calculan una vez, al ganar su último asalto, con la suma de UT de todos sus asaltos (`utPrevias` más las del último). Una derrota no avanza el reloj: termina la senda.
4. **Participación.** `participants` devuelve las unidades del bando A que en ese asalto son origen de un ataque o contraataque, lanzan un hechizo o son objetivo de un ataque o hechizo del bando B. `pendiente.participantes` las acumula entre asaltos. Con `experiencia.participaApoyo` se añaden las portadoras de un apoyo que cubría a una aliada atacada (reconstruido con `aurasAt`, sin tocar `rules-core`).
5. **Experiencia.** Al ganar la parada: `porBatalla` a cada participante viva (y a las caídas, en el modo clásico, P-11), más `elite` o `jefe` según el tipo, más `masValiosa` a la más valiosa si participó. Una unidad con una aflicción `sinExperiencia` no recibe nada. La opción de botín con efecto `experiencia` a `"elegida"` solo admite unidades de `participantes` de la batalla recién ganada (los demás: `OBJETIVO_INVALIDO`). **Fuera de una batalla la experiencia solo se compra** (decisión de Miki: solo participantes, salvo entrenamiento de pago): entrenar en el campamento (`descansos.campamento.entrenar`) y las opciones de encuentro con un efecto `experiencia`, que llevan siempre `coste.provisiones > 0` (lo exige `parseSendaConfig`); la unidad la elige el jugador entre toda la compañía. Ningún encuentro, mal encuentro ni modificador da experiencia gratis. Datos de partida (N1-05): «Entrenamiento al alba» cuesta 8 provisiones y da 10 de experiencia, lo mismo que entrenar en el campamento (y mantiene su 20 % de PV de menos, que hace de precio en lugar de los tramos); la opción «Escuchar sus historias» de «El veterano sin compañía» cuesta 4 y da 5. Son valores de partida de `senda.json`; los calibra el paso 1 de §9 con los indicadores 21 a 24.
6. **Plazas.** `deploySlots` = `run.plazas` más los efectos `plazas` de las reliquias (los de `solo: "jefe"`, solo en jefes), entre `plazasMin` y `plazasMax`. `desplegar` con más unidades que `pendiente.maximo` se rechaza con `DESPLIEGUE_EXCEDIDO`; con una unidad de `bloqueadas`, con `UNIDAD_BLOQUEADA`; con 0 unidades, con `DESPLIEGUE_VACIO`. `comprarPlaza` fuera de fase: `FASE_INCORRECTA`; sin provisiones: `PROVISIONES_INSUFICIENTES`; con el máximo: `PLAZAS_MAXIMAS`. Precio: `ceilPrice(preciosPlaza[plazas − plazasIniciales] × multPrecioPlaza)`.
7. **Muerte permanente.** Con `run.muertePermanente`, al ganar una parada cada unidad de la compañía cuyos PV llegaron a 0 en algún asalto pasa de `compania` a `muertas` (evento `unidadMuerta` con causa `muertePermanente`); no hay `unidadCaida` ni cicatriz por caer. Si lleva un efecto `ultimoAliento`, la primera unidad caída (por orden de evento) vuelve con 1 PV. Sin muerte permanente rige ESP-009 §4.6 (caídas, malherida, cicatriz, muerte por cicatrices) con los valores de `caidas`. En los dos modos, una batalla o un asalto que no se gana (derrota, empate o atascada) termina la senda con `resultado: "derrota"`.
8. **Entre asaltos.** No hay botín, cura ni experiencia. Las unidades propias conservan sus PV y sus PM entre asaltos de la misma parada (`BattleSetup.pmIniciales`, que `applyInitialPv` aplica igual que los PV; fuera de una parada los PM no se arrastran, como en v1); las caídas quedan en `bloqueadas`. Las rivales supervivientes de un asalto con `arrastraSupervivientes` en el siguiente entran con sus PV (`pvRival`).
9. **Rival de una parada.** `generateRival(ctx, run, parada, relojLlegada)` es función pura de la semilla, la parada, el día y la luz de llegada (y de la ascensión, por la configuración efectiva): sortea una plantilla válida para (tipo, acto, luz) y con `peso` mayor que 0 con `rngFor(seed, "plantilla", parada.id)` (en una parada `jefe`, solo entre las de la familia que toca a ese acto o, en el último acto, la `jefeFinal`: regla 18), reparte el presupuesto por `fraccion`, pone el núcleo y rellena de la cantera sin pasar de `unidadesMax[acto]` (suma de asaltos no; cada asalto por separado) ni bajar de `unidadesMin[acto]` en el primer asalto (si el presupuesto no alcanza, añade la unidad de `reloj.recargo.unidad` hasta el mínimo). El núcleo entra siempre, aunque cueste más que el presupuesto del asalto o supere `maxPorClase`: `maxPorClase` cuenta las unidades del núcleo pero solo frena el relleno (`rules-core` no valida ejércitos; en v1 lo hacía `validateArmy` dentro de `generateRival`). Rangos, unidades extra, asalto extra y guardia: regla 18. No depende de la compañía del jugador ni de nada más del estado de la senda. `arrivals()` lo incluye en `Llegada.rival`, y el que se fija al entrar en la parada es el mismo.
10. **Despliegue rival.** `"zona"`: `autoDeploy` como en v1. `"flancos"`: casillas libres de las dos filas extremas del tablero, lo más cerca posible de la zona del jugador sin entrar en ella. `"dosBordes"`: mitad en su zona y mitad en el borde opuesto, fuera de la zona del jugador. `"adelantado"`: la columna libre más cercana al centro desde su zona. Siempre determinista y con casillas transitables y libres; si no caben, se completa con `"zona"`. Todo asalto con `despliegue` distinto de `"zona"` se anuncia con el aviso `fueraDeZona` (regla 15).
11. **Sentencia.** Al generar el rival, como mucho `sentencia.maxPorBatalla` unidades (o `maxJefeFinal`) reciben `sentencia: true`, y solo unidades cuyo arquetipo tenga AM suficiente para lanzarla. En `battleSetup` esas unidades usan una variante de su unidad con el hechizo añadido (mismo mecanismo que las enseñanzas, DEC-057). Se anuncia con el aviso `sentencia` (regla 15).
12. **Guardado.** `serializeRun` no cambia. `parseRun` rechaza con `VERSION` todo lo que no sea `version: 2`. La migración de lo guardado es del cliente (§5, tarea 0.7 y carril C).
13. **Enseñanzas de rival (R3).** Una enseñanza cuyo id está en `rivales.ensenables` se resuelve contra `rivalCatalog`. Al ganar una parada, los ids enseñables que llevaba alguna unidad rival de cualquiera de sus asaltos se añaden a `ensenanzasVistas`. Trofeo: la recompensa de élite o jefe añade una opción con id `trofeo` y un efecto `ensenanza` de una pieza sorteada (`rngFor(seed, "trofeo", paradaId)`) entre las de esa parada; sin candidatas, no hay opción. Botín: si el sorteo de la opción de enseñanza cae por debajo de `ensenanzaDeRival.probBotin` y la parada tenía candidatas, la enseñanza es una de ellas. Mercado: desde el acto `actoMercado`, una de las ofertas de enseñanza sale de `ensenanzasVistas` (si no está vacía) con precio de su tipo más `recargo`. En R1 y R2, `ensenables` es `[]` y nada de esto ocurre.
14. **Campos eliminados.** `galones`, `minutos`, `recargoPlazo`, `despliegueMax`, `pesoNocturnoRival`, `minutosPorUT` y las funciones `minutesPerUt`, `battleMinutes`, `deadlineSurcharge`, `awakeMinutes`, `marchMinutes` y `nextMinuteOfDay` desaparecen sin alias. `bots/`, el simulador y el cliente de La Senda los usan y **dejan de compilar** hasta que su dueño los adapta: el carril N no toca esos ficheros (no hay puente de compilación; decisión de Miki). Por eso R1 va en cadena (N → S → C) sobre la rama de ronda y `perfectday/senda` no recibe nada hasta que todo está en verde (§6.3.1). N entrega en su informe una **tabla de migración** (cada nombre eliminado o cambiado y su sustituto), que S y C reciben en sus notas. `grep -rniE "gal[oó]n|minutos|minutosPorUT" packages/senda/src packages/content/src/senda.ts apps/client/src apps/sim/src` no debe devolver nada **al cerrar R1** (salvo comentarios que citen v1).
15. **Avisos del rival.** `RivalPendiente.avisos` se calcula al construir `Llegada.rival` y al fijar el rival de la parada, sin repetidos y en este orden: `"sentencia"` si alguna unidad de algún asalto tiene `sentencia: true`; `"fueraDeZona"` si algún asalto tiene `despliegue !== "zona"`; `"refuerzos"` si `refuerzosPlazo > 0` o un modificador de la parada añade unidades; `"superioridad"` si algún asalto tiene más unidades que `deploySlots(ctx, run, tipo)`, con `tipo` el de la plantilla (`"jefeFinal"` cuenta como `"jefe"`). `superioridad` es lo único de `RivalPendiente` que depende de la compañía (regla 9: unidades, plantilla y presupuesto no dependen). En R1 nunca salen `sentencia` ni `fueraDeZona` (todas las plantillas `v1_*` usan `"zona"`).
16. **Rival tipo.** Es la unidad contra la que la interfaz enseña acierto y daño cuando no hay un rival concreto (ficha de unidad y ascenso; decisiones de Miki, P-09 y P-19). Es **siempre la misma: un soldado de rango 1**, sea cual sea el rango de la unidad propia. Su id está en datos (`rivales.rivalTipo`, valor `"unit.soldier"`) y es la única unidad fija: no hay lista por rango ni escalado. Sus atributos son los que da `rollRankAttrs(rivalCatalog(ctx), id, 1, rng)` de `rules-core` (la función con la que `battleSetup` ya sortea los puntos de rango de una unidad rival; el rango 1 reparte los suyos) con una **semilla fija** (`createRng(subSeed(0, "rival-tipo", id, 1))`: la misma en todas las sendas), **sin** `rivalAttrs`: ni luz, ni modificadores de parada, ni ajustes de asalto, ni reliquias, ni Sentencia. `typicalRival(ctx)` la devuelve con su `Unit` de `rivalCatalog`, `rank: 1`, sus `attrs` y `pvMax = round(attrs.VIT × rules.damageScale)`. La interfaz no la calcula ni elige otra (DEC-079): la ficha usa `typicalRival(ctx)`; el ascenso, `previewAscension(...).rivalTipo` (el mismo valor) para el antes y el después. Acierto y daño salen de la calculadora de daño esperado del cliente (`expectedStrike` de `apps/client/src/editor/preview.ts`, la del editor) con `attrs` de `unitAttrs` o de `previewAscension` como atacante y `rivalTipo.attrs` como defensor; «ser acertada» usa la primera arma de `rivalTipo.unit` con los papeles cambiados. La pantalla dice siempre «contra un Soldado de rango 1».
17. **Paradas y etapas.** Un acto tiene `actos[i].etapas` etapas y después su jefe. En cada etapa el generador ofrece entre `generador.paradasPorEtapa[0]` y `[1]` paradas (2 o 3) y la compañía visita **una**. Recorrer un acto son, por tanto, `etapas + 1` paradas: 5 con el valor actual (4). Las «5 paradas por acto» de Miki son eso; `etapas` no cambia en v2. La senda completa son 15 paradas, de las que unas 11 son batallas.
18. **Jefes, rangos, unidades extra y jefe final ampliado.** Las ascensiones siguen siendo **solo ajustes numéricos por ruta** (`sumar`, `multiplicar`, `fijar`; `effectiveConfig` no cambia): «una unidad más», «un tercer asalto» y «un rango más» son números del contrato (`rivales.unidadesExtra`, `rivales.rangoMin` y `rivales.jefeFinal`), con valor neutro en la ascensión 0 y en R1. La tabla «ascensión → ruta, operación y valor» está en ESP-010 §4.6 y en BRIEF-N N2-12.
    - **(a) Familia de jefe.** Toda plantilla `jefe` lleva `familia`: el id de la élite de la que deriva. El orden de familias de una senda es la lista de familias distintas, en orden de primera aparición en `rivales.plantillas`, barajada con `rngFor(seed, "jefes")` (Fisher-Yates; es lo que hace hoy `jefeElite` en `rival.ts` con las élites de v1). El jefe del acto `a` (desde 1; el último acto no cuenta) es de la familia `orden[(a − 1) mod n]`: el del acto 2 es siempre de **otra** élite que el del acto 1. No se guarda nada en `RunState`: es función de la semilla, no depende de la luz ni de lo ocurrido en la senda, y `arrivals()` y la entrada en la parada dan lo mismo. Dentro de la familia, la plantilla se sortea como dice la regla 9 entre las válidas para (acto, luz). El jefe del último acto es la plantilla `jefeFinal`.
    - **(b) Rangos.** Tope de la parada: `actos[i].rangoMaxRival`, más `jefes.rangoExtra` en `jefe` y `jefeFinal`, nunca mayor que el rango máximo del catálogo. Suelo: `m = min(rangoMin[i], tope)`. Una unidad de relleno sale a rango `m + floor(rand × (tope − m + 1))` (con `rangoMin` 1 es la fórmula de v1, `1 + floor(rand × tope)`); una de núcleo, a `tope` si su `rank` es 0 y a `max(rank, m)` si no. Como en v1 (`maxHeroes: 1` en `generateRival`), un ejército rival lleva **un héroe como mucho**: para el relleno, las unidades extra y el `rank` 0, el tope efectivo es `min(tope, compania.rangoHeroe − 1)`; solo un `rank` escrito en un núcleo puede llegar a `rangoHeroe`, y `parseSendaConfig` rechaza una plantilla con más de una unidad así.
    - **(c) Unidades extra.** Tras núcleo y relleno, el **primer** asalto recibe `unidadesExtra[t][i]` unidades más, con `t` el tipo de la plantilla (`jefeFinal` usa `jefe`): cada una, sorteada de la cantera de ese asalto con `rngFor(seed, "extra", parada.id)` (con la cantera vacía, `reloj.recargo.unidad`), a rango `m`. Como los refuerzos del plazo, no gastan presupuesto y no cuentan para `unidadesMax` ni para `maxPorClase`; sí cuentan para el aviso `superioridad`. No tienen aviso propio: se ven en la lista de unidades de la pantalla previa.
    - **(d) Asalto extra.** Los asaltos con `extra: true` de la plantilla `jefeFinal` no existen para la senda, salvo los `min(jefeFinal.asaltosExtra, número de asaltos extra)` primeros. El presupuesto de un asalto extra es `presupuesto × fraccion`, **añadido** al de la parada (su `fraccion` no entra en la suma de 1). `RivalPendiente.asaltos`, `pendiente.asaltos` y la pantalla previa solo ven los asaltos que se juegan.
    - **(e) Guardia.** Las unidades de núcleo de la plantilla `jefeFinal` con `guardia: true` suman `jefeFinal.rangoGuardiaExtra` a su rango, con el tope `compania.rangoHeroe − 1` (la guardia nunca pasa a ser héroe).

### 4.5 Contratos entre los carriles del cliente

Lo que un carril del cliente usa de otro. Está fijado aquí para que cada uno compile y pruebe aunque el otro trabaje a la vez (R2 y R3) o todavía no haya empezado (R1).

1. **Propiedades de `MatchScreen`** (dueño: carril U). La fase 0 (tarea 0.10) las declara en su `Props` como opcionales y **sin efecto**, para que el carril C compile contra ellas desde R1:

   ```ts
   /** Color del filete del marco del tablero; por defecto, el acento. Lo implementa U1-01. */
   readonly frameColor?: string;
   /** Si se pasa, «Ficha completa» llama a esta función con el id de la unidad de la partida. Lo implementa U1-06. */
   readonly onUnitInfo?: (unitId: string) => void;
   /** Id de unidad de la partida → texto de su insignia de aviso. Lo implementa U2-01. */
   readonly avisos?: Readonly<Record<string, string>>;
   ```

   El carril U les da comportamiento sin cambiar nombres ni tipos. El carril C pasa `frameColor` desde R1 (C1-08; en R1 U va antes que C en la cadena, así que el filete ya se pinta y su caso lo comprueba) y `onUnitInfo` y `avisos` en R2 (C2-12), cuando U de R2 ya está fusionado en la rama de ronda (§6.3). En R2 y R3 ningún test de C comprueba el efecto visual de una propiedad que U aún no ha fusionado: eso se comprueba en la integración de C.
2. **Sprite de una unidad: `spriteFor`; `artFor` no cambia** (dueño: carril A). Regla confirmada por Miki (P-21): **sprite por unidad, con el de su clase como respaldo**. El druida no es una clase: `unit.druid` es de `class.healer`, y ninguna unidad del catálogo base declara `spriteId`. Queda así:
   - **`artFor` no se toca.** Conserva su firma y su comportamiento de hoy: `artFor(unit: Pick<Unit, "spriteId">): ArtEntry | undefined`, que devuelve `undefined` si la unidad no declara `spriteId` o si el id no está en la biblioteca. Tampoco cambian `ART_CLASSES`, `spritesForClass`, `iconsForClass` ni `defaultArtId`. Lo fijan dos tests que no tienen dueño y que nadie puede modificar (`apps/client/test/f4-editor.test.ts`: TC-325, «tres sprites y tres iconos por clase…», que exige exactamente `sprite.<clase>.1..3` e `icon.<clase>.1..3` por clase, y «un id desconocido no rompe…», que exige `artFor(u) === undefined` para una unidad sin `spriteId`): deben seguir en verde **sin tocarlos**.
   - **Función nueva** en `library.ts`: `spriteFor(unit: Pick<Unit, "classId" | "spriteId">, unitId?: string): ArtEntry`. **Nunca devuelve `undefined`.** Orden: `artFor(unit)` (el `spriteId` declarado, si existe en la biblioteca); si no, `SPRITE_POR_UNIDAD[unitId]`; si no, la variante 1 de su clase (`defaultArtId("sprite", unit.classId)`); si no, la figura genérica `sprite.generica`.
   - `SPRITE_POR_UNIDAD` (en `library.ts`) vale `{ "unit.druid": "sprite.druid.1" }`. Las entradas `sprite.druid.1` a `sprite.druid.3` e `icon.druid.1` a `icon.druid.3` llevan `classKey: "druid"`, y `druid` **no** se añade a `ART_CLASSES`: así `spritesForClass("class.healer")` e `iconsForClass("class.healer")` siguen devolviendo exactamente las tres de `healer` y `defaultArtId` devuelve lo mismo que hoy. `sprite.generica` lleva `classKey: ""`. Consecuencia aceptada: el selector de arte del editor no ofrece las figuras del druida; se llega a ellas por `SPRITE_POR_UNIDAD` o declarando el `spriteId` en datos.
   - **Quién usa `spriteFor`**: el tablero (carril U: `spriteFor(def, unit.unitId)` en `Board.ts`, donde hoy está `artFor(def)`); `Retrato` (carril A), que acepta `unitId?: string` y lo pasa; y, **a través de `Retrato`**, la línea de tiempo y los paneles de combate (U), la leyenda (A) y todas las pantallas de La Senda (C, que no llama a la biblioteca de arte directamente). **Quién no**: el editor de unidades (`ui/editor/UnitEditorScreen.tsx` sigue con `artFor(u)` y `ArtPicker.tsx` con `spritesForClass` e `iconsForClass`; `apps/client/src/editor/draft.ts`, con `defaultArtId`) y `ui/Enciclopedia.tsx` (`artById` y `defaultArtId`): no tienen dueño y no se tocan, así que en la enciclopedia el druida se sigue viendo con la figura de su clase.
   - En La Senda las unidades con enseñanzas son variantes con otro id (`unit.senda_<clave>`), copia de su unidad base. Para que conserven su sprite, `senda.json` gana `sprites: Readonly<Record<string, string>>` (id de unidad del catálogo base → `spriteId`; valor de partida `{ "unit.druid": "sprite.druid.1" }`) y `rivalCatalog(ctx)` pone ese `spriteId` a la unidad base que no declare uno (tarea N2-03): `spriteFor` lo encuentra entonces por su primer paso. Los arquetipos de rival declaran el suyo en `rivales.catalogo.units`.
   - El carril A comprueba que `apps/client/test/f4-editor.test.ts` y `tests/e2e/f4-editor.spec.ts` siguen en verde y que `git diff` no toca ninguno de los dos (A1-04).
3. **`UnitSheetPanel`** (dueño: carril U). Su `Props` no cambia de forma: la usa también `ui/editor/UnitEditor.tsx`.
4. **Página de pruebas de componentes** (dueño: carril A). `?modo=pruebas-ui` monta `ui/base/PruebasUi.tsx`: una página sin enlace desde la portada con un ejemplar de `Icono`, `Ayuda`, `Retrato` (compañía y rival), `Popup` y el botón de la leyenda. La añade el carril A en R1 (es dueño de `App.tsx` en esa ronda) y la usan sus E2E (TC-615 a TC-617).
5. **E2E de La Senda.** Los ficheros `tests/e2e/*-senda-*.spec.ts` son del carril C. Los carriles U y A los **excluyen** de su batería (§10.1), salvo A en R1, que va el primero y los ejecuta sobre un árbol aún intacto. En la rama de ronda pueden estar en rojo desde la primera fusión que los afecte hasta que C los pone en verde: en R1, C es el último de la cadena; en R2 y R3, en la integración de C (§6.3.1). En `perfectday/senda` no están nunca en rojo.

## 5. Prerrequisitos y fase 0

La fase 0 la hace la sesión orquestadora, no un carril, antes de lanzar ningún agente. **La fuente única del detalle (órdenes, nombres de fichero, textos) es [BRIEF-ORQUESTACION](senda-v2/BRIEF-ORQUESTACION.md) §1**; esta tabla es su resumen y, si difieren, manda aquella. Todo se hace en el worktree `senda-base` (rama `perfectday/senda`).

| # | Tarea | Hecho cuando |
|---|---|---|
| 0.1 | **Aprobación.** Miki aprueba ESP-010, ESP-011 y ESP-012 y responde lo que queda abierto de la tabla de §3: P-01 y los valores de partida P-02, P-11, P-17 y P-18 (P-19 a P-22 ya están resueltas; P-12 y P-13 no figuran). Las respuestas distintas de la opción por defecto se anotan en BRIEF-ORQUESTACION §7 | Miki ha dicho «aprobado» de forma expresa. Sin eso no se sigue |
| 0.2 | **Decisiones** (BRIEF-ORQUESTACION §1.1). Por este orden: (a) ampliar `tools/gen_decisiones.py` para que el índice coloque DEC-065 a DEC-074, DEC-080 y DEC-081 en la sección de La Senda y DEC-075 a DEC-079 en una sección nueva «La Senda v2: interfaz», y actualizar su `INTRO`; (b) crear a mano `decisions/DEC-065-*.md` a `DEC-081-*.md` (sin la 070) con el formato de DEC-064 y los textos de §1.3 (DEC-081, «La Senda v2: R1 secuencial y rama de ronda», con el texto completo de su fila), todas `status: vigente` salvo DEC-074, que nace `status: borrador`; (c) `status: sustituida` en DEC-055 y `related: [DEC-080]` en DEC-056; (d) regenerar `decisions/INDEX.md` con el script (no se edita a mano) | Ejecutar `python3 tools/gen_decisiones.py` dos veces seguidas deja `git status --short PerfectDay/decisions` idéntico tras la primera y tras la segunda; el índice lista las dieciséis en sus dos secciones (DEC-081, en la de La Senda), DEC-055 como «sustituida por DEC-065» y DEC-074 como «propuesta»; `validate_okf.py` con 0 errores |
| 0.3 | **Requisitos e historias** (BRIEF-ORQUESTACION §1.2). En `tools/gen_requisitos.py`: alta de REQ-076 a REQ-082 (texto de ESP-010 §7.1) y REQ-090 a REQ-099 (ESP-011 §8.1), y texto nuevo de REQ-075 (ESP-010 §7.2); área `unjugador`, prioridad `should`, iteración `2` (P-18). En `tools/gen_hu.py`: hito nuevo `S2` con sus casos TC-580..TC-829; alta de HU-049 a HU-053 (ESP-010 §7.3) y HU-060 a HU-069 (ESP-011 §8.2) en el hito `S2`; texto nuevo de HU-043, HU-044 y HU-045 (ESP-010 §7.4) y retoque de HU-042 y HU-046 (tramos en lugar de horas y minutos; la senda termina al perder una batalla), que siguen en el hito `S`; el índice de HU toma el rango de casos del hito de cada HU | Existen los ficheros nuevos de `okf/requisitos/` y `okf/hu/`; ejecutar los dos generadores dos veces no cambia nada; `validate_okf.py` con 0 errores. TC-006 (los generadores no cambian nada) y TC-008 (cobertura de HU) los ejecuta `tests/run_tests.py` en la tarea 0.9 y en cada cierre de ronda. **Desde este momento TC-008 está en rojo**: HU-049 a HU-053 y HU-060 a HU-069 nacen sin casos; lo pone en verde el cierre de R1 (§6.5.1) |
| 0.4 | **Glosario.** Quitar de las entradas de `GLOSARIO.md` las marcas «propuesta v2 … pendiente de aprobación» (tramo, UT por tramo, experiencia, participar, plaza de despliegue, asalto, arquetipo de rival, plantilla de encuentro, familia de jefe, unidad extra, asalto extra, muerte permanente, reloj de la senda, compañía). Actualizar «Franja» (cuatro franjas de 10 tramos; el crepúsculo ocupa medio día), «Marcha» (2, 3 o 4 tramos), «Descanso» (alto de 3 tramos), «Vigilia» (40 tramos), «Plazo» y «Recargo del plazo» (unidades de refuerzo), «Caída» y «Cicatriz» (modo clásico) y «Conversión de UT a minutos» (regla v1, sustituida) | `grep -nE "pendiente de aprobación\|propuesta v2" GLOSARIO.md` no devuelve nada |
| 0.5 | **Estado de las especificaciones.** ESP-010, ESP-011, ESP-012 y los ocho ficheros de `okf/plan/senda-v2/` pasan a `status: vigente`; ESP-009 conserva su estado y gana `related: [ESP-012]`. `okf/plan/INDEX.md` y `okf/plan/senda-v2/INDEX.md` al día | `validate_okf.py` con 0 errores |
| 0.6 | **Semillas y datos de prueba.** No se crean datos nuevos en la fase 0; quedan fijados aquí para todos los carriles: semilla de E2E `20261119` (la de `tests/e2e/senda-fixtures.ts`); semillas de tests unitarios `1` a `200` salvo que el encargo diga otra; compañía por defecto `guardia`; modo por defecto de los tests `permanente` salvo los que prueban el clásico. Las configuraciones de prueba se construyen en el test con `withConfig` (carril N) a partir de `senda.json`, nunca con un segundo fichero de datos | Anotado en BRIEF-COMUN §5.2 (ya lo está) |
| 0.7 | **Migración de lo guardado: decisión cerrada (Miki, 2026-11-20).** Claves nuevas del cliente: `perfectday.senda.run.v2` y `perfectday.senda.batalla.v2`. Al abrir La Senda, si existe `perfectday.senda.run.v1` o `perfectday.senda.batalla.v1`, **se borran sin leerlas** y se muestra una vez el aviso «Había una senda guardada de una versión anterior y se ha descartado». No se archiva nada en la crónica. La crónica conserva su clave (`perfectday.senda.cronica.v1`) y sube su `version` interna a 2 con dos campos nuevos: `modo` por entrada (las entradas sin él son `"clasico"`) y `reliquiasVistas` (ids de reliquias, pactos y maldiciones descubiertos; vacío al migrar). Lo implementa el carril C en R1 (tarea C1-02) | Anotado en BRIEF-C §2, reglas 6 y 7 (ya lo está) |
| 0.8 | **Confirmar en git.** `git add` con rutas concretas de `PerfectDay/` (`okf/plan/ESP-009-*.md`, `ESP-010-*.md`, `ESP-011-*.md`, `ESP-012-*.md`, `okf/plan/senda-v2`, `okf/plan/INDEX.md`, `decisions/DEC-06[5-9]-*.md`, `decisions/DEC-07[1-9]-*.md`, `decisions/DEC-08[01]-*.md`, `decisions/DEC-055-*.md`, `decisions/DEC-056-*.md`, `decisions/INDEX.md`, `GLOSARIO.md`, `okf/requisitos`, `okf/hu`, `tools/gen_requisitos.py`, `tools/gen_hu.py`, `tools/gen_decisiones.py`) y commit en `perfectday/senda` | `git status --short PerfectDay/okf PerfectDay/decisions PerfectDay/GLOSARIO.md PerfectDay/tools` vacío |
| 0.9 | **Estado de partida.** `pnpm install` y la verificación de §10.1 en `senda-base`, más una pasada de `PD_E2E_CLIENT_PORT=5187 PD_E2E_SERVER_PORT=2587 python3 tests/run_tests.py` (ejecuta Vitest, la batería E2E completa, TC-006 y TC-008, y genera el informe). Anotar los tests que fallen o sean inestables **antes de tocar código** (en v1 lo fueron TC-436, TC-158, TC-162 y TC-149, ajenos a La Senda). **TC-008 forma parte de la línea base como «rojo esperado hasta el cierre de R1»**: debe fallar solo por las quince historias nuevas (HU-049 a HU-053 y HU-060 a HU-069, que aún no tienen casos); si su `cobertura.log` lista cualquier otra HU o requisito, es un fallo de la fase 0 y se corrige antes de seguir | Resultado pegado en BRIEF-ORQUESTACION §7 como «línea base», con la lista exacta de HU que TC-008 da por descubiertas, y **confirmado en git antes de la 0.10** en un commit propio de ese único fichero («PerfectDay La Senda v2 fase 0: línea base»): `git status --short PerfectDay` vacío |
| 0.10 | **Contrato de `MatchScreen`** (§4.5, punto 1). Después de la 0.9, para que la línea base sea la del código sin tocar: añadir a `Props` de `apps/client/src/ui/MatchScreen.tsx` las tres propiedades opcionales `frameColor`, `onUnitInfo` y `avisos`, con sus comentarios y `// DEC-077`, **sin usarlas** (ni se desestructuran). Commit propio | `pnpm format:check && pnpm lint && pnpm typecheck && pnpm --filter @perfectday/client build` en verde; `git diff --stat` del commit: un fichero, solo líneas añadidas |

## 6. Rondas y carriles

### 6.1 Carriles

| Carril | Nombre | Qué hace | Encargo |
|---|---|---|---|
| N | Núcleo y datos | `packages/content` (esquema y `senda.json`) y `packages/senda` salvo `bots/`. No adapta código de otros carriles | [BRIEF-N](senda-v2/BRIEF-N-nucleo.md) |
| A | Arte y cimientos visuales | Paleta, tipografías, iconos `ui.*`, sprites que faltan, componentes `Icono`, `Ayuda`, `Retrato`, `Popup` y la leyenda | [BRIEF-A](senda-v2/BRIEF-A-arte.md) |
| U | Pantalla de partida común | Línea de tiempo horizontal, tablero centrado con marco, capas de alcance, paneles de combate (DEC-077) | [BRIEF-U](senda-v2/BRIEF-U-combate.md) |
| C | Cliente de La Senda | `apps/client/src/ui/senda`, `game/senda`, E2E de La Senda y guía de prueba | [BRIEF-C](senda-v2/BRIEF-C-cliente.md) |
| S | Simulador y calibración | `packages/senda/src/bots`, `apps/sim/src/senda.ts` y los valores numéricos de `senda.json` | [BRIEF-S](senda-v2/BRIEF-S-simulador.md) |

Por qué dos carriles nuevos respecto a v1: la pantalla de partida es de todos los modos y sus ficheros no son de La Senda (carril U); y los iconos, la paleta y los componentes base los necesitan U y C a la vez, así que deben existir antes (carril A).

### 6.2 Rondas

| Ronda | Nombre | Qué se puede jugar al terminar | Carriles | Casos de test |
|---|---|---|---|---|
| R1 | Reglas v2 y cimientos | Una senda completa con reloj por tramos, Experiencia por participación, plazas de pago y muerte permanente, contra los rivales de v1, en la interfaz actual adaptada; la pantalla de combate nueva en todos los modos | **Secuencial**, de uno en uno: A → U → N → S → C (§6.3) | TC-580..674 |
| R2 | Rivales y pantallas | Rivales por plantilla con arquetipos, asaltos y despliegue rival; luz v2; todas las pantallas de La Senda rehechas | N y U en paralelo; después S y C (en dos partes) en paralelo; al final, la integración de C | TC-675..769 |
| R3 | Calibración, enseñanzas de rival y pulido | Los 34 indicadores medidos en los dos modos, ascensiones v2, enseñanzas de rival, accesibilidad y guía de prueba | S (parte 1) y U; después N; después C, A y S (parte 2); al final, la integración de C | TC-770..829 |

Cada ronda termina jugable, pero **las tres se encadenan sin esperar a que Miki juegue** (decisión de Miki, como en v1): su prueba es al final de R3. La sesión orquestadora solo se detiene ante un bloqueo, un fallo de verificación que no pueda resolver o una calibración que no converge.

### 6.3 Orden dentro de una ronda

**R1 es secuencial** (decisión de Miki, 2026-11-20): un solo carril en marcha cada vez, en este orden: **A → U → N → S → C**. R2 y R3 mantienen los carriles en paralelo que estaban planificados.

Por qué ese orden en R1:

1. Miki fijó la cadena **N → S → C**: N cambia el contrato; S adapta los jugadores automáticos y el simulador sobre lo que deja N; C adapta el cliente sobre lo que dejan los dos. Van seguidos y cada uno parte de lo que entregó el anterior.
2. **No hay puente de compilación**: ningún carril adapta código de otro. Desde que entra N hasta que termina C, `bots/`, el simulador y el cliente de La Senda no compilan; lo arregla cada dueño cuando le toca.
3. **A va el primero**: no depende de nadie, y U y C usan sus componentes e iconos.
4. **U va antes que N**: trabaja sobre el cliente y necesita que compile y que sus E2E arranquen. Sin puente, las dos únicas posiciones posibles para U son antes de N o después de C. Antes de N, C adapta sus E2E una sola vez, ya sobre la pantalla de combate nueva; después de C habría que relanzar a C para adaptarlos otra vez.

Todos los carriles de una ronda se fusionan en la **rama de ronda** (`perfectday/senda2-r<n>`, §6.6), no en `perfectday/senda`. En R1 cada carril nace de la rama de ronda tal como la dejó el anterior (S parte de lo de N; C, de lo de S). **`perfectday/senda` recibe una sola fusión por ronda, al cerrarla y con todo en verde** (§6.3.1).

```mermaid
flowchart LR
  F0[Fase 0<br/>sesión orquestadora] --> A1[R1 · A]
  A1 --> U1[R1 · U]
  U1 --> N1[R1 · N]
  N1 --> S1[R1 · S]
  S1 --> C1[R1 · C]
  C1 --> X1[Cierre de R1<br/>fusión en perfectday/senda]
  X1 --> N2[R2 · N]
  X1 --> U2[R2 · U]
  N2 --> C2[R2 · C partes 1 y 2]
  U2 --> C2
  N2 --> S2[R2 · S]
  S2 --> X2[R2 · integración de C<br/>y cierre]
  C2 --> X2
  X2 --> S3[R3 · S parte 1<br/>calibración]
  X2 --> U3[R3 · U]
  S3 --> N3[R3 · N<br/>ajustes, apoyos y enseñanzas de rival]
  N3 --> C3[R3 · C]
  N3 --> A3[R3 · A]
  N3 --> S3b[R3 · S parte 2<br/>enseñanzas, recalibración e informe]
  U3 --> X3
  A3 --> X3
  S3b --> X3
  C3 --> X3[R3 · integración de C y cierre<br/>prueba de Miki]
```

| Ronda | Paso | Se lanza | Depende de (ya fusionado en la rama de ronda) | Se fusiona en la rama de ronda, por este orden |
|---|---|---|---|---|
| R1 | 1 | A, solo | Fase 0 | A |
| R1 | 2 | U, solo | A | U |
| R1 | 3 | N, solo (N1-01 a N1-11) | A y U | N, con su verificación de núcleo en verde (§10.1) |
| R1 | 4 | S, solo | N | S, con su verificación de núcleo y simulador en verde |
| R1 | 5 | C, solo | S | C, con la verificación completa y la batería E2E completa en verde |
| R1 | 6 | Cierre de ronda (BRIEF-ORQUESTACION §2.5) | Los cinco | La rama de ronda, en `perfectday/senda` |
| R2 | 1 | N y U, en el mismo mensaje (U no depende de N) | R1 cerrada | **U; después N**. El orden es fijo: si N termina antes, espera a U |
| R2 | 2 | S y C parte 1 (C2-01 a C2-06), en el mismo mensaje | N **y U** (C2-12 usa `avisos` y `onUnitInfo`, ya implementadas) | — |
| R2 | 3 | C parte 2 (C2-07 a C2-12), en su mismo worktree y rama | Informe de C parte 1 | S |
| R2 | 4 | Integración de C (BRIEF-ORQUESTACION §2.4) | S; informe de C parte 2 | C |
| R2 | 5 | Cierre de ronda | Todos | La rama de ronda, en `perfectday/senda` |
| R3 | 1 | S parte 1 (S3-01 y S3-02) y U, en el mismo mensaje | R2 cerrada | **U; después S** |
| R3 | 2 | N (N3-01 a N3-03) | S parte 1 | N |
| R3 | 3 | C, A y S parte 2 (S3-04, S3-05 y S3-03), en el mismo mensaje | N (A necesita los `iconId` que añade N3-01; S, las reglas de N3-02 y N3-03) | **A; después S** |
| R3 | 4 | Integración de C | A y S; informe de C | C |
| R3 | 5 | Cierre de ronda | Todos | La rama de ronda, en `perfectday/senda` |

Por qué ese orden de fusión en R2 y R3: U y A no comparten ficheros con nadie y se fusionan antes para comprobarlos sobre una base en verde; S solo cambia `bots/`, el simulador y números de `senda.json`; C es quien más depende de los demás y se fusiona el último, después de traer a su rama todo lo demás, para que sus E2E corran contra el conjunto. El orden es fijo aunque un carril termine antes que otro: así cada fila de las tablas de §6.3.1 describe un único estado.

#### 6.3.1 Estado del árbol entre fusiones

Dos reglas:

1. **`perfectday/senda` no recibe nunca un rojo de un carril, y tiene un único rojo conocido: TC-008, desde la fase 0 hasta el cierre de R1.** Solo recibe los commits de la fase 0 y la fusión de cierre de cada ronda, y esta solo cuando la rama de ronda pasa la verificación de §10.1, la batería E2E completa y `tests/run_tests.py` (con TC-006 y TC-008), salvo los inestables de la línea base. El rojo conocido, con exactitud:
   - **Qué**: TC-008 (cobertura de historias), que solo ejecuta `tests/run_tests.py`; no forma parte de `pnpm test` ni de la verificación de §10.1, que están en verde.
   - **Desde cuándo**: el commit de la tarea 0.8, que da de alta las quince historias nuevas (tarea 0.3) sin casos. **Hasta cuándo**: la fusión de cierre de R1, que trae los casos de la tabla de §6.5.1; un cierre de R1 con TC-008 en rojo no es válido (§10.2).
   - **Por qué solo eso**: TC-008 falla únicamente por HU-049 a HU-053 y HU-060 a HU-069 (lo comprueba la 0.9 con su `cobertura.log`; cualquier otra historia o requisito en esa lista es un fallo de la fase 0 y se corrige antes de seguir). En ese intervalo `perfectday/senda` no recibe más commits que los de la fase 0 (0.8, la línea base de la 0.9 y la 0.10, que se comprueba en verde), así que no puede aparecer otro.
   - **Ninguna otra causa**: fuera de TC-008 en ese intervalo y de los inestables de la línea base, `perfectday/senda` está siempre en verde (verificación de §10.1, batería E2E completa y TC-006). Desde el cierre de R1, también TC-008.
2. **La rama de ronda puede tener rojos entre fusiones, pero solo los de estas tablas.** Tras cada fusión en la rama de ronda, la sesión orquestadora ejecuta lo que dice la columna «Se comprueba»; un rojo que no esté en «Rojo permitido» es un fallo del carril recién fusionado, que se relanza.

**R1** (cadena A → U → N → S → C):

| Tras fusionar | Se comprueba (en verde) | Rojo permitido en la rama de ronda | Quién lo quita |
|---|---|---|---|
| A | Verificación de §10.1 y batería E2E completa | Ninguno | — |
| U | Verificación de §10.1 y E2E de los demás modos | E2E de La Senda que pasan por la pantalla de combate (`ola3-senda-*.spec.ts`) | C (C1-09) |
| N | Verificación de núcleo (§10.1) | Lo que no compila contra el contrato v2: `pnpm typecheck`, `pnpm test` y `pnpm build` en `packages/senda/src/bots/**`, `packages/senda/test/bots*.test.ts`, `apps/sim` y `apps/client`; todos los E2E (el cliente no carga mientras `ui/senda` importe API eliminada) | S (`bots/`, sus tests y el simulador); C (cliente y E2E) |
| S | Verificación de núcleo y simulador (§10.1) | `pnpm typecheck`, `pnpm test` y `pnpm build` en `apps/client`; todos los E2E | C |
| C | Verificación de §10.1 y batería E2E completa | Ninguno | — |

**R2** (U; N; S; integración de C):

| Tras fusionar | Se comprueba (en verde) | Rojo permitido en la rama de ronda | Quién lo quita |
|---|---|---|---|
| U | Verificación de §10.1 | E2E de La Senda (U2-02 cambia la ficha) | C, en su integración |
| N | Verificación de §10.1, salvo los «rojos heredados» de la lista de N | E2E de La Senda. Rojos heredados: tests de Vitest de S (`bots*.test.ts`) o de C (`apps/client/test/senda.test.ts`) que fallan por un cambio de comportamiento de N (por ejemplo, borrar las plantillas `v1_*`) | S y C, en su primera tarea de la ronda |
| S | Verificación de §10.1, salvo los rojos heredados de C; ninguno en `bots*` | E2E de La Senda; rojos heredados de C | C |
| C (integración) | Verificación de §10.1 y batería E2E completa | Ninguno | — |

**R3** (U; S parte 1; N; A; S parte 2; integración de C):

| Tras fusionar | Se comprueba (en verde) | Rojo permitido en la rama de ronda | Quién lo quita |
|---|---|---|---|
| U | Verificación de §10.1 | E2E de La Senda | C, en su integración |
| S parte 1 | Verificación de §10.1 | E2E de La Senda. Un test de N o de C que falle por un número calibrado es un defecto de ese test (§8.1): petición a su dueño, que se atiende antes de seguir | El dueño del test |
| N | Verificación de §10.1, salvo los rojos heredados de la lista de N | E2E de La Senda; rojos heredados de S y de C | S (parte 2) y C |
| A | Lo mismo que tras N | Lo mismo que tras N | — |
| S parte 2 | Verificación de §10.1, salvo los rojos heredados de C; ninguno en `bots*` | E2E de La Senda; rojos heredados de C | C |
| C (integración) | Verificación de §10.1 y batería E2E completa | Ninguno | — |

Cómo se consigue:

1. **Rama de ronda.** Al abrir cada ronda, la sesión orquestadora crea `perfectday/senda2-r<n>` desde `perfectday/senda` (§6.6). Los worktrees de los carriles nacen de la rama de ronda en el momento de lanzarlos y se fusionan en ella. Así un rojo permitido vive solo en la rama de ronda.
2. **Cadena de R1.** Cada carril de R1 recibe la rama de ronda con todo lo anterior. N trabaja y verifica `packages/content` y `packages/senda` sin `bots/` (verificación de núcleo). S parte de lo de N y deja en verde `bots/`, sus tests y el simulador (verificación de núcleo y simulador). C parte de lo de S, deja en verde el cliente y los E2E y ejecuta la verificación completa. Las órdenes exactas de cada verificación están en §10.1.
3. **Tabla de migración.** N no toca ficheros de S ni de C. Entrega en su informe la tabla «nombre eliminado o cambiado → sustituto» (§4.4, regla 14); la sesión orquestadora la copia en las notas de S y de C.
4. **Sin cuarentena.** Nadie desactiva ni salta un test, propio o ajeno. Un test de S o de C que falla por un cambio de N queda en rojo en la rama de ronda hasta que su dueño lo adapta.
5. **Rojos heredados (R2 y R3).** El contrato queda completo en R1, así que N ya no elimina API y todo sigue compilando. Si un cambio de comportamiento de N rompe un test de Vitest de S o de C, N **no lo toca**: lo lista en su informe (fichero, TC y motivo). La sesión orquestadora pasa la lista al dueño en sus notas y comprueba, tras fusionar a ese dueño, que ya no queda ninguno. Si N necesitara cambiar o quitar algo del contrato, avisa antes (§4): la sesión orquestadora lanza entonces a los carriles que dependen de él en cadena (S y después C), como en R1.
6. **Integración de C** (último paso de R2 y de R3; en R1 no hace falta, porque C es el último de la cadena). Con S, U y A ya fusionados, la sesión orquestadora trae la rama de ronda a la rama de C (`git merge perfectday/senda2-r<n>` en su worktree), ejecuta allí la verificación y la batería E2E **completa** con los puertos de C, y solo entonces fusiona C en la rama de ronda. Si algo falla (lo habitual: un selector de `*-senda-*.spec.ts` que la disposición nueva de U ha movido), relanza a C en ese worktree con la salida del fallo en las «Notas de esta ronda».
7. **Cierre de ronda.** Con todos los carriles fusionados en la rama de ronda y sin ningún agente en marcha, la sesión orquestadora ejecuta en el worktree de la rama de ronda la verificación de §10.1 y `tests/run_tests.py` con los puertos de integración. Solo si todo está en verde fusiona la rama de ronda en `perfectday/senda` (BRIEF-ORQUESTACION §2.5). Si no, relanza al carril dueño del rojo sobre la rama de ronda y repite.

### 6.4 Ficheros con dueño único

Un carril solo toca sus ficheros, **sin excepciones**: no hay puente de compilación. Lo que necesite de otro va a «Peticiones a otros carriles».

| Ruta | Dueño | Notas |
|---|---|---|
| `packages/content/src/senda.ts`, `packages/content/src/senda.test.ts` | N | |
| `packages/content/data/senda.json` | N (estructura, ids y valores de partida); S (solo valores numéricos, al calibrar) | S no añade ni quita claves, ids ni elementos |
| `packages/senda/src/*.ts` (no `bots/`), `packages/senda/test/*.test.ts` que no empiezan por `bots`, `packages/senda/test/helpers.ts`, `packages/senda/test/support.ts` | N | |
| `packages/senda/src/bots/**`, `packages/senda/test/bots*.test.ts`, `apps/sim/src/senda.ts` | S | En R1 los recibe sin compilar (N ha cambiado el contrato) y los adapta en S1-01 |
| `apps/client/src/art/**`, `apps/client/src/board/artPhaser.ts`, `apps/client/public/fonts/**`, `apps/client/src/ui/tokens.css`, `apps/client/src/ui/base/**` (nuevo: `Icono.tsx`, `Ayuda.tsx`, `Retrato.tsx`, `Popup.tsx`, `Leyenda.tsx`, `base.css`), `apps/client/src/game/ayuda.ts` (nuevo), `apps/client/src/ui/base/PruebasUi.tsx` (nuevo, §4.5), `apps/client/test/arte.test.ts` (nuevo), `tests/e2e/v2-arte.spec.ts` (nuevo) | A | `artFor`, `spritesForClass`, `iconsForClass`, `defaultArtId` y `ART_CLASSES` **no cambian** (los fija `apps/client/test/f4-editor.test.ts`, que no es de A); A añade `spriteFor` y `SPRITE_POR_UNIDAD` (§4.5, punto 2). Además, A **crea** `apps/client/src/ui/combate/combate.css` vacío en A1-01 (para poder importarlo desde `main.tsx`); desde ese commit el fichero es de U y A no vuelve a tocarlo |
| `apps/client/src/ui/MatchScreen.tsx`, `BoardView.tsx`, `ActivationStack.tsx`, `ActionPanel.tsx`, `CostBar.tsx`, `ForecastPanel.tsx`, `UnitSheetPanel.tsx`, `CombatLog.tsx`, `EndScreen.tsx`, `apps/client/src/ui/combate/**` (nuevo: `Timeline.tsx`, `PanelUnidad.tsx`; `combate.css` lo deja creado y vacío el carril A), `apps/client/src/board/Board.ts`, `projection.ts`, `animationQueue.ts`, `apps/client/src/game/timeline.ts` (nuevo), `apps/client/test/combate.test.ts` (nuevo), `tests/e2e/v2-combate.spec.ts` (nuevo) | U | U adapta los selectores de los E2E existentes de otros modos (`tests/e2e/f*.spec.ts`, `ola1-*`, `ola2-*`) **solo** donde su cambio de disposición los rompa, conservando su TC: cambia cómo se localiza o se pulsa un elemento, **nunca** una línea `expect(...)`, un valor esperado ni el número de tests, y no añade `skip`. La sesión orquestadora revisa ese diff línea a línea (BRIEF-ORQUESTACION §4). No toca `tests/e2e/*-senda-*.spec.ts`. `MatchScreen.tsx` recibe en la fase 0 las tres propiedades de §4.5 |
| `apps/client/src/ui/senda/**`, `apps/client/src/ui/senda.css`, `apps/client/src/game/senda/**`, `apps/client/test/senda.test.ts`, `tests/e2e/ola3-senda-*.spec.ts`, `tests/e2e/v2-senda-*.spec.ts` (nuevos), `tests/e2e/senda-fixtures.ts`, la sección «Probarlo tú (La Senda)» de `tests/README.md` | C | En R1 los recibe sin compilar y con sus E2E en rojo, y los adapta en C1-01 y C1-09, ya sobre la pantalla de combate de U. En R2 y R3 adapta sus E2E a la disposición de U en la integración de C (§6.3.1) |
| `apps/client/src/ui/App.tsx`, `apps/client/src/main.tsx`, `apps/client/index.html` | A en R1 (importar `tokens.css`, `base.css` y las fuentes; montar `?modo=pruebas-ui`); después nadie | Si otro carril necesita un cambio, es una petición a la sesión orquestadora |
| `tests/cases/TC-NNN-*.md` | Cada carril, los de su rango (§6.5) y los de v1 que fueran de su carril | |
| `package.json`, `pnpm-lock.yaml`, `eslint.config.*`, `tsconfig*.json`, `vitest.config.*`, `tests/e2e/playwright.config.ts`, `tests/run_tests.py`, `tools/**` | Sesión orquestadora | No hace falta ninguna dependencia nueva: las fuentes son ficheros `woff2` |
| `packages/rules-core`, `packages/protocol`, `packages/ai`, `apps/server` | Nadie | |
| `apps/client/src/ui/editor/**`, `apps/client/src/editor/**`, `apps/client/src/game/*.ts` que no se citan arriba (`stackView.ts`, `forecast.ts`, `unitSheet.ts`, `costBar.ts`, `threat.ts`, `encyclopedia.ts`…), `apps/client/src/ui/Enciclopedia.tsx` y las pantallas de los demás modos, los tests de `apps/client/test/` que no se citan arriba (entre ellos `f4-editor.test.ts`, que fija el contrato de `artFor` y de la biblioteca por clase: TC-325), `packages/content/data/catalog.json` | Nadie | Se leen y se usan; no se editan. Si un carril necesita un cambio, es una petición a la sesión orquestadora |
| `okf/**`, `decisions/**`, `GLOSARIO.md` | Sesión orquestadora | Los carriles informan; no editan |

### 6.5 Rangos de casos de test

Último caso existente: TC-577 (v1 reservó hasta TC-579). Los rangos son contiguos y no se solapan. Un TC es un `describe` de Vitest o un `test` de Playwright. Los números que sobren a un carril no se reutilizan. De las reservas de cada carril ya están asignados TC-603 y TC-604 (N, R1: rival tipo y previsualización fuera de fase), TC-706 a TC-708 (N, R2: unidades extra y rango mínimo, jefe final ampliado y sus casos de error) y TC-806 (S, R3: recalibración de cierre).

| Ronda | N | A | C | S | U |
|---|---|---|---|---|---|
| R1 | TC-580..609 | TC-610..619 | TC-620..644 | TC-645..656 | TC-657..674 |
| R2 | TC-675..709 | — | TC-710..749 | TC-750..764 | TC-765..769 |
| R3 | TC-770..779 | TC-818..821 | TC-780..799 | TC-800..811 | TC-812..817 |
| Reserva de la sesión orquestadora | TC-822..829 | | | | |

Los casos de v1 (TC-440..577) siguen siendo de su carril: N los de `packages/senda/test` que no son de bots; S los de `bots*`; C los de `apps/client/test/senda.test.ts` y `tests/e2e/ola3-senda-*`. Cuando v2 cambia lo que prueban, el carril los adapta **conservando su número**; si uno queda sin objeto (por ejemplo, la conversión de UT a minutos), pone `status: obsoleto` en su definición, quita el test y lo informa.

#### 6.5.1 Historias de usuario y sus casos (TC-008)

`tests/run_tests.py` ejecuta TC-008, que falla si alguna historia de `okf/hu/` no tiene, entre las definiciones de `tests/cases/`, al menos un caso con el tag `happy-path` y otro con `error-path` que la citen en `traces_to`. La fase 0 crea quince historias nuevas sin casos (TC-008 queda en rojo en la línea base, tarea 0.9) y **el cierre de R1 debe dejarlo en verde**. Para eso, cada caso de esta tabla lleva en su `traces_to` la historia de su fila (un caso puede citar varias), además de `ESP-012`. Las columnas de R1 son obligatorias; las de R2 y R3 amplían la cobertura cuando llega la pantalla o la regla completa.

| Historia | R1, camino feliz | R1, camino de error | R2 (feliz · error) | R3 (feliz · error) |
|---|---|---|---|---|
| HU-049 Planificar el día por tramos | TC-583, 584 y 586 (N); TC-629 y 638 (C) | TC-585 (N); TC-630 (C) | TC-733 · TC-734 | — |
| HU-050 Ganar experiencia participando | TC-587 (N); TC-635 (C) | TC-588 (N); TC-637 (C) | TC-688 y 728 · TC-730 | TC-774 · — |
| HU-051 Comprar una plaza de despliegue | TC-589 y 591 (N) | TC-590 (N) | TC-720 · TC-721 | — |
| HU-052 Afrontar un encuentro desequilibrado | TC-580 (N: los datos v2 expresan cada rival como plantilla con asaltos) y TC-600 (N) | TC-581 (N: plantilla inválida) y TC-594 (N: perder termina la senda) | TC-680, 681, 682, 686, 687, 690, 691, 697, 706, 707, 718, 719 y 722 · TC-683, 689, 692, 708 y 724 | TC-786 · — |
| HU-053 Jugar con muerte permanente | TC-592 y 595 (N); TC-626 (C) | TC-594 (N); TC-628 (C) | TC-738 y 739 · — | TC-786 · — |
| HU-060 Leer la línea de tiempo del combate | TC-659, 660, 661, 663 y 664 (U) | TC-662 (U) | TC-765 · TC-766 | TC-812 y 813 · TC-814 |
| HU-061 Ver el alcance en el tablero | TC-665 y 667 (U) | TC-666 (U) | — | — |
| HU-062 Consultar la ficha de una unidad | TC-596 (N: desglose de atributos) y TC-668 (U: panel de unidad y «Ficha completa») | TC-669 (U) | TC-713, 714, 741 y 767 · TC-715 | — |
| HU-063 Saber para qué sirve cada atributo e icono | TC-614, 615 y 617 (A) | TC-616 (A) | — | TC-818 · — |
| HU-064 Ascender viendo qué cambia | TC-597 y 603 (N) | TC-604 (N) | TC-725 y 726 · TC-727 | — |
| HU-065 Leer el tiempo de la senda en la cabecera | TC-623 y 624 (C) | TC-625 (C) | — | TC-784 · TC-785 |
| HU-066 Consultar reliquias, pactos y maldiciones | TC-624 (C: reliquias llevadas en la cabecera, con su detalle) y TC-591 (N) | TC-625 (C: sin reliquias) | TC-716, 735 y 743 · TC-717 | TC-819 · — |
| HU-067 Comprar plazas y desplegar | TC-631, 632 y 633 (C) | TC-634 (C) | TC-718 y 720 · TC-721 | — |
| HU-068 Ver la Experiencia ganada y elegir el botín | TC-635 y 636 (C) | TC-637 (C) | TC-728 y 729 · TC-730 | TC-788 · TC-789 |
| HU-069 Comprar y descansar con el coste a la vista | TC-629, 632 y 633 (C) | TC-630 y 634 (C) | TC-731, 732 y 733 · TC-734 | — |

Reglas:

1. Cada carril escribe el `traces_to` de sus casos según esta tabla. Un caso que no aparece en ella traza a la historia que le corresponda por su contenido o, si no tiene historia, a su requisito (BRIEF-COMUN §5.1).
2. Las historias de v1 (HU-041 a HU-048) ya tienen casos. Al marcar `obsoleto` un caso de v1, el carril conserva el fichero y comprueba que su historia sigue teniendo otro caso feliz y otro de error con test; si no, añade esa historia al `traces_to` de un caso nuevo equivalente y lo dice en su informe.
3. La sesión orquestadora comprueba la tabla al revisar cada informe (BRIEF-ORQUESTACION §4) y TC-008 la verifica en el cierre de la ronda. Un cierre con TC-008 en rojo no es válido (§10.2).

### 6.6 Worktrees, ramas y puertos

- Raíz del repositorio git: `/Users/miki/Desarrollo/GIT`; el proyecto es su carpeta `PerfectDay/`. `W` = `/Users/miki/Desarrollo/GIT/.claude/worktrees`.
- **Integración**: worktree `W/senda-base`, rama `perfectday/senda` (ya existen). Solo recibe los commits de la fase 0, la fusión de cierre de cada ronda y los commits de documentación del cierre.
- **Rama de ronda**: rama `perfectday/senda2-r<n>` en el worktree `W/senda2-r<n>`, creados desde `perfectday/senda` al abrir la ronda. En ella se fusionan los carriles y se ejecuta la verificación del cierre.
- **Carriles**: un worktree por rama, con el mismo sufijo. Rama `perfectday/senda2-<carril>-r<n>` y worktree `W/senda2-<carril>-r<n>`, en minúsculas (`perfectday/senda2-n-r1` en `W/senda2-n-r1`), creados **desde la rama de ronda** en el momento de lanzar. En R1 eso hace que S nazca de lo de N y C de lo de S.
- **Sufijo: siempre el siguiente libre.** Todo lanzamiento que necesita una rama nueva (un relanzamiento tras fusionar, una petición entre carriles o la parte 2 de S en R3) usa el primer sufijo de la serie vacío, `b`, `c`, `d`… para el que no exista **ni** la rama `perfectday/senda2-<carril>-r<n><sufijo>` **ni** el worktree `W/senda2-<carril>-r<n><sufijo>`. Se comprueba antes de crear (`git branch --list "perfectday/senda2-<carril>-r<n>*"` y `git worktree list`); nunca se da por supuesta una letra. La parte 2 de S en R3 será normalmente `s-r3b`, pero `s-r3c` si una petición ya ocupó la `b`.
- Un relanzamiento **antes de fusionar** (informe parcial, las dos partes de C en R2, integración de C) reutiliza el mismo worktree y la misma rama.
- El worktree de un carril se retira después de fusionarlo y el de la rama de ronda, al cerrar la ronda; las ramas fusionadas se conservan hasta que Miki confirme que se pueden borrar. **Antes de retirar cualquier worktree se copia a `senda-base` lo que no está en git** (`tests/evidence/` y `tests/results/`, sobre todo `tests/results/senda-balance/` del carril S): están en `.gitignore`, `git status` no los ve y `git worktree remove` los borra (BRIEF-ORQUESTACION §2, paso 7, y §2.5, paso 13).
- Puertos: integración y rama de ronda, cliente 5187 y servidor 2587 (nunca con un agente en marcha, y comprobando antes que están libres). Carril C, 5191 y 2591. Carril U, 5192 y 2592. Carril A, 5193 y 2593. **Nunca 5173 ni 2567** (son de Miki).

## 7. Tareas por ronda y carril

Resumen. El detalle de cada tarea (ficheros, qué cambiar, forma esperada, criterio de hecho y reglas cerradas) está en el encargo del carril, con los mismos identificadores. Formato del identificador: `<carril><ronda>-<número>`.

### 7.1 Ronda 1 — Reglas v2 y cimientos

Orden de ejecución, de uno en uno: A, U, N, S y C (§6.3). La tabla va agrupada por carril.

| Tarea | Qué | Casos |
|---|---|---|
| N1-01 | Esquema y tipos v2 completos (§4.1 y §4.2); `senda.json` versión 2 con la estructura nueva, los rivales de v1 expresados como plantillas mínimas y las ascensiones de v1 convertidas a rutas de v2 | TC-580, 581 |
| N1-02 | Renombrado galones → experiencia en datos, tipos, eventos y efectos | TC-582 |
| N1-03 | Reloj por tramos: `clock.ts`, marchas, descansos, plazo, refuerzos, vigilia, encuentros | TC-583, 584, 585 |
| N1-04 | Tramos de batalla: `battleStretches` y reliquias de tiempo | TC-586 |
| N1-05 | Participación y experiencia: `participants`, reparto, botín «Experiencia», entrenar y encuentros de pago (§4.4, regla 5) | TC-587, 588 |
| N1-06 | Plazas: estado, `deploySlots`, `slotOffer`, `comprarPlaza` en mercado y campamento, reliquias de plazas | TC-589, 590, 591 |
| N1-07 | Muerte permanente: `createRun`, resolución en los dos modos, recluta en campamento, `soloModo`, «Último aliento», puntuación y `shareText` | TC-592, 593, 594, 595 |
| N1-08 | API para la interfaz: `attrBreakdown`, `previewAscension`, `rivalCatalog` en su forma mínima, `typicalRival` (rival tipo: el soldado de rango 1), `clockParts`, `Llegada` en tramos | TC-596, 597, 603, 604 |
| N1-09 | Guardado: `version: 2`, `parseRun` con `VERSION` | TC-598 |
| N1-10 | Adaptación de los tests de v1 (TC-440..553) y helpers de test nuevos (§8.2) | TC-599 (helpers) |
| N1-11 | Sendas completas al azar en los dos modos, determinismo y `legalActions` ≡ `applyAction` | TC-600, 601, 602 |
| A1-01 | `tokens.css` con la paleta y tipografías empaquetadas | TC-610 |
| A1-02 | Primitiva `path` y tipo `ui` en la biblioteca; `ArtSvg` y `artPhaser` la pintan | TC-611 |
| A1-03 | Los iconos del inventario de ESP-011 §4 | TC-612 |
| A1-04 | Sprites del druida (`sprite.druid.*` por unidad, no por clase), `sprite.generica` y la función nueva `spriteFor`, que nunca devuelve vacío; `artFor` y la biblioteca por clase no cambian (§4.5, punto 2) | TC-613 |
| A1-05 | `game/ayuda.ts` (tabla única de textos), componentes `Icono`, `Ayuda`, `Retrato`, `Popup` y página de pruebas `?modo=pruebas-ui` | TC-614, 615, 616 |
| A1-06 | `Leyenda` (popup con H y «?») | TC-617 |
| C1-01 | Poner el cliente de La Senda a compilar y correcto contra el contrato v2 (lo recibe sin compilar): formatos en tramos, textos «Experiencia» | TC-620 |
| C1-02 | Guardado v2 y descarte de la senda v1 | TC-621, 622 |
| C1-03 | Cabecera por franjas y tramos, plazo, vela, plazas y sello del modo | TC-623, 624, 625 |
| C1-04 | Selector de muerte permanente en el inicio; sello en continuar, fin, crónica y compartir | TC-626, 627, 628 |
| C1-05 | Mapa y descansos en tramos con previsualización en la cabecera | TC-629, 630 |
| C1-06 | Despliegue por plazas; compra de plaza en mercado y campamento; recluta en campamento | TC-631, 632, 633, 634 |
| C1-07 | Tras la batalla: UT y tramos, participación, Experiencia, muertes con epitafio o caídas | TC-635, 636, 637 |
| C1-08 | Medidor del tramo en la cabecera de combate de La Senda | TC-638 |
| C1-09 | Adaptación de los E2E de v1 (TC-458..569) y de `senda-fixtures.ts` | TC-639 (fixtures) |
| S1-01 | Poner `bots/`, sus tests y el simulador a compilar contra el contrato v2 (los recibe sin compilar); políticas adaptadas (tramos, experiencia, plazas, modo, reclutar) | TC-645, 646, 647 |
| S1-02 | `runSenda` y argumentos del simulador: modo, `--set ruta=valor` y `--hilos=N` | TC-648, 649 |
| S1-03 | Informe v2: indicadores medibles en R1 (1–9, 13, 14, 18–26 y 28–31) en los dos modos | TC-650, 651, 652 |
| S1-04 | Calibración parcial: paso 1 (experiencia) y `utPorTramo` | TC-653 (humo) |
| U1-01 | Disposición en tres columnas con el tablero centrado y enmarcado; `frameColor` | TC-657, 658 |
| U1-02 | Línea de tiempo horizontal (`Timeline`) y su modelo (`game/timeline.ts`), en UT relativas y con las unidades de una misma UT lado a lado dentro de un corchete | TC-659, 660, 661, 662 |
| U1-03 | Ataques preparados en la línea de tiempo y fantasma predictivo | TC-663, 664 |
| U1-04 | Capas de alcance con color, trama y borde; retícula de objetivo; leyenda del tablero | TC-665, 666 |
| U1-05 | Sprites siempre, bases por bando, barra de PV, anillo de activa, insignia de preparación | TC-667 |
| U1-06 | Panel de unidad activa con iconos y ayuda; barra de acciones; `onUnitInfo` | TC-668, 669 |
| U1-07 | Pronóstico y registro de combate con iconos; estados vacíos | TC-670 |
| U1-08 | Regresión de los demás modos: E2E existentes (sin los de La Senda, que son de C) en verde con la disposición nueva | TC-671, 672 |

### 7.2 Ronda 2 — Rivales y pantallas

| Tarea | Qué | Casos |
|---|---|---|
| N2-01 | Catálogo de rivales, tanda 1: morralla, hondero, bruto, escudero, tirador, portaestandarte, chamán, con sus armas, hechizos, apoyos y estados | TC-675, 676 |
| N2-02 | Catálogo de rivales, tanda 2: hostigador, hechicero, artillero, acechador, verdugo, campeón | TC-677 |
| N2-03 | `rivalCatalog`, `runCatalog` con rivales, validación, afinidades y `spriteId` de arquetipos y de `sprites` (§4.5, punto 2) | TC-678, 679 |
| N2-04 | Plantillas de encuentro: sorteo por tipo, acto y luz; presupuesto, mínimo y máximo de unidades, escalado por día | TC-680, 681, 682, 683 |
| N2-05 | Despliegue rival (`zona`, `flancos`, `dosBordes`, `adelantado`) y ajustes de asalto | TC-684, 685 |
| N2-06 | Asaltos: encadenado, relevo, PV y PM arrastrados, bloqueadas, tramos y experiencia una vez | TC-686, 687, 688, 689 |
| N2-07 | Élites y jefes por plantilla (familia de jefe: el del acto 2, de otra élite); jefe final en dos asaltos; refuerzos del plazo; unidades extra, rango mínimo, asalto extra y guardia (§4.4, regla 18) | TC-690, 691, 692, 706, 707 |
| N2-08 | «Sentencia»: reparto, tope, aviso y variante de unidad | TC-693, 694 |
| N2-09 | Luz v2: afinidades, crepuscular, botín nocturno, arco de sombras, apoyos de luz | TC-695, 696 |
| N2-10 | `Llegada.rival` y los cuatro avisos de §4.4, regla 15 (incluido `fueraDeZona`); modificadores v2 | TC-697, 698 |
| N2-11 | Economía y compañías: vendas, caídas del modo clásico, día perfecto, puntuación, Los Cazadores (arquero, asesino, lancero y druida en la reserva), hito de Los Noctámbulos, regla del generador (mercado o campamento antes de la cuarta etapa; `etapas + 1` paradas por acto), oferta de afinidad distinta | TC-699, 700, 701, 702 |
| N2-12 | Ascensiones v2: las siete como ajustes numéricos por ruta (tabla de ESP-010 §4.6) | TC-703, 708 |
| N2-13 | Sendas completas al azar con todo, en los dos modos; batallas atascadas | TC-704, 705 |
| C2-01 | Mapa rehecho: iconos, caminos en tramos, panel de detalle con plantilla y asaltos, tira de compañía | TC-710, 711, 712 |
| C2-02 | Ficha de unidad en popup (propia y rival), con desglose de atributos | TC-713, 714, 715 |
| C2-03 | Inventario de reliquias, pactos y maldiciones con sus tres estados (llevada, descubierta, sin descubrir) y registro de las vistas en la crónica | TC-716, 717, 743 |
| C2-04 | Pantalla previa: rival por asaltos, avisos, plazas, compañía, «potenciar o añadir» | TC-718, 719, 720, 721 |
| C2-05 | Relevo entre asaltos y batalla retomable por asalto | TC-722, 723, 724 |
| C2-06 | Ascenso con previsualización | TC-725, 726, 727 |
| C2-07 | Botín y Experiencia en una pantalla; «qué pasaría» | TC-728, 729, 730 |
| C2-08 | Mercado por puestos con cesta; campamento; descanso | TC-731, 732, 733, 734 |
| C2-09 | Reliquias en botín, mercado y cabecera con el mismo detalle | TC-735 |
| C2-10 | Encrucijada y mal encuentro con piel nueva e iconos | TC-736, 737 |
| C2-11 | Inicio, elección de compañía, fin y crónica con piel nueva, retratos y epitafios | TC-738, 739, 740 |
| C2-12 | Ficha de rival y avisos (Sentencia, fuera de zona, refuerzos) en combate | TC-741, 742 |
| S2-01 | Políticas: plantillas, relevo, luz v2; «ancho», «alto» y «nocturno» | TC-750, 751, 752, 753 |
| S2-02 | Métricas de batalla: unidades y coste por bando, golpes por baja, primera baja, Sentencia, plantilla | TC-754, 755 |
| S2-03 | Duelo de luz en élites y jefes; ventaja crepuscular | TC-756 |
| S2-04 | Informe con los 34 indicadores y sus objetivos por modo | TC-757, 758 |
| S2-05 | Calibración: pasos 2 a 5 (§9) | TC-759 (humo) |
| U2-01 | Ajustes que traigan las notas de la ronda, si los hay, y avisos de combate genéricos (insignia sobre unidades marcadas) | TC-765, 766 |
| U2-02 | La ficha en popup sustituye a `UnitSheetPanel` en todos los modos | TC-767 |

### 7.3 Ronda 3 — Calibración, enseñanzas de rival y pulido

> **Cambio por [[DEC-083]] (decisión de Miki del 2026-11-21, tras el cierre de R2).** Se añade **N3-01b**: supervivencia de la compañía solo en La Senda (catálogo derivado y números de `senda.json`, sin tocar `catalog.json` ni `rules-core`), plantillas con núcleo mínimo y relleno por presupuesto, y AM de La Estratega suficiente para Sentencia; casos en el rango de N de R3 (TC-770..779). El carril S añade el indicador 35 (golpes por baja propia: mediana 2 o más; bajas propias de un solo golpe, 35 % como máximo), calibra el mínimo del hito de Los Noctámbulos hasta que el 34 cumpla y puede ampliar `--set` para claves con punto. Orden de R3: N (N3-01, N3-01b, N3-02 y N3-03) y U en el mismo mensaje; después C, A y S (partes 1 y 2 seguidas, en la misma rama); fusión U, N, A, S e integración de C.

| Tarea | Qué | Casos |
|---|---|---|
| S3-01 | Calibración completa: pasos 6 y 7 y confirmación con 1 000 sendas en los dos modos | TC-800, 801 |
| S3-02 | Ascensiones 0 a 7: efecto de cada una | TC-802 |
| S3-05 | Recalibración de cierre con N3-02 y N3-03 activos: los 34 indicadores y los dos de enseñanzas de rival, en los dos modos (paso 9 de §9) | TC-806 |
| S3-03 | Informe final (tras S3-05), propuesta de texto para DEC-074 y lista de desviaciones | TC-803 |
| S3-04 | Enseñanzas de rival: lista final de piezas enseñables por rendimiento en duelos, políticas que las valoran, indicador de uso y de ventaja (paso 8 de §9) | TC-804, 805 |
| N3-01 | Peticiones de C, S y U acumuladas; tests de N que fijen algún número; `iconId` (`ui.reliquia.<id>`) en todas las reliquias, pactos y maldiciones de `senda.json` | TC-770 a 773 según haga falta |
| N3-02 | `experiencia.participaApoyo` (apoyos que cubren), activado en datos | TC-774 |
| N3-03 | Enseñanzas de rival: `rivales.ensenables`, `ensenanzasVistas`, trofeo de élite y jefe, botín y mercado (§4.4, regla 13) | TC-775, 776, 777 |
| C3-01 | Accesibilidad de La Senda: teclado, foco, lector de pantalla, movimiento reducido | TC-780, 781, 782, 783 |
| C3-02 | Responsive a 1200 px y estados vacíos y de error de todas las pantallas | TC-784, 785 |
| C3-03 | Recorrido completo E2E en los dos modos con guardados inyectados | TC-786, 787 |
| C3-04 | Guía «Probarlo tú (La Senda v2)» | — |
| C3-05 | Enseñanzas de rival en la interfaz: carta «Trofeo» con «lo llevaba…», oferta del mercado y ficha | TC-788, 789 |
| U3-01 | Accesibilidad del combate: atajos, lista ordenada de la línea de tiempo, escala de grises | TC-812, 813, 814 |
| A3-01 | Contraste de la paleta y glifos de reliquias: una entrada `ui.reliquia.<id>` por cada `iconId` que N3-01 ha puesto en `senda.json` (A se lanza después de N) | TC-818, 819 |

## 8. Política de tests

Lo que falló en v1 y cómo se evita:

| Fallo de v1 | Regla de v2 |
|---|---|
| Tests que fijaban números de balance y se rompieron al calibrar | §8.1: ningún test fija un valor de `senda.json` que el carril S pueda cambiar |
| Ascensos pendientes que cambiaban la fase esperada | Helper `resolverAscensos` y regla «tras toda acción que pueda dar experiencia, el test resuelve los ascensos antes de comprobar la fase» (§8.2) |
| Compañías bloqueadas que rompieron casos E2E | Las fixtures inyectan siempre la crónica con todos los desbloqueos (`cronicaCompleta()`), salvo el caso que prueba el bloqueo |
| Tests inestables ajenos (TC-436, TC-158, TC-162, TC-149) | Línea base de la fase 0 (tarea 0.9) y protocolo de §8.4 |
| Carriles en paralelo sobre un contrato que cambiaba | R1 secuencial sobre la rama de ronda; `perfectday/senda` solo recibe rondas enteras en verde (§6.3.1) |
| E2E que dependían del resultado de una batalla | Guardados construidos con `serializeRun` para forzar cada situación |

### 8.1 Valores exactos frente a invariantes

| Se prueba con valor exacto | Se prueba solo como invariante o leyendo `ctx.config` |
|---|---|
| Aritmética del reloj con una configuración de prueba fijada en el propio test (`withConfig`): día, franja, tramo, `battleStretches` | Cualquier número de `senda.json`: precios, umbrales, presupuestos, tramos de marcha, plazo, curas, probabilidades |
| Códigos de error y transiciones de fase | «El precio de la siguiente plaza es `config.compania.preciosPlaza[i]` por su multiplicador» |
| Determinismo: misma semilla, mismo resultado (se compara consigo mismo, no con un valor guardado) | «Una batalla de `k × utPorTramo` UT gasta `k` tramos» con `k` y `utPorTramo` leídos o fijados por `withConfig` |
| Forma de los tipos y de lo serializado | «Ningún rival tiene menos de `unidadesMin[acto]` unidades ni más de `unidadesMax[acto]` por asalto» en 1 000 semillas |
| Textos de interfaz fijos (títulos, etiquetas) | Textos con números: el E2E los compone con la configuración (`sendaCtx().config`) |
| Los 34 indicadores: **nunca en un test**. Los mide el simulador; los tests de S comprueban la forma del informe, no sus valores | |

Regla para el carril N: un test que necesite un número concreto lo fija él con `withConfig` (por ejemplo `utPorTramo: 10`), no confía en el valor del fichero. Regla para el carril S: si al calibrar falla un test de N o de C por un número, es un defecto de ese test: va a «Peticiones a otros carriles», no se cambia el número de vuelta.

### 8.2 Helpers de test

| Helper | Dónde | Qué hace | Lo crea |
|---|---|---|---|
| `resolverAscensos(ctx, run)` | `packages/senda/test/helpers.ts` | Mientras la fase sea `ascenso`, asigna la primera opción; devuelve la senda en la fase siguiente | N1-10 |
| `sinAscensos(ctx, run)` | Ya existe | Senda cuyos umbrales no se alcanzan (para tests que no tratan de ascensos) | — |
| `newRun(ctx, seed, companyId, opts)` | Ya existe; gana `opts.muertePermanente` y `opts.plazas` | Crea la senda en el modo pedido | N1-10 |
| `fakeOutcome(setup, { ganador, ut, caidas, participantes })` | Ya existe; se amplía | Fabrica el resultado de un asalto con sus eventos de dominio (ataques, hechizos, bajas) para probar participación y muertes sin jugar la batalla | N1-10 |
| `ganarParada(ctx, run, opts)` | Nuevo | Encadena `desplegar`, `fakeOutcome` y `resolveBattle` por todos los asaltos de la parada y resuelve los ascensos | N1-10 (un asalto); N2-06 (varios) |
| `enFase(ctx, fase, opts)` | Nuevo | Devuelve una senda válida en esa fase construida con acciones legales | N1-10 |
| `cronicaCompleta()` | `tests/e2e/senda-fixtures.ts` | Crónica con todos los desbloqueos de `senda.json` | C1-09 |
| `conPlazas(run, n)`, `enModo(clasico)`, `enTramo(franja, tramo)`, `conMuerta(run, key)`, `enRelevo(run)` | `tests/e2e/senda-fixtures.ts` | Guardados inyectables para cada situación | C1-09 y C2-05 |

### 8.3 Evidencias e informe

- Convención de v1 sin cambios ([[DEC-023]], ESP-009 §7): un `.md` por caso en `tests/cases/` con `traces_to` hacia su HU (HU-041 a HU-053 y HU-060 a HU-069) y hacia `ESP-012`; el título de cada `it` de Vitest y de cada `test` de Playwright empieza por `TC-NNN`; los caminos de error llevan `[alternativo]` y el tag `error-path`.
- Vitest: `evidence("TC-NNN", "nombre.json", contenido)` del `support.ts` de su paquete. Playwright: `import { expect, test } from "./evidence"` y `await evidencia(page, "paso")` en cada punto clave (al menos inicio, punto clave y fin). **Todo caso de interfaz deja capturas.**
- Las evidencias quedan en `tests/evidence/<fecha UTC>/<TC>/`. Un caso sin evidencia no cuenta como probado.
- Cada HU de v2 tiene al menos un caso de camino feliz y uno de error **ya al cerrar R1**: el reparto es la tabla de §6.5.1 y lo verifica TC-008.
- Informe de cada cierre de ronda, en `senda-base`: `PD_E2E_CLIENT_PORT=5187 PD_E2E_SERVER_PORT=2587 python3 tests/run_tests.py` (genera `tests/results/report.html` y ejecuta TC-006 y TC-008). **Siempre con esos puertos**, comprobando antes que están libres. Se ejecuta en el worktree de la rama de ronda antes de la fusión de cierre (BRIEF-ORQUESTACION §2.5).

### 8.4 Tests inestables ajenos

1. La línea base de la fase 0 dice cuáles lo eran antes de v2.
2. Un carril que vea fallar un test que no ha tocado lo repite una vez. Si pasa, lo anota como «inestable». Si falla de nuevo, es un fallo real y lo informa con su salida.
3. Excepción para el carril U: toca la pantalla de partida, que es la que ejercitan TC-162 y TC-436. Si fallan en su rama, los ejecuta 3 veces en su rama y lo dice en su informe; la sesión orquestadora los ejecuta 3 veces en la rama de ronda tal como estaba antes de fusionarlo: solo son «ajenos» si fallan también ahí.
4. Nadie desactiva, salta ni modifica un test ajeno, **sin excepciones** (no hay cuarentena). Un test ajeno que falla por un cambio propio se lista en el informe y lo adapta su dueño (§6.3.1). La sesión orquestadora no cierra una ronda con un test en rojo que no esté en la línea base; TC-008 solo es «rojo esperado» hasta el cierre de R1.
5. Los E2E de La Senda (`tests/e2e/*-senda-*.spec.ts`) pueden estar en rojo **en la rama de ronda** en los momentos que dicen las tablas de §6.3.1. No son «inestables» ni fallos de U o de A: esos dos carriles los excluyen de su batería (§10.1). En `perfectday/senda` no están nunca en rojo.
6. **Carga de la máquina.** Los E2E con Phaser se vuelven inestables si la máquina está saturada (`playwright.config.ts` ya limita a 2 `workers`). El simulador del carril S usa por defecto todos los núcleos menos uno. Por eso: (a) cuando S se lanza en el mismo paso que un carril con E2E (C, U o A; solo ocurre en R2 y R3, porque R1 es secuencial), la sesión orquestadora lo dice en sus «Notas de esta ronda» y S ejecuta el simulador con `--hilos=2`; (b) la batería E2E de la integración de C y la del cierre de ronda se ejecutan sin ningún agente en marcha; (c) un E2E que falle mientras el simulador corría se repite una vez con el simulador parado antes de darlo por fallo.

## 9. Calibración

La hace el carril S con el simulador; ningún otro carril cambia números para «arreglar» el balance.

- **Orden**: `pnpm --filter @perfectday/sim senda [sendas] [semillaInicial] [politica] [ronda] [fecha] --modo=permanente|clasico|ambos --set ruta=valor …`. `--set` sobrescribe en memoria un número de `senda.json` (misma sintaxis de ruta que las ascensiones) para barrer sin editar el fichero.
- **Tamaño**: 200 sendas por política, compañía y modo para iterar; 1 000 para la línea base y para confirmar cada paso; 300 por ascensión. El modo principal es `permanente`; `clasico` se confirma al final de cada paso.
- **Salida**: `tests/results/senda-balance/<fecha>-v2-r<ronda>-<modo>.json` y `.md`, con los 34 indicadores, su objetivo y «cumple / no cumple». El carril S pega la tabla final en su informe. Esos ficheros no van a git (`tests/results/` está en `.gitignore`): la sesión orquestadora los copia a `senda-base` antes de retirar el worktree de S (§6.6).
- **Hilos**: `--hilos=N` limita los hilos del simulador (por defecto, los núcleos menos uno). El informe no depende del reparto. Con E2E de otros carriles en marcha, `--hilos=2` (§8.4, punto 6).
- **Regla**: cada paso fija sus números antes de abrir el siguiente; si un paso posterior saca de rango un indicador anterior, se vuelve a él (como mucho dos vueltas atrás por paso). Cada cambio se anota con antes, después e indicador que corrige.

| Paso | Ronda | Parámetros que se tocan, por este orden | Indicadores (ESP-010 §8.1) | Barrido de partida |
|---|---|---|---|---|
| 1. Experiencia | R1 | `experiencia.umbrales`, `porBatalla`, `masValiosa`, `descansos.campamento.entrenar` y el coste y la experiencia de los encuentros de entrenamiento | 21, 22, 23, 24 | Umbrales 40/100/170/260 frente a 30/80/150/240 y 50/120/200/300 |
| 1b. Reloj | R1 | `reloj.utPorTramo`, `marchas`, `alto.tramos`, `plazo` | 14, 30 | `utPorTramo` 8, 10, 12 y 15; plazo 120, 130 y 140 |
| 2. Catálogo de rivales | R2 | Atributos y fuerza de armas de cada arquetipo, en duelos de la primera batalla | 15, 16, 17 | Cada arquetipo contra La Guardia sin ascensos a igual coste |
| 3. Presupuesto y plantillas | R2 | `presupuestoBase`, `presupuestoPorParada`, `mult` de élites y jefes, `unidadesMin` y `unidadesMax`, pesos de plantillas, `escaladoPorDia` | 5, 6, 10, 11, 12, 13 | Base 20, 22 y 24; por parada 1,5, 2 y 2,5 |
| 4. Muerte permanente, caídas y reposición | R2 | `modos.muertePermanente.*`, `mercado.reclutas`, `caidas.*`, `sentencia.*` | 7, 8, 9, 18, 19, 20 y los topes de Sentencia | Recluta en campamento sí o no; reclutas mínimos 2 o 3 |
| 5. Plazas y economía | R2 | `compania.preciosPlaza`, `economia.*`, vendas, precios del mercado | 26, 27, 28, 29 | Plazas 60/100/160, 80/130/200 y 100/160/240 |
| 6. Reloj y luz | R3 | `reloj.*`, `luz.reglas`, `luz.botinNoche`, luces de las plantillas | 14, 30, 31, 32 | Afinidad +2/−1 frente a +1/−1; crepuscular con y sin −1 |
| 7. Compañías y ascensiones | R3 | Composición de compañías (propuesta a N), ajustes de ascensiones | 1, 2, 3, 4, 33, 34 | — |
| 8. Enseñanzas de rival | R3, tras N3-03 | `rivales.ensenables` (qué piezas y su `recargo`), `ensenanzaDeRival.probBotin` | Los dos de ESP-010 §4.9 (uso entre el 5 y el 35 %; ventaja de 8 puntos como máximo) y que los indicadores 1 a 4 no salgan de objetivo | Lista candidata de ESP-010 §4.9; cada pieza en duelo frente a la enseñanza base de su tipo |
| 9. Recalibración de cierre | R3, tras el paso 8 (tarea S3-05) | Ninguno de entrada. Mide con 1 000 sendas por política, compañía y modo, con `participaApoyo` activo (N3-02) y las enseñanzas de rival finales (N3-03 y paso 8). Si sale de objetivo alguno de 21 a 25 (la participación por apoyo da más experiencia), vuelve al paso 1; si sale alguno de 1 a 4, al paso 7; si sale alguno de 26 a 29, al paso 5. Como mucho dos vueltas | Los 34 y los dos de enseñanzas de rival | Si tras una vuelta al paso 1 los indicadores 21 a 25 siguen fuera, S pone `experiencia.participaApoyo` a `false` (la única clave no numérica que puede cambiar, además de `rivales.ensenables`), lo anota y vuelve a medir |

Prioridad si no se puede cumplir todo: el indicador 1 (sendas ganadas por «cauto» con muerte permanente, 15–30 %) manda sobre los de número de rivales (10, 11, 12); los de letalidad (15, 16, 17) mandan sobre la duración (13).

**Objetivos del modo de muerte permanente** ([[DEC-082]], 2026-11-21): los de la tabla de ESP-010 §8.1 tras su nota de DEC-082 (victorias de los indicadores 1 a 3 a la mitad; 22, 23 y 24 al 70 % de los del clásico; 30 con «ganadas antes del plazo» 50–80 %). El paso 1 se repite en R2, tras los pasos 2 a 4, contra esos objetivos.

**Si no converge.** Un paso «no converge» si tras 6 iteraciones de 200 sendas algún indicador suyo sigue fuera de objetivo. Entonces el carril S no sigue ajustando: fija la mejor configuración encontrada y entrega a la sesión orquestadora, que lo escala a Miki con estos datos:

| Dato | Para qué |
|---|---|
| Tabla de los indicadores del paso con objetivo, mejor valor conseguido y configuración que lo da | Ver cuánto falta |
| Los dos indicadores que tiran en sentidos opuestos y la curva de uno frente al otro en el barrido | Decidir cuál se relaja |
| Efecto sobre el indicador 1 en los dos modos | No romper lo principal |
| Propuesta: qué objetivo relajar o qué regla cambiar (nunca cambia una regla por su cuenta) | Que Miki decida con opciones |
| Tres semillas representativas con su resumen de senda | Que Miki pueda jugarlas y comparar su resultado con el de «cauto» |

## 10. Verificación, cierre y entrega

### 10.1 Verificación

Todos los carriles, en `PerfectDay/` de su worktree, al empezar (estado de partida) y antes de dar nada por hecho:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
python3 tools/validate_okf.py
```

En R1 la verificación depende de la posición del carril en la cadena (§6.3.1), porque lo que aún no ha adaptado su dueño no compila:

| Carril de R1 | Verificación que debe dejar en verde |
|---|---|
| A y U | La completa de arriba, más sus E2E |
| N | **Verificación de núcleo**: `pnpm format:check && pnpm lint`; `pnpm --filter @perfectday/content typecheck`; `pnpm --filter @perfectday/senda exec tsc -p tsconfig.json 2>&1 \| grep "error TS" \| grep -v -E "^(src/bots/\|test/bots)"` no devuelve nada; `pnpm exec vitest run packages/content packages/senda --exclude "**/bots*.test.ts"`; `python3 tools/validate_okf.py` |
| S | **Verificación de núcleo y simulador**: `pnpm format:check && pnpm lint`; `pnpm --filter @perfectday/content typecheck && pnpm --filter @perfectday/senda typecheck && pnpm --filter @perfectday/sim typecheck`; `pnpm exec vitest run packages apps/server` (todos los tests salvo los de `apps/client`); `pnpm --filter @perfectday/sim senda 5 1 cauto 1 <fecha> --modo=ambos` termina sin error; `python3 tools/validate_okf.py` |
| C | La completa de arriba, más la batería E2E completa |

En R2 y R3 todos los carriles usan la completa; lo único que puede fallar al empezar son los rojos heredados que traigan sus notas (§6.3.1).

E2E, siempre con los puertos del carril:

```bash
# Carril C e integración de C: batería completa
PD_E2E_CLIENT_PORT=<puerto> PD_E2E_SERVER_PORT=<puerto> pnpm e2e
# Carriles U y A: todo menos los E2E de La Senda, que son de C (§6.3.1). Excepción: A en R1 ejecuta la batería completa
PD_E2E_CLIENT_PORT=<puerto> PD_E2E_SERVER_PORT=<puerto> pnpm e2e $(cd tests/e2e && ls *.spec.ts | grep -v -- '-senda-')
```

La rama de ronda (`W/senda2-r<n>`) y `senda-base`, con 5187 y 2587, sin ningún agente en marcha y con esos dos puertos libres.

### 10.2 Criterios de cierre de ronda

| Criterio | Cómo se comprueba |
|---|---|
| Verificación de §10.1 en verde en la rama de ronda con todos los carriles fusionados, **antes** de fusionarla en `perfectday/senda`; y otra vez en `senda-base` después | Salida de las órdenes |
| Batería E2E completa en verde, salvo los inestables de la línea base; TC-006 y TC-008 en verde | `python3 tests/run_tests.py` con los puertos de integración, en el worktree de la rama de ronda |
| Cada historia de v2 tiene caso feliz y caso de error | TC-008 en verde; tabla de §6.5.1 |
| Cada caso de test de la ronda tiene definición y evidencia | `validate_okf.py`; `ls tests/evidence/<fecha>/` frente a los rangos de §6.5 |
| Ningún carril tocó ficheros ajenos | `git diff --stat` de cada rama frente a §6.4 |
| No queda ningún rojo permitido ni heredado, ni tests desactivados | Tablas de §6.3.1: la última fila de la ronda; `git diff perfectday/senda...perfectday/senda2-r<n> \| grep -E '^\+.*([.]skip\|[.]fixme)'` no devuelve nada |
| `perfectday/senda` recibió una sola fusión en la ronda | `git log --first-parent --merges perfectday/senda` |
| El contrato del código coincide con §4 | Comparar `types.ts`, `index.ts` y `senda.ts` con este documento; si cambió con motivo, se actualiza §4 |
| Decisiones informadas por los agentes, registradas | `decisions/INDEX.md` |
| Reglas cerradas por los carriles, anotadas | Apartado «Reglas cerradas» de §12 |
| Informe de la ronda entregado a Miki (sin esperar su prueba en R1 y R2; su prueba es tras R3) | — |

Además, por ronda: R1, el `grep` de la regla 14 de §4.4 no devuelve nada; R2, el informe del simulador trae los 34 indicadores en los dos modos; R3, los 34 dentro de objetivo o desviaciones aceptadas por Miki.

### 10.3 Criterios de cierre de v2

1. Las tres rondas cerradas.
2. Los 34 indicadores medidos con 1 000 sendas en los dos modos; cada uno dentro de objetivo o con una desviación aceptada por Miki por escrito.
3. DEC-074 completada con los números definitivos y pasada de `borrador` a `vigente` con `supersedes: [DEC-064]`; DEC-064 pasa a `sustituida`; `python3 tools/gen_decisiones.py` regenera el índice.
4. REQ-076 a REQ-082 y REQ-090 a REQ-099 con al menos un caso con evidencia cada uno; HU-049 a HU-053 y HU-060 a HU-069 con camino feliz y de error.
5. Guía «Probarlo tú (La Senda v2)» escrita y probada por la sesión orquestadora siguiendo sus pasos.
6. Miki ha jugado una senda completa con muerte permanente y ha respondido a las preguntas de cierre (BRIEF-ORQUESTACION §5).

### 10.4 Entregable final a Miki

- Qué se puede jugar y cómo arrancarlo desde `senda-base`: el cliente en 5187 y, para probar la pantalla de combate nueva en el modo en línea (DEC-077), el servidor en 2587 (las dos órdenes están en BRIEF-ORQUESTACION §6).
- La guía «Probarlo tú (La Senda v2)» en `tests/README.md`.
- Número de casos de test con evidencia, por ronda y carril, y sus rutas (`tests/cases/`, `tests/evidence/<fecha>/<TC>/`, `tests/results/report.html`).
- Tabla de los 34 indicadores en los dos modos con objetivo, valor y resultado.
- Decisiones registradas y preguntas que sigan abiertas.
- La pregunta de si fusiona `perfectday/senda` en `perfectday/okf-iteracion0` (no se hace sin su confirmación).

## 11. Riesgos y tamaño

### 11.1 Riesgos

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| Sin retirada y con muerte permanente la senda es demasiado dura o demasiado azarosa | Alta | Rival al 55–75 % del coste desplegado; reposición en mercado y campamento; indicadores 1, 5, 6, 8 y 9; el paso 4 de la calibración; modo clásico disponible; prueba de Miki al final de R3 |
| El renombrado y el cambio de reloj rompen casi todos los tests de v1 a la vez, y el código de S y de C deja de compilar | Segura | R1 secuencial (N → S → C) sobre la rama de ronda: cada dueño adapta lo suyo cuando le toca y `perfectday/senda` no recibe nada hasta que todo está en verde (§6.3.1); tabla de migración de N; tareas N1-10, S1-01, C1-01 y C1-09 dedicadas a adaptar; los tests conservan su TC |
| En la cadena de R1 un carril que falla o entrega mal detiene a los siguientes, y R1 tarda más que en paralelo | Media | Verificación propia de cada eslabón antes de lanzar el siguiente (§10.1); informe parcial y relanzamiento en el mismo worktree; nada llega a `perfectday/senda` hasta el cierre, así que siempre se puede rehacer un eslabón |
| R2 del carril N es muy grande (catálogo, plantillas, asaltos) | Alta | Catálogo en dos tandas; un commit por tarea; informe parcial y relanzamiento (BRIEF-ORQUESTACION §2.1); el carril C de R2 se lanza en dos partes |
| El catálogo de rivales no pasa la validación del catálogo o los límites de balance | Media | N2-01 empieza validando una sola unidad (prueba de concepto); si falla, se detiene e informa |
| La pantalla de combate común rompe otros modos | Media | Tarea U1-08 de regresión; línea base de inestables; protocolo de §8.4 para TC-162 y TC-436 |
| El carril C y el U pisan estilos o componentes | Media | Dueños de ficheros (§6.4): C no toca `ui/combate` ni `MatchScreen`; U no toca `ui/senda`; lo compartido es del carril A |
| Los E2E de La Senda se rompen con la disposición nueva de U | Alta | En R1, C va después de U y los adapta una sola vez (C1-09). En R2 y R3, integración de C al final de la ronda (§6.3.1, punto 6) |
| El simulador y los E2E compiten por la máquina | Media | En R1 no coinciden (es secuencial). En R2 y R3, §8.4, punto 6: `--hilos=2` cuando coinciden; baterías de integración y de cierre sin agentes en marcha |
| Los jugadores automáticos no representan a una persona | Alta | Objetivo de «cauto» bajo; Miki juega tres semillas que el simulador también juega (§9) |
| La calibración no converge por indicadores opuestos | Media | Prioridades y protocolo de escalado de §9 |
| El crepúsculo a medio día desequilibra las afinidades | Media | Paso 6; indicadores 4, 31 y 32; son números en datos |
| «Sentencia» con muerte permanente frustra | Media | Tope por batalla, aviso previo, 70 % de fallo, indicador propio; retirarla es cambiar dos números |
| Un guardado de v1 se pierde | Segura | Decidido por Miki: se borra con un aviso breve (tarea 0.7); el modo está en pruebas |
| Una senda dura más de lo previsto (Miki fijó 60–80 minutos con 5 paradas por acto, que es lo que hay: 4 etapas y el jefe) | Media | Indicador 13 y el dato «vigilado» de paradas y UT de batalla por senda ganada del informe de S; la duración real solo la da la prueba de Miki. Si pasa de 80 minutos se le propone bajar `actos[].etapas` de 4 a 3 (4 paradas por acto; el generador lo admite y es un número de datos) |
| La cabecera no cabe a 1200 px | Media | Tarea C3-02; el reloj enseña solo la franja actual |
| Un agente se queda a medias | Media | Verificación al empezar, commits pequeños e informe parcial (BRIEF-COMUN §6) |
| Crece el alcance | Media | Lo que no está en la tabla de su ronda no se hace: va a «Propuestas» |

### 11.2 Tamaño estimado

Tamaño relativo: S (hasta 300 líneas netas), M (300–800), L (800–1 500), XL (más de 1 500). R1 es secuencial: su duración es la suma de sus cinco carriles, no la del más largo.

| Ronda | N | A | C | S | U |
|---|---|---|---|---|---|
| R1 | XL: 11 tareas, 25 casos; toca casi todo `packages/senda` y adapta unos 110 casos de v1. Sin puente. Si entrega parcial, se relanza antes de lanzar a S | L: 6 tareas, 8 casos; unos 55 iconos | XL: 9 tareas, 20 casos; recibe el cliente de La Senda sin compilar y lo adapta entero (unas 130 apariciones de nombres eliminados en `ui/senda`, `game/senda` y su test), y adapta unos 60 E2E a v2 y a la pantalla de combate de U. Si entrega parcial, se relanza en su mismo worktree | L: 4 tareas, 9 casos; recibe `bots/` (unas 2 000 líneas, unas 55 apariciones de nombres eliminados), sus tests y el simulador sin compilar y los adapta antes de calibrar | L: 8 tareas, 16 casos |
| R2 | XL: 13 tareas, 34 casos; se relanza si llega parcial | — | XL: 12 tareas, 34 casos, en dos partes | L: 5 tareas, 10 casos | S: 2 tareas, 3 casos |
| R3 | M: 3 tareas, 8 casos | S: 1 tarea, 2 casos | M: 5 tareas, 10 casos | L: 5 tareas, 7 casos y la calibración larga, en dos partes | S: 1 tarea, 3 casos |

Coste de cálculo del simulador: una batalla tarda de 6 a 17 ms en v1; con más unidades y asaltos, calcula el doble. 1 000 sendas por política (6), compañía (3 iniciales) y modo (2) son unas 36 000 sendas y del orden de medio millón de batallas: se reparte entre hilos como ya hace `apps/sim/src/senda.ts`.

## 12. Reglas cerradas

Decisiones ya tomadas que ningún agente reabre. Las de ESP-009 §4.6 siguen valiendo salvo las que este documento cambia. Los carriles añaden aquí las suyas al cerrar cada ronda (las anota la sesión orquestadora).

1. Perder una batalla o un asalto termina la senda en los dos modos. No hay retirada, ni reintento, ni mercenario.
2. El modo se elige en `createRun` y no cambia. Por defecto, muerte permanente.
3. El reloj son tramos enteros desde 0; cuatro franjas iguales en orden alba, día, ocaso, noche. No hay horas ni minutos en ningún dato, tipo ni texto.
4. Una batalla gasta tramos según sus UT (`battleStretches`), una sola vez por parada.
5. La unidad del reloj se llama «tramo». «Marcha» no es «tramo».
6. «Experiencia», no «galones», en datos, código e interfaz.
7. Las plazas se compran solo en mercado y campamento y son de la compañía.
8. El presupuesto rival no depende de la compañía del jugador.
9. El relevo entre asaltos es `desplegar`; no hay acción nueva.
10. `packages/rules-core`, `packages/protocol`, `packages/ai` y `apps/server` no se tocan.
11. Los iconos son recetas de la biblioteca de arte con id `ui.*`; ningún icono es un carácter ni un emoji; no hay librería externa.
12. La interfaz no recalcula reglas: pinta lo que devuelve `packages/senda`.
13. Los textos de ayuda salen de `game/ayuda.ts`; tooltip y leyenda muestran el mismo texto.
14. Ningún test fija un número de balance.
15. Claves de guardado `perfectday.senda.run.v2` y `perfectday.senda.batalla.v2`; una senda v1 se borra con un aviso, no se convierte ni se archiva.
16. La línea de tiempo va en UT relativas a «ahora» y las unidades que coinciden en una UT se pintan una al lado de otra dentro de un corchete, nunca apiladas ni tras un contador.
17. Una reliquia, pacto o maldición sin descubrir enseña solo su silueta; verla en cualquier senda la revela para siempre (`reliquiasVistas` en la crónica).
18. La pantalla de partida nueva se aplica a todos los modos; no hay disposición «clásica».
19. Se dice «ataque preparado»; el ascenso y la ficha comparan contra el rival tipo (§4.4, regla 16); el arte es SVG propio.
20. Mercado y descanso son paradas distintas: en el mercado no se descansa (se descansa en el mapa, al raso, y en el campamento).
21. Los desbloqueos y las ascensiones se consiguen igual en el modo clásico que con muerte permanente (`runUnlocks` no mira el modo).
22. Las tres rondas se encadenan; la prueba de Miki es al final de R3.
23. `perfectday/senda` no recibe nunca un rojo de un carril: recibe una sola fusión por ronda, la de la rama de ronda (`perfectday/senda2-r<n>`), con todo en verde (DEC-081). Su **único rojo conocido es TC-008**, desde el commit de la fase 0 que da de alta las quince historias nuevas hasta la fusión de cierre de R1, y solo por esas quince historias (§6.3.1, regla 1); no hay ninguna otra causa por la que pueda estar en rojo. Los rojos intermedios de los carriles viven solo en la rama de ronda y son los de las tablas de §6.3.1. No hay puente de compilación ni cuarentena de tests: ningún carril toca ni desactiva código o tests de otro.
24. Fuera de una batalla la experiencia solo se compra: entrenar en el campamento y encuentros con coste en provisiones. Ningún encuentro la regala.
25. El rival tipo es siempre un soldado de rango 1: una única unidad fija de datos (`rivales.rivalTipo`), con semilla fija y sin luz ni modificadores; no escala con el rango de la unidad propia; lo da `typicalRival(ctx)`.
26. Un acto son `etapas` etapas y su jefe: `etapas + 1` paradas recorridas. «Etapa» no es «parada».
27. El druida no es una clase: su sprite va por unidad (`SPRITE_POR_UNIDAD` y `sprites` de `senda.json`), no por `ART_CLASSES`. Quien pinta una unidad usa `spriteFor` (tablero y `Retrato`); `artFor` y la biblioteca por clase no cambian, ni se toca `apps/client/test/f4-editor.test.ts`.
28. Los Cazadores: arquero, asesino y lancero como titulares; el druida, cuarta unidad, en la reserva.
29. Un worktree por rama de carril, con el mismo sufijo, creado desde la rama de ronda; una rama nueva usa siempre el siguiente sufijo libre. Los E2E de La Senda son de C.
30. R1 es secuencial, de uno en uno: A → U → N → S → C. R2 y R3 tienen carriles en paralelo con el orden de fusión fijo de §6.3.
31. Una plantilla tiene de 1 a 3 asaltos; con 3, solo «Columna» y el jefe final, cuyo tercer asalto está en datos con `extra: true` y solo se juega con la ascensión 5 (`rivales.jefeFinal.asaltosExtra`).
32. Toda historia de usuario de v2 tiene caso feliz y caso de error desde el cierre de R1 (tabla de §6.5.1; TC-008).
33. Las ascensiones son solo ajustes numéricos por ruta. «Una unidad más», «un tercer asalto» y «un rango más» son números del contrato (`rivales.unidadesExtra`, `rivales.rangoMin`, `rivales.jefeFinal`); no hay tipos de efecto nuevos ni se cambia `effectiveConfig` (§4.4, regla 18).
34. El jefe de un acto sale de una plantilla `jefe` con `familia`; el orden de familias se baraja con la subsemilla `"jefes"` y el jefe del acto 2 es de otra élite que el del acto 1, sin guardar nada en `RunState`. Los jefes de acto derivan de las cuatro élites de cualquier luz; El Sereno y La Alborada solo salen como élites.
35. Lo que no está en git (`tests/evidence/`, `tests/results/`) se copia a `senda-base` antes de retirar cualquier worktree.

Reglas cerradas por los carriles en R1 (anotadas en el cierre, 2026-11-21):

36. (A) Icono genérico por grupo sin ids nuevos (`ICONO_GENERICO` de `game/ayuda.ts`: attr → `ui.recurso.rango`, recurso → `ui.recurso.afliccion`, tiempo → `ui.tiempo.ut`, combate → `ui.combate.peligro`, senda → `ui.senda.reliquia`, accion → `ui.accion.info`); un id `ui.reliquia.*` es del grupo «senda». Las fuentes v2 no se aplican a `body`: las usan los componentes base y las pantallas v2.
37. (U) La pantalla de partida pasa los paneles debajo del tablero a 1 200 px o menos; altura máxima del tablero `max(280px, 100vh − 400px)`. Línea de tiempo: «ahora» es `state.time`, la ficha 1 es `state.active`, el inicio de un ataque preparado es el impacto menos `preparationUt`, cabe lo que empieza en +30 o antes; el carril de arriba es el bando local (en hot-seat, el A). Bases: óvalo azul bando A, rombo rojo bando B.
38. (N) Subsemilla `"batalla"` siempre con el número de asalto; `"atributos-rival"` y `"rival"` solo desde el asalto 2; la élite se sortea con `"plantilla"`. `participants` cuenta los hechizos por `SpellEffectResolved`. Orden de errores al desplegar: `DESPLIEGUE_VACIO`, `DESPLIEGUE_INVALIDO`, `UNIDAD_BLOQUEADA`, `DESPLIEGUE_EXCEDIDO`; de `slotOffer`: `FASE_INCORRECTA`, `PLAZAS_MAXIMAS`, `PROVISIONES_INSUFICIENTES`. Puntuación: `round(suma × multiplicador)`; `plazaSinComprar` solo puntúa en victoria. Día perfecto: `bajas` son caídas (clásico) o muertes (permanente).
39. (S) Los indicadores 5 a 9, 13, 14, 18 a 26 y 28 a 31 se miden con «cauto»; el 21 y el 22, sobre las sendas que pasan el primer acto; el 14, sobre las batallas ganadas. «cauto» recluta cuando tiene menos unidades vivas que plazas, en los dos modos. `packages/senda/test/bots-datos.ts` es del carril S.
40. (C) Las claves v1 del cliente se borran sin leerlas; las entradas de una crónica v1 pierden su reloj (`reloj: null`). `frameColor` sigue la franja de inicio de la batalla (`var(--pd-<franja>)`). La marcha con riesgo pide confirmación. La vela de la vigilia avisa a 5 tramos o menos (constante de interfaz). El registro de batalla se borra al pulsar «Continuar».

Reglas cerradas por los carriles en R2 (anotadas en el cierre, 2026-11-21):

41. (U) `avisos` solo pinta los de unidades vivas con texto no vacío (icono `ui.combate.peligro`); la insignia del tablero se oculta mientras anima. Sin `onUnitInfo`, «Ficha completa» abre `UnitSheetPanel` en el `Popup` (título «Ficha completa»); ya no hay ficha fija en la columna.
42. (N) Escalado por día: `1 + escaladoPorDia × (día de llegada − 1)`. Relleno uniforme entre la cantera que cabe al rango suelo, un candidato por asalto (subsemilla `"relleno"`); las unidades del recargo completan el mínimo del primer asalto a rango 1; todo asalto tiene al menos una unidad. Las supervivientes entran las primeras en el asalto siguiente (`pvRival` por índice); `asaltoResuelto` solo en asaltos intermedios. Portadoras de Sentencia entre núcleo y relleno, según el AM base. La regla 6 del generador se aplica en las etapas 2 y 3 con 4 etapas o más. Subsemilla `"mercado-afinidad"`. Ampliaciones del contrato: `luz.alcanceNoche.excluidas`, `luz.apoyosDeLuz`, `rivales.sentencia.{actoMinElite, actoMinBatalla, plantillasBatalla}`, `EstadoAsalto.pmCompania`, `OfertaPlaza.precios`.
43. (S) `onBatalla` se llama una vez por asalto. `actos[0].rangoMaxRival` no baja de 2 (si no, la ascensión 7 y `rangoMin` quedan sin efecto). `baseCost` de los arquetipos es siempre el mínimo de point-buy. Relevo de las políticas: siguen las no caídas, se llenan primero las plazas de las caídas, se releva por debajo del 30 % de PV (50 % para «cauto» con muerte permanente). Los indicadores 10 a 17 se miden con «cauto» según el informe de R2.
44. (C) En el mapa, pulsar una parada selecciona y «Marchar» confirma; el ascenso se aplica con «Confirmar»; en el relevo no hay «Tras la batalla»; el botín se elige en dos pasos (carta, unidad si la pide, «Continuar»); la plaza del mercado se compra desde la cesta; un descanso que haría vencer el plazo pide confirmación; los ids de partida de las rivales son `B<n>` en el orden de `pendiente.rival.asaltos[asalto−1].units`.

Reglas cerradas por los carriles en R3 (anotadas el 2026-11-21, con la rama de ronda en verde y antes de la fusión de cierre):

45. (U) Combate con teclado: atajos H, F, P, Z, Intro y 1–6, inactivos con un popup abierto, en un campo de texto, con modificadores o con repetición; las flechas mueven el cursor de casilla e Intro elige la casilla si hay acción elegida y cursor puesto (si no, termina). La línea de tiempo es una `<ol>` en orden de actuación; la unidad del bando no local lleva «rival».
46. (N) Supervivencia de la compañía (DEC-083): VIT de partida `min(10, max(vitMin, ceil(VIT × vitFactor)))` por `companyCatalog`, persistida en `RunUnit.attrs`; núcleo de 3 unidades como mucho por asalto y cantera nunca vacía; la participación por apoyo cuenta solo apoyos defensivos cuando la aliada es atacada por el rival; el recluta tipo es `rivales.rivalTipo` a rango 1; la oferta de enseñanza de rival del mercado ocupa una de las `ofertas`; el trofeo va al final de la recompensa.
47. (S) `--set` escapa con `\.` un punto dentro de una clave. En R3, las ascensiones distintas de la 0 y las compañías desbloqueables juegan min(sendas, 300). El duelo de enseñanzas se juega en la primera élite o jefe de La Guardia con «cauto»; «rendimiento» es la media de PV restantes (0 en derrota).
48. (A y C) Los glifos `ui.reliquia.*` llevan como primera capa la ficha de su clase. Mapa y mercado pasan los paneles debajo por debajo de 1 200 px (estricto); la leyenda va sobre cualquier popup (`z-index` 110); la carta trofeo se reconoce por `opcion.id === "trofeo"` y una enseñanza es de rival si su id está en `rivales.ensenables`.

## 13. Restricciones de seguridad

Valen para la sesión orquestadora y para todos los agentes; están copiadas en BRIEF-COMUN §4.

1. No tocar nada fuera de `PerfectDay/`: el repositorio contiene otros proyectos con cambios sin confirmar.
2. Nunca `git push`. Commits locales, con `git add` de rutas concretas; nunca `git add -A` ni `git add .` desde la raíz del repositorio.
3. No leer ni mostrar `.env`. `PD_AUTH_FAKE=1` solo en pruebas locales.
4. No usar los puertos 5173 ni 2567.
5. No borrar ramas ni worktrees sin confirmación de Miki (los worktrees de carril ya fusionados y sin cambios pendientes los retira la sesión orquestadora; las ramas se conservan).
6. No fusionar `perfectday/senda` en `perfectday/okf-iteracion0`.
7. Atribución de los commits: última línea `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
8. Todo agente consulta `decisions/INDEX.md` antes de tomar una decisión de nivel medio o alto y **no registra decisiones**: las describe en su informe para que la sesión orquestadora las registre.
9. Si un agente se detiene por una duda de diseño, la duda se traslada a Miki; no se resuelve inventando.

## 14. Cómo lanzarlo

La sesión orquestadora sigue [BRIEF-ORQUESTACION](senda-v2/BRIEF-ORQUESTACION.md). Cada agente recibe su encargo, la ronda y las notas de la ronda, y lee antes [BRIEF-COMUN](senda-v2/BRIEF-COMUN.md).

| Carril | Encargo | Modelo |
|---|---|---|
| N | [BRIEF-N-nucleo](senda-v2/BRIEF-N-nucleo.md) | Opus 5.5 |
| A | [BRIEF-A-arte](senda-v2/BRIEF-A-arte.md) | Opus 5.5 |
| U | [BRIEF-U-combate](senda-v2/BRIEF-U-combate.md) | Opus 5.5 |
| C | [BRIEF-C-cliente](senda-v2/BRIEF-C-cliente.md) | Opus 5.5 |
| S | [BRIEF-S-simulador](senda-v2/BRIEF-S-simulador.md) | Opus 5.5 |

## 15. Registro de la evaluación

El 2026-11-20 un evaluador independiente puntuó este plan y sus encargos (completitud 8,0; detalle 8,5; corrección 6,0; ambigüedad 6,5; ejecutabilidad 5,5; riesgo de regresión 6,0; media 6,75 sobre 10) y listó 27 defectos. Todos están corregidos en los documentos; ninguno ha exigido tocar código ni datos. Cada corrección se comprobó contra el código de `perfectday/senda` (commit 8cca3c9). **Tres de ellas quedaron sustituidas después** por las decisiones de Miki de §15.2: la 1 (el puente de compilación y la cuarentena `V2-PUENTE` ya no existen: R1 es secuencial sobre la rama de ronda), la 3 en lo que toca a «una unidad por rango» (el rival tipo es siempre un soldado de rango 1) y la 7 en su regla de sufijos (ahora, el siguiente libre). La tabla se conserva como registro de lo que se hizo entonces.

| N.º | Gravedad | Defecto | Corrección aplicada | Dónde |
|---|---|---|---|---|
| 1 | Alta | El carril N borraba sin alias API que usan `bots/` (S) y el cliente (C): la rama de integración quedaba sin compilar entre la fusión de N y las de S y C, y ningún criterio «en verde» de N era alcanzable | Estrategia explícita: puente de compilación (tarea N1-12) con cuarentena `V2-PUENTE`, que S y C retiran en su primera tarea; «verificación de núcleo» para N antes del puente; N no se fusiona sin la verificación completa; los E2E de La Senda son el único «rojo conocido» y U y A los excluyen; la verificación tras cada fusión es sin E2E | §4.4 regla 14, §6.3.1, §6.4, §7.1, §8.4, §10.1, §10.2, §12.23; BRIEF-N §1.3 y N1-12; BRIEF-S regla 13 y S1-01; BRIEF-C regla 19, C1-01 y C1-09; BRIEF-COMUN §4, §6 y §7; BRIEF-ORQUESTACION §2 y §4 |
| 2 | Alta | `tools/gen_decisiones.py` regenera el índice entero: DEC-065..080 caían en «Contenido y unidades», el subapartado a mano se perdía y «git limpio tras ejecutarlo» era imposible | La fase 0 amplía antes el script (cuatro cambios exactos: áreas `senda` y `senda-interfaz`, nombres de sección, orden e `INTRO`); el índice no se edita a mano; el criterio pasa a «dos ejecuciones seguidas dejan lo mismo»; el script entra en el `git add`. Comprobado: DEC-064 ya estaba en el área `senda` (`range(54, 65)`); lo que faltaba era de la 065 en adelante | §1.3, §5 (0.2 y 0.8); BRIEF-ORQUESTACION §1.1 |
| 3 | Alta | El «rival tipo» no estaba definido ni lo exponía el núcleo | Definido: una unidad fija por rango (`rivales.rivalTipo`), con `rollRankAttrs` de semilla fija y sin luz ni modificadores; función `typicalRival` y campo `rivalTipo` en `previewAscension`; ids de partida y pregunta P-19; tareas N1-08 (TC-603 y TC-604) y N2-04; cómo lo usa C | §3 (P-19), §4.1, §4.3, §4.4 regla 16, §7, §12.25; BRIEF-N regla 22; BRIEF-C regla 17, C2-02 y C2-06; ESP-011 §5.2 y §5.7; GLOSARIO |
| 4 | Alta | N2-11 decía «soldado → lancero» en Los Cazadores, que no llevan soldado | Corregido: arquero, asesino y lancero como titulares; el druida, cuarta unidad, en la reserva. TC-700 comprueba la composición exacta; la pantalla de despliegue propone las tres primeras | §1.3, §7.2, §12.28; BRIEF-N N2-11; BRIEF-C regla 21 |
| 5 | Alta | «5 paradas por acto» frente a `etapas: 4`, sin tarea que lo implementara | Aclarado con el generador (`map.ts`): un acto son `etapas` etapas y su jefe, luego 4 etapas ya son 5 paradas recorridas. No hay nada que cambiar: se fija la terminología (etapa frente a parada), TC-699 comprueba `etapas + 1` paradas por acto, S informa de paradas y UT por senda, y el riesgo de duración se reescribe (bajar a 3 etapas) | §1.3, §4.4 regla 17, §11.1, §12.26; BRIEF-N regla 24 y N2-11; BRIEF-S S1-03; ESP-010 §10; GLOSARIO («Etapa») |
| 6 | Alta | C usaba `frameColor` y `avisos` de `MatchScreen`, que hacía U a la vez en otro worktree | La fase 0 declara las tres propiedades como opcionales y sin efecto (tarea 0.10); U las implementa (U1-01, U1-06 y U2-01); en R2, U se lanza con N y se fusiona antes de lanzar a C | §4.5, §5 (0.10), §6.3; BRIEF-ORQUESTACION §1.3 y §2.3; BRIEF-U regla 8; BRIEF-C §1.2, C1-08 y C2-12 |
| 7 | Media | El relanzamiento creaba un worktree en una ruta que aún existía | Un worktree por rama, con el mismo sufijo (`W/senda2-<c>-r<n>`, `…-r<n>b`); ya no hay colisión ni hace falta retirar antes de relanzar | §6.6, §12.29; BRIEF-ORQUESTACION (convenciones, §2, §2.2, §2.3 y §3) |
| 8 | Media | N3-02 y N3-03 cambiaban el reparto de experiencia después de calibrar y nadie volvía a medir | Tarea S3-05 y paso 9 de la calibración: los 34 indicadores y los dos de enseñanzas con todo activo, con vuelta a los pasos 1, 5 o 7 según cuál salga; S puede desactivar `participaApoyo`; el informe final va después | §6.3, §7.3, §9; BRIEF-S S3-05; BRIEF-N N3-02 |
| 9 | Media | Añadir `druid` a `ART_CLASSES` no servía: el druida es de `class.healer` y `artFor` solo miraba `spriteId`, que ninguna unidad declara | El sprite del druida va por unidad: `SPRITE_POR_UNIDAD` en la biblioteca, `artFor(unit, unitId?)` que nunca devuelve vacío, `sprites` en `senda.json` para las variantes de La Senda, y compatibilidad con el editor sin tocarlo (comprobada con sus llamadas actuales) | §4.1, §4.5 punto 2, §6.4, §12.27; BRIEF-A reglas 10 y 11 y A1-04; BRIEF-U regla 7; BRIEF-N regla 25 y N2-03; ESP-011 §3.3 |
| 10 | Media | Nadie añadía `iconId` a las reliquias y A iba antes que N en R3 | N3-01 pone `iconId` a todas; A se lanza después de N con lista cerrada; TC-819 falla si la lista está vacía | §6.3, §7.3; BRIEF-N N3-01; BRIEF-A §4 |
| 11 | Media | DEC-074 nacía vigente a la vez que DEC-064, y «se sustituía a sí misma» | Nace `borrador` (el índice la lista como «propuesta») y pasa a vigente con `supersedes: [DEC-064]` al cerrar R3 | §1.3, §10.3; BRIEF-ORQUESTACION §1.1 (punto 4), §2 y §5; ESP-010 §9 |
| 12 | Media | No había regla de cuándo se emite `fueraDeZona` | Regla 15: condición exacta de los cuatro avisos; verificable en TC-697 | §4.4 reglas 10, 11 y 15; BRIEF-N regla 23 y N2-10; BRIEF-C C2-12 |
| 13 | Media | U podía cambiar E2E ajenos con solo un `diff --stat`, y nadie adaptaba los E2E de La Senda a su disposición | U solo cambia cómo se localiza un elemento, nunca un `expect`; la sesión orquestadora lee el diff con una orden concreta; integración de C al final de cada ronda | §6.3.1 punto 7, §6.4; BRIEF-ORQUESTACION §2.4 y §4; BRIEF-U §1.1 y U1-08; BRIEF-C regla 20 |
| 14 | Media | E2E de tres carriles a la vez que el simulador multihilo | `--hilos=N` en el simulador y `--hilos=2` cuando coincide con E2E; baterías de integración y de cierre sin agentes en marcha; repetición con la máquina libre | §8.4 punto 6, §9, §11.1; BRIEF-S regla 14 y S1-02; BRIEF-ORQUESTACION §2 y §2.3 |
| 15 | Media | P-11 remitía a TC-586 (que es `battleStretches`) | TC-587. Revisadas las demás referencias: TC-597 se parte en TC-597 y TC-604 (feliz y alternativo en casos distintos) y TC-743 se cita con la parte 1 de C | §3; BRIEF-N N1-08; BRIEF-ORQUESTACION §2.3 |
| 16 | Baja | `puntuacion.multMuertePermanente` frente a `modos.muertePermanente.multPuntuacion` | Unificado en ESP-010 con la clave del contrato | ESP-010 §4.8 |
| 17 | Baja | La maqueta `Mercado.dc.html` enseñaba descansos | Maqueta corregida (sin publicar): `Mercado` sin panel de descanso y pantalla nueva `Descanso` (al raso y campamento); notas del canvas al día | §2.2; ESP-011 §5.8, §6 y §10; BRIEF-C regla 18 |
| 18 | Baja | Numeración desordenada de reglas que se citan por número | §12 y BRIEF-C §2 en orden, conservando cada número; la «3b» de BRIEF-U pasa a formar parte de su regla 2 | §12; BRIEF-C §2; BRIEF-U §2 |
| 19 | Baja | Contradicciones entre ESP-012 §5 y BRIEF-ORQUESTACION §1 | La guía de orquestación es la fuente única de la fase 0; esta tabla la resume: texto de DEC-056, HU-042 y HU-046, TC-006 y estado de los encargos, alineados | §5; BRIEF-ORQUESTACION §1 |
| 20 | Baja | «`pnpm test` incluye TC-006» | Corregido: lo ejecuta `tests/run_tests.py` (función `tc006`) al cerrar la ronda | BRIEF-ORQUESTACION §1.2 |
| 21 | Baja | Se pedía respetar un informe que la sesión orquestadora no tiene | Los títulos de DEC-075 a DEC-079 quedan fijados | §1.3 |
| 22 | Baja | S1-03 medía el indicador 27 en R1 | Quitado de R1 | §7.1; BRIEF-S S1-03 |
| 23 | Baja | `sentencia.spellId` en R1, sin el hechizo | Valor fijo y regla de validación: sin el hechizo en el catálogo, los cuatro números valen 0; N2-08 pone los definitivos | §4.1; BRIEF-N N1-01 y N2-08 |
| 24 | Baja | `participantes` en la fase `botin` no estaba en el contrato | Añadido | §4.2 |
| 25 | Baja | A1-05 pedía un E2E «en una página de pruebas» que no existe | Ruta `?modo=pruebas-ui` con `PruebasUi.tsx`, montada por A en R1 | §4.5 punto 4, §6.4; BRIEF-A regla 12, A1-05 y A1-06 |
| 26 | Baja | DEC-078 decía «en La Senda» y U2-02 lo llevaba a todos los modos | DEC-078: en todos los modos; el editor conserva su ficha incrustada | §1.3; BRIEF-U U2-02 |
| 27 | Baja | La orden de arranque no levantaba el servidor | Añadida la orden del servidor en 2587 | §10.4; BRIEF-ORQUESTACION §6 |

Otros puntos que la evaluación señalaba fuera de la lista, también corregidos:

| Punto | Corrección | Dónde |
|---|---|---|
| Los encuentros daban experiencia sin participar (matiz de la decisión 5 de Miki) | Aplicada la decisión: fuera de una batalla la experiencia solo se compra. Los dos encuentros que la daban pasan a ser de pago y `parseSendaConfig` rechaza un encuentro que la regale | §1.3, §4.1, §4.4 regla 5, §9 (paso 1), §12.24; BRIEF-N regla 21 y N1-05; ESP-010 §3.2, §3.3 y §6.2; GLOSARIO |
| Ficheros de `game/` y del editor sin dueño | Fila «Nadie (solo lectura)» | §6.4; BRIEF-U §1.1 |
| Tests de luminancia de U1-04 frágiles | Comparación relativa dentro de la misma captura, sin imagen de referencia | BRIEF-U U1-04 |
| Recuentos de §11.2 | N R1: 12 tareas y 25 casos; C R2: 34 casos; S R3: 5 tareas y 7 casos | §11.2 |
| Términos nuevos | «Etapa», «Rival tipo» y «Puente de compilación» en el glosario (este último, sustituido después por «Rama de ronda») | GLOSARIO |

### 15.1 Segunda evaluación y decisiones de Miki del 2026-11-20

Una segunda evaluación independiente (misma fecha, sobre el plan ya corregido) puntuó: completitud 8,5; detalle 9,0; corrección 7,0; ambigüedad 7,5; ejecutabilidad 7,0; riesgo de regresión 7,5; media 7,75. Dio por aplicadas las 27 correcciones anteriores (la 7, parcial) y listó 14 defectos. Todos están corregidos, contrastados con el código de `perfectday/senda` (commit 8cca3c9); ninguno ha exigido tocar código ni datos.

| N.º | Gravedad | Defecto | Corrección aplicada | Dónde |
|---|---|---|---|---|
| 1 | Alta | Con las plantillas de ESP-010 §4.4, el acto 1 solo tenía 3 plantillas `batalla` de día y 3 de noche, y `parseSendaConfig` exige 4 por acto y luz: N2-04 no podía cargar los datos | Se amplían las plantillas, no se rebaja la regla: «Pinza» (cualquier luz) sale desde el acto 1. Recuento resultante por acto y luz (día, crepúsculo, noche): 4, 5 y 4 en el acto 1; 8, 9 y 6 en el 2; 8, 9 y 6 en el 3. Las élites quedan con sus actos y luces explícitos | ESP-010 §4.4; §4.1; BRIEF-N N2-04 |
| 2 | Alta | TC-008 falla si una HU no tiene caso feliz y de error; la fase 0 crea quince HU sin casos y ningún encargo repartía TC → HU: el cierre de R1 quedaba bloqueado | Tabla HU → casos (feliz y error) por ronda, con cobertura completa ya en R1; TC-008 entra en la línea base como «rojo esperado hasta el cierre de R1» (la 0.9 ejecuta `run_tests.py`); criterio de cierre y comprobación por informe | §5 (0.3 y 0.9), §6.5.1, §8.3, §8.4, §10.2, §12.32; BRIEF-COMUN §5.1; BRIEF-ORQUESTACION §1 y §4; BRIEF-U U1-06; BRIEF-C C1-03 |
| 3 | Media | Las ascensiones de v1 apuntan a `reloj.plazo` en minutos, a `rivales.multElite` y a `rivales.jefeFinal.mult`; N1-01 elimina esas claves y `parseSendaConfig` rechaza una ruta que no apunta a un número | N1-01 convierte las cinco ascensiones: la 1 pasa a −10 tramos; la 2 y la 5, a rutas `rivales.plantillas.<i>.mult` de las plantillas `v1_*` (comprobado: `effectiveConfig` y la validación recorren índices de lista); 3 y 4 no cambian. N2-12 las sustituye por las de v2 | §4.1, §7.1; BRIEF-N N1-01 y N2-12 |
| 4 | Media | «Columna: tres asaltos» frente a «`asaltos`: 1 o 2» del contrato | El contrato admite de 1 a 3 asaltos: 3 solo en «Columna» y en el jefe final con la ascensión 5; lo valida `parseSendaConfig` y N2-06 prueba una parada de tres | §4.1, §12.31; ESP-010 §4.4 y §4.5; BRIEF-N N2-04 y N2-06 |
| 5 | Media | El `grep` de galón de N1-02 incluía `bots/`, que N no puede tocar | El `grep` de N excluye `bots/` (`--exclude-dir=bots`); el completo pasa a S1-01 (`bots/` y simulador), a C1-01 (cliente) y al cierre de R1 | §4.4 regla 14; BRIEF-N N1-02; BRIEF-S S1-01; BRIEF-ORQUESTACION §4 |
| 6 | Media | La parte 2 de S en R3 usaba siempre el sufijo `b`, que una petición podía haber ocupado | Regla única: toda rama nueva usa el siguiente sufijo libre, comprobando rama y worktree antes de crear | §6.6, §12.29; BRIEF-ORQUESTACION (convenciones, §2, §2.2 y §2.3) |
| 7 | Baja | La 0.5 edita ESP-009 y el `git add` de la 0.8 no lo incluía | Añadido `okf/plan/ESP-009-*.md` | §5 (0.8) |
| 8 | Baja | P-19 seguía abierta y no se le preguntaba a Miki | P-19 resuelta por Miki (§15.2); las listas de la 0.1 citan solo lo que sigue abierto | §3, §5 (0.1); BRIEF-ORQUESTACION §1 |
| 9 | Baja | El criterio de la 0.4 no detectaba las marcas «propuesta v2» del glosario | Criterio: `grep -nE "pendiente de aprobación\|propuesta v2" GLOSARIO.md` vacío | §5 (0.4); BRIEF-ORQUESTACION §1 |
| 10 | Baja | A crea `combate.css`, que es de U, sin excepción anotada | Excepción anotada en la tabla de dueños | §6.4 |
| 11 | Baja | `deploySlots` no admitía `jefeFinal` | La firma toma el tipo de plantilla; `jefeFinal` cuenta como `jefe` | §4.3, §4.4 regla 15 |
| 12 | Baja | Orden de fusión de N y U en R2 sin fijar; tabla de estados solo para R1 | Orden de fusión fijo en las tres rondas (R2: U y después N; R3: U y después S; A y después S) y tabla de estados entre fusiones para R1, R2 y R3 | §6.3, §6.3.1 |
| 13 | Baja | «cantera = las unidades de v1» y `mult` de las plantillas `v1_*` sin fijar | Fijado con el generador de v1 (`rival.ts`): batalla, todas las unidades del catálogo base y `mult` 1; cada élite, sus `units` y 1; jefes de acto, 0,85; jefe final, su núcleo y 1 | BRIEF-N N1-01 |
| 14 | Baja | `run_tests.py` podía reutilizar un cliente o servidor de prueba vivo en 5187 o 2587 | El cierre de ronda comprueba antes que los dos puertos están libres; el informe a Miki recuerda parar los procesos de prueba | §6.6, §8.3; BRIEF-ORQUESTACION §2.5 y §6 |

### 15.2 Decisiones de Miki del 2026-11-20 incorporadas tras la segunda evaluación

| Decisión | Cómo queda | Dónde |
|---|---|---|
| **R1 secuencial**, sin paralelo: N → S → C, sin puente | Orden A → U → N → S → C, de uno en uno. Desaparecen la tarea N1-12, la marca `V2-PUENTE` y la cuarentena: N no toca código ni tests de otros carriles y entrega una tabla de migración. Rama de ronda (`perfectday/senda2-r<n>`) en las tres rondas: los carriles se fusionan en ella, con los rojos permitidos de §6.3.1, y `perfectday/senda` recibe una sola fusión por ronda con la verificación completa en verde. En R1, S nace de lo de N y C de lo de S, cada uno con su verificación (núcleo; núcleo y simulador; completa). En R1 desaparece la integración de C (C es el último). R2 y R3 mantienen el paralelo; la cuarentena se sustituye por la lista de «rojos heredados» | §1.3, §3 (P-22), §4.4 regla 14, §4.5, §6.1 a §6.4, §6.6, §7.1, §8.4, §10.1, §10.2, §11, §12.23, §12.29 y §12.30; todos los encargos; GLOSARIO («Rama de ronda») |
| **Rival tipo: siempre un soldado de rango 1** | `rivales.rivalTipo` es un solo id (`"unit.soldier"`); `typicalRival(ctx)` sin rango; sin lista por rango ni cambio en R2. Desaparece la lista morralla, escudero, bruto, verdugo y campeón | §1.3, §3 (P-19), §4.1, §4.3, §4.4 regla 16, §7, §12.25; BRIEF-N regla 22, N1-01, N1-08 y N2-04; BRIEF-C regla 17, C2-02 y C2-06; BRIEF-S regla 1; ESP-011 §5.2 y §5.7; GLOSARIO |
| **Los encuentros que daban experiencia pasan a ser de pago** (confirmado) | Sin cambios de contenido: ya estaba aplicado (§4.4, regla 5). Queda como P-20 resuelta | §1.3, §3 (P-20) |
| **Sprite por unidad con la clase como respaldo** (confirmado) | Sin cambios de contenido: es el orden de `artFor` de §4.5, punto 2. Queda como P-21 resuelta | §1.3, §3 (P-21), §4.5 |

### 15.3 Tercera evaluación (EVAL-3)

Una tercera evaluación independiente (2026-11-20, sobre el commit 14eb2e6) puntuó: completitud 8,5; detalle 9,0; corrección 7,0; ambigüedad 8,0; ejecutabilidad 7,0; riesgo de regresión 8,0; media 7,9. Dio por incorporadas las decisiones de Miki y listó 13 defectos (1 alto, 4 medios, 1 bajo-medio y 7 bajos; el encargo de corrección los contaba como 8 bajos). Todos están corregidos y contrastados con el código de `perfectday/senda`; ninguno ha exigido tocar código ni datos. La corrección 9 de §15 queda sustituida por la 1 de esta tabla.

| N.º | Gravedad | Defecto | Corrección aplicada | Dónde |
|---|---|---|---|---|
| 1 | Alta | A1-04 cambiaba `artFor` (nunca `undefined`) y hacía que `spritesForClass("class.healer")` devolviera seis entradas: rompía dos `it` de `apps/client/test/f4-editor.test.ts` (TC-325 y «un id desconocido no rompe»), que no tienen dueño. El primer eslabón de R1 no podía entregar en verde | `artFor`, `spritesForClass`, `iconsForClass`, `defaultArtId` y `ART_CLASSES` no cambian. Función nueva `spriteFor(unit, unitId?)`, que nunca devuelve vacío y cae en `artFor`, en `SPRITE_POR_UNIDAD`, en la clase y en `sprite.generica`. Las entradas del druida llevan `classKey: "druid"` sin añadirlo a `ART_CLASSES`. La usan el tablero y `Retrato`; el editor y la enciclopedia siguen como están. Comprobado leyendo el test (líneas 308 a 339) y las llamadas reales (`Board.ts`, `UnitEditorScreen.tsx`, `ArtPicker.tsx`, `draft.ts`, `Enciclopedia.tsx`) | §4.5 punto 2, §6.4, §7.1, §12.27; BRIEF-A §1.1, reglas 10 y 11, A1-04 y §3.1; BRIEF-U regla 7; BRIEF-ORQUESTACION §4 |
| 2 | Media | Las ascensiones 2, 5, 6 y 7 no se podían expresar como ajustes numéricos por ruta: N habría tenido que inventar contrato en R2 | El contrato gana números con valor neutro: `rivales.unidadesExtra` (por tipo y acto), `rivales.rangoMin` (por acto) y `rivales.jefeFinal { asaltosExtra, rangoGuardiaExtra }`; `AsaltoDef.extra` y `NucleoRef.guardia` marcan el tercer asalto y la guardia del jefe final. `jefes.unidadExtraAscension` desaparece. Regla 18 con la semántica exacta; tabla «ascensión → ruta, operación y valor» de las siete; el mecanismo se implementa en N2-07 (TC-706 y TC-707) y los datos en N2-12 (TC-703 y TC-708). `effectiveConfig` no cambia (comprobado: recorre rutas con índices) | §4.1, §4.4 reglas 9 y 18, §6.5, §6.5.1, §7.2, §11.2, §12.31 y §12.33; ESP-010 §4.5 y §4.6; BRIEF-N reglas 16, 26 y 27, N1-01, N2-07 y N2-12 |
| 3 | Media | Plantillas `jefe` sin definir; tres élites sin «figura»; «otra élite» en el acto 2 sin regla; sin validación de cobertura de jefes | Tablas cerradas en ESP-010 §4.4: las seis élites como plantilla (núcleo y cantera) y ocho plantillas `jefe` (cuatro familias por dos actos) con sus dos asaltos; figura del asalto 2: verdugo (La Furia y La Cazadora) o campeón (La Guardiana y La Hechicera) en el acto 1, y campeón con dos escoltas en el acto 2; jefe final con su tercer asalto `extra`. «Portaestandarte con X» es una entrada de catálogo por apoyo. «Otra élite»: campo `familia` y orden barajado con la subsemilla `"jefes"`, que ya usa `jefeElite` en `rival.ts`; no hace falta estado. `parseSendaConfig` exige una plantilla `jefe` por familia, acto no final y luz, un núcleo que quepa en `unidadesMax` y un héroe como mucho por plantilla (contrastado con `generateRival` de v1: `maxHeroes: 1`, y con `rules-core`, que no valida ejércitos) | §4.1, §4.4 reglas 9 y 18, §12.34; ESP-010 §4.4; BRIEF-N reglas 16 y 26, N1-01, N2-01, N2-04 y N2-07; GLOSARIO |
| 4 | Media | La decisión P-22 (R1 secuencial y rama de ronda) no tenía DEC, y el script ampliado no habría colocado la 081 en el área de La Senda | DEC-081 «La Senda v2: R1 secuencial y rama de ronda», con texto completo; fichero, nivel y trazabilidad en la fase 0; `(*range(54, 75), 80, 81)` en el área `senda`; `INTRO`, `git add` y P-01 al día | §1.3, §2.1, §3 (P-01), §5 (0.2 y 0.8), §12.23; BRIEF-ORQUESTACION §1 y §1.1; BRIEF-COMUN §2 |
| 5 | Media | Los informes de balance (`tests/results/`, fuera de git) se perdían al retirar el worktree de S, antes del paso que pedía copiarlos | El paso 7 copia a `senda-base` las evidencias y los resultados de **todo** carril antes de `git worktree remove` (los de balance, siempre); la integración de C y el cierre hacen lo mismo con el worktree de C y el de la rama de ronda; el paso 13 ya no lo pide a destiempo. Comprobado: `.gitignore` excluye `tests/evidence/` y `tests/results/` | §6.6, §9, §12.35; BRIEF-ORQUESTACION §2 (paso 7), §2.4 y §2.5 (pasos 13 y 15); BRIEF-S §7 |
| 6 | Baja-media | «`perfectday/senda` no queda nunca en rojo» era falso desde la fase 0 (TC-008) | Se documenta el rojo con exactitud en lugar de evitarlo (crear casos mínimos en la fase 0 habría sido escribir casos sin test): qué es, desde qué commit, hasta cuál, por qué solo ese y que no hay otra causa | §6.3.1 regla 1, §12.23; BRIEF-ORQUESTACION (convenciones) |
| 7 | Baja | La línea base quedaba sin confirmar en `senda-base` durante toda R1 | Commit propio de la bitácora tras la 0.9 y antes de la 0.10 | §5 (0.9); BRIEF-ORQUESTACION §1 (0.9) y §7 |
| 8 | Baja | Una petición al carril C en R2 o R3, antes de su fusión, habría creado una segunda rama de C | Regla: mientras C no esté fusionado, toda petición a C va a las notas de su parte siguiente o de su integración, en su mismo worktree y rama | BRIEF-ORQUESTACION §2.2 |
| 9 | Baja | `typicalRival` (R1) usa `rivalCatalog`, que se implementaba en R2 | N1-08 crea `rivalCatalog` en su forma mínima; N2-03 lo completa | §4.3, §7.1; BRIEF-N N1-08 y N2-03 |
| 10 | Baja | La comprobación de la tabla de migración solo miraba líneas `export` | Tres comprobaciones más: campos `readonly` eliminados, `kind` de efectos y eventos eliminados y diferencia de claves de `senda.json` | BRIEF-ORQUESTACION §4 |
| 11 | Baja | Validación de `reloj` ambigua con campos de texto; «al menos 1 `elite`» sin decir por acto y luz; `peso: 0` | Campos numéricos enumerados; «al menos 1 `elite` por acto y luz»; las plantillas de `peso` 0 no cuentan para ningún mínimo | §4.1 |
| 12 | Baja | ESP-011 decía «nueve pantallas»; el glosario decía que entre asaltos se arrastran los PV de ambos bandos, sin matiz; ningún `grep` detectaba «hora» en `senda.json` | «Doce pantallas»; «Asalto» matizado (`arrastraSupervivientes`); `grep` de horas y minutos sobre `senda.json` en N1-03 y en la revisión de informes (cinco apariciones hoy: `recargoPorHora`, `horas`, `horaDeMargen`, `horasDeMargenMax` y un texto) | ESP-011 (cabecera); GLOSARIO; BRIEF-N N1-03; BRIEF-ORQUESTACION §4 |
| 13 | Baja | P-18 no decía que cambiar la iteración de los requisitos obliga a cambiarla en `HITOS["S2"]` | Añadido (comprobado: `gen_hu.py` lo exige con un `assert`) | §3 (P-18) |
