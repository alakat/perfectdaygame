---
id: DEC-067
type: decision
title: "La Senda: catálogo de rivales en el catálogo derivado"
status: vigente
tags: [decision, roguelite, rivales, contenido, nivel-media]
relations:
  traces_to: [ESP-010, ESP-012, REQ-078, HU-052, HU-062]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/catalog.ts, packages/senda/src/rival.ts]
  related: [DEC-057]
---

# DEC-067 — La Senda: catálogo de rivales en el catálogo derivado

```text
ID:            DEC-067
Fecha:         2026-11-20
Nivel:         media
Título:        La Senda: catálogo de rivales en el catálogo derivado
Decisión:      Los rivales tienen unidades, armas, hechizos, apoyos y estados
               propios, definidos en `senda.json` y añadidos al catálogo derivado de
               cada batalla. El catálogo del juego y `rules-core` no cambian. Amplía
               DEC-057.
Razón:         Miki pidió multitud de variantes para los rivales. El catálogo
               derivado ya existe y se valida.
Trazabilidad:  Especificación: ESP-010 §4.2, §4.3 y §4.9; ESP-012 §4.1
               Requisitos/HU: REQ-078, HU-052, HU-062
               Código: packages/content/data/senda.json,
               packages/content/src/senda.ts, packages/senda/src/catalog.ts,
               packages/senda/src/rival.ts
Relacionadas:  [[DEC-057]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
