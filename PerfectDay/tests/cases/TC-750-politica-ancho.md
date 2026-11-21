---
id: TC-750
type: test
title: "«ancho»: todo a plazas y reclutas, sin enseñanzas ni entrenamiento"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, HU-051, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r2-politicas.test.ts]
  related: [DEC-069]
---

# TC-750 — «ancho»: todo a plazas y reclutas, sin enseñanzas ni entrenamiento

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]], [[HU-051]] (carril S, ESP-010 §5.6, BRIEF-S §3 y §5 (S2-01))
- **Datos de prueba:** La Guardia (semilla 3) con muerte permanente y 1 000 provisiones, dentro de un mercado del acto 2 y de un campamento generados por el núcleo (`enterStop`); un botín fabricado con una enseñanza y unas provisiones.
- **Pasos:** pedir a «ancho» la acción y aplicarla hasta que sale del mercado o del campamento; en el botín, pedir la acción a «ancho» y a «cauto».
- **Resultado esperado:** en el mercado compra primero las plazas que puede pagar y después reclutas para ocuparlas (más unidades, nunca más que plazas) y no compra ninguna enseñanza; en el campamento compra la plaza y la recluta y no entrena; en el botín toma las provisiones y no la enseñanza (que «cauto» sí toma).
- **Evidencia:** `tests/evidence/<fecha>/TC-750/ancho.json`.
