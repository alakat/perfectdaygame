---
id: HU-012
type: hu
title: "Cargar con «¡A por ellos!»"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-012]
  depends_on: [HU-003, HU-004]
  related: [DEC-012, DEC-008]
---

# HU-012 — Cargar con «¡A por ellos!»

```text
ID:           HU-012
Título:       Cargar con «¡A por ellos!»
Actor:        Jugador
Acción:       ordena una carga «¡A por ellos!» para intentar obtener movimiento
              extra
Beneficio:    arriesgar tiempo a cambio de alcanzar a un enemigo lejano
Descripción:  La acción de carga tira en el servidor autoritativo para obtener
              movimiento extra con probabilidad decreciente (p_n = 0.5·p_{n−1}·0.9)
              hasta un máximo de 3 intentos; si falla, penaliza en UT.
              Probabilidades, intentos y penalización son datos.
Escenario:    Una unidad lejos del enemigo carga; el jugador encadena intentos
              mientras tenga éxito.
Happy Path:   Cada intento exitoso concede movimiento extra; la tirada queda
              registrada en el evento.
Errores:      Al fallar se aplica la penalización en UT y la activación termina; un
              cuarto intento se rechaza; el cliente no puede aportar la tirada.
Criterios:    - La tirada la hace el servidor y queda registrada.
              - Máximo 3 intentos con probabilidad decreciente.
              - Probabilidades, intentos y penalización son datos.
Dependencias: Mandatory: HU-003, HU-004
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-012]]
- **Casos de test:** [[TC-123]] (camino feliz, unitario) · [[TC-124]] (camino de error, unitario)
- **Relacionado:** [[DEC-012]], [[DEC-008]]
