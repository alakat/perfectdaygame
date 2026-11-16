---
id: TC-169
type: test
title: "Sin acción seleccionada o con acción imposible no hay previsualización"
status: borrador
tags: [test, hu, error-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-034, REQ-062]
---

# TC-169 — Sin acción seleccionada o con acción imposible no hay previsualización

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-034]] — Previsualizar el coste en UT
- **Requisitos:** [[REQ-062]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Unidad sin enemigos a alcance.
- **Pasos:** Abrir la barra sin acción y con 'Atacar' seleccionado.
- **Resultado esperado:** Solo se muestra lo gastado; sin previsualización de ataque; capturas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-169/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
