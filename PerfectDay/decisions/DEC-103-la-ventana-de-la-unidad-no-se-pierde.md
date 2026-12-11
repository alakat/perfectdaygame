---
id: DEC-103
type: decision
title: "La ventana de la unidad no se pierde"
status: vigente
tags: [decision, combate, interfaz, estados, nivel-media]
relations:
  supersedes: [DEC-092]
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/ui/combate/cartucho-combate.css, apps/client/src/ui/ActionPanel.tsx, apps/client/src/ui/combate/PanelUnidad.tsx, apps/client/src/ui/base/Ayuda.tsx]
  related: [DEC-084]
---
# DEC-103 — La ventana de la unidad no se pierde

```text
ID:            DEC-103
Fecha:         2026-12-09
Nivel:         media
Título:        La ventana de la unidad no se pierde
Decisión:      La ventana de la unidad conserva siempre su cabecera (título y estados, mínimo 104 px) y cede la primera; el menú de acciones se compacta por debajo de 820 px de alto y, como último recurso, hace scroll. Iconos de estado en la cabecera del menú y de 22 px en el tablero; el popup fijo va en un portal sobre todo. La ficha de La Senda abierta desde la batalla muestra «Estados en esta batalla» y las cicatrices dicen su efecto.
Razón:         P-17 (reabre P-09): jugando a 1280×720 en La Senda, el menú empujaba la ventana fuera de la pantalla y los estados no se veían; los E2E de P-09 pasaban porque corrían a 1600×900 con datos preparados. Sustituye en parte a DEC-092 («el menú nunca se encoge»).
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1020, TC-1021
               Código: apps/client/src/ui/combate/cartucho-combate.css, apps/client/src/ui/ActionPanel.tsx, apps/client/src/ui/combate/PanelUnidad.tsx, apps/client/src/ui/base/Ayuda.tsx (rama perfectday/exp-ola31, integrada en perfectday/exp-cartucho)
Sustituye a:   DEC-092 (en parte)
Relacionadas:  [[DEC-084]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
