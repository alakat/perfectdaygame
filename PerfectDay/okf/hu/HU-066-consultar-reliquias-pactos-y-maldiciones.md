---
id: HU-066
type: hu
title: "Consultar reliquias, pactos y maldiciones"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-096]
  depends_on: [HU-065]
  related: [HU-048, ESP-011, ESP-012]
---

# HU-066 — Consultar reliquias, pactos y maldiciones

```text
ID:           HU-066
Título:       Consultar reliquias, pactos y maldiciones
Actor:        Jugador
Acción:       Abre el inventario para ver qué lleva la compañía y qué más existe
Beneficio:    Saber qué le está afectando y qué buscar
Descripción:  Un inventario con tres estantes muestra todas las reliquias, pactos y
              maldiciones, destaca las de la compañía y detalla cada una.
Escenario:    El jugador no recuerda por qué una unidad tiene un punto menos de
              Iniciativa.
Happy Path:   Pulsa las reliquias de la cabecera, ve la maldición iluminada, la
              pulsa y lee su efecto, a quién afecta y cómo quitarla.
Errores:      Sin ninguna, el inventario explica cómo se consiguen.
Criterios:    - Se abre desde la cabecera, también en combate
              - Distingue las que se llevan, las descubiertas y las sin descubrir
              - El detalle dice efecto, afectados y cómo se quita
Dependencias: Mandatory: HU-065
              Weak: HU-048
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-096]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-048]], [[ESP-011]], [[ESP-012]]
