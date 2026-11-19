---
id: TC-486
type: test
title: "Mercado"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/market.test.ts]
---

# TC-486 — Mercado

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** contexto lineal de prueba con la parada a1e2p0 convertida en mercado; 999 provisiones; una unidad herida y afligida, otra con una cicatriz y una maldición.
- **Pasos:** comprobar artículos y precios; comprar un recluta, una reliquia, curar y quitar aflicción, maldición y cicatriz; salir del mercado.
- **Resultado esperado:** precios calculados desde la configuración y redondeados hacia arriba (curar con costeCurar); cada compra cobra y aplica su efecto; recluta y reliquia quedan vendidas; salir vuelve al mapa.
- **Evidencia:** `tests/evidence/<fecha>/TC-486/articulos.json`, `tests/evidence/<fecha>/TC-486/compras.json`.
