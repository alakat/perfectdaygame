---
id: TC-149
type: test
title: "Un token caducado o manipulado se rechaza y el proveedor falso no existe en producción"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-024, REQ-038]
---

# TC-149 — Un token caducado o manipulado se rechaza y el proveedor falso no existe en producción

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-024]] — Iniciar sesión con OAuth
- **Requisitos:** [[REQ-038]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Token con caducidad pasada; token con firma alterada; servidor arrancado con NODE_ENV=production.
- **Pasos:** Llamar a la API del lobby con cada token; pedir el endpoint del proveedor falso en producción.
- **Resultado esperado:** 401 en ambos tokens; 404 del proveedor falso en producción.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-149/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
