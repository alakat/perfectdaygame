---
id: HU-038
type: hu
title: "Jugar desde el navegador sin instalar nada"
status: borrador
tags: [hu, plataforma, hito-H5, iteracion-1]
relations:
  traces_to: [REQ-070]
  depends_on: [HU-021, HU-024, HU-033]
  related: [DEC-002]
---

# HU-038 — Jugar desde el navegador sin instalar nada

```text
ID:           HU-038
Título:       Jugar desde el navegador sin instalar nada
Actor:        Jugador
Acción:       abre el juego en un navegador de escritorio actual y juega sin
              instalar nada
Beneficio:    empezar a jugar al instante desde cualquier ordenador
Descripción:  El juego funciona en Chrome, Firefox y Safari actuales a partir de
              1280×720; dos jugadores en navegadores distintos completan una
              partida.
Escenario:    Ana juega desde Firefox y Bruno desde Chrome a 1280×720.
Happy Path:   La partida se completa en ambos navegadores sin errores de consola y
              con la interfaz completa visible.
Errores:      Por debajo de 1280×720 se muestra un aviso de resolución mínima en
              lugar de una interfaz rota.
Criterios:    - Chrome, Firefox y Safari actuales.
              - Interfaz usable desde 1280×720.
              - Dos navegadores distintos completan una partida.
Dependencias: Mandatory: HU-021, HU-024, HU-033
              Weak: —
```

- **Hito:** H5 — Iteración cerrada (fase F5 de [[ESP-003]])
- **Épica:** Plataforma y calidad
- **Requisitos:** [[REQ-070]]
- **Casos de test:** [[TC-176]] (camino feliz, e2e) · [[TC-177]] (camino de error, e2e)
- **Relacionado:** [[DEC-002]]
