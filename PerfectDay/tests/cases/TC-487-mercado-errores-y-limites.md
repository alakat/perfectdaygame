---
id: TC-487
type: test
title: "Errores del mercado y límites de la compañía"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/market.test.ts]
---

# TC-487 — Errores del mercado y límites de la compañía

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** como TC-486, sin provisiones, con la compañía llena, con maxPorClase unidades de la clase del recluta, con un pacto, y con un héroe y otra unidad con experiencia de sobra en el campamento del acto 1.
- **Pasos:** comprar artículos no válidos; seguir de un campamento con la unidad lista para ser héroe.
- **Resultado esperado:** PROVISIONES_INSUFICIENTES, ARTICULO_VENDIDO, OBJETIVO_INVALIDO (un pacto no es una maldición; sin cicatriz), OPCION_DESCONOCIDA, COMPANIA_LLENA y LIMITE_DE_CLASE; la unidad no asciende a héroe si ya hay uno.
- **Evidencia:** `tests/evidence/<fecha>/TC-487/errores.json`.
