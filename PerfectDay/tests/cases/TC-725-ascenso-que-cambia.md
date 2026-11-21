---
id: TC-725
type: test
title: "Pasar por una opción enseña qué cambia; los valores previsualizados son los de la unidad tras confirmar"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-064, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ascenso.spec.ts]
  related: [DEC-079]
---

# TC-725 — Pasar por una opción enseña qué cambia; los valores previsualizados son los de la unidad tras confirmar

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-064]]
- **Datos de prueba:** `enAscenso()`: botín tras una victoria segura con la primera unidad en el umbral de rango 2, y la primera opción que lleva al ascenso; `previewAscension` calculado en el test.
- **Pasos:** pasar por la primera opción; pulsarla; confirmar.
- **Resultado esperado:** «Confirmar» está apagado hasta elegir; al pasar, «qué cambia» es de ese atributo, la fila de la unidad enseña el valor nuevo de `previewAscension` y se compara «contra un Soldado de rango 1»; pulsar no aplica nada; tras confirmar, el atributo guardado es el de `previewAscension(...).despues`.
- **Evidencia:** `tests/evidence/<fecha>/TC-725/`: `NN-ascenso-sin-elegir.png`, `NN-que-cambia.png`, `NN-punto-confirmado.png`.
