---
id: PLAN-OLAS-5-8
type: doc
title: Plan de implementación de las anotaciones pendientes (olas 5 a 8)
status: vigente
tags: [plan, senda, combate, balance, cartucho]
relations:
  traces_to: [PEND-EXP-CARTUCHO, MACRO-SENDA-LARGA]
  depends_on: [DEC-118]
  related: [DEC-098, DEC-101, DEC-102, DEC-103, DEC-104, DEC-085, DEC-096, DEC-074]
---

# Plan de implementación de las anotaciones pendientes (olas 5 a 8)

Encargo de Miki del 2026-12-10, tarea A: planificar todas las anotaciones pendientes salvo el motor de encuentros, que es la tarea B y va en otra sesión. Miki valoró las olas 3, 3.1 y 4 así: «el juego ha mejorado mucho; el apartado visual ha mejorado mucho».

Todo parte de `perfectday/exp-cartucho` (la 5191). No se implementa nada hasta que Miki lo diga explícitamente.

## Inventario

| Origen | Anotación | Ola |
|---|---|---|
| P-18 | El asesino está desequilibrado: sus ataques siempre matan | 7 |
| MACRO-01 | Actos tres veces más largos, 1 curación por acto (2 como máximo) y encuentros más frecuentes | 7 |
| Ind. 27 y 34 | Calibración: mapas anchos frente a altos (11,3 frente a ≤ 10) y Noctámbulos (26,4 % frente a 5–20 %) | 7 (se miden de nuevo con actos largos) |
| A-05 | Bono de rapidez y botín nocturno, que no se comunican | 6 |
| A-11 | Tutorial: vocabulario nuevo y lecciones que faltan | 6 |
| A-12 | Qué hace cada terreno (el árbol es transitable) | 6 |
| A-13 | Esperar frente a Terminar; «¡A por ellos!» sin probabilidad ni premio | 6 |
| A-14 | Jerga en los textos de combate | 6 |
| A-15 | Qué cuenta como participar y quién participa ya | 6 |
| A-16 | Aviso de riesgo de muerte en modo clásico | 6 |
| D-7 | Mapa de amenaza con daño filtrado por UT | 8 (opcional) |
| Fleco | El menú de acciones muestra el daño sin recortar | 5 |
| Fleco | A 960×640 el combate no cabe: las cabeceras se comen el alto | 5 |
| Fleco | Al cambiar de unidad con las flechas, la ficha pierde los estados del combate | 5 |
| Fleco | La intención ignora los efectos del inicio de la activación (veneno) | 5 |
| Fleco | En táctil no se ve el detalle de la zona de peligro | 5 |
| Fleco | Las barras de la cabecera de La Senda no esperan a la animación | 5 |
| Fleco | El aviso breve tapa la cabecera de la batalla | 5 |
| Fleco | A 1280×720 la cámara no descuenta el menú fijo y la acción queda debajo | 5 |
| Fleco | TC-432 en rojo (ya fallaba antes de la ola 3.1) | 5 |
| Mantenimiento | Cifras desactualizadas en el glosario y en DEC-065 y DEC-066; `tests/results/report.html` | 8 |
| Mantenimiento | Commit de la documentación del checkout principal; borrar las ramas `exp-ola1` a `exp-ola4` | 8 (con la confirmación de Miki) |

Fuera de este plan:

- El motor y el conjunto de encuentros (MACRO-02, sesión B).
- La subida de frecuencia de los encuentros es un número del generador y va en la ola 7. Sin embargo, solo sirve de algo cuando la sesión B haya integrado encuentros suficientes. Hasta entonces se repetirán los 19 actuales.

## Estado (2026-12-10)

- Ola 5 hecha: DEC-120..122, TC-1300..1317 (rama `perfectday/exp-ola5`).
- Ola 6 hecha: DEC-128 y DEC-129, TC-1400..1416 (rama `perfectday/exp-ola6`).
- Ola 7 hecha: DEC-123..127, TC-1340..1362 (rama `perfectday/exp-ola7`). La calibración cumple 19 de 34 indicadores en muerte permanente; la tabla está en `tests/data/ola7-calibracion.md`. Quedan pendientes de Miki qué cuenta como curación (DEC-124), el `vitFactor` frente a DEC-096 (DEC-125) y los objetivos reescalados (DEC-126).
- Las tres olas están unidas en `perfectday/exp-integra`, con los E2E en corrección. Después pasan a `exp-cartucho` (5191) y llega la ola 8.

## Olas

```mermaid
flowchart LR
  O5[Ola 5 · Pulido del combate] --> O6[Ola 6 · Hallazgos de combate]
  O7[Ola 7 · Senda larga y balance] --> O8[Ola 8 · Cierre]
  O6 --> O8
```

Las olas 5 y 7 tocan zonas distintas: la 5 la interfaz de combate y la 7 el núcleo y los datos de La Senda. Pueden ir en paralelo, en dos ramas. La ola 6 va después de la 5 porque las dos tocan la pantalla de combate.

