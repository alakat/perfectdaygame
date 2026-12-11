---
id: DEC-126
type: decision
title: "Objetivos de calibración reescalados a la senda larga"
status: vigente
tags: [decision, senda, balance, nivel-media]
relations:
  traces_to: [PLAN-OLAS-5-8, MACRO-SENDA-LARGA]
  implemented_by: [apps/sim/src/bots/informe.ts]
  related: [DEC-074, DEC-082, DEC-130]
---
# DEC-126 — Objetivos de calibración reescalados a la senda larga

```text
ID:            DEC-126
Fecha:         2026-12-10
Nivel:         media
Título:        Objetivos de calibración reescalados a la senda larga
Decisión:      Objetivos por senda reescalados a la nueva longitud. El indicador 5 pasa a 95–98 %; el 6 (élites) a 90–97 %; el 7 a 21–34 paradas; el 18 a 0,04–0,12 bajas por batalla ganada (clásico 0,2–0,45); el 30 a 6,5–9 días; los días perfectos a 1,3–3,1. Los encuentros se quedan sin objetivo de frecuencia (DEC-130).
Razón:         Con el triple de batallas, los objetivos medidos por batalla o por parada son incompatibles con los medidos por senda.
Trazabilidad:  Especificación: ESP-010 (indicadores); tests/data/ola7-calibracion.md
               Código: apps/sim/src/bots/informe.ts (rama perfectday/exp-ola7)
Relacionadas:  [[DEC-074]], [[DEC-082]], [[DEC-130]]
Estado:        pendiente de que Miki la apruebe
```
