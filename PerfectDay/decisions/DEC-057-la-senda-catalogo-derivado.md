---
id: DEC-057
type: decision
title: "La Senda: enseñanzas mediante un catálogo derivado de la senda"
status: borrador
tags: [decision, roguelite, contenido, catalogo, nivel-media]
relations:
  traces_to: [ESP-008, ESP-009, REQ-040]
  related: [DEC-005, DEC-036, DEC-054]
---

# DEC-057 — La Senda: enseñanzas mediante un catálogo derivado de la senda

```text
ID:            DEC-057
Fecha:         2026-11-18
Nivel:         media
Título:        La Senda: enseñanzas mediante un catálogo derivado de la senda
Decisión:      Las enseñanzas (un arma, un hechizo o un apoyo más para una unidad
               concreta) no añaden reglas al núcleo: la senda genera un catálogo
               derivado, copia del catálogo base con una variante de unidad por cada
               unidad enseñada (unit.senda_<clave>), validado con el cargador de
               catálogos de siempre. Cada batalla de esa senda se crea con ese
               catálogo. Las reliquias de la primera versión se limitan a efectos que
               tampoco tocan el núcleo: atributos al desplegar, curación y economía
               entre batallas, y luz del día.
Razón:         El núcleo ya recibe el catálogo como parámetro y las partidas en línea
               ya se crean con una instantánea de catálogo (DEC-036), así que una
               variante por senda encaja sin cambios. Todo arma, hechizo o apoyo que
               entre en el catálogo amplía La Senda sin tocar su código (DEC-005).
               Descartado: modificadores de acciones dentro del núcleo (rompe la regla
               de no tocar rules-core y complica el servidor). Riesgo: validación y
               hash del catálogo derivado; por eso se deja para la tercera ronda, con
               prueba de concepto previa.
Trazabilidad:  Especificación: ESP-008 §6.5 y §6.6, ESP-009 §4.4
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto)
Relacionadas:  [[DEC-005]], [[DEC-036]], [[DEC-054]]
Estado:        propuesta (pendiente de revisión de Miki)
```
