---
id: TC-117
type: test
title: "El veneno hace daño periódico y expira a su duración"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-009, REQ-009]
---

# TC-117 — El veneno hace daño periódico y expira a su duración

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-009]] — Aplicar y sufrir estados alterados
- **Requisitos:** [[REQ-009]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Unidad con VIT 3 (300 PV) envenenada en UT 0 con la plantilla de veneno por defecto.
- **Pasos:** Avanzar la pila hasta UT 40.
- **Resultado esperado:** Ticks en UT 10, 20 y 30 de 30 PV cada uno; StateCleared en UT 30; daño total 90.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-117/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
