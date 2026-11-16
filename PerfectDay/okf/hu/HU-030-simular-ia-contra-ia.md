---
id: HU-030
type: hu
title: "Simular partidas IA contra IA"
status: borrador
tags: [hu, unjugador, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-041, REQ-013]
  depends_on: [HU-004, HU-005, HU-011, HU-015]
  related: [DEC-009, ESP-002]
---

# HU-030 — Simular partidas IA contra IA

```text
ID:           HU-030
Título:       Simular partidas IA contra IA
Actor:        Desarrollador
Acción:       ejecuta apps/sim para que dos IA heurísticas jueguen con el catálogo
              migrado
Beneficio:    comprobar el núcleo de reglas, el determinismo y el balance antes de
              tener red ni interfaz
Descripción:  El simulador headless enfrenta a dos IA que usan la heurística
              original sobre el núcleo de reglas: si hay enemigo a alcance ataca al
              de menor vida restante; si no, se acerca al más cercano; considera
              arma primaria, secundaria y hechizos. La arquitectura usa funciones de
              valoración ampliables.
Escenario:    Se lanzan 100 partidas simuladas con semillas distintas sobre el mapa
              10×10 original.
Happy Path:   Todas las partidas terminan con un ganador y la misma semilla
              reproduce el mismo registro de eventos.
Errores:      Si una partida supera el límite de sucesos sin terminar o la IA no
              encuentra acción válida, el simulador lo informa con la semilla para
              reproducirla, en vez de colgarse.
Criterios:    - Reproduce como mínimo la heurística original (SimpleBrain).
              - Considera arma primaria y secundaria y hechizos.
              - Misma semilla → mismo registro de eventos.
              - Funciones de valoración ampliables sin cambiar el protocolo.
Dependencias: Mandatory: HU-004, HU-005, HU-011, HU-015
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-041]], [[REQ-013]]
- **Casos de test:** [[TC-160]] (camino feliz, unitario) · [[TC-161]] (camino de error, unitario)
- **Relacionado:** [[DEC-009]], [[ESP-002]]
