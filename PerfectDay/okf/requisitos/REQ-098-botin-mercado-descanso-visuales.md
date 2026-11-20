---
id: REQ-098
type: requisito
title: "Botín, Experiencia, mercado y descanso visuales"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-095, REQ-096]
  related: [ESP-010, ESP-011, ESP-012, DEC-066, DEC-075]
---

# REQ-098 — Botín, Experiencia, mercado y descanso visuales

```text
ID:           REQ-098
Título:       Botín, Experiencia, mercado y descanso visuales
Descripción:  Las pantallas de botín, mercado y descanso deben presentar cada opción
              con imagen, coste y efecto concreto sobre la compañía antes de elegir.
Criterios:    - Tras la batalla se muestra la Experiencia de cada unidad con lo
                ganado diferenciado, y las que no participaron se marcan como tales
              - Cada opción de botín muestra, al pasar o enfocar, su efecto exacto
                por unidad
              - Cada artículo del mercado muestra imagen, destinatario y precio; los
                no aplicables aparecen apagados con el motivo
              - La cesta del mercado muestra el total y el resto, y no permite pagar
                más de lo que hay
              - Cada descanso muestra los tramos que consume, lo que cura, su precio
                y su riesgo, y marca en la cabecera el tramo o la franja en que
                acaba
              - Tras la batalla se muestran las UT, los tramos gastados y, con
                muerte permanente, las unidades muertas con su epitafio
Dependencias: REQ-095, REQ-096
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-066]], [[DEC-075]]
