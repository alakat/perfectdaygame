---
id: HU-027
type: hu
title: "Componer un ejército validado"
status: borrador
tags: [hu, multijugador, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-033, REQ-024]
  depends_on: [HU-026, HU-014]
  related: [HU-018, HU-013, ANA-008]
---

# HU-027 — Componer un ejército validado

```text
ID:           HU-027
Título:       Componer un ejército validado
Actor:        Jugador
Acción:       compone su ejército con unidades del catálogo (originales y del
              catálogo compartido) dentro del presupuesto de ejército
Beneficio:    llevar a la partida la combinación de unidades que prefiera dentro de
              unas reglas justas
Descripción:  El jugador elige unidades y rangos y el cliente previsualiza el coste
              en puntos; el servidor autoritativo decide. Las reglas de composición
              están en datos: presupuesto de ejército (100 puntos por defecto,
              configurable por sala), mínimo y máximo de unidades, límite de héroes
              y por clase de unidad.
Escenario:    En la fase EJÉRCITOS Ana compone un ejército de 98 puntos y lo envía.
Happy Path:   SubmitArmy válido: el servidor acepta el ejército y la preparación
              avanza cuando ambos son válidos.
Errores:      Un ejército que supera el presupuesto o incumple una regla de
              composición recibe ArmyRejected con la lista de errores; cerrar la
              ventana o manipular el cliente no salta la validación.
Criterios:    - Presupuesto por defecto 100 puntos, configurable por sala.
              - Reglas de composición en datos (mín./máx., héroes, por clase).
              - El cliente previsualiza; el servidor decide.
Dependencias: Mandatory: HU-026, HU-014
              Weak: HU-018, HU-013
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-033]], [[REQ-024]]
- **Casos de test:** [[TC-154]] (camino feliz, e2e) · [[TC-155]] (camino de error, integracion)
- **Relacionado:** [[HU-018]], [[HU-013]], [[ANA-008]]
