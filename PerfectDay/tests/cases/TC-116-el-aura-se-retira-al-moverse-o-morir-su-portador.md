---
id: TC-116
type: test
title: "El aura se retira al moverse o morir su portador"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-008, REQ-008]
---

# TC-116 — El aura se retira al moverse o morir su portador

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-008]] — Beneficiarse de los apoyos del bando
- **Requisitos:** [[REQ-008]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Mismo escenario; un portador se mueve fuera de alcance y el otro muere.
- **Pasos:** Repetir el ataque tras cada cambio.
- **Resultado esperado:** ATQ efectivo 5 y después 4; ninguna casilla antigua conserva el modificador.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-116/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
