---
id: DEC-057
type: decision
title: "La Senda: enseñanzas mediante un catálogo derivado de la senda"
status: borrador
tags: [decision, roguelite, contenido, catalogo, nivel-media]
relations:
  traces_to: [ESP-008, ESP-009, REQ-040]
  related: [DEC-005, DEC-036, DEC-054, DEC-059]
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
               unidad enseñada (unit.senda_<clave>). El derivado se valida antes de
               usarse por una de dos vías, la que demuestre la prueba de concepto de
               la tercera ronda (ESP-009 §4.4): reconstruir un catálogo de autoría
               equivalente y pasarlo por el cargador de catálogos, o validar cada
               entrada nueva con los esquemas que el paquete de contenido ya exporta
               (el cargador solo admite catálogos de autoría, no resueltos). El
               catálogo derivado se genera para cada batalla y depende de su luz
               (DEC-059): lleva los números que las enseñanzas de
               luz tienen con esa luz y, de noche, el alcance reducido de las armas
               largas. Cada batalla se crea con su catálogo. Las reliquias de la
               primera versión se limitan a efectos que tampoco tocan el núcleo:
               atributos al desplegar, curación y economía entre batallas, y reloj de
               la senda.
Razón:         El núcleo ya recibe el catálogo como parámetro y las partidas en línea
               ya se crean con una instantánea de catálogo (DEC-036), así que una
               variante por senda encaja sin cambios. Todo arma, hechizo o apoyo que
               entre en el catálogo amplía La Senda sin tocar su código (DEC-005).
               Descartado: modificadores de acciones dentro del núcleo (rompe la regla
               de no tocar rules-core y complica el servidor). Riesgo: validación y
               hash del catálogo derivado; por eso se deja para la tercera ronda, con
               prueba de concepto previa.
Trazabilidad:  Especificación: ESP-008 §6.5, §6.6 y §7.4, ESP-009 §4.4
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto)
Relacionadas:  [[DEC-005]], [[DEC-036]], [[DEC-054]], [[DEC-059]]
Estado:        propuesta (pendiente de revisión de Miki)
```
