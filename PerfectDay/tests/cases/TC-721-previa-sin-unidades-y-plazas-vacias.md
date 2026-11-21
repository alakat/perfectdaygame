---
id: TC-721
type: test
title: "Sin ninguna unidad elegida no se empieza; con menos unidades vivas que plazas, las sobrantes se ven vacías"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-051, HU-067, ESP-012]
  implemented_by: [tests/e2e/v2-senda-previa.spec.ts]
  related: [DEC-069]
---

# TC-721 — Sin ninguna unidad elegida no se empieza; con menos unidades vivas que plazas, las sobrantes se ven vacías

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-051]], [[HU-067]]
- **Datos de prueba:** `marchar(nueva())`; después `marchar(conMuerta(nueva(), "u3"))` (dos unidades vivas y tres plazas).
- **Pasos:** desmarcar todas las unidades propuestas; sustituir el guardado por la compañía con una muerta.
- **Resultado esperado:** «Desplegar» queda apagado y el motivo dice «Elige al menos una unidad.»; con dos vivas, las plazas por encima de `maximo` se ven vacías y se puede empezar.
- **Evidencia:** `tests/evidence/<fecha>/TC-721/`: `NN-sin-unidades-elegidas.png`, `NN-plazas-sobrantes-vacias.png`.
