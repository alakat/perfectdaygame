---
id: DEC-078
type: decision
title: "Detalle en popups y ayuda de fuente única"
status: vigente
tags: [decision, interfaz, nivel-media]
relations:
  traces_to: [ESP-011, REQ-093, REQ-096, HU-062, HU-066]
  implemented_by: [apps/client/src/ui/base/Popup.tsx, apps/client/src/ui/UnitSheetPanel.tsx, apps/client/src/ui/senda, apps/client/src/game/ayuda.ts]
  related: [DEC-075]
---

# DEC-078 — Detalle en popups y ayuda de fuente única

```text
ID:            DEC-078
Fecha:         2026-11-20
Nivel:         media
Título:        Detalle en popups y ayuda de fuente única
Decisión:      La ficha de unidad es un único popup para unidades propias y rivales,
               dentro y fuera del combate, en todos los modos. En La Senda es
               `FichaUnidad` (carril C); en los demás modos, el contenido de
               `UnitSheetPanel` dentro del `Popup` (carril U, tarea U2-02). El editor
               de unidades conserva su ficha incrustada. Los textos de ayuda de
               tooltips y leyenda salen de una sola tabla.
Razón:         Miki pidió poder consultar unidades y reliquias sin cambiar de
               pantalla.
Trazabilidad:  Especificación: ESP-011 §5.2, §5.4 y §5.9
               Requisitos/HU: REQ-093, REQ-096, HU-062, HU-066
               Código: apps/client/src/ui/base/Popup.tsx,
               apps/client/src/ui/UnitSheetPanel.tsx, apps/client/src/ui/senda,
               apps/client/src/game/ayuda.ts
Relacionadas:  [[DEC-075]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
