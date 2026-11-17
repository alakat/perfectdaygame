---
id: DEC-039
type: decision
title: "Biblioteca de sprites procedural mientras el pixel art siga aparcado"
status: borrador
tags: [decision, cliente, arte, editor, nivel-media]
relations:
  traces_to: [ESP-006, REQ-065, REQ-022, HU-016]
  implemented_by: [apps/client/src/art/library.ts, apps/client/src/art/ArtSvg.tsx, apps/client/src/board/artPhaser.ts, apps/client/src/board/Board.ts, apps/client/src/ui/editor/ArtPicker.tsx]
  related: [DEC-019, DEC-020, DEC-005, DEC-030]
---

# DEC-039 — Biblioteca de sprites procedural

```text
ID:            DEC-039
Fecha:         2026-11-17
Nivel:         media
Título:        Biblioteca de sprites procedural mientras el pixel art siga aparcado
Decisión:      spriteId e iconId de una unidad eligen entre variantes dibujadas por
               código: 3 por clase, con ids estables sprite.<clase>.<n> e
               icon.<clase>.<n> (n = 1..3). Cada entrada es una receta en datos
               (lista de primitivas círculo/rectángulo/polígono/línea en una caja
               [-1,1]²) que el editor pinta en SVG y el tablero en Graphics de
               Phaser. El editor ofrece las variantes de la clase elegida (la 1
               por defecto). El tablero usa el sprite si la unidad declara un
               spriteId conocido; si no (las originales), dibuja la ficha con la
               inicial como hasta ahora. Al llegar el pixel art, la biblioteca
               cambia de implementación (las mismas ids apuntarán a imágenes) sin
               tocar los datos de las unidades publicadas.
Razón:         El pixel art está aparcado (DEC-019) y REQ-065/HU-016 piden elegir
               sprite e icono en el editor. Recetas en datos en vez de imágenes:
               sin assets binarios, mismo dibujo en editor y tablero, y testeable
               en Vitest. Descartado: un pack CC0 (descartado por Miki en
               DEC-019) y dejar spriteId vacío hasta el arte (el editor no tendría
               selector y las unidades publicadas no tendrían sprite que conservar).
Trazabilidad:  Especificación: okf/plan/ESP-006 §2 y §4 (carril C)
               Requisitos/HU: REQ-065, REQ-022, HU-016
               Código: apps/client/src/art/, apps/client/src/board/artPhaser.ts,
               apps/client/src/board/Board.ts, apps/client/src/ui/editor/ArtPicker.tsx
               Tests: TC-325, TC-334, TC-131
Relacionadas:  [[DEC-019]], [[DEC-020]], [[DEC-005]], [[DEC-030]]
Estado:        propuesta (pendiente de revisión de Miki)
```

Nota para la integración: la lista de ids válidos vive hoy en el cliente. Si el servidor valida `spriteId`/`iconId` al publicar, debe aceptar `sprite.<clase>.<1..3>` / `icon.<clase>.<1..3>` (o la lista pasa a `packages/content` como datos compartidos).
