---
id: REQ-094
type: requisito
title: "Ascenso con previsualización"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-093]
  related: [ESP-010, ESP-011, ESP-012, DEC-079]
---

# REQ-094 — Ascenso con previsualización

```text
ID:           REQ-094
Título:       Ascenso con previsualización
Descripción:  La pantalla de ascenso debe mostrar la unidad completa y, para cada
              atributo ofrecido, qué cambia en lo que depende de él antes de
              confirmar.
Criterios:    - La pantalla muestra todos los atributos, armas, hechizos y apoyo de
                la unidad que asciende
              - Al pasar el ratón o enfocar una opción se listan, con su valor antes
                y después, las armas, hechizos y valores derivados que cambian, y lo
                que no cambia
              - Los valores previsualizados coinciden con los que da el núcleo tras
                aplicar el ascenso
              - Si la opción no cambia ninguna acción de la unidad, se indica
              - El punto solo se aplica al confirmar
Dependencias: REQ-093
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-079]]
