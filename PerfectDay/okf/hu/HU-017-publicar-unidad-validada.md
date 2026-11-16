---
id: HU-017
type: hu
title: "Publicar una unidad validada en el catálogo compartido"
status: borrador
tags: [hu, contenido, hito-H4, iteracion-1]
relations:
  traces_to: [REQ-023]
  depends_on: [HU-014, HU-024]
  related: [DEC-016, DEC-003, ESP-004]
---

# HU-017 — Publicar una unidad validada en el catálogo compartido

```text
ID:           HU-017
Título:       Publicar una unidad validada en el catálogo compartido
Actor:        Creador de unidades
Acción:       envía su unidad al servidor para que la valide y la publique en el
              catálogo compartido
Beneficio:    que solo existan unidades legales y equilibradas y que su autoría y
              versiones queden registradas
Descripción:  El servidor autoritativo valida toda unidad creada o importada
              (esquema, referencias, límites de balance configurables, nombre con
              longitud máxima y filtro básico) antes de aceptarla. Cada unidad
              publicada muestra su autor; editar una publicada crea una versión
              nueva inmutable y los ejércitos guardados conservan la versión que
              usaban. Al empezar la partida se revalidan los ejércitos de ambos
              jugadores (contenido + hash).
Escenario:    Un jugador publica una unidad y luego la edita; un ejército guardado
              con la versión 1 sigue usándola.
Happy Path:   POST /units valida y guarda la versión 1 con autor; una edición
              posterior crea la versión 2 sin alterar la 1.
Errores:      Una unidad que supera límites de balance, con referencias rotas o
              modificada a mano por un cliente se rechaza con motivo; un ejército
              con hash de contenido distinto se rechaza al empezar la partida.
Criterios:    - Límites de balance configurables por datos.
              - Revalidación de ejércitos al empezar la partida.
              - Unidad manipulada por el cliente rechazada con motivo.
              - Autor visible y versiones inmutables.
              - Nombres y descripciones con longitud máxima y filtro básico.
Dependencias: Mandatory: HU-014, HU-024
              Weak: —
```

- **Hito:** H4 — Creación de unidades (fase F4 de [[ESP-003]])
- **Épica:** Contenido y creación de unidades
- **Requisitos:** [[REQ-023]]
- **Casos de test:** [[TC-133]] (camino feliz, integracion) · [[TC-134]] (camino de error, integracion)
- **Relacionado:** [[DEC-016]], [[DEC-003]], [[ESP-004]]
