---
id: HU-008
type: hu
title: "Beneficiarse de los apoyos del bando"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-008]
  depends_on: [HU-005]
  related: [ANA-005]
---

# HU-008 — Beneficiarse de los apoyos del bando

```text
ID:           HU-008
Título:       Beneficiarse de los apoyos del bando
Actor:        Jugador
Acción:       coloca unidades con apoyo para que su aura mejore los combates de su
              bando
Beneficio:    crear formaciones y sinergias entre unidades
Descripción:  Una unidad con apoyo proyecta un aura sobre su zona de influencia que
              suma modificadores (de cualquier atributo, definidos en datos) a los
              combates de su bando: ofensivos en la casilla del atacante y
              defensivos en la del defensor. Los apoyos se acumulan y se calculan
              como capas que nunca mutan los atributos base.
Escenario:    Un estandarte da +1 ATQ alrededor; un aliado que ataca desde esa zona
              usa el ATQ modificado.
Happy Path:   El combate usa los atributos efectivos con todas las capas de apoyo
              aplicables; al moverse o morir el portador el aura se retira de las
              casillas antiguas.
Errores:      Un aura nunca beneficia al bando rival ni persiste tras mover o morir
              su portador; los atributos base no cambian.
Criterios:    - Los modificadores pueden afectar a cualquier atributo y son datos.
              - Los apoyos de varias unidades se acumulan.
              - Al moverse o morir la unidad, su aura se retira de las casillas
                antiguas.
              - Los atributos base nunca se mutan.
Dependencias: Mandatory: HU-005
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-008]]
- **Casos de test:** [[TC-115]] (camino feliz, unitario) · [[TC-116]] (camino de error, unitario)
- **Relacionado:** [[ANA-005]]
