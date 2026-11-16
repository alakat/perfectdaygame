---
id: TC-170
type: test
title: "La ficha muestra atributos efectivos, base y estados con duración"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-035, REQ-063]
---

# TC-170 — La ficha muestra atributos efectivos, base y estados con duración

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-035]] — Consultar la ficha de unidad
- **Requisitos:** [[REQ-063]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Unidad con +1 ATQ de apoyo y veneno con 20 UT restantes; daño acumulado 121.
- **Pasos:** Señalar la unidad.
- **Resultado esperado:** ATQ efectivo y base distintos; veneno con 20 UT; daño '121'; captura de la ficha.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-170/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
