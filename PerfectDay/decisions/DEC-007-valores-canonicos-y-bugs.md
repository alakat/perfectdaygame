---
id: DEC-007
type: decision
title: "Valores canónicos y corrección de bugs de reglas"
status: vigente
tags: [decision, reglas, contenido, nivel-media]
relations:
  traces_to: [REQ-005, REQ-009, REQ-010, REQ-014, REQ-025]
  related: [DEC-005, DEC-001]
---

# DEC-007 — Valores canónicos y corrección de bugs de reglas

```text
ID:            DEC-007
Fecha:         2026-11-07
Nivel:         media
Título:        Valores canónicos y corrección de bugs de reglas
Decisión:      Los valores de contenido canónicos son los de la ruta data-driven
               (PerfectDay_MinisDatabase); se descartan los hardcodeados
               (CombatActionFactory, basic-attributes). Los bugs de reglas se
               corrigen, no se replican: lanza en cruz de radio 2, área de hechizo
               centrada en el objetivo, descuento de PM, suelo 0 en atributos,
               estados instanciados por víctima, retirar auras de unidades muertas,
               pesos de progresión que sumen 1.
Razón:         Las dos rutas divergían (p. ej. hacha fuerza 4/prepara 8 en datos
               frente a 1/10 en código). Confirmado por Miki (coautor del original)
               el 2026-11-07: ninguno de los bugs era intencional; se corrigen lanza,
               área de hechizo y PM. Los tres bugs dudosos restantes se resuelven en
               DEC-018.
Trazabilidad:  Especificación: okf/juego/ANA-006, ANA-011
               Requisitos/HU: REQ-005, REQ-009, REQ-010, REQ-014, REQ-025
               Código: (futuro) tools/migrate-properties
Relacionadas:  [[DEC-005]], [[DEC-001]]
Estado:        vigente (decidida o confirmada por Miki el 2026-11-07)
```
