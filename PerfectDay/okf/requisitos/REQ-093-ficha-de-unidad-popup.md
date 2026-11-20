---
id: REQ-093
type: requisito
title: "Ficha de unidad en popup"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-090]
  related: [ESP-010, ESP-011, ESP-012, DEC-078, DEC-079]
---

# REQ-093 — Ficha de unidad en popup

```text
ID:           REQ-093
Título:       Ficha de unidad en popup
Descripción:  El cliente debe ofrecer, desde cualquier pantalla de La Senda en la
              que aparezca una unidad, un popup con toda su información.
Criterios:    - Pulsar una unidad en el mapa, el despliegue, el botín, el ascenso o
                el tablero abre su ficha sin cambiar de pantalla
              - La ficha muestra PV, PM, rango, Experiencia y lo que falta para el
                siguiente rango, los ocho atributos con base, modificadores y valor
                efectivo, armas, hechizos y apoyo con daño, alcance, coste en UT y
                preparación, afinidad de luz por franja, cicatrices, aflicciones e
                historial
              - Cada modificador de un atributo indica su origen
              - La ficha se cierra con Escape y devuelve el foco al elemento que la
                abrió
Dependencias: REQ-090
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-078]], [[DEC-079]]
