---
id: DEC-086
type: decision
title: "Dirección de arte «Cartucho isométrico» para La Senda"
status: vigente
tags: [decision, interfaz, arte, roguelite, nivel-alta]
relations:
  traces_to: [ESP-011]
  implemented_by: [okf/arte/workflows/pixel-A-isometrico, okf/arte/workflows/cartucho-v2, okf/arte/workflows/cartucho-v3]
  refines: [DEC-020]
  related: [DEC-019, DEC-039, DEC-048, DEC-084, DEC-087, DEC-088]
---

# DEC-086 — Dirección de arte «Cartucho isométrico» para La Senda

```text
ID:            DEC-086
Fecha:         2026-12-01
Nivel:         alta
Título:        Dirección de arte «Cartucho isométrico» para La Senda
Decisión:      La interfaz deja de parecer una web y adopta la dirección «Cartucho
               isométrico»: pixel art de 16 bits, mundo en diorama isométrico, ventanas
               de marco azul marino con esquinas doradas y tipografía pixelada. Reglas
               fijadas por Miki: (1) el tablero y el terreno son un bloque flotante
               cuyos bordes caen en un cortado infinito, en el despliegue y en el
               combate; (2) el fondo acompaña y no satura: tranquilo, apagado y con
               poco detalle, para que destaquen las decisiones; (3) la franja del día
               se muestra como barra de tramos, no con el número de tramo; (4) en
               combate, ventanas flotantes y menú contextual junto a la unidad que
               juega, en lugar de barras fijas; (5) la iniciativa del combate es una
               columna vertical con eje de tiempo de +0 a +30 UT, sin rótulo «UT», y
               mientras se elige una acción aparece la sombra de dónde acabaría la
               unidad (línea de tiempo predictiva, DEC-048). Todas las pantallas del
               flujo aprobadas el 2026-12-01: portada y menú, elegir compañía y modo,
               mapa de la senda (tercera vuelta, opción A: grafo minimalista sobre
               relieve apagado), plazas y despliegue (tercera vuelta), combate (tercera
               vuelta, con eje), ficha de unidad y ascenso (con sprite en lugar de
               retrato, DEC-087), victoria y botín (opción B), mercado (tercera vuelta,
               sin cesta, DEC-088), descanso (opción A, con la escena formada por los
               sprites de la compañía), reliquias (opción B) y fin de la senda
               (opción B). Antes de aplicarla se hace una prueba en la rama
               experimental perfectday/exp-cartucho, sobre el tablero isométrico del
               experimento EXP-ISO.
Razón:         Miki (2026-11-30): «la interfaz parece más una web que un videojuego».
               Se generaron con Codex 12 conceptos de estilo y lore; Miki eligió el
               pixel 16 bits y el wargame de mesa; de 6 flujos completos (72 pantallas)
               eligió «Cartucho isométrico» porque convierte el tablero en isométrico,
               que ya era la vista final prevista por DEC-020. Descartados: wargame de
               mesa (fotográfico, caro de producir) y las otras dos variantes pixel
               (grimorio y arcade).
Trazabilidad:  Especificación: ESP-011 (se actualizará al cerrar la iteración de
               pantallas); okf/arte/workflows/ (conceptos, prompts y scripts)
               Requisitos/HU: pendientes de derivar al planificar la implantación
               Código: apps/client (render del tablero y pantallas de La Senda), aún sin
               cambios en la rama principal
Relacionadas:  [[DEC-020]], [[DEC-019]], [[DEC-039]], [[DEC-084]], [[DEC-087]]
Estado:        vigente (dirección y pantallas aprobadas por Miki el 2026-12-01; prueba en curso); sustituida en parte por DEC-101 (fuente estándar) y DEC-102 (línea de tiempo como cola de turnos)
```
