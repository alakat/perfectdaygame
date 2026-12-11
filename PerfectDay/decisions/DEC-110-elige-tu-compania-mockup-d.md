---
id: DEC-110
type: decision
title: "«Elige tu compañía» con el mockup D"
status: vigente
tags: [decision, senda, interfaz, nivel-media]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/ui/senda/ElegirCompania.tsx, apps/client/src/ui/senda/Diorama.tsx, apps/client/src/ui/senda/Inicio.tsx]
  related: [DEC-080, DEC-087, DEC-091, DEC-094]
---
# DEC-110 — «Elige tu compañía» con el mockup D

```text
ID:            DEC-110
Fecha:         2026-12-09
Nivel:         media
Título:        «Elige tu compañía» con el mockup D
Decisión:      La nueva senda es una pantalla de videojuego: diorama de la compañía elegida a la izquierda (minis a doble escala si son cuatro o menos, oro y descripción), lista escalable de compañías a la derecha (bloqueadas con candado y requisito) y barra inferior con muerte permanente, semilla, ascensión, Volver y Empezar. Pulsar una compañía la elige; Empezar (o doble clic) crea la senda. El inicio de La Senda va sobre la escena de portada.
Razón:         P-13; Miki aprobó el mockup D porque escala con nuevas compañías y sendas.
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1100..TC-1103
               Código: apps/client/src/ui/senda/ElegirCompania.tsx, apps/client/src/ui/senda/Diorama.tsx, apps/client/src/ui/senda/Inicio.tsx (rama perfectday/exp-ola4, integrada en perfectday/exp-cartucho)
Relacionadas:  [[DEC-080]], [[DEC-087]], [[DEC-091]], [[DEC-094]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
