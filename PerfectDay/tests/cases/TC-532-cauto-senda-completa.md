---
id: TC-532
type: test
title: "«cauto» en la senda completa"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-politicas-senda.test.ts]
---

# TC-532 — «cauto» en la senda completa

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** sendas en el mapa con élite, batalla o campamento en la etapa 1 y marchas de 2 y 4 tramos a tres tramos de la noche; compañía al 40 % o con una malherida; botín con pacto; mal encuentro con y sin provisiones; mercado con maldición, aflicción y cicatriz.
- **Pasos:** pedir a «cauto» la acción en cada estado; en el mercado, aplicar sus compras hasta que sale.
- **Resultado esperado:** por debajo del 50 % descansa (en el mapa y en el campamento); evita la élite con una malherida; entre dos paradas de combate elige la de mejor luz (La Guardia el crepúsculo, El Círculo la noche); nunca acepta un pacto; en un mal encuentro paga si puede; en el mercado quita maldición, aflicción y cicatriz en ese orden, y antes cura a la malherida.
- **Evidencia:** `tests/evidence/<fecha>/TC-532/cauto.json`.
