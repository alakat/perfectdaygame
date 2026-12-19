---
id: DEC-112
type: decision
title: "Previsión de la marcha y progreso del día perfecto desde el núcleo"
status: sustituida
tags: [decision, senda, interfaz, nivel-media]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [packages/senda/src/prevision.ts, apps/client/src/ui/senda/AvisosMarcha.tsx, apps/client/src/ui/senda/DiaPerfecto.tsx]
  related: [DEC-065, DEC-079, DEC-084]
---
# DEC-112 — Previsión de la marcha y progreso del día perfecto desde el núcleo

```text
ID:            DEC-112
Fecha:         2026-12-09
Nivel:         media
Título:        Previsión de la marcha y progreso del día perfecto desde el núcleo
Decisión:      El núcleo calcula previewMarch y perfectDayProgress con una regla única isPerfectDay, la misma que usa el cierre del día. Los avisos (día que se cierra y si será perfecto, vigilia, quién llega mermado) van junto a «Marchar», fuera del desplegable; el progreso del día perfecto va en la placa del acto del mapa, no en la cabecera.
Razón:         A-17 y A-18: previsión desde el núcleo y nada importante en un desplegable cerrado. En la cabecera no cabía sin pasar a dos líneas (DEC-084).
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1120..TC-1124
               Código: packages/senda/src/prevision.ts, apps/client/src/ui/senda/AvisosMarcha.tsx, apps/client/src/ui/senda/DiaPerfecto.tsx (rama perfectday/exp-ola4, integrada en perfectday/exp-cartucho)
Relacionadas:  [[DEC-065]], [[DEC-079]], [[DEC-084]]
Estado:        sustituida por DEC-137 (2026-12-19): la previsión ya no avisa de plazo ni de vigilia, que se retiran del juego
```
