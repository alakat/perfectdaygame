---
id: TC-174
type: test
title: "Un combate aparece completo en el registro de combate de ambos jugadores"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-037, REQ-064]
---

# TC-174 — Un combate aparece completo en el registro de combate de ambos jugadores

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-037]] — Leer el registro de combate
- **Requisitos:** [[REQ-064]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Partida con un ataque que provoca crítico y contraataque (semilla fijada).
- **Pasos:** Ejecutar el ataque y abrir el registro.
- **Resultado esperado:** Entrada con tiradas, impacto, daño entero, 'crítico' y contraataque en ambos navegadores; capturas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-174/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
