---
id: HU-064
type: hu
title: "Ascender viendo qué cambia"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-094]
  depends_on: [HU-044, HU-062]
  related: [ESP-011, ESP-012]
---

# HU-064 — Ascender viendo qué cambia

```text
ID:           HU-064
Título:       Ascender viendo qué cambia
Actor:        Jugador
Acción:       Elige el atributo que sube viendo antes el efecto en las armas y
              hechizos de la unidad
Beneficio:    Especializar a la unidad con criterio
Descripción:  La pantalla de ascenso enseña la unidad completa, las opciones del
              punto y, al pasar por cada una, el antes y el después de todo lo que
              depende de ese atributo.
Escenario:    Una unidad alcanza la Experiencia necesaria tras una batalla.
Happy Path:   El jugador pasa por Fuerza y ve «Espada: daño 200–300 → 300–400»; pasa
              por Afinidad mágica y ve que no cambia ninguna de sus acciones; elige
              Fuerza y confirma.
Errores:      Si solo hay una opción válida se explica; si se cierra el juego sin
              confirmar, el ascenso sigue pendiente al volver.
Criterios:    - Se ven todos los atributos, armas, hechizos y apoyo de la unidad
              - Cada opción lista lo que cambia y lo que no, con antes y después
              - Los valores coinciden con los reales tras confirmar
              - Nada se aplica sin confirmar
Dependencias: Mandatory: HU-044, HU-062
              Weak: —
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-094]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[ESP-011]], [[ESP-012]]
