---
id: HU-002
type: hu
title: "Pagar el coste en UT con la iniciativa"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-002]
  depends_on: [HU-001]
  related: [DEC-006, DEC-015]
---

# HU-002 — Pagar el coste en UT con la iniciativa

```text
ID:           HU-002
Título:       Pagar el coste en UT con la iniciativa
Actor:        Jugador
Acción:       elige acciones cuyo coste en UT se abarata según la iniciativa de su
              unidad
Beneficio:    valorar la iniciativa como atributo táctico y saber cuándo volverá a
              actuar cada unidad
Descripción:  Cada acción tiene un coste base en UT definido en datos (mover 10,
              combatir 12, esperar 5, conjurar 8) que la iniciativa abarata con la
              fórmula original. El servidor autoritativo calcula el coste total del
              turno e ignora cualquier coste declarado por el cliente.
Escenario:    Durante su activación el jugador mueve y ataca; al terminar, la unidad
              se reprograma en la pila de activación.
Happy Path:   El coste de cada acción sigue coste(base, INI) = trunc(base/2 + max(0,
              base/2 − (INI<2 ? 0 : floor(INI)))) y la siguiente activación queda en
              tiempo actual + coste del turno.
Errores:      Si el cliente envía un coste distinto, se ignora y se usa el calculado
              por el servidor. Ninguna operación modifica el tiempo actual
              compartido (UT inmutable).
Criterios:    - Mover con INI 1 cuesta 10 UT, con INI 3 cuesta 7 UT y con INI ≥ 5
                cuesta 5 UT.
              - Los costes base se leen del catálogo de contenido, no del código.
              - El coste declarado por un cliente no influye en la reprogramación.
Dependencias: Mandatory: HU-001
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-002]]
- **Casos de test:** [[TC-102]] (camino feliz, unitario) · [[TC-103]] (camino de error, integracion)
- **Relacionado:** [[DEC-006]], [[DEC-015]]
