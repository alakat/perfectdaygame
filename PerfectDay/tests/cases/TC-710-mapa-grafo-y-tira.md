---
id: TC-710
type: test
title: "Grafo con iconos, «Estás aquí», elegibles latiendo, marcas por tramo y tira de compañía"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mapa-grafo.spec.ts]
  related: [DEC-065, DEC-079]
---

# TC-710 — Grafo con iconos, «Estás aquí», elegibles latiendo, marcas por tramo y tira de compañía

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-049]]
- **Datos de prueba:** `trasLaPrimeraParada(nueva())`: senda en el mapa tras la primera parada (semilla 20261119, «guardia», muerte permanente); llegadas de `arrivals()`.
- **Pasos:** entrar en el mapa; comprobar nodos, caminos y tira; abrir la ficha desde una tarjeta y cerrarla con Escape; seleccionar una parada elegible.
- **Resultado esperado:** no queda la lista textual de etapas; cada parada del acto es un nodo con un icono `ui.senda.*`; la actual lleva «Estás aquí» con el retrato de la compañía; solo las elegibles laten; cada camino tiene tantas marcas como tramos de marcha; sin selección la cabecera no marca llegada; cada tarjeta de la tira abre la ficha de su unidad; al seleccionar una elegible se resalta, la cabecera marca su llegada (`data-llegada`) y aparece «Marchar».
- **Evidencia:** `tests/evidence/<fecha>/TC-710/`: `NN-mapa-al-entrar.png`, `NN-grafo-y-tira.png`, `NN-ficha-desde-la-tira.png`, `NN-parada-seleccionada.png`.
