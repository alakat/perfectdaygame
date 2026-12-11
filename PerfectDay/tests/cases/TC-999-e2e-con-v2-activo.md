---
id: TC-999
type: test
title: "La batería E2E pasa con el conjunto v2 activo"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [tests/e2e, packages/content/data/reglas.json]
  related: [DEC-096]
---

# TC-999 — La batería E2E pasa con el conjunto v2 activo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** cliente y servidor de test con `reglas.json › activo = v2`.
- **Pasos:** lanzar la batería E2E completa en los puertos 5193 y 2593.
- **Resultado esperado:** todos los casos pasan; los que comparan cifras las calculan con el catálogo y la configuración del conjunto activo.
- **Evidencia:** informe de Playwright en `tests/results/e2e-ola2/` y capturas en `tests/evidence/<fecha>/`.
