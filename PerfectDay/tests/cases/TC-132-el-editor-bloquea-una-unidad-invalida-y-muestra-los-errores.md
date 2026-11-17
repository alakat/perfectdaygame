---
id: TC-132
type: test
title: "El editor bloquea una unidad inválida y muestra los errores por campo"
status: vigente
tags: [test, hu, error-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-132 — El editor bloquea una unidad inválida y muestra los errores por campo

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright; servidor falso del cliente en F4 carril C, servidor real en la integración)
- **Historia de usuario:** [[HU-016]] — Crear una unidad en el editor de unidades
- **Requisitos:** [[REQ-022]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Servidor falso ([[DS-320]]): unidad nueva con ATQ 15 (fuera de 0–10) y nombre vacío.
- **Pasos:** Rellenar el formulario e intentar publicar; corregir los dos campos. El rechazo de la API por campo se cubre en TC-332/TC-333 (servidor falso) y, contra el servidor real, en [[TC-341]] y [[TC-342]].
- **Resultado esperado:** Mensajes «Como máximo 10.» en ATQ y «Al menos 1 carácter.» en el nombre, dos errores en el resumen, sin ficha y botón de publicar deshabilitado; al corregir, validación «válida» y botón habilitado.
- **Evidencia:** `tests/evidence/<fecha>/TC-132/` (capturas de errores por campo y de la unidad corregida). E2E: `tests/e2e/f4-editor.spec.ts`.
- **Estado:** implementado (F4 carril C, 2026-11-17) con el servidor falso; la variante contra el servidor real es [[TC-341]] (integración F4).
