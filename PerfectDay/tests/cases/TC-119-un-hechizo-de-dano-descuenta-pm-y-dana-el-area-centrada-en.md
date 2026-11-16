---
id: TC-119
type: test
title: "Un hechizo de daño descuenta PM y daña el área centrada en el objetivo"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-010, REQ-010]
---

# TC-119 — Un hechizo de daño descuenta PM y daña el área centrada en el objetivo

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-010]] — Lanzar un hechizo
- **Requisitos:** [[REQ-010]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Mago AM 3 (300 PM) con hechizo de coste 100 PM, área cruz radio 1; dos enemigos AM 1 en el área; tirada de fallo 0.9 con probabilidad 0.1.
- **Pasos:** Decidir Cast sobre la casilla central.
- **Resultado esperado:** PM 200; SpellCast con daño a los dos enemigos según la fórmula; tiradas registradas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-119/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
