---
id: DEC-059
type: decision
title: "La Senda: la luz se fija al empezar la batalla y actúa por afinidades"
status: borrador
tags: [decision, roguelite, diseno-de-juego, luz, nivel-alta]
relations:
  traces_to: [ESP-008, REQ-040]
  depends_on: [DEC-055]
  related: [DEC-057, DEC-027, DEC-014]
---

# DEC-059 — La Senda: la luz se fija al empezar la batalla y actúa por afinidades

```text
ID:            DEC-059
Fecha:         2026-11-19
Nivel:         alta
Título:        La Senda: la luz se fija al empezar la batalla y actúa por afinidades
Decisión:      Cada batalla se libra con una de tres luces (día, crepúsculo o noche):
               la de la franja del minuto en que empieza, sin cambios durante la
               batalla. La luz actúa por tres vías, ninguna toca el núcleo de reglas:
               (1) afinidad de luz por unidad del catálogo (diurna, nocturna, crepuscular
               o neutra), que suma o resta a un atributo al empezar la batalla, igual
               para la compañía y para el rival; (2) enseñanzas de luz, variantes de
               armas, hechizos y apoyos generadas en el catálogo derivado de cada
               batalla según su luz, más la regla «de noche se ve peor» (−1 de
               alcance a las armas de alcance 3 o más); (3) reliquias cuyo efecto
               depende de la luz. De noche, los rivales se sortean con peso doble
               para las unidades nocturnas. Las tablas viven en datos.
Razón:         Miki pidió habilidades, armas y personajes que cambien con la luz.
               Fijar la luz al empezar la batalla permite expresarlo todo como
               atributos iniciales y catálogo derivado, que el núcleo ya admite
               (ArmyUnitInput.attrs y DEC-057), y hace que el jugador sepa siempre
               con qué luz va a luchar antes de entrar. Descartado: luz que cambia a
               mitad de batalla (exige puntos de extensión en rules-core y rompe el
               pronóstico de combate) y línea de visión nocturna (el juego no tiene
               línea de visión, DEC-014).
Trazabilidad:  Especificación: ESP-008 §7.2 a §7.4
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto), packages/content/data/senda.json (previsto)
Relacionadas:  [[DEC-055]], [[DEC-057]], [[DEC-027]], [[DEC-014]]
Estado:        propuesta (pendiente de revisión de Miki)
```
