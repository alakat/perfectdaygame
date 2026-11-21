---
id: TC-712
type: test
title: "Una parada no elegible se puede seleccionar y explica por qué, sin «Marchar»"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mapa-grafo.spec.ts]
  related: [DEC-079]
---

# TC-712 — Una parada no elegible se puede seleccionar y explica por qué, sin «Marchar»

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-049]]
- **Datos de prueba:** `nueva()` (semilla 20261119); una parada del acto 1 de una etapa posterior a la primera que no está en `arrivals()`.
- **Pasos:** pasar por el nodo (su título); seleccionarlo con el ratón; enfocarlo y pulsar Intro.
- **Resultado esperado:** el nodo está en estado «futura» y su título explica por qué; el panel dice «Aún no se puede llegar…», no enseña llegada ni «Marchar» y la cabecera no marca llegada; con el teclado también se selecciona.
- **Evidencia:** `tests/evidence/<fecha>/TC-712/`: `NN-parada-no-elegible-explicada.png`, `NN-seleccion-con-teclado.png`.
