---
id: HU-035
type: hu
title: "Consultar la ficha de unidad"
status: borrador
tags: [hu, interfaz, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-063]
  depends_on: [HU-033]
  related: [HU-009, HU-008, DEC-018, ANA-009]
---

# HU-035 — Consultar la ficha de unidad

```text
ID:           HU-035
Título:       Consultar la ficha de unidad
Actor:        Jugador
Acción:       abre la ficha de unidad de la unidad activa o de cualquier unidad
              señalada
Beneficio:    conocer atributos, estado y acciones antes de decidir
Descripción:  La ficha de unidad muestra atributos efectivos (con modificadores de
              apoyos y estados alterados) y base, daño/VIT como enteros, PM, estados
              activos con duración restante, acciones y apoyo.
Escenario:    El jugador señala una unidad rival envenenada.
Happy Path:   La ficha muestra el veneno con su duración restante y el daño como
              entero (121, no 1,21).
Errores:      Si la unidad muere mientras la ficha está abierta, la ficha lo indica
              y no muestra datos obsoletos.
Criterios:    - Atributos efectivos y base.
              - Estados activos con duración restante.
              - Daño y VIT enteros (DEC-018).
Dependencias: Mandatory: HU-033
              Weak: HU-009, HU-008
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Interfaz de partida
- **Requisitos:** [[REQ-063]]
- **Casos de test:** [[TC-170]] (camino feliz, e2e) · [[TC-171]] (camino de error, e2e)
- **Relacionado:** [[HU-009]], [[HU-008]], [[DEC-018]], [[ANA-009]]
