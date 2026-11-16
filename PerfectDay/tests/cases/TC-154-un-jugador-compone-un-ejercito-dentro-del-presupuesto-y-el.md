---
id: TC-154
type: test
title: "Un jugador compone un ejército dentro del presupuesto y el servidor lo acepta"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-027, REQ-033, REQ-024]
---

# TC-154 — Un jugador compone un ejército dentro del presupuesto y el servidor lo acepta

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-027]] — Componer un ejército validado
- **Requisitos:** [[REQ-033]], [[REQ-024]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Catálogo migrado; presupuesto 100; Ana en fase EJÉRCITOS.
- **Pasos:** Elegir 4 unidades (98 puntos) con un capitán y confirmar.
- **Resultado esperado:** Coste mostrado 98 igual al del servidor; ejército aceptado; capturas de la composición y de la confirmación.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-154/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
