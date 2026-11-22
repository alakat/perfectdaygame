---
id: DEC-084
type: decision
title: "Pantalla de combate: línea de tiempo y registro a todo el ancho, botonera arriba y tablero más grande"
status: vigente
tags: [decision, interfaz, combate, nivel-media]
relations:
  traces_to: [ESP-011, REQ-091, REQ-092, HU-060, HU-061, HU-062]
  implemented_by: [apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/BoardView.tsx, apps/client/src/ui/CombatLog.tsx, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/centrar.ts, apps/client/src/ui/combate/PanelUnidad.tsx, apps/client/src/ui/combate/combate.css, apps/client/src/board/Board.ts, apps/client/src/game/apoyos.ts, apps/client/src/game/combatLog.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda/Mapa.tsx, apps/client/src/ui/senda.css]
  related: [DEC-077, DEC-078, DEC-079, DEC-007]
---

# DEC-084 — Pantalla de combate: línea de tiempo y registro a todo el ancho, botonera arriba y tablero más grande

```text
ID:            DEC-084
Fecha:         2026-11-21
Nivel:         media
Título:        Pantalla de combate: línea de tiempo y registro a todo el ancho, botonera
               arriba y tablero más grande
Decisión:      La pantalla de partida común (todos los modos) pasa a esta disposición:
               cabecera del modo y barra de turno; línea de tiempo a todo el ancho de la
               ventana y más baja (fichas de 26 px); debajo, tres columnas (panel de
               unidad | botonera de acciones y coste en UT encima del tablero | pronóstico
               y leyenda); el registro de combate bajo todo, a todo el ancho, con icono en
               pastilla de color por categoría, nombres en el color de su bando (propio
               azul, rival rojo) y PV en negrita. El tablero se pinta con casillas de 72 px
               y la CSS lo escala a todo el hueco que dejan la columna y la ventana (con la
               proporción del mapa); al empezar la partida la vista se centra en él. El
               combate deja de estar limitado a 1 280 px de ancho. Apoyos: insignia de
               apoyo en el tablero y «Con apoyo» en el panel de toda unidad cubierta por un
               apoyo aliado, y halo y línea desde quien apoya en cada golpe; la ficha y el
               panel explican qué da el apoyo, a quién y cuándo (`game/apoyos.ts`, con
               `aurasAt` del núcleo). En La Senda, la cabecera es una línea fina con iconos
               y cifras (el texto completo, en tooltip y para el lector de pantalla) y el
               mapa ocupa todo el ancho, con el detalle de la parada debajo. Modifica la
               disposición de DEC-077 (sus capas, marco y línea de tiempo siguen vigentes).
Razón:         Comentarios de Miki tras jugar La Senda v2 (2026-11-21): la línea de tiempo
               era alta y estrecha, la botonera quedaba bajo el tablero y obligaba a
               desplazar la página, la cabecera de la senda se comía media pantalla, el
               tablero y el mapa se veían pequeños, no quedaba claro cuándo una unidad
               tenía apoyo y el registro, en una columna estrecha, costaba de leer.
               Descartado: una disposición propia de La Senda (DEC-077: la pantalla es
               común y Miki pidió los cambios para el combate en general).
Trazabilidad:  Especificación: ESP-011 §5.1, §5.2, §5.3 y §5.5
               Requisitos/HU: REQ-091, REQ-092, HU-060, HU-061, HU-062
               Código: apps/client/src/ui/MatchScreen.tsx, BoardView.tsx, CombatLog.tsx,
                       ui/combate (Timeline, centrar, PanelUnidad, combate.css),
                       board/Board.ts, game/apoyos.ts, game/combatLog.ts,
                       ui/senda (Cabecera, Mapa, Compania, Ensenanzas), senda.css
Relacionadas:  [[DEC-077]], [[DEC-078]], [[DEC-079]], [[DEC-007]]
Estado:        vigente (pedida por Miki el 2026-11-21)
```
