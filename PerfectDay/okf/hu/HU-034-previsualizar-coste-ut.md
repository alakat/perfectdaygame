---
id: HU-034
type: hu
title: "Previsualizar el coste en UT"
status: borrador
tags: [hu, interfaz, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-062]
  depends_on: [HU-002, HU-033]
  related: [ANA-009]
---

# HU-034 — Previsualizar el coste en UT

```text
ID:           HU-034
Título:       Previsualizar el coste en UT
Actor:        Jugador
Acción:       ve en la barra de coste en UT lo que lleva gastado y lo que costará la
              acción seleccionada
Beneficio:    decidir si le compensa una acción según cuánto retrasará su próxima
              activación
Descripción:  La barra de coste en UT muestra el tiempo de activación gastado, la
              previsualización de la acción seleccionada y el máximo de referencia,
              usando la fórmula del núcleo de reglas con la INI de la unidad.
Escenario:    El jugador selecciona 'Atacar' tras haber movido y ve la
              previsualización antes de confirmar.
Happy Path:   La previsualización coincide con el coste que aplica el servidor al
              confirmar.
Errores:      Si no hay acción seleccionada la barra solo muestra lo gastado; si la
              acción no es posible la previsualización no se muestra.
Criterios:    - La previsualización usa la fórmula del núcleo de reglas con la INI
                de la unidad.
              - Coincide con el coste aplicado por el servidor.
Dependencias: Mandatory: HU-002, HU-033
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Interfaz de partida
- **Requisitos:** [[REQ-062]]
- **Casos de test:** [[TC-168]] (camino feliz, e2e) · [[TC-169]] (camino de error, e2e)
- **Relacionado:** [[ANA-009]]
