---
id: TC-145
type: test
title: "Un registro con catálogo desconocido o corrupto no se reproduce"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-022, REQ-039]
---

# TC-145 — Un registro con catálogo desconocido o corrupto no se reproduce

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-022]] — Repetir una partida desde su registro de eventos
- **Requisitos:** [[REQ-039]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Registro con hash de catálogo inexistente; otro con un evento truncado.
- **Pasos:** Intentar reproducir ambos.
- **Resultado esperado:** Errores CATALOGO_NO_DISPONIBLE y REGISTRO_CORRUPTO; no se produce ningún estado parcial.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-145/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
