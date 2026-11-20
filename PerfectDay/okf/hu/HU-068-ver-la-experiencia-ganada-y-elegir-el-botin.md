---
id: HU-068
type: hu
title: "Ver la Experiencia ganada y elegir el botín"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-077, REQ-098]
  depends_on: [HU-044]
  related: [HU-064, ESP-011, ESP-012]
---

# HU-068 — Ver la Experiencia ganada y elegir el botín

```text
ID:           HU-068
Título:       Ver la Experiencia ganada y elegir el botín
Actor:        Jugador
Acción:       Revisa qué unidades han ganado Experiencia y elige una recompensa
              viendo su efecto
Beneficio:    Entender el progreso de cada unidad y elegir el botín con datos
Descripción:  Tras la batalla, una pantalla enseña la Experiencia ganada por unidad
              y las tres opciones de botín con su efecto exacto.
Escenario:    Victoria con dos unidades en reserva.
Happy Path:   El jugador ve las barras de las tres unidades que participaron, que
              una asciende y que las de la reserva no han ganado; pasa por las tres
              cartas, elige y continúa al ascenso.
Errores:      Sin carta elegida no se puede continuar.
Criterios:    - La Experiencia ganada se distingue de la que ya tenía
              - Las unidades que no participaron se marcan
              - Cada carta enseña su efecto por unidad antes de elegir
Dependencias: Mandatory: HU-044
              Weak: HU-064
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-077]], [[REQ-098]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-064]], [[ESP-011]], [[ESP-012]]
