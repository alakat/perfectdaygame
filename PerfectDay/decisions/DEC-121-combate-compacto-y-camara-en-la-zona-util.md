---
id: DEC-121
type: decision
title: "Combate de La Senda compacto y cámara en la zona útil"
status: vigente
tags: [decision, combate, interfaz, nivel-media]
relations:
  traces_to: [PLAN-OLAS-5-8]
  implemented_by: [apps/client/src/ui/combate/ola5-combate.css, apps/client/src/ui/combate/cartucho-combate.css, apps/client/src/game/camara.ts, apps/client/src/ui/BoardView.tsx, apps/client/src/ui/senda/Cabecera.tsx]
  related: [DEC-084, DEC-087, DEC-092, DEC-103]
---
# DEC-121 — Combate de La Senda compacto y cámara en la zona útil

```text
ID:            DEC-121
Fecha:         2026-12-10
Nivel:         media
Título:        Combate de La Senda compacto y cámara en la zona útil
Decisión:      En la batalla de La Senda: sin la franja del logotipo; «Batalla retomada» como aviso flotante; el chip de la batalla en una fila (avisos en icono, con el texto en tooltip y para el lector de pantalla); la compañía de la cabecera con su sprite; el menú y la columna derecha compactos por debajo de 820 px de alto y la cola más junta por debajo de 700 px; el aviso breve bajo el chip. La cámara encuadra y sigue a la unidad activa en la zona útil, la que no tapan el chip, la columna izquierda, el registro y la columna derecha flotante.
Razón:         A 960×640 el menú y la cola hacían scroll, y a 1280×720 la acción quedaba debajo del menú. La zona útil se había desactivado por un fallo de límites al revés (ola 1), ahora corregido en una función pura con su test.
Trazabilidad:  Especificación: okf/plan/PLAN-olas-5-a-8.md (ola 5)
               Casos: TC-1307, TC-1311, TC-1316, TC-1317, TC-432
               Código: ui/combate/ola5-combate.css, cartucho-combate.css, game/camara.ts, ui/BoardView.tsx, ui/MatchScreen.tsx, ui/CostBar.tsx, ui/senda/Batalla.tsx, ui/senda/Cabecera.tsx (rama perfectday/exp-ola5)
Sustituye a:   DEC-092 en parte (columna derecha); amplía DEC-084 (texto en tooltips) y DEC-103 (menú compacto)
Relacionadas:  [[DEC-084]], [[DEC-087]], [[DEC-092]], [[DEC-103]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
