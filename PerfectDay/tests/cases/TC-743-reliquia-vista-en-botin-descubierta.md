---
id: TC-743
type: test
title: "Una reliquia ofrecida en un botín y no elegida queda descubierta y sigue así en una senda nueva"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-066, ESP-012]
  implemented_by: [tests/e2e/v2-senda-reliquias.spec.ts]
  related: [DEC-061, DEC-080]
---

# TC-743 — Una reliquia ofrecida en un botín y no elegida queda descubierta y sigue así en una senda nueva

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-066]]
- **Datos de prueba:** `enBotinDe("elite")`: recompensa de élite tras una victoria segura, con la crónica sin reliquias vistas; después, `nueva(20261120)`.
- **Pasos:** continuar la senda en el botín; elegir una opción distinta de la última reliquia ofrecida; sustituir el guardado por una senda nueva y abrir el inventario.
- **Resultado esperado:** al ver el botín, `reliquiasVistas` de la crónica ya contiene la reliquia no elegida (la anota `useSenda` con `anotarVistas`); en la senda nueva aparece «descubierta», con su nombre en el detalle, aunque no se lleva.
- **Evidencia:** `tests/evidence/<fecha>/TC-743/`: `NN-botin-con-la-reliquia.png`, `NN-elegida-otra.png`, `NN-descubierta-en-otra-senda.png`.
