---
id: TC-329
type: test
title: "La creación de ejército en línea usa el catálogo vigente con autor y versión"
status: vigente
tags: [test, happy-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-017, REQ-022, ESP-006]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-329 — La creación de ejército en línea usa el catálogo vigente con autor y versión

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, servidor falso `?falso=1`)
- **Historia de usuario:** [[HU-017]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-320]] (servidor falso con la unidad de Carla).
- **Pasos:** Iniciar sesión, crear partida contra la IA, aceptar y llegar a EJERCITOS.
- **Resultado esperado:** La sala anuncia el hash del catálogo; la unidad de Carla aparece con «Carla · v1» y las originales con «PerfectDay».
- **Evidencia:** `tests/evidence/<fecha>/TC-329/` (capturas Playwright).
