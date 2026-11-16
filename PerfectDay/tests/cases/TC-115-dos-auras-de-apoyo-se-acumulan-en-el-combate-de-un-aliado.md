---
id: TC-115
type: test
title: "Dos auras de apoyo se acumulan en el combate de un aliado"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-008, REQ-008]
---

# TC-115 — Dos auras de apoyo se acumulan en el combate de un aliado

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-008]] — Beneficiarse de los apoyos del bando
- **Requisitos:** [[REQ-008]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Dos portadores con +1 ATQ cuyo radio cubre la casilla de un atacante con ATQ base 4.
- **Pasos:** Decidir Attack y leer el ATQ efectivo del evento.
- **Resultado esperado:** ATQ efectivo 6; ATQ base sigue en 4 tras el combate.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-115/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
