---
id: TC-102
type: test
title: "El coste en UT aplica la fórmula de iniciativa sobre los costes base"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-002, REQ-002]
---

# TC-102 — El coste en UT aplica la fórmula de iniciativa sobre los costes base

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-002]] — Pagar el coste en UT con la iniciativa
- **Requisitos:** [[REQ-002]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Tabla golden: mover base 10 con INI 1, 3, 5 y 7; combatir base 12 con INI 2; esperar base 5 con INI 0.
- **Pasos:** Calcular coste(base, INI) para cada fila y la reprogramación de una unidad que mueve y combate.
- **Resultado esperado:** Resultados 10, 7, 5, 5, 10 y 5; la siguiente activación = tiempo actual + suma de costes.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-102/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
