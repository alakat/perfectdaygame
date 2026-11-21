---
id: TC-780
type: test
title: "Una etapa completa solo con el teclado: mapa, despliegue, combate, botín, ascenso y mercado"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-senda-accesibilidad.spec.ts]
  related: [DEC-078, DEC-079]
---

# TC-780 — Una etapa completa solo con el teclado: mapa, despliegue, combate, botín, ascenso y mercado

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Requisito:** [[REQ-099]]
- **Datos de prueba:** `nueva()` (semilla 20261119, La Guardia); después `enBotin()`, `enAscenso()` y `enParada("mercado")`, inyectados con `serializeRun`.
- **Pasos:** Solo con Tabulador, Intro y Espacio: «Continuar»; seleccionar la primera parada elegible y «Marchar»; sacar y volver a meter una unidad y desplegar; en el combate, pulsar H y Escape; elegir una carta del botín sin unidad y «Continuar»; elegir un atributo del ascenso y «Confirmar»; meter un artículo en la cesta, pagar y salir del mercado.
- **Resultado esperado:** Cada paso avanza la fase del guardado; el elemento con el foco tiene un contorno visible de 2 px o más; en el combate H abre una sola leyenda (la de la cabecera de La Senda) y Escape la cierra.
- **Evidencia:** `tests/evidence/<fecha>/TC-780/`: `NN-mapa-con-teclado.png`, `NN-despliegue-con-teclado.png`, `NN-combate-una-sola-leyenda.png`, `NN-botin-con-teclado.png`, `NN-ascenso-con-teclado.png`, `NN-mercado-con-teclado.png`.
