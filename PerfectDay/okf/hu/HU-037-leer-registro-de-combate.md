---
id: HU-037
type: hu
title: "Leer el registro de combate"
status: borrador
tags: [hu, interfaz, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-064]
  depends_on: [HU-005, HU-033]
  related: [HU-006, DEC-018, ANA-009]
---

# HU-037 — Leer el registro de combate

```text
ID:           HU-037
Título:       Leer el registro de combate
Actor:        Jugador
Acción:       consulta el resultado de cada combate en un registro desplazable y
              notificaciones breves
Beneficio:    entender qué ha pasado sin que la partida se detenga
Descripción:  Los resultados de combate se muestran en un registro de combate
              desplazable y en notificaciones breves, sin diálogos modales:
              atacante, objetivo, tiradas, impacto, daño, crítico/roce y
              contraataque.
Escenario:    Bruno ataca a Ana; Ana ve la notificación y el detalle en el registro
              de combate mientras sigue su turno.
Happy Path:   Cada AtaqueResuelto genera una entrada completa en el registro de
              combate de ambos jugadores.
Errores:      La partida nunca espera a que un jugador cierre un diálogo; si llegan
              varios combates seguidos, todos quedan en el registro en orden.
Criterios:    - Cada entrada muestra atacante, objetivo, tiradas, impacto, daño,
                crítico/roce y contraataque.
              - Ningún diálogo modal detiene la partida.
Dependencias: Mandatory: HU-005, HU-033
              Weak: HU-006
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Interfaz de partida
- **Requisitos:** [[REQ-064]]
- **Casos de test:** [[TC-174]] (camino feliz, e2e) · [[TC-175]] (camino de error, e2e)
- **Relacionado:** [[HU-006]], [[DEC-018]], [[ANA-009]]
