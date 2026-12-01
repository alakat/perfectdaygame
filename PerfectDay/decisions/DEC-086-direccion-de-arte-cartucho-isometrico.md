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
  related: [DEC-019, DEC-039, DEC-084, DEC-087]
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
               juega, en lugar de barras fijas. Pantallas aprobadas a 2026-12-01:
               portada y menú, elegir compañía y modo, ficha de unidad, ascenso (con el
               sprite de la unidad detrás), victoria y botín (opción B: la compañía en
               fila sobre el campo ganado), descanso (opción A), reliquias (opción B:
               lo que lleva la compañía y álbum con filtros) y fin de la senda
               (opción B: escena final con héroe MVP, caídos y logros de la senda). En
               iteración: mapa de la senda (más minimalista), despliegue (opción A
               aligerada), combate (opción B con iniciativa en columna vertical, con o
               sin eje de tiempo) y mercado. El tablero isométrico se valida antes con
               el experimento EXP-ISO (rama perfectday/exp-tablero-isometrico).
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
Estado:        vigente (dirección elegida por Miki el 2026-12-01; pantallas en iteración)
```
