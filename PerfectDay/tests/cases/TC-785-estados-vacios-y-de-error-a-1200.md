---
id: TC-785
type: test
title: "Estados vacíos y de error a 1 200 px"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-065, REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ancho.spec.ts]
  related: [DEC-078, DEC-079, DEC-137]
---

# TC-785 — Estados vacíos y de error a 1 200 px

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-065]]
- **Datos de prueba:** `plazoVencido(nueva())` con la crónica sin reliquias vistas; `enBotin()`; `enParada("mercado")`; `victoriaSegura()`; un guardado inválido (`{basura`).
- **Pasos:** a 1 200 × 900: abrir la senda con el plazo vencido, el inventario y la ficha de la primera unidad; el botín sin elegir carta; el mercado con la cesta vacía; el despliegue sacando todas las unidades; recargar con el guardado inválido.
- **Resultado esperado:** «Sin reliquias» y «Plazo vencido» en la cabecera, sin solapes; el inventario explica cómo se descubren; la ficha dibuja el hueco sin enseñanzas; el botín no ofrece «Continuar» y lo dice; la cesta vacía no tiene botón de pago; el botón de empezar la batalla está apagado con su motivo; el inicio avisa del guardado inválido y la crónica vacía. Sin desplazamiento horizontal.
- **Evidencia:** `tests/evidence/<fecha>/TC-785/`: `NN-cabecera-sin-reliquias-y-plazo-vencido.png`, `NN-inventario-sin-descubrir.png`, `NN-ficha-sin-ensenanzas.png`, `NN-botin-sin-eleccion.png`, `NN-cesta-vacia.png`, `NN-despliegue-sin-unidades.png`, `NN-guardado-invalido-y-cronica-vacia.png`.
- **Cambio (DEC-137):** la cabecera vacía ya no lleva el plazo vencido.
