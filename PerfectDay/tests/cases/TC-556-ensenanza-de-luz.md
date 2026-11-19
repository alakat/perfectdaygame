---
id: TC-556
type: test
title: "Una enseñanza de luz muestra números distintos de día y de noche"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-construccion.spec.ts]
  related: [DEC-057, DEC-059]
---

# TC-556 — Una enseñanza de luz muestra números distintos de día y de noche

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** u1 con un arma de luz de `ensenanzas.deLuz` con efecto de día y de noche inyectada; despliegue de una batalla con el reloj al empezar la franja «dia» y otro con el de «noche». Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar en la batalla de día; abrir la ficha; continuar en la de noche.
- **Resultado esperado:** la pantalla previa enseña la fuerza del arma leída de runCatalog con la luz de cada batalla, distinta de día y de noche; la ficha da los números de cada luz.
- **Evidencia:** `tests/evidence/<fecha>/TC-556/`: `01-batalla-de-dia.png`, `02-ficha-por-luz.png`, `03-batalla-de-noche.png`.
