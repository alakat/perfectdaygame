---
id: TC-741
type: test
title: "«Ficha completa» en combate abre la ficha de La Senda de la unidad propia y de la rival"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, ESP-012]
  implemented_by: [tests/e2e/v2-senda-combate.spec.ts]
  related: [DEC-077, DEC-079]
---

# TC-741 — «Ficha completa» en combate abre la ficha de La Senda de la unidad propia y de la rival

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-062]]
- **Datos de prueba:** senda en batalla ante la primera parada (`conPrimeraParada("batalla")`), con la primera rival marcada con Sentencia; las claves esperadas salen de `battleSetup(...).unidades`.
- **Pasos:** en el turno propio, pulsar «Ficha completa» de la unidad activa; cerrar con Escape; pulsar la insignia de la rival B1 y «Ficha completa».
- **Resultado esperado:** la ficha de la unidad activa es `FichaUnidad` de La Senda (bando compañía, su clave y su Experiencia), no la ficha de la pantalla de partida; la de B1 es la ficha de rival con el arquetipo y el rango del asalto y sin Experiencia.
- **Evidencia:** `tests/evidence/<fecha>/TC-741/`: `NN-batalla.png`, `NN-ficha-propia.png`, `NN-ficha-rival.png`.
