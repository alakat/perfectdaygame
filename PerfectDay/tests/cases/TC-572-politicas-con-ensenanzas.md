---
id: TC-572
type: test
title: "Los jugadores automáticos usan las enseñanzas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-ensenanzas.test.ts]
---

# TC-572 — Los jugadores automáticos usan las enseñanzas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6, BRIEF-S §7 R3)
- **Datos de prueba:** La Guardia con experiencia y enseñanzas a medida; botín con experiencia, enseñanza (arco) y vendas; mercado generado por el núcleo con solo sus enseñanzas; unidades con 4 acciones (2 armas aprendidas) que no pueden aprender otra arma.
- **Pasos:** pedir la acción a «codicioso» y a «cauto» en el botín, con la compañía herida y con un pacto en la oferta, y en el mercado; calcular `ensenanzaLuz` y `valorDeLuz` con enseñanzas de luz.
- **Resultado esperado:** los dos eligen la enseñanza del botín para la unidad con más experiencia que pueda aprenderla (si esa tiene 4 acciones, la siguiente); «cauto» herido prefiere las vendas y «codicioso» prefiere el pacto; en el mercado «codicioso» compra la enseñanza para la unidad con más experiencia que pueda aprenderla y «cauto» no la compra; una enseñanza de luz vale +1 en las luces en las que mejora a su base y −1 en las que la empeora, y entra en `valorDeLuz` y `lucesDe`.
- **Evidencia:** `tests/evidence/<fecha>/TC-572/ensenanzas.json`.
