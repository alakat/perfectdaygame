---
id: TC-735
type: test
title: "Pulsar una reliquia en el botín, el mercado o la cabecera abre el mismo detalle en un popup"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-066, ESP-012]
  implemented_by: [tests/e2e/v2-senda-reliquia-detalle.spec.ts]
  related: [DEC-079]
---

# TC-735 — Pulsar una reliquia en el botín, el mercado o la cabecera abre el mismo detalle en un popup

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-066]]
- **Datos de prueba:** `enBotinDe("elite")` con la crónica sin ninguna reliquia vista (`cronicaConVistas([])`); `enParada("mercado")`; `nueva()` con esa reliquia llevada.
- **Pasos:** en el botín, pulsar «Ver detalle» de la reliquia y cerrar con Escape; en el mercado, pulsar «Ver detalle» y cerrar con el aspa; en la cabecera, pulsar el nombre de la reliquia llevada.
- **Resultado esperado:** los tres abren el popup `senda-reliquia-popup` con el mismo `DetalleReliquia`: nombre y efectos; la ofrecida en el botín y en el mercado sale descubierta aunque la crónica no la tuviera, la de la cabecera como llevada con «A quién afecta ahora»; abrir el detalle no elige la carta ni mete el artículo en la cesta.
- **Evidencia:** `tests/evidence/<fecha>/TC-735/`: `NN-detalle-en-el-botin.png`, `NN-detalle-en-el-mercado.png`, `NN-detalle-en-la-cabecera.png`.
