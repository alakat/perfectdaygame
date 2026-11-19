---
id: REQ-075
type: requisito
title: "La Senda (modo roguelite)"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-040, REQ-041]
  related: [ESP-008, ESP-009, DEC-054, DEC-055, DEC-059, DEC-060, DEC-061]
---

# REQ-075 — La Senda (modo roguelite)

```text
ID:           REQ-075
Título:       La Senda (modo roguelite)
Descripción:  El juego ofrece un modo de un jugador en el que una compañía
              persistente recorre una senda de paradas generada con una semilla,
              encadenando batallas contra la IA durante varios días y noches, con
              heridas, galones, botín, reloj de la senda, luz, provisiones,
              penalizaciones y derrota definitiva.
Criterios:    - Misma semilla, misma compañía y mismas decisiones producen la misma
                senda.
              - Las unidades conservan atributos, heridas, galones, cicatrices y
                aflicciones entre batallas.
              - El reloj de la senda recorre varios días; la luz de cada batalla
                ajusta atributos por afinidad.
              - Las provisiones son el único recurso: pagan el mercado y los
                descansos.
              - La derrota en una batalla termina la senda.
              - La senda se guarda sola y se puede continuar tras cerrar el
                navegador.
              - Todo el contenido (compañías, reliquias, afinidades, penalizaciones,
                encuentros, rivales, números) está en datos.
Dependencias: REQ-040, REQ-041
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-008]], [[ESP-009]], [[DEC-054]], [[DEC-055]], [[DEC-059]], [[DEC-060]], [[DEC-061]]
