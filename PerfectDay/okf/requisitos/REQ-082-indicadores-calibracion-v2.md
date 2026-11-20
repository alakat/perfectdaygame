---
id: REQ-082
type: requisito
title: "Indicadores de calibración v2 de La Senda"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075, REQ-072]
  related: [ESP-010, ESP-011, ESP-012, DEC-074]
---

# REQ-082 — Indicadores de calibración v2 de La Senda

```text
ID:           REQ-082
Título:       Indicadores de calibración v2 de La Senda
Descripción:  El simulador de La Senda mide los indicadores de ESP-010 §8 y su
              informe dice cuáles cumplen. Incluye los jugadores automáticos
              «ancho», «alto» y «nocturno».
Criterios:    - El informe incluye todos los indicadores de ESP-010 §8 con objetivo,
                valor y resultado.
              - Mide por batalla: unidades de cada bando, coste, UT, golpes por
                baja, bajas de un golpe, primera baja y participación.
              - Mide por senda: ascensos, batalla del primer ascenso, plazas
                compradas, muertes y provisiones sin gastar.
              - Dos ejecuciones con los mismos argumentos producen el mismo informe.
              - El duelo de luz se mide en élites y jefes.
              - El informe se genera para el modo de muerte permanente y para el
                modo sin ella.
Dependencias: REQ-075, REQ-072
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-074]]
