---
id: HU-062
type: hu
title: "Consultar la ficha de una unidad"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-093]
  depends_on: [HU-063]
  related: [HU-066, ESP-011, ESP-012]
---

# HU-062 — Consultar la ficha de una unidad

```text
ID:           HU-062
Título:       Consultar la ficha de una unidad
Actor:        Jugador
Acción:       Abre un popup con toda la información de una unidad propia o rival
Beneficio:    Entender qué puede hacer y por qué tiene esos números
Descripción:  Desde cualquier pantalla en la que aparezca una unidad, el jugador
              abre su ficha: vida, magia, rango, Experiencia, atributos con su
              desglose, armas, hechizos, apoyo, afinidad de luz, cicatrices,
              aflicciones e historial.
Escenario:    El jugador duda de a quién desplegar o a quién atacar.
Happy Path:   Pulsa el retrato, lee la ficha, pasa por el Ataque para ver que una
              reliquia y la luz le suman y un pacto le resta, cierra con Escape y
              sigue donde estaba.
Errores:      Si la unidad ha muerto la ficha no se abre y se avisa; una unidad
              rival no enseña Experiencia ni historial.
Criterios:    - La ficha se abre sin perder la pantalla en curso
              - Cada atributo muestra base, modificadores con origen y valor
                efectivo
              - Cada arma muestra daño, alcance, coste en UT y preparación
              - Se puede pasar a la unidad siguiente sin cerrar
Dependencias: Mandatory: HU-063
              Weak: HU-066
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-093]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-066]], [[ESP-011]], [[ESP-012]]
