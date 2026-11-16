---
id: TC-168
type: test
title: "La barra de coste en UT previsualiza el coste que luego aplica el servidor"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-034, REQ-062]
---

# TC-168 — La barra de coste en UT previsualiza el coste que luego aplica el servidor

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-034]] — Previsualizar el coste en UT
- **Requisitos:** [[REQ-062]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Unidad con INI 3 que ya ha movido (7 UT) y selecciona combatir (base 12).
- **Pasos:** Seleccionar 'Atacar', leer la barra y confirmar el ataque.
- **Resultado esperado:** Barra con 7 gastadas + previsualización según fórmula; el evento ActivationEnded coincide; capturas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-168/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
