---
id: HU-007
type: hu
title: "Lanzar un ataque preparado"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-007]
  depends_on: [HU-001, HU-005]
  related: [HU-032, DEC-018]
---

# HU-007 — Lanzar un ataque preparado

```text
ID:           HU-007
Título:       Lanzar un ataque preparado
Actor:        Jugador
Acción:       ordena un ataque con un arma de preparación (hacha, cañón) que se
              resuelve más tarde
Beneficio:    jugar con el tiempo: golpes potentes a cambio de esperar y arriesgarse
              a que el objetivo escape
Descripción:  Las armas con preparación encolan el ataque en la pila de activación
              en tiempo actual + preparación y se resuelven al vencer con las mismas
              funciones que un ataque normal. Se anulan si el atacante o el objetivo
              mueren o si el objetivo sale del alcance medido desde la casilla
              actual del atacante.
Escenario:    Un goliat prepara un hachazo; el ataque aparece en la pila visible y
              se resuelve cuando llega su UT.
Happy Path:   PreparedAttackQueued con su UT; al vencer, AtaqueResuelto normal (con
              contraataque si procede).
Errores:      Si el objetivo muere o se aleja fuera del alcance desde la casilla
              ACTUAL del atacante, se emite AtaquePreparadoAnulado con motivo y no
              hay daño.
Criterios:    - El ataque preparado aparece en la pila de activación con su UT.
              - Al vencer se resuelve con las funciones de impacto y daño normales.
              - Se anula con evento y motivo si el objetivo muere o sale del alcance
                (DEC-018).
Dependencias: Mandatory: HU-001, HU-005
              Weak: HU-032
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-007]]
- **Casos de test:** [[TC-113]] (camino feliz, unitario) · [[TC-114]] (camino de error, unitario)
- **Relacionado:** [[HU-032]], [[DEC-018]]
