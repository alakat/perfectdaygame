---
id: DEC-073
type: decision
title: "La Senda: economía v2 y compañías"
status: vigente
tags: [decision, roguelite, economia, balance, nivel-media]
relations:
  traces_to: [ESP-010, ESP-012, REQ-075, REQ-080, HU-044, HU-069]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/market.ts, packages/senda/src/stops.ts, packages/senda/src/run.ts]
  related: [DEC-060, DEC-064]
---

# DEC-073 — La Senda: economía v2 y compañías

```text
ID:            DEC-073
Fecha:         2026-11-20
Nivel:         media
Título:        La Senda: economía v2 y compañías
Decisión:      Entrenar 8 provisiones por 10 de experiencia; en el modo clásico,
               caídas al 25 % y malherida bajo el 50 %; vendas al 30 %; Los Cazadores
               llevan como titulares arquero, asesino y lancero (el lancero sustituye
               al druida), con el druida en la compañía como cuarta unidad que
               empieza en la reserva, desde la primera batalla; hito nuevo de Los
               Noctámbulos. Modifica valores de DEC-064.
Razón:         Sobran 240–278 provisiones; 0 muertes; Cazadores 6,7 %.
Trazabilidad:  Especificación: ESP-010 §5.5 y §6; ESP-012 §1.3
               Requisitos/HU: REQ-075, REQ-080, HU-044, HU-069
               Código: packages/content/data/senda.json,
               packages/senda/src/market.ts, packages/senda/src/stops.ts,
               packages/senda/src/run.ts
Relacionadas:  [[DEC-060]], [[DEC-064]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
