---
id: TC-114
type: test
title: "Un ataque preparado se anula si el objetivo sale del alcance"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-007, REQ-007]
---

# TC-114 — Un ataque preparado se anula si el objetivo sale del alcance

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-007]] — Lanzar un ataque preparado
- **Requisitos:** [[REQ-007]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Mismo escenario; antes de UT 26 el objetivo se mueve a distancia 3.
- **Pasos:** Avanzar la pila hasta el vencimiento.
- **Resultado esperado:** Evento AtaquePreparadoAnulado con motivo FUERA_DE_ALCANCE medido desde la casilla actual del atacante; sin daño.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-114/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
