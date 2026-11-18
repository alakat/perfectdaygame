---
id: TC-367
type: test
title: "Sin localStorage el reto diario se juega igual y avisa"
status: vigente
tags: [test, error-path, nivel-e2e, ola-1, reto-diario]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola1-reto.spec.ts]
  related: [DEC-043]
---

# TC-367 — Reto diario sin almacenamiento

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** navegador cuyo `window.localStorage` lanza SecurityError al acceder; reto n.º 1.
- **Pasos:** abrir la portada; jugar el reto hasta el fin; volver al inicio.
- **Resultado esperado:** la portada carga con el reto pendiente; la partida se juega y muestra victoria, racha 1 y el texto para compartir, con el aviso de que no se pudo guardar; al volver, el reto sigue pendiente y la racha a 0; no hay errores de página.
- **Evidencia:** `tests/evidence/<fecha>/TC-367/` (capturas).
