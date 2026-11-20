---
id: DEC-076
type: decision
title: "Iconos de interfaz en la biblioteca procedural"
status: vigente
tags: [decision, interfaz, arte, nivel-media]
relations:
  traces_to: [ESP-011, REQ-090, HU-063]
  implemented_by: [apps/client/src/art/library.ts, apps/client/src/art/ArtSvg.tsx, apps/client/src/board/artPhaser.ts]
  related: [DEC-019, DEC-039]
---

# DEC-076 — Iconos de interfaz en la biblioteca procedural

```text
ID:            DEC-076
Fecha:         2026-11-20
Nivel:         media
Título:        Iconos de interfaz en la biblioteca procedural
Decisión:      La biblioteca `apps/client/src/art/library.ts` gana el tipo de entrada
               `ui` (ids `ui.<grupo>.<nombre>`) y la primitiva de trazado `path`. Sin
               librería externa de iconos. Amplía DEC-039.
Razón:         DEC-019 descartó packs de terceros y DEC-039 fijó el arte como recetas
               en datos; cuando llegue el pixel art, los mismos ids apuntarán a
               imágenes.
Trazabilidad:  Especificación: ESP-011 §3.3 y §4
               Requisitos/HU: REQ-090, HU-063
               Código: apps/client/src/art/library.ts,
               apps/client/src/art/ArtSvg.tsx, apps/client/src/board/artPhaser.ts
Relacionadas:  [[DEC-019]], [[DEC-039]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
