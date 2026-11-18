---
id: TC-345
type: test
title: "«Editar unidad» tiene «Volver al lobby» con confirmación"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, hito-H4, f4, lobby]
relations:
  traces_to: [HU-017, ESP-006]
  implemented_by: [tests/e2e/f4-lobby-historial.spec.ts]
  related: [DEC-041]
---

# TC-345 — Volver al lobby desde «Editar unidad»

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, servidor falso)
- **Historia de usuario:** [[HU-017]]
- **Datos de prueba:** jugadora Ana del servidor falso; borrador «Borrador sin publicar».
- **Pasos:** Lobby → «Editor de unidades» → «Unidad nueva»; escribir el nombre; pulsar «Volver al lobby» y cancelar la confirmación; pulsarlo otra vez y aceptar.
- **Resultado esperado:** el botón dice «Volver al lobby» en «Mis unidades» y en «Editar unidad»; al cancelar sigue en el editor con el borrador intacto; al aceptar (mensaje «Se perderá la unidad sin publicar») vuelve al lobby.
- **Evidencia:** `tests/evidence/<fecha>/TC-345/` (capturas).
