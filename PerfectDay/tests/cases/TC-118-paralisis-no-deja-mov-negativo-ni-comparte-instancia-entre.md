---
id: TC-118
type: test
title: "Parálisis no deja MOV negativo ni comparte instancia entre víctimas"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-009, REQ-009]
---

# TC-118 — Parálisis no deja MOV negativo ni comparte instancia entre víctimas

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-009]] — Aplicar y sufrir estados alterados
- **Requisitos:** [[REQ-009]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Dos unidades (MOV 2 y MOV 4) paralizadas por la misma plantilla; se reaplica parálisis a la primera.
- **Pasos:** Leer MOV efectivo, instancias y duración.
- **Resultado esperado:** MOV efectivo 0 (no −1) y 1; dos instancias distintas; la duración de la reaplicada no supera 20 UT.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-118/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
