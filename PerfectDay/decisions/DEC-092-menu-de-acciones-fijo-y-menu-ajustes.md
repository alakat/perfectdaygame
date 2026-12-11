---
id: DEC-092
type: decision
title: "Menú de acciones fijo a la izquierda y conmutadores en el menú «Ajustes» de la partida"
status: vigente
tags: [decision, interfaz, combate, cartucho, nivel-media]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/combate/cartucho-combate.css]
  refines: [DEC-086]
  related: [DEC-053, DEC-077, DEC-084, DEC-091]
---

# DEC-092 — Menú de acciones fijo a la izquierda y conmutadores en el menú «Ajustes» de la partida

```text
ID:            DEC-092
Fecha:         2026-12-03
Nivel:         media
Título:        Menú de acciones fijo a la izquierda y conmutadores en el menú «Ajustes» de la partida
Decisión:      En la pantalla de combate del Cartucho isométrico:
               1. El menú de acciones (barra de acciones con su barra de coste en UT) va fijo
                  en la columna izquierda, encima de la ventana de la unidad activa, sin
                  depender de la cámara. Si no cabe, se encoge con scroll la ventana de la
                  unidad, nunca el menú.
               2. Los conmutadores que había sobre la iniciativa (sonido, deshacer movimiento,
                  zona de peligro, «Jugada de la IA», «IA juega por mí», leyenda de iconos)
                  pasan a un menú «Ajustes» de la partida (botón en lo alto de la columna de la
                  iniciativa que abre una ventana emergente). Los atajos P y H siguen
                  funcionando sin abrirlo. La iniciativa gana la altura liberada.
               El pronóstico en bocadillo sobre el objetivo y las líneas de apoyo no cambian.
Razón:         Miki (2026-12-03): con zoom el menú flotante junto a la unidad se salía de la
               vista y no se veía «Mover». Un sitio fijo da memoria muscular; los conmutadores,
               poco usados, robaban altura a la iniciativa. Descartado seguir ajustando el menú
               flotante para que no se salga.
Trazabilidad:  Especificación: ESP-011 (se actualizará al validar la prueba)
               Casos: TC-890..893
               Código: apps/client/src/ui/MatchScreen.tsx, ui/combate/cartucho-combate.css,
               tests/e2e/ajustes.ts (rama perfectday/exp-cartucho, commit 1610ea8)
Sustituye a:   DEC-086 en parte (regla 4: menú contextual junto a la unidad; regla 5:
               conmutadores sobre la iniciativa)
Relacionadas:  [[DEC-086]], [[DEC-053]], [[DEC-077]], [[DEC-084]], [[DEC-091]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando; sustituida en parte por DEC-100 (la zona de peligro sale de «Ajustes») y por DEC-103 (el menú se compacta en pantallas bajas)
```
