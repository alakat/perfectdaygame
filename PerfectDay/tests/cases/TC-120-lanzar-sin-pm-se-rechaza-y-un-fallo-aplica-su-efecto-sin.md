---
id: TC-120
type: test
title: "Lanzar sin PM se rechaza y un fallo aplica su efecto sin bloquear"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-010, REQ-010]
---

# TC-120 — Lanzar sin PM se rechaza y un fallo aplica su efecto sin bloquear

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-010]] — Lanzar un hechizo
- **Requisitos:** [[REQ-010]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Mago con 50 PM; otro con PM suficientes y tirada de fallo 0.05 < 0.1.
- **Pasos:** Decidir Cast en ambos casos y avanzar la pila.
- **Resultado esperado:** Rechazo PM_INSUFICIENTES sin cambios; en el segundo, SpellFailed con su efecto de fallo y la pila sigue avanzando.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-120/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
