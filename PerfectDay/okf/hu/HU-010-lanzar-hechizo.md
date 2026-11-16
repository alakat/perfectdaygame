---
id: HU-010
type: hu
title: "Lanzar un hechizo"
status: borrador
tags: [hu, reglas, hito-H4, iteracion-1]
relations:
  traces_to: [REQ-010]
  depends_on: [HU-005, HU-009]
  related: [DEC-007]
---

# HU-010 — Lanzar un hechizo

```text
ID:           HU-010
Título:       Lanzar un hechizo
Actor:        Jugador
Acción:       lanza con su unidad un hechizo definido en datos pagando PM
Beneficio:    usar daño mágico, curación y estados alterados como alternativa a las
              armas
Descripción:  Los hechizos tienen coste en PM, tiempo de lanzamiento, probabilidad
              de fallo, efecto (daño mágico, curación, estado alterado) y efecto de
              fallo, todo en datos. El área de efecto se centra en el objetivo.
Escenario:    Un mago con PM suficientes lanza una bola de fuego sobre un grupo de
              enemigos.
Happy Path:   Se descuentan los PM, se tira el fallo y se aplica el efecto: daño
              mágico max(AM_lanz − AM_obj, 1)·impacto, curación o estado, con evento
              SpellCast.
Errores:      Sin PM suficientes la intención se rechaza; si la tirada falla se
              aplica el efecto de fallo con SpellFailed; un hechizo nunca detiene el
              bucle de partida (fallo controlado con evento de error).
Criterios:    - Los PM se descuentan al lanzar; sin PM suficientes se rechaza.
              - Área de efecto centrada en el objetivo.
              - Efectos y efectos de fallo definidos en datos.
              - Ningún error de hechizo detiene la partida.
Dependencias: Mandatory: HU-005, HU-009
              Weak: —
```

- **Hito:** H4 — Creación de unidades (fase F4 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-010]]
- **Casos de test:** [[TC-119]] (camino feliz, unitario) · [[TC-120]] (camino de error, unitario)
- **Relacionado:** [[DEC-007]]
