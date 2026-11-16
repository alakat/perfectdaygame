---
id: TC-161
type: test
title: "La IA ataca al enemigo de menor vida y el simulador corta partidas atascadas"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-030, REQ-041, REQ-013]
---

# TC-161 — La IA ataca al enemigo de menor vida y el simulador corta partidas atascadas

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-030]] — Simular partidas IA contra IA
- **Requisitos:** [[REQ-041]], [[REQ-013]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Estado con dos enemigos a alcance (40 y 120 PV restantes); otro estado sin acciones válidas posibles; límite de 10 000 sucesos.
- **Pasos:** Pedir la acción a la IA en el primero; simular el segundo.
- **Resultado esperado:** Ataca al de 40 PV; el segundo termina con informe ATASCADA y su semilla, sin colgarse.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-161/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
