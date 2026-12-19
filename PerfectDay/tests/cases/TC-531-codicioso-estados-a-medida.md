---
id: TC-531
type: test
title: "«codicioso» con estados a medida"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-politicas-senda.test.ts]
---

# TC-531 — «codicioso» con estados a medida

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** sendas en el mapa con las paradas de la etapa 1 cambiadas a élite, mercado o batalla; botín con pacto, reliquia o la tabla real; mapa al empezar la noche con la compañía herida; mercado y campamento generados por el núcleo; mal encuentro y encrucijada fabricados.
- **Pasos:** pedir a «codicioso» la acción en cada estado; en el mercado, aplicar sus compras hasta que sale.
- **Resultado esperado:** elige la élite (si no, el mercado; si no, la primera); acepta el pacto (si no, la reliquia); sin pacto, reliquia ni enseñanza, elige las vendas por debajo del 50 % de PV, la experiencia si con ella asciende una unidad y, si no, las provisiones (R3); no descansa y marcha de noche aunque esté herida; compra lo más caro que puede pagar hasta que no puede más y sale; en un mal encuentro elige la opción sin coste; en una encrucijada, la que da reliquia; en el campamento (modo clásico) entrena a la unidad con más experiencia.
- **Evidencia:** `tests/evidence/<fecha>/TC-531/codicioso.json`.
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
