---
id: DS-320
type: dataset
title: "Escenarios del editor de unidades con el servidor falso (F4 carril C)"
status: vigente
tags: [dataset, f4, unidades, editor, servidor-falso]
relations:
  traces_to: [ESP-006, HU-016, HU-017, REQ-022]
  depends_on: [DS-006]
  related: [DEC-039, DEC-040]
---

# DS-320 — Escenarios del editor de unidades (servidor falso)

Datos de los E2E de `tests/e2e/f4-editor.spec.ts` (TC-131, TC-132, TC-329..TC-335). Viven en el propio spec y en el servidor falso del cliente (`apps/client/src/net/fake/FakeOnline.ts`); no hay ficheros aparte.

- **Servidor falso:** `/?falso=1&retardo=300&ia=40&anim=0&semilla=7`; con `ia=5000` cuando se inspecciona el tablero antes de que la IA actúe; con `validacion=esquema` el validador no aplica las comprobaciones de servidor (para provocar el 422 al publicar).
- **Unidad de ejemplo de Carla:** «Guardia de Carla» (soldado, arma propia «Alabarda» cruz 1–2, `sprite.soldier.3`), publicada al arrancar: autoría visible en el catálogo vigente.
- **Filtro de textos del servidor falso:** rechaza «idiota», «tonto» y «basura» en nombres y descripciones (`TEXTO_NO_PERMITIDO`).
- **Entradas del editor:** Arquero largo con «Arco largo» manhattan 2–4 y `sprite.archer.2`, coste ajustado al mínimo (TC-131); ATQ 15 y nombre vacío (TC-132); «Mortero» manhattan 2–4 con área cuadrada 0–1 (TC-330); «Maza» cruz 1–1 contra mago y goliat (TC-331); «Arquero idiota» / «Lancero tonto» (TC-332/333); mago → goliat con sprite 3 e icono 2 (TC-334); «Hoplita» con «Sarisa» cruz 1–2, versión 2 con DEF 3 y coste ajustado al mínimo (TC-335).
- **Paquetes unitarios:** [[DS-006]] (`tests/data/f4/unit-bundle-{valido,invalido}.json`).
