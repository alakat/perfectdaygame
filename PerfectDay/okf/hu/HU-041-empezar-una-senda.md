---
id: HU-041
type: hu
title: "Empezar una senda"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-031]
  related: [HU-027, ESP-008, ESP-009]
---

# HU-041 — Empezar una senda

```text
ID:           HU-041
Título:       Empezar una senda
Actor:        Jugador
Acción:       elige una compañía y comienza una senda nueva, con semilla propia o
              sorteada
Beneficio:    jugar una partida larga distinta cada vez y poder repetir una concreta
Descripción:  Desde el inicio el jugador entra en La Senda, ve las compañías
              disponibles con sus unidades y provisiones, elige una y aparece el
              mapa del primer acto.
Escenario:    Ana pulsa «La Senda», elige «La Guardia» y ve el mapa del primer acto.
Happy Path:   Se crea la senda con su semilla, se guarda y se muestra el mapa en el
              día 1 a las 06:00.
Errores:      Una semilla no válida se rechaza con aviso y se propone una sorteada;
              si hay una senda guardada se pide confirmar antes de sustituirla.
Criterios:    - La semilla se muestra y se puede copiar.
              - Dos sendas con la misma semilla y compañía generan el mismo mapa.
              - Empezar una senda nueva con otra guardada pide confirmación.
Dependencias: Mandatory: HU-031
              Weak: HU-027
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-027]], [[ESP-008]], [[ESP-009]]
