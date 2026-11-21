---
id: TC-542
type: test
title: "Límites de las enseñanzas"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/teach.test.ts]
  related: [DEC-057]
---

# TC-542 — Límites de las enseñanzas

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** senda.json real de un acto; unidades llenadas con enseñanzas hasta `ensenanzas.accionesMax` acciones; encuentro de prueba con una enseñanza de arma y otro de hechizo; mercado con muchas ofertas de enseñanza.
- **Pasos:** enseñar un arma a una unidad llena; ofrecer un hechizo con todas las unidades llenas; elegir la opción sin `unidad`; comprar un arma para una unidad llena.
- **Resultado esperado:** `ACCIONES_MAXIMAS` al enseñar una acción más allá de `accionesMax`, y la unidad llena no aparece en `legalActions`; con todas llenas la opción no está disponible con ese motivo; sin unidad, `FALTA_UNIDAD`; en el mercado, `ACCIONES_MAXIMAS`.
- **Evidencia:** `tests/evidence/<fecha>/TC-542/limites.json`.
