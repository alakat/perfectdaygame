---
id: TC-300
type: test
title: "La portada avisa cuando el servidor no ofrece ningún proveedor de inicio de sesión"
status: vigente
tags: [test, error-path, nivel-e2e, hito-H3]
relations:
  traces_to: [HU-024, REQ-038, DEC-017]
---

# TC-300 — La portada avisa cuando el servidor no ofrece ningún proveedor

- **Tipo:** camino de error (bug encontrado por Miki al probar OAuth real el 2026-11-17)
- **Nivel:** E2E (Playwright con el servidor falso del cliente, `?falso=1&proveedores=ninguno`)
- **Historia de usuario:** [[HU-024]] — Iniciar sesión con OAuth
- **Datos de prueba:** servidor falso que anuncia una lista de proveedores vacía (equivale a un servidor sin `.env` ni `PD_AUTH_FAKE=1`).
- **Pasos:** abrir la portada.
- **Resultado esperado:** el panel «En línea» muestra el aviso `login-sin-proveedores` explicando cómo configurar `.env` o `PD_AUTH_FAKE=1`; no hay botones de proveedor; práctica y hot-seat siguen disponibles.
- **Evidencia:** `tests/evidence/<fecha>/TC-300/` (captura de la portada).
