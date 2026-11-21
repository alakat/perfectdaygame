---
id: TC-751
type: test
title: "«alto»: sin plazas, entrena, enseña y compra reliquias para sus tres primeras unidades"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r2-politicas.test.ts]
  related: [DEC-066]
---

# TC-751 — «alto»: sin plazas, entrena, enseña y compra reliquias para sus tres primeras unidades

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §5.6, BRIEF-S §3 y §5 (S2-01))
- **Datos de prueba:** La Guardia (semilla 3) con 1 000 provisiones: con 3 unidades en un mercado del acto 2; con 3 unidades (u2 con 5 de experiencia) en un campamento del modo clásico; con muerte permanente, con 2 unidades (una titular muerta) y con 3 unidades y 4 plazas en un campamento.
- **Pasos:** pedir a «alto» la acción y aplicarla hasta que sale del mercado; en el campamento, pedir la acción a «alto», a «codicioso» y a «cauto».
- **Resultado esperado:** en el mercado no compra la plaza aunque puede pagarla ni recluta, y lo que compra son enseñanzas o reliquias; en el campamento entrena a u2 (la titular a la que menos le falta para ascender) mientras «codicioso» compra la plaza; con muerte permanente recluta con 2 unidades y no recluta con las tres titulares vivas (que «cauto» sí, para llenar la cuarta plaza).
- **Evidencia:** `tests/evidence/<fecha>/TC-751/alto.json`.
