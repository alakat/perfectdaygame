---
id: DEC-011
type: decision
title: "Qué no se porta"
status: vigente
tags: [decision, estrategia, assets, nivel-media]
relations:
  traces_to: [REQ-026]
  related: [DEC-001, DEC-020]
---

# DEC-011 — Qué no se porta

```text
ID:            DEC-011
Fecha:         2026-11-07
Nivel:         media
Título:        Qué no se porta
Decisión:      No se portan: el motor 3D jPCT y sus módulos, los sprites e iconos
               actuales, la web de foros de Google App Engine, la enciclopedia
               serializada (solo se migra su texto), el lanzador Swing ni el
               transporte XMPP. No habrá versión 3D en ningún caso ([[DEC-020]]). Se
               conservan como ideas la cola de animaciones bloqueante/concurrente, el
               auto-tiling por cuadrantes y los conceptos de UX (pila visible, barra
               de UT, resaltados).
Razón:         El motor 3D era un prototipo sin assets; los sprites están duplicados
               y con posible riesgo de licencia (estilo RPG Maker); la web GAE no
               arrancaba y solo era un foro; Google Talk ya no existe.
Trazabilidad:  Especificación: okf/juego/ANA-010, ANA-008
               Requisitos/HU: REQ-026
               Código: -
Relacionadas:  [[DEC-001]], [[DEC-020]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
