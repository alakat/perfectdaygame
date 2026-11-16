---
id: HU-036
type: hu
title: "Aprobar y usar el arte pixel art"
status: borrador
tags: [hu, interfaz, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-065]
  related: [HU-033, HU-016, DEC-019, DEC-020, DEC-011]
---

# HU-036 — Aprobar y usar el arte pixel art

```text
ID:           HU-036
Título:       Aprobar y usar el arte pixel art
Actor:        Miki
Acción:       aprueba la hoja de estilo y el juego usa la biblioteca de arte pixel
              art generada con IA
Beneficio:    que el juego tenga identidad visual propia y sin riesgos de licencia
              desde la iteración 1
Descripción:  El arte pixel art (tiles de terreno con auto-tiling, sprites por clase
              de unidad en dos colores de bando, iconos de acciones, estados
              alterados y apoyos, piezas de interfaz) se genera con IA y se cura con
              una hoja de estilo que Miki aprueba antes de producir en serie. Se
              gestiona en una biblioteca de arte versionada con manifiesto.
Escenario:    Miki aprueba la hoja de estilo; se produce el arte y el cliente lo
              muestra en el tablero en vista cenital.
Happy Path:   Todos los ids del catálogo que requieren arte tienen entrada en el
              manifiesto y el cliente los dibuja.
Errores:      Un asset referenciado y ausente se detecta en la validación del
              manifiesto (no en tiempo de juego); no se admite ningún sprite del
              juego original ni de licencia dudosa.
Criterios:    - Hoja de estilo aprobada por Miki antes de producir en serie.
              - Cobertura mínima: 3 terrenos con transiciones, 1 sprite por clase en
                dos bandos, iconos de todas las acciones, estados y apoyos.
              - Biblioteca versionada con manifiesto (id, ruta, uso).
              - Sin assets de terceros dudosos ni del original.
Dependencias: Mandatory: —
              Weak: HU-033, HU-016
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Interfaz de partida
- **Requisitos:** [[REQ-065]]
- **Casos de test:** [[TC-172]] (camino feliz, e2e) · [[TC-173]] (camino de error, unitario)
- **Relacionado:** [[HU-033]], [[HU-016]], [[DEC-019]], [[DEC-020]], [[DEC-011]]
