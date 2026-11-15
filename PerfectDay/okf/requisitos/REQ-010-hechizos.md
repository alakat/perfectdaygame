---
id: REQ-010
type: requisito
title: "Hechizos"
status: borrador
tags: [requisito, reglas, prioridad-should, iteracion-1]
relations:
  depends_on: [REQ-004, REQ-009]
  related: [ANA-005, DEC-007]
---

# REQ-010 — Hechizos

```text
ID:           REQ-010
Título:       Hechizos
Descripción:  Las unidades pueden lanzar hechizos definidos en datos con coste en
              PM, tiempo de lanzamiento, probabilidad de fallo, efecto (daño mágico,
              curación, estado) y efecto de fallo.
Criterios:    - Los PM se descuentan al lanzar; sin PM suficientes la intención se
                rechaza.
              - El área se centra en el objetivo.
              - Efectos de datos: daño mágico max(AM_lanz − AM_obj, 1)·impacto,
                curación −AM_lanz de daño, solo estado.
              - Fallo: tirada < probabilidad de fallo aplica el efecto de fallo
                (ninguno, daño 0.1·AM, muerte).
              - Un hechizo nunca puede detener el bucle de partida (fallo controlado
                con evento de error).
Dependencias: REQ-004, REQ-009
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Modelado pero NO funcionaba: CastSpellsProcessor lanzaba UnsupportedOperationException; los PM no se descontaban.
- **Relacionado:** [[ANA-005]], [[DEC-007]]
