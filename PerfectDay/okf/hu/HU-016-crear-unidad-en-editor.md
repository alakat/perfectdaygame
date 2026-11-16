---
id: HU-016
type: hu
title: "Crear una unidad en el editor de unidades"
status: borrador
tags: [hu, contenido, hito-H4, iteracion-1]
relations:
  traces_to: [REQ-022]
  depends_on: [HU-014, HU-017, HU-018, HU-024]
  related: [HU-036, HU-013, DEC-016, DEC-005, ESP-004]
---

# HU-016 — Crear una unidad en el editor de unidades

```text
ID:           HU-016
Título:       Crear una unidad en el editor de unidades
Actor:        Creador de unidades
Acción:       crea, edita, duplica y guarda una unidad (y armas o apoyos nuevos) en
              el editor de unidades
Beneficio:    jugar con sus propias unidades y compartirlas con los demás jugadores
Descripción:  El editor de unidades genera sus formularios a partir del esquema de
              contenido, valida en vivo, previsualiza la ficha de unidad y los
              alcances sobre una rejilla, permite combinar primitivas
              parametrizables para crear armas y apoyos, y elige sprite e icono de
              la biblioteca de arte. Al guardarla válida, la unidad se publica en el
              catálogo compartido.
Escenario:    Un jugador duplica el arquero original, le crea un arco largo nuevo,
              elige sprite y guarda.
Happy Path:   Validación en vivo sin errores, coste mínimo visible, guardado
              aceptado por el servidor y unidad disponible en la creación de
              ejército de todos sin reiniciar el servidor.
Errores:      Un campo inválido muestra un mensaje en su campo y bloquea el
              guardado; si el servidor rechaza la unidad, el editor muestra los
              errores devueltos por campo.
Criterios:    - Formulario generado del esquema con mensajes por campo.
              - Previsualización de ficha y alcances sobre rejilla 9×9.
              - Armas y apoyos nuevos combinando primitivas.
              - Sprite e icono de la biblioteca de arte.
              - Unidad inválida no guardable; errores del servidor visibles.
Dependencias: Mandatory: HU-014, HU-017, HU-018, HU-024
              Weak: HU-036, HU-013
```

- **Hito:** H4 — Creación de unidades (fase F4 de [[ESP-003]])
- **Épica:** Contenido y creación de unidades
- **Requisitos:** [[REQ-022]]
- **Casos de test:** [[TC-131]] (camino feliz, e2e) · [[TC-132]] (camino de error, e2e)
- **Relacionado:** [[HU-036]], [[HU-013]], [[DEC-016]], [[DEC-005]], [[ESP-004]]
