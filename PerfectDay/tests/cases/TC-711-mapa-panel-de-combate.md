---
id: TC-711
type: test
title: "Panel de una parada de combate: llegada, luz por unidad, plantilla, unidades por asalto y avisos"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-049, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mapa-grafo.spec.ts]
  related: [DEC-079]
---

# TC-711 — Panel de una parada de combate: llegada, luz por unidad, plantilla, unidades por asalto y avisos

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-052]], [[HU-049]]
- **Datos de prueba:** `conRivalQue(r => r.avisos.length > 0)`: la primera parada elegible convertida en batalla, buscando desde la semilla 20261119 la primera cuyo rival de `Llegada.rival` trae algún aviso.
- **Pasos:** seleccionar la parada; leer el panel; pulsar el primer retrato rival.
- **Resultado esperado:** el panel dice «Marcha de N tramos» y la franja de llegada (`formatFranja`); cada unidad enseña tantos ajustes como `Llegada.ajustes`; la plantilla es `rival.name` con su `plantillaId`; una fila por asalto con su nombre, su número de unidades y un retrato rival por unidad con su arquetipo; los avisos son los de `rival.avisos`; el retrato abre la ficha rival, sin Experiencia ni historial.
- **Evidencia:** `tests/evidence/<fecha>/TC-711/`: `NN-panel-de-combate.png`, `NN-ficha-de-un-rival.png`.