### Ola 5 — Pulido del combate (rama `exp-ola5`, puertos 5192/2592)

Corta y de bajo riesgo: los flecos de las olas 3 a 4.

1. El daño del menú de acciones, recortado a la vida que queda, como el pronóstico (DEC-104).
2. Compactar las cabeceras de La Senda y de la batalla para que el combate quepa a 960×640 sin scroll en el menú ni en la cola.
3. La ficha abierta desde la batalla conserva los estados al cambiar de unidad con las flechas.
4. La intención del rival tiene en cuenta los efectos del inicio de su activación (veneno y similares), calculados por el núcleo.
5. En táctil, un toque en la casilla muestra el detalle de la zona de peligro.
6. Las barras de la compañía en la cabecera de La Senda esperan a la animación (DEC-099).
7. El aviso breve no tapa la cabecera de la batalla.
8. A 1280×720 la cámara deja la unidad activa y su objetivo fuera de las zonas que tapan el menú fijo y la cabecera.
9. TC-432: encontrar la causa y arreglarlo.

Criterio de cierre: todo comprobado a 1280×720 y a 960×640, la regresión de combate en verde y capturas `o5-` de cada punto.

### Ola 6 — Hallazgos de combate (rama `exp-ola6`, después de la 5)

1. A-05: el bono de rapidez y el botín nocturno se ven antes de la batalla y durante ella, calculados por el núcleo.
2. A-12: qué hace cada terreno, en el popup de la casilla y en la leyenda del tablero.
3. A-13: Esperar y Terminar explican su diferencia; «¡A por ellos!» muestra su probabilidad y su premio.
4. A-14: sin jerga en los textos de combate (sin coordenadas, códigos ni «bando A/B»).
5. A-15: qué cuenta como participar, y una marca en quien ya ha participado.
6. A-16: en modo clásico, aviso en el despliegue cuando una unidad malherida con las cicatrices llenas puede morir.
7. A-11: tutorial con el vocabulario nuevo (cola de turnos, intención, peligro, estados) y las lecciones que faltan.

Criterio de cierre: un E2E con capturas `o6-` por hallazgo, y los textos sacados de la configuración (DEC-079).

### Ola 7 — Senda larga y balance (rama `exp-ola7`, puertos 5193/2593, en paralelo con la 5)

Depende de la respuesta de Miki sobre qué cuenta como curación (ver la pregunta abierta).

1. **Generador.** 12 etapas por acto. El límite de curaciones lo garantiza el generador. Peso de la encrucijada de 18 a unos 35, y los malos encuentros por acto de 2 a 4–6.
2. **Reloj** (DEC-065). Plazo, vigilia y marchas a escala de 36 paradas.
3. **Escalado** (DEC-072). Curva por acto en vez de +3,4 por parada, para que el final no se dispare.
4. **Experiencia y economía** (DEC-066). Umbrales de rango, provisiones por batalla, mercado y puntuación a la nueva escala.
5. **P-18, asesino.**
   - Medir con el simulador qué parte de sus golpes derriban de un golpe, tanto del asesino propio como del rival.
   - Ajustarlo en `senda.json` y en el catálogo, sobre las reglas v2.
   - Objetivo propuesto: que derribe de un golpe solo con crítico o a objetivos ya heridos.
6. **Sendas guardadas.** Una senda con actos cortos se carga sin corromperse: sigue con sus reglas o avisa.
7. **Recalibración** completa con el simulador: todos los indicadores de ESP-010, incluidos el 27 y el 34. Se presentan a Miki los que no cumplan, con sus opciones.

Criterio de cierre: los indicadores medidos y presentados, partidas completas del simulador sin bloqueos, y capturas `o7-` del mapa con 12 etapas.

### Ola 8 — Cierre

1. D-7, solo si Miki lo pide tras jugar las olas 5 a 7.
2. Glosario, DEC-065 y DEC-066 con las cifras reales; `tests/results/report.html` regenerado.
3. Commit de la documentación del checkout principal y borrado de las ramas integradas, con la confirmación de Miki.

## Pregunta abierta antes de la ola 7

Qué cuenta como «curación» para el límite de una por acto (dos como máximo).

- Hoy curan la parada de campamento, el botín «Vendas», la cura del mercado, algunos encuentros y los descansos («alto» y «acampar»).
- Propuesta: el límite se aplica a las paradas de campamento y a «Vendas»; los descansos siguen, pero curan menos.

## Forma de trabajo

- Igual que en las olas 3 y 4: un agente por ola en su worktree, con decisiones nuevas desde DEC-120 (la sesión B usa DEC-130 en adelante), casos TC-1300 y siguientes, y capturas con el prefijo de la ola.
- Al terminar cada ola: unirla en `exp-cartucho`, pasar las pruebas, registrar las decisiones y actualizar la web de estado.
- Sin push.
