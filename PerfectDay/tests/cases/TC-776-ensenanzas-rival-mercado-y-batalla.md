---
id: TC-776
type: test
title: "Enseñanzas de rival: mercado y uso en batalla"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-068, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-ensenanzas-rival.test.ts]
  related: [DEC-057]
---

# TC-776 — Enseñanzas de rival: mercado y uso en batalla

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-068]]
- **Datos de prueba:** senda con `ensenanzasVistas` = la primera pieza de `rivales.ensenables` (leída de la configuración; precio de su tipo más su recargo) y `mercado.multPrecio` 1,25; cada pieza de `rivales.ensenables` enseñada a una unidad de «guardia» (semilla 2).
- **Pasos:** `marketPending` en una parada del acto `actoMercado` y en los anteriores; enseñar la pieza, desplegar, `battleSetup` y `playBattle`.
- **Resultado esperado:** desde el acto `actoMercado` una oferta de enseñanza es la vista, al precio de su tipo más su recargo (con el multiplicador) y sin pasar del número de ofertas; antes, ninguna de rival; la variante de la unidad lleva la pieza, el catálogo derivado valida y la batalla se juega.
- **Evidencia:** `tests/evidence/<fecha>/TC-776/` (mercado.json, uso-en-batalla.json)
