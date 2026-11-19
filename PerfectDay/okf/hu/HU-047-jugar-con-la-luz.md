---
id: HU-047
type: hu
title: "Jugar con la luz"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-045]
  related: [HU-044, ESP-008, ESP-009]
---

# HU-047 — Jugar con la luz

```text
ID:           HU-047
Título:       Jugar con la luz
Actor:        Jugador
Acción:       elige con qué luz libra cada batalla sabiendo cómo afecta a sus
              unidades y al rival
Beneficio:    que el ciclo de día y noche cambie la táctica y la construcción de la
              compañía
Descripción:  Cada batalla se libra con la luz del minuto en que empieza: día,
              crepúsculo o noche. Cada unidad tiene una afinidad de luz que sube o
              baja un atributo. Hay enseñanzas y reliquias cuyo efecto depende de la
              luz.
Escenario:    Ana ve en el mapa que por el camino corto llega a la batalla a las
              19:40 (crepúsculo) y por el largo a las 20:10 (noche), con su asesino
              en su luz.
Happy Path:   El mapa muestra la hora y la luz de llegada a cada parada conectada;
              la pantalla previa a la batalla lista el efecto de la luz en cada
              unidad propia y rival, y la batalla aplica exactamente esos ajustes.
Errores:      Si una unidad queda penalizada por la luz, la pantalla previa lo avisa
              antes de desplegarla; ningún ajuste deja un atributo por debajo de 1.
Criterios:    - La luz de la batalla es la de su minuto de inicio y no cambia
                durante la batalla.
              - Las afinidades se aplican igual a la compañía y al rival.
              - Las batallas que empiezan de noche sortean a los rivales con peso
                doble para unidades nocturnas.
              - Una enseñanza de luz usa en cada batalla los números de la luz de
                esa batalla.
Dependencias: Mandatory: HU-045
              Weak: HU-044
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-044]], [[ESP-008]], [[ESP-009]]
