---
id: HU-046
type: hu
title: "Terminar, puntuar y continuar una senda"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-043]
  related: [HU-022, ESP-008, ESP-009]
---

# HU-046 — Terminar, puntuar y continuar una senda

```text
ID:           HU-046
Título:       Terminar, puntuar y continuar una senda
Actor:        Jugador
Acción:       termina una senda, ve su crónica y puntuación, y puede retomarla si la
              dejó a medias
Beneficio:    cerrar cada partida con un resultado que compartir y motivos para otra
Descripción:  La senda termina al vencer al jefe final o al perder una batalla.
              Entonces se muestra la crónica con la puntuación, el modo (con o sin
              muerte permanente), los desbloqueos y un texto para compartir. Una
              senda sin terminar se guarda sola y se continúa desde el inicio de La
              Senda.
Escenario:    Ana cierra el navegador en el mercado del segundo acto y vuelve al día
              siguiente.
Happy Path:   «Continuar» la devuelve al mercado con la misma compañía, día, tramo y
              provisiones.
Errores:      Una senda guardada con un formato antiguo o dañado no se carga: se
              avisa y se ofrece empezar otra, sin romper la pantalla.
Criterios:    - Perder una batalla termina la senda.
              - El fin de la senda y la crónica muestran si se jugó con muerte
                permanente.
              - La puntuación sigue la tabla de §10.1 de ESP-008.
              - Un día perfecto exige 2 batallas ganadas y ninguna caída entre un
                alba y la siguiente.
              - La senda perfecta exige victoria final antes del plazo, cero
                muertes, cero cicatrices y todos los días perfectos.
              - Los desbloqueos no dan ventaja de fuerza a la siguiente senda.
Dependencias: Mandatory: HU-043
              Weak: HU-022
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-022]], [[ESP-008]], [[ESP-009]]
