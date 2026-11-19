---
id: TC-521
type: test
title: "Mercado: quitar una aflicción y una maldición"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-noche.spec.ts]
  related: [DEC-054]
---

# TC-521 — Mercado: quitar una aflicción y una maldición

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** compañía herida con una aflicción en u1 y una maldición de la configuración, ante un mercado, con provisiones para todo lo que vende. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** comprar «Quitar una aflicción» eligiendo u1 y la aflicción; comprar «Quitar una maldición» eligiéndola.
- **Resultado esperado:** cada compra descuenta su precio; la aflicción desaparece de la ficha de u1 y la maldición del grupo de maldiciones de la cabecera y del guardado.
- **Evidencia:** `tests/evidence/<fecha>/TC-521/`: `01-mercado-con-afliccion-y-maldicion.png`, `02-afliccion-quitada.png`, `03-maldicion-quitada.png`.
